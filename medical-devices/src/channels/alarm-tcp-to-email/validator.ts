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

export function validate(msg: IntuMessage): boolean {
  const raw = bodyToHl7String(msg.body).trim();
  if (!raw) {
    throw new Error("Message body is empty");
  }
  if (!raw.startsWith("MSH|")) {
    throw new Error("Not a valid HL7v2 message: missing MSH segment");
  }
  const msh9 = raw.split(/\r\n|\r|\n/)[0]?.split("|")[8] || "";
  if (!msh9.startsWith("ORU^R01")) {
    throw new Error("Expected ORU^R01 message, got: " + msh9);
  }

  const segments = raw.split(/\r\n|\r|\n/).filter(Boolean);
  const obxSegments = segments.filter((s) => s.startsWith("OBX|"));
  const hasCritical = obxSegments.some((obx) => {
    const parts = obx.split("|");
    const flag = (parts[8] || "").trim();
    return CRITICAL_FLAGS.includes(flag);
  });

  // Normal readings are intentionally dropped, not errored. Returning false
  // marks the message FILTERED; throwing would surface a false ERROR on the
  // dashboard.
  return hasCritical;
}
