# Pharmacy Integration Examples

Pharmacy order and dispense integration connects the EHR's CPOE (Computerized Physician Order Entry) to pharmacy dispensing systems. This intu example demonstrates a complete EHR-to-Pharmacy integration with three channels covering medication orders via HL7v2, dispense confirmations to the EHR API, and a modern FHIR-to-legacy bridge for EHRs that send FHIR MedicationRequest.

## Overview

This project showcases common pharmacy integration patterns:

- **Inbound medication orders** — EHR sends RDE^O11 via TCP/MLLP to the integration engine, which routes to the pharmacy system
- **Dispense confirmations** — Pharmacy sends RDS^O13 via TCP; engine transforms to JSON and POSTs to the EHR REST API
- **FHIR-to-HL7 bridge** — EHR sends FHIR R4 MedicationRequest to the engine; engine converts to RDE^O11 for pharmacies that only speak HL7v2 (common during EHR modernization)

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `order-tcp-to-tcp` | TCP :6671 (MLLP) | TCP (Pharmacy) | HL7v2 | Routes RDE^O11 medication orders from EHR to Pharmacy System |
| `dispense-tcp-to-http` | TCP :6672 (MLLP) | HTTP POST | HL7v2 → JSON | Receives RDS^O13 dispense messages, transforms to JSON, posts to EHR API |
| `fhir-medrequest-to-tcp` | FHIR :8090 (R4) | TCP (Pharmacy) | FHIR R4 → HL7v2 | Accepts MedicationRequest, converts to RDE^O11 for pharmacy |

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
- **MockServer** — mock EHR REST API for dispense confirmations
- **intu** — the integration engine with all three channels

## Channels

### 1. order-tcp-to-tcp

Routes RDE^O11 medication orders from EHR to Pharmacy System via MLLP. The transformer remaps MSH-3/4 (sending/receiving facility) for the pharmacy.

**Test:**
```bash
./scripts/send-mllp.sh 6671 testdata/rde-o11-med-order.hl7
```

### 2. dispense-tcp-to-http

Receives RDS^O13 dispense messages via TCP, transforms to JSON (patientId, medication, quantity, dispenseDate), and POSTs to the EHR API.

**Test:**
```bash
./scripts/send-mllp.sh 6672 testdata/rds-o13-dispense.hl7
```

### 3. fhir-medrequest-to-tcp

Accepts FHIR R4 MedicationRequest at `POST /fhir/r4/MedicationRequest`, validates the resource type, converts to RDE^O11 (MSH, PID, PV1, ORC, RXE, RXR), and forwards to the pharmacy via MLLP.

**Test:**
```bash
curl -X POST "http://localhost:8090/fhir/r4/MedicationRequest" \
  -H "Content-Type: application/fhir+json" \
  -d @testdata/fhir-medication-request.json
```

## Testing

Run all tests (from project root):

```bash
./scripts/test-all.sh
```

This sends sample messages to each channel and verifies the flow.

## Sample Input/Output

### RDE^O11 Medication Order (input)

```
MSH|^~\&|EHR_SYSTEM|HOSPITAL|PHARMACY_SYS|PHARMACY|20240115120000||RDE^O11^RDE_O11|MSG00001|P|2.5.1|||AL|NE
PID|1||PAT001^^^HOSPITAL^MR||Smith^John^A||19900115|M|||123 Main St^^Springfield^IL^62701||2175551234
PV1|1|O|CLINIC^^^HOSPITAL||||DOC001^Johnson^Robert|||MED||||||||V001|||||||||||||||||||||||||20240115
ORC|NW|ORD001|||||^^^20240115120000^^R||20240115120000|DOC001^Johnson^Robert||||CLINIC
RXE|^^^TID|308182^Amoxicillin 500 MG Oral Capsule^RxNorm|1||CAP||Take 1 cap PO TID|||||||30||2
RXR|26643006^Oral route^SNOMED
```

### RDS^O13 Dispense (input)

```
MSH|^~\&|PHARMACY_SYS|PHARMACY|EHR_SYSTEM|HOSPITAL|20240115160000||RDS^O13^RDS_O13|MSG00002|P|2.5.1|||AL|NE
PID|1||PAT001^^^HOSPITAL^MR||Smith^John^A||19900115|M|||123 Main St^^Springfield^IL^62701||2175551234
ORC|RE|ORD001|DSP001||||^^^20240115120000^^R||20240115160000
RXD|308182^Amoxicillin 500 MG Oral Capsule^RxNorm|30|CAP|||ORD001|||20240115160000
RXR|26643006^Oral route^SNOMED
```

### JSON output (dispense-tcp-to-http)

```json
{
  "patientId": "PAT001",
  "medication": "Amoxicillin 500 MG Oral Capsule",
  "medicationCode": "308182",
  "quantity": "30",
  "dispenseDate": "20240115160000",
  "receivedAt": "2024-01-15T16:00:00.000Z",
  "channelId": "dispense-tcp-to-http"
}
```

### FHIR MedicationRequest (input for fhir-medrequest-to-tcp)

```json
{
  "resourceType": "MedicationRequest",
  "id": "medrx001",
  "status": "active",
  "intent": "order",
  "medicationCodeableConcept": {
    "coding": [{ "system": "http://www.nlm.nih.gov/research/umls/rxnorm", "code": "308182", "display": "Amoxicillin 500 MG Oral Capsule" }]
  },
  "subject": { "reference": "Patient/PAT001", "display": "John Smith" },
  "authoredOn": "2024-01-15",
  "requester": { "reference": "Practitioner/DOC001", "display": "Dr. Robert Johnson" },
  "dosageInstruction": [{
    "text": "Take 1 capsule by mouth three times daily",
    "timing": { "repeat": { "frequency": 3, "period": 1, "periodUnit": "d" } },
    "route": { "coding": [{ "system": "http://snomed.info/sct", "code": "26643006", "display": "Oral route" }] },
    "doseAndRate": [{ "doseQuantity": { "value": 500, "unit": "mg", "system": "http://unitsofmeasure.org", "code": "mg" } }]
  }],
  "dispenseRequest": { "numberOfRepeatsAllowed": 2, "quantity": { "value": 30, "unit": "capsules" }, "expectedSupplyDuration": { "value": 10, "unit": "days" } }
}
```

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6671, 6672, 8090, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage and audit |
| mockserver | 1080 | Mock EHR REST API for dispense |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **FHIR endpoint:** http://localhost:8090/fhir/r4/MedicationRequest

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **pharmacy-tcp-output** — Set `host` and `port` to your pharmacy MLLP endpoint
- **ehr-api-output** — Set `url` to your EHR dispense ingestion API

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. For HTTP destinations, use `localhost` with appropriate ports when running services locally.
