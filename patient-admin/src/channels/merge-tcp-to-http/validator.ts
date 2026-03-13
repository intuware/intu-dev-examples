export function validate(msg: IntuMessage): void {
  const raw = msg.body as string;
  if (!raw || typeof raw !== "string") {
    throw new Error("Message body must be a string");
  }
  if (!raw.startsWith("MSH|")) {
    throw new Error("Not a valid HL7v2 message: missing MSH segment");
  }
  const msh9 = raw.split("\r")[0]?.split("|")[8] || "";
  if (!msh9.startsWith("ADT^A40")) {
    throw new Error("Expected ADT^A40 message, got: " + msh9);
  }
  if (!raw.includes("MRG|")) {
    throw new Error("ADT^A40 merge message must contain MRG segment");
  }
}
