export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = typeof msg.body === "string" ? msg.body : String(msg.body);
  const segments = raw.split(/\r\n|\r|\n/).filter((s) => s.startsWith("MSH|") || s.startsWith("EVN|") || s.startsWith("PID|") || s.startsWith("PV1|") || s.startsWith("DG1|"));

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pv1 = segments.find((s) => s.startsWith("PV1|"));
  const evn = segments.find((s) => s.startsWith("EVN|"));
  const dg1 = segments.find((s) => s.startsWith("DG1|"));

  const pidParts = pid?.split("|") || [];
  const pv1Parts = pv1?.split("|") || [];
  const evnParts = evn?.split("|") || [];
  const dg1Parts = dg1?.split("|") || [];

  const patientId = pidParts[3]?.split("^")[0] || "";
  const nameParts = (pidParts[5] || "").split("^");
  const family = nameParts[0] || "";
  const given = nameParts[1] || "";
  const dobRaw = pidParts[7] || "";
  const dob =
    dobRaw.length >= 8
      ? `${dobRaw.slice(0, 4)}-${dobRaw.slice(4, 6)}-${dobRaw.slice(6, 8)}`
      : null;
  const gender = pidParts[8] === "M" ? "male" : pidParts[8] === "F" ? "female" : "unknown";
  const address = (pidParts[11] || "").replace(/\^/g, " ").trim() || null;

  const admitTime = evnParts[2] || pv1Parts[44] || "";
  const admitTimeIso =
    admitTime.length >= 14
      ? `${admitTime.slice(0, 4)}-${admitTime.slice(4, 6)}-${admitTime.slice(6, 8)}T${admitTime.slice(8, 10)}:${admitTime.slice(10, 12)}:${admitTime.slice(12, 14)}Z`
      : new Date().toISOString();

  const locationParts = (pv1Parts[3] || "").split("^");
  const room = locationParts[0] || locationParts[1] || "Unknown";
  const patientClass = pv1Parts[2] === "I" ? "inpatient" : pv1Parts[2] === "O" ? "outpatient" : "unknown";

  const diagnosisCode = dg1Parts[3] || "";
  const diagnosisDesc = dg1Parts[4] || "";

  const notification = {
    eventType: "ADT_A01",
    patientId,
    patientName: `${given} ${family}`.trim() || "Unknown",
    dateOfBirth: dob,
    gender,
    address,
    admitDateTime: admitTimeIso,
    patientClass,
    location: room,
    diagnosis: diagnosisDesc || diagnosisCode || null,
    diagnosisCode: diagnosisCode || null,
    receivedAt: new Date().toISOString(),
    channelId: ctx.channelId,
    messageId: ctx.messageId,
  };

  return { body: notification };
}
