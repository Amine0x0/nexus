#!/bin/sh
set -eu

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v dbname="$POSTGRES_DB" \
    -v migrator_pw="$MIGRATOR_PASSWORD" <<'EOSQL'

-- schema owner. CREATEDB = dev only (prisma shadow database)
CREATE ROLE migrator LOGIN CREATEDB PASSWORD :'migrator_pw';

-- nobody gets anything by default
REVOKE ALL ON DATABASE :"dbname" FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;

GRANT CONNECT, CREATE ON DATABASE :"dbname" TO migrator;
-- public holds _prisma_migrations
GRANT USAGE, CREATE ON SCHEMA public TO migrator;

-- database-wide, needs superuser
CREATE EXTENSION IF NOT EXISTS pg_trgm;

EOSQL
