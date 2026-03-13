export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];

  const obr = segments.find((s) => s.startsWith("OBR|"));
  const obrParts = obr?.split("|") || [];
  const procedure = obrParts[4] || ""; // OBR-4: Universal Service Identifier

  const obxSegments = segments.filter((s) => s.startsWith("OBX|"));
  const reportText = obxSegments
    .map((obx) => {
      const parts = obx.split("|");
      return parts[5] || "";
    })
    .filter(Boolean)
    .join(" ");

  return {
    body: {
      patientId: pidParts[3]?.split("^")[0] || "",
      patientName: pidParts[5] || "",
      procedure: procedure.replace(/\^/g, " "),
      reportText: reportText || "",
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
