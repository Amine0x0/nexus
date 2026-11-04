package main

import (
	"context"
	"fmt"
	"log"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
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

func quoteIdentifier(value string) string {
	return `"` + strings.ReplaceAll(value, `"`, `""`) + `"`
}

func findUserTables(ctx context.Context, dbPool *pgxpool.Pool) ([]userTable, error) {
	rows, err := dbPool.Query(ctx, `
		SELECT DISTINCT table_schema, table_name
		FROM information_schema.columns
		WHERE table_schema NOT IN ('auth', 'pg_catalog', 'information_schema')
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

func upsertUser(ctx context.Context, dbPool *pgxpool.Pool, table userTable, payload UserPayload) error {
	columns, err := tableColumns(ctx, dbPool, table)
	if err != nil {
		return err
	}

	insertColumns := []string{"user_tag_id", "username"}
	values := []any{payload.UserTagID, payload.Username}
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
	for i := range values {
		placeholders[i] = fmt.Sprintf("$%d", i+1)
	}

	query := fmt.Sprintf(
		`INSERT INTO %s (%s) VALUES (%s)
		 ON CONFLICT (%s) DO UPDATE SET %s`,
		quotedTable,
		strings.Join(quotedColumns, ", "),
		strings.Join(placeholders, ", "),
		quoteIdentifier("user_tag_id"),
		strings.Join(updates, ", "),
	)
	_, err = dbPool.Exec(ctx, query, values...)
	return err
}

func main() {
	ctx := context.Background()

	dsn := "postgresql://migrator:123@localhost:5432/app"
	dbPool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer dbPool.Close()

	app := fiber.New()

	app.Post("/seed", func(c *fiber.Ctx) error {
		var payload UserPayload
		if err := c.BodyParser(&payload); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		if payload.UserTagID == "" || payload.Username == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "userTagId and username are required",
			})
		}

		tables, err := findUserTables(ctx, dbPool)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": fmt.Sprintf("Failed finding user tables: %v", err),
			})
		}
		if len(tables) == 0 {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error": "No user tables found",
			})
		}

		for _, table := range tables {
			if err := upsertUser(ctx, dbPool, table, payload); err != nil {
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
					"error": fmt.Sprintf("Failed updating %s.%s: %v", table.schema, table.name, err),
				})
			}
		}

		return c.Status(fiber.StatusCreated).JSON(fiber.Map{
			"status": "success",
			"tables": len(tables),
		})
	})

	log.Fatal(app.Listen(":6969"))
}
