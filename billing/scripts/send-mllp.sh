#!/usr/bin/env bash
# Sends an HL7v2 message file wrapped in MLLP framing over TCP.
# Usage: ./scripts/send-mllp.sh <port> <hl7-file>
set -euo pipefail
PORT="${1:?Usage: send-mllp.sh <port> <hl7-file>}"
FILE="${2:?Usage: send-mllp.sh <port> <hl7-file>}"
VT=$(printf '\x0b')
FS=$(printf '\x1c')
CR=$(printf '\x0d')
# Use -w (wait/timeout) for BSD/macOS nc; GNU nc also accepts -w. Avoid -q (GNU-only).
printf '%s%s%s%s' "$VT" "$(cat "$FILE")" "$FS" "$CR" | nc -w 2 localhost "$PORT"
echo "Sent $(basename "$FILE") to localhost:$PORT"
