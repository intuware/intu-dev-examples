const CRITICAL_FLAGS = ["HH", "LL", "H", "L"];

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const pid = segments.find((s) => s.startsWith("PID|"));
  const pidParts = pid?.split("|") || [];
  const patientName = pidParts[5] || "";
  const room = pidParts[11]?.split("^")[0] || "";

  const criticalValues = segments
    .filter((s) => s.startsWith("OBX|"))
    .map((obx) => {
      const parts = obx.split("|");
      const codeParts = (parts[3] || "").split("^");
      const flag = (parts[8] || "").trim();
      return {
        code: codeParts[0] || "",
        name: codeParts[1] || "",
        value: parts[5] || "",
        units: parts[6] || "",
        range: parts[7] || "",
        flag,
      };
    })
    .filter((v) => CRITICAL_FLAGS.includes(v.flag));

  const lines: string[] = [
    "CRITICAL DEVICE ALARM",
    "=====================",
    "",
    `Patient: ${patientName}`,
    `Room: ${room}`,
    "",
    "Critical values:",
    ...criticalValues.map(
      (v) =>
        `  - ${v.name}: ${v.value} ${v.units} [${v.flag}] (range: ${v.range})`
    ),
    "",
    `Received: ${new Date().toISOString()}`,
  ];

  return {
    body: lines.join("\n"),
  };
}
