#!/usr/bin/env bash
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; set -a; . "$ROOT/.env"; set +a
q(){ docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" exec -T postgres \
     psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "$1"; }
chk(){ [ "$(q "$2")" = "$3" ] && echo "PASS $1" || { echo "FAIL $1"; exit 1; }; }

for r in chat:chat_user study:study_user fake:fake_service_user; do
  s=${r%%:*}; u=${r##*:}
  chk "$u own schema usage"   "select has_schema_privilege('$u','$s','USAGE')" t
  chk "$u public no create"   "select has_schema_privilege('$u','public','CREATE')" f
  for o in chat study fake; do
    [ "$o" = "$s" ] || chk "$u blocked from $o" "select has_schema_privilege('$u','$o','USAGE')" f
  done
done

# runtime: role sees only own tables
rq(){ docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" exec -T \
      -e PGPASSWORD="$2" postgres psql -h 127.0.0.1 -U "$1" -d "$POSTGRES_DB" -tAc "$3"; }
for p in "chat:chat_user:$CHAT_DB_PASSWORD" "study:study_user:$STUDY_DB_PASSWORD"; do
  IFS=: read -r s u pw <<< "$p"
  own=$(rq "$u" "$pw" "select count(*) from information_schema.tables where table_schema='$s'")
  [ "$own" -gt 0 ] && echo "PASS $s sees own tables" || { echo "FAIL $s own tables"; exit 1; }
  for o in chat study fake; do
    [ "$o" = "$s" ] && continue
    n=$(rq "$u" "$pw" "select count(*) from information_schema.tables where table_schema='$o'")
    [ "$n" = 0 ] && echo "PASS $s blind to $o" || { echo "FAIL $s sees $o"; exit 1; }
  done
done

# write test: own schema ok, other schema denied
rq chat_user "$CHAT_DB_PASSWORD" "select count(*) from chat.guild" >/dev/null && echo "PASS chat_user select chat.guild"
out=$(rq chat_user "$CHAT_DB_PASSWORD" 'select count(*) from study."Note"' 2>&1 || true)
echo "$out" | grep -q "permission denied" && echo "PASS chat_user denied study.Note" || { echo "FAIL chat_user reached study.Note: $out"; exit 1; }
