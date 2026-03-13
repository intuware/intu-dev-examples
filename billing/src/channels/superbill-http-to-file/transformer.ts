interface SuperbillProcedure {
  cpt: string;
  description: string;
  charge: number;
  units: number;
}

interface SuperbillDiagnosis {
  code: string;
  description: string;
}

interface Superbill {
  patientId: string;
  patientName: string;
  dateOfService: string;
  provider: { npi: string; name: string };
  facility: { name: string; npi: string; address: string };
  diagnoses: SuperbillDiagnosis[];
  procedures: SuperbillProcedure[];
  insurance?: { payerId: string; memberId: string; groupNumber: string };
  totalCharge: number;
}

function escapeX12(s: string): string {
  return String(s || "").replace(/\*/g, "").replace(/~/g, "").substring(0, 80);
}

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const sb = msg.body as Superbill;
  const seg = (id: string, ...fields: string[]) =>
    id + "*" + fields.map((f) => escapeX12(String(f ?? ""))).join("*") + "~";

  const controlRef = ctx.messageId.replace(/-/g, "").substring(0, 9) || "000000001";
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const now = new Date().toISOString().slice(11, 19).replace(/:/g, "");

  const lines: string[] = [];

  // ISA
  lines.push(
    seg(
      "ISA",
      "00",
      "          ",
      "00",
      "          ",
      "ZZ",
      escapeX12(sb.facility?.npi || "9876543210").padEnd(15),
      "ZZ",
      escapeX12(sb.insurance?.payerId || "BCBS001").padEnd(15),
      today,
      now,
      "^",
      "00501",
      controlRef,
      "0",
      "P",
      ":"
    )
  );

  // GS
  lines.push(seg("GS", "HC", sb.facility?.npi || "9876543210", sb.insurance?.payerId || "BCBS001", today, now, controlRef, "X", "005010X222A1"));

  // ST
  lines.push(seg("ST", "837", "0001", "005010X222A1"));

  // BHT
  lines.push(seg("BHT", "0019", "00", controlRef, today, now, "CH"));

  // 1000A - Submitter
  lines.push(seg("HL", "1", "", "20", "1"));
  lines.push(seg("NM1", "41", "2", sb.facility?.name || "Springfield Family Medicine", "", "", "", "", "46", sb.facility?.npi || "9876543210"));
  lines.push(seg("PER", "IC", sb.facility?.name || "", "TE", "5551234567"));

  // 2000A - Billing Provider
  lines.push(seg("HL", "2", "1", "22", "0"));
  lines.push(seg("NM1", "85", "2", sb.facility?.name || "Springfield Family Medicine", "", "", "", "", "XX", sb.facility?.npi || "9876543210"));
  lines.push(seg("N3", (sb.facility?.address || "").split(",")[0] || "456 Medical Dr"));
  lines.push(seg("N4", "Springfield", "IL", "62701"));

  // 2000B - Subscriber (patient as self-pay or insurance)
  lines.push(seg("HL", "3", "2", "23", "0"));
  const nm1Il = sb.insurance
    ? seg("NM1", "IL", "1", sb.patientName?.split(" ").pop() || "Smith", sb.patientName?.split(" ")[0] || "John", "", "", "", "MI", sb.patientId || "PAT001")
    : seg("NM1", "QC", "1", sb.patientName?.split(" ").pop() || "Smith", sb.patientName?.split(" ")[0] || "John", "", "", "", "MI", sb.patientId || "PAT001");
  lines.push(nm1Il);
  if (sb.insurance) {
    lines.push(seg("N3", (sb.facility?.address || "").split(",")[0] || "456 Medical Dr"));
    lines.push(seg("N4", "Springfield", "IL", "62701"));
    lines.push(seg("REF", "18", sb.insurance.memberId || ""));
    lines.push(seg("REF", "1L", sb.insurance.groupNumber || ""));
  }

  // 2000C - Patient
  lines.push(seg("HL", "4", "3", "23", "1"));
  lines.push(seg("NM1", "QC", "1", sb.patientName?.split(" ").pop() || "Smith", sb.patientName?.split(" ")[0] || "John", "", "", "", "MI", sb.patientId || "PAT001"));
  lines.push(seg("DMG", "D8", sb.dateOfService?.replace(/-/g, "") || "20240115"));

  // 2000D - Claim
  lines.push(seg("HL", "5", "4", "22", "0"));
  lines.push(seg("NM1", "82", "1", sb.provider?.name?.split(" ").pop() || "Johnson", sb.provider?.name?.split(" ")[0] || "Robert", "", "", "", "XX", sb.provider?.npi || "1234567890"));

  const clmId = controlRef + "01";
  const totalCharge = sb.totalCharge ?? sb.procedures?.reduce((s, p) => s + (p.charge || 0) * (p.units || 1), 0) ?? 0;
  lines.push(seg("CLM", clmId, String(totalCharge.toFixed(2)), "", "11", "B", "1", "Y", "A", "Y"));

  // HI - Diagnosis
  const diagCodes = (sb.diagnoses || []).map((d) => d.code?.replace(".", "") || "").filter(Boolean);
  if (diagCodes.length > 0) {
    const hi = "HI" + "*BF*" + diagCodes.map((c) => ":" + c).join("") + "~";
    lines.push(hi);
  }

  // SV1 - Service lines
  (sb.procedures || []).forEach((proc, i) => {
    const charge = (proc.charge || 0) * (proc.units || 1);
    const sv1 = seg("SV1", "HC:" + (proc.cpt || ""), String(charge.toFixed(2)), "UN", "1", "", "");
    lines.push(sv1);
  });

  // SE
  const segCount = lines.length + 1;
  lines.push(seg("SE", String(segCount), "0001"));

  // GE
  lines.push(seg("GE", "1", controlRef));

  // IEA
  lines.push(seg("IEA", "1", controlRef));

  const x12 = lines.join("\r\n");
  return { body: x12 };
}
