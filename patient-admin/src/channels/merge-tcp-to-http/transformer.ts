export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const mrg = segments.find((s) => s.startsWith("MRG|"));

  const pidParts = pid?.split("|") || [];
  const mrgParts = mrg?.split("|") || [];

  const survivingPatientId = pidParts[3]?.split("^")[0] || "";
  const oldPatientId = mrgParts[1]?.split("^")[0] || "";

  const mergeNotification = {
    type: "patient-merge",
    survivingPatientId,
    mergedPatientId: oldPatientId,
    timestamp: new Date().toISOString(),
    messageId: ctx.messageId,
  };

  return { body: mergeNotification };
}
