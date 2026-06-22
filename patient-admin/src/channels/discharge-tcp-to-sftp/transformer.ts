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
  const mshParts = segments[0].split("|");

  // Annotate header with integration engine info
  mshParts[3] = "INTU";
  mshParts[4] = "ADT_GW";
  segments[0] = mshParts.join("|");

  return { body: segments.join("\r") };
}
