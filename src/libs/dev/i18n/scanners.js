import fs from "fs";
import path from "path";
import { HUB_PAGES } from "@/data/hubPages";
import { TIMELINE_SIMPLE_BY_LOCALE } from "@/data/chronology/emakiTimelineSimple";
import {
  getFaqMeta,
  getGuideSections,
  getFaqItems,
  resolveFaqLocale,
} from "@/data/faq/emakiFaq";
import {
  LOCALE_LABELS,
  buildLocalePreviewPath,
  hubFieldKeysForLocale,
  resolveMetaFieldKeys,
} from "./localeMeta";
import {
  COMMON_TOP_SECTIONS,
  MAIN_PAGE_PATHS,
  classifyCommonLeaf,
  flattenLeafStrings,
} from "./leafRules";

export function readJsonFile(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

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

export function loadCommonJson(locale) {
  const filePath = path.join(process.cwd(), "public", "locales", locale, "common.json");
  return readJsonFile(filePath) ?? {};
}

export function loadScrollTextScenes(titleen) {
  const filePath = path.join(process.cwd(), "src", "data", "scroll-texts", titleen + ".json");
  const data = readJsonFile(filePath);
  if (!Array.isArray(data)) return { scenes: [], fileFound: false };
  return { scenes: data, fileFound: true };
}

export function buildCommonCoverage(locales, defaultLocale) {
  const enFlat = flattenLeafStrings(loadCommonJson("en"));
  const enKeys = Object.keys(enFlat);

  const localeReports = {};
  const sectionReports = COMMON_TOP_SECTIONS.map((sectionKey) => {
    const perLocale = {};
    for (const locale of locales) {
      const flat = flattenLeafStrings(loadCommonJson(locale));
      const sectionPrefix = sectionKey + ".";
      const sectionEnKeys = enKeys.filter((k) => k === sectionKey || k.startsWith(sectionPrefix));
      let ok = 0;
      const missingKeys = [];
      const emptyKeys = [];
      const sameAsEnKeys = [];
      for (const key of sectionEnKeys) {
        const status = classifyCommonLeaf(locale, key, enFlat[key], flat[key]);
        if (status === "missing") missingKeys.push(key);
        else if (status === "empty") emptyKeys.push(key);
        else if (status === "sameAsEn") sameAsEnKeys.push(key);
        else ok += 1;
      }
      perLocale[locale] = {
        ok,
        total: sectionEnKeys.length,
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
      const status = classifyCommonLeaf(locale, key, enFlat[key], flat[key]);
      if (status === "missing") missingKeys += 1;
      else if (status === "empty") emptyKeys += 1;
      else if (status === "sameAsEn") {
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
  try { return JSON.stringify(obj); } catch { return ""; }
}

export function buildFaqCoverage(locales, defaultLocale) {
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
      meta: { hasDirectLocale: inDirect, differsFromEn: locale === "en" || jsonStable(meta) !== jsonStable(enMeta) },
      guideSections: { hasDirectLocale: inDirect, differsFromEn: locale === "en" || jsonStable(guide) !== jsonStable(enGuide) },
      faqItems: { hasDirectLocale: inDirect, differsFromEn: locale === "en" || jsonStable(faq) !== jsonStable(enFaq) },
    };
    const okBlocks = blocks.filter((b) => blockStatus[b].hasDirectLocale && blockStatus[b].differsFromEn).length;
    return { locale, resolvedLocale: resolved, blocks: blockStatus, okBlocks, totalBlocks: blocks.length, usesFallback: resolved !== locale };
  });

  return {
    perLocale,
    previewLinks: locales.map((locale) => ({ locale, href: buildLocalePreviewPath(locale, "/faq", defaultLocale) })),
  };
}

export function buildHubCoverage(locales, defaultLocale) {
  const hubs = HUB_PAGES.map((hub) => {
    const perLocale = {};
    for (const locale of locales) {
      const keys = hubFieldKeysForLocale(locale);
      const title = hub[keys.title];
      const description = hub[keys.description];
      const hasTitle = typeof title === "string" && title.trim().length > 0;
      const hasDesc = typeof description === "string" && description.trim().length > 0;
      const enTitle = hub.titleEn ?? "";
      const enDesc = hub.descriptionEn ?? "";
      const differsFromEn =
        locale === "en" ||
        (hasTitle && hasDesc && (title.trim() !== enTitle.trim() || description.trim() !== enDesc.trim()));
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
      previewLinks: locales.map((locale) => ({ locale, href: buildLocalePreviewPath(locale, hub.path, defaultLocale) })),
    };
  });
  return { hubs };
}

export function buildTimelineCoverage(locales, defaultLocale) {
  const nativeLocales = {};
  const rowCounts = {};
  for (const locale of locales) {
    const list = TIMELINE_SIMPLE_BY_LOCALE[locale];
    const count = Array.isArray(list) ? list.length : 0;
    nativeLocales[locale] = count > 0;
    rowCounts[locale] = count;
  }
  return {
    datasets: [{
      id: "emakiTimelineSimple",
      label: "簡易年表 (emakiTimelineSimple.js)",
      nativeLocales,
      rowCounts,
      fallbackNote: "詳細年表 (emakiTimeline.js) はローカル参照用のため公開UI・集計から除外。",
    }],
    perLocale: locales.map((locale) => ({
      locale,
      emakiTimeline: "hidden",
      emakiTimelineSimple: (nativeLocales[locale] ?? false) ? "native" : "ja-fallback",
    })),
    previewLinks: locales.map((locale) => ({ locale, href: buildLocalePreviewPath(locale, "/timeline", defaultLocale) })),
  };
}

export function buildScrollMetadataCoverage(localeDefs, emakiMetadataList) {
  const localeCodes = localeDefs.map((l) => l.code);
  const rows = emakiMetadataList.map((meta) => {
    const spots = collectAllSpots(meta);
    const totalSpots = spots.length;
    const keywords = Array.isArray(meta.keyword) ? meta.keyword.filter((k) => k && k.name) : [];
    const locales = {};

    for (const def of localeDefs) {
      const titleValue = firstNonemptyString(meta, def.titleKeys);
      const hasTitle = Boolean(titleValue);
      const hasDesc = hasAnyNonempty(meta, def.descKeys);
      const spotTranslated = spots.filter((spot) => hasAnyNonempty(spot, def.spotKeys)).length;

      const eraOk = !meta.era || hasAnyNonempty(meta, resolveMetaFieldKeys(def.code, "era"));
      const authorOk = !meta.author || hasAnyNonempty(meta, resolveMetaFieldKeys(def.code, "author"));
      const typeOk = !meta.type || hasAnyNonempty(meta, resolveMetaFieldKeys(def.code, "type"));
      const sourceOk = !meta.sourceImage || hasAnyNonempty(meta, resolveMetaFieldKeys(def.code, "sourceImage"));
      const kwKeys = resolveMetaFieldKeys(def.code, "keyword");
      const kwOk = keywords.every((kw) => hasAnyNonempty(kw, kwKeys));
      const hasTaxonomy = eraOk && authorOk && typeOk && sourceOk && kwOk;

      const isComplete =
        hasTitle &&
        hasDesc &&
        hasTaxonomy &&
        (totalSpots === 0 || spotTranslated === totalSpots);

      locales[def.code] = {
        titleValue,
        hasTitle,
        hasDesc,
        hasTaxonomy,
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
        href: buildLocalePreviewPath(def.code, "/" + meta.titleen, def.defaultLocale),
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

export function buildScrollTextsCoverage(localeDefs, emakiMetadataList) {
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
      const isComplete = totalScenes === 0 ? false : translatedScenes === totalScenes;
      locales[def.code] = {
        translatedScenes,
        totalScenes,
        isComplete,
        percent: totalScenes > 0 ? Math.round((translatedScenes / totalScenes) * 1000) / 10 : 0,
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
        href: buildLocalePreviewPath(def.code, "/" + meta.titleen, def.defaultLocale),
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

export function buildDashboardSummary(locales, common, staticContents, scrollMetadata, scrollTexts) {
  return locales.map((locale) => {
    const commonR = common.localeReports[locale];
    const faqR = staticContents.faq.perLocale.find((x) => x.locale === locale);
    const hubOk = staticContents.hubs.hubs.filter((h) => h.perLocale[locale]?.isComplete).length;
    const hubTotal = staticContents.hubs.hubs.length;
    const tlOk = staticContents.timeline.datasets[0]?.nativeLocales?.[locale] ? 1 : 0;
    const metaR = scrollMetadata.summary.localeComplete[locale] ?? 0;
    const metaTotal = scrollMetadata.summary.totalWorks;
    const textR = scrollTexts.summary.localeComplete[locale] ?? 0;
    const textTotal = scrollTexts.summary.totalWorks;

    const staticOk = (faqR?.okBlocks ?? 0) + hubOk + tlOk;
    const staticTotal = (faqR?.totalBlocks ?? 3) + hubTotal + 1;

    return {
      locale,
      label: LOCALE_LABELS[locale] ?? locale,
      common: { ok: commonR?.ok ?? 0, total: commonR?.totalKeys ?? 0, percent: commonR?.percent ?? 0 },
      staticContents: {
        faqOk: faqR?.okBlocks ?? 0,
        faqTotal: faqR?.totalBlocks ?? 3,
        hubOk,
        hubTotal,
        timelineOk: tlOk,
        timelineTotal: 1,
        percent: pct(staticOk, staticTotal),
      },
      scrollMetadata: { ok: metaR, total: metaTotal, percent: pct(metaR, metaTotal) },
      scrollTexts: { ok: textR, total: textTotal, percent: pct(textR, textTotal) },
    };
  });
}
