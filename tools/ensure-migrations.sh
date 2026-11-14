#!/usr/bin/env bash
set -euo pipefail
shopt -s nullglob

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

staging_dir=
trap 'if [[ -n "$staging_dir" ]]; then rm -rf -- "$staging_dir"; fi' EXIT

for schema in prisma/schema/*/schema.prisma; do
  service_dir=${schema%/schema.prisma}
  service=${service_dir##*/}
  destination="prisma/migrations/$service"

  if [[ -d "$destination" ]]; then
    echo "[ok] $destination exists"
    continue
  fi

  mkdir -p prisma/migrations
  staging_dir=$(mktemp -d prisma/migrations/.bootstrap.XXXXXXXX)
  migration="$(date -u +%Y%m%d%H%M%S)_init"
  mkdir "$staging_dir/$migration"

  # An empty-to-schema diff needs a config URL, but never connects to it.
  env SERVICE="$service" "${service^^}_MIGRATE_URL=postgresql://unused:unused@localhost:5432/unused" \
    npx --no-install prisma migrate diff --config prisma/prisma.config.ts \
    --from-empty --to-schema "$schema" --script > "$staging_dir/$migration/migration.sql"
  printf 'provider = "postgresql"\n' > "$staging_dir/migration_lock.toml"

  mv -T -- "$staging_dir" "$destination"
  staging_dir=
  echo "[created] $destination/$migration/migration.sql"
done
