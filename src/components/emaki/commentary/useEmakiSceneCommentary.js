import { getLocalizedField } from "@/utils/emakiDisplayTitle";
/**
 * 絵巻モード: 段解説・詞書タブ・絵引・探索・目次のロジック。
 */
import * as gtag from "@/libs/api/gtag";
import { ChaptersTitle } from "@/utils/func";
import {
  getChapterCustomData,
  getChapterFieldRaw,
} from "@/utils/emakiChapterText";
import { findEmakiLinkIdForPanel } from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import { findRelatedScenesByMotif } from "@/utils/motifNetwork";
import { isKusouzuScroll } from "@/utils/buildKusouzuHubData";
import useFolkloreForScroll from "@/hooks/emaki/useFolkloreForScroll";
import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";
import { resolveEbikiScrollTarget } from "@/utils/resolveQuizJump";
import { triggerEbikiSpotlight } from "@/utils/triggerEbikiSpotlight";
import { getLocalizedSpotName } from "@/utils/emakiDisplayTitle";
import { getMasterByRawSpotId } from "@/data/rakuchu-rakugai/rakuchuMotifMaster";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export const TEXT_MODES = ["gendaibun", "kobun", "desc", "tansaku"];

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
 * @param {object} opts
 */
export function useEmakiSceneCommentary({
  data,
  navIndex,
  router,
  locale,
  titleen,
  title,
  handleToId,
  viewMode,
  setViewMode,
  setExpanded,
  setClosed,
  selectedSpot,
  isByobuSpotMode,
  onIdlePauseChange,
  isFolkloreOpen,
  setIsFolkloreOpen,
  isLtr = false,
}) {
  const { era, eraen } = data;
  const { getItemsForChapter, getItemById, hasFolklore } =
    useFolkloreForScroll(titleen);
  const [folkloreItem, setFolkloreItem] = useState(null);

  const isGenji = typeof titleen === "string" && titleen.includes("genji");
  const isKusouzu = isKusouzuScroll(data);
  const emakis = useMemo(() => data.emakis || [], [data.emakis]);

  const ebikiAppliedRef = useRef(null);

  // 1. ディープリンク `?ebiki={item_id}`
  useEffect(() => {
    const raw = router.query?.ebiki;
    if (!raw || !hasFolklore) return undefined;
    const id = String(Array.isArray(raw) ? raw[0] : raw).trim();
    if (!id) return undefined;
    const found = getItemById(id);
    if (!found) return undefined;
    if (ebikiAppliedRef.current === id) return undefined;
    const target = resolveEbikiScrollTarget(emakis, found);
    if (!target) return undefined;
    ebikiAppliedRef.current = id;
    handleToId(target.linkId, {
      realign: false,
      offsetPercent: target.offsetPercent,
      behavior: "smooth",
    });
    triggerEbikiSpotlight(target.linkId, target.offsetPercent);
    setFolkloreItem(found);
  }, [router.query?.ebiki, hasFolklore, getItemById, emakis, handleToId]);

  const filterEkotobas = useMemo(
    () => emakis.filter((item) => item.cat === "ekotoba"),
    [emakis]
  );

  // 2. 章サムネイルマップ
  const chapterThumbMap = useMemo(() => {
    const map = new Map();
    let currentChapter = null;
    let leadingSrc = null;
    emakis.forEach((item) => {
      if (item.cat === "ekotoba") {
        if (currentChapter === null && leadingSrc) {
          map.set(item.chapter, leadingSrc);
        }
        currentChapter = item.chapter;
      } else if (item.cat === "image" && item.src) {
        if (currentChapter === null) {
          if (!leadingSrc) leadingSrc = item.src;
        } else if (!map.has(currentChapter)) {
          map.set(currentChapter, item.src);
        }
      }
    });
    return map;
  }, [emakis]);

  const activeIndex = useMemo(() => {
    if (filterEkotobas.length === 0) return -1;
    let current = 0;
    filterEkotobas.forEach((item, i) => {
      if (item.linkId <= navIndex) current = i;
    });
    return current;
  }, [filterEkotobas, navIndex]);

  const prevActiveIndexRef = useRef(activeIndex);

  useEffect(() => {
    if (isByobuSpotMode) return;
    if (prevActiveIndexRef.current !== activeIndex) {
      prevActiveIndexRef.current = activeIndex;
      setViewMode("commentary");
      setIsFolkloreOpen(false);
    }
  }, [activeIndex, isByobuSpotMode, setViewMode, setIsFolkloreOpen]);

  // 3. 段目次行
  const indexRows = useMemo(() => {
    const isEn = locale === "en";
    const panelsArg = data?.panels;
    return filterEkotobas.map((item) => ({
      linkId: item.linkId,
      chapter: item.chapter,
      title: isEn
        ? ChaptersTitle(
            titleen,
            title,
            item.chapter,
            "titleen",
            item.genji_chapter,
            panelsArg
          )
        : locale === "zh-Hans"
          ? ChaptersTitle(
              titleen,
              title,
              item.chapter,
              "title_zh",
              item.genji_chapter,
              panelsArg
            ) ||
            ChaptersTitle(
              titleen,
              title,
              item.chapter,
              "titleen",
              item.genji_chapter,
              panelsArg
            )
          : locale !== "ja"
            ? ChaptersTitle(
                titleen,
                title,
                item.chapter,
                `title_${locale}`,
                item.genji_chapter,
                panelsArg
              ) ||
              ChaptersTitle(
                titleen,
                title,
                item.chapter,
                "titleen",
                item.genji_chapter,
                panelsArg
              )
            : ChaptersTitle(
              titleen,
              title,
              item.chapter,
              "title",
              item.genji_chapter,
              panelsArg
            ),
      desc: (() => {
        const rawDesc =
          getChapterFieldRaw(
            titleen,
            title,
            item.chapter,
            locale === "ja"
              ? "desc"
              : locale === "zh-Hans"
                ? "desc_zh"
                : isEn
                  ? "descen"
                  : `desc_${locale}`,
            getLocalizedField(item, "desc", locale),
            item.genji_chapter
          ) ||
          (locale !== "ja" && !isEn
            ? getChapterFieldRaw(
                titleen,
                title,
                item.chapter,
                "descen",
                item.descen || item.desc,
                item.genji_chapter
              )
            : "") ||
          getChapterFieldRaw(
            titleen,
            title,
            item.chapter,
            "descen",
            item.descen || "",
            item.genji_chapter
          ) ||
          item.desc ||
          getChapterFieldRaw(
            titleen,
            title,
            item.chapter,
            locale === "ja"
              ? "gendaibun"
              : locale === "zh-Hans"
                ? "gendaibun_zh"
                : isEn
                  ? "gendaibunen"
                  : `gendaibun_${locale}`,
            item.gendaibun || item.gendaibunen || item.modern || "",
            item.genji_chapter
          ) ||
          item.gendaibun ||
          item.modern ||
          "";
        return stripHtml(String(rawDesc || ""))
          .replace(/\s+/g, " ")
          .trim();
      })(),
      thumb: chapterThumbMap.has(item.chapter)
        ? buildCloudflareImageUrl(chapterThumbMap.get(item.chapter), [], {
            purpose: "display",
            requestWidth: 800,
          })
        : null,
    }));
  }, [viewMode, filterEkotobas, chapterThumbMap, locale, titleen, title, data?.panels]);

  const [textMode, setTextMode] = useState("desc");
  const [selectedMotifId, setSelectedMotifId] = useState(null);
  const [contentTab, setContentTab] = useState("scene");

  // スポット選択時は必ず「バーを開く → 解説ビュー → スポットタブ」に一本化する。
  // 同一ピンの再クリックでも確実に開くよう、id 差分ではなく毎回の選択で開く。
  const openSpotCommentary = useCallback(() => {
    setContentTab("spot");
    setViewMode?.("commentary");
    setExpanded?.(true);
    setClosed?.(false);
  }, [setViewMode, setExpanded, setClosed]);

  useEffect(() => {
    const id = selectedSpot?.id ? String(selectedSpot.id) : null;
    if (id) {
      openSpotCommentary();
    } else {
      setContentTab("scene");
    }
  }, [selectedSpot?.id, openSpotCommentary]);

  // 同一スポット再クリック時は selectedSpot.id が変わらないためイベントでも開く
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onSpotBadgeSelect = () => openSpotCommentary();
    window.addEventListener("emaki:spot-badge-select", onSpotBadgeSelect);
    return () =>
      window.removeEventListener("emaki:spot-badge-select", onSpotBadgeSelect);
  }, [openSpotCommentary]);

  useEffect(() => {
    const paused = isFolkloreOpen || Boolean(folkloreItem);
    onIdlePauseChange?.(paused);
    return () => onIdlePauseChange?.(false);
  }, [isFolkloreOpen, folkloreItem, onIdlePauseChange]);

  const current = filterEkotobas[activeIndex];

  const chapterTexts = useMemo(() => {
    if (!current) {
      return { desc: "", gendaibun: "", kobun: "", kobunHtml: "" };
    }
    const isEn = locale === "en";
    const isZh = locale === "zh-Hans";
    const genjiCh = current.genji_chapter;
    const descField = locale === "ja"
      ? "desc"
      : isZh
        ? "desc_zh"
        : isEn
          ? "descen"
          : `desc_${locale}`;
    const descFallback = getLocalizedField(current, "desc", locale);
    const descRaw =
      getChapterFieldRaw(
        titleen,
        title,
        current.chapter,
        descField,
        descFallback,
        genjiCh
      ) ||
      (locale !== "ja" && !isEn
        ? getChapterFieldRaw(
            titleen,
            title,
            current.chapter,
            "descen",
            current.descen,
            genjiCh
          )
        : "");
    const gendaibunField = locale === "ja"
  ? "gendaibun"
  : isZh
    ? "gendaibun_zh"
    : isEn
      ? "gendaibunen"
      : `gendaibun_${locale}`;
const gendaibunRaw =
  getChapterFieldRaw(
    titleen,
    title,
    current.chapter,
    gendaibunField,
    getLocalizedField(current, "gendaibun", locale),
    genjiCh
  ) ||
  (locale !== "ja"
    ? getChapterFieldRaw(
        titleen,
        title,
        current.chapter,
        "gendaibun",
        current.gendaibun || "",
        genjiCh
      )
    : "");
const kobunField = locale === "ja"
  ? "kobun"
  : isZh
    ? "kobun_zh"
    : isEn
      ? "kobunen"
      : `kobun_${locale}`;
const kobunHtml =
  getChapterFieldRaw(
    titleen,
    title,
    current.chapter,
    kobunField,
    getLocalizedField(current, "kobun", locale),
    genjiCh
  ) ||
  (locale !== "ja" && !isEn
    ? getChapterFieldRaw(
        titleen,
        title,
        current.chapter,
        "kobunen",
        current.kobunen || "",
        genjiCh
      )
    : "");
    return {
      desc: stripHtml(descRaw),
      gendaibun: stripHtml(gendaibunRaw),
      kobun: stripHtml(kobunHtml),
      kobunHtml,
    };
  }, [current, locale, titleen, title]);

  const tansakuData = useMemo(() => {
    if (!current) return null;
    return (
      getChapterCustomData(titleen, current.chapter, "tansaku") ||
      getChapterCustomData(titleen, current.chapter, "sou") ||
      current.tansaku ||
      current.sou ||
      null
    );
  }, [current, titleen]);
  const souData = tansakuData;

  useEffect(() => {
    if (souData && Array.isArray(souData.motifs) && souData.motifs.length > 0) {
      setSelectedMotifId(souData.motifs[0]);
    } else {
      setSelectedMotifId(null);
    }
  }, [souData]);

  const relatedScenes = useMemo(() => {
    if (!selectedMotifId) return [];
    const chapterVal = current?.chapter;
    if (chapterVal == null) return [];
    return findRelatedScenesByMotif(titleen, chapterVal, selectedMotifId);
  }, [selectedMotifId, current, titleen]);

  const availableModes = useMemo(
    () =>
      TEXT_MODES.filter((mode) => {
        if (mode === "desc") return chapterTexts.desc.length > 0;
        if (mode === "tansaku") return Boolean(tansakuData);
        if (mode === "gendaibun") return chapterTexts.gendaibun.length > 0;
        return chapterTexts.kobun.length > 0;
      }),
    [chapterTexts, tansakuData]
  );

  useEffect(() => {
    if (availableModes.length === 0) return;
    if (!availableModes.includes(textMode)) {
      setTextMode(
        availableModes.includes("desc") ? "desc" : availableModes[0]
      );
    }
  }, [availableModes, textMode]);

  // 4. 絵巻上のピン選択スポット表示（非屏風）
  const emakiRakuchuMaster = useMemo(() => {
    if (isByobuSpotMode || !selectedSpot) return null;
    if (typeof titleen !== "string" || !titleen.startsWith("rakuchu_rakugai")) {
      return null;
    }
    return getMasterByRawSpotId(selectedSpot.id) || null;
  }, [isByobuSpotMode, selectedSpot, titleen]);

  const emakiSpotDisplay = useMemo(() => {
    if (isByobuSpotMode || !selectedSpot) return null;
    const spotTitle = getLocalizedSpotName(selectedSpot, locale);
    let spotBody =
      getLocalizedField(selectedSpot, "description", locale) ||
      getLocalizedField(selectedSpot, "summary", locale) ||
      "";
    if (!spotBody && emakiRakuchuMaster) {
      spotBody =
        getLocalizedField(emakiRakuchuMaster, "summary", locale) ||
        emakiRakuchuMaster.summaryEn ||
        emakiRakuchuMaster.summaryJa ||
        "";
    }
    return {
      spotTitle,
      spotBody: stripHtml(String(spotBody || "")),
    };
  }, [isByobuSpotMode, selectedSpot, emakiRakuchuMaster, locale]);

  const activeMode = availableModes.includes(textMode)
    ? textMode
    : availableModes.includes("desc")
      ? "desc"
      : availableModes[0] || "desc";

  const handleTextMode = (mode) => {
    if (
      mode === activeMode &&
      contentTab === "scene" &&
      !isFolkloreOpen &&
      viewMode === "commentary"
    ) {
      return;
    }
    setContentTab("scene");
    setIsFolkloreOpen(false);
    setViewMode("commentary");
    setTextMode(mode);
    if (current) {
      gtag.event("scene_text_mode_change", {
        emaki_title: title,
        emaki_id: titleen,
        scene_index: current.linkId,
        scene_chapter: current.chapter,
        text_mode: mode,
      });
    }
  };

  const handleNavigate = useCallback((ekotobaIndex) => {
    const target = filterEkotobas[ekotobaIndex];
    if (!target) return;
    // 段の読み始め位置へ端揃え（RTL=右端、LTR=左端）。絵引の中央吸着とは分離する。
    handleToId(target.linkId, { edgeAlign: true, isLtr });
    setViewMode("commentary");
    setIsFolkloreOpen(false);
  }, [filterEkotobas, handleToId, isLtr, setViewMode, setIsFolkloreOpen]);

  const [selectedPanelIndex, setSelectedPanelIndex] = useState(null);
  const prevNavIndexRef = useRef(navIndex);
  useEffect(() => {
    if (prevNavIndexRef.current !== navIndex) {
      prevNavIndexRef.current = navIndex;
      setSelectedPanelIndex(null);
    }
  }, [navIndex]);

  const handleNavigatePanel = useCallback(
    (panelIndex) => {
      const panels = data?.panels;
      if (!Array.isArray(panels) || !panels[panelIndex]) return;
      setSelectedPanelIndex(panelIndex);
      const linkId = findEmakiLinkIdForPanel(emakis, panels[panelIndex]);
      if (linkId >= 0 && typeof handleToId === "function") {
        handleToId(linkId, { edgeAlign: true, isLtr });
      }
      setViewMode("commentary");
      setIsFolkloreOpen(false);
    },
    [data?.panels, emakis, handleToId, isLtr, setViewMode, setIsFolkloreOpen]
  );

  const prevSectionIndex = activeIndex > 0 ? activeIndex - 1 : null;
  const nextSectionIndex =
    activeIndex >= 0 && activeIndex < filterEkotobas.length - 1
      ? activeIndex + 1
      : null;

  const handleSectionStep = useCallback(
    (delta) => {
      const target =
        delta < 0 ? prevSectionIndex : delta > 0 ? nextSectionIndex : null;
      if (target != null) handleNavigate(target);
    },
    [prevSectionIndex, nextSectionIndex, handleNavigate]
  );

  const handleFolkloreSelect = (item) => {
    if (!item) return;
    const target = resolveEbikiScrollTarget(emakis, item);
    if (!target || typeof handleToId !== "function") {
      console.warn("[Ebiki] handleToId または targetLinkId が無効です:", {
        target,
        hasHandleToId: typeof handleToId === "function",
        link_id: item.link_id,
        scene_id: item.scene_id,
      });
      return;
    }
    handleToId(target.linkId, {
      realign: false,
      offsetPercent: target.offsetPercent,
      behavior: "smooth",
    });
    triggerEbikiSpotlight(target.linkId, target.offsetPercent);
    setFolkloreItem(item);
  };

  const hasMultipleSections = isByobuSpotMode
    ? false
    : filterEkotobas.length > 1;

  const chapterFolkloreItems =
    hasFolklore && current?.chapter
      ? getItemsForChapter(current.chapter)
      : [];
  const folkloreCount = chapterFolkloreItems.length;

  const sceneThumbSrc =
    current?.chapter && chapterThumbMap.has(current.chapter)
      ? buildCloudflareImageUrl(chapterThumbMap.get(current.chapter), [], {
          purpose: "display",
          requestWidth: 800,
        })
      : null;

  const emakiChapterTitle = () => {
    if (!current) return "";
    const panelsArg = data?.panels;
    const fromTexts =
      locale === "ja"
        ? ChaptersTitle(
            titleen,
            title,
            current.chapter,
            "title",
            current.genji_chapter,
            panelsArg
          )
        : ChaptersTitle(
            titleen,
            title,
            current.chapter,
            locale === "en"
              ? "titleen"
              : locale === "zh-Hans"
                ? "title_zh"
                : `title_${locale}`,
            current.genji_chapter,
            panelsArg
          ) ||
          ChaptersTitle(
            titleen,
            title,
            current.chapter,
            "titleen",
            current.genji_chapter,
            panelsArg
          );
    if (fromTexts) return fromTexts;
    if (locale === "ja") {
      return String(current.chapter || "").trim();
    }
    const locKey = `chapter_${locale}`;
    return String(
      current[locKey] || current.chapteren || current.chapter || ""
    ).trim();
  };

  return {
    isGenji,
    isKusouzu,
    era,
    eraen,
    structure: data?.originalStructure,
    current,
    filterEkotobas,
    activeIndex,
    indexRows,
    chapterTexts,
    tansakuData,
    souData,
    relatedScenes,
    selectedMotifId,
    setSelectedMotifId,
    availableModes,
    textMode,
    activeMode,
    contentTab,
    setContentTab,
    folkloreItem,
    setFolkloreItem,
    isFolkloreOpen,
    setIsFolkloreOpen,
    hasFolklore,
    handleTextMode,
    handleNavigate,
    selectedPanelIndex,
    handleNavigatePanel,
    handleSectionStep,
    isLtr,
    handleFolkloreSelect,
    hasMultipleSections,
    chapterFolkloreItems,
    folkloreCount,
    sceneThumbSrc,
    emakiSpotDisplay,
    emakiChapterTitle,
  };
}