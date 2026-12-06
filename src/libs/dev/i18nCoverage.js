import fs from "fs";
import path from "path";

import nextI18NextConfig from "../../../next-i18next.config.js";
import { HUB_PAGES } from "@/data/hubPages";
import { TIMELINE_SIMPLE_BY_LOCALE } from "@/data/chronology/emakiTimelineSimple";
import {
  getFaqMeta,
  getGuideSections,
  getFaqItems,
  resolveFaqLocale,
} from "@/data/faq/emakiFaq";

const LOCALE_LABELS = {
  ja: "日本語",
  en: "English",
  "zh-Hans": "简体中文",
  fr: "Français (fr)",
  es: "Español (es)",
  ko: "한국어 (ko)",
};

/** @param {string} code */
function languageSwitcherNsKey(code) {
  if (code === "zh-Hans") return "zhHans";
  return code.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

/** @param {string} code */
function resolveLocaleLabel(code) {
  if (LOCALE_LABELS[code]) return LOCALE_LABELS[code];
  const json = loadCommonJson(code);
  const entry = json?.languageSwitcher?.[languageSwitcherNsKey(code)];
  if (entry?.ariaLabel) return `${entry.ariaLabel} (${code})`;
  return code;
}

const LOCALE_BTN_COLORS = {
  en: "#1e40af",
  ja: "#6b21a8",
  "zh-Hans": "#0f766e",
  fr: "#1e3a8a",
  es: "#b45309",
  ko: "#0369a1",
};

const COMMON_TOP_SECTIONS = [
  "nav",
  "home",
  "viewer",
  "polaroid",
  "polaroidBoard",
  "quiz",
  "guide",
  "ranking",
  "kusouzuHub",
  "choujuGigaHub",
  "hyakkiHub",
  "rakuchuRakugaiHub",
  "timeline",
  "about",
  "copyright",
  "privacy",
  "terms",
];

const MAIN_PAGE_PATHS = [
  { label: "Home", path: "/" },
  { label: "Guide", path: "/guide" },
  { label: "About", path: "/about" },
  { label: "Hub index", path: "/hub" },
  { label: "Ranking", path: "/ranking" },
  { label: "Timeline", path: "/timeline" },
  { label: "Polaroid Boards (Public)", path: "/board/public" },
  { label: "Polaroid Boards (Personal)", path: "/board/personal" },
  { label: "Copyright", path: "/copyright" },
];

const SAME_AS_EN_EXACT = new Set([
  "Emakimono Viewer",
  "emakimono-next",
  "EN",
  "JA",
  "简体",
  "FR",
  "Q{{n}}",
  "ON",
  "OFF",
  "NEW",
  "About",
  "Source",
  "Contact",
  "Guide",
  "Quiz",
  "Ebiki",
  "Emaki",
  "Byōbu",
  "Byobu",
  "Manga",
  "Anime",
  "Kusōzu",
  "Chōjū-jinbutsu-giga",
  "Hyakki Yagyō & Tsukumogami",
  "Rakuchū-rakugai-zu",
  "BY",
  "NC",
  "ND",
  "SA",
  "CC0",
  "CC BY",
  "CC BY-SA",
  "CC BY-NC",
  "CC BY-ND",
  "Wikimedia Commons",
  "({{count}})",
  "#{{order}}",
  "#{{rank}}",
  "CC0 1.0 Universal",
  "No",
  "Adaptation",
  "Attribution",
  "Sections",
  "Site",
  "Impermanence",
  "Culture",
  "Service",
  "Kyoto",
  "Question {{current}} / {{total}}",
  "{{month}} {{year}}",
  "Phase {{stage}}",
  "◯",
  "✕",
  "—",
  "-",
]);

const SAME_AS_EN_KEY_PATTERNS = [
  /^polaroid\.reactions\[\d+\]\.emoji$/,
  /^polaroid\.chapterDecoration$/,
  /^polaroid\.modePolaroid$/,
  /^polaroid\.themes\.miyabi$/,
  /^polaroid\.footer\.(publicBoard|personalBoard)$/,
  /^polaroid\.shareSheet\.igShareTitle$/,
  /^polaroidBoard\.(publicTab|personalTab|menuAria|countProgress|modeUnique|polaroidCount)$/,
  /En$/,
  /^languageSwitcher\.[^.]+\.ariaLabel$/,
  /^footer\.copyright$/,
  /^mangaRoots\.hellModern$/,
  /^copyright\.sections\.cc\.conditions\[\d+\]\.code$/,
  /^copyright\.sections\.cc\.rows\[\d+\]\.name$/,
  /^copyright\.sections\.sources\.links\[\d+\]\.name$/,
  /^meta\.(siteTitle|siteType|siteIcon)$/,
];

// =============================================================================
// Locale & preview helpers
// =============================================================================

export function getI18nRuntimeConfig() {
  const { locales, defaultLocale } = nextI18NextConfig.i18n;
  return {
    locales: [...locales],
    defaultLocale,
  };
}

export function buildLocalePreviewPath(locale, pagePath, defaultLocale) {
  const normalized =
    pagePath.startsWith("/") ? pagePath : `/${pagePath}`;
  if (locale === defaultLocale) {
    return normalized === "/" ? "/" : normalized;
  }
  if (normalized === "/") return `/${locale}`;
  return `/${locale}${normalized}`;
}

/**
 * メタデータ / scroll-texts のフィールド名をロケールから解決する。
 * ja → title/desc/name, en → titleen/descen/nameen, zh-Hans → *_zh, fr → *_fr, xx → *_xx
 */
export function resolveMetaFieldKeys(locale, kind) {
  if (locale === "ja") {
    if (kind === "title") return ["title", "titleja"];
    if (kind === "desc") return ["desc", "descja"];
    if (kind === "spot") return ["name"];
  }
  if (locale === "en") {
    if (kind === "title") return ["titleen", "title_en", "titleEn"];
    if (kind === "desc") return ["descen", "desc_en", "descEn"];
    if (kind === "spot") return ["nameen", "name_en", "nameEn"];
  }
  if (locale === "zh-Hans") {
    if (kind === "title") return ["title_zh", "title_zhHans"];
    if (kind === "desc") return ["desc_zh", "desc_zhHans"];
    if (kind === "spot") return ["name_zh", "name_zhHans"];
  }

  const suffix = locale.includes("-")
    ? `_${locale.replace(/-/g, "_")}`
    : `_${locale}`;
  const camel =
    locale.charAt(0).toUpperCase() + locale.slice(1).replace(/-([a-z])/gi, (_, c) =>
      c.toUpperCase()
    );
  if (kind === "title") {
    return [`title${suffix}`, `title${camel}`, `title_${locale}`];
  }
  if (kind === "desc") {
    return [`desc${suffix}`, `desc${camel}`, `desc_${locale}`];
  }
  if (kind === "spot") {
    return [`name${suffix}`, `name${camel}`, `name_${locale}`];
  }
  return [];
}

export function buildLocaleDefinitions() {
  const { locales, defaultLocale } = getI18nRuntimeConfig();
  return locales.map((code) => ({
    code,
    label: resolveLocaleLabel(code),
    btnColor: LOCALE_BTN_COLORS[code] ?? "#475569",
    defaultLocale,
    titleKeys: resolveMetaFieldKeys(code, "title"),
    descKeys: resolveMetaFieldKeys(code, "desc"),
    spotKeys: resolveMetaFieldKeys(code, "spot"),
  }));
}

function hubFieldKeysForLocale(locale) {
  if (locale === "ja") return { title: "titleJa", description: "descriptionJa" };
  if (locale === "en") return { title: "titleEn", description: "descriptionEn" };
  if (locale === "zh-Hans") return { title: "titleZh", description: "descriptionZh" };
  if (locale === "fr") return { title: "titleFr", description: "descriptionFr" };
  const cap = locale.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
  return { title: `title${cap}`, description: `description${cap}` };
}

// =============================================================================
// Shared string utilities
// =============================================================================

export function firstNonemptyString(obj, keys) {
  if (!obj || typeof obj !== "object") return "";
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === "string" && v.trim().length > 0) return v.trim();
  }
  return "";
}

export function hasAnyNonempty(obj, keys) {
  return Boolean(firstNonemptyString(obj, keys));
}

export function collectAllSpots(meta) {
  const spots = [];
  if (!meta || typeof meta !== "object") return spots;
  if (Array.isArray(meta.spots)) spots.push(...meta.spots);
  const slices = Array.isArray(meta.emakis)
    ? meta.emakis
    : Array.isArray(meta.scenes)
      ? meta.scenes
      : [];
  for (const scene of slices) {
    if (Array.isArray(scene?.spots)) spots.push(...scene.spots);
  }
  return spots;
}

export function flattenLeafStrings(value, prefix = "") {
  const out = {};
  if (value === null || value === undefined) return out;
  if (typeof value === "string") {
    if (prefix) out[prefix] = value;
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      Object.assign(out, flattenLeafStrings(item, `${prefix}[${index}]`));
    });
    return out;
  }
  if (typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const next = prefix ? `${prefix}.${key}` : key;
      Object.assign(out, flattenLeafStrings(child, next));
    }
  }
  return out;
}

function isSameAsEnAllowed(value) {
  const s = String(value).trim();
  if (!s) return true;
  if (SAME_AS_EN_EXACT.has(s)) return true;
  if (/^https?:\/\//i.test(s)) return true;
  if (/^[\s\p{P}\p{S}]+$/u.test(s)) return true;
  return false;
}

function isSameAsEnAllowedForKey(key, value) {
  if (isSameAsEnAllowed(value)) return true;
  return SAME_AS_EN_KEY_PATTERNS.some((re) => re.test(key));
}

/**
 * common.json 葉キーの未翻訳状態（export / coverage と同一基準）
 * @returns {"missing"|"empty"|"sameAsEn"|"ok"}
 */
export function classifyCommonLeaf(locale, key, enVal, locVal) {
  if (locVal === undefined) return "missing";
  if (typeof locVal === "string" && locVal.trim() === "") return "empty";
  if (
    locale !== "en" &&
    typeof locVal === "string" &&
    typeof enVal === "string" &&
    locVal.trim() === enVal.trim() &&
    !isSameAsEnAllowedForKey(key, locVal)
  ) {
    return "sameAsEn";
  }
  return "ok";
}

function readJsonFile(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getSceneTitleDesc(scene, locale) {
  const titleKeys = resolveMetaFieldKeys(locale, "title");
  const descKeys = resolveMetaFieldKeys(locale, "desc");
  let title = firstNonemptyString(scene, titleKeys);
  let desc = firstNonemptyString(scene, descKeys);
  if (!desc && scene?.text && typeof scene.text === "object") {
    desc = firstNonemptyString(scene.text, descKeys);
  }
  return { title, desc };
}

// =============================================================================
// Surface aggregators
// =============================================================================

export function loadCommonJson(locale) {
  const filePath = path.join(
    process.cwd(),
    "public",
    "locales",
    locale,
    "common.json"
  );
  return readJsonFile(filePath) ?? {};
}

function buildCommonCoverage(locales, defaultLocale) {
  const enFlat = flattenLeafStrings(loadCommonJson("en"));
  const enKeys = Object.keys(enFlat);

  const localeReports = {};
  const sectionReports = COMMON_TOP_SECTIONS.map((sectionKey) => {
    const perLocale = {};
    for (const locale of locales) {
      const flat = flattenLeafStrings(loadCommonJson(locale));
      const sectionPrefix = `${sectionKey}.`;
      const sectionEnKeys = enKeys.filter(
        (k) => k === sectionKey || k.startsWith(sectionPrefix)
      );
      let ok = 0;
      const missingKeys = [];
      const emptyKeys = [];
      const sameAsEnKeys = [];
      for (const key of sectionEnKeys) {
        const enVal = enFlat[key];
        const locVal = flat[key];
        const status = classifyCommonLeaf(locale, key, enVal, locVal);
        if (status === "missing") {
          missingKeys.push(key);
          continue;
        }
        if (status === "empty") {
          emptyKeys.push(key);
          continue;
        }
        if (status === "sameAsEn") {
          sameAsEnKeys.push(key);
          continue;
        }
        ok += 1;
      }
      const total = sectionEnKeys.length;
      perLocale[locale] = {
        ok,
        total,
        missingKeys,
        emptyKeys,
        sameAsEnKeys,
        sampleUntranslated: sameAsEnKeys.slice(0, 30),
      };
    }
    return { sectionKey, locales: perLocale };
  });

  for (const locale of locales) {
    const flat = flattenLeafStrings(loadCommonJson(locale));
    let missingKeys = 0;
    let emptyKeys = 0;
    let sameAsEnKeys = 0;
    const untranslatedSample = [];
    for (const key of enKeys) {
      const enVal = enFlat[key];
      const locVal = flat[key];
      const status = classifyCommonLeaf(locale, key, enVal, locVal);
      if (status === "missing") {
        missingKeys += 1;
        continue;
      }
      if (status === "empty") {
        emptyKeys += 1;
        continue;
      }
      if (status === "sameAsEn") {
        sameAsEnKeys += 1;
        if (untranslatedSample.length < 30) untranslatedSample.push(key);
      }
    }
    const ok = enKeys.length - missingKeys - emptyKeys - sameAsEnKeys;
    localeReports[locale] = {
      totalKeys: enKeys.length,
      ok,
      missingKeys,
      emptyKeys,
      sameAsEnKeys,
      untranslatedSample,
      percent: enKeys.length ? Math.round((ok / enKeys.length) * 1000) / 10 : 100,
    };
  }

  const pagePreviews = MAIN_PAGE_PATHS.map(({ label, path: p }) => ({
    label,
    path: p,
    links: locales.map((locale) => ({
      locale,
      href: buildLocalePreviewPath(locale, p, defaultLocale),
    })),
  }));

  return { localeReports, sectionReports, pagePreviews };
}

function jsonStable(obj) {
  try {
    return JSON.stringify(obj);
  } catch {
    return "";
  }
}

function buildFaqCoverage(locales, defaultLocale) {
  const enMeta = getFaqMeta("en");
  const enGuide = getGuideSections("en");
  const enFaq = getFaqItems("en");

  const blocks = ["meta", "guideSections", "faqItems"];
  const perLocale = locales.map((locale) => {
    const inDirect = resolveFaqLocale(locale) === locale;
    const resolved = resolveFaqLocale(locale);
    const meta = getFaqMeta(locale);
    const guide = getGuideSections(locale);
    const faq = getFaqItems(locale);
    const blockStatus = {
      meta: {
        hasDirectLocale: inDirect,
        differsFromEn: locale === "en" || jsonStable(meta) !== jsonStable(enMeta),
      },
      guideSections: {
        hasDirectLocale: inDirect,
        differsFromEn:
          locale === "en" || jsonStable(guide) !== jsonStable(enGuide),
      },
      faqItems: {
        hasDirectLocale: inDirect,
        differsFromEn: locale === "en" || jsonStable(faq) !== jsonStable(enFaq),
      },
    };
    const okBlocks = blocks.filter(
      (b) =>
        blockStatus[b].hasDirectLocale && blockStatus[b].differsFromEn
    ).length;
    return {
      locale,
      resolvedLocale: resolved,
      blocks: blockStatus,
      okBlocks,
      totalBlocks: blocks.length,
      usesFallback: resolved !== locale,
    };
  });

  return {
    perLocale,
    previewLinks: locales.map((locale) => ({
      locale,
      href: buildLocalePreviewPath(locale, "/faq", defaultLocale),
    })),
  };
}

function buildHubCoverage(locales, defaultLocale) {
  const hubs = HUB_PAGES.map((hub) => {
    const perLocale = {};
    for (const locale of locales) {
      const keys = hubFieldKeysForLocale(locale);
      const title = hub[keys.title];
      const description = hub[keys.description];
      const hasTitle = typeof title === "string" && title.trim().length > 0;
      const hasDesc =
        typeof description === "string" && description.trim().length > 0;
      const enTitle = hub.titleEn ?? "";
      const enDesc = hub.descriptionEn ?? "";
      const differsFromEn =
        locale === "en" ||
        (hasTitle &&
          hasDesc &&
          (title.trim() !== enTitle.trim() ||
            description.trim() !== enDesc.trim()));
      perLocale[locale] = {
        hasTitle,
        hasDesc,
        differsFromEn,
        isComplete: hasTitle && hasDesc && (locale === "en" || differsFromEn),
      };
    }
    return {
      slug: hub.slug,
      path: hub.path,
      perLocale,
      previewLinks: locales.map((locale) => ({
        locale,
        href: buildLocalePreviewPath(locale, hub.path, defaultLocale),
      })),
    };
  });

  return { hubs };
}

function buildTimelineCoverage(locales, defaultLocale) {
  const nativeLocales = {};
  const rowCounts = {};
  for (const locale of locales) {
    const list = TIMELINE_SIMPLE_BY_LOCALE[locale];
    const count = Array.isArray(list) ? list.length : 0;
    nativeLocales[locale] = count > 0;
    rowCounts[locale] = count;
  }

  const datasets = [
    {
      id: "emakiTimelineSimple",
      label: "簡易年表 (emakiTimelineSimple.js)",
      nativeLocales,
      rowCounts,
      fallbackNote: "詳細年表 (emakiTimeline.js) はローカル参照用のため公開UI・集計から除外。",
    },
  ];

  const perLocale = locales.map((locale) => {
    const simpleNative = nativeLocales[locale] ?? false;
    return {
      locale,
      emakiTimeline: "hidden",
      emakiTimelineSimple: simpleNative ? "native" : "ja-fallback",
    };
  });

  return {
    datasets,
    perLocale,
    previewLinks: locales.map((locale) => ({
      locale,
      href: buildLocalePreviewPath(locale, "/timeline", defaultLocale),
    })),
  };
}

function buildScrollMetadataCoverage(localeDefs, emakiMetadataList) {
  const localeCodes = localeDefs.map((l) => l.code);
  const rows = emakiMetadataList.map((meta) => {
    const spots = collectAllSpots(meta);
    const totalSpots = spots.length;
    const locales = {};
    for (const def of localeDefs) {
      const titleValue = firstNonemptyString(meta, def.titleKeys);
      const hasTitle = Boolean(titleValue);
      const hasDesc = hasAnyNonempty(meta, def.descKeys);
      const spotTranslated = spots.filter((spot) =>
        hasAnyNonempty(spot, def.spotKeys)
      ).length;
      const isComplete =
        hasTitle &&
        hasDesc &&
        (totalSpots === 0 || spotTranslated === totalSpots);
      locales[def.code] = {
        titleValue,
        hasTitle,
        hasDesc,
        spotTranslated,
        totalSpots,
        isComplete,
      };
    }
    const missingLocales = localeCodes.filter((code) => !locales[code].isComplete);
    return {
      slug: meta.titleen,
      titleJa: meta.title || meta.titleja || meta.titleen,
      locales,
      missingLocales,
      isAllComplete: missingLocales.length === 0,
      totalSpots,
      previewLinks: localeDefs.map((def) => ({
        locale: def.code,
        href: buildLocalePreviewPath(
          def.code,
          `/${meta.titleen}`,
          def.defaultLocale
        ),
        btnColor: def.btnColor,
      })),
    };
  });

  const localeComplete = {};
  for (const code of localeCodes) {
    localeComplete[code] = rows.filter((r) => r.locales[code].isComplete).length;
  }
  return {
    rows,
    summary: {
      totalWorks: rows.length,
      localeComplete,
      allCompleteWorks: rows.filter((r) => r.isAllComplete).length,
    },
  };
}

export function loadScrollTextScenes(titleen) {
  const filePath = path.join(
    process.cwd(),
    "src",
    "data",
    "scroll-texts",
    `${titleen}.json`
  );
  const data = readJsonFile(filePath);
  if (!Array.isArray(data)) return { scenes: [], fileFound: false };
  return { scenes: data, fileFound: true };
}

function buildScrollTextsCoverage(localeDefs, emakiMetadataList) {
  const localeCodes = localeDefs.map((l) => l.code);
  const rows = emakiMetadataList.map((meta) => {
    const { scenes, fileFound } = loadScrollTextScenes(meta.titleen);
    const totalScenes = scenes.length;
    const locales = {};
    for (const def of localeDefs) {
      let translatedScenes = 0;
      for (const scene of scenes) {
        const { title, desc } = getSceneTitleDesc(scene, def.code);
        const jaBase = getSceneTitleDesc(scene, "ja");
        const requiresDesc = Boolean(jaBase.desc);
        if (title && (!requiresDesc || desc)) translatedScenes += 1;
      }
      const isComplete =
        totalScenes === 0 ? false : translatedScenes === totalScenes;
      locales[def.code] = {
        translatedScenes,
        totalScenes,
        isComplete,
        percent:
          totalScenes > 0
            ? Math.round((translatedScenes / totalScenes) * 1000) / 10
            : 0,
      };
    }
    const missingLocales = localeCodes.filter((code) => !locales[code].isComplete);
    return {
      slug: meta.titleen,
      titleJa: meta.title || meta.titleja || meta.titleen,
      fileFound,
      totalScenes,
      locales,
      missingLocales,
      isAllComplete: fileFound && totalScenes > 0 && missingLocales.length === 0,
      previewLinks: localeDefs.map((def) => ({
        locale: def.code,
        href: buildLocalePreviewPath(
          def.code,
          `/${meta.titleen}`,
          def.defaultLocale
        ),
        btnColor: def.btnColor,
      })),
    };
  });

  const localeComplete = {};
  for (const code of localeCodes) {
    localeComplete[code] = rows.filter((r) => r.locales[code].isComplete).length;
  }

  return {
    rows,
    summary: {
      totalWorks: rows.length,
      localeComplete,
      allCompleteWorks: rows.filter((r) => r.isAllComplete).length,
    },
  };
}

function pct(ok, total) {
  if (!total) return 100;
  return Math.round((ok / total) * 1000) / 10;
}

function buildDashboardSummary(
  locales,
  common,
  staticContents,
  scrollMetadata,
  scrollTexts
) {
  return locales.map((locale) => {
    const commonR = common.localeReports[locale];
    const faqR = staticContents.faq.perLocale.find((x) => x.locale === locale);
    const hubOk = staticContents.hubs.hubs.filter(
      (h) => h.perLocale[locale]?.isComplete
    ).length;
    const hubTotal = staticContents.hubs.hubs.length;
    const metaR = scrollMetadata.summary.localeComplete[locale] ?? 0;
    const metaTotal = scrollMetadata.summary.totalWorks;
    const textR = scrollTexts.summary.localeComplete[locale] ?? 0;
    const textTotal = scrollTexts.summary.totalWorks;

    return {
      locale,
      label: LOCALE_LABELS[locale] ?? locale,
      common: {
        ok: commonR?.ok ?? 0,
        total: commonR?.totalKeys ?? 0,
        percent: commonR?.percent ?? 0,
      },
      staticContents: {
        faqOk: faqR?.okBlocks ?? 0,
        faqTotal: faqR?.totalBlocks ?? 3,
        hubOk,
        hubTotal,
        percent: pct(
          (faqR?.okBlocks ?? 0) + hubOk,
          (faqR?.totalBlocks ?? 3) + hubTotal
        ),
      },
      scrollMetadata: {
        ok: metaR,
        total: metaTotal,
        percent: pct(metaR, metaTotal),
      },
      scrollTexts: {
        ok: textR,
        total: textTotal,
        percent: pct(textR, textTotal),
      },
    };
  });
}

// =============================================================================
// Public entry
// =============================================================================

export async function buildI18nCoverageReport() {
  const { locales, defaultLocale } = getI18nRuntimeConfig();
  const localeDefs = buildLocaleDefinitions();

  const { loadEmakiMetadataFresh } = await import(
    "@/data/scroll-metadata/loadFresh"
  );
  const emakiMetadataList = loadEmakiMetadataFresh();

  const common = buildCommonCoverage(locales, defaultLocale);
  const faq = buildFaqCoverage(locales, defaultLocale);
  const hubs = buildHubCoverage(locales, defaultLocale);
  const timeline = buildTimelineCoverage(locales, defaultLocale);
  const staticContents = { faq, hubs, timeline };

  const scrollMetadata = buildScrollMetadataCoverage(
    localeDefs,
    emakiMetadataList
  );
  const scrollTexts = buildScrollTextsCoverage(localeDefs, emakiMetadataList);

  const dashboardSummary = buildDashboardSummary(
    locales,
    common,
    staticContents,
    scrollMetadata,
    scrollTexts
  );

  return {
    config: { locales, defaultLocale, localeDefs },
    dashboardSummary,
    common,
    staticContents,
    scrollMetadata,
    scrollTexts,
  };
}