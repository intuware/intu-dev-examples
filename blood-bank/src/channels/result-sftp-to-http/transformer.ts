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
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];
  const patientId = pidParts[3]?.split("^")[0] || "";
  const patientName = pidParts[5] || "";

  let bloodType = "";
  let antibodyScreen = "";
  let crossmatch = "";

  for (const obx of segments.filter((s) => s.startsWith("OBX|"))) {
    const parts = obx.split("|");
    const code = parts[3]?.split("^")[0] || "";
    const value = parts[5]?.split("^")[0] || "";
    const name = parts[3]?.split("^")[1] || "";
    if (code === "ABORH" || name.toLowerCase().includes("abo") || name.toLowerCase().includes("type")) {
      bloodType = value;
    } else if (code === "ABSCREEN" || name.toLowerCase().includes("antibody")) {
      antibodyScreen = value;
    } else if (code === "XM" || name.toLowerCase().includes("crossmatch")) {
      crossmatch = value;
    }
  }

  return {
    body: {
      patientId,
      patientName,
      bloodType,
      antibodyScreen,
      crossmatch,
      compatibility: crossmatch.toUpperCase() === "COMP" ? "compatible" : "incompatible",
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
