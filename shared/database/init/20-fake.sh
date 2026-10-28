#!/bin/sh
set -eu

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v dbname="$POSTGRES_DB" \
    -v svc_pw="$FAKE_DB_PASSWORD" <<'EOSQL'

CREATE ROLE fake_service_user LOGIN PASSWORD :'svc_pw';
GRANT CONNECT ON DATABASE :"dbname" TO fake_service_user;
GRANT USAGE ON SCHEMA public TO fake_service_user;    -- resolve extension operators

CREATE SCHEMA fake AUTHORIZATION migrator;
GRANT USAGE ON SCHEMA fake TO fake_service_user;

ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA fake
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO fake_service_user;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA fake
    GRANT USAGE, SELECT ON SEQUENCES TO fake_service_user;

EOSQL