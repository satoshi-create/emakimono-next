const ODAI_TAG_RE = /<!--odai:([\s\S]*?)-->/;
const HUBS_TAG_RE = /<!--hubs:[\s\S]*?-->/g;
const HUBS_INLINE_RE = /\n?<!--hubs:([^>]*)-->/;

export function extractRelatedHubSlugs(rawDesc) {
  const raw = typeof rawDesc === "string" ? rawDesc : "";
  const match = raw.match(HUBS_INLINE_RE);
  if (!match) return [];
  return match[1]
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseBoardMeta(rawDesc) {
  const raw = typeof rawDesc === "string" ? rawDesc : "";
  let odai = null;
  const odaiMatch = raw.match(ODAI_TAG_RE);
  if (odaiMatch) {
    try {
      odai = JSON.parse(odaiMatch[1]);
    } catch {
      odai = null;
    }
  }
  const relatedHubSlugs = extractRelatedHubSlugs(raw);
  const cleanDescription = raw.replace(ODAI_TAG_RE, "").replace(HUBS_TAG_RE, "").trim();
  return { cleanDescription, odai, relatedHubSlugs };
}

export function serializeBoardDescription(desc, odai, relatedHubSlugs = []) {
  const base = (desc || "").trim();
  const payload = {
    prompt: (odai?.prompt || "").trim(),
    mode: odai?.mode || "coop",
    targetCount: Number(odai?.targetCount) || 0,
    onePerUser: odai?.onePerUser === true,
  };
  if (typeof odai?.sortOrder === "number" && Number.isFinite(odai.sortOrder)) {
    payload.sortOrder = odai.sortOrder;
  }
  const odaiTag = `<!--odai:${JSON.stringify(payload)}-->`;
  const slugs = (relatedHubSlugs || []).map((s) => String(s).trim()).filter(Boolean);
  const hubsTag = slugs.length > 0 ? `\n<!--hubs:${slugs.join(",")}-->` : "";
  if (!base) return `${odaiTag}${hubsTag}`;
  return `${base}\n${odaiTag}${hubsTag}`;
}