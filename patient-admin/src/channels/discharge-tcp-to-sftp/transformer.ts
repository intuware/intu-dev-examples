export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);
  const mshParts = segments[0].split("|");

  // Annotate header with integration engine info
  mshParts[3] = "INTU";
  mshParts[4] = "ADT_GW";
  segments[0] = mshParts.join("|");

  return { body: segments.join("\r") };
}
