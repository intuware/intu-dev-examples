#!/usr/bin/env bash
set -e
echo "=== Testing HIE Examples ==="

echo ""
echo "--- 1. Sending CCDA via HTTP (port 8081) ---"
curl -s -X POST -H "Content-Type: application/xml" \
  --data-binary @testdata/ccda-continuity-of-care.xml \
  http://localhost:8081/ccda
echo ""

echo ""
echo "--- 2. Sending ADT^A01 admission (TCP :6661) ---"
./scripts/send-mllp.sh 6661 testdata/adt-a01-admit.hl7
sleep 2

echo ""
echo "--- 3. Sending referral via HTTP (port 8082) ---"
curl -s -X POST -H "Content-Type: application/json" \
  -d @testdata/referral-request.json \
  http://localhost:8082/referral
echo ""

echo ""
echo "--- Verifying HAPI FHIR ---"
echo "Check Patient resource: curl -s 'http://localhost:8080/fhir/Patient?name=Smith' | jq ."
echo "Check Bundle: curl -s 'http://localhost:8080/fhir/Bundle' | jq '.entry[0:3]'"

echo ""
echo "=== All HIE tests complete ==="
