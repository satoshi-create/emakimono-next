import { useCallback, useRef, useLayoutEffect } from "react";
import {
  computeArticleToStripHeightScale,
  computeTouchAnchoredPanAdjust,
  computeZoomAlignPanXContent,
  computeZoomRealignScreenPan,
  contentXFromArticleClientPoint,
  readZoomViewportSnapshot,
  sceneIndexAtContentXForZoom,
} from "@/libs/viewer/emakiZoomEntryAlign";

export default function useZoomEntryAlign({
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
  applyPan,
  openZoom,
  zoomCenterIndex,
  setZoomCenterIndex,
  setZoomStageMetrics,
  zoomSlices,
  zoomStageMetrics,
  pendingZoomAlignRef,
  zoomAlignSettledRef,
  tryApplyZoomRealignRef,
}) {
  const liveZoomPanRef = useRef({ x: panX, y: panY });
  liveZoomPanRef.current = { x: panX, y: panY };

  const computeZoomAlignPanX = useCallback(
    (centerIndex, rowHeightPx) => {
      const el = articleRef.current;
      const stageEl = getStageEl();
      const items = processedEmakis;
      if (!el || !items?.length || !(rowHeightPx > 0)) return 0;
      const snap = readZoomViewportSnapshot(el, stageEl, isLtrScroll);
      return computeZoomAlignPanXContent({
        emakis: items,
        centerIndex,
        rowHeightPx,
        stageWidthPx: snap.stageWidthPx,
        zoomMinSlices,
        articleWidthPx: snap.articleWidthPx,
        scrollAlongPx: snap.scrollAlongPx,
        articleInsetX: snap.articleInsetX,
        k: computeArticleToStripHeightScale(
          rowHeightPx,
          snap.articleUnitHeightPx
        ),
        isLtr: isLtrScroll,
      });
    },
    [processedEmakis, zoomMinSlices, articleRef, getStageEl, isLtrScroll]
  );

  const applyZoomRealign = useCallback(() => {
    if (!isZoomed || zoomAlignSettledRef.current) return false;
    const pending = pendingZoomAlignRef.current;
    const stripEl = stripRef?.current;
    const stageEl = getStageEl();
    if (!pending || !stripEl || !stageEl) return false;
    const stripRect = stripEl.getBoundingClientRect?.();
    const stageRect = stageEl.getBoundingClientRect?.();
    if (
      !stripRect ||
      !stageRect ||
      !(stripRect.width > 0) ||
      !(stripRect.height > 0) ||
      !(stageRect.width > 0) ||
      !(stageRect.height > 0)
    ) {
      return false;
    }
    const rowHeightPx =
      stripEl.offsetHeight || stageEl.clientHeight || pending.rowHeightPx;
    if (!(rowHeightPx > 0)) return false;
    if (pending.touchAnchored) {
      zoomAlignSettledRef.current = true;
      return true;
    }
    const alignPanX = computeZoomAlignPanX(pending.centerIndex, rowHeightPx);
    const screenPanX = computeZoomRealignScreenPan({
      alignPanXContent: alignPanX,
      contentPanAdjust: pending.contentPanAdjust,
      scale: zoomScale,
    });
    zoomAlignSettledRef.current = true;
    pending.rowHeightPx = rowHeightPx;
    if (typeof applyPan === "function") {
      applyPan(screenPanX, liveZoomPanRef.current.y);
    }
    return true;
  }, [
    isZoomed,
    getStageEl,
    stripRef,
    computeZoomAlignPanX,
    applyPan,
    zoomScale,
  ]);

  tryApplyZoomRealignRef.current = applyZoomRealign;

  useLayoutEffect(() => {
    if (!isZoomed) return undefined;
    const rafId = requestAnimationFrame(() => {
      applyZoomRealign();
    });
    return () => cancelAnimationFrame(rafId);
  }, [isZoomed, zoomSlices, zoomCenterIndex, zoomStageMetrics, applyZoomRealign]);

  const enterZoomAtPoint = useCallback(
    (clientX, clientY, initialScale, preferredCenterIndex) => {
      const el = articleRef.current;
      const stageEl = getStageEl() || el;
      const containerHeight = stageEl?.clientHeight || 0;
      let centerIndex = Number.isFinite(preferredCenterIndex)
        ? preferredCenterIndex
        : Number.isFinite(contentWindowCenterRef?.current)
          ? contentWindowCenterRef.current
          : zoomCenterIndex;

      if (
        !Number.isFinite(preferredCenterIndex) &&
        el &&
        el.clientWidth > 0 &&
        el.clientHeight > 0
      ) {
        const rect = el.getBoundingClientRect();
        const contentX = contentXFromArticleClientPoint({
          scrollLeftPx: el.scrollLeft,
          rect,
          clientX,
          isLtr: isLtrScroll,
        });
        const estimated = sceneIndexAtContentXForZoom(
          data.emakis,
          contentX,
          getArticleUnitHeight(el) || containerHeight
        );
        if (Number.isFinite(estimated)) centerIndex = estimated;
      }

      const measuredHeight = containerHeight;
      const measuredWidth = stageEl?.clientWidth || 0;
      if (measuredHeight > 0 || measuredWidth > 0) {
        setZoomStageMetrics({ height: measuredHeight, width: measuredWidth });
      }
      setZoomCenterIndex(centerIndex);
      const startScale =
        typeof initialScale === "number" && Number.isFinite(initialScale)
          ? initialScale
          : undefined;
      const alignAtCenter = computeZoomAlignPanX(centerIndex, measuredHeight);
      const touchAnchored =
        startScale === 1 &&
        Number.isFinite(clientX) &&
        Number.isFinite(clientY);
      const stageElForAnchor = entryContainerRef.current || el;
      const stageRect = stageElForAnchor?.getBoundingClientRect?.();
      const touchPan =
        Number.isFinite(clientX) &&
        Number.isFinite(clientY) &&
        startScale > 0
          ? computeTouchAnchoredPanAdjust({
              alignPanXContent: alignAtCenter,
              clientX,
              clientY,
              stageRect,
              startScale,
            })
          : {
              initialPanX: alignAtCenter,
              initialPanY: 0,
              contentPanAdjust: 0,
            };
      pendingZoomAlignRef.current = {
        centerIndex,
        rowHeightPx: measuredHeight,
        contentPanAdjust: touchPan.contentPanAdjust,
        touchAnchored,
      };
      zoomAlignSettledRef.current = false;
      openZoom(
        clientX,
        clientY,
        touchPan.initialPanX,
        initialScale,
        touchPan.initialPanY
      );
    },
    [
      data.emakis,
      zoomCenterIndex,
      computeZoomAlignPanX,
      getArticleUnitHeight,
      getStageEl,
      contentWindowCenterRef,
      openZoom,
      articleRef,
      entryContainerRef,
      isLtrScroll,
      setZoomCenterIndex,
      setZoomStageMetrics,
    ]
  );

  return { enterZoomAtPoint };
}