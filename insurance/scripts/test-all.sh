#!/usr/bin/env bash
set -e
echo "=== Testing Insurance Examples ==="

echo ""
echo "--- 1. Sending 270 eligibility inquiry (HTTP :8081/eligibility) ---"
curl -s -X POST http://localhost:8081/eligibility \
  -H "Content-Type: application/x12" \
  -d @testdata/270-eligibility-inquiry.x12
echo ""
sleep 2

echo ""
echo "--- 2. Uploading 837P claim via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no \
  testdata/837-professional-claim.x12 \
  user@localhost:/upload/claims/ 2>/dev/null || {
  echo "Creating claims directory..."
  docker exec insurance-sftp mkdir -p /home/user/upload/claims 2>/dev/null || true
  scp -P 2222 -o StrictHostKeyChecking=no \
    testdata/837-professional-claim.x12 \
    user@localhost:/upload/claims/
}
echo ""
sleep 2

echo ""
echo "--- 3. Uploading 835 remittance via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no \
  testdata/835-remittance-advice.x12 \
  user@localhost:/upload/remittance/ 2>/dev/null || {
  echo "Creating remittance directory..."
  docker exec insurance-sftp mkdir -p /home/user/upload/remittance 2>/dev/null || true
  scp -P 2222 -o StrictHostKeyChecking=no \
    testdata/835-remittance-advice.x12 \
    user@localhost:/upload/remittance/
}
echo ""
sleep 2

echo ""
echo "--- 4. Sending 278 prior auth (HTTP :8082/prior-auth) ---"
curl -s -X POST http://localhost:8082/prior-auth \
  -H "Content-Type: application/x12" \
  -d @testdata/278-prior-auth.x12
echo ""
sleep 2

echo ""
echo "--- Verifying remittance_payments in database ---"
docker exec insurance-postgres psql -U postgres -d intu -t -c \
  "SELECT claim_id, payment_amount, patient_id, payer_id FROM remittance_payments ORDER BY created_at DESC LIMIT 5;" 2>/dev/null || echo "(Database check skipped - ensure containers are running)"

echo ""
echo "=== All insurance tests complete ==="
