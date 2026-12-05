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

const TARGET_SET = new Set(["common", "scrollMetadata", "scrollTexts"]);

const WRITE_ROOTS = [
  path.join(process.cwd(), "public", "locales"),
  path.join(process.cwd(), "src", "data", "scroll-metadata", "scrolls"),
  path.join(process.cwd(), "src", "data", "scroll-texts"),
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
    data.scrollTexts != null;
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

  return result;
}