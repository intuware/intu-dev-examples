#!/usr/bin/env bash
set -e
echo "=== Testing Laboratory Examples ==="

echo ""
echo "--- 1. Sending ORM^O01 lab order (TCP :6661) ---"
./scripts/send-mllp.sh 6661 testdata/orm-o01-lab-order.hl7
sleep 2

echo ""
echo "--- 2. Dropping ORU^R01 lab result via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no testdata/oru-r01-lab-result.hl7 user@localhost:/upload/results/
sleep 2

echo ""
echo "--- 3. Sending ORU^R01 for file archival (TCP :6663) ---"
./scripts/send-mllp.sh 6663 testdata/oru-r01-lab-result.hl7
sleep 2

echo ""
echo "--- Checking output files ---"
ls -la ./output/

echo ""
echo "--- Checking SFTP outbound ---"
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/reflab-orders/ <<< "ls -la"

echo ""
echo "=== All laboratory tests complete ==="
