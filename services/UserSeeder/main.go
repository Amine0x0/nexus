// package main

// import (
// 	"context"
// 	"errors"
// 	"fmt"
// 	"log"
// 	"net"
// 	"net/url"
// 	"os"
// 	"strings"

// 	"github.com/gofiber/fiber/v2"
// 	"github.com/google/uuid"
// 	"github.com/jackc/pgx/v5"
// 	"github.com/jackc/pgx/v5/pgconn"
// 	"github.com/jackc/pgx/v5/pgxpool"
// )

// type UserPayload struct {
// 	UserTagID string  `json:"userTagId"`
// 	Username  string  `json:"username"`
// 	Email     string  `json:"email"`
// 	AvatarURL *string `json:"avatarUrl"`
// }

// type userTable struct {
// 	schema string
// 	name   string
// }

// type sqlLiteral string

// func quoteIdentifier(value string) string {
// 	return `"` + strings.ReplaceAll(value, `"`, `""`) + `"`
// }

// func findUserTables(ctx context.Context, dbPool *pgxpool.Pool) ([]userTable, error) {
// 	rows, err := dbPool.Query(ctx, `
// 		SELECT DISTINCT table_schema, table_name
// 		FROM information_schema.columns
// 		WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
// 			AND column_name IN ('user_tag_id', 'username')
// 		GROUP BY table_schema, table_name
// 		HAVING COUNT(DISTINCT column_name) = 2
// 		ORDER BY table_schema, table_name
// 	`)
// 	if err != nil {
// 		return nil, err
// 	}
// 	defer rows.Close()

// 	var tables []userTable
// 	for rows.Next() {
// 		var table userTable
// 		if err := rows.Scan(&table.schema, &table.name); err != nil {
// 			return nil, err
// 		}
// 		tables = append(tables, table)
// 	}
// 	if err := rows.Err(); err != nil {
// 		return nil, err
// 	}
// 	return tables, nil
// }

// func filterUserTables(tables []userTable, schemas, names []string) ([]userTable, error) {
// 	schemaFilter := make(map[string]bool, len(schemas))
// 	for _, schema := range schemas {
// 		schemaFilter[schema] = true
// 	}
// 	nameFilter := make(map[string]bool, len(names))
// 	qualifiedFilter := make(map[userTable]bool)
// 	for _, name := range names {
// 		parts := strings.Split(name, ".")
// 		if len(parts) == 1 {
// 			nameFilter[name] = true
// 			continue
// 		}
// 		if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
// 			return nil, fmt.Errorf("invalid table selector %q; use tableName or schema.table", name)
// 		}
// 		if len(schemaFilter) > 0 && !schemaFilter[parts[0]] {
// 			return nil, fmt.Errorf("table selector %q conflicts with the selected schema", name)
// 		}
// 		qualifiedFilter[userTable{schema: parts[0], name: parts[1]}] = true
// 	}

// 	filtered := make([]userTable, 0, len(tables))
// 	for _, table := range tables {
// 		if len(qualifiedFilter) > 0 && qualifiedFilter[table] {
// 			filtered = append(filtered, table)
// 			continue
// 		}
// 		if len(qualifiedFilter) > 0 && len(nameFilter) == 0 {
// 			continue
// 		}
// 		if len(schemaFilter) > 0 && !schemaFilter[table.schema] {
// 			continue
// 		}
// 		if len(nameFilter) > 0 && !nameFilter[table.name] {
// 			continue
// 		}
// 		filtered = append(filtered, table)
// 	}
// 	return filtered, nil
// }

// func queryList(c *fiber.Ctx, names ...string) []string {
// 	seen := make(map[string]bool)
// 	var values []string
// 	for _, name := range names {
// 		for _, value := range strings.Split(c.Query(name), ",") {
// 			value = strings.TrimSpace(value)
// 			if value != "" && !seen[value] {
// 				seen[value] = true
// 				values = append(values, value)
// 			}
// 		}
// 	}
// 	return values
// }

// func tableColumns(ctx context.Context, dbPool *pgxpool.Pool, table userTable) (map[string]bool, error) {
// 	rows, err := dbPool.Query(ctx, `
// 		SELECT column_name
// 		FROM information_schema.columns
// 		WHERE table_schema = $1 AND table_name = $2
// 	`, table.schema, table.name)
// 	if err != nil {
// 		return nil, err
// 	}
// 	defer rows.Close()

// 	columns := make(map[string]bool)
// 	for rows.Next() {
// 		var column string
// 		if err := rows.Scan(&column); err != nil {
// 			return nil, err
// 		}
// 		columns[column] = true
// 	}
// 	if err := rows.Err(); err != nil {
// 		return nil, err
// 	}
// 	return columns, nil
// }

// var payloadColumns = map[string]string{
// 	"userTagId": "user_tag_id",
// 	"username":  "username",
// 	"email":     "email",
// 	"avatarUrl": "avatar_url",
// }

// func readUserTable(ctx context.Context, dbPool *pgxpool.Pool, table userTable, identityColumn, identityValue string, requestedFields []string) (map[string]any, error) {
// 	columns, err := tableColumns(ctx, dbPool, table)
// 	if err != nil {
// 		return nil, err
// 	}

// 	var selected []string
// 	if len(requestedFields) == 0 {
// 		for _, column := range payloadColumns {
// 			if columns[column] {
// 				selected = append(selected, column)
// 			}
// 		}
// 	} else {
// 		for _, field := range requestedFields {
// 			column, ok := payloadColumns[field]
// 			if !ok {
// 				return nil, fmt.Errorf("unsupported user payload member %q", field)
// 			}
// 			if columns[column] {
// 				selected = append(selected, column)
// 			}
// 		}
// 	}
// 	if len(selected) == 0 {
// 		return nil, fmt.Errorf("no requested user payload members exist in %s.%s", table.schema, table.name)
// 	}

// 	quotedColumns := make([]string, len(selected))
// 	rawValues := make([]any, len(selected))
// 	scanTargets := make([]any, len(selected))
// 	for i, column := range selected {
// 		quotedColumns[i] = quoteIdentifier(column)
// 		scanTargets[i] = &rawValues[i]
// 	}
// 	query := fmt.Sprintf(
// 		`SELECT %s FROM %s WHERE %s = $1`,
// 		strings.Join(quotedColumns, ", "),
// 		quoteIdentifier(table.schema)+"."+quoteIdentifier(table.name),
// 		quoteIdentifier(identityColumn),
// 	)
// 	row := dbPool.QueryRow(ctx, query, identityValue)
// 	if err := row.Scan(scanTargets...); err != nil {
// 		if err == pgx.ErrNoRows {
// 			return nil, pgx.ErrNoRows
// 		}
// 		return nil, err
// 	}

// 	result := make(map[string]any, len(selected))
// 	for i, column := range selected {
// 		var field string
// 		for jsonField, dbColumn := range payloadColumns {
// 			if dbColumn == column {
// 				field = jsonField
// 				break
// 			}
// 		}
// 		rawValue := rawValues[i]
// 		switch value := rawValue.(type) {
// 		case []byte:
// 			result[field] = string(value)
// 		default:
// 			result[field] = value
// 		}
// 	}
// 	return result, nil
// }

// func upsertUser(ctx context.Context, dbPool *pgxpool.Pool, table userTable, payload UserPayload, conflictOnUsername bool) (bool, string, error) {
// 	columns, err := tableColumns(ctx, dbPool, table)
// 	if err != nil {
// 		return false, "", err
// 	}

// 	userTagID := payload.UserTagID
// 	conflictColumn := "user_tag_id"
// 	if conflictOnUsername {
// 		conflictColumn = "username"
// 	}

// 	insertColumns := []string{"user_tag_id", "username"}
// 	values := []any{userTagID, payload.Username}
// 	updateColumns := []string{"username"}

// 	if columns["id"] {
// 		insertColumns = append([]string{"id"}, insertColumns...)
// 		values = append([]any{uuid.NewString()}, values...)
// 	}
// 	if columns["email"] {
// 		insertColumns = append(insertColumns, "email")
// 		values = append(values, payload.Email)
// 		updateColumns = append(updateColumns, "email")
// 	}
// 	if columns["avatar_url"] {
// 		insertColumns = append(insertColumns, "avatar_url")
// 		values = append(values, payload.AvatarURL)
// 		updateColumns = append(updateColumns, "avatar_url")
// 	}
// 	if columns["updated_at"] {
// 		insertColumns = append(insertColumns, "updated_at")
// 		values = append(values, sqlLiteral("CURRENT_TIMESTAMP"))
// 		updateColumns = append(updateColumns, "updated_at")
// 	}

// 	quotedTable := quoteIdentifier(table.schema) + "." + quoteIdentifier(table.name)
// 	quotedColumns := make([]string, len(insertColumns))
// 	for i, column := range insertColumns {
// 		quotedColumns[i] = quoteIdentifier(column)
// 	}
// 	updates := make([]string, len(updateColumns))
// 	for i, column := range updateColumns {
// 		quotedColumn := quoteIdentifier(column)
// 		updates[i] = quotedColumn + " = EXCLUDED." + quotedColumn
// 	}
// 	placeholders := make([]string, len(values))
// 	queryValues := make([]any, 0, len(values))
// 	for i, value := range values {
// 		if literal, ok := value.(sqlLiteral); ok {
// 			placeholders[i] = string(literal)
// 			continue
// 		}
// 		queryValues = append(queryValues, value)
// 		placeholders[i] = fmt.Sprintf("$%d", len(queryValues))
// 	}

// 	query := fmt.Sprintf(
// 		`INSERT INTO %s (%s) VALUES (%s)
// 		 ON CONFLICT (%s) DO UPDATE SET %s
// 		 RETURNING (xmax = 0), %s`,
// 		quotedTable,
// 		strings.Join(quotedColumns, ", "),
// 		strings.Join(placeholders, ", "),
// 		quoteIdentifier(conflictColumn),
// 		strings.Join(updates, ", "),
// 		quoteIdentifier("user_tag_id"),
// 	)
// 	var created bool
// 	var actualUserTagID string
// 	err = dbPool.QueryRow(ctx, query, queryValues...).Scan(&created, &actualUserTagID)
// 	return created, actualUserTagID, err
// }

// type seedTableResult struct {
// 	Schema string `json:"schema"`
// 	Table  string `json:"table"`
// 	Status string `json:"status"`
// }

// func isDatabaseUnavailable(err error) bool {
// 	if errors.Is(err, context.Canceled) || errors.Is(err, context.DeadlineExceeded) {
// 		return true
// 	}
// 	var connectError *pgconn.ConnectError
// 	if errors.As(err, &connectError) {
// 		return true
// 	}
// 	var networkError net.Error
// 	return errors.As(err, &networkError)
// }

// func databaseErrorStatus(err error) int {
// 	if isDatabaseUnavailable(err) {
// 		return fiber.StatusServiceUnavailable
// 	}
// 	return fiber.StatusInternalServerError
// }

// func databaseErrorCode(err error) string {
// 	if isDatabaseUnavailable(err) {
// 		return "database_unavailable"
// 	}
// 	return "database_operation_failed"
// }

// func databaseErrorMessage(err error) string {
// 	if isDatabaseUnavailable(err) {
// 		return "The database is unavailable"
// 	}
// 	return "The database operation failed"
// }


// func databaseDSN() string {
// 	dsn := strings.TrimSpace(os.Getenv("SEEDER_DATABASE_URL"))
// 	if dsn == "" {
// 		log.Fatal("SEEDER_DATABASE_URL is not set; refusing to start on a hardcoded credential")
// 	}
// 	return dsn
// }
//  // [fahd]see this clarification 
// func logDatabaseTarget(ctx context.Context, dsn string, dbPool *pgxpool.Pool) {
// 	target, err := url.Parse(dsn)
// 	if err != nil {
// 		log.Printf("SEEDER_DATABASE_URL is not a valid URL: %v", err)
// 		return
// 	}
// 	who := "unknown"
// 	if target.User != nil {
// 		who = target.User.Username()
// 	}
// 	where := target.Host + target.Path
// 	if err := dbPool.Ping(ctx); err != nil {
// 		log.Printf("database %s unreachable at startup as %q: %v; /seed answers 503 until it recovers", where, who, err)
// 		return
// 	}
// 	log.Printf("database %s ready as %q", where, who)
// }

// func main() {
// 	ctx := context.Background()

// 	dsn := databaseDSN()
// 	dbPool, err := pgxpool.New(ctx, dsn)
// 	if err != nil {
// 		log.Fatalf("Failed to create database pool: %v", err)
// 	}
// 	defer dbPool.Close()
// 	logDatabaseTarget(ctx, dsn, dbPool)

// 	app := fiber.New()

// 	app.Post("/seed", func(c *fiber.Ctx) error {
// 		/*
// 			request ==> header ==? hash
// 			value = dec(had);
// 			check value ? valid ==> pass : not valid refuse
// 			this should make sure that the caller for creation is the auth service.
// 			pay attention to the DELETE we will need it 
// 		*/
// 		var payload UserPayload
// 		if err := c.BodyParser(&payload); err != nil {
// 			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
// 				"status": "error", "code": "invalid_request",
// 				"message": "Request body must be valid JSON", "error": err.Error(),
// 			})
// 		}
// 		if strings.TrimSpace(payload.Username) == "" {
// 			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
// 				"status": "error", "code": "invalid_request",
// 				"message": "username is required",
// 			})
// 		}
// 		conflictOnUsername := payload.UserTagID == ""
// 		if conflictOnUsername {
// 			payload.UserTagID = uuid.NewString()
// 		}
// 		seedIdentityField, seedIdentityValue := "userTagId", payload.UserTagID
// 		if conflictOnUsername {
// 			seedIdentityField, seedIdentityValue = "username", payload.Username
// 		}

// 		tables, err := findUserTables(ctx, dbPool)
// 		if err != nil {
// 			return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
// 				"status":  "error",
// 				"code":    databaseErrorCode(err),
// 				"message": databaseErrorMessage(err),
// 				"error":   err.Error(),
// 			})
// 		}
// 		tables, err = filterUserTables(tables, queryList(c, "schema", "schemas"), queryList(c, "table", "tables"))
// 		if err != nil {
// 			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
// 				"status": "error", "code": "invalid_request", "message": err.Error(),
// 			})
// 		}
// 		if len(tables) == 0 {
// 			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
// 				"status": "error", "code": "no_user_tables",
// 				"message": "No user tables found",
// 			})
// 		}

// 		results := make([]seedTableResult, 0, len(tables))
// 		createdCount := 0
// 		actualUserTagID := payload.UserTagID
// 		if conflictOnUsername {
// 			actualUserTagID = ""
// 		}
// 		for _, table := range tables {
// 			created, tableUserTagID, err := upsertUser(ctx, dbPool, table, payload, conflictOnUsername)
// 			if err != nil {
// 				return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
// 					"status":  "error",
// 					"code":    databaseErrorCode(err),
// 					"message": fmt.Sprintf("Failed updating %s.%s", table.schema, table.name),
// 					"error":   err.Error(),
// 				})
// 			}
// 			if actualUserTagID == "" {
// 				actualUserTagID = tableUserTagID
// 			}
// 			status := "updated"
// 			if created {
// 				status = "created"
// 				createdCount++
// 			}
// 			results = append(results, seedTableResult{Schema: table.schema, Table: table.name, Status: status})
// 		}

// 		statusCode := fiber.StatusOK
// 		if createdCount > 0 {
// 			statusCode = fiber.StatusCreated
// 		}
// 		return c.Status(statusCode).JSON(fiber.Map{
// 			"status":    "success",
// 			"code":      "user_seeded",
// 			"message":   "User data was seeded successfully",
// 			"userTagId": actualUserTagID,
// 			"identity": fiber.Map{
// 				"field": seedIdentityField,
// 				"value": seedIdentityValue,
// 			},
// 			"tables": fiber.Map{
// 				"total":   len(results),
// 				"created": createdCount,
// 				"updated": len(results) - createdCount,
// 				"results": results,
// 			},
// 		})
// 	})

// 	app.Get("/user", func(c *fiber.Ctx) error {
// 		userTagID := strings.TrimSpace(c.Query("userTagId"))
// 		username := strings.TrimSpace(c.Query("username"))
// 		if userTagID == "" && username == "" {
// 			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
// 				"status": "error", "code": "invalid_request",
// 				"message": "userTagId or username is required",
// 			})
// 		}
// 		identityColumn, identityValue := "user_tag_id", userTagID
// 		if identityValue == "" {
// 			identityColumn, identityValue = "username", username
// 		}

// 		tables, err := findUserTables(ctx, dbPool)
// 		if err != nil {
// 			return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
// 				"status":  "error",
// 				"code":    databaseErrorCode(err),
// 				"message": databaseErrorMessage(err),
// 				"error":   err.Error(),
// 			})
// 		}
// 		tables, err = filterUserTables(tables, queryList(c, "schema", "schemas"), queryList(c, "table", "tables"))
// 		if err != nil {
// 			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
// 				"status": "error", "code": "invalid_request", "message": err.Error(),
// 			})
// 		}
// 		if len(tables) == 0 {
// 			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
// 				"status": "error", "code": "no_user_tables",
// 				"message": "No user tables found",
// 			})
// 		}

// 		fields := queryList(c, "field", "fields")
// 		for _, field := range fields {
// 			if _, ok := payloadColumns[field]; !ok {
// 				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
// 					"status": "error", "code": "invalid_request",
// 					"message": fmt.Sprintf("unsupported user payload member %q", field),
// 				})
// 			}
// 		}
// 		data := make(map[string]map[string]any, len(tables))
// 		for _, table := range tables {
// 			value, err := readUserTable(ctx, dbPool, table, identityColumn, identityValue, fields)
// 			if err == pgx.ErrNoRows {
// 				continue
// 			}
// 			if err != nil {
// 				return c.Status(databaseErrorStatus(err)).JSON(fiber.Map{
// 					"status":  "error",
// 					"code":    databaseErrorCode(err),
// 					"message": fmt.Sprintf("Failed reading %s.%s", table.schema, table.name),
// 					"error":   err.Error(),
// 				})
// 			}
// 			data[table.schema+"."+table.name] = value
// 		}
// 		if len(data) == 0 {
// 			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
// 				"status": "error", "code": "user_not_found",
// 				"message": "User not found",
// 			})
// 		}

// 		return c.JSON(fiber.Map{
// 			"status":  "success",
// 			"code":    "user_found",
// 			"message": "User data was found successfully",
// 			"identity": fiber.Map{
// 				"field": identityColumn,
// 				"value": identityValue,
// 			},
// 			"tables": len(data),
// 			"data":   data,
// 		})
// 	})

// 	// 
// 	port := strings.TrimSpace(os.Getenv("SEEDER_PORT"))
// 	if port == "" {
// 		port = "6969"
// 	}
// 	log.Fatal(app.Listen(":" + port))
// }



package main

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net"
	"net/url"
	"os"
	"sort"
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

// ---------- types ----------

type UserPayload struct {
	UserTagID string  `json:"userTagId"`
	Username  string  `json:"username"`
	Email     string  `json:"email"`
	AvatarURL *string `json:"avatarUrl"`
}

type patchBody struct {
	UserTagID string         `json:"userTagId"`
	Fields    map[string]any `json:"fields"`
}

type userTable struct {
	schema string
	name   string
}

// catalog: table -> column -> data_type. Only tables having user_tag_id.
type catalog map[userTable]map[string]string

type fieldRef struct {
	col  string
	spec string // key as sent by caller
}

type sqlLiteral string

// querier: satisfied by *pgxpool.Pool and pgx.Tx.
type querier interface {
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
}

// ---------- errors ----------

type apiError struct {
	status  int
	code    string
	message string
}

func (e *apiError) Error() string { return e.message }

func apiErr(status int, code, format string, a ...any) *apiError {
	return &apiError{status: status, code: code, message: fmt.Sprintf(format, a...)}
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

func respondError(c *fiber.Ctx, err error) error {
	var ae *apiError
	if errors.As(err, &ae) {
		return c.Status(ae.status).JSON(fiber.Map{
			"status": "error", "code": ae.code, "message": ae.message,
		})
	}
	log.Printf("%s %s: %v", c.Method(), c.Path(), err) // internals stay in logs
	if isDatabaseUnavailable(err) {
		return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
			"status": "error", "code": "database_unavailable", "message": "The database is unavailable",
		})
	}
	return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
		"status": "error", "code": "database_operation_failed", "message": "The database operation failed",
	})
}

// ---------- auth ----------

func requireKey(header, secret string) fiber.Handler {
	want := sha256.Sum256([]byte(secret))
	return func(c *fiber.Ctx) error {
		got := sha256.Sum256([]byte(c.Get(header)))
		if subtle.ConstantTimeCompare(got[:], want[:]) != 1 {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"status": "error", "code": "unauthorized", "message": "Invalid credentials",
			})
		}
		return c.Next()
	}
}

func callerName(c *fiber.Ctx) string {
	v := strings.TrimSpace(c.Get("X-Seeder-Caller"))
	if v == "" {
		return "unknown"
	}
	if len(v) > 64 {
		v = v[:64]
	}
	return v
}

// ---------- sql helpers ----------

func quoteIdentifier(value string) string {
	return `"` + strings.ReplaceAll(value, `"`, `""`) + `"`
}

func tableRef(t userTable) string {
	return quoteIdentifier(t.schema) + "." + quoteIdentifier(t.name)
}

func tableKey(t userTable) string { return t.schema + "." + t.name }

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

// ---------- discovery ----------

func loadCatalog(ctx context.Context, q querier) (catalog, error) {
	rows, err := q.Query(ctx, `
		SELECT c.table_schema, c.table_name, c.column_name, c.data_type
		FROM information_schema.columns c
		JOIN information_schema.tables t
		  ON t.table_schema = c.table_schema
		 AND t.table_name = c.table_name
		 AND t.table_type = 'BASE TABLE'
		WHERE c.table_schema NOT IN ('pg_catalog', 'information_schema', 'seeder')
		  AND c.table_schema NOT LIKE 'pg_toast%'
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	all := make(catalog)
	for rows.Next() {
		var schema, table, column, dataType string
		if err := rows.Scan(&schema, &table, &column, &dataType); err != nil {
			return nil, err
		}
		t := userTable{schema, table}
		if all[t] == nil {
			all[t] = make(map[string]string)
		}
		all[t][column] = dataType
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	for t, cols := range all {
		if _, ok := cols["user_tag_id"]; !ok {
			delete(all, t)
		}
	}
	return all, nil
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

// scopedTables: catalog tables having all `need` columns, narrowed by ?schema= / ?table=.
func scopedTables(cat catalog, c *fiber.Ctx, need ...string) ([]userTable, error) {
	var tables []userTable
outer:
	for t, cols := range cat {
		for _, n := range need {
			if _, ok := cols[n]; !ok {
				continue outer
			}
		}
		tables = append(tables, t)
	}
	sortTables(tables)
	tables, err := filterUserTables(tables, queryList(c, "schema", "schemas"), queryList(c, "table", "tables"))
	if err != nil {
		return nil, apiErr(fiber.StatusBadRequest, "invalid_request", "%s", err.Error())
	}
	if len(tables) == 0 {
		return nil, apiErr(fiber.StatusNotFound, "no_user_tables", "No user tables found")
	}
	return tables, nil
}

func sortTables(t []userTable) {
	sort.Slice(t, func(i, j int) bool {
		if t[i].schema != t[j].schema {
			return t[i].schema < t[j].schema
		}
		return t[i].name < t[j].name
	})
}

func sortedRefTables(m map[userTable][]fieldRef) []userTable {
	out := make([]userTable, 0, len(m))
	for t := range m {
		out = append(out, t)
	}
	sortTables(out)
	return out
}

// ---------- protected columns ----------

func isCredential(col string) bool {
	c := strings.ToLower(col)
	return strings.HasPrefix(c, "password") ||
		strings.HasSuffix(c, "_hash") ||
		strings.HasSuffix(c, "_token") ||
		strings.HasSuffix(c, "_secret")
}

func isImmutable(col string) bool {
	switch strings.ToLower(col) {
	case "id", "user_tag_id", "created_at", "updated_at":
		return true
	}
	return false
}

// resolveFields: spec -> concrete (table, column) pairs.
//   bare:   avatar_url          -> every scoped table having the column
//   path:   schema.table.column -> that table only
func resolveFields(cat catalog, scoped []userTable, specs []string, write bool) (map[userTable][]fieldRef, error) {
	out := make(map[userTable][]fieldRef)
	seen := make(map[userTable]map[string]bool)
	add := func(t userTable, col, spec string) {
		if seen[t] == nil {
			seen[t] = make(map[string]bool)
		}
		if seen[t][col] {
			return
		}
		seen[t][col] = true
		out[t] = append(out[t], fieldRef{col: col, spec: spec})
	}

	for _, spec := range specs {
		parts := strings.Split(spec, ".")
		var col string
		switch len(parts) {
		case 1:
			col = parts[0]
		case 3:
			col = parts[2]
		default:
			return nil, apiErr(fiber.StatusBadRequest, "invalid_request",
				"invalid field %q; use column or schema.table.column", spec)
		}
		if col == "" {
			return nil, apiErr(fiber.StatusBadRequest, "invalid_request", "invalid field %q", spec)
		}
		if isCredential(col) || (write && isImmutable(col)) {
			return nil, apiErr(fiber.StatusForbidden, "protected_column", "column %q is protected", col)
		}

		if len(parts) == 1 {
			hit := false
			for _, t := range scoped {
				if _, ok := cat[t][col]; ok {
					add(t, col, spec)
					hit = true
				}
			}
			if !hit {
				return nil, apiErr(fiber.StatusBadRequest, "unknown_column", "column %q not found", col)
			}
			continue
		}

		t := userTable{schema: parts[0], name: parts[1]}
		cols, ok := cat[t]
		if !ok {
			return nil, apiErr(fiber.StatusBadRequest, "unknown_table", "table %s.%s not found", t.schema, t.name)
		}
		if _, ok := cols[col]; !ok {
			return nil, apiErr(fiber.StatusBadRequest, "unknown_column", "column %q not found in %s.%s", col, t.schema, t.name)
		}
		add(t, col, spec)
	}
	return out, nil
}

// ---------- audit ----------

func ensureAudit(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `
		CREATE SCHEMA IF NOT EXISTS seeder;
		CREATE TABLE IF NOT EXISTS seeder.audit (
			id         BIGSERIAL PRIMARY KEY,
			ts         TIMESTAMPTZ NOT NULL DEFAULT now(),
			action     TEXT NOT NULL,
			user_tag_id TEXT NOT NULL,
			caller     TEXT NOT NULL DEFAULT '',
			tables     JSONB NOT NULL DEFAULT '[]',
			row_counts JSONB NOT NULL DEFAULT '{}',
			detail     JSONB
		);
		CREATE INDEX IF NOT EXISTS audit_user_tag_id_idx ON seeder.audit (user_tag_id);
	`)
	return err
}

func writeAudit(ctx context.Context, q querier, action, userTagID, caller string, counts map[string]int64, detail any) error {
	tables := make([]string, 0, len(counts))
	for k := range counts {
		tables = append(tables, k)
	}
	sort.Strings(tables)
	tj, _ := json.Marshal(tables)
	cj, _ := json.Marshal(counts)
	dj, _ := json.Marshal(detail)
	_, err := q.Exec(ctx, `
		INSERT INTO seeder.audit (action, user_tag_id, caller, tables, row_counts, detail)
		VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6::jsonb)
	`, action, userTagID, caller, string(tj), string(cj), string(dj))
	return err
}

// ---------- seed ----------

func upsertUser(ctx context.Context, q querier, table userTable, columns map[string]string, payload UserPayload, conflictOnUsername bool) (bool, string, error) {
	conflictColumn := "user_tag_id"
	if conflictOnUsername {
		conflictColumn = "username"
	}

	insertColumns := []string{"user_tag_id", "username"}
	values := []any{payload.UserTagID, payload.Username}
	updateColumns := []string{"username"}

	if _, ok := columns["id"]; ok {
		insertColumns = append([]string{"id"}, insertColumns...)
		values = append([]any{uuid.NewString()}, values...)
	}
	if _, ok := columns["email"]; ok {
		insertColumns = append(insertColumns, "email")
		values = append(values, payload.Email)
		updateColumns = append(updateColumns, "email")
	}
	if _, ok := columns["avatar_url"]; ok {
		insertColumns = append(insertColumns, "avatar_url")
		values = append(values, payload.AvatarURL)
		updateColumns = append(updateColumns, "avatar_url")
	}
	if _, ok := columns["updated_at"]; ok {
		insertColumns = append(insertColumns, "updated_at")
		values = append(values, sqlLiteral("CURRENT_TIMESTAMP"))
		updateColumns = append(updateColumns, "updated_at")
	}

	quotedColumns := make([]string, len(insertColumns))
	for i, column := range insertColumns {
		quotedColumns[i] = quoteIdentifier(column)
	}
	updates := make([]string, len(updateColumns))
	for i, column := range updateColumns {
		qc := quoteIdentifier(column)
		updates[i] = qc + " = EXCLUDED." + qc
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
		tableRef(table),
		strings.Join(quotedColumns, ", "),
		strings.Join(placeholders, ", "),
		quoteIdentifier(conflictColumn),
		strings.Join(updates, ", "),
		quoteIdentifier("user_tag_id"),
	)
	var created bool
	var actualUserTagID string
	err := q.QueryRow(ctx, query, queryValues...).Scan(&created, &actualUserTagID)
	return created, actualUserTagID, err
}

type seedTableResult struct {
	Schema string `json:"schema"`
	Table  string `json:"table"`
	Status string `json:"status"`
}

func seedHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		ctx := c.UserContext()

		var payload UserPayload
		if err := c.BodyParser(&payload); err != nil {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "Request body must be valid JSON"))
		}
		if strings.TrimSpace(payload.Username) == "" {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "username is required"))
		}
		conflictOnUsername := payload.UserTagID == ""
		if conflictOnUsername {
			payload.UserTagID = uuid.NewString()
		}
		identityField, identityValue := "userTagId", payload.UserTagID
		if conflictOnUsername {
			identityField, identityValue = "username", payload.Username
		}

		cat, err := loadCatalog(ctx, pool)
		if err != nil {
			return respondError(c, err)
		}
		tables, err := scopedTables(cat, c, "username")
		if err != nil {
			return respondError(c, err)
		}

		results := make([]seedTableResult, 0, len(tables))
		counts := make(map[string]int64, len(tables))
		createdCount := 0
		actualUserTagID := payload.UserTagID
		if conflictOnUsername {
			actualUserTagID = ""
		}

		err = pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
			for _, t := range tables {
				created, tagID, err := upsertUser(ctx, tx, t, cat[t], payload, conflictOnUsername)
				if err != nil {
					return fmt.Errorf("seed %s: %w", tableKey(t), err)
				}
				if actualUserTagID == "" {
					actualUserTagID = tagID
				}
				status := "updated"
				if created {
					status = "created"
					createdCount++
				}
				counts[tableKey(t)] = 1
				results = append(results, seedTableResult{Schema: t.schema, Table: t.name, Status: status})
			}
			return writeAudit(ctx, tx, "seed", actualUserTagID, callerName(c), counts, nil)
		})
		if err != nil {
			return respondError(c, err)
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
			"identity":  fiber.Map{"field": identityField, "value": identityValue},
			"tables": fiber.Map{
				"total":   len(results),
				"created": createdCount,
				"updated": len(results) - createdCount,
				"results": results,
			},
		})
	}
}

// ---------- read ----------

func readHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		ctx := c.UserContext()
		id := strings.TrimSpace(c.Query("userTagId"))
		specs := queryList(c, "field", "fields")
		if id == "" {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "userTagId is required"))
		}
		if len(specs) == 0 {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "fields is required"))
		}

		cat, err := loadCatalog(ctx, pool)
		if err != nil {
			return respondError(c, err)
		}
		scoped, err := scopedTables(cat, c)
		if err != nil {
			return respondError(c, err)
		}
		refs, err := resolveFields(cat, scoped, specs, false)
		if err != nil {
			return respondError(c, err)
		}

		data := make(map[string]map[string]any, len(refs))
		for _, t := range sortedRefTables(refs) {
			cols := make([]string, len(refs[t]))
			for i, r := range refs[t] {
				cols[i] = quoteIdentifier(r.col)
			}
			query := fmt.Sprintf(
				`SELECT to_jsonb(s) FROM (SELECT %s FROM %s WHERE %s = $1) s`,
				strings.Join(cols, ", "), tableRef(t), quoteIdentifier("user_tag_id"),
			)
			var row map[string]any
			if err := pool.QueryRow(ctx, query, id).Scan(&row); err != nil {
				if errors.Is(err, pgx.ErrNoRows) {
					continue
				}
				return respondError(c, err)
			}
			data[tableKey(t)] = row
		}
		if len(data) == 0 {
			return respondError(c, apiErr(fiber.StatusNotFound, "user_not_found", "User not found"))
		}
		return c.JSON(fiber.Map{
			"status":   "success",
			"code":     "user_found",
			"identity": fiber.Map{"field": "user_tag_id", "value": id},
			"tables":   len(data),
			"data":     data,
		})
	}
}

// ---------- patch ----------

func scalarParam(v any) any {
	switch x := v.(type) {
	case nil:
		return nil
	case string:
		return x
	case bool:
		return strconv.FormatBool(x)
	case float64:
		return strconv.FormatFloat(x, 'f', -1, 64)
	default:
		b, _ := json.Marshal(x)
		return string(b)
	}
}

func buildUpdate(t userTable, cols map[string]string, refs []fieldRef, userTagID string, fields map[string]any) (string, []any) {
	args := []any{userTagID}
	sets := make([]string, 0, len(refs)+1)
	for _, r := range refs {
		val := fields[r.spec]
		qc := quoteIdentifier(r.col)
		if cols[r.col] == "jsonb" {
			b, _ := json.Marshal(val)
			args = append(args, string(b))
			n := len(args)
			if _, isObj := val.(map[string]any); isObj {
				sets = append(sets, fmt.Sprintf(`%s = COALESCE(%s, '{}'::jsonb) || $%d::jsonb`, qc, qc, n))
			} else {
				sets = append(sets, fmt.Sprintf(`%s = $%d::jsonb`, qc, n))
			}
			continue
		}
		args = append(args, scalarParam(val))
		sets = append(sets, fmt.Sprintf(`%s = $%d`, qc, len(args)))
	}
	if _, ok := cols["updated_at"]; ok {
		sets = append(sets, `"updated_at" = CURRENT_TIMESTAMP`)
	}
	query := fmt.Sprintf(`UPDATE %s SET %s WHERE %s = $1`,
		tableRef(t), strings.Join(sets, ", "), quoteIdentifier("user_tag_id"))
	return query, args
}

func patchHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		ctx := c.UserContext()
		var body patchBody
		if err := c.BodyParser(&body); err != nil {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "Request body must be valid JSON"))
		}
		body.UserTagID = strings.TrimSpace(body.UserTagID)
		if body.UserTagID == "" {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "userTagId is required"))
		}
		if len(body.Fields) == 0 {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "fields is required"))
		}
		specs := make([]string, 0, len(body.Fields))
		for k := range body.Fields {
			specs = append(specs, k)
		}
		sort.Strings(specs)

		cat, err := loadCatalog(ctx, pool)
		if err != nil {
			return respondError(c, err)
		}
		scoped, err := scopedTables(cat, c)
		if err != nil {
			return respondError(c, err)
		}
		refs, err := resolveFields(cat, scoped, specs, true)
		if err != nil {
			return respondError(c, err)
		}

		counts := make(map[string]int64, len(refs))
		var results []fiber.Map
		err = pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
			var total int64
			for _, t := range sortedRefTables(refs) {
				query, args := buildUpdate(t, cat[t], refs[t], body.UserTagID, body.Fields)
				tag, err := tx.Exec(ctx, query, args...)
				if err != nil {
					return fmt.Errorf("patch %s: %w", tableKey(t), err)
				}
				n := tag.RowsAffected()
				total += n
				counts[tableKey(t)] = n
				results = append(results, fiber.Map{"schema": t.schema, "table": t.name, "updated": n})
			}
			if total == 0 {
				return apiErr(fiber.StatusNotFound, "user_not_found", "User not found")
			}
			return writeAudit(ctx, tx, "patch", body.UserTagID, callerName(c), counts, specs)
		})
		if err != nil {
			return respondError(c, err)
		}
		return c.JSON(fiber.Map{
			"status":   "success",
			"code":     "user_updated",
			"identity": fiber.Map{"field": "user_tag_id", "value": body.UserTagID},
			"tables":   results,
		})
	}
}

// ---------- delete ----------

func deleteHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		ctx := c.UserContext()
		id := strings.TrimSpace(c.Query("userTagId"))
		if id == "" {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "userTagId is required"))
		}
		dryRun := c.QueryBool("dryRun", false)

		cat, err := loadCatalog(ctx, pool)
		if err != nil {
			return respondError(c, err)
		}
		tables, err := scopedTables(cat, c)
		if err != nil {
			return respondError(c, err)
		}

		key, action := "deleted", "delete"
		if dryRun {
			key, action = "would_delete", "delete_dry_run"
		}
		counts := make(map[string]int64, len(tables))
		var results []fiber.Map
		var total int64

		err = pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
			for _, t := range tables {
				var n int64
				if dryRun {
					q := fmt.Sprintf(`SELECT count(*) FROM %s WHERE %s = $1`, tableRef(t), quoteIdentifier("user_tag_id"))
					if err := tx.QueryRow(ctx, q, id).Scan(&n); err != nil {
						return fmt.Errorf("count %s: %w", tableKey(t), err)
					}
				} else {
					q := fmt.Sprintf(`DELETE FROM %s WHERE %s = $1`, tableRef(t), quoteIdentifier("user_tag_id"))
					tag, err := tx.Exec(ctx, q, id)
					if err != nil {
						return fmt.Errorf("delete %s: %w", tableKey(t), err)
					}
					n = tag.RowsAffected()
				}
				total += n
				counts[tableKey(t)] = n
				results = append(results, fiber.Map{"schema": t.schema, "table": t.name, key: n})
			}
			if total == 0 && !dryRun {
				return apiErr(fiber.StatusNotFound, "user_not_found", "User not found")
			}
			return writeAudit(ctx, tx, action, id, callerName(c), counts, nil)
		})
		if err != nil {
			return respondError(c, err)
		}
		return c.JSON(fiber.Map{
			"status": "success",
			"code":   action,
			"dryRun": dryRun,
			"total":  total,
			"tables": results,
		})
	}
}

// ---------- startup ----------

func mustEnv(name string) string {
	v := strings.TrimSpace(os.Getenv(name))
	if v == "" {
		log.Fatalf("%s is not set", name)
	}
	return v
}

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
		log.Printf("database %s unreachable at startup as %q: %v; requests answer 503 until it recovers", where, who, err)
		return
	}
	log.Printf("database %s ready as %q", where, who)
}

func main() {
	ctx := context.Background()

	dsn := mustEnv("SEEDER_DATABASE_URL")
	userKey := mustEnv("SEEDER_KEY")
	adminKey := mustEnv("SEEDER_ADMIN_KEY")
	if userKey == adminKey {
		log.Fatal("SEEDER_KEY and SEEDER_ADMIN_KEY must differ")
	}

	dbPool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		log.Fatalf("Failed to create database pool: %v", err)
	}
	defer dbPool.Close()
	logDatabaseTarget(ctx, dsn, dbPool)

	if strings.ToLower(os.Getenv("SEEDER_BOOTSTRAP_AUDIT")) != "false" {
		if err := ensureAudit(ctx, dbPool); err != nil {
			log.Printf("audit bootstrap failed (create seeder.audit manually or fix privileges): %v", err)
		}
	}

	app := fiber.New()

	user := requireKey("X-Seeder-Key", userKey)
	admin := requireKey("X-Seeder-Admin-Key", adminKey)

	app.Post("/seed", user, seedHandler(dbPool))
	app.Get("/user", user, readHandler(dbPool))
	app.Patch("/user", user, patchHandler(dbPool))
	app.Delete("/user", admin, deleteHandler(dbPool))

	port := strings.TrimSpace(os.Getenv("SEEDER_PORT"))
	if port == "" {
		port = "6969"
	}
	log.Fatal(app.Listen(":" + port))
}