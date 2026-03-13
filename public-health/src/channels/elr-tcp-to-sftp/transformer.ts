export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  // Add ZLR custom segment with routing info for state lab reporting
  const zlr = [
    "ZLR",
    "STATE_LAB_REPORTING",
    ctx.messageId,
    new Date().toISOString(),
    ctx.channelId,
  ].join("|");

  // Insert ZLR after MSH
  const result = [segments[0], zlr, ...segments.slice(1)].join("\r");

  return { body: result };
}
