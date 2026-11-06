#!/usr/bin/env bash
# Concurrent smoke test for the auth-service -> UserSeeder wiring (100 users).
#
# Usage:
#   services/auth-service/scripts/seed-smoke-concurrent.sh
#   SEEDER_URL=http://localhost:6969 SEEDER_SCHEMAS=chat,study \
#     services/auth-service/scripts/seed-smoke-concurrent.sh
set -euo pipefail

SEEDER_URL="${SEEDER_URL:-http://localhost:6969}"
SEEDER_URL="${SEEDER_URL%/}"
SCHEMAS="${SEEDER_SCHEMAS:-chat,study,schedule}"
NUM_USERS=100

echo "[+] Launching ${NUM_USERS} concurrent requests to ${SEEDER_URL}..."

# Function to execute a single user's seed and read-back cycle
run_user_test() {
  local index="$1"
  local tag="smoke_$(date +%s)_${index}_${RANDOM}"
  local username="seed-smoke-${tag}"
  local email="${username}@nexus.test"

  local body
  body=$(printf '{"userTagId":"%s","username":"%s","email":"%s","avatarUrl":null}' \
    "$tag" "$username" "$email")

  local tmp
  tmp=$(mktemp)
  trap 'rm -f "$tmp"' EXIT

  # 1. POST request
  local code
  code=$(curl -sS -o "$tmp" -w '%{http_code}' -X POST \
    "${SEEDER_URL}/seed?schemas=${SCHEMAS}" \
    -H 'content-type: application/json' \
    ${SEEDER_SHARED_SECRET:+-H "x-seeder-key: ${SEEDER_SHARED_SECRET}"} \
    -d "$body")

  case "$code" in
    200|201) ;;
    *)
      echo "[-] FAIL [User #${index}]: /seed rejected payload (${code}). Response: $(cat "$tmp")" >&2
      rm -f "$tmp"
      return 1
      ;;
  esac

  # 2. GET request
  code=$(curl -sS -o "$tmp" -w '%{http_code}' \
    "${SEEDER_URL}/user?userTagId=${tag}&schemas=${SCHEMAS}")

  if [ "$code" != "200" ]; then
    echo "[-] FAIL [User #${index}]: row not readable back (${code}). Response: $(cat "$tmp")" >&2
    rm -f "$tmp"
    return 1
  fi

  echo "[+] OK [User #${index}]: ${tag}"
  rm -f "$tmp"
}

# Track background PIDs
pids=()

# Fire off 100 requests at the same time
for ((i=1; i<=NUM_USERS; i++)); do
  run_user_test "$i" &
  pids+=($!)
done

# Wait for all concurrent background jobs to complete
failed=0
for pid in "${pids[@]}"; do
  wait "$pid" || failed=$((failed + 1))
done

if [ "$failed" -gt 0 ]; then
  echo "[-] Test finished with $failed failure(s) out of ${NUM_USERS} users." >&2
  exit 1
else
  echo "[+] SUCCESS: All ${NUM_USERS} concurrent users successfully seeded and read back!"
  exit 0
fi
