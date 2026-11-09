#!/usr/bin/env bash
# DB isolation + exposure verifier. Idempotent. Run after any change.
set -uo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
set -a; . "$ROOT/.env"; set +a

PROJ="${COMPOSE_PROJECT_NAME:-shared_db}"
DBNET="${PROJ}_db-net"; APPNET="${PROJ}_nexus-net"
STRICT="${STRICT:-0}"          # 1 = fail on ANY published postgres port
PASS=0; FAIL=0

ok()   { PASS=$((PASS+1)); echo "ok    $1"; }
bad()  { FAIL=$((FAIL+1)); echo "FAIL  $1"; [ -n "${2:-}" ] && echo "$2" | sed 's/^/        /'; }
psql_() { docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -tA "$@"; }
via()   { docker run --rm --network "$APPNET" -e PGPASSWORD="$2" postgres:16-alpine \
            psql -h pgbouncer -p 6432 -U "$1" -d "$POSTGRES_DB" -tA -c "$3" 2>&1; }

# expect0 label  <<SQL : SQL returns violation rows; none = pass
expect0() { local out; out="$(psql_ -f - 2>&1)"; local rc=$?
  if [ $rc -ne 0 ]; then bad "$1 (query error)" "$out"
  elif [ -z "$out" ]; then ok "$1"; else bad "$1" "$out"; fi; }

SVC_PAIRS="('chat_user','chat'),('fake_service_user','fake'),('study_user','study'),('auth_user','auth'),('schedule_user','schedule'),('settings_user','settings')"
declare -A PW=( [chat_user]="$CHAT_DB_PASSWORD" [fake_service_user]="$FAKE_DB_PASSWORD" [study_user]="$STUDY_DB_PASSWORD"
                [auth_user]="$AUTH_DB_PASSWORD" [schedule_user]="$SCHEDULE_DB_PASSWORD" [settings_user]="$SETTINGS_DB_PASSWORD" )
declare -A OWN=( [chat_user]=chat [fake_service_user]=fake [study_user]=study [auth_user]=auth [schedule_user]=schedule [settings_user]=settings )
SCHEMAS="chat fake study auth schedule settings"

echo "== 1. stack"
PG="$(docker compose ps -q postgres)"; PB="$(docker compose ps -q pgbouncer)"
[ -n "$PG" ] && [ "$(docker inspect -f '{{.State.Health.Status}}' "$PG")" = healthy ] && ok "postgres healthy" || bad "postgres healthy"
[ -n "$PB" ] && [ "$(docker inspect -f '{{.State.Health.Status}}' "$PB")" = healthy ] && ok "pgbouncer healthy" || bad "pgbouncer healthy"
[ -z "$PG" ] && { echo "postgres down, abort"; exit 1; }

echo "== 2. db hidden"
PORTS="$(docker port "$PG" 2>/dev/null)"
if [ -z "$PORTS" ]; then ok "postgres publishes no host port"
elif [ "$STRICT" = 1 ]; then bad "postgres publishes host port (STRICT)" "$PORTS"
elif echo "$PORTS" | grep -qv '127\.0\.0\.1'; then bad "postgres port bound beyond 127.0.0.1" "$PORTS"
else echo "warn  dev: postgres on host loopback only ($PORTS). Not reachable from services."; ok "postgres port loopback only"; fi

[ "$(docker network inspect "$DBNET" -f '{{.Internal}}')" = true ] && ok "db-net internal" || bad "db-net internal"
NETS="$(docker inspect "$PG" -f '{{range $k,$v := .NetworkSettings.Networks}}{{$k}} {{end}}')"
echo "$NETS" | grep -qw "$APPNET" && bad "postgres attached to nexus-net" "$NETS" || ok "postgres not on nexus-net"

BADNETS="$(echo "$NETS" | tr ' ' '\n' | sed '/^$/d' | grep -vE "^(${DBNET}|${PROJ}_dev-host)$")"
[ -z "$BADNETS" ] && ok "postgres networks limited to db-net/dev-host" || bad "postgres on unexpected networks" "$BADNETS"

if docker network inspect "${PROJ}_dev-host" >/dev/null 2>&1; then
  DH="$(docker network inspect "${PROJ}_dev-host" -f '{{range .Containers}}{{.Name}}{{"\n"}}{{end}}' | sed '/^$/d' | grep -vx db_container)"
  [ -z "$DH" ] && ok "dev-host holds only postgres" || bad "other containers on dev-host" "$DH"
fi

GW="$(docker network inspect "$APPNET" -f '{{(index .IPAM.Config 0).Gateway}}')"
OUT="$(docker run --rm --network "$APPNET" -e PGPASSWORD="$STUDY_DB_PASSWORD" -e PGCONNECT_TIMEOUT=3 postgres:16-alpine \
  psql -h "$GW" -p "${POSTGRES_PORT:-5432}" -U study_user -d "$POSTGRES_DB" -c 'select 1' 2>&1)"
echo "$OUT" | grep -q '(1 row)' && bad "app-net reaches postgres via host gateway" "$OUT" || ok "app-net cannot reach postgres via host gateway"

MEMBERS="$(docker network inspect "$DBNET" -f '{{range .Containers}}{{.Name}}{{"\n"}}{{end}}' | sed '/^$/d' | sort)"
EXTRA="$(echo "$MEMBERS" | grep -vE '^(db_container|nexus_pgbouncer|.*migrate.*)$')"
[ -z "$EXTRA" ] && ok "db-net members: only postgres, pgbouncer, migrate" || bad "unexpected db-net members" "$EXTRA"

PG_IP="$(docker inspect "$PG" -f "{{(index .NetworkSettings.Networks \"$DBNET\").IPAddress}}")"
PB_IP="$(docker inspect "$PB" -f "{{(index .NetworkSettings.Networks \"$DBNET\").IPAddress}}")"
OUT="$(docker run --rm --network "$APPNET" -e PGPASSWORD="$STUDY_DB_PASSWORD" postgres:16-alpine \
  psql -h postgres -U study_user -d "$POSTGRES_DB" -c 'select 1' 2>&1)"
echo "$OUT" | grep -q 'could not translate' && ok "app-net cannot resolve postgres" || bad "app-net resolves postgres" "$OUT"
OUT="$(docker run --rm --network "$APPNET" -e PGPASSWORD="$STUDY_DB_PASSWORD" -e PGCONNECT_TIMEOUT=3 postgres:16-alpine \
  psql -h "$PG_IP" -U study_user -d "$POSTGRES_DB" -c 'select 1' 2>&1)"
echo "$OUT" | grep -qiE 'timeout|unreachable|refused|no route' && ok "app-net cannot reach postgres IP" || bad "app-net reaches postgres IP" "$OUT"

echo "== 3. only pgbouncer connects"
expect0 "service/seeder sessions all originate from pgbouncer ($PB_IP)" <<SQL
SELECT usename, client_addr FROM pg_stat_activity
WHERE usename IN ('chat_user','fake_service_user','study_user','auth_user','schedule_user','settings_user','seeder_user','pgbouncer_auth')
  AND client_addr IS NOT NULL AND client_addr <> '$PB_IP'::inet;
SQL
expect0 "pg_hba: no non-loopback trust rules" <<SQL
SELECT line_number, address, auth_method FROM pg_hba_file_rules
WHERE auth_method = 'trust' AND type <> 'local'
  AND coalesce(address,'') NOT IN ('127.0.0.1','::1');
SQL

echo "== 4. roles + schemas (catalog)"
expect0 "6 schemas exist, owner migrator" <<SQL
SELECT s FROM (VALUES ('chat'),('fake'),('study'),('auth'),('schedule'),('settings'),('seeder')) v(s)
WHERE NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname=s AND pg_get_userbyid(nspowner)='migrator');
SQL
expect0 "no elevated attributes on app roles" <<SQL
SELECT rolname FROM pg_roles
WHERE rolname IN ('chat_user','fake_service_user','study_user','auth_user','schedule_user','settings_user','seeder_user','pgbouncer_auth')
  AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls);
SQL
expect0 "service roles: search_path = own schema, public" <<SQL
WITH m(r,s) AS (VALUES $SVC_PAIRS)
SELECT r FROM m WHERE NOT EXISTS (
  SELECT 1 FROM pg_db_role_setting ds JOIN pg_roles ro ON ro.oid=ds.setrole
  WHERE ro.rolname=m.r AND ds.setconfig @> ARRAY['search_path='||m.s||', public']);
SQL
expect0 "service roles: no USAGE on foreign schemas, seeder, pgbouncer" <<SQL
WITH m(r,s) AS (VALUES $SVC_PAIRS),
     t(s) AS (VALUES ('chat'),('fake'),('study'),('auth'),('schedule'),('settings'),('seeder'),('pgbouncer'))
SELECT m.r, t.s FROM m JOIN t ON t.s <> m.s WHERE has_schema_privilege(m.r, t.s, 'USAGE');
SQL
expect0 "service roles: no table/view access outside own schema" <<SQL
WITH m(r,s) AS (VALUES $SVC_PAIRS)
SELECT m.r, n.nspname||'.'||c.relname FROM m, pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('chat','fake','study','auth','schedule','settings','seeder','pgbouncer') AND n.nspname <> m.s
  AND c.relkind IN ('r','p','v','m','f')
  AND (has_table_privilege(m.r,c.oid,'SELECT') OR has_table_privilege(m.r,c.oid,'INSERT')
    OR has_table_privilege(m.r,c.oid,'UPDATE') OR has_table_privilege(m.r,c.oid,'DELETE'));
SQL
expect0 "service roles: no sequence access outside own schema" <<SQL
WITH m(r,s) AS (VALUES $SVC_PAIRS)
SELECT m.r, n.nspname||'.'||c.relname FROM m, pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('chat','fake','study','auth','schedule','settings','seeder') AND n.nspname <> m.s
  AND c.relkind='S' AND (has_sequence_privilege(m.r,c.oid,'USAGE') OR has_sequence_privilege(m.r,c.oid,'SELECT'));
SQL
expect0 "service roles: full DML on every own table, sequences usable" <<SQL
WITH m(r,s) AS (VALUES $SVC_PAIRS)
SELECT m.r, n.nspname||'.'||c.relname FROM m, pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname = m.s AND c.relkind IN ('r','p')
  AND NOT (has_table_privilege(m.r,c.oid,'SELECT') AND has_table_privilege(m.r,c.oid,'INSERT')
       AND has_table_privilege(m.r,c.oid,'UPDATE') AND has_table_privilege(m.r,c.oid,'DELETE'))
UNION ALL
SELECT m.r, n.nspname||'.'||c.relname FROM m, pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname = m.s AND c.relkind='S' AND NOT has_sequence_privilege(m.r,c.oid,'USAGE');
SQL
expect0 "seeder: full DML on every table in 6 schemas, sequences usable" <<SQL
SELECT n.nspname||'.'||c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('chat','fake','study','auth','schedule','settings') AND c.relkind IN ('r','p')
  AND NOT (has_table_privilege('seeder_user',c.oid,'SELECT') AND has_table_privilege('seeder_user',c.oid,'INSERT')
       AND has_table_privilege('seeder_user',c.oid,'UPDATE') AND has_table_privilege('seeder_user',c.oid,'DELETE'))
UNION ALL
SELECT q.name FROM (
  SELECT n.nspname||'.'||c.relname AS name, c.oid AS oid
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname IN ('chat','fake','study','auth','schedule','settings') AND c.relkind='S'
  OFFSET 0
) q WHERE NOT has_sequence_privilege('seeder_user', q.oid, 'USAGE');
SQL
expect0 "seeder.audit: INSERT+SELECT only (append-only)" <<SQL
SELECT 'bad' WHERE NOT (has_table_privilege('seeder_user','seeder.audit','INSERT') AND has_table_privilege('seeder_user','seeder.audit','SELECT'))
   OR has_table_privilege('seeder_user','seeder.audit','UPDATE') OR has_table_privilege('seeder_user','seeder.audit','DELETE');
SQL
expect0 "no DDL for app roles (CREATE on any schema/db)" <<SQL
SELECT r, s FROM (VALUES ('chat_user'),('fake_service_user'),('study_user'),('auth_user'),('schedule_user'),('settings_user'),('seeder_user'),('pgbouncer_auth')) a(r),
     (VALUES ('public'),('chat'),('fake'),('study'),('auth'),('schedule'),('settings'),('seeder'),('pgbouncer')) b(s)
WHERE has_schema_privilege(r, s, 'CREATE')
UNION ALL
SELECT r, 'DATABASE' FROM (VALUES ('chat_user'),('fake_service_user'),('study_user'),('auth_user'),('schedule_user'),('settings_user'),('seeder_user')) a(r)
WHERE has_database_privilege(r, current_database(), 'CREATE');
SQL
expect0 "get_auth executable by pgbouncer_auth only" <<SQL
SELECT rolname FROM pg_roles WHERE rolcanlogin AND rolname <> 'pgbouncer_auth' AND NOT rolsuper
  AND rolname NOT IN ('migrator') AND has_function_privilege(rolname,'pgbouncer.get_auth(text)','EXECUTE');
SQL

echo "== 5. live via pgbouncer"
pick() { psql_ -c "SELECT quote_ident(n.nspname)||'.'||quote_ident(c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='$1' AND c.relkind='r' AND c.relname <> '_prisma_migrations' ORDER BY c.relname LIMIT 1"; }
declare -A TBL; for s in $SCHEMAS; do TBL[$s]="$(pick "$s")"; done

for r in "${!PW[@]}"; do
  own="${OWN[$r]}"; t="${TBL[$own]}"
  [ -z "$t" ] && { bad "$r: no table in $own to test"; continue; }
  out="$(via "$r" "${PW[$r]}" "SELECT count(*) FROM $t")"
  echo "$out" | grep -qE '^[0-9]+$' && ok "$r reads own $t" || bad "$r reads own $t" "$out"
  out="$(via "$r" "${PW[$r]}" "BEGIN; DELETE FROM $t WHERE false; ROLLBACK;")"
  echo "$out" | grep -qi error && bad "$r DML on own $t" "$out" || ok "$r DML on own $t"
  for s in $SCHEMAS; do [ "$s" = "$own" ] && continue
    out="$(via "$r" "${PW[$r]}" "SELECT count(*) FROM ${TBL[$s]}")"
    echo "$out" | grep -qi 'permission denied' && ok "$r denied ${TBL[$s]}" || bad "$r NOT denied ${TBL[$s]}" "$out"
  done
  out="$(via "$r" "${PW[$r]}" "SELECT 1 FROM seeder.audit LIMIT 1")"
  echo "$out" | grep -qi 'permission denied' && ok "$r denied seeder.audit" || bad "$r NOT denied seeder.audit" "$out"
  out="$(via "$r" "${PW[$r]}" "CREATE TABLE public._x(i int)")"
  echo "$out" | grep -qi 'permission denied' && ok "$r denied DDL" || bad "$r NOT denied DDL" "$out"
done

for s in $SCHEMAS; do t="${TBL[$s]}"
  out="$(via seeder_user "$SEEDER_DB_PASSWORD" "SELECT count(*) FROM $t")"
  echo "$out" | grep -qE '^[0-9]+$' && ok "seeder reads $t" || bad "seeder reads $t" "$out"
  col="$(psql_ -c "SELECT quote_ident(attname) FROM pg_attribute WHERE attrelid='$t'::regclass AND attnum>0 AND NOT attisdropped AND attgenerated='' ORDER BY attnum LIMIT 1")"
  out="$(via seeder_user "$SEEDER_DB_PASSWORD" "BEGIN; UPDATE $t SET $col=$col WHERE false; DELETE FROM $t WHERE false; ROLLBACK;")"
  echo "$out" | grep -qi error && bad "seeder write $t" "$out" || ok "seeder write $t"
done
out="$(via seeder_user "$SEEDER_DB_PASSWORD" "CREATE TABLE public._x(i int)")"
echo "$out" | grep -qi 'permission denied' && ok "seeder denied DDL" || bad "seeder NOT denied DDL" "$out"
out="$(via seeder_user "$SEEDER_DB_PASSWORD" "DELETE FROM seeder.audit WHERE false")"
echo "$out" | grep -qi 'permission denied' && ok "seeder denied audit DELETE" || bad "seeder NOT denied audit DELETE" "$out"
out="$(via study_user "$STUDY_DB_PASSWORD" "SELECT * FROM pgbouncer.get_auth('chat_user')")"
echo "$out" | grep -qi 'permission denied' && ok "service denied get_auth" || bad "service NOT denied get_auth" "$out"

echo "== 6. migrate gate"
LAST="$(docker compose ps -a -q migrate | head -1)"
[ -n "$LAST" ] && [ "$(docker inspect -f '{{.State.ExitCode}}' "$LAST")" = 0 ] && ok "migrate exited 0" || bad "migrate exited 0"
docker compose run --rm migrate >/dev/null 2>&1
out="$(docker compose run --rm migrate 2>&1)"
echo "$out" | grep -q '^skip' && ok "migrate rerun skips" || bad "migrate rerun skips" "$(echo "$out" | tail -3)"

echo
echo "pass=$PASS fail=$FAIL"
[ "$FAIL" -eq 0 ]