export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const data = msg.body as { segments?: Array<{ id: string; elements: string[] }>; raw?: string };
  const segments = data?.segments ?? [];

  const findSegment = (id: string) => segments.find((s: { id: string }) => s.id === id);
  const findAllSegments = (id: string) => segments.filter((s: { id: string }) => s.id === id);

  const bht = findSegment("BHT");
  const authRefId = bht?.elements[2] ?? "";
  const requestDate = bht?.elements[3] ?? "";

  const nm1Il = findAllSegments("NM1").find((s: { elements: string[] }) => s.elements[0] === "IL");
  const patientId = nm1Il?.elements[8] ?? "";
  const patientName = nm1Il ? `${nm1Il.elements[2] || ""} ${nm1Il.elements[3] || ""}`.trim() : "";

  const um = findSegment("UM");
  const serviceType = um?.elements[0] ?? "";
  const certificationRequired = um?.elements[7] ?? "";

  const hi = findSegment("HI");
  const diagnosisCode = hi?.elements[0]?.split(":")[1] ?? "";

  const dtp = findSegment("DTP");
  const serviceDate = dtp?.elements[1] ?? "";

  const trn = findSegment("TRN");
  const traceId = trn?.elements[2] ?? "";

  return {
    body: {
      authRefId,
      requestDate,
      patientId,
      patientName,
      serviceType,
      certificationRequired,
      diagnosisCode,
      serviceDate,
      traceId,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
