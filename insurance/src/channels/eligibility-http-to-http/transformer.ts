export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const data = msg.body as { segments?: Array<{ id: string; elements: string[] }>; raw?: string };
  const segments = data?.segments ?? [];
  const raw = (data?.raw ?? (typeof msg.body === "string" ? msg.body : "")) as string;

  const findSegment = (id: string) => segments.find((s: { id: string }) => s.id === id);
  const findAllSegments = (id: string) => segments.filter((s: { id: string }) => s.id === id);

  const nm1Il = findAllSegments("NM1").find((s: { elements: string[] }) => s.elements[0] === "IL");
  const subscriberId = nm1Il?.elements[8] ?? "";
  const subscriberName = nm1Il ? `${nm1Il.elements[2] || ""} ${nm1Il.elements[3] || ""}`.trim() : "";

  const eq = findSegment("EQ");
  const coverageType = eq?.elements[0] ?? "";

  const bht = findSegment("BHT");
  const traceId = bht?.elements[2] ?? "";
  const inquiryDate = bht?.elements[3] ?? "";

  return {
    body: {
      subscriberId,
      subscriberName,
      coverageType,
      traceId,
      inquiryDate,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
