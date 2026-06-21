# Health Information Exchange (HIE) Examples

Health Information Exchanges enable clinical data sharing across organizations, allowing providers to access patient information from different care settings. This example demonstrates three key HIE patterns: converting CCD/CCDA clinical documents into FHIR Bundles for modern FHIR-based HIEs, broadcasting ADT admission notifications to HIE participants, and sending patient referrals via Direct secure messaging.

## Channels

| Channel | Source | Destination | Purpose |
|---------|--------|-------------|---------|
| `ccda-to-fhir-bundle-http-to-fhir` | HTTP POST :8081/ccda | HAPI FHIR Server | Ingest CCDA documents, extract patient demographics, medications, problems, and lab results; convert to FHIR R4 Bundle (transaction) |
| `adt-notification-tcp-to-http` | TCP/MLLP :6661 | Mock API | Receive ADT^A01 admission events, build JSON notifications for HIE participants |
| `direct-referral-http-to-direct` | HTTP POST :8082/referral | Direct Messaging | Accept referral JSON, format as clinical document, send via Direct to provider |

## Prerequisites

- Go 1.25+ and Node.js >= 18
- Docker and Docker Compose (for full stack)
- `intu` CLI and `intu-dev` npm package (`npm install -g intu-dev`)

## Quick Start

### Using Docker Compose

```bash
# Create .env from example
cp .env.example .env

# Start the stack (PostgreSQL, HAPI FHIR, MockServer, Mailpit, intu)
docker compose up -d

# Wait for services to be ready (~30 seconds), then run tests
./scripts/test-all.sh
```

### Local Development

```bash
# Install dependencies
npm install

# Start PostgreSQL and supporting services only (optional)
docker compose up -d postgres hapi-fhir mockserver

# Set INTU_POSTGRES_DSN in .env
# Run intu locally
intu serve --dir . --profile dev
```

## Testing

### CCDA to FHIR (Channel 1)

```bash
curl -X POST -H "Content-Type: application/xml" \
  --data-binary @testdata/ccda-continuity-of-care.xml \
  http://localhost:8081/ccda
```

### ADT Notification (Channel 2)

```bash
./scripts/send-mllp.sh 6661 testdata/adt-a01-admit.hl7
```

### Direct Referral (Channel 3)

```bash
curl -X POST -H "Content-Type: application/json" \
  -d @testdata/referral-request.json \
  http://localhost:8082/referral
```

The referral is sent via the Direct (SMTP) connector to Mailpit. View the captured message in the Mailpit web UI at http://localhost:8025.

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| postgres | 5432 | Message storage and audit |
| hapi-fhir | 8080 | FHIR R4 server (CCDA channel destination) |
| mockserver | 1080 | Mock HIE API (ADT notifications) |
| mailpit | 1025 (SMTP), 8025 (Web UI) | SMTP capture for Direct referral messages |
| intu | 6661, 8081, 8082, 3000 | Integration engine and dashboard |

## HAPI FHIR Verification

After sending the CCDA document, verify resources in HAPI FHIR:

```bash
# List Patient resources
curl -s "http://localhost:8080/fhir/Patient?name=Smith" | jq .

# List recent Bundles
curl -s "http://localhost:8080/fhir/Bundle" | jq '.entry[0:5]'

# Search Observations (lab results)
curl -s "http://localhost:8080/fhir/Observation?code=2345-7" | jq .
```

## Architecture

```
┌─────────────────┐     HTTP /ccda      ┌──────────────┐     FHIR      ┌─────────────┐
│  CCDA Ingest    │ ─────────────────► │    intu      │ ─────────────► │ HAPI FHIR   │
│  (EHR, Portal)  │                     │              │                │   Server    │
└─────────────────┘                     │              │     HTTP       └─────────────┘
                                        │              │ ─────────────► ┌─────────────┐
┌─────────────────┐     MLLP :6661     │              │                │ MockServer  │
│  ADT Gateway    │ ─────────────────► │   HIE        │   Direct       │ (ADT API)   │
│  (EHR, HIS)     │                     │   Engine     │ ─────────────► ┌─────────────┐
└─────────────────┘                     │              │                │ SMTP/Direct │
                                        │              │                │ (HISP)      │
┌─────────────────┐     HTTP /referral │              │                └─────────────┘
│  Referral App   │ ─────────────────► └──────────────┘
└─────────────────┘
```

## Test Data

| File | Description |
|------|-------------|
| `testdata/ccda-continuity-of-care.xml` | CCDA CCD with patient demographics, medications, problems, lab results |
| `testdata/adt-a01-admit.hl7` | ADT^A01 admit event (Sarah Johnson, inpatient, room 415-B, chest pain) |
| `testdata/referral-request.json` | Structured referral (patient, referring provider, referred-to specialist, clinical notes) |
