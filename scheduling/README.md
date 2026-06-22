# Scheduling Integration Examples

Scheduling integrations synchronize appointment data between systems. External clinics and practices send SIU^S12 appointment files via SFTP, bulk schedule imports arrive as CSV files, and the system generates appointment reminder emails by polling a database. This example includes a **Mailpit** container so you can see the reminder emails in a web inbox, and a PostgreSQL init script that seeds sample appointment data for the database-polling channel.

## Overview

This project showcases common scheduling integration patterns:

- **Inbound appointments** — External systems drop SIU^S12 HL7 files on SFTP; the engine transforms them to JSON and POSTs to the scheduling API
- **Reminder emails** — Database poll finds appointments due within 24 hours and sends reminder emails via SMTP
- **Schedule sync** — CSV schedule imports from SFTP are forwarded to the EHR schedule import API

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `appointment-sftp-to-http` | SFTP poll | HTTP POST | HL7v2 → JSON | Picks up SIU^S12 from SFTP, extracts SCH/PID/AIP/AIL, posts to scheduling API |
| `reminder-db-to-email` | Database poll | SMTP | Raw → Raw | Polls appointments due within 24h, sends reminder emails |
| `sync-sftp-to-http` | SFTP poll | HTTP POST | CSV → JSON | Picks up CSV schedule imports, forwards to EHR API |

## Prerequisites

- **Docker** and **Docker Compose** — for running the full stack
- **intu** CLI — for local development (build from repo or install)
- **Node.js** ≥ 18 — for TypeScript compilation and `intu-dev` runtime

This example uses PostgreSQL. Intu also supports MySQL, SQL Server, and SQLite -- see the [database destination docs](https://intu.dev/destinations/database/) for other configurations.

## Quick Start

```bash
docker-compose up --build
```

This starts:

- **PostgreSQL** — message storage, audit, and appointments table (seeded with sample data)
- **SFTP** — mock file drop for appointments and schedules (user: `user`, pass: `pass`)
- **Mailpit** — SMTP server (port 1025) and **web UI** (port 8025) to view reminder emails
- **MockServer** — mock REST APIs for appointments and schedule import
- **intu** — the integration engine with all three channels

## Channels

### 1. appointment-sftp-to-http

Polls SFTP for SIU^S12 appointment files, parses SCH (schedule ID, datetime, duration), PID (patient), AIP (provider), AIL (location), and POSTs JSON to the scheduling API.

**Test:**
```bash
# Create directory and drop file
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost <<< "mkdir -p upload/appointments"
scp -P 2222 -o StrictHostKeyChecking=no testdata/siu-s12-appointment.hl7 user@localhost:upload/appointments/
```

### 2. reminder-db-to-email

Polls the `appointments` table for rows where `appointment_date` is within 24 hours and `reminder_sent = FALSE`, builds a plain-text email body, and sends via SMTP. After sending, it updates `reminder_sent = TRUE` for the row.

**Test:** The seed data includes appointments 1–3 days in the future. To trigger reminders, either wait for one to fall within 24 hours or manually insert an appointment:

```sql
INSERT INTO appointments (patient_id, patient_name, patient_email, appointment_date, provider_name, department)
VALUES ('PAT999', 'Test Patient', 'patient@example.com', NOW() + INTERVAL '1 hour', 'Dr. Test', 'Cardiology');
```

Then check **Mailpit** at http://localhost:8025 to see the reminder email.

### 3. sync-sftp-to-http

Polls SFTP for CSV files in `/upload/schedules`, parses them, and POSTs the records as JSON to the EHR schedule import API.

**Test:**
```bash
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost <<< "mkdir -p upload/schedules"
scp -P 2222 -o StrictHostKeyChecking=no testdata/schedule-import.csv user@localhost:upload/schedules/
```

## Testing

Run all tests (from project root):

```bash
./scripts/test-all.sh
```

This creates SFTP directories, drops the SIU^S12 and CSV test files, and reminds you to check Mailpit for reminder emails.

## Mailpit Web UI

**View reminder emails at http://localhost:8025**

Mailpit captures all SMTP traffic (port 1025) and provides a web interface to inspect messages. Use it to verify that appointment reminders are sent with the correct subject, recipient, and body.

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6661–6664, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage, audit, appointments table |
| sftp | 2222 | Mock SFTP for appointments and schedules |
| mailpit | 1025 (SMTP), 8025 (Web UI) | SMTP capture and email viewer |
| mockserver | 1080 | Mock REST APIs |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **Mailpit Web UI:** http://localhost:8025
- **SFTP:** `sftp -P 2222 user@localhost` (password: `pass`)

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **scheduling-api-output** — Set `url` to your scheduling/appointment API
- **email-alerts** — Set `host`, `port`, `from`, `to`, `subject` for your SMTP server
- **ehr-api-output** — Set `url` to your EHR schedule import API

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. For SFTP, Mailpit, and HTTP destinations, use `localhost` with appropriate ports when running services locally.
