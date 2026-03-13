export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const data = msg.body as { segments?: Array<{ id: string; elements: string[] }>; raw?: string };
  const segments = data?.segments ?? [];

  const findSegment = (id: string) => segments.find((s: { id: string }) => s.id === id);
  const findAllSegments = (id: string) => segments.filter((s: { id: string }) => s.id === id);

  const clm = findSegment("CLM");
  const claimId = clm?.elements[0] ?? "";
  const claimAmount = clm?.elements[1] ?? "";

  const nm1Il = findAllSegments("NM1").find((s: { elements: string[] }) => s.elements[0] === "IL");
  const patientId = nm1Il?.elements[8] ?? "";
  const patientName = nm1Il ? `${nm1Il.elements[2] || ""} ${nm1Il.elements[3] || ""}`.trim() : "";

  const hi = findSegment("HI");
  const diagnosisCodes = hi?.elements?.map((e: string) => e.split(":")[1] || e).filter(Boolean) ?? [];

  const sv1Segments = findAllSegments("SV1");
  const procedureCodes = sv1Segments.map((s: { elements: string[] }) => {
    const code = s.elements[0]?.split(":")[1] ?? s.elements[0] ?? "";
    const amount = s.elements[1] ?? "";
    return { code, amount };
  });

  const trn = findSegment("TRN");
  const refId = trn?.elements[2] ?? "";

  return {
    body: {
      claimId,
      claimAmount,
      patientId,
      patientName,
      diagnosisCodes,
      procedureCodes,
      refId,
      receivedAt: new Date().toISOString(),
      channelId: ctx.channelId,
    },
  };
}
