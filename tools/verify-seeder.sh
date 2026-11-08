#!/usr/bin/env bash
# Proves that user-seeder creates AND updates one user across chat, study and
# schedule, by driving the real HTTP API and then reading the rows back.
#
#   tools/verify-seeder.sh                        # fresh throwaway tag, safe to re-run
#   TAG=lqK91kKXDxhhjWawuH-cn tools/verify-seeder.sh   # MUTATES that user
#
# Needs: curl, jq. Optional: docker (for the direct psql dump).
#
# The seeder never writes auth.users: auth owns credentials. It only projects
# the user into tables that have user_tag_id + username (chat, study, schedule).
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

U="${SEEDER_URL:-http://localhost:6969}"
U="${U%/}"
KEY="${SEEDER_KEY:-${SEEDER_SHARED_SECRET:-change_me_seeder_secret}}"

for bin in curl jq; do
  command -v "$bin" >/dev/null 2>&1 || { echo "missing dependency: $bin" >&2; exit 2; }
done

PASS=0
FAIL=0
STATUS=000
BODY=""
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

STAMP="$(date +%s)${RANDOM}"
FRESH=0
if [ -z "${TAG:-}" ]; then
  TAG="qa-${STAMP}-seedtest"
  FRESH=1
fi

U1="qa_${STAMP}"
U2="qa_${STAMP}_patched"
U3="qa_${STAMP}_reseeded"
E1="qa-${STAMP}-1@nexus.test"
E2="qa-${STAMP}-2@nexus.test"
E3="qa-${STAMP}-3@nexus.test"

api() { # api METHOD PATH [JSON]
  local method="$1" path="$2" data="${3:-}"
  local args=(
    -sS --max-time 15 -o "$TMP/body" -w '%{http_code}'
    -X "$method" "$U$path"
    -H "X-Seeder-Key: $KEY"
    -H 'X-Seeder-Caller: verify'
  )
  if [ -n "$data" ]; then
    args+=(-H 'Content-Type: application/json' -d "$data")
  fi
  STATUS="$(curl "${args[@]}" 2>"$TMP/curl.err")" || STATUS=000
  BODY="$(cat "$TMP/body" 2>/dev/null || true)"
}

jget() { printf '%s' "$BODY" | jq -r "$1" 2>/dev/null || printf '<not-json>'; }

check() { # check LABEL EXPECTED ACTUAL
  if [ "$2" = "$3" ]; then
    printf '  ok   %-42s %s\n' "$1" "$3"
    PASS=$((PASS + 1))
  else
    printf '  FAIL %-42s want=%s got=%s\n' "$1" "$2" "$3"
    FAIL=$((FAIL + 1))
  fi
}

check_in() { # check_in LABEL "EXPECTED1 EXPECTED2" ACTUAL
  case " $2 " in
    *" $3 "*)
      printf '  ok   %-42s %s\n' "$1" "$3"
      PASS=$((PASS + 1))
      ;;
    *)
      printf '  FAIL %-42s want one of [%s] got=%s\n' "$1" "$2" "$3"
      FAIL=$((FAIL + 1))
      ;;
  esac
}

get_user() {
  api GET "/user?userTagId=$(printf '%s' "$TAG" | jq -sRr @uri)&fields=username,email,avatar_url"
}

echo "seeder: $U"
echo "tag:    $TAG"
echo "key:    read from SEEDER_KEY / SEEDER_SHARED_SECRET (not printed)"
if [ "$FRESH" = 0 ]; then
  echo "note:   TAG was provided, so this run changes that existing user's fields."
fi

# ---------------------------------------------------------------------------
echo
echo "== 1. create via POST /seed"
api POST /seed "$(jq -nc --arg t "$TAG" --arg u "$U1" --arg e "$E1" --arg a "v1.png" \
  '{userTagId:$t,username:$u,email:$e,avatarUrl:$a}')"
if [ "$STATUS" = 401 ]; then
  echo "  401 unauthorized: the seeder's SEEDER_KEY and auth's SEEDER_SHARED_SECRET differ."
fi
if [ "$FRESH" = 1 ]; then
  check "POST /seed status" 201 "$STATUS"
else
  check_in "POST /seed status" "200 201" "$STATUS"
fi
check "tables.total" 3 "$(jget '.tables.total')"
if [ "$FRESH" = 1 ]; then
  check "tables.created" 3 "$(jget '.tables.created')"
fi

# ---------------------------------------------------------------------------
echo
echo "== 2. read back via GET /user"
get_user
check "GET /user status" 200 "$STATUS"
check "chat.user.username" "$U1" "$(jget '.data["chat.user"].username')"
check "chat.user.avatar_url" "v1.png" "$(jget '.data["chat.user"].avatar_url')"
check "study.users.username" "$U1" "$(jget '.data["study.users"].username')"
check "study.users.email" "$E1" "$(jget '.data["study.users"].email')"
check "schedule.users.username" "$U1" "$(jget '.data["schedule.users"].username')"
check "schedule.users.email" "$E1" "$(jget '.data["schedule.users"].email')"

# ---------------------------------------------------------------------------
echo
echo "== 3. update via PATCH /user  (the path the settings service uses)"
api PATCH /user "$(jq -nc --arg t "$TAG" --arg u "$U2" --arg e "$E2" --arg a "v2.png" \
  '{userTagId:$t,fields:{username:$u,email:$e,avatar_url:$a}}')"
check "PATCH /user status" 200 "$STATUS"
check "tables touched" 3 "$(jget '.tables | length')"
check "every table updated=1" 3 "$(jget '[.tables[].updated] | map(select(. == 1)) | length')"

get_user
check "chat.user.username" "$U2" "$(jget '.data["chat.user"].username')"
check "chat.user.avatar_url" "v2.png" "$(jget '.data["chat.user"].avatar_url')"
check "study.users.email" "$E2" "$(jget '.data["study.users"].email')"
check "schedule.users.avatar_url" "v2.png" "$(jget '.data["schedule.users"].avatar_url')"

# ---------------------------------------------------------------------------
echo
echo "== 4. update the same tag again via POST /seed  (your curl)"
api POST /seed "$(jq -nc --arg t "$TAG" --arg u "$U3" --arg e "$E3" --arg a "v3.png" \
  '{userTagId:$t,username:$u,email:$e,avatarUrl:$a}')"
check "POST /seed status" 200 "$STATUS"
check "tables.updated" 3 "$(jget '.tables.updated')"
check "tables.created" 0 "$(jget '.tables.created')"

get_user
check "chat.user.username" "$U3" "$(jget '.data["chat.user"].username')"
check "chat.user.avatar_url" "v3.png" "$(jget '.data["chat.user"].avatar_url')"
check "study.users.email" "$E3" "$(jget '.data["study.users"].email')"
check "schedule.users.email" "$E3" "$(jget '.data["schedule.users"].email')"

# ---------------------------------------------------------------------------
echo
echo "== 5. rows as stored in Postgres (what Studio should show)"
if command -v docker >/dev/null 2>&1 &&
   docker compose ps --status running --services 2>/dev/null | grep -qx postgres; then
  docker compose exec -T postgres psql \
    -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-app}" \
    -v ON_ERROR_STOP=1 -v tag="$TAG" <<'SQL'
SELECT 'chat.user' AS "table", user_tag_id, username, avatar_url, NULL::text AS email
FROM chat."user" WHERE user_tag_id = :'tag'
UNION ALL
SELECT 'study.users', user_tag_id, username, avatar_url, email
FROM study.users WHERE user_tag_id = :'tag'
UNION ALL
SELECT 'schedule.users', user_tag_id, username, avatar_url, email
FROM schedule.users WHERE user_tag_id = :'tag'
UNION ALL
SELECT 'auth.users (NOT written by the seeder)', user_tag_id, username, avatar_url, email
FROM auth.users WHERE user_tag_id = :'tag';
SQL
else
  echo "  (skipped: the postgres container is not reachable from this shell)"
fi

# ---------------------------------------------------------------------------
echo
echo "== Studio check"
echo "  Open Prisma Studio (tools/studio.sh) and filter by user_tag_id = $TAG:"
echo "    chat.user       username=$U3  avatar_url=v3.png   (no email column here)"
echo "    study.users     username=$U3  email=$E3"
echo "    schedule.users  username=$U3  email=$E3"
echo "    auth.users      still the signup values: the seeder never writes auth."
echo "  Studio does not auto-refresh: press the reload icon (or reselect the table)."

echo
echo "== $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
