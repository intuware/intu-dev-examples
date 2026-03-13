export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];

  const rxd = segments.find((s) => s.startsWith("RXD|"));
  const rxdParts = rxd?.split("|") || [];

  const orc = segments.find((s) => s.startsWith("ORC|"));
  const orcParts = orc?.split("|") || [];

  const medication = rxdParts[2]?.split("^") || [];
  const medicationCode = medication[0] || "";
  const medicationName = medication[1] || medication[0] || "";
  const quantity = rxdParts[3] || "";
  const dispenseDate = orcParts[9] || rxdParts[9] || new Date().toISOString().slice(0, 10);

  return {
    body: {
      patientId: pidParts[3]?.split("^")[0] || "",
      medication: medicationName,
      medicationCode,
      quantity,
      dispenseDate,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
