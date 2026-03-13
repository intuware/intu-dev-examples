#!/usr/bin/env bash
set -e
echo "=== Testing Billing Examples ==="

echo ""
echo "--- 1. Sending DFT^P03 charge (TCP :6661) ---"
./scripts/send-mllp.sh 6661 testdata/dft-p03-charge.hl7
sleep 2

echo ""
echo "--- 2. Posting superbill JSON (HTTP :8081/superbill) ---"
curl -s -X POST http://localhost:8081/superbill \
  -H "Content-Type: application/json" \
  -d @testdata/superbill.json
echo ""
sleep 2

echo ""
echo "--- Checking output files ---"
ls -la ./output/

echo ""
echo "--- Verifying charges in database ---"
psql "${INTU_POSTGRES_DSN:-postgres://postgres:postgres@localhost:5433/intu?sslmode=disable}" -c "SELECT charge_id, patient_id, procedure_code, amount, service_date FROM charges ORDER BY created_at DESC LIMIT 5;"

echo ""
echo "=== All billing tests complete ==="
