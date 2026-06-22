# Billing / Revenue Cycle Integration Examples

This example project demonstrates the **clinical-to-billing bridge** using intu: ingesting charges from EHR systems (HL7v2 DFT) and converting superbill JSON into X12 837P claims for submission.

## Overview


| Channel                  | Source                        | Destination     | Purpose                                                                                   |
| ------------------------ | ----------------------------- | --------------- | ----------------------------------------------------------------------------------------- |
| `charge-tcp-to-db`       | TCP 6661 (MLLP)               | PostgreSQL      | Receives DFT^P03 charge messages, extracts FT1/PID/PV1 data, inserts into `charges` table |
| `superbill-http-to-file` | HTTP 8081 `/superbill` (POST) | File `./output` | Receives superbill JSON, converts to X12 837P, writes claim file                          |


## Prerequisites

- Go 1.25+ and Node.js >= 18
- `intu-dev` installed globally: `npm install -g intu-dev`
- PostgreSQL (or use Docker Compose). Intu also supports MySQL, SQL Server, and SQLite -- see the [database destination docs](https://intu.dev/destinations/database/) for other configurations.

## Quick Start

```bash
# Install dependencies
npm install

# Start with Docker (PostgreSQL + intu)
docker compose up -d

# Or run locally (requires PostgreSQL on port 5433)
cp .env.example .env
# Edit .env with your INTU_POSTGRES_DSN
intu serve --dir .
```

## Testing

### 1. DFT^P03 charge (TCP → database)

```bash
./scripts/send-mllp.sh 6661 testdata/dft-p03-charge.hl7
```

Verify in PostgreSQL:

```bash
psql $INTU_POSTGRES_DSN -c "SELECT charge_id, patient_id, procedure_code, amount, service_date FROM charges ORDER BY created_at DESC LIMIT 5;"
```

### 2. Superbill JSON (HTTP → X12 file)

```bash
curl -X POST http://localhost:8081/superbill \
  -H "Content-Type: application/json" \
  -d @testdata/superbill.json
```

Verify output files:

```bash
ls -la ./output/
cat ./output/claim_*.x12
```

### Run all tests

```bash
./scripts/test-all.sh
```

## Configuration

- **intu.yaml**: Runtime `billing-example`, PostgreSQL storage, destinations `billing-db-output` and `x12-file-output`
- **docker-compose.yml**: Postgres (init script for `charges` table), intu (ports 6661, 8081, 3000)
- Dashboard: [http://localhost:3000](http://localhost:3000) (admin/admin)

## Project Structure

```
examples/billing/
├── intu.yaml              # Runtime and destination config
├── docker-compose.yml     # Postgres + intu
├── scripts/
│   ├── init-billing-db.sql
│   ├── send-mllp.sh
│   └── test-all.sh
├── testdata/
│   ├── dft-p03-charge.hl7
│   └── superbill.json
└── src/channels/
    ├── charge-tcp-to-db/      # DFT^P03 → charges table
    └── superbill-http-to-file/ # Superbill JSON → 837P file 
```

