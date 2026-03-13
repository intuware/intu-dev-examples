export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  // Validate VXU message - must start with VXU^V04
  const msh = segments.find((s) => s.startsWith("MSH|"));
  const mshParts = msh?.split("|") || [];
  const messageType = mshParts[8] || "";
  if (!messageType.startsWith("VXU^V04")) {
    throw new Error(`Expected VXU^V04 message, got ${messageType}`);
  }

  // Add facility identifier segment (ZFI custom) for IIS routing
  const zfi = ["ZFI", "HOSPITAL", "FAC001", "STATE_IIS"].join("|");
  const result = [segments[0], zfi, ...segments.slice(1)].join("\r");

  return { body: result };
}
