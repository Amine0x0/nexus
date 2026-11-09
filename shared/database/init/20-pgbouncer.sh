#!/bin/sh
# Idempotent. Existing volume:
#   docker compose exec postgres sh /docker-entrypoint-initdb.d/20-pgbouncer.sh
set -eu
: "${PGBOUNCER_AUTH_PASSWORD:?missing}"

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v dbname="$POSTGRES_DB" \
    -v auth_pw="$PGBOUNCER_AUTH_PASSWORD" <<'EOSQL'

SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pgbouncer_auth') AS need \gset
\if :need
CREATE ROLE pgbouncer_auth LOGIN PASSWORD :'auth_pw';
\else
ALTER ROLE pgbouncer_auth PASSWORD :'auth_pw';
\endif
GRANT CONNECT ON DATABASE :"dbname" TO pgbouncer_auth;

CREATE SCHEMA IF NOT EXISTS pgbouncer;
REVOKE ALL ON SCHEMA pgbouncer FROM PUBLIC;
GRANT USAGE ON SCHEMA pgbouncer TO pgbouncer_auth;

CREATE OR REPLACE FUNCTION pgbouncer.get_auth(p_usename text)
RETURNS TABLE (usename name, passwd text)
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT rolname::name,
            CASE WHEN rolvaliduntil < now() THEN NULL ELSE rolpassword END
    FROM pg_authid
    WHERE rolname = p_usename AND rolcanlogin
$$;
REVOKE ALL ON FUNCTION pgbouncer.get_auth(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pgbouncer.get_auth(text) TO pgbouncer_auth;

EOSQL
