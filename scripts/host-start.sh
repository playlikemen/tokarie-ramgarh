#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

mkdir -p "$ROOT/.data"

NEXT_PID_FILE="$ROOT/.data/host-next.pid"
TUNNEL_PID_FILE="$ROOT/.data/host-tunnel.pid"
NEXT_LOG="$ROOT/.data/host-next.log"
TUNNEL_LOG="$ROOT/.data/host-tunnel.log"
PORT="${TOK_PORT:-3090}"
TUNNEL_CFG="${TOK_TUNNEL_CONFIG:-$HOME/.cloudflared/tokarie.yml}"
CLOUDFLARED_BIN="${CLOUDFLARED:-$HOME/.local/bin/cloudflared}"

if [[ ! -d "$ROOT/.next" ]]; then
  echo "Missing .next build output. Run pnpm build first." >&2
  exit 1
fi

if [[ ! -f "$TUNNEL_CFG" ]]; then
  echo "Missing tunnel config: $TUNNEL_CFG" >&2
  exit 1
fi

# Stop any previous instance managed by these pidfiles
"$ROOT/scripts/host-stop.sh" >/dev/null 2>&1 || true

unset http_proxy HTTP_PROXY https_proxy HTTPS_PROXY
: >"$NEXT_LOG"
: >"$TUNNEL_LOG"

# Start Next.js production server detached
setsid "$ROOT/node_modules/.bin/next" start -H 127.0.0.1 -p "$PORT" </dev/null >>"$NEXT_LOG" 2>&1 &
NEXT_PID=$!
echo "$NEXT_PID" >"$NEXT_PID_FILE"

for _ in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:$PORT/robots.txt" >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$NEXT_PID" 2>/dev/null; then
    echo "Next.js server exited prematurely. Check $NEXT_LOG" >&2
    tail -n 30 "$NEXT_LOG" >&2 || true
    exit 1
  fi
  sleep 0.5
done

if ! curl -sf "http://127.0.0.1:$PORT/robots.txt" >/dev/null 2>&1; then
  echo "Next.js server failed readiness check on 127.0.0.1:$PORT" >&2
  exit 1
fi

# Start Cloudflare Tunnel detached
setsid "$CLOUDFLARED_BIN" tunnel --config "$TUNNEL_CFG" --protocol http2 run </dev/null >>"$TUNNEL_LOG" 2>&1 &
TUNNEL_PID=$!
echo "$TUNNEL_PID" >"$TUNNEL_PID_FILE"

for _ in $(seq 1 30); do
  if grep -q "Registered tunnel connection" "$TUNNEL_LOG" 2>/dev/null; then
    break
  fi
  if ! kill -0 "$TUNNEL_PID" 2>/dev/null; then
    echo "cloudflared exited prematurely. Check $TUNNEL_LOG" >&2
    tail -n 30 "$TUNNEL_LOG" >&2 || true
    exit 1
  fi
  sleep 0.5
done

echo "Next.js server running (pid $NEXT_PID on http://127.0.0.1:$PORT)"
echo "Cloudflare tunnel running (pid $TUNNEL_PID -> https://tokarie.campusloop.space)"
