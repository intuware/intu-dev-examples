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

  const observations = segments
    .filter((s) => s.startsWith("OBX|"))
    .map((obx) => {
      const parts = obx.split("|");
      return {
        code: parts[3]?.split("^")[0] || "",
        name: parts[3]?.split("^")[1] || "",
        value: parts[5] || "",
        units: parts[6] || "",
        range: parts[7] || "",
        flag: parts[8] || "",
        status: parts[11] || "",
      };
    });

  return {
    body: {
      patientId: pidParts[3]?.split("^")[0] || "",
      patientName: pidParts[5] || "",
      results: observations,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
