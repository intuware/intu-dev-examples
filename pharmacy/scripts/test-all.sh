#!/usr/bin/env bash
set -e
echo "=== Testing Pharmacy Examples ==="

echo ""
echo "--- 1. Sending RDE^O11 medication order (TCP :6671) ---"
./scripts/send-mllp.sh 6671 testdata/rde-o11-med-order.hl7
sleep 2

echo ""
echo "--- 2. Sending RDS^O13 dispense (TCP :6672) ---"
./scripts/send-mllp.sh 6672 testdata/rds-o13-dispense.hl7
sleep 2

echo ""
echo "--- 3. Sending FHIR MedicationRequest (HTTP :8090) ---"
curl -s -X POST "http://localhost:8090/fhir/r4/MedicationRequest" \
  -H "Content-Type: application/fhir+json" \
  -d @testdata/fhir-medication-request.json
echo ""
sleep 2

echo ""
echo "=== All pharmacy tests complete ==="
