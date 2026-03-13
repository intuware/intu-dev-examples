# FHIR R4 to HL7v2 — Comprehensive Gateway

A single-channel FHIR R4 gateway that accepts **12 resource types** and transforms each into
the appropriate HL7v2 message. This is the reference example for organizations migrating FHIR
workflows to legacy HL7v2 systems, or bridging modern EHRs with traditional interfaces.

## Resource → HL7v2 Mapping

| FHIR Resource | HL7v2 Message | Key Segments | Use Case |
|---------------|--------------|--------------|----------|
| **Patient** | ADT^A08 | PID, PD1, NK1 | Demographics update |
| **Encounter** | ADT^A01 | PID, PV1, PV2 | Admission notification |
| **Observation** | ORU^R01 | PID, OBR, OBX | Lab results, vitals |
| **DiagnosticReport** | ORU^R01 | PID, ORC, OBR, OBX | Lab/radiology reports |
| **MedicationRequest** | RDE^O11 | PID, ORC, RXE, RXR | Pharmacy orders |
| **AllergyIntolerance** | ADT^A08 | PID, AL1 | Allergy updates |
| **ServiceRequest** | ORM^O01 | PID, ORC, OBR | Lab/radiology orders |
| **Condition** | ADT^A08 | PID, DG1 | Diagnosis updates |
| **Immunization** | VXU^V04 | PID, ORC, RXA, RXR | Immunization registry |
| **Appointment** | SIU^S12 | SCH, PID, AIL | Scheduling |
| **Coverage** | ADT^A08 | PID, IN1 | Insurance updates |
| **Procedure** | ORU^R01 | PID, PV1, PR1 | Procedure results |

## Architecture

```
  FHIR Client (EHR, App)
         │
         ▼  POST /fhir/r4/{ResourceType}
  ┌──────────────────────┐
  │   intu FHIR Listener │  port 8090
  │   (single channel)   │
  └──────────┬───────────┘
             │
    ┌────────┴────────┐
    │   Transformer   │  routes by resourceType →
    │   12 handlers   │  builds HL7v2 message
    └────────┬────────┘
             │
             ▼
  ┌──────────────────────┐
  │   hl7-file-output    │  ./output/*.hl7
  └──────────────────────┘
```

## Prerequisites

- **Docker** and **Docker Compose**
- **intu CLI** (or `go run` from source)
- **Node.js** >= 18

## Quick Start

```bash
cd examples/fhir-to-hl7-comprehensive
docker-compose up --build
```

This starts:
- **PostgreSQL** on port 5432 (message storage)
- **intu engine** with FHIR listener on port 8090 and dashboard on port 3000

## Testing

Send any of the 12 resource types:

```bash
# Patient demographics
curl -X POST http://localhost:8090/fhir/r4/Patient \
  -H "Content-Type: application/fhir+json" \
  -d @testdata/patient.json

# Encounter admission
curl -X POST http://localhost:8090/fhir/r4/Encounter \
  -H "Content-Type: application/fhir+json" \
  -d @testdata/encounter.json

# Lab observation
curl -X POST http://localhost:8090/fhir/r4/Observation \
  -H "Content-Type: application/fhir+json" \
  -d @testdata/observation.json

# Immunization record
curl -X POST http://localhost:8090/fhir/r4/Immunization \
  -H "Content-Type: application/fhir+json" \
  -d @testdata/immunization.json
```

Run the full suite:

```bash
./scripts/test-all.sh
```

### Verify Output

Check the `./output/` directory for generated HL7v2 files:

```bash
ls -la output/
cat output/fhir-to-hl7_*.hl7
```

## Test Data

Sample FHIR R4 JSON resources are provided in `testdata/`:

| File | Resource | Description |
|------|----------|-------------|
| `patient.json` | Patient | Male patient with address, phone, next-of-kin |
| `encounter.json` | Encounter | Inpatient admission for myocardial infarction |
| `observation.json` | Observation | Blood pressure panel with reference range |
| `diagnostic-report.json` | DiagnosticReport | CBC with referenced observation results |
| `medication-request.json` | MedicationRequest | Amoxicillin 500mg oral order |
| `allergy-intolerance.json` | AllergyIntolerance | Penicillin allergy with anaphylaxis reaction |
| `service-request.json` | ServiceRequest | Lipid panel lab order |
| `condition.json` | Condition | Type 2 diabetes (ICD-10 E11.9) |
| `immunization.json` | Immunization | COVID-19 mRNA vaccine with lot number |
| `appointment.json` | Appointment | Cardiology follow-up with practitioner and location |
| `coverage.json` | Coverage | Blue Cross health insurance plan |
| `procedure.json` | Procedure | ECG procedure with performing practitioner |

## Docker Services

| Service | Port | Purpose |
|---------|------|---------|
| postgres | 5432 | Message and audit storage |
| intu | 8090 | FHIR R4 listener |
| intu | 3000 | Dashboard (admin/admin) |

## Running Locally (without Docker)

```bash
npm install
export INTU_POSTGRES_DSN="postgres://postgres:postgres@localhost:5432/intu?sslmode=disable"
intu serve --dir .
```

## Configuration

- `intu.yaml` — runtime config, destinations, storage
- `src/channels/fhir-to-hl7/channel.yaml` — channel config with all 12 resources
- `src/channels/fhir-to-hl7/transformer.ts` — comprehensive mapping logic
- `src/channels/fhir-to-hl7/validator.ts` — resource type validation

To add a new resource type:
1. Add it to `resources:` in `channel.yaml`
2. Add a handler function in `transformer.ts`
3. Add the type to `SUPPORTED_RESOURCES` in `validator.ts`
4. Add sample test data in `testdata/`
