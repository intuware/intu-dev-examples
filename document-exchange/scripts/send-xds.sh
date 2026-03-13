#!/usr/bin/env bash
# Sends an IHE XDS ProvideAndRegister request via HTTP POST.
# Usage: ./scripts/send-xds.sh [file]
# Default: testdata/ihe-xds-provide-document.xml
set -euo pipefail
FILE="${1:-testdata/ihe-xds-provide-document.xml}"
curl -X POST http://localhost:8180/xds/repository/provide \
  -H "Content-Type: text/xml" \
  -d @"$FILE"
echo ""
echo "Sent $(basename "$FILE") to http://localhost:8180/xds/repository/provide"
