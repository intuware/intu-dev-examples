#!/usr/bin/env bash
set -e
echo "=== Testing Document Exchange Examples ==="

echo ""
echo "--- 1. Sending CCDA discharge summary (HTTP :8081/document) ---"
curl -s -X POST http://localhost:8081/document \
  -H "Content-Type: application/xml" \
  -d @testdata/ccda-discharge-summary.xml
echo ""
sleep 2

echo ""
echo "--- 2. Sending IHE XDS ProvideAndRegister (HTTP :8180) ---"
curl -s -X POST http://localhost:8180/xds/repository/provide \
  -H "Content-Type: text/xml" \
  -d @testdata/ihe-xds-provide-document.xml
echo ""
sleep 2

echo ""
echo "--- Checking output files ---"
ls -la ./output/ 2>/dev/null || echo "(output dir empty or not found)"

echo ""
echo "--- Checking SFTP outbound ---"
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/documents/ <<< "ls -la" 2>/dev/null || echo "(SFTP not available)"

echo ""
echo "=== All document exchange tests complete ==="
