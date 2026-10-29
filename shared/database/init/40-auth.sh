#!/bin/sh
set -eu

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v dbname="$POSTGRES_DB" \
    -v svc_pw="$AUTH_DB_PASSWORD" <<'EOSQL'

CREATE ROLE auth_user LOGIN PASSWORD :'svc_pw';
GRANT CONNECT ON DATABASE :"dbname" TO auth_user;
GRANT USAGE ON SCHEMA public TO auth_user;   -- resolve extension operators

CREATE SCHEMA auth AUTHORIZATION migrator;
GRANT USAGE ON SCHEMA auth TO auth_user;

ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA auth
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO auth_user;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA auth
    GRANT USAGE, SELECT ON SEQUENCES TO auth_user;

EOSQL