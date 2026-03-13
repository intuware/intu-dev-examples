#!/usr/bin/env bash
set -e
echo "=== Testing Radiology Examples ==="

echo ""
echo "--- 1. Sending ORM^O01 radiology order (TCP :6681) ---"
./scripts/send-mllp.sh 6681 testdata/orm-o01-rad-order.hl7
sleep 2

echo ""
echo "--- 2. Sending ORU^R01 radiology report to EHR API (TCP :6682) ---"
./scripts/send-mllp.sh 6682 testdata/oru-r01-rad-report.hl7
sleep 2

echo ""
echo "--- DICOM channels (11112, 11113) ---"
echo "To test DICOM channels, use Orthanc REST API or storescu:"
echo "  - Orthanc UI: http://localhost:8042"
echo "  - storescu -c INTU_ROUTER@localhost:11112 <dicom-file>  # dicom-to-dicom"
echo "  - storescu -c INTU_FHIR@localhost:11113 <dicom-file>    # dicom-to-fhir"

echo ""
echo "=== Radiology tests complete ==="
