#!/bin/sh
set -eu
: "${PGBOUNCER_AUTH_PASSWORD:?missing}"
: "${DB_NAME:?missing}"
DB_HOST="${DB_HOST:-postgres}"

# userlist holds only the auth_query lookup role; app roles resolve via auth_query
esc=$(printf '%s' "$PGBOUNCER_AUTH_PASSWORD" | sed 's/"/""/g')
printf '"pgbouncer_auth" "%s"\n' "$esc" > /etc/pgbouncer/userlist.txt
chmod 600 /etc/pgbouncer/userlist.txt

sed "s/__DB_NAME__/$DB_NAME/g; s/__DB_HOST__/$DB_HOST/g" \
  /etc/pgbouncer/pgbouncer.ini.tmpl > /etc/pgbouncer/pgbouncer.ini

exec pgbouncer /etc/pgbouncer/pgbouncer.ini