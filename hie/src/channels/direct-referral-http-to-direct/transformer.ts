interface ReferralInput {
  patientId?: string;
  patientName?: string;
  referringProvider?: { name?: string; npi?: string; facility?: string };
  referredTo?: { name?: string; npi?: string; specialty?: string; facility?: string };
  reason?: string;
  urgency?: string;
  clinicalNotes?: string;
  requestDate?: string;
}

export function transform(msg: IntuMessage, _ctx: IntuContext): IntuMessage {
  const data = msg.body as ReferralInput;

  const patientName = data.patientName ?? "Unknown Patient";
  const patientId = data.patientId ?? "";
  const referringProvider = data.referringProvider?.name ?? "Unknown";
  const referringFacility = data.referringProvider?.facility ?? "";
  const referredTo = data.referredTo?.name ?? "Unknown";
  const referredSpecialty = data.referredTo?.specialty ?? "";
  const referredFacility = data.referredTo?.facility ?? "";
  const reason = data.reason ?? "";
  const urgency = data.urgency ?? "routine";
  const clinicalNotes = data.clinicalNotes ?? "";
  const requestDate = data.requestDate ?? new Date().toISOString().slice(0, 10);

  const body = `
REFERRAL REQUEST
================

Patient: ${patientName} ${patientId ? `(ID: ${patientId})` : ""}

Referring Provider: ${referringProvider}
Facility: ${referringFacility}

Referred To: ${referredTo}
Specialty: ${referredSpecialty}
Facility: ${referredFacility}

Reason for Referral: ${reason}
Urgency: ${urgency}
Request Date: ${requestDate}

Clinical Notes:
${clinicalNotes}

---
This message was sent via Direct secure messaging.
`.trim();

  return { body };
}
