export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];

  const patientId = pidParts[3]?.split("^")[0] || "";
  const nameParts = (pidParts[5] || "").split("^");
  const family = nameParts[0] || "";
  const given = nameParts[1] || "";
  const dob = pidParts[7] || "";
  const gender = pidParts[8] || "";
  const address = pidParts[11] || "";
  const phone = pidParts[13] || "";

  const registrationPayload = {
    patientId,
    familyName: family,
    givenName: given,
    dateOfBirth: dob ? `${dob.slice(0, 4)}-${dob.slice(4, 6)}-${dob.slice(6, 8)}` : null,
    gender: gender === "M" ? "male" : gender === "F" ? "female" : "unknown",
    address: address.replace(/\^/g, " ").trim() || null,
    phone: phone || null,
    receivedAt: new Date().toISOString(),
    channelId: ctx.channelId,
  };

  return { body: registrationPayload };
}
