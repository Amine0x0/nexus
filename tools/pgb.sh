#!/bin/sh
# usage: tools/pgb.sh POOLS|SERVERS|CLIENTS|STATS|LISTS|CONFIG
docker compose exec -T pgbouncer sh -c \
  "PGPASSWORD=\$PGBOUNCER_AUTH_PASSWORD psql -h 127.0.0.1 -p 6432 -U pgbouncer_auth pgbouncer -c 'SHOW ${1:-POOLS};'"
