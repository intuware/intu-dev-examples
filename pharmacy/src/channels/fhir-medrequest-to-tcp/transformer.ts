import type { MedicationRequest } from "fhir/r4";
import { Message } from "node-hl7-client";

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const mr = msg.body as MedicationRequest;

  const hl7 = new Message({
    messageHeader: {
      msh_9_1: "RDE",
      msh_9_2: "O11",
      msh_11_1: "P",
    },
  });

  hl7.set("MSH.3", "INTU");
  hl7.set("MSH.4", "PHARMACY_GW");
  hl7.set("MSH.5", "PHARMACY_SYS");
  hl7.set("MSH.6", "PHARMACY");

  const subjectRef = mr.subject?.reference || "";
  const patientId = subjectRef.replace("Patient/", "") || "UNKNOWN";
  const displayName = mr.subject?.display || "Unknown Unknown";
  const nameParts = displayName.split(" ");
  const family = nameParts[nameParts.length - 1] || "Unknown";
  const given = nameParts.slice(0, -1).join(" ") || "Unknown";

  hl7.addSegment("PID");
  hl7.set("PID.1", "1");
  hl7.set("PID.3.1", patientId);
  hl7.set("PID.5.1", family);
  hl7.set("PID.5.2", given);

  hl7.addSegment("PV1");
  hl7.set("PV1.1", "1");
  hl7.set("PV1.2", "O");

  const orderId = mr.id || "ORD" + Date.now();
  const authoredOn = (mr.authoredOn || "").replace(/-/g, "");

  hl7.addSegment("ORC");
  hl7.set("ORC.1", "NW");
  hl7.set("ORC.2", orderId);
  hl7.set("ORC.9", authoredOn);
  hl7.set("ORC.12", mr.requester?.display || "");

  const med = mr.medicationCodeableConcept?.coding?.[0];
  const rxnormCode = med?.code || "308182";
  const medDisplay = med?.display || "Amoxicillin 500 MG Oral Capsule";

  const dosage = mr.dosageInstruction?.[0];
  const doseQty = dosage?.doseAndRate?.[0]?.doseQuantity?.value ?? 500;
  const doseUnit = dosage?.doseAndRate?.[0]?.doseQuantity?.unit ?? "mg";
  const doseText = dosage?.text || `Take ${doseQty} ${doseUnit} by mouth`;
  const route = dosage?.route?.coding?.[0];
  const routeCode = route?.code || "26643006";
  const routeDisplay = route?.display || "Oral route";

  const dispense = mr.dispenseRequest;
  const quantity = dispense?.quantity?.value ?? 30;
  const form = "CAP";

  hl7.addSegment("RXE");
  hl7.set("RXE.2", `${rxnormCode}^${medDisplay}^RxNorm`);
  hl7.set("RXE.3", String(doseQty));
  hl7.set("RXE.5", form);
  hl7.set("RXE.7", doseText);
  hl7.set("RXE.10", String(quantity));

  hl7.addSegment("RXR");
  hl7.set("RXR.1", `${routeCode}^${routeDisplay}^SNOMED`);

  return { body: hl7.toString() };
}
