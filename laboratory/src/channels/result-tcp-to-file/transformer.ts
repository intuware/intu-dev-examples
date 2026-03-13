export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  // Pass through the HL7v2 message as-is for archival
  return { body: msg.body };
}
