#!/bin/sh
set -eu
export PGPASSWORD="$MIGRATOR_PASSWORD"
P="psql -h $DB_HOST -p $DB_PORT -U migrator -d $POSTGRES_DB -tAq -v ON_ERROR_STOP=1"

HASH=$(find /app/prisma/migrations /app/database/grants /app/database/init -type f | sort | xargs sha256sum | sha256sum | cut -d' ' -f1)

$P -c "CREATE TABLE IF NOT EXISTS public._migrate_flag (id int PRIMARY KEY, hash text NOT NULL, done_at timestamptz DEFAULT now())"
DONE=$($P -c "SELECT hash FROM public._migrate_flag WHERE id=1")

if [ "${FORCE_MIGRATE:-0}" != "1" ] && [ "$DONE" = "$HASH" ]; then
  echo "skip ($HASH)"
  exit 0
fi

bash /migrate.sh

$P -c "INSERT INTO public._migrate_flag(id,hash) VALUES (1,'$HASH') ON CONFLICT (id) DO UPDATE SET hash=EXCLUDED.hash, done_at=now()"
echo "applied"