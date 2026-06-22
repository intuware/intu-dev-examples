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

export function validate(msg: IntuMessage): void {
  const raw = bodyToHl7String(msg.body);
  if (!raw) {
    throw new Error("Message body is empty");
  }
  if (!raw.startsWith("MSH|")) {
    throw new Error("Not a valid HL7v2 message: missing MSH segment");
  }
  const msh9 = raw.split("\r")[0]?.split("|")[8] || "";
  if (!msh9.startsWith("ORM^O01")) {
    throw new Error("Expected ORM^O01 message, got: " + msh9);
  }
  // Validate blood bank OBR: expect type and screen, crossmatch, or blood product order
  const obrSegments = raw.split("\r").filter((s) => s.startsWith("OBR|"));
  if (obrSegments.length === 0) {
    throw new Error("ORM^O01 must contain at least one OBR segment for blood bank order");
  }
}
