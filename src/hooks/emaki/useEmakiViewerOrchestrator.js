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
import useEmakiZoomActions, {
  useEmakiZoomPanCallbacks,
} from "@/hooks/emaki/useEmakiZoomActions";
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
  /** ホイール直前で全画面を同期的に叩いた直後、onOpen 側の二重呼び出しを抑止 */
  const zoomFullscreenFromWheelRef = useRef(false);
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

  const {
    handleZoomOpenWithTrack,
    handleZoomCloseWithTrack,
    zoomMaxScaleRef,
  } = useEmakiZoomOpenHandlers({ emakiId, stopPlayMode });

  const {
    handleViewerDoubleTap,
    exitLinkedFullscreenIfNeeded,
    handleZoomOpen,
    handleWheelZoomEnter,
  } = useEmakiZoomPanCallbacks({
    touchDoubleTapAtRef,
    zoomFullscreenFromWheelRef,
    handleZoomOpenWithTrack,
    toggleFullscreen,
    handleFullScreen,
  });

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
    onOpen: handleZoomOpen,
    onDoubleTap: handleViewerDoubleTap,
    containerRef: entryContainerRef,
    requestZoomRef: enterZoomRef,
    orientation,
    isLtr,
    linkedFullscreen: Boolean(toggleFullscreen),
    onExplicitZoomDismiss: exitLinkedFullscreenIfNeeded,
    onWheelZoomEnter: handleWheelZoomEnter,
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

  const {
    handleResetZoom,
    handleExitImmersed,
    handleToggleZoom,
    handleOpenCommentaryFromZoom,
    zoomSceneMeta,
    zoomSceneHeading,
  } = useEmakiZoomActions({
    resetZoom,
    toggleZoom,
    isZoomed,
    toggleFullscreen,
    handleFullScreen,
    exitLinkedFullscreenIfNeeded,
    data,
    liveSceneIndex,
    locale,
  });

  const hasCommentaryData = Boolean(scroll);
  const isByobu = isByobuScroll(data);
  const isSpotGuide = isSpotGuideScroll(data);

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
      toggleZoom: handleToggleZoom,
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
      orientation,
      isMobileLandscape,
      onExitImmersed: handleExitImmersed,
      articleRef,
      getScrollRatio,
      onOpenCommentary: handleOpenCommentaryFromZoom,
      onCapture: handleCaptureFromZoom,
      isCommentaryExpanded,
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
      orientation,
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
      isFullscreen: Boolean(toggleFullscreen),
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
