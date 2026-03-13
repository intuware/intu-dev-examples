export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  const findSegment = (id: string) => segments.find((s) => s.startsWith(id + "|"));
  const parseSegment = (seg: string | undefined) => (seg ? seg.split("|") : []);

  const pid = findSegment("PID");
  const pv1 = findSegment("PV1");
  const ft1 = findSegment("FT1");

  const pidParts = parseSegment(pid);
  const pv1Parts = parseSegment(pv1);
  const ft1Parts = parseSegment(ft1);

  // PID-3: Patient Identifier List (first component)
  const patientId = (pidParts[3] || "").split("^")[0] || "";

  // PV1-7: Attending Doctor (first component is NPI)
  const providerId = (pv1Parts[7] || "").split("^")[0] || "";

  // FT1-2: Transaction ID (charge_id)
  const chargeId = ft1Parts[2] || "";
  // FT1-7: Transaction Code (e.g. 99213^Office Visit^CPT)
  const txCode = ft1Parts[7] || "";
  const procedureCode = txCode.split("^")[0] || "";
  const procedureDescFromCode = txCode.split("^")[1] || "";
  // FT1-8: Transaction Description
  const procedureDesc = ft1Parts[8] || procedureDescFromCode || "";
  // FT1-11: Transaction Amount - Extended
  const amount = ft1Parts[10] || "0";
  // FT1-4: Transaction Date
  const serviceDate = ft1Parts[4] || "";

  const rawDftEscaped = raw.replace(/'/g, "''");

  return {
    body: {
      charge_id: chargeId,
      patient_id: patientId,
      procedure_code: procedureCode,
      procedure_desc: procedureDesc,
      amount: amount,
      provider_id: providerId,
      service_date: serviceDate,
      raw_dft: rawDftEscaped,
    },
  };
}
