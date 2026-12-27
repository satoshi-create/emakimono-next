import { useState } from "react";
import { ALL_QUIZZES, findQuizForScrollKey } from "@/data/quiz/index";
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";
import { ChaptersTitle } from "@/utils/emakiChapterText";
import { buildSceneShellStyle } from "@/utils/emakiContentWindow";
import { isByobuScroll } from "@/utils/isByobuScroll";

function usesPanelChapterGuards(data) {
  if (Array.isArray(data?.panels) && data.panels.length > 0) return true;
  return data?.readingDirection === "ltr";
}

function sceneChapterKeyForPill(data, item) {
  if (item?.scene_chapter != null && String(item.scene_chapter).trim() !== "") {
    return String(item.scene_chapter);
  }
  const globalIdx = item?.global_index;
  if (
    Number.isFinite(Number(globalIdx)) &&
    Array.isArray(data?.panels) &&
    data.panels.length > 0
  ) {
    const panel = data.panels.find((p) => {
      const range = p?.slice_range;
      if (!Array.isArray(range) || range.length < 1) return false;
      return Number(range[0]) === Number(globalIdx);
    });
    if (panel?.chapter_id != null) return String(panel.chapter_id);
  }
  return item?.chapter;
}

function shouldShowSceneChapterPill(data, item) {
  if (!usesPanelChapterGuards(data)) return true;
  if (item?.chapter_pill) return true;
  const chapters = data?.chapters;
  if (!Array.isArray(chapters) || chapters.length === 0) return false;
  const globalIdx = item?.global_index;
  for (const ch of chapters) {
    const range = ch?.range;
    if (!Array.isArray(range) || range.length < 2) continue;
    const start = Number(range[0]);
    if (!Number.isFinite(start)) continue;
    if (Number(globalIdx) === start) return true;
    if (
      globalIdx == null &&
      item?.chapter != null &&
      String(ch.chapter) === String(item.chapter) &&
      start === 1
    ) {
      return true;
    }
  }
  return false;
}

export function useSwitcherEmakiState({
  cat,
  data,
  item,
  index,
  locale,
  orientation,
  toggleFullscreen,
  chapterToggle,
  floatLandscape,
  ebikiPickerEnabled,
  portraitSplit = false,
}) {
  const { isEditSpotsMode } = useSpotEditQueryMode();

  const [activeSliceIdx, setActiveSliceIdx] = useState(null);

  const isSupportedCat = cat === "image" || cat === "ekotoba";
  const isImage = cat === "image";

  const quizDef = findQuizForScrollKey(data, ALL_QUIZZES);
  const hasQuizPanoramaTarget = Boolean(
    quizDef?.questions?.some((q) => q?.target)
  );
  const hasPanoramaDataSpots = Boolean(
    (Array.isArray(data?.spots) && data.spots.length > 0) ||
      (Array.isArray(data?.emakis) &&
        data.emakis.some((s) => Array.isArray(s?.spots) && s.spots.length > 0)) ||
      hasQuizPanoramaTarget
  );
  const usePanoramaSpots = hasPanoramaDataSpots;

  const {
    chapter,
    genji_chapter: genjiChapter,
    title: itemTitle,
    title_zh: itemTitleZh,
    title_fr: itemTitleFr,
    title_es: itemTitleEs,
    title_ko: itemTitleKo,
  } = item ?? {};
  const panelGuards = usesPanelChapterGuards(data);
  const chapterLookup = panelGuards ? sceneChapterKeyForPill(data, item) : chapter;
  const panelsArg = data?.panels;
  const titleField =
    locale === "ja"
      ? "title"
      : locale === "en"
        ? "titleen"
        : locale === "zh-Hans"
          ? "title_zh"
          : `title_${locale}`;
  const chapterTitleFromTexts =
    locale === "ja"
      ? ChaptersTitle(
          data?.titleen,
          data?.title,
          chapterLookup,
          "title",
          genjiChapter,
          panelsArg
        )
      : ChaptersTitle(
          data?.titleen,
          data?.title,
          chapterLookup,
          titleField,
          genjiChapter,
          panelsArg
        ) ||
        ChaptersTitle(
          data?.titleen,
          data?.title,
          chapterLookup,
          "titleen",
          genjiChapter,
          panelsArg
        );
  const chapterFieldFallback = (() => {
    if (!item) return "";
    if (locale === "ja") {
      return String(item.chapter || itemTitle || "").trim();
    }
    const locKey = `chapter_${locale}`;
    return String(
      item[locKey] || item.chapteren || item.chapter || ""
    ).trim();
  })();
  const itemTitleFallback =
    locale === "ja"
      ? itemTitle
      : locale === "en"
        ? itemTitle
        : locale === "ko"
          ? itemTitleKo || itemTitle
          : locale === "zh-Hans"
            ? itemTitleZh || itemTitle
            : locale === "fr"
              ? itemTitleFr || itemTitle
              : locale === "es"
                ? itemTitleEs || itemTitle
                : itemTitle;
  const chapterTitle =
    chapterTitleFromTexts ||
    (panelGuards ? "" : chapterFieldFallback || itemTitleFallback || "");

  const isByobu = isByobuScroll(data);
  const sectionStyle = buildSceneShellStyle(item, {
    toggleFullscreen,
    orientation,
    floatLandscape,
    isByobu,
    portraitSplit,
  });

  const spots = isImage && !usePanoramaSpots ? item?.spots : null;
  const isPortraitViewport = orientation === "portrait";
  const showChapterTitle = Boolean(
    chapterTitle &&
      chapterToggle &&
      !isPortraitViewport &&
      !isByobu &&
      data?.typeen !== "birdseye" &&
      shouldShowSceneChapterPill(data, item)
  );

  const needsRelativeLayer = Boolean(
    spots?.length ||
      isEditSpotsMode ||
      ebikiPickerEnabled ||
      showChapterTitle
  );
  const hasSpotOverflow = Boolean(spots?.length || isEditSpotsMode);

  const imageSectionStyle = needsRelativeLayer
    ? {
        ...sectionStyle,
        position: "relative",
        overflow: hasSpotOverflow ? "visible" : sectionStyle?.overflow,
        zIndex: activeSliceIdx === index ? 40 : undefined,
      }
    : sectionStyle;

  const activeSectionStyle = isImage ? imageSectionStyle : sectionStyle;
  const sectionWithChapterStyle = showChapterTitle
    ? { ...activeSectionStyle, position: "relative" }
    : activeSectionStyle;

  return {
    isSupportedCat,
    isImage,
    isByobu,
    isEditSpotsMode,
    chapterTitle,
    showChapterTitle,
    spots,
    sectionStyle,
    sectionWithChapterStyle,
    setActiveSliceIdx,
  };
}