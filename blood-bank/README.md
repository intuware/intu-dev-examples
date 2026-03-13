# Blood Bank Integration Examples

Blood bank and transfusion medicine integration is critical for patient safety. This intu example demonstrates EHR-to-Blood Bank integration for blood product orders and crossmatch result reporting.

## Overview

This project showcases transfusion medicine integration patterns:

- **Blood product orders** — EHR sends ORM^O01 via TCP/MLLP to the integration engine, which remaps MSH and routes to the blood bank system
- **Crossmatch results** — External blood bank drops ORU^R01 files on SFTP; engine parses blood type, antibody screen, and crossmatch compatibility, then POSTs JSON to the EHR REST API

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `order-tcp-to-tcp` | TCP :6661 (MLLP) | TCP (Blood Bank) | HL7v2 | Routes ORM^O01 blood product orders from EHR to Blood Bank system |
| `result-sftp-to-http` | SFTP poll | HTTP POST | HL7v2 → JSON | Picks up ORU^R01 crossmatch results from SFTP, extracts blood type/antibody/crossmatch, posts to EHR API |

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
- **SFTP** — mock external blood bank file drop (user: `user`, pass: `pass`)
- **MockServer** — mock EHR REST API for blood bank results
- **intu** — the integration engine with both channels

## Channels

### 1. order-tcp-to-tcp

Routes ORM^O01 blood product orders from EHR to the Blood Bank system via MLLP. The transformer remaps MSH-3/4 (sending/receiving facility). The validator ensures ORM^O01 format and at least one blood-bank OBR.

**Test:**
```bash
./scripts/send-mllp.sh 6661 testdata/orm-o01-blood-order.hl7
```

### 2. result-sftp-to-http

Polls SFTP for ORU^R01 crossmatch result files, extracts blood type, antibody screen, and crossmatch compatibility, builds JSON, and POSTs to the EHR API.

**Test:**
```bash
scp -P 2222 -o StrictHostKeyChecking=no testdata/oru-r01-crossmatch.hl7 user@localhost:/upload/results/
```

## Testing

Run all tests (from project root):

```bash
./scripts/test-all.sh
```

This sends sample blood orders and crossmatch results to each channel and verifies MockServer receives the HTTP POST.

## Sample Input/Output

### ORM^O01 Blood Order (input)

```
MSH|^~\&|EHR_SYSTEM|HOSPITAL|BLOOD_BANK|BB|20240314120000||ORM^O01^ORM_O01|MSG00001|P|2.5.1|||AL|NE
PID|1||NEO001^^^HOSPITAL^MR||Anderson^Thomas^J||19700315|M|||101 Cypher St^^ZION^IL^62701||2175550101
PV1|1|I|OR^OR1^^^HOSPITAL||||SURG001^Smith^Robert|||SURG
ORC|NW|ORD001|||||^^^20240314120000^^R||20240314120000|NURSE001^Williams^Sarah||||SURG
OBR|1|ORD001||BTYPE^Type and Screen^LOINC|||20240314120000|...
OBR|2|ORD001||XM^Blood Group and Crossmatch^LOINC|||20240314120000|...|2|UNITS|PRBC^Packed Red Blood Cells^BB^2^units^units
```

### ORU^R01 Crossmatch Result (input)

```
MSH|^~\&|EXTERNAL_BB|EXTERNAL_BLOOD_BANK|EHR_SYSTEM|HOSPITAL|20240314160000||ORU^R01^ORU_R01|MSG00002|P|2.5.1|||AL|NE
PID|1||NEO001^^^HOSPITAL^MR||Anderson^Thomas^J||19700315|M|...
OBX|1|CE|ABORH^ABO-Rh Type^LOINC||A+^A Positive^SNOMED|||N|||F|||20240314155000
OBX|2|CE|ABSCREEN^Antibody Screen^LOINC||NEG^Negative^SNOMED|||N|||F|||20240314155000
OBX|3|CE|XM^Crossmatch^LOINC||COMP^Compatible^SNOMED|||N|||F|||20240314155500
```

### JSON output (result-sftp-to-http)

```json
{
  "patientId": "NEO001",
  "patientName": "Anderson^Thomas^J",
  "bloodType": "A+",
  "antibodyScreen": "NEG",
  "crossmatch": "COMP",
  "compatibility": "compatible",
  "receivedAt": "2024-03-14T16:00:00.000Z",
  "channelId": "result-sftp-to-http"
}
```

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6661, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage and audit |
| sftp | 2222 | Mock external blood bank SFTP |
| mockserver | 1080 | Mock EHR REST API |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **SFTP:** `sftp -P 2222 user@localhost` (password: `pass`)

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **blood-bank-tcp-output** — Set `host` and `port` to your Blood Bank MLLP endpoint
- **ehr-api-output** — Set `url` to your EHR blood bank result ingestion API

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. For SFTP and HTTP destinations, use `localhost` with appropriate ports when running services locally.
