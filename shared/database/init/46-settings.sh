#!/bin/sh
set -eu

psql -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v dbname="$POSTGRES_DB" \
    -v svc_pw="$SETTINGS_DB_PASSWORD" <<'EOSQL'

CREATE ROLE settings_user LOGIN PASSWORD :'svc_pw';
GRANT CONNECT ON DATABASE :"dbname" TO settings_user;
GRANT USAGE ON SCHEMA public TO settings_user;

CREATE SCHEMA settings AUTHORIZATION migrator;
GRANT USAGE ON SCHEMA settings TO settings_user;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA settings TO settings_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA settings TO settings_user;


ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA settings
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO settings_user;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA settings
    GRANT USAGE, SELECT ON SEQUENCES TO settings_user;

EOSQL