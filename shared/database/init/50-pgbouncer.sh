#!/bin/sh
# Idempotent. Fresh volume: runs via initdb.d. Existing volume:
#   docker compose exec postgres sh /docker-entrypoint-initdb.d/50-pgbouncer.sh
set -eu
: "${PGBOUNCER_AUTH_PASSWORD:?missing}"

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v dbname="$POSTGRES_DB" \
    -v auth_pw="$PGBOUNCER_AUTH_PASSWORD" <<'EOSQL'

-- lookup role
SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pgbouncer_auth') AS need \gset
\if :need
CREATE ROLE pgbouncer_auth LOGIN PASSWORD :'auth_pw';
\else
ALTER ROLE pgbouncer_auth PASSWORD :'auth_pw';
\endif
GRANT CONNECT ON DATABASE :"dbname" TO pgbouncer_auth;

-- lookup function (SECURITY DEFINER, owner = superuser, reads pg_authid)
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

-- role-level schema resolution (public kept: pg_trgm)
ALTER ROLE chat_user         SET search_path TO chat,  public;
ALTER ROLE fake_service_user SET search_path TO fake,  public;
ALTER ROLE study_user        SET search_path TO study, public;
ALTER ROLE auth_user         SET search_path TO auth,  public;
ALTER ROLE schedule_user     SET search_path TO schedule, public;

-- repair grants on pre-existing tables (chat script already does this for chat)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA fake  TO fake_service_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA fake  TO fake_service_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA study TO study_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA study TO study_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA auth  TO auth_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA auth  TO auth_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA schedule TO schedule_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA schedule TO schedule_user;

EOSQL