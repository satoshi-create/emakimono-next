/**
 * 屏風モード: スポット選択・目次行・表示用メタの算出。
 */
import { useMemo } from "react";
import { isSpotGuideScroll } from "@/utils/isByobuScroll";
import {
  SCROLL_EDITIONS,
  SCROLL_PILL_LABELS,
} from "@/components/rakuchu-rakugai/rakuchuScrollConstants";
import { getMotifVisual, wingSceneHref } from "@/components/rakuchu-rakugai/wingLinks";
import {
  getMasterByRawSpotId,
  isCrossLinkableMaster,
} from "@/data/rakuchu-rakugai/rakuchuMotifMaster";
import { RAKUCHU_RAKUGAI_HUB_PATH } from "@/libs/constants/links";
import {
  getLocalizedField,
  getLocalizedSpotName,
  isZhLocale,
} from "@/utils/emakiDisplayTitle";
import { buildRakuchuRakugaiHubData } from "@/utils/buildRakuchuRakugaiHubData";
import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";

const GENERIC_SPOT_KIND_LABELS = {
  highlight: {
    ja: "見どころ",
    en: "Highlight",
    es: "Punto destacado",
    fr: "Point fort",
    "zh-Hans": "看点",
    ko: "하이라이트",
  },
  character: {
    ja: "人物・神々",
    en: "Figures & Deities",
    es: "Personajes y deidades",
    fr: "Personnages et divinités",
    "zh-Hans": "人物与神祇",
    ko: "인물·신",
  },
  architecture: {
    ja: "建築・舞台",
    en: "Architecture & Settings",
    es: "Arquitectura y escenario",
    fr: "Architecture et décor",
    "zh-Hans": "建筑与舞台",
    ko: "건축·무대",
  },
  ritual: {
    ja: "儀礼・場面",
    en: "Ritual & Scene",
    es: "Ritual y escena",
    fr: "Rituel et scène",
    "zh-Hans": "仪礼与场面",
    ko: "의례·장면",
  },
  inscription: {
    ja: "詞書・銘文",
    en: "Inscription & Text",
    es: "Inscripción y texto",
    fr: "Inscription et texte",
    "zh-Hans": "词书与铭文",
    ko: "사서·명문",
  },
  detail: {
    ja: "細部・小道具",
    en: "Details & Objects",
    es: "Detalles y objetos",
    fr: "Détails et objets",
    "zh-Hans": "细节与道具",
    ko: "세부·소품",
  },
};

function getGenericSpotKindLabel(spot, locale = "ja") {
  const raw =
    typeof spot?.kind === "string" ? spot.kind.trim().toLowerCase() : "";
  if (!raw) return "";
  const labels = GENERIC_SPOT_KIND_LABELS[raw];
  if (!labels) return "";
  const key = isZhLocale(locale) ? "zh-Hans" : locale;
  return labels[key] || labels.en || labels.ja || "";
}

function pickSpotDescriptionText(spot, keys) {
  for (const key of keys) {
    const value = spot?.[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function getSpotDescriptionFieldKeys(locale) {
  const enKeys = ["descriptionen", "description_en", "descriptionEn"];
  const jaKeys = ["description"];
  let currentKeys = jaKeys;
  if (locale === "en") {
    currentKeys = enKeys;
  } else if (isZhLocale(locale)) {
    currentKeys = [
      "description_zh",
      "description_zhHans",
      "descriptionzh",
      "descriptionZh",
    ];
  } else if (locale === "fr") {
    currentKeys = ["description_fr", "descriptionfr", "descriptionFr"];
  } else if (locale === "es") {
    currentKeys = ["description_es", "descriptiones", "descriptionEs"];
  } else if (locale === "ko") {
    currentKeys = ["description_ko", "descriptionko", "descriptionKo"];
  }
  return [...new Set([...currentKeys, ...enKeys, ...jaKeys])];
}

/**
 * スポット自身の多言語解説文を解決する（現在ロケール → en → ja）。
 * @param {Record<string, unknown> | null | undefined} spot
 * @param {string} [locale]
 * @returns {string}
 */
function resolveSpotLocalizedDescription(spot, locale = "ja") {
  if (!spot) return "";
  return pickSpotDescriptionText(spot, getSpotDescriptionFieldKeys(locale));
}

const KNOWN_CATEGORY_LABELS = {
  "場面の解説": {
    ja: "場面の解説",
    en: "Scene Commentary",
    es: "Comentario de escena",
    fr: "Commentaire de scène",
    "zh-Hans": "场景解说",
    ko: "장면 해설",
  },
  絵引: {
    ja: "絵引",
    en: "Folklore Index",
    es: "Índice folclórico",
    fr: "Index folklorique",
    "zh-Hans": "绘引",
    ko: "그림 색인",
  },
};

/** @type {Record<string, Record<string, unknown>> | null} */
let rakuchuHubMotifVisualsCache = null;

function getRakuchuHubMotifVisuals() {
  if (!rakuchuHubMotifVisualsCache) {
    rakuchuHubMotifVisualsCache =
      buildRakuchuRakugaiHubData().motifVisuals ?? null;
  }
  return rakuchuHubMotifVisualsCache;
}

/**
 * @param {(typeof import("@/data/rakuchu-rakugai/rakuchuMotifMaster").RAKUCHU_SPOT_MASTERS)[number]} master
 * @param {ReturnType<typeof getMotifVisual> | null | undefined} visual
 * @returns {boolean}
 */
function isOneToOneMotifVisual(master, visual) {
  if (!visual?.image) return false;
  const hasTarget =
    (typeof visual.spotId === "string" && visual.spotId.length > 0) ||
    visual.scene != null;
  if (!hasTarget) return false;
  if (visual.spotId) {
    const linked = getMasterByRawSpotId(visual.spotId);
    return linked?.masterId === master.masterId;
  }
  return true;
}

/**
 * @param {string | undefined} spotId
 * @param {string | undefined} currentTitleen
 * @param {string} locale
 * @returns {{ crossEditionLinks: { key: string, label: string, href: string }[], hubComparisonLink: { label: string, href: string } | null }}
 */
export function resolveByobuSpotLinkChips(spotId, currentTitleen, locale) {
  if (
    !spotId ||
    typeof currentTitleen !== "string" ||
    !currentTitleen.startsWith("rakuchu_rakugai")
  ) {
    return { crossEditionLinks: [], hubComparisonLink: null };
  }
  const master = getMasterByRawSpotId(spotId);
  if (
    !master ||
    !isCrossLinkableMaster(master) ||
    !master.presentIn?.includes(currentTitleen)
  ) {
    return { crossEditionLinks: [], hubComparisonLink: null };
  }
  const isEn = locale === "en";
  const motifVisuals = getRakuchuHubMotifVisuals();
  const pillLabels = isEn ? SCROLL_PILL_LABELS.en : SCROLL_PILL_LABELS.ja;
  const currentVisual = getMotifVisual(
    motifVisuals,
    master.masterId,
    currentTitleen
  );
  if (!isOneToOneMotifVisual(master, currentVisual)) {
    return { crossEditionLinks: [], hubComparisonLink: null };
  }
  /** @type {{ key: string, label: string, href: string }[]} */
  const crossEditionLinks = [];
  for (const edition of SCROLL_EDITIONS) {
    if (
      edition.titleen === currentTitleen ||
      !master.presentIn?.includes(edition.titleen)
    ) {
      continue;
    }
    const visual = getMotifVisual(motifVisuals, master.masterId, edition.titleen);
    if (!isOneToOneMotifVisual(master, visual)) continue;
    const href = wingSceneHref({ titleen: edition.titleen }, visual);
    if (!href) continue;
    const pillIdx = SCROLL_EDITIONS.findIndex((e) => e.titleen === edition.titleen);
    const label =
      pillIdx >= 0
        ? pillLabels[pillIdx]
        : isEn
          ? edition.labelEn
          : edition.labelJa;
    crossEditionLinks.push({
      key: edition.titleen,
      label: String(label || edition.titleen),
      href,
    });
  }
  const comparableEditions = (master.presentIn ?? []).filter((titleen) =>
    isOneToOneMotifVisual(
      master,
      getMotifVisual(motifVisuals, master.masterId, titleen)
    )
  );
  const hubComparisonLink =
    crossEditionLinks.length > 0 || comparableEditions.length >= 2
      ? {
          label: isEn ? "Compare 3 editions ↗" : "3伝本比較 ↗",
          href: `${RAKUCHU_RAKUGAI_HUB_PATH}#motif-${master.masterId}`,
        }
      : null;
  return { crossEditionLinks, hubComparisonLink };
}

export const BYOBU_SPOT_LIKE_INDEX_OFFSET = 1000;

export const BYOBU_CATEGORY_JA = {
  power: "権力・城郭",
  temple: "寺社",
  town: "町並み・祭礼・河川",
  court: "公家・御所",
};

const stripHtml = (html) =>
  (html || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .trim();

/**
 * ① 作品 JSON 固有フィールド → ② rakuchuMotifMaster
 * @param {Record<string, unknown> | null | undefined} spot
 * @param {(typeof import("@/data/rakuchu-rakugai/rakuchuMotifMaster").RAKUCHU_SPOT_MASTERS)[number] | null | undefined} master
 * @param {string} [locale]
 */
function resolveByobuSpotCategoryLabel(spot, master, locale = "ja") {
  if (!spot) return null;
  const genericKindLabel = getGenericSpotKindLabel(spot, locale);
  if (genericKindLabel) return genericKindLabel;
  const localizeKnown = (raw) => {
    const key = String(raw || "").trim();
    const mapped = KNOWN_CATEGORY_LABELS[key];
    if (!mapped) return key;
    return mapped[locale] || mapped.en || key;
  };
  const fromSpot = getLocalizedField(spot, "category", locale);
  if (fromSpot) return localizeKnown(fromSpot);
  const rawCategory = master?.category || null;
  if (!rawCategory) return null;
  if (locale === "ja") {
    return localizeKnown(BYOBU_CATEGORY_JA[rawCategory] || rawCategory);
  }
  return localizeKnown(rawCategory);
}

/**
 * ① 作品 JSON → ② rakuchuMotifMaster（ja 以外は自言語 → en → ja）
 * @param {Record<string, unknown> | null | undefined} spot
 * @param {(typeof import("@/data/rakuchu-rakugai/rakuchuMotifMaster").RAKUCHU_SPOT_MASTERS)[number] | null | undefined} master
 * @param {string} [locale]
 */
function resolveByobuSpotSummary(spot, master, locale = "ja") {
  if (!spot) return "";
  const fromSpot =
    resolveSpotLocalizedDescription(spot, locale) ||
    getLocalizedField(spot, "summary", locale);
  if (fromSpot) return String(fromSpot);
  if (master) {
    if (locale === "ja") {
      return master.summaryJa || master.summaryEn || "";
    }
    if (isZhLocale(locale)) {
      const zh =
        master.summaryZh ||
        master.summary_zh ||
        master.summaryZhHans ||
        master.summary_zhHans;
      if (zh) return String(zh);
    }
    return master.summaryEn || master.summaryJa || "";
  }
  return "";
}

/**
 * @param {object} opts
 */
function hasSceneCommentaryData(data) {
  if (!data || typeof data !== "object") return false;
  if (
    Array.isArray(data.emakis) &&
    data.emakis.some((slice) => slice?.cat === "ekotoba")
  ) {
    return true;
  }
  if (Array.isArray(data.panels) && data.panels.length > 0) return true;
  return false;
}

export function useByobuSpotCommentary({
  data,
  allSpots,
  selectedSpot,
  navIndex,
  viewMode,
  locale,
  titleen,
  onSelectSpot,
  setViewMode,
  setExpanded,
  setClosed,
  setIsFolkloreOpen,
}) {
  // 1. スポットガイド有無・表示モード（未選択=段解説 / 選択中=スポット解説）
  const hasSpots =
    isSpotGuideScroll(data) &&
    Array.isArray(allSpots) &&
    allSpots.length > 0;
  const hasSceneCommentary = useMemo(
    () => hasSceneCommentaryData(data),
    [data]
  );
  const isByobuSpotMode = hasSpots && Boolean(selectedSpot);

  // 2. 選択中スポットエントリの解決
  const activeByobuSpotEntry = useMemo(() => {
    if (!isByobuSpotMode || !selectedSpot) return null;
    const i = allSpots.findIndex(
      (row) =>
        row.spot?.id && String(row.spot.id) === String(selectedSpot.id)
    );
    if (i >= 0) {
      return { ...allSpots[i], index: i };
    }
    return {
      spot: selectedSpot,
      linkId: navIndex,
      sliceIndex: navIndex,
      spotGlobalIndex: 0,
      index: 0,
    };
  }, [isByobuSpotMode, allSpots, selectedSpot, navIndex]);

  const activeByobuSpot = isByobuSpotMode
    ? activeByobuSpotEntry?.spot ?? selectedSpot ?? null
    : null;

  const effectiveSpot = isByobuSpotMode
    ? activeByobuSpot ?? selectedSpot
    : selectedSpot;

  // 3. スポット目次行（viewMode=index 時のみ生成）
  const spotIndexRows = useMemo(() => {
    if (!isByobuSpotMode || viewMode !== "index") return [];
    return allSpots.map((row) => {
      const spot = row.spot;
      const rowTitle = getLocalizedSpotName(spot, locale);
      const master =
        typeof titleen === "string" && titleen.startsWith("rakuchu_rakugai")
          ? getMasterByRawSpotId(spot.id)
          : null;
      const desc = resolveByobuSpotSummary(spot, master, locale);
      const rawX = spot?.x;
      const rawY = spot?.y;
      const hasCoords =
        rawX !== null &&
        rawX !== undefined &&
        rawX !== "" &&
        rawY !== null &&
        rawY !== undefined &&
        rawY !== "" &&
        Number.isFinite(Number(rawX)) &&
        Number.isFinite(Number(rawY));
      return {
        linkId: row.linkId,
        title: rowTitle,
        desc: stripHtml(String(desc || "")),
        coords: hasCoords
          ? `x: ${Number(rawX).toFixed(1)}%, y: ${Number(rawY).toFixed(1)}%`
          : null,
        thumb: row.sliceSrc
          ? buildCloudflareImageUrl(row.sliceSrc, [], {
              purpose: "display",
              requestWidth: 800,
            })
          : null,
      };
    });
  }, [viewMode, isByobuSpotMode, allSpots, locale, titleen]);

  const spotActiveIndex = useMemo(() => {
    if (!isByobuSpotMode || !effectiveSpot?.id) return 0;
    if (activeByobuSpotEntry?.index != null) {
      return activeByobuSpotEntry.index;
    }
    const i = allSpots.findIndex(
      (row) =>
        row.spot?.id && String(row.spot.id) === String(effectiveSpot.id)
    );
    return i >= 0 ? i : 0;
  }, [isByobuSpotMode, allSpots, effectiveSpot?.id, activeByobuSpotEntry?.index]);

  const spotLikeSceneIndex = useMemo(() => {
    if (!activeByobuSpotEntry || activeByobuSpotEntry.index == null) {
      return null;
    }
    return BYOBU_SPOT_LIKE_INDEX_OFFSET + activeByobuSpotEntry.index;
  }, [activeByobuSpotEntry]);

  // 4. マスタ連携（カテゴリ・本文フォールバック）
  const rakuchuSpotMaster = useMemo(() => {
    const spot = effectiveSpot;
    if (!spot) return null;
    if (typeof titleen !== "string" || !titleen.startsWith("rakuchu_rakugai")) {
      return null;
    }
    return getMasterByRawSpotId(spot.id) || null;
  }, [effectiveSpot, titleen]);

  const spotDisplay = useMemo(() => {
    const spot = effectiveSpot;
    if (!spot) return null;
    const spotTitle = getLocalizedSpotName(spot, locale);
    const spotBody = resolveByobuSpotSummary(spot, rakuchuSpotMaster, locale);
    const categoryLabel = resolveByobuSpotCategoryLabel(
      spot,
      rakuchuSpotMaster,
      locale
    );
    return {
      spotTitle,
      spotBody: stripHtml(String(spotBody || "")),
      categoryLabel,
      kindLabel: getGenericSpotKindLabel(spot, locale) || null,
    };
  }, [effectiveSpot, rakuchuSpotMaster, locale, titleen]);

  const resolveSpotTitle = (row) => {
    const spot = row?.spot;
    if (!spot) return "";
    return getLocalizedSpotName(spot, locale);
  };

  const prevSpot = useMemo(() => {
    if (!isByobuSpotMode || spotActiveIndex <= 0) return null;
    const index = spotActiveIndex - 1;
    const row = allSpots[index];
    if (!row?.spot) return null;
    return { index, title: resolveSpotTitle(row) };
  }, [isByobuSpotMode, spotActiveIndex, allSpots, locale]);

  const nextSpot = useMemo(() => {
    if (!isByobuSpotMode || spotActiveIndex >= allSpots.length - 1) {
      return null;
    }
    const index = spotActiveIndex + 1;
    const row = allSpots[index];
    if (!row?.spot) return null;
    return { index, title: resolveSpotTitle(row) };
  }, [isByobuSpotMode, spotActiveIndex, allSpots, locale]);

  // 5. スポット間ナビゲーション
  const handleNavigateSpot = (spotIdx) => {
    const entry = allSpots[spotIdx];
    if (!entry?.spot) return;
    onSelectSpot?.(entry.spot);
    setViewMode("commentary");
    setExpanded?.(true);
    setClosed?.(false);
    setIsFolkloreOpen?.(false);
  };

  const byobuChapterTitle = () => {
    if (!isByobuSpotMode) return null;
    return spotDisplay?.spotTitle || null;
  };

  const { crossEditionLinks, hubComparisonLink } = useMemo(
    () =>
      resolveByobuSpotLinkChips(
        effectiveSpot?.id,
        data?.titleen || titleen,
        locale
      ),
    [effectiveSpot?.id, data?.titleen, titleen, locale]
  );

  return {
    isByobuSpotMode,
    hasSpots,
    hasSceneCommentary,
    spotCount: Array.isArray(allSpots) ? allSpots.length : 0,
    activeByobuSpotEntry,
    activeByobuSpot,
    effectiveSpot,
    spotIndexRows,
    spotActiveIndex,
    rakuchuSpotMaster,
    spotDisplay,
    prevSpot,
    nextSpot,
    handleNavigateSpot,
    byobuChapterTitle,
    crossEditionLinks,
    hubComparisonLink,
    spotLikeSceneIndex,
  };
}