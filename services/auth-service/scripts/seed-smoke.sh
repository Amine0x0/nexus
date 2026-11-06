#!/usr/bin/env bash
# Smoke test for the auth-service -> UserSeeder wiring.
#
# Contract: services/UserSeeder/README.md
#   POST /seed?schemas=chat,study   (upsert; 201 when created, 200 when updated)
#   GET  /user?userTagId=<tag>      (read back what was written)
#
# It sends exactly the four contract members with a throwaway identity and then
# reads the row back, which is what auth-service's seed worker does for every
# signup. There is no DELETE endpoint in the contract, so the row it creates
# stays behind; the username says what it is.
#
# Usage:
#   services/auth-service/scripts/seed-smoke.sh
#   SEEDER_URL=http://localhost:6969 SEEDER_SCHEMAS=chat,study \
#     services/auth-service/scripts/seed-smoke.sh
set -euo pipefail

SEEDER_URL="${SEEDER_URL:-http://localhost:6969}"
SEEDER_URL="${SEEDER_URL%/}"
SCHEMAS="${SEEDER_SCHEMAS:-chat,study,schedule}"

# 16-128 chars of [A-Za-z0-9_-]: the same shape auth-service generates with
# nanoid() and the chat service validates.
TAG="smoke_$(date +%s)_${RANDOM}"
USERNAME="seed-smoke-${TAG}"
EMAIL="${USERNAME}@nexus.test"

BODY=$(printf '{"userTagId":"%s","username":"%s","email":"%s","avatarUrl":null}' \
  "$TAG" "$USERNAME" "$EMAIL")

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT

echo "[+] POST ${SEEDER_URL}/seed?schemas=${SCHEMAS}"
code=$(curl -sS -o "$tmp" -w '%{http_code}' -X POST \
  "${SEEDER_URL}/seed?schemas=${SCHEMAS}" \
  -H 'content-type: application/json' \
  ${SEEDER_SHARED_SECRET:+-H "x-seeder-key: ${SEEDER_SHARED_SECRET}"} \
  -d "$BODY")
echo "    ${code} $(cat "$tmp")"

case "$code" in
  200|201) ;;
  *)
    echo "[-] FAIL: /seed did not accept the contract payload (${code})." >&2
    echo "    503 = seeder cannot reach Postgres (check its DSN/password);" >&2
    echo "    500 = DB refused the write (grants, NOT NULL column, ...)." >&2
    exit 1
    ;;
esac

echo "[+] GET ${SEEDER_URL}/user?userTagId=${TAG}&schemas=${SCHEMAS}"
code=$(curl -sS -o "$tmp" -w '%{http_code}' \
  "${SEEDER_URL}/user?userTagId=${TAG}&schemas=${SCHEMAS}")
echo "    ${code} $(cat "$tmp")"

if [ "$code" != "200" ]; then
  echo "[-] FAIL: the row was not readable back (${code})." >&2
  exit 1
fi

echo "[+] OK: seeder wrote and read back ${TAG} (${SCHEMAS})"
