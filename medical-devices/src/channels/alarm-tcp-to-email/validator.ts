const CRITICAL_FLAGS = ["HH", "LL", "H", "L"];

export function validate(msg: IntuMessage): void {
  const raw = msg.body as string;
  if (!raw || typeof raw !== "string") {
    throw new Error("Message body must be a string");
  }
  if (!raw.startsWith("MSH|")) {
    throw new Error("Not a valid HL7v2 message: missing MSH segment");
  }
  const msh9 = raw.split("\r")[0]?.split("|")[8] || "";
  if (!msh9.startsWith("ORU^R01")) {
    throw new Error("Expected ORU^R01 message, got: " + msh9);
  }

  const segments = raw.split("\r").filter(Boolean);
  const obxSegments = segments.filter((s) => s.startsWith("OBX|"));
  const hasCritical = obxSegments.some((obx) => {
    const parts = obx.split("|");
    const flag = (parts[8] || "").trim();
    return CRITICAL_FLAGS.includes(flag);
  });

  if (!hasCritical) {
    throw new Error("No critical/abnormal OBX flags (HH, LL, H, L) - filtering out normal readings");
  }
}
