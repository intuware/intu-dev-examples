# Radiology Integration Examples

Radiology integration spans two interoperability worlds: **HL7v2** for orders and reports (EHR ↔ RIS), and **DICOM** for images (modalities ↔ PACS). This intu example demonstrates a complete EHR-to-RIS/PACS integration with four channels covering HL7v2 order routing, radiology report delivery to the EHR, DICOM image routing between PACS, and DICOM-to-FHIR ImagingStudy creation.

## Overview

This project showcases common radiology integration patterns:

- **HL7v2 orders** — EHR sends ORM^O01 imaging orders via TCP/MLLP to the integration engine, which routes to the RIS
- **HL7v2 reports** — RIS sends ORU^R01 radiology reports via TCP; engine transforms to JSON and POSTs to the EHR REST API
- **DICOM routing** — Modalities or PACS send DICOM images to the engine; engine forwards to Orthanc (PACS) as pass-through
- **DICOM-to-FHIR** — DICOM images received on a separate AE title are transformed into FHIR R4 ImagingStudy resources and sent to HAPI FHIR

## Architecture

| Channel | Source | Destination | Standard | Description |
|---------|--------|-------------|----------|-------------|
| `order-tcp-to-tcp` | TCP :6681 (MLLP) | TCP (RIS) | HL7v2 | Routes ORM^O01 radiology orders from EHR to RIS |
| `result-tcp-to-http` | TCP :6682 (MLLP) | HTTP POST | HL7v2 → JSON | Receives ORU^R01 reports, extracts PID/OBR/OBX, posts to EHR API |
| `dicom-to-dicom` | DICOM :11112 (AE: INTU_ROUTER) | DICOM (Orthanc) | Binary | Pass-through routes DICOM images between PACS |
| `dicom-to-fhir` | DICOM :11113 (AE: INTU_FHIR) | FHIR (HAPI) | Binary → JSON | Extracts DICOM metadata, creates FHIR ImagingStudy resources |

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
- **Orthanc** — DICOM PACS (ports 4242 DICOM, 8042 REST/UI)
- **HAPI FHIR** — FHIR R4 server for ImagingStudy resources
- **MockServer** — mock EHR REST API for radiology results
- **intu** — the integration engine with all four channels

## Channels

### 1. order-tcp-to-tcp

Routes ORM^O01 radiology orders from EHR to RIS via MLLP. The transformer remaps MSH-3/4 (sending/receiving facility) for the RIS.

**Test:**
```bash
./scripts/send-mllp.sh 6681 testdata/orm-o01-rad-order.hl7
```

### 2. result-tcp-to-http

Receives ORU^R01 radiology reports via TCP, extracts patient ID, procedure, and report text from PID/OBR/OBX segments, and POSTs JSON to the EHR API.

**Test:**
```bash
./scripts/send-mllp.sh 6682 testdata/oru-r01-rad-report.hl7
```

### 3. dicom-to-dicom

Receives DICOM images on AE title `INTU_ROUTER`, pass-through forwards to Orthanc PACS.

**Test (requires DICOM file and storescu from DCMTK):**
```bash
storescu -c INTU_ROUTER@localhost:11112 path/to/image.dcm
```

### 4. dicom-to-fhir

Receives DICOM images on AE title `INTU_FHIR`, extracts metadata (callingAE, sopClassUID, sopInstanceUID), and constructs FHIR ImagingStudy resources for HAPI FHIR.

**Test:**
```bash
storescu -c INTU_FHIR@localhost:11113 path/to/image.dcm
```

## Testing

Run all HL7 tests (from project root):

```bash
./scripts/test-all.sh
```

This sends sample ORM^O01 and ORU^R01 messages to the HL7 channels. DICOM channels require `storescu` (from [DCMTK](https://dcmtk.org/)) or the Orthanc REST API to push images.

## Sample Input/Output

### ORM^O01 Radiology Order (input)

```
MSH|^~\&|EHR_SYSTEM|HOSPITAL|RIS_SYSTEM|RADIOLOGY|20240115120000||ORM^O01^ORM_O01|MSG00001|P|2.5.1|||AL|NE
PID|1||PAT002^^^HOSPITAL^MR||Doe^Jane^A||19850320|F|||456 Oak Ave^^Springfield^IL^62702||2175555678
...
OBR|1|ORD002||71260^CT Abdomen^CPT|||20240115120000|...
```

### ORU^R01 Radiology Report (input)

```
MSH|^~\&|RIS_SYSTEM|RADIOLOGY|EHR_SYSTEM|HOSPITAL|20240115160000||ORU^R01^ORU_R01|MSG00003|P|2.5.1|||AL|NE
PID|1||PAT002^^^HOSPITAL^MR||Doe^Jane^A||19850320|F|...
OBX|1|TX|RADREPORT^Radiology Report^LN||IMPRESSION: No acute abnormality...
```

### JSON output (result-tcp-to-http)

```json
{
  "patientId": "PAT002",
  "patientName": "Doe^Jane^A",
  "procedure": "71260 CT Abdomen CPT",
  "reportText": "IMPRESSION: No acute abnormality. The liver, spleen, kidneys, and bowel appear unremarkable.",
  "receivedAt": "2024-01-15T16:00:00.000Z",
  "channelId": "result-tcp-to-http"
}
```

## Docker Services

| Service | Ports | Purpose |
|---------|-------|---------|
| intu | 6681, 6682, 11112, 11113, 3000 | Integration engine and dashboard |
| postgres | 5432 | Message storage and audit |
| orthanc | 4242 (DICOM), 8042 (REST/UI) | DICOM PACS for image storage |
| hapi-fhir | 8080 | FHIR R4 server for ImagingStudy |
| mockserver | 1080 | Mock EHR REST API for radiology results |
| ris-mock | 7681 | TCP/MLLP mock for RIS order reception |

- **Dashboard:** http://localhost:3000 (admin/admin)
- **Orthanc UI:** http://localhost:8042
- **HAPI FHIR:** http://localhost:8080/fhir

## Configuration

To point destinations at real systems, edit `intu.yaml`:

- **ris-tcp-output** — Set `host` and `port` to your RIS MLLP endpoint
- **ehr-api-output** — Set `url` to your EHR radiology result ingestion API
- **pacs-dicom-output** — Set `host`, `port`, `ae_title`, and `called_ae_title` for your PACS
- **fhir-server-output** — Set `base_url` and `version` for your FHIR server

For local development without Docker:

```bash
npm install
npm run dev
```

Ensure PostgreSQL is running and `INTU_POSTGRES_DSN` in `.env` is correct. For DICOM and HTTP destinations, use `localhost` with appropriate ports when running services locally.
