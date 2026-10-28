#!/usr/bin/env bash
# Usage: shared/database/infra/db.sh <up|down|reset|logs|psql|migrate|status>
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
DIR="$ROOT/shared/database"
ENV_FILE="$ROOT/.env"

[ -f "$ENV_FILE" ] || { echo "missing $ENV_FILE"; exit 1; }
set -a; . "$ENV_FILE"; set +a

dc() { docker compose -f "$ROOT/docker-compose.yml" --env-file "$ENV_FILE" "$@"; }

case "${1:-}" in
  up)    dc up -d --wait ;;
  down)  dc down ;;
  reset) dc down -v && dc up -d --wait && "$DIR/auto_migration.sh" ;;
  logs)  dc logs -f postgres ;;
  psql)  dc exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" ;;
  migrate) "$DIR/auto_migration.sh" ;;
  status)  dc ps ;;
  *) echo "usage: $0 <up|down|reset|logs|psql|migrate|status>"; exit 1 ;;
esac