#!/usr/bin/env bash
# Verifies that a freshly signed-up user is seeded into chat and can reach every
# service through the Vite origin (the same path the browser takes).
# Usage: tools/verify-route-access.sh   (run from the repo root, stack already up)
set -uo pipefail

ORIGIN="${ORIGIN:-http://localhost:5173}"
# Override when the caller needs privilege escalation, e.g. DOCKER="sudo docker".
DOCKER="${DOCKER:-docker}"
STAMP="$(date +%s)"
USERNAME="route_${STAMP}"
EMAIL="route_${STAMP}@nexus.test"
PASSWORD="SuperSecret123!"
COOKIES="$(mktemp)"
PASS=0; FAIL=0

check() { # check <label> <expected-status> <actual-status> [extra]
  local label="$1" want="$2" got="$3" extra="${4:-}"
  if [ "$want" = "$got" ]; then
    printf '  ok   %-34s %s %s\n' "$label" "$got" "$extra"; PASS=$((PASS + 1))
  else
    printf '  FAIL %-34s want=%s got=%s %s\n' "$label" "$want" "$got" "$extra"; FAIL=$((FAIL + 1))
  fi
}

status() { curl -s -o /tmp/verify-body -w '%{http_code}' "$@"; }

echo "== signup through the Vite origin =="
SIGNUP_BODY="$(curl -s -c "$COOKIES" -X POST "$ORIGIN/api/auth/signup" \
  -H 'Content-Type: application/json' \
  -d "{\"username\":\"$USERNAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")"
echo "  body: $SIGNUP_BODY"
TAG="$(printf '%s' "$SIGNUP_BODY" | sed -n 's/.*"userTagId":"\([^"]*\)".*/\1/p')"
if [ -z "$TAG" ]; then echo "  FAIL no userTagId in signup response"; exit 1; fi
printf '  tag:  %s (len=%s)\n' "$TAG" "${#TAG}"

echo "== seeding reaches the chat projection =="
sleep 4
CHAT_ROWS="$($DOCKER exec db_container psql -U postgres -d app -tAc \
  "select count(*) from chat.\"user\" where user_tag_id = '$TAG';" 2>/dev/null | tr -d '[:space:]')"
check "chat.user row for tag" 1 "${CHAT_ROWS:-0}"

echo "== route reachability through the Vite origin =="
check "auth  GET  /api/auth/profile"  200 "$(status -b "$COOKIES" "$ORIGIN/api/auth/profile")"
check "auth  GET  /api/health"        200 "$(status "$ORIGIN/api/health")"
# CHANGED BY FAHD (merge): the team's study-service reads the tag from the
# `x-user-tag` header (like chat), not a `?user=` query param. The frontend
# already sends the header, so the old query-param form got a 401 here.
check "study GET  /api/study/notes"   200 "$(status -H "x-user-tag: $TAG" "$ORIGIN/api/study/notes")"
check "chat  GET  /api/me"            200 "$(status -H "x-user-tag: $TAG" "$ORIGIN/api/me")"
check "chat  GET  /api/collectives"   200 "$(status -H "x-user-tag: $TAG" "$ORIGIN/api/collectives")"
check "chat  GET  /api/dms"           200 "$(status -H "x-user-tag: $TAG" "$ORIGIN/api/dms")"

echo "== unknown tag is rejected, not served the SPA =="
UNKNOWN_STATUS="$(status -H 'x-user-tag: aaaaaaaaaaaaaaaaaaaa' "$ORIGIN/api/me")"
check "chat  GET  /api/me (bad tag)"  401 "$UNKNOWN_STATUS"

rm -f "$COOKIES"
echo "== $PASS passed, $FAIL failed =="
[ "$FAIL" -eq 0 ]
