#!/bin/sh
set -eu

run() { psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v dbname="$POSTGRES_DB" "$@"; }

# args: schema role password
svc() {
run -v schema="$1" -v role="$2" -v pw="$3" <<'EOSQL'
CREATE ROLE :"role" LOGIN PASSWORD :'pw';
GRANT CONNECT ON DATABASE :"dbname" TO :"role";
GRANT USAGE ON SCHEMA public TO :"role";
CREATE SCHEMA :"schema" AUTHORIZATION migrator;
ALTER ROLE :"role" SET search_path TO :"schema", public;
EOSQL
}

svc chat     chat_user         "$CHAT_DB_PASSWORD"
svc fake     fake_service_user "$FAKE_DB_PASSWORD"
svc study    study_user        "$STUDY_DB_PASSWORD"
svc auth     auth_user         "$AUTH_DB_PASSWORD"
svc schedule schedule_user     "$SCHEDULE_DB_PASSWORD"
svc settings settings_user     "$SETTINGS_DB_PASSWORD"

run -v pw="$SEEDER_DB_PASSWORD" <<'EOSQL'
CREATE ROLE seeder_user LOGIN PASSWORD :'pw';
GRANT CONNECT ON DATABASE :"dbname" TO seeder_user;
GRANT USAGE ON SCHEMA public TO seeder_user;
EOSQL
