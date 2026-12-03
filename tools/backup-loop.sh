#!/bin/sh
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
BACKUP_INTERVAL_SECONDS="${BACKUP_INTERVAL_SECONDS:-86400}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"
lock_dir=""
database_tmp=""
files_tmp=""

positive_integer() {
  case "$1" in
    ''|*[!0-9]*) return 1 ;;
  esac
  [ "$1" -gt 0 ]
}

if ! positive_integer "$BACKUP_INTERVAL_SECONDS"; then
  echo "BACKUP_INTERVAL_SECONDS must be a positive integer" >&2
  exit 2
fi

if ! positive_integer "$BACKUP_RETENTION_DAYS"; then
  echo "BACKUP_RETENTION_DAYS must be a positive integer" >&2
  exit 2
fi

backup_once() {
  umask 077
  mkdir -p "$BACKUP_DIR"

  lock_dir="$BACKUP_DIR/.backup-lock"
  if ! mkdir "$lock_dir"; then
    echo "Another backup is already running" >&2
    exit 1
  fi

  timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
  database_tmp="$BACKUP_DIR/.nexus-$timestamp.dump.tmp"
  files_tmp="$BACKUP_DIR/.nexus-$timestamp-files.tar.gz.tmp"
  trap 'rm -f "${database_tmp:-}" "${files_tmp:-}"; rm -rf "${lock_dir:-}"' EXIT
  trap 'exit 1' HUP INT TERM

  pg_dump --format=custom --file="$database_tmp"
  tar -czf "$files_tmp" -C /source chat_uploads avatars
  mv "$database_tmp" "$BACKUP_DIR/nexus-$timestamp.dump"
  database_tmp=""
  mv "$files_tmp" "$BACKUP_DIR/nexus-$timestamp-files.tar.gz"
  files_tmp=""

  find "$BACKUP_DIR" -type f -name 'nexus-*' \
    -mtime "+$BACKUP_RETENTION_DAYS" -exec rm -f {} \;

  rm -rf "$lock_dir"
  lock_dir=""
  trap - EXIT HUP INT TERM
  printf 'Backup completed: %s/nexus-%s.dump and %s/nexus-%s-files.tar.gz\n' \
    "$BACKUP_DIR" "$timestamp" "$BACKUP_DIR" "$timestamp"
}

case "${1:-loop}" in
  once)
    backup_once
    ;;
  loop)
    sleep "$BACKUP_INTERVAL_SECONDS"
    while :; do
      backup_once
      sleep "$BACKUP_INTERVAL_SECONDS"
    done
    ;;
  *)
    echo "Usage: backup-loop.sh [once|loop]" >&2
    exit 2
    ;;
esac
