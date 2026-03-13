export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pv1 = segments.find((s) => s.startsWith("PV1|"));
  const dg1 = segments.find((s) => s.startsWith("DG1|"));

  const pidParts = pid?.split("|") || [];
  const pv1Parts = pv1?.split("|") || [];
  const dg1Parts = dg1?.split("|") || [];

  // Extract PID demographics
  const patientId = pidParts[3]?.split("^")[0] || "";
  const patientName = pidParts[5] || "";
  const dob = pidParts[7] || "";
  const sex = pidParts[8] || "";
  const address = pidParts[11] || "";

  // Extract PV1 visit info
  const visitLocation = pv1Parts[3] || "";
  const visitDate = pv1Parts[44] || "";
  const admittingDoctor = pv1Parts[7] || "";

  // Extract DG1 chief complaint
  const chiefComplaint = dg1Parts[4] || "";
  const diagnosisCode = dg1Parts[3] || "";

  const payload = {
    type: "syndromic-surveillance",
    patientId,
    patientName: patientName.replace(/\^/g, " "),
    dateOfBirth: dob,
    sex,
    address,
    visitLocation,
    visitDate,
    admittingDoctor,
    chiefComplaint,
    diagnosisCode,
    receivedAt: new Date().toISOString(),
    messageId: ctx.messageId,
  };

  return { body: payload };
}
