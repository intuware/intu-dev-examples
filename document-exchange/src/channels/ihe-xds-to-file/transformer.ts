type XmlNode = Record<string, unknown>;

function first<T>(v: T | T[] | undefined): T | undefined {
  if (v === undefined) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

function text(node: XmlNode | undefined): string {
  if (!node) return "";
  const t = node["_text"];
  return typeof t === "string" ? t.trim() : "";
}

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const body = msg.body;
  if (body === null || body === undefined) {
    throw new Error("Empty XDS request body");
  }

  // Handle raw string (e.g. if inbound was raw)
  if (typeof body === "string") {
    const match = body.match(/<DocumentContent[^>]*encoding="base64"[^>]*>([^<]+)<\/DocumentContent>/i)
      ?? body.match(/<DocumentContent[^>]*>([^<]+)<\/DocumentContent>/i);
    if (match) {
      try {
        const decoded = Buffer.from(match[1].trim(), "base64").toString("utf-8");
        return { body: decoded };
      } catch {
        return { body };
      }
    }
    return { body };
  }

  // Parsed XML object - extract DocumentContent (case-insensitive for flexibility)
  const doc = body as XmlNode;
  const docContent =
    first(doc["DocumentContent"] as XmlNode | XmlNode[]) ??
    first(doc["documentContent"] as XmlNode | XmlNode[]);
  const base64 = docContent ? text(docContent as XmlNode) : "";

  if (base64) {
    try {
      const decoded = Buffer.from(base64, "base64").toString("utf-8");
      return { body: decoded };
    } catch {
      // Fall through to raw body
    }
  }

  // Fallback: pass through original (e.g. full SOAP envelope as string)
  return { body: typeof body === "string" ? body : JSON.stringify(body) };
}
