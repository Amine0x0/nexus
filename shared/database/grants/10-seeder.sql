-- Table/sequence grants for seeder_user.
--
-- Applied by auto_migration.sh AFTER migrations, because the user tables do not
-- exist when the init scripts run (see db_dev.md section 8). GRANT is
-- idempotent, so this is safe to run on every `make migrate`.
--
-- Scope: the seeder only ever writes the user projections (chat."user",
-- study.users). It gets no access to the auth schema (it must never write
-- there) and no DDL anywhere.

GRANT SELECT, INSERT, UPDATE ON chat."user" TO seeder_user;
GRANT USAGE, SELECT ON SEQUENCE chat."user_user_id_seq" TO seeder_user;

-- study.users.id is a cuid (TEXT), so there is no sequence to grant.
GRANT SELECT, INSERT, UPDATE ON study.users TO seeder_user;


-- schedule
GRANT SELECT, INSERT, UPDATE ON schedule.users TO seeder_user;

-- settings
GRANT SELECT, INSERT, UPDATE ON settings.users TO seeder_user;
