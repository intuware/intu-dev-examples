# Public Health Reporting Examples

This intu example demonstrates healthcare interoperability for **mandatory public health reporting**: Electronic Lab Reporting (ELR), Immunization Information Systems (IIS), syndromic surveillance, and cancer registry. Facilities must report these data to state and federal health departments.

## Overview

Public health reporting is required by law in most jurisdictions. This project showcases four common integration patterns:

- **ELR (Electronic Lab Reporting)** — Reportable lab results (e.g., communicable diseases) are sent to state health departments
- **IIS (Immunization Information Systems)** — Vaccination records (VXU^V04) are submitted to state immunization registries
- **Syndromic Surveillance** — ED visit data (ADT^A04) is sent for real-time outbreak detection
- **Cancer Registry** — Tumor abstracts and staging data are reported to state cancer registries

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `elr-tcp-to-sftp` | TCP :6661 (MLLP) | SFTP | HL7v2 | Routes reportable lab results (ORU^R01) to state health department ELR SFTP |
| `immunization-sftp-to-sftp` | SFTP poll | SFTP | HL7v2 | Picks up VXU^V04 immunization records, validates and forwards to state IIS outbox |
| `syndromic-tcp-to-http` | TCP :6663 (MLLP) | HTTP POST | HL7v2 → JSON | Captures ADT^A04 ED visits, extracts demographics and chief complaint, posts to syndromic surveillance API |
| `cancer-registry-file-to-sftp` | File watcher (./input) | SFTP | HL7v2 | Picks up cancer registry abstracts from local directory, forwards to state registry SFTP |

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
- **SFTP** — mock state health department file drop (user: `user`, pass: `pass`)
- **MockServer** — mock syndromic surveillance API
- **intu** — the integration engine with all four channels

## Channels

### 1. elr-tcp-to-sftp

Routes reportable lab results (ORU^R01) received via TCP/MLLP to the state health department SFTP. The transformer adds a ZLR custom segment with routing info for state lab reporting.

**Test:**
```bash
./scripts/send-mllp.sh 6661 testdata/oru-r01-elr-reportable.hl7
```

### 2. immunization-sftp-to-sftp

Polls SFTP for VXU^V04 immunization records, validates the message type, adds facility identifier, and forwards to the state IIS outbox.

**Test:**
```bash
# Create SFTP inbox directory (first run)
docker exec public-health-sftp mkdir -p /home/user/upload/immunization-inbox 2>/dev/null || true
scp -P 2222 -o StrictHostKeyChecking=no testdata/vxu-v04-immunization.hl7 user@localhost:/upload/immunization-inbox/
```

### 3. syndromic-tcp-to-http

Captures ADT^A04 ED visits via TCP, parses PID demographics, PV1 visit info, and DG1 chief complaint, then builds a JSON syndromic surveillance payload and POSTs to the public health API.

**Test:**
```bash
./scripts/send-mllp.sh 6663 testdata/adt-a04-ed-visit.hl7
```

### 4. cancer-registry-file-to-sftp

Watches `./input` for HL7 files (poll every 15s), adds facility annotation, and forwards to the state cancer registry SFTP. Processed files are moved to `./input/processed`.

**Test:**
```bash
mkdir -p input
cp testdata/cancer-registry-abstract.hl7 input/
```

## Testing

Run all tests (from project root):

```bash
./scripts/test-all.sh
```

This sends sample messages to each channel and verifies output files and SFTP contents.

## Sample Input/Output

### ORU^R01 ELR Reportable (input)

```
MSH|^~\&|LIS_SYSTEM|LAB|EHR_SYSTEM|HOSPITAL|20240315140000||ORU^R01^ORU_R01|MSG00001|P|2.5.1|||AL|NE
PID|1||PAT002^^^HOSPITAL^MR||Davis^Emily^Marie||19920515|F|...
OBX|1|CE|6349-5^Chlamydia trachomatis^LN||260373001^Positive^SCT|||A|||F|||20240315133000
```

### VXU^V04 Immunization (input)

```
MSH|^~\&|EHR_SYSTEM|HOSPITAL|IIS_SYSTEM|STATE_IIS|20240315100000||VXU^V04^VXU_V04|MSG00002|P|2.5.1|||AL|NE
PID|1||PAT003^^^HOSPITAL^MR||Smith^Emma^Rose||20220315|F|...
RXA|0|1|20240315100000|20240315100000|141^Influenza seasonal^CVX|999|||01^Historical^NIP001|...
```

### Syndromic surveillance JSON (output)

```json
{
  "type": "syndromic-surveillance",
  "patientId": "PAT004",
  "patientName": "Brown Michael James",
  "chiefComplaint": "Fever and cough",
  "visitLocation": "ER^101^A^HOSPITAL",
  "receivedAt": "2024-03-15T12:00:00.000Z"
}
```

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6661, 6663, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage and audit |
| sftp | 2222 | Mock state health department SFTP |
| mockserver | 1080 | Mock syndromic surveillance API |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **SFTP:** `sftp -P 2222 user@localhost` (password: `pass`)

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **state-sftp-output** — Set `host`, `port`, `directory`, and `auth` for your state ELR/cancer registry SFTP
- **immunization-sftp-output** — Set SFTP details for your state IIS
- **public-health-api-output** — Set `url` to your syndromic surveillance API endpoint

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. Copy `.env.example` to `.env` and adjust as needed.
