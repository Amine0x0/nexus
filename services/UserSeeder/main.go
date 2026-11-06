package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/url"
	"os"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type UserPayload struct {
	UserTagID string  `json:"userTagId"`
	Username  string  `json:"username"`
	Email     string  `json:"email"`
	AvatarURL *string `json:"avatarUrl"`
}

type userTable struct {
	schema string
	name   string
}

type sqlLiteral string

func quoteIdentifier(value string) string {
	return `"` + strings.ReplaceAll(value, `"`, `""`) + `"`
}

func findUserTables(ctx context.Context, dbPool *pgxpool.Pool) ([]userTable, error) {
	rows, err := dbPool.Query(ctx, `
		SELECT DISTINCT table_schema, table_name
		FROM information_schema.columns
		WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
		  AND column_name IN ('user_tag_id', 'username')
		GROUP BY table_schema, table_name
		HAVING COUNT(DISTINCT column_name) = 2
		ORDER BY table_schema, table_name
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tables []userTable
	for rows.Next() {
		var table userTable
		if err := rows.Scan(&table.schema, &table.name); err != nil {
			return nil, err
		}
		tables = append(tables, table)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return tables, nil
}

func filterUserTables(tables []userTable, schemas, names []string) ([]userTable, error) {
	schemaFilter := make(map[string]bool, len(schemas))
	for _, schema := range schemas {
		schemaFilter[schema] = true
	}
	nameFilter := make(map[string]bool, len(names))
	qualifiedFilter := make(map[userTable]bool)
	for _, name := range names {
		parts := strings.Split(name, ".")
		if len(parts) == 1 {
			nameFilter[name] = true
			continue
		}
		if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
			return nil, fmt.Errorf("invalid table selector %q; use tableName or schema.table", name)
		}
		if len(schemaFilter) > 0 && !schemaFilter[parts[0]] {
			return nil, fmt.Errorf("table selector %q conflicts with the selected schema", name)
		}
		qualifiedFilter[userTable{schema: parts[0], name: parts[1]}] = true
	}

	filtered := make([]userTable, 0, len(tables))
	for _, table := range tables {
		if len(qualifiedFilter) > 0 && qualifiedFilter[table] {
			filtered = append(filtered, table)
			continue
		}
		if len(qualifiedFilter) > 0 && len(nameFilter) == 0 {
			continue
		}
		if len(schemaFilter) > 0 && !schemaFilter[table.schema] {
			continue
		}
		if len(nameFilter) > 0 && !nameFilter[table.name] {
			continue
		}
		filtered = append(filtered, table)
	}
	return filtered, nil
}

func queryList(c *fiber.Ctx, names ...string) []string {
	seen := make(map[string]bool)
	var values []string
	for _, name := range names {
		for _, value := range strings.Split(c.Query(name), ",") {
			value = strings.TrimSpace(value)
			if value != "" && !seen[value] {
				seen[value] = true
				values = append(values, value)
			}
		}
	}
	return values
}

func tableColumns(ctx context.Context, dbPool *pgxpool.Pool, table userTable) (map[string]bool, error) {
	rows, err := dbPool.Query(ctx, `
		SELECT column_name
		FROM information_schema.columns
		WHERE table_schema = $1 AND table_name = $2
	`, table.schema, table.name)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	columns := make(map[string]bool)
	for rows.Next() {
		var column string
		if err := rows.Scan(&column); err != nil {
			return nil, err
		}
		columns[column] = true
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return columns, nil
}

var payloadColumns = map[string]string{
	"userTagId": "user_tag_id",
	"username":  "username",
	"email":     "email",
	"avatarUrl": "avatar_url",
}

func readUserTable(ctx context.Context, dbPool *pgxpool.Pool, table userTable, identityColumn, identityValue string, requestedFields []string) (map[string]any, error) {
	columns, err := tableColumns(ctx, dbPool, table)
	if err != nil {
		return nil, err
	}

	var selected []string
	if len(requestedFields) == 0 {
		for _, column := range payloadColumns {
			if columns[column] {
				selected = append(selected, column)
			}
		}
	} else {
		for _, field := range requestedFields {
			column, ok := payloadColumns[field]
			if !ok {
				return nil, fmt.Errorf("unsupported user payload member %q", field)
			}
			if columns[column] {
				selected = append(selected, column)
			}
		}
	}
	if len(selected) == 0 {
		return nil, fmt.Errorf("no requested user payload members exist in %s.%s", table.schema, table.name)
	}

	quotedColumns := make([]string, len(selected))
	rawValues := make([]any, len(selected))
	scanTargets := make([]any, len(selected))
	for i, column := range selected {
		quotedColumns[i] = quoteIdentifier(column)
		scanTargets[i] = &rawValues[i]
	}
	query := fmt.Sprintf(
		`SELECT %s FROM %s WHERE %s = $1`,
		strings.Join(quotedColumns, ", "),
		quoteIdentifier(table.schema)+"."+quoteIdentifier(table.name),
		quoteIdentifier(identityColumn),
	)
	row := dbPool.QueryRow(ctx, query, identityValue)
	if err := row.Scan(scanTargets...); err != nil {
		if err == pgx.ErrNoRows {
			return nil, pgx.ErrNoRows
		}
		return nil, err
	}

	result := make(map[string]any, len(selected))
	for i, column := range selected {
		var field string
		for jsonField, dbColumn := range payloadColumns {
			if dbColumn == column {
				field = jsonField
				break
			}
		}
		rawValue := rawValues[i]
		switch value := rawValue.(type) {
		case []byte:
			result[field] = string(value)
		default:
			result[field] = value
		}
	}
	return result, nil
}

func upsertUser(ctx context.Context, dbPool *pgxpool.Pool, table userTable, payload UserPayload, conflictOnUsername bool) (bool, string, error) {
	columns, err := tableColumns(ctx, dbPool, table)
	if err != nil {
		return false, "", err
	}

	userTagID := payload.UserTagID
	conflictColumn := "user_tag_id"
	if conflictOnUsername {
		conflictColumn = "username"
	}

	insertColumns := []string{"user_tag_id", "username"}
	values := []any{userTagID, payload.Username}
	updateColumns := []string{"username"}

	if columns["id"] {
		insertColumns = append([]string{"id"}, insertColumns...)
		values = append([]any{uuid.NewString()}, values...)
	}
	if columns["email"] {
		insertColumns = append(insertColumns, "email")
		values = append(values, payload.Email)
		updateColumns = append(updateColumns, "email")
	}
	if columns["avatar_url"] {
		insertColumns = append(insertColumns, "avatar_url")
		values = append(values, payload.AvatarURL)
		updateColumns = append(updateColumns, "avatar_url")
	}
	if columns["updated_at"] {
		insertColumns = append(insertColumns, "updated_at")
		values = append(values, sqlLiteral("CURRENT_TIMESTAMP"))
		updateColumns = append(updateColumns, "updated_at")
	}

	quotedTable := quoteIdentifier(table.schema) + "." + quoteIdentifier(table.name)
	quotedColumns := make([]string, len(insertColumns))
	for i, column := range insertColumns {
		quotedColumns[i] = quoteIdentifier(column)
	}
	updates := make([]string, len(updateColumns))
	for i, column := range updateColumns {
		quotedColumn := quoteIdentifier(column)
		updates[i] = quotedColumn + " = EXCLUDED." + quotedColumn
	}
	placeholders := make([]string, len(values))
	queryValues := make([]any, 0, len(values))
	for i, value := range values {
		if literal, ok := value.(sqlLiteral); ok {
			placeholders[i] = string(literal)
			continue
		}
		queryValues = append(queryValues, value)
		placeholders[i] = fmt.Sprintf("$%d", len(queryValues))
	}

	query := fmt.Sprintf(
		`INSERT INTO %s (%s) VALUES (%s)
		 ON CONFLICT (%s) DO UPDATE SET %s
		 RETURNING (xmax = 0), %s`,
		quotedTable,
		strings.Join(quotedColumns, ", "),
		strings.Join(placeholders, ", "),
		quoteIdentifier(conflictColumn),
		strings.Join(updates, ", "),
		quoteIdentifier("user_tag_id"),
	)
	var created bool
	var actualUserTagID string
	err = dbPool.QueryRow(ctx, query, queryValues...).Scan(&created, &actualUserTagID)
	return created, actualUserTagID, err
}

type seedTableResult struct {
	Schema string `json:"schema"`
	Table  string `json:"table"`
	Status string `json:"status"`
}

func isDatabaseUnavailable(err error) bool {
	if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
		return true
	}
	var connectError *pgconn.ConnectError
	if errors.As(err, &connectError) {
		return true
	}
	var networkError net.Error
	return errors.As(err, &networkError)
}

func databaseErrorStatus(err error) int {
	if isDatabaseUnavailable(err) {
		return fiber.StatusServiceUnavailable
	}
	return fiber.StatusInternalServerError
}

func databaseErrorCode(err error) string {
	if isDatabaseUnavailable(err) {
		return "database_unavailable"
	}
	return "database_operation_failed"
}

func databaseErrorMessage(err error) string {
	if isDatabaseUnavailable(err) {
		return "The database is unavailable"
	}
	return "The database operation failed"
}


func databaseDSN() string {
	dsn := strings.TrimSpace(os.Getenv("SEEDER_DATABASE_URL"))
	if dsn == "" {
		log.Fatal("SEEDER_DATABASE_URL is not set; refusing to start on a hardcoded credential")
	}
	return dsn
}
 // [fahd]see this clarification 
func logDatabaseTarget(ctx context.Context, dsn string, dbPool *pgxpool.Pool) {
	target, err := url.Parse(dsn)
	if err != nil {
		log.Printf("SEEDER_DATABASE_URL is not a valid URL: %v", err)
		return
	}
	who := "unknown"
	if target.User != nil {
		who = target.User.Username()
	}
	where := target.Host + target.Path
	if err := dbPool.Ping(ctx); err != nil {
		log.Printf("database %s unreachable at startup as %q: %v; /seed answers 503 until it recovers", where, who, err)
		return
	}
	log.Printf("database %s ready as %q", where, who)
}

func main() {
	ctx := context.Background()

	dsn := databaseDSN()
	dbPool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		log.Fatalf("Failed to create database pool: %v", err)
	}
	defer dbPool.Close()
	logDatabaseTarget(ctx, dsn, dbPool)

	app := fiber.New()

	app.Post("/seed", func(c *fiber.Ctx) error {
		/*
			request ==> header ==? hash
			value = dec(had);
			check value ? valid ==> pass : not valid refuse
			this should make sure that the caller for creation is the auth service.
			pay attention to the DELETE we will need it 
		*/
		var payload UserPayload
		if err := c.BodyParser(&payload); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"status": "error", "code": "invalid_request",
				"message": "Request body must be valid JSON", "error": err.Error(),
			})
		}
		if strings.TrimSpace(payload.Username) == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"status": "error", "code": "invalid_request",
				"message": "username is required",
			})
		}
		conflictOnUsername := payload.UserTagID == ""
		if conflictOnUsername {
			payload.UserTagID = uuid.NewString()
		}
		seedIdentityField, seedIdentityValue := "userTagId", payload.UserTagID
		if conflictOnUsername {
			seedIdentityField, seedIdentityValue = "username", payload.Username
		}

		tables, err := findUserTables(ctx, dbPool)
		if err != nil {
			return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
				"status":  "error",
				"code":    databaseErrorCode(err),
				"message": databaseErrorMessage(err),
				"error":   err.Error(),
			})
		}
		tables, err = filterUserTables(tables, queryList(c, "schema", "schemas"), queryList(c, "table", "tables"))
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"status": "error", "code": "invalid_request", "message": err.Error(),
			})
		}
		if len(tables) == 0 {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"status": "error", "code": "no_user_tables",
				"message": "No user tables found",
			})
		}

		results := make([]seedTableResult, 0, len(tables))
		createdCount := 0
		actualUserTagID := payload.UserTagID
		if conflictOnUsername {
			actualUserTagID = ""
		}
		for _, table := range tables {
			created, tableUserTagID, err := upsertUser(ctx, dbPool, table, payload, conflictOnUsername)
			if err != nil {
				return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
					"status":  "error",
					"code":    databaseErrorCode(err),
					"message": fmt.Sprintf("Failed updating %s.%s", table.schema, table.name),
					"error":   err.Error(),
				})
			}
			if actualUserTagID == "" {
				actualUserTagID = tableUserTagID
			}
			status := "updated"
			if created {
				status = "created"
				createdCount++
			}
			results = append(results, seedTableResult{Schema: table.schema, Table: table.name, Status: status})
		}

		statusCode := fiber.StatusOK
		if createdCount > 0 {
			statusCode = fiber.StatusCreated
		}
		return c.Status(statusCode).JSON(fiber.Map{
			"status":    "success",
			"code":      "user_seeded",
			"message":   "User data was seeded successfully",
			"userTagId": actualUserTagID,
			"identity": fiber.Map{
				"field": seedIdentityField,
				"value": seedIdentityValue,
			},
			"tables": fiber.Map{
				"total":   len(results),
				"created": createdCount,
				"updated": len(results) - createdCount,
				"results": results,
			},
		})
	})

	app.Get("/user", func(c *fiber.Ctx) error {
		userTagID := strings.TrimSpace(c.Query("userTagId"))
		username := strings.TrimSpace(c.Query("username"))
		if userTagID == "" && username == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"status": "error", "code": "invalid_request",
				"message": "userTagId or username is required",
			})
		}
		identityColumn, identityValue := "user_tag_id", userTagID
		if identityValue == "" {
			identityColumn, identityValue = "username", username
		}

		tables, err := findUserTables(ctx, dbPool)
		if err != nil {
			return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
				"status":  "error",
				"code":    databaseErrorCode(err),
				"message": databaseErrorMessage(err),
				"error":   err.Error(),
			})
		}
		tables, err = filterUserTables(tables, queryList(c, "schema", "schemas"), queryList(c, "table", "tables"))
		if err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"status": "error", "code": "invalid_request", "message": err.Error(),
			})
		}
		if len(tables) == 0 {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"status": "error", "code": "no_user_tables",
				"message": "No user tables found",
			})
		}

		fields := queryList(c, "field", "fields")
		for _, field := range fields {
			if _, ok := payloadColumns[field]; !ok {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
					"status": "error", "code": "invalid_request",
					"message": fmt.Sprintf("unsupported user payload member %q", field),
				})
			}
		}
		data := make(map[string]map[string]any, len(tables))
		for _, table := range tables {
			value, err := readUserTable(ctx, dbPool, table, identityColumn, identityValue, fields)
			if err == pgx.ErrNoRows {
				continue
			}
			if err != nil {
				return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
					"status":  "error",
					"code":    databaseErrorCode(err),
					"message": fmt.Sprintf("Failed reading %s.%s", table.schema, table.name),
					"error":   err.Error(),
				})
			}
			data[table.schema+"."+table.name] = value
		}
		if len(data) == 0 {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"status": "error", "code": "user_not_found",
				"message": "User not found",
			})
		}

		return c.JSON(fiber.Map{
			"status":  "success",
			"code":    "user_found",
			"message": "User data was found successfully",
			"identity": fiber.Map{
				"field": identityColumn,
				"value": identityValue,
			},
			"tables": len(data),
			"data":   data,
		})
	})

	// 
	port := strings.TrimSpace(os.Getenv("SEEDER_PORT"))
	if port == "" {
		port = "6969"
	}
	log.Fatal(app.Listen(":" + port))
}
