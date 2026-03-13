# Laboratory Integration Examples

Laboratory order and result integration is the #1 use case for healthcare interoperability engines. This intu example demonstrates a complete EHR-to-LIS (Laboratory Information System) integration with four channels covering inbound orders, outbound orders to reference labs, inbound results from SFTP, and result archival.

## Overview

This project showcases common lab integration patterns:

- **Inbound lab orders** — EHR sends ORM^O01 via TCP/MLLP to the integration engine, which routes to the LIS
- **Outbound lab orders** — EHR sends ORM^O01 to the engine, which drops files to a reference lab SFTP
- **Inbound lab results** — Reference lab drops ORU^R01 files on SFTP; engine picks them up and forwards as JSON to the EHR REST API
- **Result archival** — Intra-facility ORU^R01 results received via TCP are archived to the filesystem

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `order-tcp-to-tcp` | TCP :6661 (MLLP) | TCP (LIS) | HL7v2 | Routes ORM^O01 lab orders from EHR to Laboratory Information System |
| `result-sftp-to-http` | SFTP poll | HTTP POST | HL7v2 → JSON | Picks up ORU^R01 from reference lab SFTP, transforms to JSON, posts to EHR API |
| `result-tcp-to-file` | TCP :6663 (MLLP) | File | HL7v2 | Archives intra-facility ORU^R01 lab results to the filesystem |
| `order-reflab-tcp-to-sftp` | TCP :6664 (MLLP) | SFTP | HL7v2 | Routes outbound ORM^O01 lab orders to external reference lab via SFTP file drop |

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
- **SFTP** — mock reference lab file drop (user: `user`, pass: `pass`)
- **MockServer** — mock EHR REST API for lab results
- **intu** — the integration engine with all four channels

## Channels

### 1. order-tcp-to-tcp

Routes ORM^O01 lab orders from EHR to LIS via MLLP. The transformer remaps MSH-3/4 (sending/receiving facility) for the LIS.

**Test:**
```bash
./scripts/send-mllp.sh 6661 testdata/orm-o01-lab-order.hl7
```

### 2. result-sftp-to-http

Polls SFTP for ORU^R01 files, transforms to JSON, and POSTs to the EHR API.

**Test:**
```bash
scp -P 2222 -o StrictHostKeyChecking=no testdata/oru-r01-lab-result.hl7 user@localhost:/upload/results/
```

### 3. result-tcp-to-file

Archives ORU^R01 lab results received via TCP to `./output/`.

**Test:**
```bash
./scripts/send-mllp.sh 6663 testdata/oru-r01-lab-result.hl7
```

### 4. order-reflab-tcp-to-sftp

Routes ORM^O01 lab orders to a reference lab by dropping HL7 files on SFTP.

**Test:**
```bash
./scripts/send-mllp.sh 6664 testdata/orm-o01-lab-order.hl7
```

## Testing

Run all tests (from project root):

```bash
./scripts/test-all.sh
```

This sends sample messages to each channel and verifies output files and SFTP contents.

## Sample Input/Output

### ORM^O01 Lab Order (input)

```
MSH|^~\&|EHR_SYSTEM|HOSPITAL|LIS_SYSTEM|LAB|20240115120000||ORM^O01^ORM_O01|MSG00001|P|2.5.1|||AL|NE
PID|1||PAT001^^^HOSPITAL^MR||Smith^John^A||19900115|M|||123 Main St^^Springfield^IL^62701||2175551234
...
OBR|1|ORD001||80053^Comprehensive Metabolic Panel^CPT|||20240115120000|...
```

### ORU^R01 Lab Result (input)

```
MSH|^~\&|LIS_SYSTEM|LAB|EHR_SYSTEM|HOSPITAL|20240115140000||ORU^R01^ORU_R01|MSG00002|P|2.5.1|||AL|NE
PID|1||PAT001^^^HOSPITAL^MR||Smith^John^A||19900115|M|...
OBX|1|NM|2345-7^Glucose^LN||95|mg/dL|74-106|N|||F|||20240115133000
OBX|2|NM|3094-0^BUN^LN||15|mg/dL|6-20|N|||F|||20240115133000
...
```

### JSON output (result-sftp-to-http)

```json
{
  "patientId": "PAT001",
  "patientName": "Smith^John^A",
  "results": [
    { "code": "2345-7", "name": "Glucose", "value": "95", "units": "mg/dL", "range": "74-106", "flag": "N", "status": "F" },
    { "code": "3094-0", "name": "BUN", "value": "15", "units": "mg/dL", "range": "6-20", "flag": "N", "status": "F" }
  ],
  "receivedAt": "2024-01-15T14:00:00.000Z",
  "channelId": "result-sftp-to-http"
}
```

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6661, 6662, 6663, 6664, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage and audit |
| sftp | 2222 | Mock reference lab SFTP |
| mockserver | 1080 | Mock EHR REST API |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **SFTP:** `sftp -P 2222 user@localhost` (password: `pass`)

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **lis-tcp-output** — Set `host` and `port` to your LIS MLLP endpoint
- **ehr-api-output** — Set `url` to your EHR lab result ingestion API
- **sftp-output** — Set `host`, `port`, `directory`, and `auth` for your reference lab SFTP

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. For SFTP and HTTP destinations, use `localhost` with appropriate ports when running services locally.
