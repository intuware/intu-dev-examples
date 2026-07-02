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

  const rxd = segments.find((s) => s.startsWith("RXD|"));
  const rxdParts = rxd?.split("|") || [];

  const orc = segments.find((s) => s.startsWith("ORC|"));
  const orcParts = orc?.split("|") || [];

  const medication = rxdParts[2]?.split("^") || [];
  const medicationCode = medication[0] || "";
  const medicationName = medication[1] || medication[0] || "";
  const quantity = rxdParts[3] || "";
  const dispenseDate = orcParts[9] || rxdParts[9] || new Date().toISOString().slice(0, 10);

  return {
    body: {
      patientId: pidParts[3]?.split("^")[0] || "",
      medication: medicationName,
      medicationCode,
      quantity,
      dispenseDate,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
