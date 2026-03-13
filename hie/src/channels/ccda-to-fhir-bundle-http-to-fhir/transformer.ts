type XmlNode = Record<string, unknown>;

function first<T>(v: T | T[] | undefined): T | undefined {
  if (v === undefined) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

function asArray<T>(v: T | T[] | undefined): T[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

function text(node: XmlNode | undefined): string {
  if (!node) return "";
  const t = node["_text"];
  return typeof t === "string" ? t.trim() : "";
}

function attr(node: XmlNode | undefined, name: string): string {
  if (!node) return "";
  const v = node["@" + name];
  return typeof v === "string" ? v : "";
}

export function transform(msg: IntuMessage, ctx: IntuContext): IntuMessage {
  const body = msg.body;
  if (body === null || body === undefined) {
    throw new Error("Empty CCDA body");
  }

  // Pipeline parses ccda as XML -> nested object. Handle both parsed object and raw string.
  let doc: XmlNode;
  if (typeof body === "string") {
    // Fallback: simple regex extraction for raw string (e.g. if inbound was raw)
    const patientId = body.match(/extension="([^"]+)"/)?.[1] || "UNKNOWN";
    const family = body.match(/<family[^>]*>([^<]*)<\/family>/i)?.[1]?.trim() || "";
    const given = body.match(/<given[^>]*>([^<]*)<\/given>/i)?.[1]?.trim() || "";
    const dobVal = body.match(/birthTime[^>]*value="([^"]+)"/)?.[1] || "";
    const dobFormatted =
      dobVal.length >= 8 ? `${dobVal.slice(0, 4)}-${dobVal.slice(4, 6)}-${dobVal.slice(6, 8)}` : null;
    const streetLine = body.match(/<streetAddressLine[^>]*>([^<]*)<\/streetAddressLine>/i)?.[1]?.trim() || "";
    const city = body.match(/<city[^>]*>([^<]*)<\/city>/i)?.[1]?.trim() || "";
    const state = body.match(/<state[^>]*>([^<]*)<\/state>/i)?.[1]?.trim() || "";
    const postal = body.match(/<postalCode[^>]*>([^<]*)<\/postalCode>/i)?.[1]?.trim() || "";
    const medications: Array<{ name: string; dose: string }> = [];
    const medMatch = body.match(/displayName="([^"]+)"[^>]*\/>[\s\S]*?doseQuantity value="([^"]+)" unit="([^"]+)"/);
    if (medMatch) medications.push({ name: medMatch[1], dose: `${medMatch[2]} ${medMatch[3]}`.trim() });
    const problems: Array<{ code: string; display: string }> = [];
    const probMatch = body.match(/value[^>]*code="([^"]+)" displayName="([^"]+)"/);
    if (probMatch) problems.push({ code: probMatch[1], display: probMatch[2] });
    const results: Array<{ code: string; display: string; value: string; unit: string; date: string }> = [];
    const resMatch = body.match(/code code="([^"]+)" displayName="([^"]+)"[\s\S]*?value[^>]*value="([^"]+)" unit="([^"]+)"[\s\S]*?effectiveTime[\s\S]*?value="([^"]+)"/);
    if (resMatch) results.push({ code: resMatch[1], display: resMatch[2], value: resMatch[3], unit: resMatch[4], date: resMatch[5] || "" });

    const patientResource = {
      resourceType: "Patient",
      id: patientId,
      identifier: [{ system: "urn:oid:2.16.840.1.113883.4.1", value: patientId }],
      name: [{ family: family || "Unknown", given: given ? [given] : [] }],
      birthDate: dobFormatted || undefined,
      address:
        streetLine || city || state || postal
          ? [{ line: streetLine ? [streetLine] : [], city, state, postalCode: postal, country: "USA" }]
          : undefined,
      meta: { source: ctx.messageId },
    };

    const entries: Array<{ fullUrl: string; resource: object; request: { method: string; url: string } }> = [];
    entries.push({ fullUrl: `urn:uuid:patient-${patientId}`, resource: patientResource, request: { method: "POST", url: "Patient" } });
    problems.forEach((p, i) =>
      entries.push({
        fullUrl: `urn:uuid:condition-${i}`,
        resource: {
          resourceType: "Condition",
          subject: { reference: `urn:uuid:patient-${patientId}` },
          code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: p.code || "unknown", display: p.display }] },
        },
        request: { method: "POST", url: "Condition" },
      })
    );
    medications.forEach((m, i) =>
      entries.push({
        fullUrl: `urn:uuid:med-${i}`,
        resource: {
          resourceType: "MedicationStatement",
          subject: { reference: `urn:uuid:patient-${patientId}` },
          medicationCodeableConcept: { text: m.dose ? `${m.name} ${m.dose}` : m.name },
        },
        request: { method: "POST", url: "MedicationStatement" },
      })
    );
    results.forEach((r, i) =>
      entries.push({
        fullUrl: `urn:uuid:obs-${i}`,
        resource: {
          resourceType: "Observation",
          subject: { reference: `urn:uuid:patient-${patientId}` },
          code: { coding: [{ system: "http://loinc.org", code: r.code || "unknown", display: r.display }] },
          effectiveDateTime: r.date ? `${r.date.slice(0, 4)}-${r.date.slice(4, 6)}-${r.date.slice(6, 8)}` : undefined,
          valueQuantity: r.value ? { value: parseFloat(r.value), unit: r.unit } : undefined,
        },
        request: { method: "POST", url: "Observation" },
      })
    );

    return { body: { resourceType: "Bundle", type: "transaction", entry: entries } };
  }

  doc = body as XmlNode;
  const recordTarget = first(doc["recordTarget"] as XmlNode | XmlNode[]);
  const patientRole = first(recordTarget?.["patientRole"] as XmlNode | XmlNode[]);
  const patient = first(patientRole?.["patient"] as XmlNode | XmlNode[]);
  const nameEl = first(patient?.["name"] as XmlNode | XmlNode[]);
  const given = text(first(nameEl?.["given"] as XmlNode | XmlNode[]));
  const family = text(first(nameEl?.["family"] as XmlNode | XmlNode[]));
  const btNode = first(patient?.["birthTime"] as XmlNode | XmlNode[]);
  const dobVal = attr(btNode as XmlNode, "value");
  const dobFormatted = dobVal.length >= 8 ? `${dobVal.slice(0, 4)}-${dobVal.slice(4, 6)}-${dobVal.slice(6, 8)}` : null;
  const addrEl = first(patientRole?.["addr"] as XmlNode | XmlNode[]);
  const addressLine = text(first(addrEl?.["streetAddressLine"] as XmlNode | XmlNode[]));
  const city = text(first(addrEl?.["city"] as XmlNode | XmlNode[]));
  const state = text(first(addrEl?.["state"] as XmlNode | XmlNode[]));
  const postal = text(first(addrEl?.["postalCode"] as XmlNode | XmlNode[]));
  const idEl = first(patientRole?.["id"] as XmlNode | XmlNode[]);
  const patientId = attr(idEl as XmlNode, "extension") || "UNKNOWN";

  const medications: Array<{ name: string; dose: string }> = [];
  const problems: Array<{ code: string; display: string }> = [];
  const results: Array<{ code: string; display: string; value: string; unit: string; date: string }> = [];

  const component = first(doc["component"] as XmlNode | XmlNode[]);
  const structuredBody = first(component?.["structuredBody"] as XmlNode | XmlNode[]);
  const sectionComponents = asArray(structuredBody?.["component"]);
  for (const comp of sectionComponents) {
    const compNode = comp as XmlNode;
    const sec = first(compNode?.["section"] as XmlNode | XmlNode[]) as XmlNode | undefined;
    if (!sec) continue;
    const secNode = sec as XmlNode;
    const codeEl = first(secNode["code"] as XmlNode | XmlNode[]);
    const codeAttr = attr(codeEl as XmlNode, "code");
    const titleEl = first(sec["title"] as XmlNode | XmlNode[]);
    const title = text(titleEl as XmlNode).toLowerCase();

    if (title.includes("medication") || codeAttr === "10160-0") {
      for (const e of asArray(sec["entry"])) {
        const entry = e as XmlNode;
        const subAdm = first(entry["substanceAdministration"] as XmlNode | XmlNode[]);
        const consumable = first(subAdm?.["consumable"] as XmlNode | XmlNode[]);
        const mfg = first(consumable?.["manufacturedProduct"] as XmlNode | XmlNode[]);
        const mat = first(mfg?.["manufacturedMaterial"] as XmlNode | XmlNode[]);
        const cd = first(mat?.["code"] as XmlNode | XmlNode[]);
        const name = attr(cd as XmlNode, "displayName") || text(cd as XmlNode) || "";
        const doseQty = first(subAdm?.["doseQuantity"] as XmlNode | XmlNode[]);
        const doseVal = attr(doseQty as XmlNode, "value");
        const doseUnit = attr(doseQty as XmlNode, "unit");
        const dose = [doseVal, doseUnit].filter(Boolean).join(" ");
        if (name) medications.push({ name, dose });
      }
    } else if (title.includes("problem") || codeAttr === "11450-4") {
      for (const e of asArray(sec["entry"])) {
        const entry = e as XmlNode;
        const act = first(entry["act"] as XmlNode | XmlNode[]);
        const ref = first(act?.["entryRelationship"] as XmlNode | XmlNode[]);
        const obs = first(ref?.["observation"] as XmlNode | XmlNode[]);
        const cd = first(act?.["code"] as XmlNode | XmlNode[]) || first(obs?.["value"] as XmlNode | XmlNode[]) || first(obs?.["code"] as XmlNode | XmlNode[]);
        const code = attr(cd as XmlNode, "code");
        const display = attr(cd as XmlNode, "displayName") || text(cd as XmlNode) || "";
        if (code || display) problems.push({ code, display });
      }
    } else if (title.includes("result") || codeAttr === "30954-2") {
      for (const e of asArray(sec["entry"])) {
        const entry = e as XmlNode;
        const org = first(entry["organizer"] as XmlNode | XmlNode[]);
        const compObs = first(org?.["component"] as XmlNode | XmlNode[]);
        const obs = first(compObs?.["observation"] as XmlNode | XmlNode[]) || first(entry["observation"] as XmlNode | XmlNode[]);
        const cd = first(obs?.["code"] as XmlNode | XmlNode[]);
        const val = first(obs?.["value"] as XmlNode | XmlNode[]);
        const effTime = first(obs?.["effectiveTime"] as XmlNode | XmlNode[]);
        const low = first(effTime?.["low"] as XmlNode | XmlNode[]);
        const code = attr(cd as XmlNode, "code");
        const display = attr(cd as XmlNode, "displayName") || text(cd as XmlNode) || "";
        const value = attr(val as XmlNode, "value");
        const unit = attr(val as XmlNode, "unit");
        const dateVal = attr(low as XmlNode, "value") || attr(effTime as XmlNode, "value");
        const dateFormatted = dateVal.length >= 8 ? `${dateVal.slice(0, 4)}-${dateVal.slice(4, 6)}-${dateVal.slice(6, 8)}` : "";
        if (code || display) results.push({ code, display, value, unit, date: dateFormatted });
      }
    }
  }

  const patientResource = {
    resourceType: "Patient",
    id: patientId,
    identifier: [{ system: "urn:oid:2.16.840.1.113883.4.1", value: patientId }],
    name: [{ family: family || "Unknown", given: given ? [given] : [] }],
    birthDate: dobFormatted || undefined,
    address:
      addressLine || city || state || postal
        ? [{ line: addressLine ? [addressLine] : [], city, state, postalCode: postal, country: "USA" }]
        : undefined,
    meta: { source: ctx.messageId },
  };

  const entries: Array<{ fullUrl: string; resource: object; request: { method: string; url: string } }> = [];
  entries.push({ fullUrl: `urn:uuid:patient-${patientId}`, resource: patientResource, request: { method: "POST", url: "Patient" } });
  problems.forEach((p, i) =>
    entries.push({
      fullUrl: `urn:uuid:condition-${i}`,
      resource: {
        resourceType: "Condition",
        subject: { reference: `urn:uuid:patient-${patientId}` },
        code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: p.code || "unknown", display: p.display }] },
      },
      request: { method: "POST", url: "Condition" },
    })
  );
  medications.forEach((m, i) =>
    entries.push({
      fullUrl: `urn:uuid:med-${i}`,
      resource: {
        resourceType: "MedicationStatement",
        subject: { reference: `urn:uuid:patient-${patientId}` },
        medicationCodeableConcept: { text: m.dose ? `${m.name} ${m.dose}` : m.name },
      },
      request: { method: "POST", url: "MedicationStatement" },
    })
  );
  results.forEach((r, i) =>
    entries.push({
      fullUrl: `urn:uuid:obs-${i}`,
      resource: {
        resourceType: "Observation",
        subject: { reference: `urn:uuid:patient-${patientId}` },
        code: { coding: [{ system: "http://loinc.org", code: r.code || "unknown", display: r.display }] },
        effectiveDateTime: r.date || undefined,
        valueQuantity: r.value ? { value: parseFloat(r.value), unit: r.unit } : undefined,
      },
      request: { method: "POST", url: "Observation" },
    })
  );

  return { body: { resourceType: "Bundle", type: "transaction", entry: entries } };
}
