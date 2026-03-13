export function validate(msg: IntuMessage): void {
  const raw = msg.body as string;
  if (!raw || typeof raw !== "string") {
    throw new Error("Message body must be a string");
  }
  if (!raw.startsWith("MSH|")) {
    throw new Error("Not a valid HL7v2 message: missing MSH segment");
  }
  const msh9 = raw.split("\r")[0]?.split("|")[8] || "";
  if (!msh9.startsWith("ORM^O01")) {
    throw new Error("Expected ORM^O01 message, got: " + msh9);
  }
  // Validate blood bank OBR: expect type and screen, crossmatch, or blood product order
  const obrSegments = raw.split("\r").filter((s) => s.startsWith("OBR|"));
  if (obrSegments.length === 0) {
    throw new Error("ORM^O01 must contain at least one OBR segment for blood bank order");
  }
}
