type XmlNode = Record<string, unknown>;

function objToXml(node: XmlNode): string {
  if (!node || typeof node !== "object") return "";
  const tag = (node["_tag"] as string) || "node";
  const text = (node["_text"] as string) || "";
  const attrs: string[] = [];
  const children: string[] = [];

  for (const [k, v] of Object.entries(node)) {
    if (k === "_tag" || k === "_text") continue;
    if (k.startsWith("@")) attrs.push(`${k.slice(1)}="${escapeXml(String(v ?? ""))}"`);
    else if (Array.isArray(v)) {
      for (const item of v) {
        if (item && typeof item === "object") children.push(objToXml(item as XmlNode));
      }
    } else if (v && typeof v === "object") {
      children.push(objToXml(v as XmlNode));
    }
  }

  const attrStr = attrs.length ? " " + attrs.join(" ") : "";
  if (children.length === 0 && !text) return `<${tag}${attrStr}/>`;
  return `<${tag}${attrStr}>${escapeXml(text)}${children.join("")}</${tag}>`;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const body = msg.body;
  if (body === null || body === undefined) {
    throw new Error("Empty CCDA body");
  }

  let xml: string;
  if (typeof body === "string") {
    xml = body;
  } else {
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + objToXml(body as XmlNode);
  }

  const timestamp = new Date().toISOString();
  const comment = `<!-- Processed by intu channel ${ctx.channelId} at ${timestamp} -->\n`;
  const out = xml.startsWith("<?xml") ? xml.replace("<?xml", `${comment}<?xml`) : comment + xml;

  return { body: out };
}
