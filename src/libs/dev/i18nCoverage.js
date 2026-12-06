import {
  LOCALE_BTN_COLORS,
  LOCALE_LABELS,
  buildLocalePreviewPath,
  getI18nRuntimeConfig,
  languageSwitcherNsKey,
  resolveMetaFieldKeys,
} from "./i18n/localeMeta";
import { classifyCommonLeaf, flattenLeafStrings } from "./i18n/leafRules";
import {
  buildCommonCoverage,
  buildDashboardSummary,
  buildFaqCoverage,
  buildHubCoverage,
  buildScrollMetadataCoverage,
  buildScrollTextsCoverage,
  buildTimelineCoverage,
  collectAllSpots,
  firstNonemptyString,
  getSceneTitleDesc,
  hasAnyNonempty,
  loadCommonJson,
  loadScrollTextScenes,
} from "./i18n/scanners";

export {
  getI18nRuntimeConfig,
  buildLocalePreviewPath,
  resolveMetaFieldKeys,
  firstNonemptyString,
  hasAnyNonempty,
  collectAllSpots,
  flattenLeafStrings,
  classifyCommonLeaf,
  getSceneTitleDesc,
  loadCommonJson,
  loadScrollTextScenes,
};

function resolveLocaleLabel(code) {
  if (LOCALE_LABELS[code]) return LOCALE_LABELS[code];
  const json = loadCommonJson(code);
  const entry = json?.languageSwitcher?.[languageSwitcherNsKey(code)];
  if (entry?.ariaLabel) return entry.ariaLabel + " (" + code + ")";
  return code;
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

export async function buildI18nCoverageReport() {
  const { locales, defaultLocale } = getI18nRuntimeConfig();
  const localeDefs = buildLocaleDefinitions();

  const { loadEmakiMetadataFresh } = await import("@/data/scroll-metadata/loadFresh");
  const emakiMetadataList = loadEmakiMetadataFresh();

  const common = buildCommonCoverage(locales, defaultLocale);
  const faq = buildFaqCoverage(locales, defaultLocale);
  const hubs = buildHubCoverage(locales, defaultLocale);
  const timeline = buildTimelineCoverage(locales, defaultLocale);
  const staticContents = { faq, hubs, timeline };

  const scrollMetadata = buildScrollMetadataCoverage(localeDefs, emakiMetadataList);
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
