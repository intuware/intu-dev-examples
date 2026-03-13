# Medical Devices / IoT Integration Examples

This intu example demonstrates integration with bedside monitors and medical IoT devices. It covers routing vital signs to the EHR and sending critical alarm notifications via email when device readings exceed safe thresholds.

## Overview

Bedside monitors and connected medical devices generate ORU^R01 (Observation Report) HL7v2 messages with vital signs and lab-like observations. This project showcases:

- **Vitals routing** — Bedside monitors send ORU^R01 via TCP/MLLP; the engine transforms to JSON and POSTs to the EHR API
- **Critical alarm alerts** — Messages with abnormal OBX flags (HH, LL, H, L) trigger email alerts to nurse stations; normal readings are filtered out by the validator

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `vitals-tcp-to-http` | TCP :6661 (MLLP) | HTTP POST | HL7v2 → JSON | Routes ORU^R01 vital signs from bedside monitors to EHR API |
| `alarm-tcp-to-email` | TCP :6662 (MLLP) | SMTP | HL7v2 → JSON | Sends critical device alarms (HH/LL/H/L flags) as email alerts; filters out normal readings |

## Prerequisites

- **Docker** and **Docker Compose** — for running the full stack
- **intu** CLI — for local development (build from repo or install)
- **Node.js** ≥ 18 — for TypeScript compilation and `intu-dev` runtime

## Quick Start

```bash
docker-compose up --build
```

This starts:

- **PostgreSQL** — message storage and audit
- **Mailpit** — SMTP (1025) and web UI (8025) for viewing emails
- **MockServer** — mock EHR REST API for vitals
- **intu** — the integration engine with both channels

## Channels

### 1. vitals-tcp-to-http

Routes ORU^R01 vital signs from bedside monitors to the EHR REST API. The transformer parses PID (patient, room) and OBX segments to build a JSON payload with code, name, value, units, range, flag, and timestamp for each observation.

**Test:**
```bash
./scripts/send-mllp.sh 6661 testdata/oru-r01-vitals.hl7
```

### 2. alarm-tcp-to-email

Processes ORU^R01 messages that contain critical/abnormal OBX flags (HH, LL, H, L). The validator rejects normal readings; only messages with at least one critical flag are forwarded. The transformer builds a plain-text email body with patient name, room, and highlighted critical values.

**Test:**
```bash
./scripts/send-mllp.sh 6662 testdata/oru-r01-critical-alarm.hl7
```

Normal vitals sent to this channel are filtered out:
```bash
./scripts/send-mllp.sh 6662 testdata/oru-r01-vitals.hl7
```

## Testing

Run all tests (from project root):

```bash
./scripts/test-all.sh
```

- **Vitals** — Posted to MockServer at `http://localhost:1080/api/vitals`
- **Alarms** — Emails appear in Mailpit at **http://localhost:8025**

## Sample Data

### oru-r01-vitals.hl7 (normal vitals)

- Patient: Lisa Park, Room 312
- Heart Rate: 78 bpm (LOINC 8867-4), flag N
- Systolic BP: 128 mmHg (LOINC 8480-6), flag N
- Diastolic BP: 82 mmHg (LOINC 8462-4), flag N
- SpO2: 97 % (LOINC 2708-6), flag N
- Temperature: 98.6 F (LOINC 8310-5), flag N
- Respiratory Rate: 16 /min (LOINC 9279-1), flag N

### oru-r01-critical-alarm.hl7 (critical alarm)

- Patient: James Wilson, Room 415, ICU
- Heart Rate: 142 bpm (HH)
- SpO2: 85 % (LL)
- Blood Pressure: 85/50 mmHg (L)

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6661, 6662, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage and audit |
| mailpit | 1025, 8025 | SMTP server and web inbox |
| mockserver | 1080 | Mock EHR REST API |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **Mailpit inbox:** http://localhost:8025

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **ehr-api-output** — Set `url` to your EHR vitals ingestion API
- **email-alerts** — Set `host`, `port`, `from`, `to`, and `subject` for your SMTP server

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. Use `localhost` for mockserver and mailpit when running services locally.
