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
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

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

type AdminUser struct {
	UserTagID string `json:"userTagId"`
	Username  string `json:"username"`
	Email     string `json:"email"`
	Role      string `json:"role"`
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
//
//	bare:   avatar_url          -> every scoped table having the column
//	path:   schema.table.column -> that table only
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

		var removedFiles []string

		err = pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
			// Content rows that carry no user_tag_id (study) or that other users
			// still reference through a RESTRICT foreign key (chat) must go first.
			if !dryRun {
				// Only schemas in the caller's scope are cleaned, exactly like the
				// generic per-table deletes below.
				wanted := make(map[string]bool, len(tables))
				for _, t := range tables {
					wanted[t.schema] = true
				}
				var cleanupErr error
				removedFiles, cleanupErr = cleanupUserContent(ctx, tx, id, wanted)
				if cleanupErr != nil {
					return cleanupErr
				}
			}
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

		// The rows are committed; the blobs are removed best-effort so a missing or
		// read-only upload volume cannot make the deletion fail.
		for _, path := range removedFiles {
			if path == "" {
				continue
			}
			if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
				log.Printf("cleanup: could not remove %s: %v", path, err)
			}
		}

		return c.JSON(fiber.Map{
			"status":       "success",
			"code":         action,
			"dryRun":       dryRun,
			"total":        total,
			"removedFiles": len(removedFiles),
			"tables":       results,
		})
	}
}

// cleanupUserContent removes the rows a user owns that cannot be reached by the
// generic `DELETE ... WHERE user_tag_id` loop: chat rows are linked to the user
// by author_id/owner_id/created_by_id (RESTRICT foreign keys) and study rows
// store the raw tag in "userId" with no foreign key at all.
//
// It runs inside the deleteHandler transaction, before the user rows are
// removed, and returns the stored attachment paths so the caller can unlink the
// blobs after the commit. Calling it twice is safe: every statement is a plain
// DELETE that simply matches nothing the second time.
func cleanupUserContent(ctx context.Context, tx pgx.Tx, userTagID string, schemas map[string]bool) ([]string, error) {
	var paths []string

	if schemas["chat"] {
		// Collect the blobs first; the rows are gone after the deletes below.
		rows, err := tx.Query(ctx, `
			SELECT f.path FROM chat.file f
			JOIN chat.message m ON m.message_id = f.message_id
			WHERE m.author_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`, userTagID)
		if err != nil {
			return nil, fmt.Errorf("cleanup chat files: %w", err)
		}
		for rows.Next() {
			var path string
			if err := rows.Scan(&path); err != nil {
				rows.Close()
				return nil, fmt.Errorf("cleanup chat files: %w", err)
			}
			paths = append(paths, path)
		}
		rows.Close()
		if err := rows.Err(); err != nil {
			return nil, fmt.Errorf("cleanup chat files: %w", err)
		}

		// Order matters: reactions, attachments and memberships reference the
		// message/user rows; owned collectives cascade their channels and roles.
		statements := []string{
			`DELETE FROM chat.reaction WHERE user_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.file WHERE message_id IN (SELECT message_id FROM chat.message WHERE author_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1)))`,
			`DELETE FROM chat.message WHERE author_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.direct_channel_member WHERE user_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.member WHERE user_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.friend_request WHERE from_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1)) OR to_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.friendship WHERE user_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1)) OR friend_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.block WHERE blocker_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1)) OR blocked_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.guild_ban WHERE user_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1)) OR banned_by_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.invite WHERE created_by_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
			`DELETE FROM chat.guild WHERE owner_id IN (SELECT user_id FROM chat."user" WHERE user_tag_id IN ($1, '@' || $1))`,
		}
		for _, q := range statements {
			if _, err := tx.Exec(ctx, q, userTagID); err != nil {
				return nil, fmt.Errorf("cleanup chat: %w", err)
			}
		}
	}

	if schemas["study"] {
		statements := []string{
			`DELETE FROM study."NoteLink" WHERE "sourceNoteId" IN (SELECT id FROM study."Note" WHERE "userId" IN ($1, '@' || $1)) OR "targetNoteId" IN (SELECT id FROM study."Note" WHERE "userId" IN ($1, '@' || $1))`,
			`DELETE FROM study."Note" WHERE "userId" IN ($1, '@' || $1)`,
			`DELETE FROM study."Folder" WHERE "userId" IN ($1, '@' || $1)`,
			`DELETE FROM study."Roadmap" WHERE "userId" IN ($1, '@' || $1)`,
		}
		for _, q := range statements {
			if _, err := tx.Exec(ctx, q, userTagID); err != nil {
				return nil, fmt.Errorf("cleanup study: %w", err)
			}
		}
	}

	return paths, nil
}

func listUsersHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		rows, err := pool.Query(c.UserContext(), `
			SELECT user_tag_id, username, email, role::text
			FROM auth.users
			ORDER BY username
		`)
		if err != nil {
			return respondError(c, err)
		}
		defer rows.Close()

		users := make([]AdminUser, 0)
		for rows.Next() {
			var user AdminUser
			if err := rows.Scan(&user.UserTagID, &user.Username, &user.Email, &user.Role); err != nil {
				return respondError(c, err)
			}
			users = append(users, user)
		}
		if err := rows.Err(); err != nil {
			return respondError(c, err)
		}
		return c.JSON(fiber.Map{"status": "success", "users": users})
	}
}

// ---------- dashboard ----------

const dashboardQuery = `
WITH requested AS (
  SELECT trim(leading '@' FROM $1::text) AS user_tag_id
),
peer_candidates AS (
  SELECT
    COALESCE(su.id, friend.user_id::text) AS id,
    friend.user_tag_id,
    friend.username,
    su.email,
    friend.avatar_url,
    COALESCE(ss.role_title, friend.role_title) AS role_title,
    COALESCE(ss.status, friend.last_presence) AS status,
    au.role::text AS auth_role
  FROM chat.friendship f
  JOIN chat."user" requester ON requester.user_id = f.user_id
  JOIN chat."user" friend ON friend.user_id = f.friend_id
  CROSS JOIN requested r
  LEFT JOIN settings.users su
    ON trim(leading '@' FROM su.user_tag_id) = trim(leading '@' FROM friend.user_tag_id)
  LEFT JOIN settings.settings ss ON ss.user_id = su.id
  LEFT JOIN auth.users au
    ON trim(leading '@' FROM au.user_tag_id) = trim(leading '@' FROM friend.user_tag_id)
  WHERE trim(leading '@' FROM requester.user_tag_id) = r.user_tag_id
    AND friend.user_id <> requester.user_id
    AND EXISTS (
      SELECT 1
      FROM chat.friendship reciprocal
      WHERE reciprocal.user_id = friend.user_id
        AND reciprocal.friend_id = requester.user_id
    )
),
visible_peers AS (
  SELECT *
  FROM peer_candidates
  WHERE lower(COALESCE(username, '')) NOT LIKE '%admin%'
    AND lower(COALESCE(role_title, '')) NOT LIKE '%admin%'
    AND lower(COALESCE(auth_role, '')) NOT LIKE '%admin%'
  ORDER BY username
  LIMIT 10
)
SELECT jsonb_build_object(
  'profile', (
    SELECT jsonb_build_object(
      'username', COALESCE(NULLIF(cu.username, ''), NULLIF(su.username, ''), NULLIF(schu.username, ''), NULLIF(au.username, ''), ''),
      'email', COALESCE(NULLIF(su.email, ''), NULLIF(schu.email, ''), NULLIF(au.email, ''), ''),
      'avatarUrl', COALESCE(cu.avatar_url, su.avatar_url, schu.avatar_url, au.avatar_url, ''),
      'roleTitle', COALESCE(ss.role_title, cu.role_title, ''),
      'currentActivity', COALESCE(cu.current_activity, 'Online'),
      'status', COALESCE(ss.status, cu.last_presence, 'online')
    )
    FROM requested r
    LEFT JOIN auth.users au ON au.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
    LEFT JOIN settings.users su ON su.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
    LEFT JOIN settings.settings ss ON ss.user_id = su.id
    LEFT JOIN chat.user cu ON cu.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
    LEFT JOIN schedule.users schu ON schu.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
  ),
  'schedules', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'name', s.name,
      'title', s.name,
      'description', COALESCE(s.description, ''),
      'date', s.date,
      'startTime', s."startTime",
      'start_time', s."startTime",
      'duration', s.duration,
      'status', s.status::text,
      'tag', s.tag,
      'createdAt', s.created_at,
      'updatedAt', s.updated_at
    ) ORDER BY s.created_at DESC), '[]'::jsonb)
    FROM schedule.schedules s
    JOIN schedule.users u ON u.id = s.user_id
    CROSS JOIN requested r
    WHERE u.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
  ),
  'notes', (
    SELECT COALESCE(jsonb_agg(items.node ORDER BY items.section_order, items.created_at), '[]'::jsonb)
    FROM (
      SELECT
        0 AS section_order,
        f."createdAt" AS created_at,
        jsonb_build_object(
          'id', f.id,
          'name', f.name,
          'type', 'folder',
          'parentId', f."parentId"
        ) AS node
      FROM study."Folder" f
      CROSS JOIN requested r
      WHERE f."userId" IN (r.user_tag_id, '@' || r.user_tag_id)
      UNION ALL
      SELECT
        1 AS section_order,
        n."createdAt" AS created_at,
        jsonb_build_object(
          'id', n.id,
          'name', n.name,
          'type', 'note',
          'parentId', n."parentId",
          'content', CASE WHEN $2::boolean THEN n.content ELSE left(n.content, 120) END,
          'createdAt', n."createdAt",
          'updatedAt', n."updatedAt"
        ) AS node
      FROM study."Note" n
      CROSS JOIN requested r
      WHERE n."userId" IN (r.user_tag_id, '@' || r.user_tag_id)
    ) items
  ),
  'peers', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', p.id,
      'name', p.username,
      'username', p.username,
      'email', COALESCE(p.email, ''),
      'avatarUrl', COALESCE(p.avatar_url, ''),
      'avatar_url', COALESCE(p.avatar_url, ''),
      'status', COALESCE(p.status, 'online')
    ) ORDER BY p.username), '[]'::jsonb)
    FROM visible_peers p
  ),
  'roomsCount', (
    SELECT count(DISTINCT m.guild_id)
    FROM chat.member m
    JOIN chat.user cu ON cu.user_id = m.user_id
    CROSS JOIN requested r
    WHERE cu.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
  ),
'friendRequests', (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'requestId', fr.request_id,
          'fromId', fr.from_id,
          'toId', fr.to_id,
          'status', fr.status::text,
          'createdAt', fr.created_at,
          'fromUsername', sender.username,
          'fromAvatarUrl', COALESCE(sender.avatar_url, '')
        ) ORDER BY fr.created_at DESC
      ),
      '[]'::jsonb
    )
    FROM chat.friend_request fr
    JOIN chat."user" recipient ON recipient.user_id = fr.to_id
    JOIN chat."user" sender ON sender.user_id = fr.from_id
    CROSS JOIN requested r
    WHERE recipient.user_tag_id IN (r.user_tag_id, '@' || r.user_tag_id)
      AND fr.status = 'PENDING'::chat."FriendRequestStatus"
  )
)`

type dashboardSnapshot struct {
	Profile       map[string]any   `json:"profile"`
	Schedules     []map[string]any `json:"schedules"`
	Notes         []map[string]any `json:"notes"`
	Peers         []map[string]any `json:"peers"`
	FriendRequests []map[string]any `json:"friendRequests"`
	RoomsCount    int              `json:"roomsCount"`
}

type dashboardResponse struct {
	Profile        map[string]any   `json:"profile"`
	Schedules      []map[string]any `json:"schedules"`
	Notes          []map[string]any `json:"notes"`
	Peers          []map[string]any `json:"peers"`
	FriendRequests []map[string]any `json:"friendRequests"`
	Metrics        map[string]int   `json:"metrics"`
	Cached         bool             `json:"cached"`
}

var dashboardDurationParts = regexp.MustCompile(`^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?$`)

func dashboardDurationMinutes(value string) int {
	value = strings.ToLower(strings.TrimSpace(value))
	for _, suffix := range []string{" minutes", " minute", " mins", " min"} {
		if strings.HasSuffix(value, suffix) {
			value = strings.TrimSpace(strings.TrimSuffix(value, suffix))
			break
		}
	}
	if mins, err := strconv.Atoi(value); err == nil && mins > 0 {
		return mins
	}
	parts := dashboardDurationParts.FindStringSubmatch(value)
	if parts == nil || (parts[1] == "" && parts[2] == "") {
		return 60
	}
	hours, _ := strconv.Atoi(parts[1])
	minutes, _ := strconv.Atoi(parts[2])
	if hours*60+minutes == 0 {
		return 60
	}
	return hours*60 + minutes
}

func dashboardScheduleStart(dateValue, timeValue string, location *time.Location) (time.Time, bool) {
	timeValue = strings.ToUpper(strings.TrimSpace(timeValue))
	var clock time.Time
	var err error
	for _, layout := range []string{"3:04 PM", "03:04 PM", "15:04"} {
		clock, err = time.Parse(layout, timeValue)
		if err == nil {
			break
		}
	}
	if err != nil {
		return time.Time{}, false
	}
	dateValue = strings.TrimSpace(dateValue)
	if len(dateValue) < len("2006-01-02") {
		return time.Time{}, false
	}
	day, err := time.ParseInLocation("2006-01-02", dateValue[:10], location)
	if err != nil {
		return time.Time{}, false
	}
	return time.Date(day.Year(), day.Month(), day.Day(), clock.Hour(), clock.Minute(), 0, 0, location), true
}

func calculateDashboardScheduleStatus(dateValue, startTime, duration string, now time.Time) (string, string) {
	start, ok := dashboardScheduleStart(dateValue, startTime, now.Location())
	if !ok {
		return "upcoming", "Upcoming"
	}
	end := start.Add(time.Duration(dashboardDurationMinutes(duration)) * time.Minute)
	if now.Before(start) {
		return "upcoming", "Upcoming"
	}
	if !now.After(end) {
		return "now", "In Progress"
	}
	return "finished", "Finished"
}

func dashboardHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userTagID := strings.TrimSpace(c.Query("userTagId"))
		if userTagID == "" {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "userTagId is required"))
		}

		ctx, cancel := context.WithTimeout(c.UserContext(), 3*time.Second)
		defer cancel()

		var raw []byte
		if err := pool.QueryRow(ctx, dashboardQuery, userTagID, false).Scan(&raw); err != nil {
			return respondError(c, fmt.Errorf("load dashboard: %w", err))
		}
		var snapshot dashboardSnapshot
		if err := json.Unmarshal(raw, &snapshot); err != nil {
			return respondError(c, fmt.Errorf("decode dashboard query: %w", err))
		}
		if snapshot.Profile == nil {
			snapshot.Profile = map[string]any{}
		}
		if snapshot.Schedules == nil {
			snapshot.Schedules = []map[string]any{}
		}
		if snapshot.Notes == nil {
			snapshot.Notes = []map[string]any{}
		}
		if snapshot.Peers == nil {
			snapshot.Peers = []map[string]any{}
		}
		if snapshot.FriendRequests == nil {
			snapshot.FriendRequests = []map[string]any{}
		}

		completedTasks, upcomingTasks := 0, 0
		now := time.Now()
		for _, schedule := range snapshot.Schedules {
			dateValue, _ := schedule["date"].(string)
			startTime, _ := schedule["startTime"].(string)
			duration, _ := schedule["duration"].(string)
			status, badge := calculateDashboardScheduleStatus(dateValue, startTime, duration, now)
			schedule["status"] = status
			schedule["badge_label"] = badge
			if status == "finished" {
				completedTasks++
			}
			if status == "upcoming" || status == "now" {
				upcomingTasks++
			}
		}

		noteCount := 0
		for _, note := range snapshot.Notes {
			if note["type"] == "note" || note["type"] == nil {
				noteCount++
			}
		}
		return c.JSON(dashboardResponse{
			Profile:        snapshot.Profile,
			Schedules:      snapshot.Schedules,
			Notes:          snapshot.Notes,
			Peers:          snapshot.Peers,
			FriendRequests: snapshot.FriendRequests,
			Metrics: map[string]int{
				"totalTasks":     len(snapshot.Schedules),
				"completedTasks": completedTasks,
				"upcomingTasks":  upcomingTasks,
				"totalNotes":     noteCount,
				"peersCount":     len(snapshot.Peers),
				"roomsCount":     snapshot.RoomsCount,
			},
			Cached: false,
		})
	}
}

// ---------- export ----------

// exportHandler returns the full, untruncated workspace of one user so the
// auth-service can merge it into the GDPR export. It shares dashboardQuery with
// the dashboard, switching its note field from a 120-character preview to the
// complete content with the boolean bind parameter.
func exportHandler(pool *pgxpool.Pool) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userTagID := strings.TrimSpace(c.Query("userTagId"))
		if userTagID == "" {
			return respondError(c, apiErr(fiber.StatusBadRequest, "invalid_request", "userTagId is required"))
		}

		ctx, cancel := context.WithTimeout(c.UserContext(), 10*time.Second)
		defer cancel()

		var raw []byte
		if err := pool.QueryRow(ctx, dashboardQuery, userTagID, true).Scan(&raw); err != nil {
			return respondError(c, fmt.Errorf("load export: %w", err))
		}
		var snapshot dashboardSnapshot
		if err := json.Unmarshal(raw, &snapshot); err != nil {
			return respondError(c, fmt.Errorf("decode export: %w", err))
		}
		if snapshot.Profile == nil {
			snapshot.Profile = map[string]any{}
		}
		if snapshot.Schedules == nil {
			snapshot.Schedules = []map[string]any{}
		}
		if snapshot.Notes == nil {
			snapshot.Notes = []map[string]any{}
		}
		if snapshot.Peers == nil {
			snapshot.Peers = []map[string]any{}
		}

		var roadmaps []any
		var messageRows []byte
		var settingsRow []byte

		if err := pool.QueryRow(ctx, `
			SELECT COALESCE(jsonb_agg(to_jsonb(r) ORDER BY r."createdAt"), '[]'::jsonb)
			FROM study."Roadmap" r
			WHERE r."userId" IN ($1, '@' || $1)`, userTagID).Scan(&raw); err != nil {
			return respondError(c, fmt.Errorf("export roadmaps: %w", err))
		}
		if err := json.Unmarshal(raw, &roadmaps); err != nil {
			return respondError(c, fmt.Errorf("decode roadmaps: %w", err))
		}
		if roadmaps == nil {
			roadmaps = []any{}
		}

		if err := pool.QueryRow(ctx, `
			SELECT COALESCE(jsonb_agg(jsonb_build_object(
				'id', m.message_id,
				'channelId', COALESCE(m.channel_id, m.dm_channel_id),
				'content', m.content,
				'createdAt', m.created_at,
				'editedAt', m.edited_at
			) ORDER BY m.created_at), '[]'::jsonb)
			FROM (
				SELECT msg.* FROM chat.message msg
				JOIN chat."user" u ON u.user_id = msg.author_id
				WHERE u.user_tag_id IN ($1, '@' || $1)
				ORDER BY msg.created_at
				LIMIT 2000
			) m`, userTagID).Scan(&messageRows); err != nil {
			return respondError(c, fmt.Errorf("export messages: %w", err))
		}
		var messages []any
		if err := json.Unmarshal(messageRows, &messages); err != nil {
			return respondError(c, fmt.Errorf("decode messages: %w", err))
		}
		if messages == nil {
			messages = []any{}
		}

		if err := pool.QueryRow(ctx, `
			SELECT COALESCE((
				SELECT to_jsonb(s) FROM settings.settings s
				JOIN settings.users u ON u.id = s.user_id
				WHERE u.user_tag_id IN ($1, '@' || $1)
			), '{}'::jsonb)`, userTagID).Scan(&settingsRow); err != nil {
			return respondError(c, fmt.Errorf("export settings: %w", err))
		}
		var settings map[string]any
		if err := json.Unmarshal(settingsRow, &settings); err != nil {
			return respondError(c, fmt.Errorf("decode settings: %w", err))
		}
		if settings == nil {
			settings = map[string]any{}
		}

		return c.JSON(fiber.Map{
			"generatedAt": time.Now().UTC(),
			"profile":     snapshot.Profile,
			"schedules":   snapshot.Schedules,
			"notes":       snapshot.Notes,
			"roadmaps":    roadmaps,
			"peers":       snapshot.Peers,
			"messages":    messages,
			"settings":    settings,
			"metrics": fiber.Map{
				"totalSchedules": len(snapshot.Schedules),
				"totalNotes":     len(snapshot.Notes),
				"totalRoadmaps":  len(roadmaps),
				"totalMessages":  len(messages),
				"messagesCapped": len(messages) >= 2000,
			},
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
	app.Get("/dashboard", user, dashboardHandler(dbPool))
	app.Get("/export", user, exportHandler(dbPool))
	app.Patch("/user", user, patchHandler(dbPool))
	app.Get("/users", admin, listUsersHandler(dbPool))
	app.Delete("/user", admin, deleteHandler(dbPool))

	port := strings.TrimSpace(os.Getenv("SEEDER_PORT"))
	if port == "" {
		port = "6969"
	}
	log.Fatal(app.Listen(":" + port))
}
