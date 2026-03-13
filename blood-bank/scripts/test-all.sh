#!/usr/bin/env bash
set -e
echo "=== Testing Blood Bank Examples ==="

echo ""
echo "--- 1. Sending ORM^O01 blood order (TCP :6661) ---"
./scripts/send-mllp.sh 6661 testdata/orm-o01-blood-order.hl7
sleep 2

echo ""
echo "--- 2. Dropping ORU^R01 crossmatch result via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no testdata/oru-r01-crossmatch.hl7 user@localhost:/upload/results/
sleep 2

echo ""
echo "=== All blood bank tests complete ==="
