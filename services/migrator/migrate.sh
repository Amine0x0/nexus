#!/usr/bin/env bash
set -euo pipefail
cd /app
CFG=prisma/prisma.config.ts
for s in chat study fake auth schedule settings; do
  [ -d "prisma/schema/$s" ] || { echo "[!] skip $s"; continue; }
  echo "[+] $s"
  export SERVICE="$s"
  export "${s^^}_MIGRATE_URL=postgresql://migrator:${MIGRATOR_PASSWORD}@${DB_HOST}:${DB_PORT}/${POSTGRES_DB}?schema=${s}"
  npx --no-install prisma migrate deploy --config "$CFG"
done
export PGPASSWORD="$POSTGRES_PASSWORD"
shopt -s nullglob
for g in /app/database/grants/*.sql; do
  echo "[+] grants $(basename "$g")"
  psql -h "$DB_HOST" -p "$DB_PORT" -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
    -v ON_ERROR_STOP=1 -q -f "$g"
done