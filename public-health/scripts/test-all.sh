#!/usr/bin/env bash
set -e
echo "=== Testing Public Health Examples ==="

# Ensure input directory exists for cancer-registry file watcher
mkdir -p input

# Create SFTP directories for immunization channel (first run)
docker exec public-health-sftp mkdir -p /home/user/upload/immunization-inbox /home/user/upload/immunization-inbox/processed 2>/dev/null || true

echo ""
echo "--- 1. Sending ORU^R01 ELR reportable (TCP :6661) ---"
./scripts/send-mllp.sh 6661 testdata/oru-r01-elr-reportable.hl7
sleep 2

echo ""
echo "--- 2. Dropping VXU^V04 immunization via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no testdata/vxu-v04-immunization.hl7 user@localhost:/upload/immunization-inbox/ 2>/dev/null || \
  scp -P 2222 -o StrictHostKeyChecking=no testdata/vxu-v04-immunization.hl7 user@localhost:/upload/
sleep 2

echo ""
echo "--- 3. Sending ADT^A04 ED visit for syndromic surveillance (TCP :6663) ---"
./scripts/send-mllp.sh 6663 testdata/adt-a04-ed-visit.hl7
sleep 2

echo ""
echo "--- 4. Copying cancer registry abstract to input/ ---"
cp testdata/cancer-registry-abstract.hl7 input/
sleep 5

echo ""
echo "--- Checking SFTP ELR outbound ---"
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/elr/ <<< "ls -la" 2>/dev/null || echo "(ELR directory may be empty or not yet created)"

echo ""
echo "--- Checking SFTP immunization outbox ---"
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/immunization-outbox/ <<< "ls -la" 2>/dev/null || echo "(Immunization outbox may be empty)"

echo ""
echo "--- Checking input/processed ---"
ls -la input/processed/ 2>/dev/null || echo "(No processed files yet)"

echo ""
echo "=== All public health tests complete ==="
