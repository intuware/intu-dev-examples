#!/usr/bin/env bash
# Sends an HL7v2 message file wrapped in MLLP framing over TCP.
# Usage: ./scripts/send-mllp.sh <port> <hl7-file>
set -euo pipefail
PORT="${1:?Usage: send-mllp.sh <port> <hl7-file>}"
FILE="${2:?Usage: send-mllp.sh <port> <hl7-file>}"
VT=$(printf '\x0b')
FS=$(printf '\x1c')
CR=$(printf '\x0d')

# netcat flags differ between implementations: GNU/Linux netcat supports
# `-q <secs>` (quit N seconds after EOF on stdin), but BSD/macOS nc does not
# and instead uses `-w <secs>` as an idle timeout. Detect which one is present
# so the script works on both.
if nc -h 2>&1 | grep -qe '-q'; then
  NC_WAIT=(-q 1)
else
  NC_WAIT=(-w 1)
fi

printf '%s%s%s%s' "$VT" "$(cat "$FILE")" "$FS" "$CR" | nc "${NC_WAIT[@]}" localhost "$PORT"
echo "Sent $(basename "$FILE") to localhost:$PORT"
