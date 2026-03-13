# Patient Administration (ADT) Integration Examples

This example demonstrates healthcare interoperability for **ADT (Admission, Discharge, Transfer)** messages. ADT is the backbone of patient administration in healthcare—it drives patient registration, admissions, updates, discharges, and identity merges across EHR, FHIR, Kafka, SFTP, and MPI systems.

## Overview

The project includes five channels that receive HL7v2 ADT messages over MLLP/TCP and route them to different destinations:

| Channel | Port | Message Type | Destination |
|---------|------|---------------|-------------|
| registration-tcp-to-http | 6691 | ADT^A04 | EHR patient registration API |
| admit-tcp-to-fhir | 6692 | ADT^A01 | FHIR server (Encounter) |
| update-tcp-to-kafka | 6693 | ADT^A08 | Kafka topic `adt-events` |
| discharge-tcp-to-sftp | 6694 | ADT^A03 | SFTP `/upload/discharge` |
| merge-tcp-to-http | 6695 | ADT^A40 | MPI patient merge API |

## Docker Services

| Service | Container | Port(s) | Purpose |
|---------|-----------|---------|---------|
| postgres | patient-admin-postgres | 5432 | Message/audit storage |
| kafka | patient-admin-kafka | 9092 | Event streaming (KRaft mode, no Zookeeper) |
| sftp | patient-admin-sftp | 2222 | Discharge file archival |
| hapi-fhir | patient-admin-hapi-fhir | 8080 | FHIR R4 server |
| mockserver | patient-admin-mockserver | 1080 | HTTP API mocks |
| intu | patient-admin-intu | 6691–6695, 3000 | Integration engine + dashboard |

## Prerequisites

- Docker and Docker Compose
- `intu` CLI (or `go run .` from intu repo)
- `nc` (netcat) for sending MLLP messages

## Quick Start

```bash
# Start all services
docker compose up -d

# Wait for services to be healthy, then validate
intu validate --dir .

# Run all tests
./scripts/test-all.sh
```

## Testing

### Send ADT messages to each channel

```bash
# 1. Registration (ADT^A04) → EHR API
./scripts/send-mllp.sh 6691 testdata/adt-a04-register.hl7

# 2. Admit (ADT^A01) → FHIR Encounter
./scripts/send-mllp.sh 6692 testdata/adt-a01-admit.hl7

# 3. Update (ADT^A08) → Kafka
./scripts/send-mllp.sh 6693 testdata/adt-a08-update.hl7

# 4. Discharge (ADT^A03) → SFTP
./scripts/send-mllp.sh 6694 testdata/adt-a03-discharge.hl7

# 5. Merge (ADT^A40) → MPI API
./scripts/send-mllp.sh 6695 testdata/adt-a40-merge.hl7
```

### Kafka consumer

To verify ADT^A08 events on Kafka:

```bash
docker exec -it patient-admin-kafka kafka-console-consumer.sh \
  --bootstrap-server localhost:9092 \
  --topic adt-events \
  --from-beginning
```

### SFTP verification

To list discharge files on SFTP:

```bash
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/discharge/ <<< "ls -la"
```

### FHIR verification

To verify Encounter resources on HAPI FHIR:

```bash
curl -s "http://localhost:8080/fhir/Encounter" | jq .
```

## Test Data

| File | Message Type | Description |
|------|--------------|-------------|
| adt-a01-admit.hl7 | ADT^A01 | Robert Brown, inpatient admit, room 301-A |
| adt-a03-discharge.hl7 | ADT^A03 | Discharge with disposition: home |
| adt-a04-register.hl7 | ADT^A04 | Maria Garcia, new outpatient registration |
| adt-a08-update.hl7 | ADT^A08 | Updated address/phone for existing patient |
| adt-a40-merge.hl7 | ADT^A40 | Merge PAT999 into PAT001 (surviving) |

## Dashboard

The intu dashboard runs on port 3000. Default credentials: `admin` / `admin`.
