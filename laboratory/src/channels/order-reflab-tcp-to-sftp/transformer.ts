export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);
  const mshParts = segments[0].split("|");

  // Update MSH receiving application/facility for the reference lab
  mshParts[4] = "REFLAB_SYSTEM";
  mshParts[5] = "QUEST_DIAGNOSTICS";
  segments[0] = mshParts.join("|");

  return { body: segments.join("\r") };
}
