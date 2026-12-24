/**
 * useEmakiViewerOrchestrator.js
 *
 * 【責務】
 * - 絵巻ビューア（EmakiConteiner）のドメインフック群の呼び出し順序・共有 ref 配線・
 *   境界 state 管理・パノラマスポット算出を一元化するオーケストレーターフック。
 * - UI コンポーネント側は返却される状態・ハンドラ・Ref を JSX に配線するのみとする。
 */
import useDevEbikiPicker from "@/hooks/dev/useDevEbikiPicker";
import {
  ALL_QUIZZES,
  findQuizForScrollKey,
  getAllQuizzesForDev,
} from "@/data/quiz/index";
import { AppContext } from "@/context/AppContext";
import { assignUniqueIndex } from "@/utils/emakiItemIndexer";
import { emakiDisplayTitle } from "@/utils/emakiDisplayTitle";
import { getChapterFieldRaw } from "@/utils/emakiChapterText";
import useEmakiAutoPlay from "@/hooks/emaki/useEmakiAutoPlay";
import useEmakiPalmDrag from "@/hooks/emaki/useEmakiPalmDrag";
import useEmakiZoomPan from "@/hooks/emaki/useEmakiZoomPan";
import useEmakiZoomBridge from "@/hooks/emaki/useEmakiZoomBridge";
import useEmakiScroll from "@/hooks/emaki/useEmakiScroll";
import useScrollPositionRestore from "@/hooks/emaki/useScrollPositionRestore";
import useEmakiRailSync from "@/hooks/emaki/useEmakiRailSync";
import useEmakiSpotNavigation from "@/hooks/emaki/useEmakiSpotNavigation";
import useEmakiQuizController from "@/hooks/emaki/useEmakiQuizController";
import { usePanoramaSpots } from "@/hooks/emaki/usePanoramaSpots";
import useEmakiViewportState from "@/hooks/emaki/useEmakiViewportState";
import useEmakiViewerLifecycle, {
  useViewerTopInset,
  useEmakiZoomOpenHandlers,
  useEmakiZoomAnalyticsEffects,
  computeNextContentMounted,
} from "@/hooks/emaki/useEmakiViewerLifecycle";
import { useEmakiPrompts } from "@/hooks/emaki/useEmakiPrompts";
import { isByobuScroll, isSpotGuideScroll } from "@/utils/isByobuScroll";
import { scrollPositionStore } from "@/hooks/emaki/scrollPositionStore";
import { buildShareUrl } from "@/utils/buildShareUrl";
import { resolveViewerLayoutMode } from "@/theme/colorMode";
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useTranslation } from "next-i18next";

export default function useEmakiViewerOrchestrator({
  data,
  scroll,
  navIndex,
  editionLinks = [],
  showKusouzuHubLink = false,
  showChojuGigaHubLink = false,
  showHyakkiHubLink = false,
  showRakuchuRakugaiHubLink = false,
  onUserScrollStart,
  onReachStartBoundary,
  isTheaterMode,
  onToggleTheater,
  theaterSuppressRef,
  railPinFromExpandRef,
  railPinScrollLeftRef,
}) {
  // =============================================================================
  // 1. DOM・ブリッジRef管理
  //    AppContext / Router / i18n の取得、DOM 接続用 Ref・内部ブリッジ Ref・
  //    スクロール境界および再生制御用の state/ref ペアを初期化する。
  // =============================================================================
  const {
    setOepnSidebar,
    orientation,
    handleToId,
    toggleFullscreen,
    handleFullScreen,
    isHelpModalOpen,
    setnavIndex,
    isScrollDetectedUpdateRef,
  } = useContext(AppContext);

  const { backgroundImage } = data;
  const {
    locale,
    locales,
    asPath,
    defaultLocale,
    query,
    isReady,
    push,
    pathname,
    replace,
  } = useRouter();
  const { t } = useTranslation("common");

  // DOM 接続用 Ref
  const articleRef = useRef();
  const entryContainerRef = useRef(null);
  const indicatorElRef = useRef(null);

  // 内部ブリッジ Ref
  const enterZoomRef = useRef(null);
  const zoomToSlicePercentRef = useRef(null);
  const isZoomedRef = useRef(false);
  const touchDoubleTapAtRef = useRef(0);
  const contentWindowMountedRef = useRef(new Set());
  const contentWindowEmakiRef = useRef(data.id);

  // 境界状態ペア（state + ref）
  const [isAtStart, setIsAtStart] = useState(true);
  const [isAtEnd, setIsAtEnd] = useState(false);
  const isAtStartRef = useRef(true);
  const isAtEndRef = useRef(false);

  const hasNextVolume =
    editionLinks.length > 0 ||
    showKusouzuHubLink ||
    showChojuGigaHubLink ||
    showHyakkiHubLink ||
    showRakuchuRakugaiHubLink;

  const [isScrollFeedbackOpen, setIsScrollFeedbackOpen] = useState(false);

  const emakiId = data.titleen;
  const isLtr = data?.readingDirection === "ltr";
  const lastDetectedSceneRef = useRef(navIndex);
  const detectCurrentSceneRef = useRef(null);

  const [isScrolling, setIsScrolling] = useState(false);
  const isScrollingRef = useRef(false);
  const [idlePaused, setIdlePaused] = useState(false);
  // =============================================================================
  // 2. 再生・スクロール・ナビゲーション同期
  //    自動再生、クイズ制御、パームドラッグ、横スクロール検出、スポット遷移、
  //    ユーザープロンプト、レール同期のドメインフックを順序厳守で接続する。
  // =============================================================================
  const {
    isAutoScrolling,
    isPlayMode,
    startPlayMode,
    stopPlayMode,
    playModeAnimationRef,
    setIsPlayMode,
    isUIVisible,
    showUI,
    resetIdleTimer,
  } = useEmakiAutoPlay({
    articleRef,
    dataId: data.id,
    emakiId,
    navIndex,
    setnavIndex,
    lastDetectedSceneRef,
    isAtStartRef,
    isAtEndRef,
    setIsAtStart,
    setIsAtEnd,
    isScrollingRef,
    setIsScrolling,
    idlePaused,
    detectCurrentSceneRef,
    scrollPositionStore,
    readingDirection: data?.readingDirection || "rtl",
  });

  const {
    activeQuiz,
    quizSession,
    quizUi,
    canShowQuizChrome,
    fabMode,
    openQuizUi,
    closeQuizUi,
    abandonQuizUi,
    handleQuizSessionChange,
    handleQuizJumpLocal,
    handleQuizJumpScroll,
  } = useEmakiQuizController({
    data,
    scroll,
    query,
    stopPlayMode,
    handleToId,
    push,
    zoomToSlicePercentRef,
    emakis: data.emakis,
  });

  const { isPalmMode, suppressClickUntilRef, palmActiveRef } =
    useEmakiPalmDrag(articleRef);

  const {
    scrollDimsRef,
    liveSceneIndex,
    contentWindowCenter,
    contentWindowCenterRef,
  } = useEmakiScroll({
    articleRef,
    dataId: data.id,
    emakiId,
    emakis: data.emakis,
    isByobu: isByobuScroll(data),
    readingDirection: data?.readingDirection || "rtl",
    navIndex,
    setnavIndex,
    isScrollDetectedUpdateRef,
    isAutoScrolling,
    playModeAnimationRef,
    palmActiveRef,
    lastDetectedSceneRef,
    isAtStartRef,
    isAtEndRef,
    setIsAtStart,
    setIsAtEnd,
    isScrollingRef,
    setIsScrolling,
    indicatorElRef,
    toggleFullscreen,
    scrollPositionStore,
    detectCurrentSceneRef,
    isZoomedRef,
  });

  const {
    selectedSpotId,
    selectedSpot,
    allSpots,
    onSelectSpot,
    onSelectSpotFromCommentary,
    onClearSelectedSpot,
  } = useEmakiSpotNavigation({
    scroll,
    isReady,
    data,
    query,
    pathname,
    replace,
    handleToId,
    navIndex,
    liveSceneIndex,
    articleRef,
    zoomToSlicePercentRef,
    isZoomedRef,
  });

  const shareTitle =
    locale === "en"
      ? emakiDisplayTitle(data, locale)
      : `${data.title ?? ""}${data.edition ? ` ${data.edition}` : ""}`.trim();

  const {
    getScrollRatio,
    scrollFeedbackSubmitted,
    showSharePullPrompt,
    showMidFeedbackPrompt,
    showScrollFeedbackEndPrompt,
    handleScrollFeedbackSubmitted,
    handleSharePromptCopy,
    dismissSharePrompt,
    dismissMidFeedbackPrompt,
    handleMidFeedbackPrimary,
    dismissEndPrompt,
  } = useEmakiPrompts({
    emakiId,
    scroll,
    articleRef,
    isAtEnd,
    isUIVisible,
    isScrollFeedbackOpen,
    setIsScrollFeedbackOpen,
    locale,
    asPath,
    locales,
    defaultLocale,
    liveSceneIndex,
  });

  const {
    handlePointerDown: handleRailPointerDown,
    handleTouchStart: handleRailTouchStart,
    handleTouchEnd: handleRailTouchEnd,
    handleWheel: handleRailWheel,
  } = useEmakiRailSync({
    articleRef,
    isAtStart,
    isAtStartRef,
    isAtEnd,
    isAtEndRef,
    isAutoScrolling,
    isPlayMode,
    isLtr,
    onUserScrollStart,
    onReachStartBoundary,
    theaterSuppressRef,
    railPinFromExpandRef,
    railPinScrollLeftRef,
    isZoomedRef,
  });

  // =============================================================================
  // 3. ビューポート・ズーム統合
  //    ビューポートレイアウト状態、トップインセット、ダブルタップ、ズーム/パン、
  //    ズーム計測エフェクト、開発絵引ピッカー（useDevEbikiPicker）、スクロール復元・ライフサイクルを接続する。
  // =============================================================================
  const {
    commentaryFloating,
    isMobileLandscape,
    isEditSpotsMode,
    isSpotEditMode,
    isQuizEditMode,
    handleToggleEditSpots,
    handleToggleEditQuiz,
    stageHandlers,
  } = useEmakiViewportState({
    orientation,
    toggleFullscreen,
    data,
    query,
    pathname,
    replace,
    isPalmMode,
    detectCurrentSceneRef,
    isPlayMode,
    stopPlayMode,
    isAutoScrolling,
    emakiId,
    suppressClickUntilRef,
    touchDoubleTapAtRef,
    handleFullScreen,
    setOepnSidebar,
    handleRailTouchStart,
    handleRailTouchEnd,
  });

  const handleViewerDoubleTap = useCallback(() => {
    touchDoubleTapAtRef.current = Date.now();
  }, []);

  const {
    handleZoomOpenWithTrack,
    handleZoomCloseWithTrack,
    zoomMaxScaleRef,
  } = useEmakiZoomOpenHandlers({ emakiId, stopPlayMode });

  const {
    isZoomed,
    scale: zoomScale,
    panX,
    panY,
    zoomRef,
    stageRef: zoomStageRef,
    stripRef: zoomStripRef,
    openZoom,
    resetZoom: originalResetZoom,
    zoomIn,
    zoomOut,
    toggleZoom: originalToggleZoom,
    applyPan,
    isZoomPlaying,
    toggleZoomPlay,
    handlers: zoomHandlers,
  } = useEmakiZoomPan({
    onOpen: () => handleZoomOpenWithTrack("unknown"),
    onDoubleTap: handleViewerDoubleTap,
    containerRef: entryContainerRef,
    requestZoomRef: enterZoomRef,
    orientation,
    isLtr,
    maxScale:
      typeof data?.maxScale === "number"
        ? data.maxScale
        : typeof data?.maxZoom === "number"
          ? data.maxZoom / 100
          : typeof data?.titleen === "string" &&
              data.titleen.startsWith("rakuchu_rakugai")
            ? 12
            : isByobuScroll(data)
              ? 8
              : undefined,
  });
  isZoomedRef.current = Boolean(isZoomed);

  // ズーム中はデスクトップ全画面と同様にコメンタリーをフローティング化し、
  // portrait の vh-45→vh-100 遷移でインフローバーが下にはみ出してクリップされるのを防ぐ。
  const commentaryFloatingEffective = Boolean(commentaryFloating || isZoomed);
  const viewerLayoutEffective = useMemo(
    () =>
      resolveViewerLayoutMode({
        data,
        commentaryFloating: commentaryFloatingEffective,
        isFullscreen: Boolean(toggleFullscreen || isZoomed),
      }),
    [data, commentaryFloatingEffective, toggleFullscreen, isZoomed]
  );

  const viewerTopInset = useViewerTopInset({
    commentaryFloating: commentaryFloatingEffective,
    toggleFullscreen: Boolean(toggleFullscreen || isZoomed),
    entryContainerRef,
  });

  useEmakiZoomAnalyticsEffects({
    isZoomed,
    zoomScale,
    handleZoomCloseWithTrack,
    zoomMaxScaleRef,
  });

  const {
    enabled: ebikiPickerEnabled,
    onPick: onEbikiPick,
    hudData: ebikiPickerHud,
    clearHud: clearEbikiPickerHud,
  } = useDevEbikiPicker({ handleToId, isZoomed });

  const showEndNudge = isAtEnd && hasNextVolume;

  useScrollPositionRestore({
    articleRef,
    dataId: data.id,
    toggleFullscreen,
    orientation,
    scrollPositionStore,
    navIndex,
    handleToId,
    detectCurrentSceneRef,
    readingDirection: data?.readingDirection || "rtl",
    isZoomed,
  });

  const { showWheelToast, setShowWheelToast } = useEmakiViewerLifecycle({
    articleRef,
    scroll,
    emakiId,
    data,
    backgroundImage,
    playModeAnimationRef,
    setIsPlayMode,
    showUI,
    scrollDimsRef,
    detectCurrentSceneRef,
    lastDetectedSceneRef,
    isAtStartRef,
    isAtEndRef,
    setIsAtStart,
    setIsAtEnd,
    orientation,
    toggleFullscreen,
  });

  // =============================================================================
  // 4. パノラマスポット・仮想マウント窓算出
  //    画像リストの一意インデックス付与、クイズ由来パノラマスポット算出、
  //    仮想マウント窓（nextContentMounted）およびズームブリッジを統合する。
  // =============================================================================
  const processedEmakis = useMemo(
    () => assignUniqueIndex(data.emakis || []),
    [data.emakis]
  );

  const activeQuizQuestions = useMemo(() => {
    const quizList = isEditSpotsMode ? getAllQuizzesForDev() : ALL_QUIZZES;
    const quizDef = findQuizForScrollKey(data, quizList);
    if (!(isEditSpotsMode || quizDef)) return [];
    return quizDef?.questions ?? activeQuiz?.questions ?? [];
  }, [data, isEditSpotsMode, activeQuiz]);

  const { panoramaSpots, hasPanoramaSpots } = usePanoramaSpots(
    data,
    activeQuizQuestions,
    data?.titleen,
  );
  const panoramaLinkId = data?.linkId ?? processedEmakis[0]?.linkId;

  const { nextContentMounted, windowCenter, windowIsPlaying } =
    computeNextContentMounted({
      data,
      processedEmakis,
      contentWindowCenter,
      liveSceneIndex,
      navIndex,
      isPlayMode,
      isAutoScrolling,
      contentWindowMountedRef,
      contentWindowEmakiRef,
    });

  const {
    zoomSlices,
    zoomCenterIndex,
    handleCaptureFromZoom,
    handleOpenPolaroidModal,
    handleClosePolaroidModal,
    resetZoom,
    toggleZoom,
    isPolaroidModalOpen,
    polaroidSceneIndex,
    polaroidInitialZoom,
    polaroidInitialPan,
    polaroidInitialLayout,
    polaroidModalKey,
  } = useEmakiZoomBridge({
    data,
    processedEmakis,
    articleRef,
    entryContainerRef,
    stageRef: zoomStageRef,
    contentWindowCenterRef,
    liveSceneIndex,
    isZoomed,
    zoomScale,
    panX,
    panY,
    stripRef: zoomStripRef,
    applyPan,
    openZoom,
    resetZoom: originalResetZoom,
    toggleZoom: originalToggleZoom,
    enterZoomRef,
    zoomToSlicePercentRef,
    onZoomOpenTrack: handleZoomOpenWithTrack,
    onZoomCloseTrack: handleZoomCloseWithTrack,
    orientation,
    navIndex,
    setnavIndex,
  });

  // スマホ（横画面・縦画面の狭幅）: 全画面ボタン押下でも ZoomLayer（ショートUI）を開く。
  // 全画面状態が false→true になった瞬間のみ連動し、ズーム解除時は全画面も解除する。
  const prevToggleFullscreenRef = useRef(Boolean(toggleFullscreen));
  useEffect(() => {
    const wasFullscreen = prevToggleFullscreenRef.current;
    prevToggleFullscreenRef.current = Boolean(toggleFullscreen);
    const isPhoneNarrow =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches;
    const opensShortZoom =
      isMobileLandscape || (orientation === "portrait" && isPhoneNarrow);
    if (!opensShortZoom) return;
    if (!wasFullscreen && toggleFullscreen && !isZoomed) {
      toggleZoom();
    }
  }, [toggleFullscreen, isMobileLandscape, orientation, isZoomed, toggleZoom]);

  const handleResetZoom = useCallback(() => {
    const isPhoneNarrow =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches;
    const openedShortZoom =
      isMobileLandscape || (orientation === "portrait" && isPhoneNarrow);
    const shouldExitFullscreen = openedShortZoom && Boolean(toggleFullscreen);
    resetZoom();
    if (shouldExitFullscreen) {
      handleFullScreen("landscape");
    }
  }, [isMobileLandscape, orientation, toggleFullscreen, resetZoom, handleFullScreen]);

  const hasCommentaryData = Boolean(scroll);
  const isByobu = isByobuScroll(data);
  const isSpotGuide = isSpotGuideScroll(data);

  // 縦画面ズーム中: 右端の「解説」アイコンから解説シートを開くための通知
  // （シートの開閉状態は SceneCommentaryBar 内の shell が保持するためイベント経由）
  const handleOpenCommentaryFromZoom = useCallback(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("emaki:commentary-open"));
  }, []);

  // 独立目次トリガー（ZoomLayer ショートUI等）: バーを開かず目次モーダルだけを開く
  const handleOpenSectionIndexModal = useCallback(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("emaki:section-index-open"));
  }, []);

  const showSectionIndexTrigger = useMemo(() => {
    if (isByobuScroll(data)) {
      return Array.isArray(allSpots) && allSpots.length > 1;
    }
    if (Array.isArray(data?.panels) && data.panels.length > 1) return true;
    return Array.isArray(data?.emakis) && data.emakis.length > 1;
  }, [data, allSpots]);

  // コメンタリーバー（SceneCommentaryBar）の開閉状態を購読する。
  // 縦画面ズームの下部キャプションで段タイトルを重複表示しないためのフラグ
  // （シートの開閉 state は SceneCommentaryBar 内の shell が保持するためイベント経由）。
  const [isCommentaryExpanded, setIsCommentaryExpanded] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleCommentaryState = (e) => {
      setIsCommentaryExpanded(Boolean(e?.detail?.open));
    };
    window.addEventListener("emaki:commentary-state", handleCommentaryState);
    return () =>
      window.removeEventListener("emaki:commentary-state", handleCommentaryState);
  }, []);

  // 縦画面ズーム右端バー: コメンタリーバー（useEmakiSceneCommentary）と同一の
  // シーン単位 index（navIndex 以下の最後の詞書 linkId）と章名を共有する。
  const zoomSceneMeta = useMemo(() => {
    const emakis = data?.emakis;
    const fallbackChapter =
      emakis?.[liveSceneIndex]?.chapter ?? emakis?.[liveSceneIndex]?.title ?? "";
    if (!Array.isArray(emakis)) {
      return { likeIndex: liveSceneIndex, chapter: fallbackChapter };
    }
    const ekotobas = emakis.filter((item) => item.cat === "ekotoba");
    if (!ekotobas.length) {
      return { likeIndex: liveSceneIndex, chapter: fallbackChapter };
    }
    let active = ekotobas[0];
    ekotobas.forEach((item) => {
      if (item.linkId <= liveSceneIndex) active = item;
    });
    return {
      likeIndex: active.linkId,
      chapter: active.chapter || fallbackChapter,
    };
  }, [data?.emakis, liveSceneIndex]);

  // 縦画面ズーム下部キャプション用: ロケール別の段タイトル（章見出し）。
  // emakis[n] の chapter は "1" 等の番号のみのことがあるため、
  // chapters[] のローカライズ済み見出しを優先し、数値のみは空文字に落とす。
  const zoomSceneHeading = useMemo(() => {
    const item = data?.emakis?.[liveSceneIndex];
    if (!item) return "";
    const chapterVal = String(item.chapter ?? "").trim();
    const chapterEntry =
      Array.isArray(data?.chapters) && chapterVal
        ? data.chapters.find(
            (c) => String(c?.chapter ?? "").trim() === chapterVal
          )
        : null;
    const candidates =
      locale === "ja"
        ? [
            chapterEntry?.title,
            getChapterFieldRaw(
              data?.titleen,
              data?.title,
              chapterVal,
              "title",
              "",
              item.genji_chapter
            ),
            item.chapterTitle,
            item.title,
            item.chapter,
          ]
        : [
            chapterEntry?.[`title_${locale}`],
            getChapterFieldRaw(
              data?.titleen,
              data?.title,
              chapterVal,
              locale === "zh-Hans" ? "title_zh" : `title_${locale}`,
              "",
              item.genji_chapter
            ),
            getChapterFieldRaw(
              data?.titleen,
              data?.title,
              chapterVal,
              "titleen",
              "",
              item.genji_chapter
            ),
            chapterEntry?.titleen,
            chapterEntry?.title_en,
            chapterEntry?.title,
            item[`chapter_${locale}`],
            item.chapteren,
            item.chapterTitleen,
            item.titleen,
            item.title,
            item.chapter,
          ];
    const raw = candidates.find(
      (v) => typeof v === "string" && v.trim() !== ""
    );
    let text = String(raw ?? "").trim();
    if (/^\d+$/.test(text)) text = "";
    if (text) return text;
    const linkId = String(item.linkId ?? item.link_id ?? "").trim();
    if (linkId) return linkId;
    return String(liveSceneIndex + 1);
  }, [data?.emakis, data?.chapters, liveSceneIndex, locale]);

  const zoomSceneShareTitle = zoomSceneMeta.chapter
    ? `${shareTitle} — ${zoomSceneMeta.chapter}`
    : shareTitle;

  const zoomSceneShareUrl = buildShareUrl({
    locale,
    asPath,
    locales,
    defaultLocale,
    navIndex: liveSceneIndex,
  });

  return {
    refs: {
      articleRef,
      entryContainerRef,
      indicatorElRef,
    },
    layoutState: {
      orientation,
      toggleFullscreen,
      commentaryFloating: commentaryFloatingEffective,
      viewerLayout: viewerLayoutEffective,
      viewerTopInset,
      hasCommentaryData,
      isByobu,
      isSpotGuide,
      isPalmMode,
      isZoomed,
      hasNextVolume,
      showEndNudge,
      hasPanoramaSpots,
      panoramaSpots,
      panoramaLinkId,
      processedEmakis,
      nextContentMounted,
      windowCenter,
      windowIsPlaying,
      ebikiPickerEnabled,
      isEditSpotsMode,
      isLtr,
      selectedSpot,
      selectedSpotId,
      allSpots,
      canShowQuizChrome,
      isUIVisible,
      fabMode,
    },
    chromeProps: {
      scroll,
      isEditSpotsMode,
      isSpotEditMode,
      isQuizEditMode,
      handleToggleEditSpots,
      handleToggleEditQuiz,
      isUIVisible,
      commentaryFloating: commentaryFloatingEffective,
      showWheelToast,
      setShowWheelToast,
      indicatorElRef,
      isScrolling,
      onToggleTheater,
      isTheaterMode,
      t,
      toggleFullscreen,
      isZoomed,
      toggleZoom,
      entryContainerRef,
      handleToId,
      data,
      isPlayMode,
      isAutoScrolling,
      startPlayMode,
      stopPlayMode,
      isLtr,
      sceneLikeIndex: zoomSceneMeta.likeIndex,
      sceneLikeChapter: zoomSceneMeta.chapter,
      sceneShareUrl: zoomSceneShareUrl,
      sceneShareTitle: zoomSceneShareTitle,
      workTitle: emakiDisplayTitle(data, locale),
      sceneHeading: zoomSceneHeading,
      openPolaroidModal: handleOpenPolaroidModal,
      onOpenSectionIndexModal: handleOpenSectionIndexModal,
      showSectionIndex: showSectionIndexTrigger,
    },
    overlaysProps: {
      scroll,
      isHelpModalOpen,
      isPolaroidModalOpen,
      processedEmakis,
      data,
      polaroidSceneIndex,
      polaroidInitialZoom,
      polaroidInitialPan,
      polaroidInitialLayout,
      polaroidModalKey,
      handleClosePolaroidModal,
      canShowQuizChrome,
      openQuizUi,
      isUIVisible,
      isZoomed,
      fabMode,
      activeQuiz,
      quizSession,
      quizUi,
      emakiId,
      handleQuizSessionChange,
      closeQuizUi,
      abandonQuizUi,
      handleQuizJumpLocal,
      handleQuizJumpScroll,
      isScrollFeedbackOpen,
      setIsScrollFeedbackOpen,
      getScrollRatio,
      locale,
      handleScrollFeedbackSubmitted,
      showSharePullPrompt,
      handleSharePromptCopy,
      dismissSharePrompt,
      showMidFeedbackPrompt,
      handleMidFeedbackPrimary,
      dismissMidFeedbackPrompt,
      showScrollFeedbackEndPrompt,
      dismissEndPrompt,
      shareTitle,
      navIndex,
      liveSceneIndex,
      scrollFeedbackSubmitted,
      isLtr,
    },
    stageProps: {
      handleRailPointerDown,
      stageHandlers,
      handleRailWheel,
      onEbikiPick,
      onSelectSpot,
    },
    zoomLayerProps: {
      isZoomed,
      onCapture: handleCaptureFromZoom,
      scale: zoomScale,
      panX,
      panY,
      zoomRef,
      stageRef: zoomStageRef,
      stripRef: zoomStripRef,
      zoomIn,
      zoomOut,
      resetZoom: handleResetZoom,
      handlers: zoomHandlers,
      slices: zoomSlices,
      centerKey: zoomCenterIndex,
      data,
      ebikiPickerEnabled,
      onSelectSpot,
      selectedSpotId,
      isLtr,
      orientation,
      isMobileLandscape,
      isZoomPlaying,
      onToggleZoomPlay: toggleZoomPlay,
      onOpenCommentary: handleOpenCommentaryFromZoom,
      onOpenSectionIndexModal: handleOpenSectionIndexModal,
      showSectionIndex: showSectionIndexTrigger,
      workTitle: emakiDisplayTitle(data, locale),
      sceneHeading: zoomSceneHeading,
      isCommentaryExpanded,
      sceneLikeIndex: zoomSceneMeta.likeIndex,
      sceneLikeChapter: zoomSceneMeta.chapter,
      sceneShareTitle: zoomSceneShareTitle,
      sceneShareUrl: zoomSceneShareUrl,
    },
    commentaryBarProps: {
      data,
      navIndex: liveSceneIndex,
      isFullscreen: Boolean(toggleFullscreen || isZoomed),
      isZoomed,
      isMobileLandscape,
      commentaryFloating: commentaryFloatingEffective,
      openPolaroidModal: handleOpenPolaroidModal,
      entryContainerRef,
      isPlayMode,
      onIdlePauseChange: setIdlePaused,
      onIdleActivity: resetIdleTimer,
      selectedSpot,
      onClearSelectedSpot,
      allSpots,
      onSelectSpot: onSelectSpotFromCommentary,
      canShowQuizChrome,
      openQuizUi,
      isUIVisible,
      fabMode,
      isLtr,
    },
    ebikiHudProps: {
      hudData: ebikiPickerHud,
      onClose: clearEbikiPickerHud,
    },
  };
}
