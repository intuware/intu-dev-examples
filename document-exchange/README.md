# Document Exchange Integration Examples

Clinical document exchange is essential for care transitions and regulatory compliance (Meaningful Use, 21st Century Cures Act). This example demonstrates two common patterns for organizations participating in document-based health information exchanges: receiving CCDA documents via HTTP and forwarding them to partner SFTP servers, and ingesting documents from an IHE XDS.b repository for local archival.

## Overview

| Channel | Source | Destination | Data Flow |
|---------|--------|-------------|-----------|
| **ccda-http-to-sftp** | HTTP POST :8081/document | SFTP /upload/documents | CCDA documents → partner SFTP |
| **ihe-xds-to-file** | IHE XDS.b :8180 | Local ./output | XDS ProvideAndRegister → extracted documents |

## Prerequisites

- Docker and Docker Compose
- (Optional) Node.js 18+ and intu-dev if running outside Docker

## Quick Start

```bash
cd examples/document-exchange && docker-compose up --build
```

The intu engine starts with PostgreSQL-backed message storage. Access the dashboard at [http://localhost:3000](http://localhost:3000) (admin / admin).

## Channels

### 1. CCDA HTTP to SFTP

Receives CCDA clinical documents via HTTP POST and forwards them to a partner organization's SFTP server. The transformer adds an optional processing timestamp comment to the XML.

- **Endpoint**: `POST http://localhost:8081/document`
- **Content-Type**: `application/xml` or `text/xml`
- **Output**: Files written to SFTP at `/upload/documents/` with pattern `ccda_{{messageId}}_{{timestamp}}.xml`

### 2. IHE XDS to File

Receives IHE XDS.b ProvideAndRegisterDocumentSet requests on the XDS repository endpoint and extracts the embedded document content for local archival.

- **Endpoint**: `POST http://localhost:8180/xds/repository/provide` (or `/`)
- **Content-Type**: `text/xml`
- **Output**: Extracted documents written to `./output/` with pattern `xds_{{messageId}}_{{timestamp}}.xml`

## Testing with curl

### CCDA channel

```bash
curl -X POST http://localhost:8081/document \
  -H "Content-Type: application/xml" \
  -d @testdata/ccda-discharge-summary.xml
```

### IHE XDS channel

```bash
curl -X POST http://localhost:8180/xds/repository/provide \
  -H "Content-Type: text/xml" \
  -d @testdata/ihe-xds-provide-document.xml
```

### Verify outputs

```bash
# Local file output (IHE channel)
ls -la ./output/

# SFTP output (CCDA channel) - from host
sftp -P 2222 -o StrictHostKeyChecking=no user@localhost:/upload/documents/ <<< "ls -la"
```

## Test Data

- **ccda-discharge-summary.xml**: A CCDA discharge summary with patient Jane Doe, discharge diagnoses (Pneumonia J18.9), medications at discharge (Azithromycin), and follow-up instructions.
- **ihe-xds-provide-document.xml**: A simplified IHE XDS.b ProvideAndRegisterDocumentSet request with document metadata and embedded base64 document content.

## Configuration

- **intu.yaml**: Runtime `document-exchange-example`, PostgreSQL storage, destinations `sftp-output` and `file-output`
- **docker-compose.yml**: postgres, sftp (port 2222), intu (ports 8081, 8180, 3000)
