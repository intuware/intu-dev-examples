import type {
  Patient,
  Encounter,
  Observation,
  DiagnosticReport,
  MedicationRequest,
  AllergyIntolerance,
  ServiceRequest,
  Condition,
  Immunization,
  Appointment,
  Coverage,
  Procedure,
} from "fhir/r4";
import { Message } from "node-hl7-client";

// ---------------------------------------------------------------------------
// Router — dispatches by resourceType
// ---------------------------------------------------------------------------

type FhirResource = { resourceType: string };

const handlers: Record<string, (body: unknown, ctx: IntuContext) => string> = {
  Patient: (b) => transformPatient(b as Patient),
  Encounter: (b) => transformEncounter(b as Encounter),
  Observation: (b) => transformObservation(b as Observation),
  DiagnosticReport: (b) => transformDiagnosticReport(b as DiagnosticReport),
  MedicationRequest: (b) => transformMedicationRequest(b as MedicationRequest),
  AllergyIntolerance: (b) => transformAllergyIntolerance(b as AllergyIntolerance),
  ServiceRequest: (b) => transformServiceRequest(b as ServiceRequest),
  Condition: (b) => transformCondition(b as Condition),
  Immunization: (b) => transformImmunization(b as Immunization),
  Appointment: (b) => transformAppointment(b as Appointment),
  Coverage: (b) => transformCoverage(b as Coverage),
  Procedure: (b) => transformProcedure(b as Procedure),
};

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const resource = msg.body as FhirResource;
  const handler = handlers[resource.resourceType];
  if (!handler) {
    throw new Error(`No transform handler for resourceType: ${resource.resourceType}`);
  }
  return { body: handler(msg.body, ctx) };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ts(isoDate?: string): string {
  if (!isoDate) return "";
  return isoDate.replace(/[-:T.Z]/g, "").slice(0, 14);
}

function now(): string {
  return ts(new Date().toISOString());
}

function mshBase(msg9_1: string, msg9_2: string, receivingApp = "HL7_SYS", receivingFac = "HL7"): Message {
  const hl7 = new Message({ messageHeader: { msh_9_1: msg9_1, msh_9_2: msg9_2, msh_11_1: "P" } });
  hl7.set("MSH.3", "INTU");
  hl7.set("MSH.4", "FHIR_GW");
  hl7.set("MSH.5", receivingApp);
  hl7.set("MSH.6", receivingFac);
  return hl7;
}

function pidFromRef(hl7: Message, ref?: string, display?: string): void {
  const patientId = (ref ?? "").replace("Patient/", "") || "UNKNOWN";
  const parts = (display ?? "Unknown Unknown").split(" ");
  const family = parts[parts.length - 1] ?? "Unknown";
  const given = parts.slice(0, -1).join(" ") || "Unknown";
  hl7.addSegment("PID");
  hl7.set("PID.1", "1");
  hl7.set("PID.3.1", patientId);
  hl7.set("PID.5.1", family);
  hl7.set("PID.5.2", given);
}

// ---------------------------------------------------------------------------
// 1. Patient → ADT^A08
// ---------------------------------------------------------------------------

function transformPatient(p: Patient): string {
  const hl7 = mshBase("ADT", "A08");

  hl7.addSegment("EVN");
  hl7.set("EVN.1", "A08");
  hl7.set("EVN.2", now());

  const pid = p.identifier?.[0]?.value ?? p.id ?? "UNKNOWN";
  const name = p.name?.[0];
  const family = name?.family ?? "Unknown";
  const given = (name?.given ?? []).join(" ") || "Unknown";
  const dob = p.birthDate?.replace(/-/g, "") ?? "";
  const gender = p.gender === "male" ? "M" : p.gender === "female" ? "F" : (p.gender ?? "");
  const addr = p.address?.[0];
  const address = [
    (addr?.line ?? []).join(" "),
    addr?.city ?? "",
    addr?.state ?? "",
    addr?.postalCode ?? "",
    addr?.country ?? "",
  ]
    .filter(Boolean)
    .join("^");
  const phone = p.telecom?.find((t) => t.system === "phone")?.value ?? "";

  hl7.addSegment("PID");
  hl7.set("PID.1", "1");
  hl7.set("PID.3.1", pid);
  hl7.set("PID.5.1", family);
  hl7.set("PID.5.2", given);
  hl7.set("PID.7", dob);
  hl7.set("PID.8", gender);
  hl7.set("PID.11", address);
  hl7.set("PID.13", phone);

  hl7.addSegment("PD1");

  const contact = p.contact?.[0];
  if (contact) {
    hl7.addSegment("NK1");
    hl7.set("NK1.1", "1");
    hl7.set("NK1.2.1", contact.name?.family ?? "");
    hl7.set("NK1.2.2", (contact.name?.given ?? []).join(" ") || "");
    hl7.set("NK1.4", contact.telecom?.find((t) => t.system === "phone")?.value ?? "");
    hl7.set("NK1.7", contact.relationship?.[0]?.coding?.[0]?.display ?? "NOK");
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 2. Encounter → ADT^A01
// ---------------------------------------------------------------------------

function mapEncounterClass(code?: string): string {
  if (!code) return "O";
  const c = code.toLowerCase();
  if (c.includes("imp") || c.includes("inpatient")) return "IMP";
  if (c.includes("amb") || c.includes("ambulatory")) return "O";
  if (c.includes("emergency") || c.includes("em")) return "E";
  return "O";
}

function transformEncounter(enc: Encounter): string {
  const hl7 = mshBase("ADT", "A01");

  hl7.addSegment("EVN");
  hl7.set("EVN.1", "A01");
  hl7.set("EVN.2", ts(enc.period?.start ?? enc.period?.end) || now());

  pidFromRef(hl7, enc.subject?.reference, enc.subject?.display);

  const encClass = enc.class?.code ?? enc.class?.display ?? "";
  hl7.addSegment("PV1");
  hl7.set("PV1.1", "1");
  hl7.set("PV1.2", mapEncounterClass(encClass));
  hl7.set("PV1.3.1", enc.location?.[0]?.location?.display ?? "");
  hl7.set("PV1.36", enc.status ?? "");
  hl7.set("PV1.39", enc.serviceProvider?.display ?? "");
  hl7.set("PV1.44", ts(enc.period?.start));
  hl7.set("PV1.45", ts(enc.period?.end));

  if (enc.reasonCode?.[0]) {
    hl7.addSegment("PV2");
    hl7.set("PV2.3", enc.reasonCode[0].coding?.[0]?.code ?? enc.reasonCode[0].text ?? "");
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 3. Observation → ORU^R01
// ---------------------------------------------------------------------------

function obsValueToObx(obs: Observation): { value: string; type: string } {
  if (obs.valueQuantity) return { value: `${obs.valueQuantity.value ?? ""}`, type: "NM" };
  if (obs.valueString) return { value: obs.valueString, type: "ST" };
  if (obs.valueCodeableConcept) {
    const c = obs.valueCodeableConcept.coding?.[0];
    return { value: c ? `${c.code}^${c.display ?? ""}^${c.system ?? ""}` : (obs.valueCodeableConcept.text ?? ""), type: "CE" };
  }
  if (obs.valueBoolean !== undefined) return { value: obs.valueBoolean ? "Y" : "N", type: "ST" };
  if (obs.valueInteger !== undefined) return { value: String(obs.valueInteger), type: "NM" };
  if (obs.valueDateTime) return { value: obs.valueDateTime, type: "DT" };
  if (obs.valueTime) return { value: obs.valueTime, type: "TM" };
  return { value: "", type: "ST" };
}

function transformObservation(obs: Observation): string {
  const hl7 = mshBase("ORU", "R01");

  pidFromRef(hl7, obs.subject?.reference, obs.subject?.display);

  const code = obs.code?.coding?.[0];
  const loincCode = code?.code ?? obs.code?.text ?? "UNKNOWN";
  const loincDisplay = code?.display ?? "";
  const effective = obs.effectiveDateTime ?? obs.effectivePeriod?.start ?? "";

  hl7.addSegment("OBR");
  hl7.set("OBR.1", "1");
  hl7.set("OBR.4.1", loincCode);
  hl7.set("OBR.4.2", loincDisplay);
  hl7.set("OBR.4.3", "LN");
  hl7.set("OBR.7", ts(effective));

  const { value, type } = obsValueToObx(obs);
  hl7.addSegment("OBX");
  hl7.set("OBX.1", "1");
  hl7.set("OBX.2", type);
  hl7.set("OBX.3.1", loincCode);
  hl7.set("OBX.3.2", loincDisplay);
  hl7.set("OBX.3.3", "LN");
  hl7.set("OBX.5", value);
  hl7.set("OBX.6", obs.valueQuantity?.unit ?? "");
  hl7.set("OBX.11", "F");

  if (obs.referenceRange?.[0]) {
    const rr = obs.referenceRange[0];
    const low = rr.low?.value ?? "";
    const high = rr.high?.value ?? "";
    hl7.set("OBX.7", `${low}-${high}`);
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 4. DiagnosticReport → ORU^R01
// ---------------------------------------------------------------------------

function transformDiagnosticReport(dr: DiagnosticReport): string {
  const hl7 = mshBase("ORU", "R01");

  pidFromRef(hl7, dr.subject?.reference, dr.subject?.display);

  const orderId = dr.identifier?.[0]?.value ?? dr.id ?? "ORD" + Date.now();
  const effective = dr.effectiveDateTime ?? dr.effectivePeriod?.start ?? "";
  const code = dr.code?.coding?.[0];
  const loincCode = code?.code ?? dr.code?.text ?? "UNKNOWN";
  const loincDisplay = code?.display ?? "";

  hl7.addSegment("ORC");
  hl7.set("ORC.1", "RE");
  hl7.set("ORC.2", orderId);
  hl7.set("ORC.9", ts(effective));

  hl7.addSegment("OBR");
  hl7.set("OBR.1", "1");
  hl7.set("OBR.2", orderId);
  hl7.set("OBR.4.1", loincCode);
  hl7.set("OBR.4.2", loincDisplay);
  hl7.set("OBR.4.3", "LN");
  hl7.set("OBR.7", ts(effective));

  let obxIdx = 1;
  for (const ref of dr.result ?? []) {
    hl7.addSegment("OBX");
    hl7.set("OBX.1", String(obxIdx));
    hl7.set("OBX.2", "RP");
    hl7.set("OBX.3.1", loincCode);
    hl7.set("OBX.3.2", loincDisplay);
    hl7.set("OBX.5", ref.reference ?? "");
    hl7.set("OBX.11", "F");
    obxIdx++;
  }

  if (obxIdx === 1) {
    hl7.addSegment("OBX");
    hl7.set("OBX.1", "1");
    hl7.set("OBX.2", "ST");
    hl7.set("OBX.3.1", loincCode);
    hl7.set("OBX.3.2", loincDisplay);
    hl7.set("OBX.5", dr.conclusion ?? dr.conclusionCode?.[0]?.text ?? "");
    hl7.set("OBX.11", "F");
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 5. MedicationRequest → RDE^O11
// ---------------------------------------------------------------------------

function transformMedicationRequest(mr: MedicationRequest): string {
  const hl7 = mshBase("RDE", "O11", "PHARMACY_SYS", "PHARMACY");

  pidFromRef(hl7, mr.subject?.reference, mr.subject?.display);

  const orderId = mr.id ?? "ORD" + Date.now();
  hl7.addSegment("ORC");
  hl7.set("ORC.1", "NW");
  hl7.set("ORC.2", orderId);
  hl7.set("ORC.9", ts(mr.authoredOn));
  hl7.set("ORC.12", mr.requester?.display ?? "");

  const med = mr.medicationCodeableConcept?.coding?.[0];
  const rxnormCode = med?.code ?? "308182";
  const medDisplay = med?.display ?? "Unknown Medication";
  const dosage = mr.dosageInstruction?.[0];
  const doseQty = dosage?.doseAndRate?.[0]?.doseQuantity?.value ?? 0;
  const quantity = mr.dispenseRequest?.quantity?.value ?? 30;

  hl7.addSegment("RXE");
  hl7.set("RXE.2", `${rxnormCode}^${medDisplay}^RxNorm`);
  hl7.set("RXE.3", String(doseQty));
  hl7.set("RXE.5", "TAB");
  hl7.set("RXE.10", String(quantity));

  const route = dosage?.route?.coding?.[0];
  hl7.addSegment("RXR");
  hl7.set("RXR.1", `${route?.code ?? "26643006"}^${route?.display ?? "Oral route"}^SNOMED`);

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 6. AllergyIntolerance → ADT^A08 with AL1 segments
// ---------------------------------------------------------------------------

function allergySeverity(severity?: string): string {
  switch (severity) {
    case "severe": return "SV";
    case "moderate": return "MO";
    case "mild": return "MI";
    default: return "U";
  }
}

function allergyType(type?: string): string {
  switch (type) {
    case "allergy": return "DA";
    case "intolerance": return "FA";
    default: return "DA";
  }
}

function transformAllergyIntolerance(ai: AllergyIntolerance): string {
  const hl7 = mshBase("ADT", "A08");

  hl7.addSegment("EVN");
  hl7.set("EVN.1", "A08");
  hl7.set("EVN.2", now());

  pidFromRef(hl7, ai.patient?.reference, ai.patient?.display);

  const substance = ai.code?.coding?.[0];
  hl7.addSegment("AL1");
  hl7.set("AL1.1", "1");
  hl7.set("AL1.2", allergyType(ai.type));
  hl7.set("AL1.3.1", substance?.code ?? ai.code?.text ?? "UNKNOWN");
  hl7.set("AL1.3.2", substance?.display ?? ai.code?.text ?? "");
  hl7.set("AL1.4", allergySeverity(ai.reaction?.[0]?.severity));

  const manifestations = ai.reaction?.[0]?.manifestation ?? [];
  const reactionText = manifestations.map((m) => m.coding?.[0]?.display ?? m.text ?? "").join(", ");
  hl7.set("AL1.5", reactionText);

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 7. ServiceRequest → ORM^O01
// ---------------------------------------------------------------------------

function transformServiceRequest(sr: ServiceRequest): string {
  const hl7 = mshBase("ORM", "O01");

  pidFromRef(hl7, sr.subject?.reference, sr.subject?.display);

  const orderId = sr.id ?? "ORD" + Date.now();
  hl7.addSegment("ORC");
  hl7.set("ORC.1", "NW");
  hl7.set("ORC.2", orderId);
  hl7.set("ORC.9", ts(sr.authoredOn));
  hl7.set("ORC.12", sr.requester?.display ?? "");

  const code = sr.code?.coding?.[0];
  hl7.addSegment("OBR");
  hl7.set("OBR.1", "1");
  hl7.set("OBR.2", orderId);
  hl7.set("OBR.4.1", code?.code ?? sr.code?.text ?? "UNKNOWN");
  hl7.set("OBR.4.2", code?.display ?? "");
  hl7.set("OBR.7", ts(sr.occurrenceDateTime ?? sr.occurrencePeriod?.start));

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 8. Condition → ADT^A08 with DG1 segments
// ---------------------------------------------------------------------------

function transformCondition(cond: Condition): string {
  const hl7 = mshBase("ADT", "A08");

  hl7.addSegment("EVN");
  hl7.set("EVN.1", "A08");
  hl7.set("EVN.2", now());

  pidFromRef(hl7, cond.subject?.reference, cond.subject?.display);

  const code = cond.code?.coding?.[0];
  const icdCode = code?.code ?? cond.code?.text ?? "UNKNOWN";
  const icdDisplay = code?.display ?? "";
  const codingSystem = code?.system?.includes("icd-10") ? "I10" : (code?.system?.includes("snomed") ? "SCT" : "I10");

  hl7.addSegment("DG1");
  hl7.set("DG1.1", "1");
  hl7.set("DG1.2", codingSystem);
  hl7.set("DG1.3.1", icdCode);
  hl7.set("DG1.3.2", icdDisplay);
  hl7.set("DG1.5", ts(cond.onsetDateTime ?? cond.recordedDate));
  hl7.set("DG1.6", cond.clinicalStatus?.coding?.[0]?.code === "active" ? "A" : "W");

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 9. Immunization → VXU^V04
// ---------------------------------------------------------------------------

function transformImmunization(imm: Immunization): string {
  const hl7 = mshBase("VXU", "V04", "IIS_SYS", "IIS");

  pidFromRef(hl7, imm.patient?.reference, imm.patient?.display);

  hl7.addSegment("ORC");
  hl7.set("ORC.1", "RE");
  hl7.set("ORC.2", imm.id ?? "IMM" + Date.now());

  const vaccine = imm.vaccineCode?.coding?.[0];
  const cvxCode = vaccine?.code ?? "999";
  const cvxDisplay = vaccine?.display ?? "Unknown Vaccine";

  hl7.addSegment("RXA");
  hl7.set("RXA.3", ts(imm.occurrenceDateTime ?? imm.occurrenceString));
  hl7.set("RXA.5.1", cvxCode);
  hl7.set("RXA.5.2", cvxDisplay);
  hl7.set("RXA.5.3", "CVX");
  hl7.set("RXA.6", String(imm.doseQuantity?.value ?? 1));
  hl7.set("RXA.7", imm.doseQuantity?.unit ?? "mL");
  hl7.set("RXA.9", imm.status === "completed" ? "00" : "NA");
  hl7.set("RXA.15", imm.lotNumber ?? "");
  hl7.set("RXA.16", ts(imm.expirationDate));
  hl7.set("RXA.17", imm.manufacturer?.display ?? "");

  const site = imm.site?.coding?.[0];
  if (site) {
    hl7.addSegment("RXR");
    hl7.set("RXR.1", imm.route?.coding?.[0]?.code ?? "IM");
    hl7.set("RXR.2", `${site.code ?? ""}^${site.display ?? ""}`);
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 10. Appointment → SIU^S12
// ---------------------------------------------------------------------------

function transformAppointment(appt: Appointment): string {
  const hl7 = mshBase("SIU", "S12", "SCHED_SYS", "SCHED");

  hl7.addSegment("SCH");
  hl7.set("SCH.1", appt.id ?? "APPT" + Date.now());
  hl7.set("SCH.7", appt.appointmentType?.coding?.[0]?.code ?? "ROUTINE");
  hl7.set("SCH.8", appt.appointmentType?.coding?.[0]?.display ?? appt.appointmentType?.text ?? "");
  hl7.set("SCH.11.4", ts(appt.start));
  hl7.set("SCH.11.5", ts(appt.end));
  hl7.set("SCH.16", appt.participant?.find((p) => p.actor?.reference?.startsWith("Practitioner"))?.actor?.display ?? "");
  hl7.set("SCH.25", appt.status ?? "booked");

  const patParticipant = appt.participant?.find((p) => p.actor?.reference?.startsWith("Patient"));
  const patRef = patParticipant?.actor?.reference ?? "";
  const patDisplay = patParticipant?.actor?.display ?? "Unknown Unknown";
  pidFromRef(hl7, patRef, patDisplay);

  const locParticipant = appt.participant?.find((p) => p.actor?.reference?.startsWith("Location"));
  if (locParticipant) {
    hl7.addSegment("AIL");
    hl7.set("AIL.1", "1");
    hl7.set("AIL.3", locParticipant.actor?.display ?? locParticipant.actor?.reference ?? "");
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 11. Coverage → ADT^A08 with IN1 segments
// ---------------------------------------------------------------------------

function transformCoverage(cov: Coverage): string {
  const hl7 = mshBase("ADT", "A08");

  hl7.addSegment("EVN");
  hl7.set("EVN.1", "A08");
  hl7.set("EVN.2", now());

  pidFromRef(hl7, cov.beneficiary?.reference, cov.beneficiary?.display);

  hl7.addSegment("IN1");
  hl7.set("IN1.1", "1");
  const planCode = cov.type?.coding?.[0]?.code ?? cov.type?.text ?? "";
  const planDisplay = cov.type?.coding?.[0]?.display ?? cov.type?.text ?? "";
  hl7.set("IN1.2", `${planCode}^${planDisplay}`);
  hl7.set("IN1.3", cov.payor?.[0]?.display ?? cov.payor?.[0]?.reference ?? "");
  hl7.set("IN1.4", cov.payor?.[0]?.display ?? "");
  hl7.set("IN1.12", ts(cov.period?.start));
  hl7.set("IN1.13", ts(cov.period?.end));
  hl7.set("IN1.36", cov.subscriberId ?? cov.identifier?.[0]?.value ?? "");
  hl7.set("IN1.46", cov.status ?? "active");

  const clss = cov.class?.[0];
  if (clss) {
    hl7.set("IN1.8", clss.value ?? "");
    hl7.set("IN1.9", clss.name ?? "");
  }

  return hl7.toString();
}

// ---------------------------------------------------------------------------
// 12. Procedure → ORU^R01 with PR1 segments
// ---------------------------------------------------------------------------

function transformProcedure(proc: Procedure): string {
  const hl7 = mshBase("ORU", "R01");

  pidFromRef(hl7, proc.subject?.reference, proc.subject?.display);

  hl7.addSegment("PV1");
  hl7.set("PV1.1", "1");
  if (proc.encounter?.reference) {
    hl7.set("PV1.19", proc.encounter.reference.replace("Encounter/", ""));
  }

  const code = proc.code?.coding?.[0];
  const procCode = code?.code ?? proc.code?.text ?? "UNKNOWN";
  const procDisplay = code?.display ?? "";
  const codingSystem = code?.system?.includes("cpt") ? "C4" : (code?.system?.includes("snomed") ? "SCT" : "C4");

  hl7.addSegment("PR1");
  hl7.set("PR1.1", "1");
  hl7.set("PR1.2", codingSystem);
  hl7.set("PR1.3.1", procCode);
  hl7.set("PR1.3.2", procDisplay);
  hl7.set("PR1.5", ts(proc.performedDateTime ?? proc.performedPeriod?.start));
  hl7.set("PR1.8", proc.performer?.[0]?.actor?.display ?? "");
  hl7.set("PR1.15", proc.status ?? "completed");

  return hl7.toString();
}
