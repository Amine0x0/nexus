#!/usr/bin/env bash
# Concurrent smoke test for the auth-service -> UserSeeder wiring.
# Per user: POST /seed -> GET /user (partial read) -> DELETE /user (only with `delete`).
#
# Usage:
#   ./creation.sh            create + read back, keep the users
#   ./creation.sh delete     create + read back + delete them
#   NUM_USERS=20 SEEDER_URL=http://localhost:6969 ./creation.sh delete
set -euo pipefail

SEEDER_URL="${SEEDER_URL:-http://localhost:6969}"
SEEDER_URL="${SEEDER_URL%/}"
SCHEMAS="${SEEDER_SCHEMAS:-chat,study,schedule}"
NUM_USERS="${NUM_USERS:-100}"
SEEDER_KEY="${SEEDER_KEY:-${SEEDER_SHARED_SECRET:-dev-key}}"
SEEDER_ADMIN_KEY="${SEEDER_ADMIN_KEY:-dev-admin}"
CLEANUP=0
if [ "${1:-}" = "delete" ]; then CLEANUP=1; fi

new_id() { uuidgen 2>/dev/null || cat /proc/sys/kernel/random/uuid; }

echo "[+] ${NUM_USERS} concurrent users -> ${SEEDER_URL} (schemas=${SCHEMAS}, cleanup=${CLEANUP})"

run_user_test() {
  local index="$1"
  local id username email body tmp code
  id="$(new_id)"
  username="seed-smoke-${index}-${RANDOM}"
  email="${username}@nexus.test"
  body=$(printf '{"userTagId":"%s","username":"%s","email":"%s","avatarUrl":null}' \
    "$id" "$username" "$email")
  tmp="$(mktemp)"

  # 1. create
  code=$(curl -sS -o "$tmp" -w '%{http_code}' -X POST \
    "${SEEDER_URL}/seed?schemas=${SCHEMAS}" \
    -H 'content-type: application/json' \
    -H "x-seeder-key: ${SEEDER_KEY}" \
    -H 'x-seeder-caller: smoke' \
    -d "$body")
  case "$code" in
    200|201) ;;
    *) echo "[-] FAIL [#${index}] /seed (${code}): $(cat "$tmp")" >&2; rm -f "$tmp"; return 1 ;;
  esac

  # 2. partial read-back
  code=$(curl -sS -o "$tmp" -w '%{http_code}' \
    "${SEEDER_URL}/user?userTagId=${id}&fields=username&schemas=${SCHEMAS}" \
    -H "x-seeder-key: ${SEEDER_KEY}" \
    -H 'x-seeder-caller: smoke')
  if [ "$code" != "200" ] || ! grep -q "$username" "$tmp"; then
    echo "[-] FAIL [#${index}] read-back (${code}): $(cat "$tmp")" >&2
    rm -f "$tmp"; return 1
  fi

  # 3. cleanup (admin delete)
  if [ "$CLEANUP" = "1" ]; then
    code=$(curl -sS -o "$tmp" -w '%{http_code}' -X DELETE \
      "${SEEDER_URL}/user?userTagId=${id}&schemas=${SCHEMAS}" \
      -H "x-seeder-admin-key: ${SEEDER_ADMIN_KEY}" \
      -H 'x-seeder-caller: smoke')
    if [ "$code" != "200" ]; then
      echo "[-] FAIL [#${index}] delete (${code}): $(cat "$tmp")" >&2
      rm -f "$tmp"; return 1
    fi
  fi

  echo "[+] OK [#${index}]: ${id}"
  rm -f "$tmp"
}

pids=()
for ((i=1; i<=NUM_USERS; i++)); do
  run_user_test "$i" &
  pids+=($!)
done

failed=0
for pid in "${pids[@]}"; do
  wait "$pid" || failed=$((failed + 1))
done

if [ "$failed" -gt 0 ]; then
  echo "[-] ${failed} failure(s) out of ${NUM_USERS} users." >&2
  exit 1
fi
echo "[+] SUCCESS: ${NUM_USERS} users seeded, read back$([ "$CLEANUP" = "1" ] && echo ', deleted')."
