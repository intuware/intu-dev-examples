# Intu.dev Healthcare Integration Examples

Real-world integration examples organized by healthcare industry vertical. Each folder is a **self-contained intu project** with its own configuration, Docker Compose stack, sample test data, and step-by-step instructions. Pick the vertical that matches your use case, `cd` in, and run `docker-compose up --build`.

Every example includes SQL-backed message storage (PostgreSQL in these examples; MySQL, SQL Server, and SQLite are also supported) so you can explore processed messages in the intu dashboard at [http://localhost:3000](http://localhost:3000) (admin / admin).

## Prerequisites

- Docker and Docker Compose
- (Optional) Node.js 18+ and intu-dev if running outside Docker

---

## Laboratory (`laboratory/`)

**4 channels** | TCP/MLLP, SFTP | ORM, ORU

Lab integrations are the most common interface in healthcare IT. Hospitals send ORM^O01 lab orders from the EHR to the Laboratory Information System (LIS) and receive ORU^R01 results back. Intra-facility flows use real-time TCP/MLLP, while reference labs exchange HL7 files via SFTP -- the dominant transport for inter-organization lab data. This example covers both patterns: real-time order entry, SFTP result pickup from reference labs, result archival, and outbound SFTP order routing.

```bash
cd examples/laboratory && docker-compose up --build
```

---

## Pharmacy (`pharmacy/`)

**3 channels** | TCP/MLLP, FHIR | RDE, RDS, MedicationRequest

Pharmacy integrations connect the EHR's CPOE (Computerized Physician Order Entry) to pharmacy dispensing systems. Medication orders flow as RDE^O11 messages, and dispense confirmations return as RDS^O13. This example also demonstrates the modern FHIR-to-legacy bridge pattern: accepting a FHIR R4 MedicationRequest and converting it to an HL7v2 RDE message for pharmacies that only speak HL7v2. A common scenario during EHR modernization projects.

```bash
cd examples/pharmacy && docker-compose up --build
```

---

## Radiology (`radiology/`)

**4 channels** | TCP/MLLP, DICOM, FHIR | ORM, ORU, DICOM C-STORE, ImagingStudy

Radiology integrations span two worlds: HL7v2 for orders and reports, and DICOM for imaging. This example shows EHR imaging orders routed to the Radiology Information System (RIS), radiology report results returned to the EHR, DICOM image routing between PACS systems, and a DICOM-to-FHIR bridge that converts DICOM metadata into FHIR ImagingStudy resources. The Docker stack includes Orthanc (open-source PACS) and HAPI FHIR Server for realistic end-to-end testing.

```bash
cd examples/radiology && docker-compose up --build
```

---

## Patient Administration / ADT (`patient-admin/`)

**5 channels** | TCP/MLLP, FHIR, Kafka, SFTP | ADT A01/A03/A04/A08/A40

ADT (Admission, Discharge, Transfer) messages are the backbone of every hospital's integration engine. Every downstream system -- pharmacy, lab, radiology, billing, scheduling -- needs to know when a patient is admitted, updated, discharged, or merged. This example demonstrates five core ADT patterns: registration broadcast to APIs, admit-to-FHIR Encounter conversion, demographics streaming to Kafka for event-driven architectures, discharge summaries to home health agencies via SFTP, and patient merge notifications to the Master Patient Index.

```bash
cd examples/patient-admin && docker-compose up --build
```

---

## Insurance / Payer (`insurance/`)

**4 channels** | HTTP, SFTP, Database | X12 270/271, 837, 835, 278

Insurance integrations handle the financial side of healthcare: verifying patient eligibility, submitting claims, processing remittance payments, and requesting prior authorizations. These flows use the X12 EDI standard. This example covers real-time eligibility inquiry (270/271), batch claims submission from SFTP to a clearinghouse API (837), ERA remittance processing into a billing database (835), and prior authorization requests (278). The SFTP container simulates the claims/remittance file drop that payers and clearinghouses use in production.

```bash
cd examples/insurance && docker-compose up --build
```

---

## Public Health Reporting (`public-health/`)

**4 channels** | TCP/MLLP, SFTP, File | ORU, VXU, ADT

Public health reporting is mandated by law in every US state. Labs must submit reportable conditions (Electronic Lab Reporting), clinics must report vaccinations to the Immunization Information System (IIS), emergency departments must send syndromic surveillance data, and cancer cases must be reported to tumor registries. This example covers all four mandatory reporting channels. Most state health departments accept data via SFTP file drops, which is reflected in the channel designs.

```bash
cd examples/public-health && docker-compose up --build
```

---

## Scheduling (`scheduling/`)

**3 channels** | SFTP, Database, SMTP | SIU, CSV

Scheduling integrations synchronize appointment data between systems. External clinics and practices send SIU^S12 appointment files via SFTP, bulk schedule imports arrive as CSV files, and the system generates appointment reminder emails by polling a database. This example includes a Mailpit container so you can see the reminder emails in a web inbox, and a PostgreSQL init script that seeds sample appointment data for the database-polling channel.

```bash
cd examples/scheduling && docker-compose up --build
```

---

## Health Information Exchange / HIE (`hie/`)

**3 channels** | HTTP, TCP/MLLP, FHIR, Direct | CCDA, ADT, FHIR Bundle

Health Information Exchanges enable clinical data sharing across organizations. This example demonstrates three key HIE patterns: converting CCD/CCDA clinical documents into FHIR Bundles for modern FHIR-based HIEs, broadcasting ADT admission notifications to HIE participants, and sending patient referrals via Direct secure messaging. The Docker stack includes a HAPI FHIR Server to simulate the FHIR-based HIE repository.

```bash
cd examples/hie && docker-compose up --build
```

---

## Billing / Revenue Cycle (`billing/`)

**2 channels** | TCP/MLLP, HTTP | DFT, X12 837P

Billing integrations bridge clinical systems and revenue cycle management. When a clinician documents a procedure, a DFT^P03 charge message posts the charge to the billing database. The superbill channel accepts a JSON superbill from a web application and converts it into an X12 837P professional claim file. The PostgreSQL init script creates the billing tables so you can verify charges are posted correctly.

```bash
cd examples/billing && docker-compose up --build
```

---

## Document Exchange (`document-exchange/`)

**2 channels** | HTTP, IHE | CCDA, IHE XDS.b

Clinical document exchange is essential for care transitions and regulatory compliance (Meaningful Use, 21st Century Cures Act). This example demonstrates two patterns: receiving CCDA documents via HTTP and forwarding them to a partner organization's SFTP server, and ingesting documents from an IHE XDS.b repository for local archival. These are common patterns for organizations participating in document-based health information exchanges.

```bash
cd examples/document-exchange && docker-compose up --build
```

---

## Blood Bank (`blood-bank/`)

**2 channels** | TCP/MLLP, SFTP | ORM, ORU

Blood bank integrations manage the transfusion medicine workflow: ordering blood products and receiving crossmatch/typing results. Within a hospital, blood product orders flow in real-time via TCP/MLLP from the EHR to the blood bank system. When working with an external regional blood bank, crossmatch and compatibility results are delivered via SFTP file drop -- a common pattern for organizations that outsource their blood banking services.

```bash
cd examples/blood-bank && docker-compose up --build
```

---

## Medical Devices / IoT (`medical-devices/`)

**2 channels** | TCP/MLLP, SMTP | ORU

Medical device integration feeds data from bedside monitors, ventilators, and infusion pumps into the EHR. Vital signs (heart rate, blood pressure, SpO2, temperature) arrive as ORU^R01 messages over TCP and are forwarded to the EHR's REST API. Critical device alarms are routed to clinical staff via email for immediate attention. The Docker stack includes Mailpit so you can see alarm notification emails in a web inbox.

```bash
cd examples/medical-devices && docker-compose up --build
```

---

## FHIR-to-HL7 Comprehensive (`fhir-to-hl7-comprehensive/`)

**1 channel, 12 FHIR resources** | FHIR R4 Listener | ADT, ORU, ORM, RDE, VXU, SIU

A single FHIR R4 gateway channel that accepts **12 resource types** and routes each to the appropriate HL7v2 transformation. Uses the `type: fhir` listener with all resources registered on one endpoint. The transformer dispatches by `resourceType`: Patient→ADT^A08, Encounter→ADT^A01, Observation→ORU^R01, DiagnosticReport→ORU^R01, MedicationRequest→RDE^O11, AllergyIntolerance→ADT^A08 with AL1, ServiceRequest→ORM^O01, Condition→ADT^A08 with DG1, Immunization→VXU^V04, Appointment→SIU^S12, Coverage→ADT^A08 with IN1, and Procedure→ORU^R01 with PR1. Use this as a mapping reference when building FHIR-to-legacy bridges.

```bash
cd examples/fhir-to-hl7-comprehensive && docker-compose up --build
```

---

## Quick Reference


| Example                                                 | Channels | Sources         | Destinations            | Standards                     |
| ------------------------------------------------------- | -------- | --------------- | ----------------------- | ----------------------------- |
| [laboratory](laboratory/)                               | 4        | TCP, SFTP       | TCP, HTTP, File, SFTP   | ORM, ORU                      |
| [pharmacy](pharmacy/)                                   | 3        | TCP, FHIR       | TCP, HTTP               | RDE, RDS, MedicationRequest   |
| [radiology](radiology/)                                 | 4        | TCP, DICOM      | TCP, HTTP, DICOM, FHIR  | ORM, ORU, DICOM, ImagingStudy |
| [patient-admin](patient-admin/)                         | 5        | TCP             | HTTP, FHIR, Kafka, SFTP | ADT A01/A03/A04/A08/A40       |
| [insurance](insurance/)                                 | 4        | HTTP, SFTP      | HTTP, Database          | X12 270/271/837/835/278       |
| [public-health](public-health/)                         | 4        | TCP, SFTP, File | SFTP, HTTP              | ORU, VXU, ADT                 |
| [scheduling](scheduling/)                               | 3        | SFTP, Database  | HTTP, SMTP              | SIU, CSV                      |
| [hie](hie/)                                             | 3        | HTTP, TCP       | FHIR, HTTP, Direct      | CCDA, ADT, FHIR Bundle        |
| [billing](billing/)                                     | 2        | TCP, HTTP       | Database, File          | DFT, X12 837P                 |
| [document-exchange](document-exchange/)                 | 2        | HTTP, IHE       | SFTP, File              | CCDA, IHE XDS.b               |
| [blood-bank](blood-bank/)                               | 2        | TCP, SFTP       | TCP, HTTP               | ORM, ORU                      |
| [medical-devices](medical-devices/)                     | 2        | TCP             | HTTP, SMTP              | ORU                           |
| [fhir-to-hl7-comprehensive](fhir-to-hl7-comprehensive/) | 1        | FHIR            | File                    | 12 FHIR resources → HL7v2     |


**Total: 39 channels across 13 examples**