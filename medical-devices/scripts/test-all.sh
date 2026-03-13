#!/usr/bin/env bash
set -e
echo "=== Testing Medical Devices Examples ==="

echo ""
echo "--- 1. Sending ORU^R01 vitals (TCP :6661) -> EHR API ---"
./scripts/send-mllp.sh 6661 testdata/oru-r01-vitals.hl7
sleep 2

echo ""
echo "--- 2. Sending ORU^R01 critical alarm (TCP :6662) -> Email ---"
./scripts/send-mllp.sh 6662 testdata/oru-r01-critical-alarm.hl7
sleep 2

echo ""
echo "--- 3. Sending normal vitals to alarm channel (should be filtered by validator) ---"
./scripts/send-mllp.sh 6662 testdata/oru-r01-vitals.hl7
sleep 2

echo ""
echo "=== All medical devices tests complete ==="
echo ""
echo "Check Mailpit inbox at http://localhost:8025 for the critical alarm email."
