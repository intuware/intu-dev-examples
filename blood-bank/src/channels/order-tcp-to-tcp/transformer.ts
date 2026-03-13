export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);
  const mshParts = segments[0].split("|");

  // Remap sending/receiving facility for the blood bank system
  mshParts[3] = "INTEGRATION_ENGINE";
  mshParts[4] = "INTU";
  segments[0] = mshParts.join("|");

  return { body: segments.join("\r") };
}
