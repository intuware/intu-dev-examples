export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const records = msg.body as Record<string, string>[];
  return {
    body: {
      records,
      count: records.length,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
