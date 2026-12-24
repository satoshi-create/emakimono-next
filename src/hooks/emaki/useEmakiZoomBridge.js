import { useCallback, useRef } from "react";
import { isByobuScroll } from "@/utils/isByobuScroll";
import {
  ZOOM_STRIP_MIN_SLICES,
  ZOOM_STRIP_MIN_SLICES_BYOBU,
} from "@/libs/constants/viewerPlayback";
import useEmakiPolaroidBridge from "@/hooks/emaki/useEmakiPolaroidBridge";
import useZoomStripWindow from "@/hooks/emaki/zoom/useZoomStripWindow";
import useZoomEntryAlign from "@/hooks/emaki/zoom/useZoomEntryAlign";
import useZoomPanoramaJump from "@/hooks/emaki/zoom/useZoomPanoramaJump";
import useZoomNavSync from "@/hooks/emaki/zoom/useZoomNavSync";

export default function useEmakiZoomBridge({
  data,
  processedEmakis,
  articleRef,
  entryContainerRef,
  stageRef,
  contentWindowCenterRef,
  liveSceneIndex,
  isZoomed,
  zoomScale,
  panX,
  panY,
  stripRef,
  applyPan,
  openZoom,
  resetZoom: originalResetZoom,
  toggleZoom: originalToggleZoom,
  enterZoomRef,
  zoomToSlicePercentRef,
  onZoomOpenTrack,
  onZoomCloseTrack,
  orientation = "",
  navIndex,
  setnavIndex,
}) {
  const zoomMinSlices = isByobuScroll(data)
    ? ZOOM_STRIP_MIN_SLICES_BYOBU
    : ZOOM_STRIP_MIN_SLICES;

  const readingDirection = data?.readingDirection === "ltr" ? "ltr" : "rtl";
  const isLtrScroll = readingDirection === "ltr";

  const getArticleUnitHeight = useCallback(
    (el) => (el ? el.offsetHeight || el.clientHeight || 0 : 0),
    []
  );

  const getStageEl = useCallback(() => {
    const stage = stageRef?.current;
    if (stage) return stage;
    const article = articleRef?.current;
    if (article) return article;
    return entryContainerRef.current || null;
  }, [articleRef, entryContainerRef, stageRef]);

  const programmaticJumpUntilRef = useRef(0);
  const pendingZoomAlignRef = useRef(null);
  const zoomAlignSettledRef = useRef(false);
  const tryApplyZoomRealignRef = useRef(null);
  /** @type {import('react').MutableRefObject<'scroll' | 'client' | 'none'>} */
  const zoomAlignModeRef = useRef("none");

  const {
    zoomCenterIndex,
    setZoomCenterIndex,
    zoomStageMetrics,
    setZoomStageMetrics,
    zoomSlices,
  } = useZoomStripWindow({
    data,
    processedEmakis,
    articleRef,
    stageRef,
    stripRef,
    applyPan,
    isZoomed,
    panX,
    panY,
    zoomScale,
    orientation,
    zoomMinSlices,
    isLtrScroll,
    getStageEl,
    pendingZoomAlignRef,
    zoomAlignSettledRef,
    zoomAlignModeRef,
    tryApplyZoomRealignRef,
    programmaticJumpUntilRef,
  });

  const { enterZoomAtPoint } = useZoomEntryAlign({
    processedEmakis,
    data,
    articleRef,
    entryContainerRef,
    stripRef,
    contentWindowCenterRef,
    getStageEl,
    getArticleUnitHeight,
    isLtrScroll,
    zoomMinSlices,
    isZoomed,
    zoomScale,
    panX,
    panY,
    applyPan,
    openZoom,
    zoomCenterIndex,
    setZoomCenterIndex,
    setZoomStageMetrics,
    zoomSlices,
    zoomStageMetrics,
    pendingZoomAlignRef,
    zoomAlignSettledRef,
    zoomAlignModeRef,
    tryApplyZoomRealignRef,
  });

  const { zoomToSlicePercent } = useZoomPanoramaJump({
    data,
    processedEmakis,
    articleRef,
    getStageEl,
    zoomMinSlices,
    openZoom,
    setZoomCenterIndex,
    setZoomStageMetrics,
    programmaticJumpUntilRef,
    pendingZoomAlignRef,
    zoomAlignSettledRef,
    zoomAlignModeRef,
  });

  useZoomNavSync({
    data,
    isZoomed,
    navIndex,
    setnavIndex,
    panX,
    panY,
    zoomScale,
    zoomCenterIndex,
    zoomStageMetrics,
    zoomSlices,
    isLtrScroll,
    getStageEl,
    zoomToSlicePercent,
    programmaticJumpUntilRef,
  });

  const {
    handleCaptureFromZoom,
    handleOpenPolaroidModal,
    handleClosePolaroidModal,
    isPolaroidModalOpen,
    polaroidSceneIndex,
    polaroidInitialZoom,
    polaroidInitialPan,
    polaroidInitialLayout,
    polaroidModalKey,
  } = useEmakiPolaroidBridge({
    data,
    processedEmakis,
    articleRef,
    entryContainerRef,
    zoomScale,
    zoomCenterIndex,
    liveSceneIndex,
  });

  if (enterZoomRef) {
    enterZoomRef.current = enterZoomAtPoint;
  }

  if (zoomToSlicePercentRef) {
    zoomToSlicePercentRef.current = zoomToSlicePercent;
  }

  const resetZoom = useCallback(() => {
    if (onZoomCloseTrack) onZoomCloseTrack();
    programmaticJumpUntilRef.current = 0;
    setZoomCenterIndex(0);
    setZoomStageMetrics({ height: 0, width: 0 });
    originalResetZoom();
  }, [onZoomCloseTrack, originalResetZoom, setZoomCenterIndex, setZoomStageMetrics]);

  const toggleZoom = useCallback(
    (e) => {
      if (!isZoomed) {
        if (onZoomOpenTrack) onZoomOpenTrack("button");
      } else {
        if (onZoomCloseTrack) onZoomCloseTrack();
      }
      originalToggleZoom(e);
    },
    [isZoomed, onZoomOpenTrack, onZoomCloseTrack, originalToggleZoom]
  );

  return {
    zoomSlices,
    zoomCenterIndex,
    enterZoomAtPoint,
    zoomToSlicePercent,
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
  };
}