-- Provision the User Seeder's own audit namespace.
--
-- services/UserSeeder/main.go writes one seeder.audit row inside the SAME
-- transaction as every POST /seed. If that insert fails, the transaction rolls
-- back and the whole seed fails, so a missing audit table makes every signup
-- projection fail with 500 database_operation_failed. The seeder cannot create
-- it itself: seeder_user has no CREATE on the database and the compose service
-- runs with SEEDER_BOOTSTRAP_AUDIT=false.
--
-- Applied by auto_migration.sh AFTER migrations (same as 10-seeder.sql), so it
-- also repairs an existing volume on the next `make migrate`. Keep this
-- definition identical to ensureAudit() in services/UserSeeder/main.go.
CREATE SCHEMA IF NOT EXISTS seeder AUTHORIZATION migrator;

CREATE TABLE IF NOT EXISTS seeder.audit (
    id          BIGSERIAL PRIMARY KEY,
    ts          TIMESTAMPTZ NOT NULL DEFAULT now(),
    action      TEXT NOT NULL,
    user_tag_id TEXT NOT NULL,
    caller      TEXT NOT NULL DEFAULT '',
    tables      JSONB NOT NULL DEFAULT '[]',
    row_counts  JSONB NOT NULL DEFAULT '{}',
    detail      JSONB
);

CREATE INDEX IF NOT EXISTS audit_user_tag_id_idx ON seeder.audit (user_tag_id);

GRANT USAGE ON SCHEMA seeder TO seeder_user;
GRANT SELECT, INSERT ON seeder.audit TO seeder_user;
GRANT USAGE, SELECT ON SEQUENCE seeder.audit_id_seq TO seeder_user;
