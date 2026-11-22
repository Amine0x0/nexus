#!/usr/bin/env bash
set -uo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT" || { echo "heal: cannot enter $ROOT" >&2; exit 2; }

DC="${DC:-docker compose}"
DRY="${DRY:-0}"
WAIT_SECONDS="${WAIT_SECONDS:-15}"

# Services whose `exited` state is success, not a fault.
ONESHOT="migrate"

# Services whose healthcheck only watches the container itself, so restarting
# them cannot loop on somebody else's outage. Keep this list short and justify
# every addition: nginx and frontend probe their own HTTP server, redis probes
# itself, user-seeder probes its own process (pidof).
SAFE_UNHEALTHY="nginx frontend redis user-seeder"
declare -A SAFE=()
for s in $SAFE_UNHEALTHY; do SAFE[$s]=1; done

if ! docker info >/dev/null 2>&1; then
  cat >&2 <<'EOF'
heal: no access to the Docker daemon, nothing was changed.
  - daemon not running:  start Docker (Desktop, or `sudo systemctl start docker`)
  - daemon running:      your user is not in the docker group
        sudo usermod -aG docker "$USER"   then log out and back in
EOF
  exit 2
fi

rows="$($DC ps -a --format '{{.Service}}|{{.State}}|{{.Health}}|{{.ExitCode}}' 2>/dev/null)"
if [ -z "$rows" ]; then
  echo "heal: no containers for this project (nothing has been started yet)."
  exit 0
fi

is_oneshot() {
  case " $ONESHOT " in *" $1 "*) return 0 ;; *) return 1 ;; esac
}

wait_for_health() {
  local svc="$1" line state health i
  for i in $(seq 1 "$WAIT_SECONDS"); do
    # Same single format as the scan above, so the two never disagree about
    # which column means what.
    line="$($DC ps -a --format '{{.Service}}|{{.State}}|{{.Health}}|{{.ExitCode}}' 2>/dev/null \
      | awk -F'|' -v s="$svc" '$1 == s { print; exit }')"
    state="$(printf '%s' "$line" | cut -d'|' -f2)"
    health="$(printf '%s' "$line" | cut -d'|' -f3)"
    if [ "$state" = "running" ]; then
      if [ "$health" = "healthy" ]; then echo "          $svc: healthy"; return 0; fi
      if [ -z "$health" ];        then echo "          $svc: up (no healthcheck)"; return 0; fi
    fi
    sleep 1
  done
  echo "          $svc: restarted but still '$state/${health:-no probe}' after ${WAIT_SECONDS}s"
  echo "          follow it with: docker compose logs -f $svc"
}

echo "== heal ($([ "$DRY" = "1" ] && echo "dry run, nothing will change" || echo "applying"))"

woke=0
left=0
fine=0
failed=0

while IFS='|' read -r svc state health code; do
  [ -n "${svc:-}" ] || continue
  action="none"
  reason=""

  case "$state" in
    running)
      case "$health" in
        unhealthy)
          if [ -n "${SAFE[$svc]:-}" ]; then
            action=restart
            reason="running but its own probe says unhealthy"
          else
            action=skip
            reason="unhealthy — its probe watches a dependency, so restarting it would loop"
          fi
          ;;
        starting)
          action=skip
          reason="probe still starting"
          ;;
        *)
          action=none
          reason="running and ${health:-has no healthcheck}"
          ;;
      esac
      ;;
    exited|dead)
      if is_oneshot "$svc"; then
        action=skip
        reason="one-shot job, exit $code is its normal end"
      else
        action=restart
        reason="stopped (exit $code)"
      fi
      ;;
    created)
      action=restart
      reason="created but never started"
      ;;
    paused)
      action=skip
      reason="paused on purpose (someone is debugging)"
      ;;
    restarting)
      action=skip
      reason="Docker is already restarting it"
      ;;
    *)
      action=skip
      reason="state '$state'"
      ;;
  esac

  case "$action" in
    none)
      fine=$((fine + 1))
      printf '  ok      %-22s %s\n' "$svc" "$reason"
      ;;
    skip)
      left=$((left + 1))
      printf '  skip    %-22s %s\n' "$svc" "$reason"
      ;;
    restart)
      if [ "$DRY" = "1" ]; then
        left=$((left + 1))
        printf '  would   %-22s %s\n' "$svc" "$reason"
      elif $DC restart "$svc" >/dev/null 2>&1; then
        woke=$((woke + 1))
        printf '  woke    %-22s %s\n' "$svc" "$reason"
        wait_for_health "$svc"
      else
        failed=$((failed + 1))
        printf '  FAILED  %-22s %s (see: docker compose logs %s)\n' "$svc" "$reason" "$svc"
      fi
      ;;
  esac
done <<< "$rows"

echo "== $woke woken, $left left alone, $fine already fine$( [ "$failed" -gt 0 ] && echo ", $failed failed")"
if [ "$failed" -gt 0 ]; then
  echo "   a service that will not restart is a real failure, not a transient one; read its logs." >&2
  exit 1
fi
exit 0
