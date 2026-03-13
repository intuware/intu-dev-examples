#!/usr/bin/env bash
set -e
echo "=== Testing Patient Admin (ADT) Examples ==="

echo ""
echo "--- 1. Registration (ADT^A04) → EHR API (TCP :6691) ---"
./scripts/send-mllp.sh 6691 testdata/adt-a04-register.hl7
sleep 2

echo ""
echo "--- 2. Admit (ADT^A01) → FHIR (TCP :6692) ---"
./scripts/send-mllp.sh 6692 testdata/adt-a01-admit.hl7
sleep 2

echo ""
echo "--- 3. Update (ADT^A08) → Kafka (TCP :6693) ---"
./scripts/send-mllp.sh 6693 testdata/adt-a08-update.hl7
sleep 2

echo ""
echo "--- 4. Discharge (ADT^A03) → SFTP (TCP :6694) ---"
./scripts/send-mllp.sh 6694 testdata/adt-a03-discharge.hl7
sleep 2

echo ""
echo "--- 5. Merge (ADT^A40) → MPI API (TCP :6695) ---"
./scripts/send-mllp.sh 6695 testdata/adt-a40-merge.hl7
sleep 2

echo ""
echo "--- Checking SFTP discharge directory ---"
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/discharge/ <<< "ls -la" 2>/dev/null || echo "(SFTP check skipped if not in Docker)"

echo ""
echo "=== All patient-admin tests complete ==="
