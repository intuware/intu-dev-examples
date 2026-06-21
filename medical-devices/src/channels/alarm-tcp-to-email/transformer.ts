const CRITICAL_FLAGS = ["HH", "LL", "H", "L"];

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
  const patientName = pidParts[5] || "";
  const room = pidParts[11]?.split("^")[0] || "";

  const criticalValues = segments
    .filter((s) => s.startsWith("OBX|"))
    .map((obx) => {
      const parts = obx.split("|");
      const codeParts = (parts[3] || "").split("^");
      const flag = (parts[8] || "").trim();
      return {
        code: codeParts[0] || "",
        name: codeParts[1] || "",
        value: parts[5] || "",
        units: parts[6] || "",
        range: parts[7] || "",
        flag,
      };
    })
    .filter((v) => CRITICAL_FLAGS.includes(v.flag));

  const lines: string[] = [
    "CRITICAL DEVICE ALARM",
    "=====================",
    "",
    `Patient: ${patientName}`,
    `Room: ${room}`,
    "",
    "Critical values:",
    ...criticalValues.map(
      (v) =>
        `  - ${v.name}: ${v.value} ${v.units} [${v.flag}] (range: ${v.range})`
    ),
    "",
    `Received: ${new Date().toISOString()}`,
  ];

  return {
    body: lines.join("\n"),
  };
}
