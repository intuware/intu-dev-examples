export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];

  const observations = segments
    .filter((s) => s.startsWith("OBX|"))
    .map((obx) => {
      const parts = obx.split("|");
      return {
        code: parts[3]?.split("^")[0] || "",
        name: parts[3]?.split("^")[1] || "",
        value: parts[5] || "",
        units: parts[6] || "",
        range: parts[7] || "",
        flag: parts[8] || "",
        status: parts[11] || "",
      };
    });

  return {
    body: {
      patientId: pidParts[3]?.split("^")[0] || "",
      patientName: pidParts[5] || "",
      results: observations,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
