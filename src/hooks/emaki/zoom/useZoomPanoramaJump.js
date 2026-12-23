import { useCallback } from "react";
import { computeZoomStripRange, sceneWidthPx } from "@/utils/emakiContentWindow";
import {
  buildPanoramaLayout,
  computeContentPanYFromV,
  computeFitScaleFromRectPercent,
  findSliceByEmakiIndex,
  panoramaUToStripXContentPx,
  slicePercentToPanoramaUV,
} from "@/libs/viewer/emakiCameraEngine";
import { clampSpotJumpScale } from "@/hooks/emaki/useEmakiSpotNavigation";

const DEBUG_QUIZ_JUMP = false;

function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_JUMP) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

export default function useZoomPanoramaJump({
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
}) {
  const zoomToSlicePercent = useCallback(
    ({
      sliceIndex,
      centerX,
      centerY,
      targetScale,
      rectW,
      rectH,
      targetRect,
      readingDirection: readingDirectionArg,
      skipSpotClamp = false,
    }) => {
      const scrollLtr =
        (readingDirectionArg ?? data?.readingDirection) === "ltr";
      const el = articleRef.current;
      const items = processedEmakis;
      const stageEl = getStageEl() || el;
      const containerHeight = stageEl?.clientHeight || 0;
      const measuredHeight = containerHeight;
      const measuredWidth = stageEl?.clientWidth || 0;
      if (measuredHeight > 0 || measuredWidth > 0) {
        setZoomStageMetrics({ height: measuredHeight, width: measuredWidth });
      }
      const rawIdx = Number.isFinite(sliceIndex) ? sliceIndex : 0;
      const targetEmakiItem = data?.emakis?.[rawIdx];
      const mappedIdx =
        targetEmakiItem && Array.isArray(items)
          ? items.findIndex(
              (it) =>
                it === targetEmakiItem ||
                (targetEmakiItem.src && it?.src === targetEmakiItem.src)
            )
          : -1;
      const centerIndex = mappedIdx >= 0 ? mappedIdx : rawIdx;
      setZoomCenterIndex(centerIndex);

      let initialPanX = 0;
      let totalFullWidthPx = 0;
      const rowH = measuredHeight;
      const cx = Number.isFinite(centerX) ? centerX : 50;
      const cy = Number.isFinite(centerY) ? centerY : 50;
      const readingRd = scrollLtr ? "ltr" : "rtl";
      const layout = buildPanoramaLayout(data?.emakis ?? [], readingRd);
      const targetUV = slicePercentToPanoramaUV(layout, {
        emakiIndex: rawIdx,
        x: cx,
        y: cy,
      });
      const initialPanY = computeContentPanYFromV(
        targetUV?.v ?? cy / 100,
        measuredHeight
      );

      if (rowH > 0 && items?.length) {
        for (let i = 0; i < items.length; i += 1) {
          totalFullWidthPx += sceneWidthPx(items[i], rowH);
        }
      }

      if (
        rowH > 0 &&
        items?.length &&
        Number.isFinite(centerIndex) &&
        targetUV
      ) {
        const { from, to } = computeZoomStripRange(
          items,
          centerIndex,
          rowH,
          measuredWidth,
          zoomMinSlices
        );
        const renderedSliceWidth = (item) =>
          item?.src ? sceneWidthPx(item, rowH) : 0;
        let stripWidth = 0;
        for (let i = from; i <= to; i += 1) {
          stripWidth += renderedSliceWidth(items[i]);
        }
        const mapToEmakiIdx = (itemIdx) => {
          const it = items[itemIdx];
          if (!it || !Array.isArray(data?.emakis)) return itemIdx;
          const idx = data.emakis.findIndex((e) => e === it || (it.src && e?.src === it.src));
          return idx >= 0 ? idx : itemIdx;
        };
        let fromSlice = findSliceByEmakiIndex(layout, mapToEmakiIdx(from));
        if (!fromSlice) {
          for (let i = from; i <= to; i += 1) {
            const candidate = findSliceByEmakiIndex(layout, mapToEmakiIdx(i));
            if (candidate) {
              fromSlice = candidate;
              break;
            }
          }
        }
        let toSlice = findSliceByEmakiIndex(layout, mapToEmakiIdx(to));
        if (!toSlice) {
          for (let i = to; i >= from; i -= 1) {
            const candidate = findSliceByEmakiIndex(layout, mapToEmakiIdx(i));
            if (candidate) {
              toSlice = candidate;
              break;
            }
          }
        }
        if (fromSlice && toSlice && stripWidth > 0) {
          const stripRange = {
            stripWidthPx: stripWidth,
            stripHeightPx: rowH,
            uStripStart: fromSlice.uStart,
            uStripEnd: toSlice.uEnd,
          };
          let xFromStripStart = panoramaUToStripXContentPx(
            targetUV.u,
            stripRange
          );
          if (!scrollLtr) {
            xFromStripStart = stripWidth - xFromStripStart;
          }
          initialPanX = stripWidth / 2 - xFromStripStart;
        }
      }

      const rw = Number(rectW ?? targetRect?.w);
      const rh = Number(rectH ?? targetRect?.h);
      const fitScale = computeFitScaleFromRectPercent(
        rw,
        rh,
        measuredWidth,
        measuredHeight,
        totalFullWidthPx
      );

      const rawStartScale =
        typeof fitScale === "number"
          ? fitScale
          : typeof targetScale === "number" && Number.isFinite(targetScale)
            ? targetScale
            : undefined;
      const startScale =
        typeof rawStartScale === "number" && !skipSpotClamp
          ? clampSpotJumpScale(rawStartScale)
          : rawStartScale;
      logDebug("JUMP_3_PAN", {
        sliceIndex: rawIdx,
        centerIndex,
        centerX: cx,
        centerY: cy,
        targetScale,
        fitScale,
        appliedScale: startScale,
        readingDirection: scrollLtr ? "ltr" : "rtl",
        containerWidth: measuredWidth,
        containerHeight: measuredHeight,
        totalFullWidthPx,
        initialPanX,
        initialPanY,
        rectW: rw,
        rectH: rh,
      });
      programmaticJumpUntilRef.current = Date.now() + 600;
      pendingZoomAlignRef.current = null;
      zoomAlignSettledRef.current = true;
      zoomAlignModeRef.current = "none";
      openZoom(
        undefined,
        undefined,
        initialPanX,
        startScale,
        initialPanY,
        "none"
      );
    },
    [
      processedEmakis,
      zoomMinSlices,
      openZoom,
      articleRef,
      getStageEl,
      data?.readingDirection,
      data?.emakis,
      setZoomCenterIndex,
      setZoomStageMetrics,
      programmaticJumpUntilRef,
      pendingZoomAlignRef,
      zoomAlignSettledRef,
      zoomAlignModeRef,
    ]
  );

  return { zoomToSlicePercent };
}