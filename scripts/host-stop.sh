#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NEXT_PID_FILE="$ROOT/.data/host-next.pid"
TUNNEL_PID_FILE="$ROOT/.data/host-tunnel.pid"

stop_pid_file() {
  local file="$1"
  local label="$2"
  if [[ -f "$file" ]]; then
    local pid
    pid="$(cat "$file" || true)"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      sleep 1
      kill -9 "$pid" 2>/dev/null || true
      echo "Stopped $label (pid $pid)"
    fi
    rm -f "$file"
  fi
}

stop_pid_file "$TUNNEL_PID_FILE" "cloudflared"
stop_pid_file "$NEXT_PID_FILE" "next server"
