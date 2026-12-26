import { useState, useMemo, useCallback, useRef, useEffect, useLayoutEffect } from "react";
import {
  computeZoomPanSliceShift,
  computeZoomStripRange,
} from "@/utils/emakiContentWindow";
import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";
import { computePanBoundsPx } from "@/libs/viewer/emakiCameraEngine";
import { trackZoomShortSwipe } from "@/libs/api/measurementUtils";

export default function useZoomStripWindow({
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
}) {
  const [zoomCenterIndex, setZoomCenterIndex] = useState(0);
  const [zoomStageMetrics, setZoomStageMetrics] = useState({ height: 0, width: 0 });

  const collectZoomSlices = useCallback(
    (centerIndex, metrics = {}) => {
      const items = processedEmakis;
      if (!items?.length) return [];
      const heightEl = getStageEl();
      let rowHeightPx =
        metrics.height || heightEl?.clientHeight || 0;
      if (!(rowHeightPx > 0) && typeof window !== "undefined") {
        rowHeightPx = window.innerHeight || 0;
      }
      if (!(rowHeightPx > 0)) return [];
      const stageWidthPx = metrics.width || heightEl?.clientWidth || 0;
      const { from, to } = computeZoomStripRange(
        items,
        centerIndex,
        rowHeightPx,
        stageWidthPx,
        zoomMinSlices
      );
      const list = [];
        for (let i = from; i <= to; i += 1) {
          const item = items[i];
          if (!item?.src) continue;
          list.push({
            key: i,
            src: buildCloudflareImageUrl(item.src, [], {
              purpose: "zoom",
              workTitleEn: data?.titleen,
              delivery: item.delivery,
              r2Key: item.r2Key,
            }),
            srcWidth: item.srcWidth || 0,
            srcHeight: item.srcHeight || 0,
            spots: item.spots || [],
            linkId: item.linkId,
          });
        }
        return list;
      },
      [data?.titleen, processedEmakis, zoomMinSlices, getStageEl]
  );

  const zoomSlices = useMemo(
    () => collectZoomSlices(zoomCenterIndex, zoomStageMetrics),
    [collectZoomSlices, zoomCenterIndex, zoomStageMetrics]
  );

  const prevZoomPanRef = useRef({ x: panX, y: panY });
  const panSlideRef = useRef(null);
  const lastZoomShortSwipeRef = useRef("");
  const isLtrScrollRef = useRef(isLtrScroll);
  isLtrScrollRef.current = isLtrScroll;

  useLayoutEffect(() => {
    if (!isZoomed) {
      panSlideRef.current = null;
      programmaticJumpUntilRef.current = 0;
      lastZoomShortSwipeRef.current = "";
      prevZoomPanRef.current = { x: panX, y: panY };
      pendingZoomAlignRef.current = null;
      zoomAlignSettledRef.current = false;
      zoomAlignModeRef.current = "none";
      return;
    }
    const prev = prevZoomPanRef.current;
    prevZoomPanRef.current = { x: panX, y: panY };
    if (panSlideRef.current) return;
    if (programmaticJumpUntilRef.current && Date.now() < programmaticJumpUntilRef.current) {
      return;
    }
    if (!zoomAlignSettledRef.current) return;
    if (pendingZoomAlignRef.current) return;
    if (zoomAlignModeRef.current !== "none") return;
    // scale 変化直後（ホイールズーム中）の境界誤発火を防ぐ
    if (panSlideRef.current) return;
    programmaticJumpUntilRef.current = 0;
    const direction = Math.sign((panX || 0) - (prev.x || 0));
    if (!direction) return;
    const strip = stripRef?.current;
    const stage = getStageEl() || articleRef.current;
    if (!strip || !stage) return;
    const contentW = strip.offsetWidth || 0;
    const contentH = strip.offsetHeight || 0;
    const bounds = computePanBoundsPx(
      contentW,
      contentH,
      stage.clientWidth || 0,
      stage.clientHeight || 0,
      zoomScale
    );
    if (!bounds || !(bounds.maxX > 0)) return;
    const preloadThreshold = Math.min(
      bounds.maxX * 0.5,
      Math.max(120, (zoomStageMetrics.width || stage.clientWidth || 0) * 0.4)
    );
    if (Math.abs(panX) < bounds.maxX - preloadThreshold) return;
    if (Math.sign(panX) !== direction) return;
    const rowHeightPx =
      zoomStageMetrics.height || stage.clientHeight || 0;
    const stageWidthPx =
      zoomStageMetrics.width || stage.clientWidth || 0;
    const count = processedEmakis?.length || 0;
    if (!count || !(rowHeightPx > 0)) return;
    const ltr = isLtrScrollRef.current;
    const step =
      direction > 0 ? (ltr ? -1 : 1) : ltr ? 1 : -1;
    const nextCenter = Math.max(
      0,
      Math.min(count - 1, zoomCenterIndex + step)
    );
    if (nextCenter === zoomCenterIndex) return;
    const prevRange = computeZoomStripRange(
      processedEmakis,
      zoomCenterIndex,
      rowHeightPx,
      stageWidthPx,
      zoomMinSlices
    );
    const nextRange = computeZoomStripRange(
      processedEmakis,
      nextCenter,
      rowHeightPx,
      stageWidthPx,
      zoomMinSlices
    );
    if (
      prevRange.from === nextRange.from &&
      prevRange.to === nextRange.to
    ) {
      return;
    }
    panSlideRef.current = {
      prevFrom: prevRange.from,
      prevTo: prevRange.to,
      nextFrom: nextRange.from,
      nextTo: nextRange.to,
      rowHeightPx,
      scale: zoomScale,
      panX,
      panY,
    };
    if (orientation === "portrait" && data?.titleen) {
      const swipeKey = `${zoomCenterIndex}->${nextCenter}`;
      if (lastZoomShortSwipeRef.current !== swipeKey) {
        lastZoomShortSwipeRef.current = swipeKey;
        const fromScene =
          processedEmakis?.[zoomCenterIndex]?.linkId ?? zoomCenterIndex;
        const toScene =
          processedEmakis?.[nextCenter]?.linkId ?? nextCenter;
        trackZoomShortSwipe(
          data.titleen,
          fromScene,
          toScene,
          nextCenter > zoomCenterIndex ? "next" : "prev",
        );
      }
    }
    setZoomCenterIndex(nextCenter);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pan 変化時のみ判定
  }, [isZoomed, panX, panY, zoomScale, zoomCenterIndex]);

  useLayoutEffect(() => {
    const pending = panSlideRef.current;
    if (!pending) return;
    panSlideRef.current = null;
    const { panX: correctedX } = computeZoomPanSliceShift({
      emakis: processedEmakis,
      prevFrom: pending.prevFrom,
      prevTo: pending.prevTo,
      nextFrom: pending.nextFrom,
      nextTo: pending.nextTo,
      rowHeightPx: pending.rowHeightPx,
      scale: pending.scale,
      panX: pending.panX,
      readingDirection: isLtrScrollRef.current ? "ltr" : "rtl",
    });
    prevZoomPanRef.current = { x: correctedX, y: pending.panY };
    if (typeof applyPan === "function") applyPan(correctedX, pending.panY);
  }, [zoomSlices, processedEmakis, applyPan]);

  useEffect(() => {
    if (!isZoomed) return undefined;
    const update = () => {
      const stageEl = getStageEl();
      const h = stageEl?.clientHeight || 0;
      const w = stageEl?.clientWidth || 0;
      if (!(h > 0 || w > 0)) return;
      setZoomStageMetrics((prev) => {
        if (prev.height === h && prev.width === w) return prev;
        return { height: h, width: w };
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(update);
      const stageEl = getStageEl();
      if (stageEl) ro.observe(stageEl);
      if (stageRef?.current && stageRef.current !== stageEl) {
        ro.observe(stageRef.current);
      }
      if (stripRef?.current) ro.observe(stripRef.current);
    }
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      ro?.disconnect();
    };
  }, [isZoomed, getStageEl, stageRef, stripRef]);

  return {
    zoomCenterIndex,
    setZoomCenterIndex,
    zoomStageMetrics,
    setZoomStageMetrics,
    zoomSlices,
  };
}