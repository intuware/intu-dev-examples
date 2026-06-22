function bodyToHl7String(body: unknown): string {
  if (typeof body === "string") return body;
  if (body !== null && typeof body === "object" && "raw" in body) {
    const raw = (body as { raw?: unknown }).raw;
    if (typeof raw === "string") return raw;
  }
  if (body instanceof Uint8Array) {
    return new TextDecoder("utf-8", { fatal: false }).decode(body);
  }
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(body as Buffer)) {
    return (body as Buffer).toString("utf8");
  }
  throw new Error("Message body must be HL7 text (string, parsed hl7v2, or bytes)");
}

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = bodyToHl7String(msg.body);
  const segments = raw.split(/\r\n|\r|\n/).filter(Boolean);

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

  const demographics = {
    familyName: family,
    givenName: given,
    dateOfBirth: dob ? `${dob.slice(0, 4)}-${dob.slice(4, 6)}-${dob.slice(6, 8)}` : null,
    gender: gender === "M" ? "male" : gender === "F" ? "female" : "unknown",
    address: address.replace(/\^/g, " ").trim() || null,
    phone: phone || null,
  };

  const event = {
    type: "patient-update",
    patientId,
    demographics,
    timestamp: new Date().toISOString(),
    messageId: ctx.messageId,
  };

  return { body: event };
}
