# Insurance / Payer Integration Examples

Healthcare interoperability example for Insurance and Payer integration using X12 EDI. This project demonstrates real-time eligibility inquiry (270/271), batch claims submission (837P), Electronic Remittance Advice processing (835), and prior authorization requests (278).

## Overview

Insurance integrations handle the financial side of healthcare: verifying patient eligibility, submitting claims, processing remittance payments, and requesting prior authorizations. These flows use the X12 EDI standard (HIPAA 5010). The example uses HTTP for real-time endpoints and SFTP for batch file drops, simulating how payers and clearinghouses operate in production.

## Channels

| Channel                  | Source                  | Destination       | Transaction | Description                                             |
| ------------------------ | ----------------------- | ----------------- | ----------- | ------------------------------------------------------- |
| eligibility-http-to-http | HTTP :8081/eligibility  | Payer API         | X12 270     | Receives eligibility inquiry, forwards to payer         |
| claims-sftp-to-http      | SFTP /upload/claims     | Clearinghouse API | X12 837P    | Picks up professional claims, forwards to clearinghouse |
| remittance-sftp-to-db    | SFTP /upload/remittance | PostgreSQL        | X12 835     | Processes ERA, persists payments to billing DB          |
| prior-auth-http-to-http  | HTTP :8082/prior-auth   | Payer API         | X12 278     | Receives prior auth request, forwards to payer          |

## Prerequisites

- [intu](https://github.com/intuware/intu) CLI
- Docker and Docker Compose
- Node.js 18+ (for transformer compilation)

This example uses PostgreSQL. Intu also supports MySQL, SQL Server, and SQLite -- see the [database destination docs](https://intu.dev/destinations/database/) for other configurations.

## Quick Start

```bash
# Copy environment
cp .env.example .env

# Start services (PostgreSQL, SFTP, MockServer, intu)
docker compose up -d

# Wait for intu to be ready, then run tests
./scripts/test-all.sh
```

## Testing

### 1. Eligibility (270) via HTTP

```bash
curl -X POST http://localhost:8081/eligibility \
  -H "Content-Type: application/x12" \
  -d @testdata/270-eligibility-inquiry.x12
```

### 2. Claims (837P) via SFTP

```bash
# Create claims directory if needed
docker exec insurance-sftp mkdir -p /home/user/upload/claims

# Upload claim file
scp -P 2222 -o StrictHostKeyChecking=no \
  testdata/837-professional-claim.x12 \
  user@localhost:/upload/claims/
```

### 3. Remittance (835) via SFTP

```bash
# Create remittance directory if needed
docker exec insurance-sftp mkdir -p /home/user/upload/remittance

# Upload ERA file
scp -P 2222 -o StrictHostKeyChecking=no \
  testdata/835-remittance-advice.x12 \
  user@localhost:/upload/remittance/
```

### 4. Prior Auth (278) via HTTP

```bash
curl -X POST http://localhost:8082/prior-auth \
  -H "Content-Type: application/x12" \
  -d @testdata/278-prior-auth.x12
```

## Verification

### MockServer Dashboard

MockServer logs all HTTP requests. View at:

- http://localhost:1080/mockserver/dashboard (if available)
- Or inspect MockServer logs: `docker logs insurance-mockserver`

### Database (remittance_payments)

```bash
# Connect to PostgreSQL
docker exec -it insurance-postgres psql -U postgres -d intu -c \
  "SELECT * FROM remittance_payments ORDER BY created_at DESC LIMIT 5;"
```

### intu Dashboard

- URL: http://localhost:3000
- Credentials: admin / admin
- View channel status, message counts, and reprocess messages

## Run All Tests

```bash
./scripts/test-all.sh
```

## Project Structure

```
insurance/
├── intu.yaml              # Runtime config, destinations
├── intu.dev.yaml          # Dev overrides
├── docker-compose.yml     # Postgres, SFTP, MockServer, intu
├── scripts/
│   ├── init-billing-db.sql  # Billing table schema
│   └── test-all.sh         # End-to-end test script
├── mockserver/
│   └── expectations.json   # Mock API responses
├── testdata/
│   ├── 270-eligibility-inquiry.x12
│   ├── 837-professional-claim.x12
│   ├── 835-remittance-advice.x12
│   └── 278-prior-auth.x12
└── src/channels/
    ├── eligibility-http-to-http/
    ├── claims-sftp-to-http/
    ├── remittance-sftp-to-db/
    └── prior-auth-http-to-http/
```

## Local Development (without Docker)

```bash
# Start Postgres and MockServer only (or use existing)
# Set INTU_POSTGRES_DSN in .env

npm install
intu validate --dir .
intu serve --dir .
```

Note: SFTP channels require the SFTP container. Use Docker Compose for full testing.
