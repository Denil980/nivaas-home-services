#!/bin/bash
# Starts the database bridge chain and exposes it publicly.
#
# Chain: PostgreSQL -> HTTP bridge -> WebSocket adapter -> public tunnel
#
# The bridge and adapter run as long-lived Node processes. The tunnel is
# supervised so it reconnects and republishes a fresh hostname when the edge
# drops it. The current hostname is written to /tmp/ws_public.txt.
set -u
cd /app

LOG_DIR=/tmp
TUNNEL_LOG="$LOG_DIR/cf-ws.log"
URL_FILE="$LOG_DIR/ws_public.txt"

cleanup() {
  for pattern in "tsx scripts/db-bridge" "tsx scripts/tcp-ws-adapter" "cloudflared tunnel" "tunnel-supervisor"; do
    ps -eo pid,args | grep -E "$pattern" | grep -v grep | awk '{print $1}' \
      | while read -r pid; do kill -9 "$pid" 2>/dev/null || true; done
  done
}

start_bridge() {
  setsid --fork npx tsx scripts/db-bridge.ts > "$LOG_DIR/bridge.log" 2>&1 < /dev/null
  sleep 6
}

start_adapter() {
  setsid --fork npx tsx scripts/tcp-ws-adapter.ts > "$LOG_DIR/ws-adapter.log" 2>&1 < /dev/null
  sleep 6
}

start_tunnel_supervisor() {
  cat > "$LOG_DIR/tunnel-supervisor.sh" <<'SUP'
#!/bin/bash
cd /app
for i in $(seq 1 1000); do
  echo "=== attempt $i $(date -u +%H:%M:%S) ===" >> /tmp/cf-ws.log
  ./.tools/cloudflared tunnel --url http://127.0.0.1:15435 --no-autoupdate >> /tmp/cf-ws.log 2>&1
  sleep 2
done
SUP
  chmod +x "$LOG_DIR/tunnel-supervisor.sh"
  setsid --fork "$LOG_DIR/tunnel-supervisor.sh" > /dev/null 2>&1 < /dev/null
}

cleanup
rm -f "$TUNNEL_LOG" "$URL_FILE"

start_bridge
start_adapter
start_tunnel_supervisor

# Wait for a published hostname and record it.
for _ in $(seq 1 40); do
  url=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" 2>/dev/null | tail -1)
  if [ -n "$url" ]; then
    echo "$url" > "$URL_FILE"
    break
  fi
  sleep 2
done

echo "tunnel url: $(cat "$URL_FILE" 2>/dev/null)"
echo "chain listeners:"
ss -ltn 2>/dev/null | grep -E '15433|15435' || true
