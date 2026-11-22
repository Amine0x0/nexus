#!/usr/bin/env bash
# Colorized live view of the nginx gateway access log (or any container).
#
# Each access-log line is colored by its HTTP status code:
#   2xx -> green   3xx -> yellow   4xx -> orange   5xx -> red
# Lines without a status code (startup, warnings) are dimmed; obvious
# errors (error/emerg/crit/failed/refused) are shown in red.
#
# Usage:
#   tools/logs-color.sh                  # nginx gateway, follow
#   tools/logs-color.sh nginx            # a compose service name
#   tools/logs-color.sh nexus_redis      # or a container name
#   tools/logs-color.sh nexus_nginx 5    # only show 5xx lines
#   TAIL_LINES=200 tools/logs-color.sh   # start from last 200 lines
#
# Env:
#   NO_COLOR=1   disable colors (plain passthrough)

set -uo pipefail

TARGET="${1:-nexus_nginx}"
FILTER="${2:-}"            # optional: 2|3|4|5 to show only that status class
TAIL_LINES="${TAIL_LINES:-50}"

RESET=$'\033[0m'
GREEN=$'\033[0;32m'        # 2xx
YELLOW=$'\033[0;33m'       # 3xx
ORANGE=$'\033[38;5;208m'   # 4xx
RED=$'\033[0;31m'          # 5xx / errors
DIM=$'\033[2m'

if [ -n "${NO_COLOR:-}" ] || [ ! -t 1 ]; then
  GREEN=""; YELLOW=""; ORANGE=""; RED=""; DIM=""; RESET=""
fi

# Accept either a container name or a compose service name.
if docker inspect "$TARGET" >/dev/null 2>&1; then
  stream() { docker logs -f --tail "$TAIL_LINES" "$TARGET" 2>&1; }
else
  stream() { docker compose logs -f --tail "$TAIL_LINES" "$TARGET" 2>&1; }
fi

# nginx access line:  "GET /path HTTP/1.1" 200 1234 ...
extract_status() {
  if [[ "$1" =~ \"[[:space:]]+([0-9]{3})[[:space:]] ]]; then
    echo "${BASH_REMATCH[1]}"
  else
    echo ""
  fi
}

colorize_line() {
  local line="$1" status color
  status="$(extract_status "$line")"

  if [ -z "$status" ]; then
    # When filtering by status, drop lines that carry no status code.
    [ -n "$FILTER" ] && return
    if [[ "$line" =~ [Ee]rror|\[emerg\]|\[error\]|\[crit\]|failed|refused|panic ]]; then
      printf '%s%s%s\n' "$RED" "$line" "$RESET"
    else
      printf '%s%s%s\n' "$DIM" "$line" "$RESET"
    fi
    return
  fi

  case "$status" in
    2*) color="$GREEN" ;;
    3*) color="$YELLOW" ;;
    4*) color="$ORANGE" ;;
    5*) color="$RED" ;;
    *)  color="$DIM" ;;
  esac

  if [ -n "$FILTER" ] && [[ "$status" != "$FILTER"* ]]; then
    return
  fi

  printf '%s%s%s\n' "$color" "$line" "$RESET"
}

echo "${DIM}==> following '${TARGET}' (tail ${TAIL_LINES})${FILTER:+ — only ${FILTER}xx}${RESET}"
stream | while IFS= read -r line; do
  colorize_line "$line"
done
