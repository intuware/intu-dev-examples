#!/usr/bin/env bash
# Sends an HL7v2 message file wrapped in MLLP framing over TCP.
# Usage: ./scripts/send-mllp.sh <port> <hl7-file>
set -euo pipefail
PORT="${1:?Usage: send-mllp.sh <port> <hl7-file>}"
FILE="${2:?Usage: send-mllp.sh <port> <hl7-file>}"
VT=$(printf '\x0b')
FS=$(printf '\x1c')
CR=$(printf '\x0d')

payload() { printf '%s%s%s%s' "$VT" "$(cat "$FILE")" "$FS" "$CR"; }

# Different nc implementations use different flags to flush+close after stdin
# EOF: OpenBSD/GNU netcat supports -q N, Apple (macOS) nc supports -w N but
# not -q. Auto-detect so the script works unchanged on both.
NC_HELP=$(nc -h 2>&1 || true)
if printf '%s' "$NC_HELP" | grep -Eq -- '(^|[[:space:]])-q[[:space:]]'; then
  payload | nc -q1 localhost "$PORT"
elif printf '%s' "$NC_HELP" | grep -Eq -- '(^|[[:space:]])-w[[:space:]]'; then
  payload | nc -w1 localhost "$PORT"
else
  { payload; sleep 1; } | nc localhost "$PORT"
fi

echo "Sent $(basename "$FILE") to localhost:$PORT"
