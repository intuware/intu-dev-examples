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
  const pv1 = segments.find((s) => s.startsWith("PV1|"));
  const evn = segments.find((s) => s.startsWith("EVN|"));

  const pidParts = pid?.split("|") || [];
  const pv1Parts = pv1?.split("|") || [];
  const evnParts = evn?.split("|") || [];

  const patientId = pidParts[3]?.split("^")[0] || "";
  const admitTime = evnParts[2] || pv1Parts[44] || new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const locationParts = (pv1Parts[3] || "").split("^");
  const locationDisplay = locationParts[0] || "Unknown";
  const room = locationParts[1] || "";

  const periodStart =
    admitTime.length >= 14
      ? `${admitTime.slice(0, 4)}-${admitTime.slice(4, 6)}-${admitTime.slice(6, 8)}T${admitTime.slice(8, 10)}:${admitTime.slice(10, 12)}:${admitTime.slice(12, 14)}Z`
      : new Date().toISOString();

  const encounter: Record<string, unknown> = {
    resourceType: "Encounter",
    status: "in-progress",
    class: {
      system: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
      code: "IMP",
      display: "inpatient encounter",
    },
    subject: {
      reference: `Patient/${patientId}`,
    },
    period: {
      start: periodStart,
    },
    location: [
      {
        location: {
          display: room ? `${locationDisplay} ${room}` : locationDisplay,
        },
      },
    ],
    meta: {
      extension: [
        {
          url: "http://intu.example.org/source-message-id",
          valueString: ctx.messageId,
        },
      ],
    },
  };

  return { body: encounter };
}
