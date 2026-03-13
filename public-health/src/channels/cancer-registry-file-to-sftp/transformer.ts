export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const raw = msg.body as string;
  const segments = raw.split("\r").filter(Boolean);

  // Add facility annotation segment (ZFA custom) for state registry
  const zfa = ["ZFA", "HOSPITAL", "FAC001", "CANCER_REGISTRY", new Date().toISOString()].join("|");
  const result = [segments[0], zfa, ...segments.slice(1)].join("\r");

  return { body: result };
}
