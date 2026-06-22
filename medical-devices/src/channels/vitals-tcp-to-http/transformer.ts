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

  const msh = segments.find((s) => s.startsWith("MSH|"));
  const mshParts = msh?.split("|") || [];
  const timestamp = mshParts[9] || new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];
  const patientId = pidParts[3]?.split("^")[0] || "";
  const patientName = pidParts[5] || "";
  const room = pidParts[11]?.split("^")[0] || "";

  const vitals = segments
    .filter((s) => s.startsWith("OBX|"))
    .map((obx) => {
      const parts = obx.split("|");
      const codeParts = (parts[3] || "").split("^");
      const obxTimestamp = parts[14] || timestamp;
      return {
        code: codeParts[0] || "",
        name: codeParts[1] || "",
        value: parts[5] || "",
        units: parts[6] || "",
        range: parts[7] || "",
        flag: parts[8] || "",
        timestamp: obxTimestamp,
      };
    });

  return {
    body: {
      patientId,
      patientName,
      room,
      vitals,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
