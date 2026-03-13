#!/usr/bin/env bash
# Sends a CCDA document via HTTP POST.
# Usage: ./scripts/send-ccda.sh [file]
# Default: testdata/ccda-discharge-summary.xml
set -euo pipefail
FILE="${1:-testdata/ccda-discharge-summary.xml}"
curl -X POST http://localhost:8081/document \
  -H "Content-Type: application/xml" \
  -d @"$FILE"
echo ""
echo "Sent $(basename "$FILE") to http://localhost:8081/document"
