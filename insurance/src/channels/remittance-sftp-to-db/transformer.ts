export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const data = msg.body as { segments?: Array<{ id: string; elements: string[] }>; raw?: string };
  const segments = data?.segments ?? [];
  const raw = (data?.raw ?? "") as string;

  const findSegment = (id: string) => segments.find((s: { id: string }) => s.id === id);
  const findAllSegments = (id: string) => segments.filter((s: { id: string }) => s.id === id);

  const bpr = findSegment("BPR");
  const paymentDate = bpr?.elements[4] ?? "";
  const paymentAmount = bpr?.elements[2] ?? "0";

  const n1 = findAllSegments("N1").find((s: { elements: string[] }) => s.elements[0] === "PR");
  const payerId = n1?.elements[1] ?? "";
  const ref2u = findAllSegments("REF").find((s: { elements: string[] }) => s.elements[0] === "2U");
  const payerIdFromRef = ref2u?.elements[1] ?? payerId;

  const clp = findSegment("CLP");
  const claimId = clp?.elements[0] ?? "";
  const claimPaymentAmount = clp?.elements[3] ?? paymentAmount;

  const nm1Qc = findAllSegments("NM1").find((s: { elements: string[] }) => s.elements[0] === "QC");
  const patientId = nm1Qc?.elements[8] ?? clp?.elements[6] ?? "";

  const raw835Escaped = raw.replace(/'/g, "''");

  return {
    body: {
      claim_id: claimId,
      payment_amount: claimPaymentAmount,
      patient_id: patientId,
      payer_id: payerIdFromRef || payerId,
      payment_date: paymentDate,
      raw_835: raw835Escaped,
    },
  };
}
