export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  // Pass-through: route DICOM images between PACS without modification
  return { body: msg.body };
}
