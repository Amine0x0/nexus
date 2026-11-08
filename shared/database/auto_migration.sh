#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
set -a; . "$ROOT/.env"; set +a

MODE="${MODE:-deploy}"   # deploy | dev | push
CFG=prisma/prisma.config.ts
SERVICES=(chat study fake auth schedule settings)

for s in "${SERVICES[@]}"; do
  [ -d "prisma/schema/$s" ] || { echo "[!] skip $s"; continue; }
  echo "[+] $s ($MODE)"
  export SERVICE="$s"
  case "$MODE" in
    deploy) npx --no-install prisma migrate deploy --config "$CFG" ;;
    dev)    npx --no-install prisma migrate dev --config "$CFG" --name "${NAME:-init}" ;;
    push)   npx --no-install prisma db push --config "$CFG" ;;
  esac
  npx --no-install prisma generate --config "$CFG"
done

# Table grants for roles that need access to tables owned by another service.
# They must run after migrations: on a fresh volume the init scripts run before
# the tables exist, so the grants cannot live there (db_dev.md section 8).
shopt -s nullglob
for g in "$ROOT"/shared/database/grants/*.sql; do
  echo "[+] grants $(basename "$g")"
  docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" exec -T postgres \
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -q -f - < "$g"
done