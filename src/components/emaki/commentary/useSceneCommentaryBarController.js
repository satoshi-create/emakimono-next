/**
 * SceneCommentaryBar — 状態・副作用・イベントハンドラ・表示用派生値。
 */
import * as gtag from "@/libs/api/gtag";
import { AppContext } from "@/context/AppContext";
import FolkloreDetailSheet from "@/components/emaki/folklore/FolkloreDetailSheet";
import CommentarySectionIndex from "@/components/emaki/commentary/CommentarySectionIndex";
import { resolveActivePanel } from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import {
  buildViewerThemeStyle,
  resolveViewerLayoutMode,
} from "@/theme/colorMode";
import { emakiDisplayTitle, getLocalizedSpotName } from "@/utils/emakiDisplayTitle";
import {
  useCommentaryBarShell,
  useCommentaryBarMetrics,
  isCompactViewport,
} from "@/components/emaki/commentary/useCommentaryBarShell";
import { useByobuSpotCommentary } from "@/components/emaki/commentary/useByobuSpotCommentary";
import { useEmakiSceneCommentary } from "@/components/emaki/commentary/useEmakiSceneCommentary";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/router";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "next-i18next";
import { useViewerChromeVariant } from "@/hooks/emaki/useViewerChromeVariant";

function toPlainText(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(toPlainText).join("");
  if (typeof node === "object" && node.props && node.props.children !== undefined) {
    return toPlainText(node.props.children);
  }
  return "";
}

export function useSceneCommentaryBarController({
  data,
  navIndex,
  isFullscreen = false,
  commentaryFloating = false,
  entryContainerRef,
  isPlayMode = false,
  onIdlePauseChange,
  onIdleActivity,
  selectedSpot = null,
  onClearSelectedSpot,
  allSpots = [],
  onSelectSpot,
  isZoomed = false,
  isMobileLandscape = false,
}) {
  const { handleToId, orientation } = useContext(AppContext);
  const router = useRouter();
  const { locale } = router;
  const { t } = useTranslation("common");
  const { title, titleen } = data;
  const isLtr = data?.readingDirection === "ltr";
  const { isPortraitLike, isShortUI, isImmersed } = useViewerChromeVariant({
    orientation,
    isMobileLandscape,
    isZoomed,
    isFullscreen,
  });

  const [isFolkloreOpen, setIsFolkloreOpen] = useState(false);
  const [isZoomCleanMode, setIsZoomCleanMode] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onZoomCleanMode = (e) => {
      setIsZoomCleanMode(Boolean(e?.detail?.clean));
    };
    window.addEventListener("emaki:zoom-clean-mode", onZoomCleanMode);
    return () =>
      window.removeEventListener("emaki:zoom-clean-mode", onZoomCleanMode);
  }, []);

  const shell = useCommentaryBarShell({
    isFullscreen,
    commentaryFloating,
    entryContainerRef,
    orientation,
    setIsFolkloreOpen,
    isFolkloreOpen,
    workKey: titleen,
    isLtr,
    forceOpen: isPortraitLike && !isZoomed && !isFullscreen,
  });

  const onSelectSpotFromCommentary = useCallback(
    (spot) => {
      onSelectSpot?.(spot);
    },
    [onSelectSpot]
  );

  const selectedSpotId =
    selectedSpot?.id != null ? String(selectedSpot.id) : null;
  const spotOpenAtRef = useRef(0);
  useEffect(() => {
    if (!selectedSpotId) return;
    spotOpenAtRef.current = Date.now();
  }, [selectedSpotId]);

  useEffect(() => {
    const onBadgeSelect = () => {
      spotOpenAtRef.current = Date.now();
    };
    window.addEventListener("emaki:spot-badge-select", onBadgeSelect);
    return () =>
      window.removeEventListener("emaki:spot-badge-select", onBadgeSelect);
  }, []);

  useEffect(() => {
    const onCommentaryOpen = () => shell.openCommentary();
    window.addEventListener("emaki:commentary-open", onCommentaryOpen);
    return () =>
      window.removeEventListener("emaki:commentary-open", onCommentaryOpen);
  }, [shell.openCommentary]);

  useEffect(() => {
    const onSectionIndexOpen = () => shell.openIndexModal();
    window.addEventListener("emaki:section-index-open", onSectionIndexOpen);
    return () =>
      window.removeEventListener("emaki:section-index-open", onSectionIndexOpen);
  }, [shell.openIndexModal]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    window.dispatchEvent(
      new CustomEvent("emaki:commentary-state", {
        detail: { open: !shell.closed },
      })
    );
    return undefined;
  }, [shell.closed]);

  const barWrapRef = shell.wrapRef;
  const zoomOutsideTapRef = useRef(null);

  useEffect(() => {
    const canDismissOutside = isImmersed;
    if (shell.closed || !canDismissOutside) return undefined;

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      zoomOutsideTapRef.current = {
        x: e.clientX,
        y: e.clientY,
        inside: Boolean(barWrapRef.current?.contains(e.target)),
      };
    };

    const onPointerUp = (e) => {
      if (e.button !== 0) return;
      const start = zoomOutsideTapRef.current;
      zoomOutsideTapRef.current = null;
      if (!start) return;
      if (!isCompactViewport()) return;
      if (start.inside || barWrapRef.current?.contains(e.target)) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 8) return;
      shell.setClosed(true);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerUp, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerUp, true);
    };
  }, [
    shell.closed,
    isImmersed,
    shell.setClosed,
    barWrapRef,
  ]);

  const wasZoomedRef = useRef(isZoomed);
  const wasOpenBeforeZoomRef = useRef(false);
  useEffect(() => {
    if (!wasZoomedRef.current && isZoomed) {
      const isTouchOrTablet =
        typeof window !== "undefined" &&
        (window.matchMedia("(pointer: coarse)").matches ||
          window.innerWidth <= 1023);
      const isRecentSpotOpen = Date.now() - spotOpenAtRef.current < 2000;
      const shouldAutoClose = !isRecentSpotOpen && (isShortUI || isTouchOrTablet);
      wasOpenBeforeZoomRef.current = shouldAutoClose && !shell.closed;
      if (shouldAutoClose) shell.setClosed(true);
    }
    if (wasZoomedRef.current && !isZoomed) {
      if (wasOpenBeforeZoomRef.current || isPortraitLike) {
        shell.setClosed(false);
        shell.setExpanded(true);
      }
      wasOpenBeforeZoomRef.current = false;
    }
    wasZoomedRef.current = isZoomed;
  }, [
    isZoomed,
    shell.closed,
    shell.setClosed,
    shell.setExpanded,
    isShortUI,
    isPortraitLike,
  ]);

  const byobu = useByobuSpotCommentary({
    data,
    allSpots,
    selectedSpot,
    navIndex,
    viewMode: shell.viewMode,
    locale,
    titleen,
    onSelectSpot: onSelectSpotFromCommentary,
    onClearSelectedSpot,
    setViewMode: shell.setViewMode,
    setExpanded: shell.setExpanded,
    setClosed: shell.setClosed,
    setIsFolkloreOpen,
  });

  const emaki = useEmakiSceneCommentary({
    data,
    navIndex,
    router,
    locale,
    titleen,
    title,
    handleToId,
    viewMode: shell.viewMode,
    setViewMode: shell.setViewMode,
    setExpanded: shell.setExpanded,
    setClosed: shell.setClosed,
    selectedSpot,
    isByobuSpotMode: byobu.isByobuSpotMode,
    onIdlePauseChange,
    isFolkloreOpen,
    setIsFolkloreOpen,
    isLtr,
  });

  useCommentaryBarMetrics({
    barRef: shell.barRef,
    wrapRef: shell.wrapRef,
    entryContainerRef,
    expanded: shell.expanded,
    closed: shell.closed,
    textMode: emaki.textMode,
    contentTab: emaki.contentTab,
    isFolkloreOpen,
    viewMode: shell.viewMode,
    cardPos: shell.cardPos,
    selectedSpot,
    barFloats: shell.cardFloats,
    orientation,
  });

  const hasMultipleSections = byobu.isByobuSpotMode
    ? allSpots.length > 1
    : emaki.hasMultipleSections;

  const currentSliceItem = Array.isArray(data?.emakis)
    ? data.emakis[navIndex]
    : null;
  const activeSliceNumber = (() => {
    const emakis = data?.emakis;
    if (!Array.isArray(emakis)) {
      return (
        emaki.current?.panel_id ??
        emaki.current?.id ??
        emaki.current?.index ??
        (typeof navIndex === "number" ? navIndex + 1 : 1)
      );
    }
    const imageOrdinal = emakis
      .slice(0, navIndex + 1)
      .filter((e) => e.cat === "image").length;
    if (currentSliceItem?.cat === "image") {
      const direct =
        currentSliceItem.panel_id ??
        currentSliceItem.id ??
        currentSliceItem.scene_id ??
        currentSliceItem.index;
      if (direct != null && Number.isFinite(Number(direct))) {
        return Number(direct);
      }
      return imageOrdinal > 0 ? imageOrdinal : 1;
    }
    if (currentSliceItem?.cat === "ekotoba") {
      const nextImage = emakis.slice(navIndex + 1).find((e) => e.cat === "image");
      if (nextImage) {
        const n =
          nextImage.panel_id ?? nextImage.id ?? nextImage.scene_id ?? nextImage.index;
        if (n != null && Number.isFinite(Number(n))) return Number(n);
      }
      return imageOrdinal > 0 ? imageOrdinal : 1;
    }
    return (
      emaki.current?.panel_id ??
      emaki.current?.id ??
      emaki.current?.index ??
      (imageOrdinal > 0 ? imageOrdinal : 1)
    );
  })();

  const sectionSwipeRef = useRef(null);
  const canPanelSwipe =
    isPortraitLike &&
    !byobu.isByobuSpotMode &&
    emaki.contentTab === "panel" &&
    Array.isArray(data?.panels) &&
    data.panels.length > 1;

  const canSpotSwipe =
    isPortraitLike &&
    byobu.isByobuSpotMode &&
    Array.isArray(allSpots) &&
    allSpots.length > 1;

  const canSectionSwipe =
    isPortraitLike &&
    !byobu.isByobuSpotMode &&
    (canPanelSwipe || hasMultipleSections);

  const canBarSwipe = canSpotSwipe || canSectionSwipe;

  const onSectionSwipeStart = useCallback(
    (e) => {
      if (!canBarSwipe || !e.touches?.[0]) return;
      const touch = e.touches[0];
      sectionSwipeRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        fired: false,
      };
    },
    [canBarSwipe]
  );

  const onSectionSwipeEnd = useCallback(
    (e) => {
      const start = sectionSwipeRef.current;
      sectionSwipeRef.current = null;
      if (!canBarSwipe || !start || start.fired) return;
      const touch = e.changedTouches?.[0];
      if (!touch) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (!(Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4)) return;
      start.fired = true;
      const goNext = isLtr ? dx < 0 : dx > 0;
      if (canSpotSwipe) {
        const nextSpotIdx = byobu.spotActiveIndex + (goNext ? 1 : -1);
        if (nextSpotIdx >= 0 && nextSpotIdx < allSpots.length) {
          byobu.handleNavigateSpot(nextSpotIdx);
        }
        return;
      }
      if (canPanelSwipe) {
        const panels = data.panels;
        const hasExplicit =
          Number.isInteger(emaki.selectedPanelIndex) &&
          emaki.selectedPanelIndex >= 0 &&
          emaki.selectedPanelIndex < panels.length;
        const activePanel = hasExplicit
          ? panels[emaki.selectedPanelIndex]
          : (resolveActivePanel(panels, activeSliceNumber) ?? panels[0]);
        const cur = hasExplicit
          ? emaki.selectedPanelIndex
          : Math.max(0, panels.indexOf(activePanel));
        const nextIdx = goNext ? cur + 1 : cur - 1;
        if (nextIdx >= 0 && nextIdx < panels.length) {
          emaki.handleNavigatePanel?.(nextIdx);
        }
        return;
      }
      emaki.handleSectionStep(goNext ? 1 : -1);
    },
    [
      canBarSwipe,
      canSpotSwipe,
      canPanelSwipe,
      isLtr,
      data?.panels,
      allSpots.length,
      byobu.spotActiveIndex,
      byobu.handleNavigateSpot,
      emaki.selectedPanelIndex,
      emaki.handleNavigatePanel,
      emaki.handleSectionStep,
      activeSliceNumber,
    ]
  );

  const onSectionSwipeCancel = useCallback(() => {
    sectionSwipeRef.current = null;
  }, []);

  const isPortraitInlineShell =
    isPortraitLike && !shell.cardFloats;

  const isEmpty = !emaki.current && !byobu.isByobuSpotMode;

  const panelsForNav =
    !byobu.isByobuSpotMode &&
    emaki.contentTab === "panel" &&
    Array.isArray(data?.panels) &&
    data.panels.length > 0
      ? data.panels
      : null;
  const sectionPageLabel = (() => {
    if (
      byobu.isByobuSpotMode &&
      byobu.activeByobuSpot &&
      Array.isArray(allSpots) &&
      allSpots.length > 0 &&
      Number.isInteger(byobu.spotActiveIndex) &&
      byobu.spotActiveIndex >= 0
    ) {
      return `${byobu.spotActiveIndex + 1} / ${allSpots.length}`;
    }
    if (panelsForNav) {
      if (
        Number.isInteger(emaki.selectedPanelIndex) &&
        emaki.selectedPanelIndex >= 0 &&
        emaki.selectedPanelIndex < panelsForNav.length
      ) {
        return `${emaki.selectedPanelIndex + 1} / ${panelsForNav.length}`;
      }
      const activePanel =
        resolveActivePanel(panelsForNav, activeSliceNumber) ?? panelsForNav[0];
      const idx = panelsForNav.indexOf(activePanel);
      if (idx >= 0) return `${idx + 1} / ${panelsForNav.length}`;
      return `1 / ${panelsForNav.length}`;
    }
    if (
      !byobu.isByobuSpotMode &&
      Array.isArray(emaki.indexRows) &&
      emaki.indexRows.length > 1 &&
      Number.isInteger(emaki.activeIndex) &&
      emaki.activeIndex >= 0
    ) {
      return `${emaki.activeIndex + 1} / ${emaki.indexRows.length}`;
    }
    return null;
  })();

  const carouselNav = (() => {
    if (byobu.isByobuSpotMode) {
      if (
        !byobu.activeByobuSpot ||
        !Array.isArray(allSpots) ||
        allSpots.length <= 1
      ) {
        return null;
      }
      const prev = byobu.prevSpot;
      const next = byobu.nextSpot;
      const leftItem = isLtr ? prev : next;
      const rightItem = isLtr ? next : prev;
      const emptyPrev =
        locale === "ja" ? "前のスポットなし" : "No previous spot";
      const emptyNext =
        locale === "ja" ? "次のスポットなし" : "No next spot";
      return {
        ariaLabel:
          locale === "ja" ? "前後のスポットへ移動" : "Spot navigation",
        left: leftItem ? { idx: leftItem.index, title: leftItem.title } : null,
        right: rightItem
          ? { idx: rightItem.index, title: rightItem.title }
          : null,
        emptyLeft: isLtr ? emptyPrev : emptyNext,
        emptyRight: isLtr ? emptyNext : emptyPrev,
        onNavigate: (idx) => byobu.handleNavigateSpot(idx),
      };
    }

    const panels = data?.panels;
    const usePanelNav =
      emaki.contentTab === "panel" &&
      Array.isArray(panels) &&
      panels.length > 1;
    const useChapterNav =
      !usePanelNav &&
      hasMultipleSections &&
      Array.isArray(emaki.indexRows) &&
      emaki.indexRows.length > 1;
    if (!usePanelNav && !useChapterNav) return null;

    let leftItem = null;
    let rightItem = null;
    let onNavigate = null;
    let ariaLabel =
      locale === "ja" ? "前後の段へ移動" : "Section navigation";
    let emptyLeft = locale === "ja" ? "前の段なし" : "No previous section";
    let emptyRight =
      locale === "ja" ? "次の段なし" : "No next section";

    if (usePanelNav) {
      ariaLabel = locale === "ja" ? "前後の場面へ移動" : "Panel navigation";
      emptyLeft = locale === "ja" ? "前の場面なし" : "No previous panel";
      emptyRight = locale === "ja" ? "次の場面なし" : "No next panel";
      const hasExplicitPanel =
        Number.isInteger(emaki.selectedPanelIndex) &&
        emaki.selectedPanelIndex >= 0 &&
        emaki.selectedPanelIndex < panels.length;
      const activePanel = hasExplicitPanel
        ? panels[emaki.selectedPanelIndex]
        : (resolveActivePanel(panels, activeSliceNumber) ?? panels[0]);
      const cur = hasExplicitPanel
        ? emaki.selectedPanelIndex
        : Math.max(0, panels.indexOf(activePanel));
      const prevIdx = cur > 0 ? cur - 1 : null;
      const nextIdx = cur < panels.length - 1 ? cur + 1 : null;
      const prevTitle =
        prevIdx !== null
          ? panels[prevIdx]?.title ||
            panels[prevIdx]?.titleen ||
            `Panel ${prevIdx + 1}`
          : null;
      const nextTitle =
        nextIdx !== null
          ? panels[nextIdx]?.title ||
            panels[nextIdx]?.titleen ||
            `Panel ${nextIdx + 1}`
          : null;
      leftItem = isLtr
        ? prevIdx !== null
          ? { idx: prevIdx, title: prevTitle }
          : null
        : nextIdx !== null
          ? { idx: nextIdx, title: nextTitle }
          : null;
      rightItem = isLtr
        ? nextIdx !== null
          ? { idx: nextIdx, title: nextTitle }
          : null
        : prevIdx !== null
          ? { idx: prevIdx, title: prevTitle }
          : null;
      onNavigate = (idx) => emaki.handleNavigatePanel?.(idx);
    } else {
      const total = emaki.indexRows.length;
      const cur = Number.isInteger(emaki.activeIndex) ? emaki.activeIndex : 0;
      const prevIdx = cur > 0 ? cur - 1 : null;
      const nextIdx = cur < total - 1 ? cur + 1 : null;
      const prevRow = prevIdx !== null ? emaki.indexRows[prevIdx] : null;
      const nextRow = nextIdx !== null ? emaki.indexRows[nextIdx] : null;
      leftItem = isLtr
        ? prevRow
          ? { idx: prevIdx, title: prevRow.title }
          : null
        : nextRow
          ? { idx: nextIdx, title: nextRow.title }
          : null;
      rightItem = isLtr
        ? nextRow
          ? { idx: nextIdx, title: nextRow.title }
          : null
        : prevRow
          ? { idx: prevIdx, title: prevRow.title }
          : null;
      onNavigate = (idx) => emaki.handleNavigate(idx);
    }

    return {
      ariaLabel,
      left: leftItem,
      right: rightItem,
      emptyLeft,
      emptyRight,
      onNavigate,
    };
  })();

  const baseShareTitle =
    locale === "en"
      ? emakiDisplayTitle(data, locale)
      : `${title ?? ""}`.trim();

  const folkloreChrome = (
    <FolkloreDetailSheet
      item={emaki.folkloreItem}
      open={Boolean(emaki.folkloreItem)}
      onClose={() => emaki.setFolkloreItem(null)}
      onActivity={onIdleActivity}
    />
  );

  const closeIndexModal = shell.closeIndexModal;

  const sectionIndexModal =
    shell.indexModalOpen ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("viewer.sectionList")}
        data-commentary-bar="true"
        onClick={closeIndexModal}
        className="fixed inset-0 z-[1200] flex items-end justify-center bg-slate-900/50 sm:items-center"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[82vh] w-full max-w-[720px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.22)] sm:mx-4 sm:rounded-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/10 px-4 py-3">
            <strong className="text-[0.95rem] leading-tight text-slate-900">
              {t("viewer.sectionList")}
            </strong>
            <button
              type="button"
              onClick={closeIndexModal}
              aria-label={t("viewer.closeDetails")}
              title={t("viewer.closeDetails")}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-slate-100 text-slate-600"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pb-5 pt-2">
            <CommentarySectionIndex
              variant="modal"
              indexRows={emaki.indexRows}
              activeIndex={emaki.activeIndex}
              onNavigate={(idx) => {
                emaki.handleNavigate(idx);
                closeIndexModal();
              }}
              onSectionStep={emaki.handleSectionStep}
              isLtr={isLtr}
              t={t}
              enableSceneLikes
              titleen={titleen}
              title={title}
              spotIndexRows={byobu.spotIndexRows}
              spotActiveIndex={byobu.spotActiveIndex}
              onNavigateSpot={(spotIdx) => {
                byobu.handleNavigateSpot(spotIdx);
                closeIndexModal();
              }}
              structure={data?.originalStructure}
              emakis={data?.emakis}
            />
          </div>
        </div>
      </div>
    ) : null;

  const hideBarEntirely =
    shell.closed && isZoomed && isZoomCleanMode;
  const closedIndexModalOnly =
    shell.closed && isImmersed && isShortUI;

  const closedReopenShowLabel = (() => {
    if (!shell.closed) return null;
    const compactDefault = locale === "en" ? "Commentary" : "解説";
    let showLabel = t("viewer.showCommentaryCompact", {
      defaultValue: compactDefault,
    });
    let nameForPill = null;
    if (byobu.isByobuSpotMode && byobu.activeByobuSpot) {
      nameForPill = getLocalizedSpotName(byobu.activeByobuSpot, locale);
    } else if (selectedSpot) {
      nameForPill =
        getLocalizedSpotName(selectedSpot, locale) ||
        selectedSpot.title ||
        selectedSpot.name ||
        null;
    } else if (emaki.current) {
      nameForPill =
        typeof emaki.emakiChapterTitle === "function"
          ? emaki.emakiChapterTitle()
          : emaki.current?.chapter || null;
    }
    const plainNameForPill = toPlainText(nameForPill).trim();
    if (plainNameForPill) {
      showLabel = t("viewer.showCommentaryNamed", {
        name: plainNameForPill,
        defaultValue:
          locale === "ja"
            ? `${plainNameForPill} の解説`
            : `Commentary: ${plainNameForPill}`,
      });
    }
    return showLabel;
  })();

  const chapterTitle = byobu.isByobuSpotMode
    ? byobu.byobuChapterTitle(allSpots.length)
    : emaki.emakiChapterTitle();

  const spotDisplay = byobu.isByobuSpotMode
    ? byobu.spotDisplay
    : emaki.emakiSpotDisplay;

  const showModeTabs =
    !byobu.isByobuSpotMode && emaki.availableModes.length >= 1;

  const viewerThemeStyle = buildViewerThemeStyle(data);
  const viewerLayout = resolveViewerLayoutMode({
    data,
    commentaryFloating,
    isFullscreen: shell.cardFloats,
  });
  const readMoreLabel = locale === "en" ? "More ▾" : "もっと見る";

  const isPortraitInline = isPortraitInlineShell;
  const toggleExpanded = () => {
    if (isPortraitInline) return;
    const next = !shell.expanded;
    if (next) {
      gtag.event("scene_modal_open", {
        emaki_title: title,
        emaki_id: titleen,
        scene_index: byobu.isByobuSpotMode
          ? byobu.activeByobuSpotEntry?.linkId ?? navIndex
          : emaki.current.linkId,
        scene_chapter: byobu.isByobuSpotMode
          ? byobu.activeByobuSpot?.name
          : emaki.current.chapter,
        text_mode: byobu.isByobuSpotMode ? "spot" : emaki.activeMode,
      });
    }
    shell.setExpanded(next);
  };

  const showFolkloreList =
    isFolkloreOpen && !isPlayMode && emaki.folkloreCount > 0;
  const folkloreToggleDefaults = {
    ja: {
      count: `絵引（${emaki.folkloreCount}件）`,
      plain: "絵引（生活誌・民具）",
    },
    en: {
      count: `Folklore tags (${emaki.folkloreCount})`,
      plain: "Folklore tags (daily life & tools)",
    },
    "zh-Hans": {
      count: `绘引（${emaki.folkloreCount}）`,
      plain: "绘引（生活志・民具）",
    },
    fr: {
      count: `Index folklorique (${emaki.folkloreCount})`,
      plain: "Index folklorique (vie quotidienne)",
    },
    es: {
      count: `Índice folclórico (${emaki.folkloreCount})`,
      plain: "Índice folclórico (vida cotidiana)",
    },
    ko: {
      count: `그림 색인（${emaki.folkloreCount}건）`,
      plain: "그림 색인（생활지・민구）",
    },
  };
  const folkloreDefault =
    folkloreToggleDefaults[locale] || folkloreToggleDefaults.en;
  const folkloreToggleLabel =
    emaki.folkloreCount > 0
      ? t("viewer.folkloreToggleCount", {
          count: emaki.folkloreCount,
          defaultValue: folkloreDefault.count,
        })
      : t("viewer.folkloreToggle", {
          defaultValue: folkloreDefault.plain,
        });

  const showPortraitInlineBranch =
    isPortraitInline && !(isFullscreen || isZoomed);

  const onFolkloreToggle = () => {
    onIdleActivity?.();
    setIsFolkloreOpen((v) => {
      const next = !v;
      if (next) shell.setViewMode("commentary");
      return next;
    });
  };

  return {
    isEmpty,
    hideBarEntirely,
    closedIndexModalOnly,
    shell,
    emaki,
    byobu,
    locale,
    t,
    isLtr,
    orientation,
    isImmersed,
    isShortUI,
    isPortraitLike,
    isFullscreen,
    isZoomed,
    isFolkloreOpen,
    setIsFolkloreOpen,
    hasMultipleSections,
    activeSliceNumber,
    onSectionSwipeStart,
    onSectionSwipeEnd,
    onSectionSwipeCancel,
    sectionPageLabel,
    carouselNav,
    baseShareTitle,
    folkloreChrome,
    sectionIndexModal,
    closedReopenShowLabel,
    chapterTitle,
    spotDisplay,
    showModeTabs,
    viewerThemeStyle,
    viewerLayout,
    readMoreLabel,
    isPortraitInline,
    toggleExpanded,
    showFolkloreList,
    folkloreToggleLabel,
    showPortraitInlineBranch,
    onSelectSpotFromCommentary,
    onFolkloreToggle,
    title,
    titleen,
    data,
    navIndex,
  };
}