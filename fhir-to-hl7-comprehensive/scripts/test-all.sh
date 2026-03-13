#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${FHIR_BASE_URL:-http://localhost:8090/fhir/r4}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TEST_DIR="$SCRIPT_DIR/../testdata"
PASS=0
FAIL=0

send() {
  local resource_type="$1"
  local file="$2"
  local url="$BASE_URL/$resource_type"

  printf "%-25s → POST %s ... " "$resource_type" "$url"
  status=$(curl -s -o /dev/null -w "%{http_code}" \
    -X POST "$url" \
    -H "Content-Type: application/fhir+json" \
    -d @"$file")

  if [ "$status" -ge 200 ] && [ "$status" -lt 300 ]; then
    echo "OK ($status)"
    PASS=$((PASS + 1))
  else
    echo "FAIL ($status)"
    FAIL=$((FAIL + 1))
  fi
}

echo "=============================================="
echo "  FHIR-to-HL7 Comprehensive — Test Suite"
echo "=============================================="
echo ""

send "Patient"             "$TEST_DIR/patient.json"
send "Encounter"           "$TEST_DIR/encounter.json"
send "Observation"         "$TEST_DIR/observation.json"
send "DiagnosticReport"    "$TEST_DIR/diagnostic-report.json"
send "MedicationRequest"   "$TEST_DIR/medication-request.json"
send "AllergyIntolerance"  "$TEST_DIR/allergy-intolerance.json"
send "ServiceRequest"      "$TEST_DIR/service-request.json"
send "Condition"           "$TEST_DIR/condition.json"
send "Immunization"        "$TEST_DIR/immunization.json"
send "Appointment"         "$TEST_DIR/appointment.json"
send "Coverage"            "$TEST_DIR/coverage.json"
send "Procedure"           "$TEST_DIR/procedure.json"

echo ""
echo "=============================================="
echo "  Results: $PASS passed, $FAIL failed"
echo "=============================================="

[ "$FAIL" -eq 0 ] || exit 1
