/**
 * ボトムコメントバー: ビューア最下部に常駐するシーン解説バー（オーケストレーター）。
 */
import * as gtag from "@/libs/api/gtag";
import { AppContext } from "@/context/AppContext";
import styles from "@/styles/SceneCommentaryBar.module.css";
import FolkloreDetailSheet from "@/components/emaki/folklore/FolkloreDetailSheet";
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
import PortraitCommentaryBar from "@/components/emaki/viewer/PortraitCommentaryBar";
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
import { ByobuSpotFooterNav } from "@/components/emaki/commentary/ByobuSpotCommentaryView";
import { SceneCommentaryBarBodyView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarBodyView";
import { SceneCommentaryBarHeaderView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarHeaderView";
import {
  faBookOpen,
  faList,
  faTimeline,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import Link from "next/link";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "next-i18next";

const EmakiEraTimeline = dynamic(
  () => import("@/components/chronology/EmakiEraTimeline"),
  { ssr: false }
);

const SceneCommentaryBar = ({
  data,
  navIndex,
  isFullscreen = false,
  commentaryFloating = false,
  entryContainerRef,
  quizFab = null,
  isPlayMode = false,
  onIdlePauseChange,
  onIdleActivity,
  openPolaroidModal,
  selectedSpot = null,
  onClearSelectedSpot,
  allSpots = [],
  onSelectSpot,
  isZoomed = false,
  isMobileLandscape = false,
  portraitFooterMeta = null,
  onOpenMetadataModal = null,
}) => {
  const { handleToId, orientation, toggleFullscreen } = useContext(AppContext);
  const router = useRouter();
  const { locale } = router;
  const { t } = useTranslation("common");
  const { title, titleen } = data;
  const isLtr = data?.readingDirection === "ltr";
  // 縦画面 UI。通常表示は従来どおり横画面レイアウトを維持する。
  const isPortraitLike = orientation === "portrait";
  // ショート動画風 UI を表示する条件（縦画面ズーム・スマホ横画面の全画面/ズーム）
  const isShortUI = isPortraitLike || (isMobileLandscape && isZoomed);

  const [isFolkloreOpen, setIsFolkloreOpen] = useState(false);

  const shell = useCommentaryBarShell({
    isFullscreen,
    commentaryFloating,
    entryContainerRef,
    orientation,
    setIsFolkloreOpen,
    isFolkloreOpen,
    workKey: titleen,
    isLtr,
  });

  const closeBarIfCompact = useCallback(() => {
    // 縦画面インライン通常表示ではスポット選択で閉じない（ズーム中・全画面は従来どおり）
    if (isPortraitLike && !isFullscreen && !isZoomed) return;
    if (isCompactViewport()) shell.setClosed(true);
  }, [shell.setClosed, isPortraitLike, isFullscreen, isZoomed]);

  const onSelectSpotFromCommentary = useCallback(
    (spot) => {
      onSelectSpot?.(spot);
      closeBarIfCompact();
    },
    [onSelectSpot, closeBarIfCompact]
  );

  const selectedSpotId =
    selectedSpot?.id != null ? String(selectedSpot.id) : null;
  const prevSelectedSpotIdRef = useRef(undefined);
  useEffect(() => {
    if (prevSelectedSpotIdRef.current === undefined) {
      prevSelectedSpotIdRef.current = selectedSpotId;
      return;
    }
    if (prevSelectedSpotIdRef.current === selectedSpotId) return;
    prevSelectedSpotIdRef.current = selectedSpotId;
    if (selectedSpotId) closeBarIfCompact();
  }, [selectedSpotId, closeBarIfCompact]);

  useEffect(() => {
    const onBadgeSelect = () => closeBarIfCompact();
    window.addEventListener("emaki:spot-badge-select", onBadgeSelect);
    return () =>
      window.removeEventListener("emaki:spot-badge-select", onBadgeSelect);
  }, [closeBarIfCompact]);

  // 縦画面ズーム右端の「解説」アイコンからシートを展開する
  // （目次モーダルが開いていた状態を必ずリセットして解説本体を表示する）
  useEffect(() => {
    const onCommentaryOpen = () => shell.openCommentary();
    window.addEventListener("emaki:commentary-open", onCommentaryOpen);
    return () =>
      window.removeEventListener("emaki:commentary-open", onCommentaryOpen);
  }, [shell.openCommentary]);

  // 独立目次トリガー（ZoomLayer ショートUI等）から目次モーダルだけを開く
  useEffect(() => {
    const onSectionIndexOpen = () => shell.openIndexModal();
    window.addEventListener("emaki:section-index-open", onSectionIndexOpen);
    return () =>
      window.removeEventListener("emaki:section-index-open", onSectionIndexOpen);
  }, [shell.openIndexModal]);

  // 解説シートの開閉状態をオーケストレーター（→縦画面ズームの下部キャプション）へ通知する。
  // 開いている間は段タイトルがパネル側ヘッダーに出るため、キャプション側の重複表示を避ける。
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
    if (shell.closed || !isZoomed) return undefined;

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
  }, [shell.closed, isZoomed, shell.setClosed, barWrapRef]);

  const wasZoomedRef = useRef(isZoomed);
  const wasOpenBeforeZoomRef = useRef(false);
  useEffect(() => {
    // ズーム開始直後は縦画面またはタッチ／小画面のみ右下ピルへ収納する
    // デスクトップ横画面はユーザーの開閉状態をそのまま維持する
    if (!wasZoomedRef.current && isZoomed) {
      const isTouchOrTablet =
        typeof window !== "undefined" &&
        (window.matchMedia("(pointer: coarse)").matches ||
          window.innerWidth <= 1023);
      const shouldAutoClose = isShortUI || isTouchOrTablet;
      wasOpenBeforeZoomRef.current = shouldAutoClose && !shell.closed;
      if (shouldAutoClose) shell.setClosed(true);
    }
    // ズーム解除時: 自動クローズされた場合（wasOpenBeforeZoomRef）のみ展開復帰する
    if (wasZoomedRef.current && !isZoomed) {
      if (wasOpenBeforeZoomRef.current && !toggleFullscreen) {
        shell.setClosed(false);
      }
      wasOpenBeforeZoomRef.current = false;
    }
    wasZoomedRef.current = isZoomed;
  }, [isZoomed, shell.closed, shell.setClosed, isShortUI, toggleFullscreen]);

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
  });

  const hasMultipleSections = byobu.isByobuSpotMode
    ? allSpots.length > 1
    : emaki.hasMultipleSections;

  const sectionSwipeRef = useRef(null);
  const canPanelSwipe =
    isPortraitLike &&
    !isZoomed &&
    !byobu.isByobuSpotMode &&
    emaki.contentTab === "panel" &&
    Array.isArray(data?.panels) &&
    data.panels.length > 1;

  const canSpotSwipe =
    isPortraitLike &&
    !isZoomed &&
    byobu.isByobuSpotMode &&
    Array.isArray(allSpots) &&
    allSpots.length > 1;

  const canSectionSwipe =
    isPortraitLike &&
    !isZoomed &&
    !byobu.isByobuSpotMode &&
    (canPanelSwipe || hasMultipleSections);

  // スポット選択モードと通常段モードは遷移関数・添字空間が異なるため、
  // スワイプ可否を明示的に分離して混線を防ぐ。
  const canBarSwipe = canSpotSwipe || canSectionSwipe;

  const onSectionSwipeStart = useCallback(
    (e) => {
      if (!canBarSwipe || !e.touches?.[0]) return;
      const t = e.touches[0];
      sectionSwipeRef.current = {
        x: t.clientX,
        y: t.clientY,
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
      const t = e.changedTouches?.[0];
      if (!t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (!(Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4)) return;
      start.fired = true;
      // RTL: 左→右で次の段/スポット / LTR: 右→左で次の段/スポット
      const goNext = isLtr ? dx < 0 : dx > 0;
      if (canSpotSwipe) {
        // handleNavigateSpot は allSpots の配列添字（linkId ではない）を受け取る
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

  const isPortraitInlineShell =
    isPortraitLike && !shell.cardFloats;

  if (!emaki.current && !byobu.isByobuSpotMode) return null;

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

  // デスクトップ／横画面用: コメンタリーバー外の独立モーダル目次
  const sectionIndexModal =
    shell.indexModalOpen && !byobu.isByobuSpotMode ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("viewer.sectionList")}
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
            />
          </div>
        </div>
      </div>
    ) : null;

  // 縦画面ズーム中は右端の「解説」アイコンから開くため、再オープンピルは描画しない
  // （独立目次モーダルだけは単独で開けるよう描画する）
  if (shell.closed && isZoomed && isShortUI) return sectionIndexModal;

  if (shell.closed) {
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
    const plainNameForPill = (function toPlainText(node) {
      if (node == null || typeof node === "boolean") return "";
      if (typeof node === "string" || typeof node === "number") return String(node);
      if (Array.isArray(node)) return node.map(toPlainText).join("");
      if (typeof node === "object" && node.props && node.props.children !== undefined) {
        return toPlainText(node.props.children);
      }
      return "";
    })(nameForPill).trim();

    if (plainNameForPill) {
      showLabel = t("viewer.showCommentaryNamed", {
        name: plainNameForPill,
        defaultValue:
          locale === "ja"
            ? `${plainNameForPill} の解説`
            : `Commentary: ${plainNameForPill}`,
      });
    }
    return (
      <>
        <div
          ref={shell.barRef}
          className={`${styles.reopenBar} ${isLtr ? styles.ltr : ""}`}
          data-commentary-bar="true"
          data-orientation={orientation}
          data-fullscreen={shell.cardFloats ? "true" : "false"}
          style={
            isZoomed && isShortUI
              ? { maxWidth: "calc(100% - 4.5rem)" }
              : undefined
          }
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {quizFab}
          <button
            type="button"
            className={styles.reopenBtn}
            onClick={() => shell.openCommentary()}
            aria-label={showLabel}
          >
            <FontAwesomeIcon icon={faBookOpen} />
            <span className={styles.reopenBtnLabel}>{showLabel}</span>
          </button>
          {hasMultipleSections && !byobu.isByobuSpotMode ? (
            <button
              type="button"
              className={styles.reopenBtn}
              onClick={() => shell.openIndexModal()}
              aria-label={t("viewer.sectionList")}
              title={t("viewer.sectionList")}
            >
              <FontAwesomeIcon icon={faList} />
            </button>
          ) : null}
          {folkloreChrome}
        </div>
        {sectionIndexModal}
      </>
    );
  }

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

  if (isPortraitInline && !(isFullscreen || isZoomed)) {
    return (
      <>
        <PortraitCommentaryBar
          data={data}
          navIndex={navIndex}
          locale={locale}
          t={t}
          isLtr={isLtr}
          orientation={orientation}
          shell={shell}
          emaki={emaki}
          byobu={byobu}
          viewerThemeStyle={viewerThemeStyle}
          viewerLayout={viewerLayout}
          chapterTitle={chapterTitle}
          sectionPageLabel={sectionPageLabel}
          hasMultipleSections={hasMultipleSections}
          showFolkloreList={showFolkloreList}
          showModeTabs={showModeTabs}
          folkloreToggleLabel={folkloreToggleLabel}
          readMoreLabel={readMoreLabel}
          activeSliceNumber={activeSliceNumber}
          title={title}
          titleen={titleen}
          allSpots={allSpots}
          selectedSpot={selectedSpot}
          onClearSelectedSpot={onClearSelectedSpot}
          onSelectSpotFromCommentary={onSelectSpotFromCommentary}
          onIdleActivity={onIdleActivity}
          isPlayMode={isPlayMode}
          setIsFolkloreOpen={setIsFolkloreOpen}
          isFolkloreOpen={isFolkloreOpen}
          portraitFooterMeta={portraitFooterMeta}
          onOpenMetadataModal={onOpenMetadataModal}
          onOpenSectionIndexModal={shell.openIndexModal}
          onSectionSwipeStart={onSectionSwipeStart}
          onSectionSwipeEnd={onSectionSwipeEnd}
          onSectionSwipeCancel={() => {
            sectionSwipeRef.current = null;
          }}
          folkloreChrome={folkloreChrome}
          openPolaroidModal={openPolaroidModal}
          baseShareTitle={baseShareTitle}
        />
        {sectionIndexModal}
      </>
    );
  }

  return (
    <>
      <div
        ref={shell.wrapRef}
        className={`${styles.wrap} ${shell.isCardDragging ? styles.dragging : ""} ${
          isLtr ? styles.ltr : ""
        }`}
      data-commentary-bar="true"
      data-viewer-mode={viewerLayout.viewerMode}
      data-layout-placement={viewerLayout.layoutPlacement}
      data-fullscreen={shell.cardFloats ? "true" : "false"}
      style={{
        ...viewerThemeStyle,
        /* ズーム中は右端の縦積みアクションバーと重ならない幅に収める */
        ...(isZoomed && isShortUI
          ? { maxWidth: "calc(100% - 4.5rem)" }
          : null),
        ...(shell.cardFloats && shell.cardPos
          ? {
              transform: `translate3d(${shell.cardPos.x}px, ${shell.cardPos.y}px, 0)`,
            }
          : null),
      }}
      onDoubleClick={shell.onCardDoubleClick}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={onSectionSwipeStart}
      onTouchEnd={onSectionSwipeEnd}
      onTouchCancel={() => {
        sectionSwipeRef.current = null;
      }}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div
        ref={shell.barRef}
        className={`${styles.bar} ${isLtr ? styles.ltr : ""}`}
        data-orientation={orientation}
        data-fullscreen={shell.cardFloats ? "true" : "false"}
        data-expanded={shell.expanded ? "true" : "false"}
        data-text-mode={emaki.activeMode}
        data-content-tab={emaki.contentTab}
      >
        <div
          className={styles.header}
          onPointerDown={shell.onCardPointerDown}
          onPointerMove={shell.onCardPointerMove}
          onPointerUp={shell.onCardPointerUp}
          onPointerCancel={shell.onCardPointerCancel}
          onClickCapture={shell.onCardClickCapture}
        >
          <SceneCommentaryBarHeaderView
            shell={shell}
            chapterTitle={chapterTitle}
            toggleExpanded={toggleExpanded}
            t={t}
            emaki={emaki}
            byobu={byobu}
            titleen={titleen}
            title={title}
            baseShareTitle={baseShareTitle}
            spotDisplay={spotDisplay}
            locale={locale}
            navIndex={navIndex}
            openPolaroidModal={openPolaroidModal}
            sectionPageLabel={sectionPageLabel}
            showHubLinks={!isShortUI}
            showShare
            hideSceneActions={Boolean(isZoomed && isShortUI)}
            showCloseButton
          />
          <SceneCommentaryBarBodyView
            shell={shell}
            byobu={byobu}
            emaki={emaki}
            allSpots={allSpots}
            t={t}
            isLtr={isLtr}
            showFolkloreList={showFolkloreList}
            showModeTabs={showModeTabs}
            folkloreToggleLabel={folkloreToggleLabel}
            onIdleActivity={onIdleActivity}
            selectedSpot={selectedSpot}
            spotDisplay={spotDisplay}
            locale={locale}
            onClearSelectedSpot={onClearSelectedSpot}
            setIsFolkloreOpen={setIsFolkloreOpen}
            data={data}
            toggleExpanded={toggleExpanded}
            onSelectSpotFromCommentary={onSelectSpotFromCommentary}
            titleen={titleen}
            title={title}
            readMoreLabel={readMoreLabel}
            activeSliceNumber={activeSliceNumber}
          />
          <div className={styles.utilityActions}>
            {quizFab}
            <ByobuSpotFooterNav
              isByobuSpotMode={byobu.isByobuSpotMode}
              activeByobuSpot={byobu.activeByobuSpot}
              allSpots={allSpots}
              spotActiveIndex={byobu.spotActiveIndex}
              locale={locale}
              handleNavigateSpot={byobu.handleNavigateSpot}
              prevSpot={byobu.prevSpot}
              nextSpot={byobu.nextSpot}
            />
            <div className={styles.utilityActionsEnd}>
              <FolkloreToggleButton
                count={emaki.folkloreCount}
                open={isFolkloreOpen}
                disabled={isPlayMode}
                label={folkloreToggleLabel}
                onToggle={() => {
                  onIdleActivity?.();
                  setIsFolkloreOpen((v) => {
                    const next = !v;
                    if (next) shell.setViewMode("commentary");
                    return next;
                  });
                }}
              />
              {emaki.eraen && (
                <EmakiEraTimeline
                  eraen={emaki.eraen}
                  t={t}
                  trigger={(open) =>
                    open ? (
                      <button
                        type="button"
                        className={styles.timelineBtn}
                        onClick={open}
                        aria-haspopup="dialog"
                        aria-label={t("timeline.embedTitle")}
                        title={t("timeline.embedTitle")}
                      >
                        <FontAwesomeIcon icon={faTimeline} />
                      </button>
                    ) : (
                      <Link href="/timeline">
                        <a
                          className={styles.timelineBtn}
                          aria-label={t("timeline.embedTitle")}
                          title={t("timeline.embedTitle")}
                        >
                          <FontAwesomeIcon icon={faTimeline} />
                        </a>
                      </Link>
                    )
                  }
                />
              )}
            </div>
          </div>
        </div>
      </div>
      {folkloreChrome}
      </div>
      {/* デスクトップ・タブレット・横画面通常表示: バー枠外の独立目次トリガー */}
      {hasMultipleSections && !byobu.isByobuSpotMode && !isShortUI ? (
        <button
          type="button"
          className={`pointer-events-auto absolute right-3 z-[61] inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border border-black/10 bg-white/90 text-[var(--clr-text-muted)] shadow-[0_1px_4px_rgba(0,0,0,0.12)] backdrop-blur-xs transition-colors hover:text-[var(--clr-accent)] ${
            shell.cardFloats
              ? "bottom-[calc(5rem+env(safe-area-inset-bottom,0px)+var(--commentary-bar-full-h,var(--commentary-bar-h,0px)))]"
              : "bottom-[calc(var(--commentary-bar-full-h,var(--commentary-bar-h,0px))+0.5rem)]"
          }`}
          onClick={shell.openIndexModal}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={t("viewer.sectionList")}
          title={t("viewer.sectionList")}
        >
          <FontAwesomeIcon icon={faList} />
        </button>
      ) : null}
      {sectionIndexModal}
    </>
  );
};

export default SceneCommentaryBar;