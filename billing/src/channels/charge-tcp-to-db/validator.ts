function bodyToHl7String(body: unknown): string {
  if (typeof body === "string") return body;
  // intu hl7v2 parser passes a map with the original message in "raw"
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
  if (!msh9.startsWith("DFT^P03")) {
    throw new Error("Expected DFT^P03 message, got: " + msh9);
  }
}
