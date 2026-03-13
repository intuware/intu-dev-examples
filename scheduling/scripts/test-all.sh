#!/usr/bin/env bash
set -e
echo "=== Testing Scheduling Examples ==="

echo ""
echo "--- 1. Creating SFTP directories ---"
{ echo "mkdir upload/appointments"; echo "mkdir upload/schedules"; echo "mkdir upload/appointments/processed"; echo "mkdir upload/schedules/processed"; } | sftp -P 2222 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null user@localhost 2>/dev/null || true

echo ""
echo "--- 2. Dropping SIU^S12 appointment via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null testdata/siu-s12-appointment.hl7 user@localhost:upload/appointments/
sleep 12

echo ""
echo "--- 3. Dropping schedule import CSV via SFTP ---"
scp -P 2222 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null testdata/schedule-import.csv user@localhost:upload/schedules/
sleep 12

echo ""
echo "--- 4. Reminder channel polls database (appointments within 24h) ---"
echo "    Check Mailpit at http://localhost:8025 for reminder emails"

echo ""
echo "=== All scheduling tests complete ==="
echo ""
echo "Next steps:"
echo "  - Dashboard: http://localhost:3000 (admin/admin)"
echo "  - Mailpit web UI: http://localhost:8025 (view reminder emails)"
