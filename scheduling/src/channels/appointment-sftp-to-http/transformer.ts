export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const body = msg.body as Record<string, unknown>;
  const raw = (body?.raw as string) ?? (typeof msg.body === "string" ? msg.body : "");
  const segments = raw.split(/\r|\n/).filter(Boolean);

  const sch = segments.find((s) => s.startsWith("SCH|"));
  const schParts = sch?.split("|") || [];
  const scheduleId = schParts[1] || schParts[2] || "";
  const apptStart = schParts[7] || schParts[6] || "";
  const apptEnd = schParts[8] || schParts[7] || "";
  const duration = schParts[8] || schParts[9] || "30";
  const durationUnits = schParts[9] || schParts[10] || "MIN";

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];
  const patientId = pidParts[3]?.split("^")[0] || "";
  const patientName = pidParts[5] || "";

  const aip = segments.find((s) => s.startsWith("AIP|"));
  const aipParts = aip?.split("|") || [];
  const provider = aipParts[2]?.replace(/\^/g, " ") || "";

  const ail = segments.find((s) => s.startsWith("AIL|"));
  const ailParts = ail?.split("|") || [];
  const location = ailParts[2]?.replace(/\^/g, " ") || ailParts[3] || "";

  return {
    body: {
      scheduleId,
      appointmentDate: apptStart,
      appointmentEnd: apptEnd,
      duration: parseInt(duration, 10) || 30,
      durationUnits,
      patientId,
      patientName,
      provider,
      location,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
