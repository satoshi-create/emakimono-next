import fs from "fs";
import path from "path";

import { parseScrollSlug } from "@/libs/dev/assertDevOnly";
import {
  classifyCommonLeaf,
  flattenLeafStrings,
  firstNonemptyString,
  getSceneTitleDesc,
  hasAnyNonempty,
  loadCommonJson,
  loadScrollTextScenes,
  resolveMetaFieldKeys,
} from "@/libs/dev/i18nCoverage";

export const I18N_BATCH_FORMAT_VERSION = 1;

const TARGET_SET = new Set(["common", "scrollMetadata", "scrollTexts", "staticData", "taxonomy"]);

const WRITE_ROOTS = [
  path.join(process.cwd(), "public", "locales"),
  path.join(process.cwd(), "src", "data", "scroll-metadata", "scrolls"),
  path.join(process.cwd(), "src", "data", "scroll-texts"),
  path.join(process.cwd(), "src", "data", "faq"),
  path.join(process.cwd(), "src", "data"),
].map((p) => path.resolve(p));

// =============================================================================
// Path safety & atomic JSON write
// =============================================================================

/**
 * @param {string} absolutePath
 * @returns {boolean}
 */
export function isPathUnderWriteAllowlist(absolutePath) {
  const resolved = path.resolve(absolutePath);
  return WRITE_ROOTS.some(
    (root) => resolved === root || resolved.startsWith(`${root}${path.sep}`)
  );
}

/**
 * @param {string} absolutePath
 * @returns {string | null}
 */
export function assertWritablePath(absolutePath) {
  const resolved = path.resolve(absolutePath);
  if (!isPathUnderWriteAllowlist(resolved)) return null;
  return resolved;
}

/**
 * @param {string} filePath
 * @returns {unknown | null}
 */
function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

/**
 * @param {string} filePath
 * @param {unknown} data
 */
export function atomicWriteJsonFile(filePath, data) {
  const safe = assertWritablePath(filePath);
  if (!safe) {
    throw new Error(`Write path not allowed: ${filePath}`);
  }
  const dir = path.dirname(safe);
  fs.mkdirSync(dir, { recursive: true });
  const serialized = `${JSON.stringify(data, null, 2)}\n`;
  const tmp = path.join(
    dir,
    `.${path.basename(safe)}.${process.pid}.${Date.now()}.tmp`
  );
  fs.writeFileSync(tmp, serialized, "utf8");
  JSON.parse(fs.readFileSync(tmp, "utf8"));
  const bak = `${safe}.bak`;
  if (fs.existsSync(safe)) {
    fs.copyFileSync(safe, bak);
  }
  fs.renameSync(tmp, safe);
}

function commonJsonPath(locale) {
  return path.join(process.cwd(), "public", "locales", locale, "common.json");
}

function scrollMetadataPath(titleen) {
  const slug = parseScrollSlug(titleen);
  if (!slug) return null;
  return path.join(
    process.cwd(),
    "src",
    "data",
    "scroll-metadata",
    "scrolls",
    `${slug}.json`
  );
}

function scrollTextPath(titleen) {
  const slug = parseScrollSlug(titleen);
  if (!slug) return null;
  return path.join(process.cwd(), "src", "data", "scroll-texts", `${slug}.json`);
}

function primaryMetaKey(locale, kind) {
  const keys = resolveMetaFieldKeys(locale, kind);
  return keys[0] ?? null;
}

function localeFieldMap(obj, locale, kind) {
  const keys = resolveMetaFieldKeys(locale, kind);
  const out = {};
  if (!obj || typeof obj !== "object") return out;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const v = obj[key];
      if (typeof v === "string") out[key] = v;
    }
  }
  return out;
}

function spotNeedsLocale(spot, locale) {
  const keys = resolveMetaFieldKeys(locale, "spot");
  return !hasAnyNonempty(spot, keys);
}

function metaRootNeedsLocale(meta, locale) {
  const titleKeys = resolveMetaFieldKeys(locale, "title");
  const descKeys = resolveMetaFieldKeys(locale, "desc");
  const hasTitle = Boolean(firstNonemptyString(meta, titleKeys));
  const hasDesc = hasAnyNonempty(meta, descKeys);
  return !hasTitle || !hasDesc;
}

function resolveSceneTextFieldKey(locale, base) {
  if (locale === "ja") return base;
  if (locale === "en") return `${base}en`;
  if (locale === "zh-Hans") return `${base}_zh`;
  return `${base}_${locale}`;
}

function sceneNeedsLocale(scene, locale) {
  const { title, desc } = getSceneTitleDesc(scene, locale);
  if (!title || !desc) return true;
  if (locale !== "ja") {
    const hasSrcGendaibun = typeof scene.gendaibun === "string" && scene.gendaibun.trim() !== "";
    if (hasSrcGendaibun) {
      const gKey = resolveSceneTextFieldKey(locale, "gendaibun");
      if (typeof scene[gKey] !== "string" || scene[gKey].trim() === "") return true;
    }
    const hasSrcKobun = typeof scene.kobun === "string" && scene.kobun.trim() !== "";
    if (hasSrcKobun) {
      const kKey = resolveSceneTextFieldKey(locale, "kobun");
      if (typeof scene[kKey] !== "string" || scene[kKey].trim() === "") return true;
    }
  }
  return false;
}

// =============================================================================
// common.json flat ↔ nested
// =============================================================================

function setLeafOnObject(root, leafPath, value) {
  const tokens = [];
  const re = /([^.\[\]]+)|\[(\d+)\]/g;
  let m;
  while ((m = re.exec(leafPath)) !== null) {
    tokens.push(m[1] !== undefined ? m[1] : Number(m[2]));
  }
  let cur = root;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    const isLast = i === tokens.length - 1;
    if (isLast) {
      cur[t] = value;
      return;
    }
    const next = tokens[i + 1];
    const nextIsIndex = typeof next === "number";
    if (cur[t] === undefined || cur[t] === null) {
      cur[t] = nextIsIndex ? [] : {};
    }
    cur = cur[t];
  }
}

/**
 * @param {Record<string, string>} flat
 */
function unflattenLeaves(flat) {
  const root = {};
  for (const [key, value] of Object.entries(flat)) {
    setLeafOnObject(root, key, value);
  }
  return root;
}

function deepMergeObjects(target, source) {
  if (
    !source ||
    typeof source !== "object" ||
    Array.isArray(source) ||
    !target ||
    typeof target !== "object" ||
    Array.isArray(target)
  ) {
    return source;
  }
  const out = { ...target };
  for (const key of Object.keys(source)) {
    const srcVal = source[key];
    const tgtVal = out[key];
    if (
      srcVal &&
      typeof srcVal === "object" &&
      !Array.isArray(srcVal) &&
      tgtVal &&
      typeof tgtVal === "object" &&
      !Array.isArray(tgtVal)
    ) {
      out[key] = deepMergeObjects(tgtVal, srcVal);
    } else {
      out[key] = srcVal;
    }
  }
  return out;
}


function hubCap(locale) {
  return locale.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
}

function staticFaqPath() {
  return path.join(process.cwd(), "src", "data", "faq", "emakiFaq.js");
}

function staticHubPath() {
  return path.join(process.cwd(), "src", "data", "hubPages.ts");
}

function staticTimelinePath() {
  return path.join(process.cwd(), "src", "data", "chronology", "emakiTimelineSimple.js");
}

function replaceJsObjectEntry(source, constName, locale, newValueObj) {
  const marker = `const ${constName} = {`;
  const start = source.indexOf(marker);
  if (start < 0) return source;
  const bodyStart = start + marker.length;
  const keyLit = locale.includes("-") ? `"${locale}"` : locale;
  const keyRe = new RegExp(`(^|\n)(\s*)(?:"${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"|${locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\s*:\s*`, "m");
  const m = keyRe.exec(source.slice(bodyStart));
  const serialized = JSON.stringify(newValueObj, null, 2).split("\n").map((l, idx) => idx === 0 ? l : "  " + l).join("\n");
  if (!m) {
    let depth = 1, i = bodyStart;
    for (; i < source.length && depth > 0; i++) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}") depth--;
    }
    const closePos = i - 1;
    return source.slice(0, closePos) + `\n  ${keyLit}: ${serialized},\n` + source.slice(closePos);
  }
  const valStart = bodyStart + m.index + m[0].length;
  const open = source[valStart];
  const close = open === "{" ? "}" : "]";
  let depth = 0, i = valStart;
  for (; i < source.length; i++) {
    if (source[i] === open) depth++;
    else if (source[i] === close) {
      depth--;
      if (depth === 0) { i++; break; }
    }
  }
  return source.slice(0, valStart) + serialized + source.slice(i);
}

function upsertHubLocaleFields(source, slug, titleKey, titleVal, descKey, descVal) {
  const slugMarker = "slug: " + JSON.stringify(slug);
  const idx = source.indexOf(slugMarker);
  if (idx < 0) return { text: source, changed: false, added: 0, updated: 0 };
  const nextBrace = source.indexOf("  },", idx);
  if (nextBrace < 0) return { text: source, changed: false, added: 0, updated: 0 };
  let block = source.slice(idx, nextBrace);
  let added = 0, updated = 0;

  const applyProp = (prop, val) => {
    if (typeof val !== "string" || !val.trim()) return;
    const lit = JSON.stringify(val);
    const keyIdx = block.indexOf(prop + ":");
    if (keyIdx >= 0) {
      const colonIdx = keyIdx + prop.length + 1;
      const q1 = block.indexOf("\"", colonIdx);
      let q2 = q1 + 1;
      while (q2 < block.length) {
        if (block[q2] === "\\") { q2 += 2; continue; }
        if (block[q2] === "\"") break;
        q2++;
      }
      const prevLit = block.slice(q1, q2 + 1);
      if (prevLit !== lit) {
        block = block.slice(0, q1) + lit + block.slice(q2 + 1);
        updated++;
      }
    } else {
      const anchor = block.includes("descriptionEs:") ? "descriptionEs:" : "descriptionEn:";
      const aIdx = block.indexOf(anchor);
      if (aIdx >= 0) {
        const afterVal = block.indexOf(",\n", aIdx);
        const insertAt = afterVal >= 0 ? afterVal + 2 : block.indexOf("\n", aIdx) + 1;
        block = block.slice(0, insertAt) + "    " + prop + ": " + lit + ",\n" + block.slice(insertAt);
        added++;
      }
    }
  };

  applyProp(titleKey, titleVal);
  applyProp(descKey, descVal);
  if (added === 0 && updated === 0) return { text: source, changed: false, added: 0, updated: 0 };
  return { text: source.slice(0, idx) + block + source.slice(nextBrace), changed: true, added, updated };
}

// =============================================================================
// Export
// =============================================================================

/**
 * @param {unknown} raw
 * @returns {Set<string>}
 */
export function parseTargetSet(raw) {
  if (raw == null || raw === "") {
    return new Set(TARGET_SET);
  }
  const parts = String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const out = new Set();
  for (const p of parts) {
    if (TARGET_SET.has(p)) out.add(p);
  }
  return out.size > 0 ? out : new Set(TARGET_SET);
}

/**
 * @param {{ locale: string, targets: Set<string>, mode: "missing" | "all" }} opts
 */
export async function buildI18nExportPackage({ locale, targets, mode }) {
  const exportedAt = new Date().toISOString();
  /** @type {{ common?: object, scrollMetadata?: object, scrollTexts?: object }} */
  const payload = {};

  if (targets.has("common")) {
    const enFlat = flattenLeafStrings(loadCommonJson("en"));
    const locFlat = flattenLeafStrings(loadCommonJson(locale));
    /** @type {Record<string, { status: string, reference?: string, value?: string }>} */
    const keys = {};
    for (const key of Object.keys(enFlat)) {
      const enVal = enFlat[key];
      const locVal = locFlat[key];
      const status = classifyCommonLeaf(locale, key, enVal, locVal);
      if (mode === "missing" && status === "ok") continue;
      keys[key] = {
        status,
        reference: typeof enVal === "string" ? enVal : undefined,
        value: typeof locVal === "string" ? locVal : undefined,
      };
    }
    payload.common = { keyCount: Object.keys(keys).length, keys };
  }

  if (targets.has("scrollMetadata") || targets.has("scrollTexts")) {
    const { loadEmakiMetadataFresh } = await import(
      "@/data/scroll-metadata/loadFresh"
    );
    const list = loadEmakiMetadataFresh();

    if (targets.has("scrollMetadata")) {
      /** @type {Record<string, unknown>} */
      const works = {};
      const titleKey = primaryMetaKey(locale, "title");
      const descKey = primaryMetaKey(locale, "desc");
      const spotKey = primaryMetaKey(locale, "spot");

      for (const meta of list) {
        const titleen = meta.titleen;
        if (!titleen) continue;
        const includeAll = mode === "all";
        const needsRoot = includeAll || metaRootNeedsLocale(meta, locale);

        /** @type {Record<string, string>} */
        const rootFields = {};
        if (titleKey) {
          const cur =
            typeof meta[titleKey] === "string" ? meta[titleKey] : "";
          if (includeAll || !firstNonemptyString(meta, resolveMetaFieldKeys(locale, "title"))) {
            rootFields[titleKey] = cur;
          }
        }
        if (descKey) {
          const cur = typeof meta[descKey] === "string" ? meta[descKey] : "";
          if (
            includeAll ||
            !hasAnyNonempty(meta, resolveMetaFieldKeys(locale, "desc"))
          ) {
            rootFields[descKey] = cur;
          }
        }

        /** @type {object[]} */
        const spots = [];
        const emakis = Array.isArray(meta.emakis) ? meta.emakis : [];
        emakis.forEach((emaki, emakiIndex) => {
          if (!Array.isArray(emaki?.spots)) return;
          emaki.spots.forEach((spot, spotIndex) => {
            if (!includeAll && !spotNeedsLocale(spot, locale)) return;
            if (!spot?.id) return;
            const fields = spotKey
              ? { [spotKey]: typeof spot[spotKey] === "string" ? spot[spotKey] : "" }
              : localeFieldMap(spot, locale, "spot");
            spots.push({
              emakiIndex,
              spotIndex,
              id: spot.id,
              fields,
            });
          });
        });

        if (!needsRoot && spots.length === 0 && !includeAll) continue;
        if (
          includeAll &&
          Object.keys(rootFields).length === 0 &&
          spots.length === 0
        ) {
          continue;
        }

        works[titleen] = {
          titleen,
          rootFields,
          spots,
        };
      }
      payload.scrollMetadata = { workCount: Object.keys(works).length, works };
    }

    if (targets.has("scrollTexts")) {
      /** @type {Record<string, unknown>} */
      const works = {};
      const titleKey = primaryMetaKey(locale, "title");
      const descKey = primaryMetaKey(locale, "desc");
      const gendaibunKey = resolveSceneTextFieldKey(locale, "gendaibun");
      const kobunKey = resolveSceneTextFieldKey(locale, "kobun");

      for (const meta of list) {
        const titleen = meta.titleen;
        if (!titleen) continue;
        const { scenes, fileFound } = loadScrollTextScenes(titleen);
        if (!fileFound || scenes.length === 0) continue;

        const includeAll = mode === "all";
        /** @type {object[]} */
        const chapterRows = [];
        for (const scene of scenes) {
          if (!includeAll && !sceneNeedsLocale(scene, locale)) continue;
          const chapter =
            scene.chapter != null ? String(scene.chapter) : "";
          /** @type {Record<string, string>} */
          const fields = {};
          if (titleKey) {
            fields[titleKey] =
              typeof scene[titleKey] === "string" ? scene[titleKey] : "";
          }
          if (descKey) {
            fields[descKey] =
              typeof scene[descKey] === "string" ? scene[descKey] : "";
          }
          const hasSrcGendaibun =
            typeof scene.gendaibun === "string" && scene.gendaibun.trim() !== "";
          if (hasSrcGendaibun || (typeof scene[gendaibunKey] === "string" && scene[gendaibunKey] !== "")) {
            fields[gendaibunKey] =
              typeof scene[gendaibunKey] === "string" ? scene[gendaibunKey] : "";
          }
          const hasSrcKobun =
            typeof scene.kobun === "string" && scene.kobun.trim() !== "";
          if (hasSrcKobun || (typeof scene[kobunKey] === "string" && scene[kobunKey] !== "")) {
            fields[kobunKey] =
              typeof scene[kobunKey] === "string" ? scene[kobunKey] : "";
          }
          chapterRows.push({ chapter, fields });
        }

        if (chapterRows.length === 0 && !includeAll) continue;
        if (chapterRows.length === 0) continue;

        works[titleen] = { titleen, scenes: chapterRows };
      }
      payload.scrollTexts = { workCount: Object.keys(works).length, works };
    }
  }


  if (targets.has("taxonomy")) {
const { loadEmakiMetadataFresh } = await import("@/data/scroll-metadata/loadFresh");
const list = loadEmakiMetadataFresh();
const categories = ["era", "author", "type", "sourceImage", "keyword"];
const taxonomy = {};
for (const cat of categories) {
  const targetKey = primaryMetaKey(locale, cat);
  const enKey = primaryMetaKey("en", cat);
  const items = {};
  for (const meta of list) {
    if (cat === "keyword") {
      for (const kw of Array.isArray(meta.keyword) ? meta.keyword : []) {
        if (!kw?.name) continue;
        const cur = typeof kw[targetKey] === "string" ? kw[targetKey] : "";
        if (mode === "missing" && cur.trim()) continue;
        if (!items[kw.name]) {
          items[kw.name] = { referenceJa: kw.name, referenceEn: kw[enKey] || kw.id || "", value: cur };
        }
      }
    } else {
      const jaVal = meta[cat];
      if (!jaVal) continue;
      const cur = typeof meta[targetKey] === "string" ? meta[targetKey] : "";
      if (mode === "missing" && cur.trim()) continue;
      if (!items[jaVal]) {
        items[jaVal] = { referenceJa: jaVal, referenceEn: meta[enKey] || "", value: cur };
      }
    }
  }
  taxonomy[cat] = { targetKey, count: Object.keys(items).length, items };
}
payload.taxonomy = taxonomy;
}

if (targets.has("staticData")) {
    const { getFaqMeta, getGuideSections, getFaqItems } = await import("@/data/faq/emakiFaq");
    const { HUB_PAGES } = await import("@/data/hubPages");
    const { TIMELINE_SIMPLE_BY_LOCALE } = await import("@/data/chronology/emakiTimelineSimple");
    const cap = hubCap(locale);
    const titleKey = `title${cap}`;
    const descKey = `description${cap}`;

    const enMeta = getFaqMeta("en");
    const locMeta = getFaqMeta(locale);
    const enGuides = getGuideSections("en");
    const locGuides = getGuideSections(locale);
    const enFaq = getFaqItems("en");
    const locFaq = getFaqItems(locale);

    const hubs = {};
    for (const h of HUB_PAGES) {
      const curTitle = typeof h[titleKey] === "string" ? h[titleKey] : "";
      const curDesc = typeof h[descKey] === "string" ? h[descKey] : "";
      if (mode === "missing" && curTitle && curDesc) continue;
      hubs[h.slug] = {
        slug: h.slug,
        referenceTitle: h.titleEn || h.titleJa,
        referenceDescription: h.descriptionEn || h.descriptionJa,
        [titleKey]: curTitle,
        [descKey]: curDesc,
      };
    }

    payload.staticData = {
      faq: {
        meta: { reference: enMeta, value: locMeta },
        guideSections: { reference: enGuides, value: locGuides },
        faqItems: { reference: enFaq, value: locFaq },
      },
      hubs: {
        titleField: titleKey,
        descriptionField: descKey,
        hubCount: Object.keys(hubs).length,
        items: hubs,
      },
      timeline: {
        reference: TIMELINE_SIMPLE_BY_LOCALE.en || TIMELINE_SIMPLE_BY_LOCALE.ja || [],
        value: TIMELINE_SIMPLE_BY_LOCALE[locale] || [],
      },
    };
  }

  return {
    formatVersion: I18N_BATCH_FORMAT_VERSION,
    locale,
    exportedAt,
    mode,
    targets: payload,
  };
}

// =============================================================================
// Import
// =============================================================================

function emptyStats() {
  return { added: 0, updated: 0, skipped: 0 };
}

/**
 * @param {unknown} body
 * @returns {{ ok: true, pkg: object } | { ok: false, error: string }}
 */
export function validateImportPackage(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid JSON body" };
  }
  const pkg = /** @type {Record<string, unknown>} */ (body);
  if (pkg.formatVersion !== I18N_BATCH_FORMAT_VERSION) {
    return { ok: false, error: "Unsupported formatVersion" };
  }
  if (typeof pkg.locale !== "string" || !pkg.locale.trim()) {
    return { ok: false, error: "locale is required on package" };
  }
  const data = pkg.targets;
  if (!data || typeof data !== "object") {
    return { ok: false, error: "targets is required" };
  }
  const hasBlock =
    data.common != null ||
    data.scrollMetadata != null ||
    data.scrollTexts != null ||
    data.staticData != null ||
    data.taxonomy != null;
  if (!hasBlock) {
    return { ok: false, error: "targets must include at least one surface" };
  }
  return { ok: true, pkg };
}

/**
 * @param {{ pkg: object, dryRun: boolean }} opts
 */
export function applyI18nImportPackage({ pkg, dryRun }) {
  const locale = /** @type {string} */ (pkg.locale);
  const data = /** @type {Record<string, unknown>} */ (pkg.targets);

  const result = {
    dryRun,
    locale,
    stats: {
      common: emptyStats(),
      scrollMetadata: emptyStats(),
      scrollTexts: emptyStats(),
      staticData: emptyStats(),
      taxonomy: emptyStats(),
    },
    warnings: /** @type {string[]} */ ([]),
  };

  const commonBlock = data.common;
  if (commonBlock && typeof commonBlock === "object") {
    const keysObj =
      /** @type {Record<string, unknown>} */ (commonBlock).keys ??
      commonBlock;
    const flat = /** @type {Record<string, string>} */ ({});
    if (keysObj && typeof keysObj === "object") {
      for (const [key, val] of Object.entries(
        /** @type {Record<string, unknown>} */ (keysObj)
      )) {
        if (typeof val === "string") {
          if (val.trim() === "") {
            result.stats.common.skipped += 1;
            continue;
          }
          flat[key] = val.trim();
          continue;
        }
        if (val && typeof val === "object" && "value" in val) {
          const v = /** @type {{ value?: unknown }} */ (val).value;
          if (typeof v !== "string" || v.trim() === "") {
            result.stats.common.skipped += 1;
            continue;
          }
          flat[key] = v.trim();
        }
      }
    }

    const filePath = commonJsonPath(locale);
    if (!assertWritablePath(filePath)) {
      result.warnings.push(`common: path not allowed for locale ${locale}`);
    } else {
      const existing =
        readJsonFile(filePath) ?? loadCommonJson(locale) ?? {};
      const locFlat = flattenLeafStrings(existing);
      let added = 0;
      let updated = 0;
      let skipped = result.stats.common.skipped;
      for (const [key, value] of Object.entries(flat)) {
        if (!(key in locFlat)) added += 1;
        else if (locFlat[key] !== value) updated += 1;
        else skipped += 1;
      }
      result.stats.common = { added, updated, skipped };
      if (!dryRun && (added > 0 || updated > 0)) {
        const merged = deepMergeObjects(
          existing,
          unflattenLeaves(flat)
        );
        atomicWriteJsonFile(filePath, merged);
      }
    }
  }

  const metaBlock = data.scrollMetadata;
  if (metaBlock && typeof metaBlock === "object") {
    const works =
      /** @type {Record<string, unknown>} */ (metaBlock).works ?? metaBlock;
    if (works && typeof works === "object") {
      for (const [titleen, workRaw] of Object.entries(
        /** @type {Record<string, unknown>} */ (works)
      )) {
        const filePath = scrollMetadataPath(titleen);
        if (!filePath || !assertWritablePath(filePath)) {
          result.warnings.push(`scrollMetadata: invalid or denied path for ${titleen}`);
          result.stats.scrollMetadata.skipped += 1;
          continue;
        }
        if (!fs.existsSync(filePath)) {
          result.warnings.push(`scrollMetadata: file not found ${titleen}`);
          result.stats.scrollMetadata.skipped += 1;
          continue;
        }
        const work = /** @type {Record<string, unknown>} */ (workRaw);
        const meta = readJsonFile(filePath);
        if (!meta || typeof meta !== "object") {
          result.warnings.push(`scrollMetadata: parse failed ${titleen}`);
          result.stats.scrollMetadata.skipped += 1;
          continue;
        }

        let touched = false;
        const rootFields = work.rootFields;
        if (rootFields && typeof rootFields === "object") {
          for (const [k, v] of Object.entries(
            /** @type {Record<string, unknown>} */ (rootFields)
          )) {
            if (typeof v !== "string" || v.trim() === "") {
              result.stats.scrollMetadata.skipped += 1;
              continue;
            }
            const prev = meta[k];
            if (prev === undefined) result.stats.scrollMetadata.added += 1;
            else if (prev !== v) result.stats.scrollMetadata.updated += 1;
            else {
              result.stats.scrollMetadata.skipped += 1;
              continue;
            }
            meta[k] = v;
            touched = true;
          }
        }

        const spots = work.spots;
        const emakis = Array.isArray(meta.emakis) ? meta.emakis : [];
        if (Array.isArray(spots)) {
          for (const spotUpd of spots) {
            if (!spotUpd || typeof spotUpd !== "object") {
              result.stats.scrollMetadata.skipped += 1;
              continue;
            }
            const emakiIndex = spotUpd.emakiIndex;
            const spotIndex = spotUpd.spotIndex;
            const id = spotUpd.id;
            const fields = spotUpd.fields;
            const emaki = emakis[emakiIndex];
            const spotArr = emaki?.spots;
            if (
              !emaki ||
              !Array.isArray(spotArr) ||
              !spotArr[spotIndex] ||
              spotArr[spotIndex].id !== id
            ) {
              result.warnings.push(
                `scrollMetadata: spot mismatch ${titleen} emaki=${emakiIndex} spot=${spotIndex} id=${id}`
              );
              result.stats.scrollMetadata.skipped += 1;
              continue;
            }
            if (!fields || typeof fields !== "object") {
              result.stats.scrollMetadata.skipped += 1;
              continue;
            }
            for (const [fk, fv] of Object.entries(
              /** @type {Record<string, unknown>} */ (fields)
            )) {
              if (typeof fv !== "string" || fv.trim() === "") {
                result.stats.scrollMetadata.skipped += 1;
                continue;
              }
              const prev = spotArr[spotIndex][fk];
              if (prev === undefined) result.stats.scrollMetadata.added += 1;
              else if (prev !== fv) result.stats.scrollMetadata.updated += 1;
              else {
                result.stats.scrollMetadata.skipped += 1;
                continue;
              }
              spotArr[spotIndex][fk] = fv;
              touched = true;
            }
          }
        }

        if (touched && !dryRun) {
          atomicWriteJsonFile(filePath, meta);
        }
      }
    }
  }

  const textsBlock = data.scrollTexts;
  if (textsBlock && typeof textsBlock === "object") {
    const works =
      /** @type {Record<string, unknown>} */ (textsBlock).works ?? textsBlock;
    if (works && typeof works === "object") {
      for (const [titleen, workRaw] of Object.entries(
        /** @type {Record<string, unknown>} */ (works)
      )) {
        const filePath = scrollTextPath(titleen);
        if (!filePath || !assertWritablePath(filePath)) {
          result.warnings.push(`scrollTexts: invalid or denied path for ${titleen}`);
          result.stats.scrollTexts.skipped += 1;
          continue;
        }
        if (!fs.existsSync(filePath)) {
          result.warnings.push(`scrollTexts: file not found ${titleen}`);
          result.stats.scrollTexts.skipped += 1;
          continue;
        }
        const work = /** @type {Record<string, unknown>} */ (workRaw);
        const scenes = readJsonFile(filePath);
        if (!Array.isArray(scenes)) {
          result.warnings.push(`scrollTexts: parse failed ${titleen}`);
          result.stats.scrollTexts.skipped += 1;
          continue;
        }

        const updates = work.scenes;
        if (!Array.isArray(updates)) continue;

        let touched = false;
        for (const row of updates) {
          if (!row || typeof row !== "object") {
            result.stats.scrollTexts.skipped += 1;
            continue;
          }
          const chapter =
            row.chapter != null ? String(row.chapter) : "";
          const fields = row.fields;
          const idx = scenes.findIndex(
            (s) => s && String(s.chapter) === chapter
          );
          if (idx < 0) {
            result.warnings.push(
              `scrollTexts: chapter not found ${titleen} chapter=${chapter}`
            );
            result.stats.scrollTexts.skipped += 1;
            continue;
          }
          if (!fields || typeof fields !== "object") {
            result.stats.scrollTexts.skipped += 1;
            continue;
          }
          for (const [fk, fv] of Object.entries(
            /** @type {Record<string, unknown>} */ (fields)
          )) {
            if (typeof fv !== "string" || fv.trim() === "") {
              result.stats.scrollTexts.skipped += 1;
              continue;
            }
            const prev = scenes[idx][fk];
            if (prev === undefined) result.stats.scrollTexts.added += 1;
            else if (prev !== fv) result.stats.scrollTexts.updated += 1;
            else {
              result.stats.scrollTexts.skipped += 1;
              continue;
            }
            scenes[idx][fk] = fv;
            touched = true;
          }
        }

        if (touched && !dryRun) {
          atomicWriteJsonFile(filePath, scenes);
        }
      }
    }
  }


  const taxBlock = data.taxonomy;
if (taxBlock && typeof taxBlock === "object") {
const scrollsDir = path.join(process.cwd(), "src", "data", "scroll-metadata", "scrolls");
const files = fs.existsSync(scrollsDir)
  ? fs.readdirSync(scrollsDir).filter((fn) => fn.endsWith(".json") && !fn.endsWith(".bak") && fn !== "_order.json")
  : [];
const dictByCat = {};
for (const cat of ["era", "author", "type", "sourceImage", "keyword"]) {
  const entry = taxBlock[cat];
  const items = entry?.items ?? entry;
  if (!items || typeof items !== "object") continue;
  const targetKey = entry?.targetKey || primaryMetaKey(locale, cat);
  const map = new Map();
  for (const [jaKey, row] of Object.entries(items)) {
    const val = typeof row === "string" ? row : row?.value;
    if (typeof val === "string" && val.trim()) map.set(jaKey, val.trim());
  }
  if (map.size > 0 && targetKey) dictByCat[cat] = { targetKey, map };
}
for (const fn of files) {
  const fp = path.join(scrollsDir, fn);
  const meta = readJsonFile(fp);
  if (!meta || typeof meta !== "object") continue;
  let touched = false;
  for (const cat of ["era", "author", "type", "sourceImage"]) {
    const cfg = dictByCat[cat];
    if (!cfg || !meta[cat] || !cfg.map.has(meta[cat])) continue;
    const nextVal = cfg.map.get(meta[cat]);
    const prev = meta[cfg.targetKey];
    if (prev === undefined) result.stats.taxonomy.added += 1;
    else if (prev !== nextVal) result.stats.taxonomy.updated += 1;
    else { result.stats.taxonomy.skipped += 1; continue; }
    meta[cfg.targetKey] = nextVal;
    touched = true;
  }
  if (dictByCat.keyword && Array.isArray(meta.keyword)) {
    const { targetKey, map } = dictByCat.keyword;
    for (const kw of meta.keyword) {
      if (!kw?.name || !map.has(kw.name)) continue;
      const nextVal = map.get(kw.name);
      const prev = kw[targetKey];
      if (prev === undefined) result.stats.taxonomy.added += 1;
      else if (prev !== nextVal) result.stats.taxonomy.updated += 1;
      else { result.stats.taxonomy.skipped += 1; continue; }
      kw[targetKey] = nextVal;
      touched = true;
    }
  }
  if (touched && !dryRun) atomicWriteJsonFile(fp, meta);
}
}

const staticBlock = data.staticData;
  if (staticBlock && typeof staticBlock === "object") {
    // FAQ
    const faqObj = /** @type {Record<string, unknown>} */ (staticBlock).faq;
    if (faqObj && typeof faqObj === "object") {
      const faqPath = staticFaqPath();
      let faqText = fs.readFileSync(faqPath, "utf8");
      let faqChanged = false;
      for (const blockName of ["meta", "guideSections", "faqItems"]) {
        const entry = faqObj[blockName];
        const val = entry && typeof entry === "object" && "value" in entry ? entry.value : entry;
        if (val && typeof val === "object") {
          const nextText = replaceJsObjectEntry(faqText, blockName, locale, val);
          if (nextText !== faqText) {
            faqText = nextText;
            faqChanged = true;
            result.stats.staticData.updated += 1;
          } else {
            result.stats.staticData.skipped += 1;
          }
        }
      }
      if (faqChanged && !dryRun) {
        const dir = path.dirname(faqPath);
        const tmp = path.join(dir, `.emakiFaq.js.${process.pid}.${Date.now()}.tmp`);
        fs.writeFileSync(tmp, faqText, "utf8");
        fs.copyFileSync(faqPath, `${faqPath}.bak`);
        fs.renameSync(tmp, faqPath);
      }
    }

    // Hubs
    const hubsObj = /** @type {Record<string, unknown>} */ (staticBlock).hubs;
    const items = hubsObj && typeof hubsObj === "object" ? (hubsObj.items ?? hubsObj) : null;
    if (items && typeof items === "object") {
      const cap = hubCap(locale);
      const titleKey = `title${cap}`;
      const descKey = `description${cap}`;
      const hubPath = staticHubPath();
      let hubText = fs.readFileSync(hubPath, "utf8");
      let hubChanged = false;
      for (const [slug, item] of Object.entries(items)) {
        if (!item || typeof item !== "object") continue;
        const resHub = upsertHubLocaleFields(hubText, slug, titleKey, item[titleKey], descKey, item[descKey]);
        if (resHub.changed) {
          hubText = resHub.text;
          hubChanged = true;
          result.stats.staticData.added += resHub.added;
          result.stats.staticData.updated += resHub.updated;
        } else {
          result.stats.staticData.skipped += 1;
        }
      }
      if (hubChanged && !dryRun) {
        const dir = path.dirname(hubPath);
        const tmp = path.join(dir, `.hubPages.ts.${process.pid}.${Date.now()}.tmp`);
        fs.writeFileSync(tmp, hubText, "utf8");
        fs.copyFileSync(hubPath, `${hubPath}.bak`);
        fs.renameSync(tmp, hubPath);
      }
    }

    // Timeline
    const tlObj = /** @type {Record<string, unknown>} */ (staticBlock).timeline;
    const tlVal = tlObj && typeof tlObj === "object" && "value" in tlObj ? tlObj.value : tlObj;
    if (Array.isArray(tlVal) && tlVal.length > 0) {
      const tlPath = staticTimelinePath();
      const tlText = fs.readFileSync(tlPath, "utf8");
      const nextTl = replaceJsObjectEntry(tlText, "TIMELINE_SIMPLE_BY_LOCALE", locale, tlVal);
      if (nextTl !== tlText) {
        result.stats.staticData.updated += 1;
        if (!dryRun) {
          const dir = path.dirname(tlPath);
          const tmp = path.join(dir, `.emakiTimelineSimple.js.${process.pid}.${Date.now()}.tmp`);
          fs.writeFileSync(tmp, nextTl, "utf8");
          fs.copyFileSync(tlPath, `${tlPath}.bak`);
          fs.renameSync(tmp, tlPath);
        }
      } else {
        result.stats.staticData.skipped += 1;
      }
    }
  }

  return result;
}