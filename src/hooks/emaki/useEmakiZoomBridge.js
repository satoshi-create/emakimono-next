import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import {
  computeZoomStripRange,
  sceneIndexAtContentX,
  sceneWidthPx,
} from "@/utils/emakiContentWindow";
import { buildCloudflareImageUrl } from "@/utils/cloudflareImageUrl";
import { isByobuScroll } from "@/utils/isByobuScroll";
import {
  ZOOM_STRIP_MIN_SLICES,
  ZOOM_STRIP_MIN_SLICES_BYOBU,
} from "@/libs/constants/viewerPlayback";
import useEmakiPolaroidBridge from "@/hooks/emaki/useEmakiPolaroidBridge";
import {
  buildPanoramaLayout,
  computeContentPanYFromV,
  computeFitScaleFromRectPercent,
  findSliceByEmakiIndex,
  panoramaUToStripXContentPx,
  slicePercentToPanoramaUV,
} from "@/libs/viewer/emakiCameraEngine";
import { clampSpotJumpScale } from "@/hooks/emaki/useEmakiSpotNavigation";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_QUIZ_JUMP = false;

function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_JUMP) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

export default function useEmakiZoomBridge({
  data,
  processedEmakis,
  articleRef,
  entryContainerRef,
  contentWindowCenterRef,
  liveSceneIndex,
  isZoomed,
  zoomScale,
  panX,
  panY,
  openZoom,
  resetZoom: originalResetZoom,
  toggleZoom: originalToggleZoom,
  enterZoomRef,
  zoomToSlicePercentRef,
  onZoomOpenTrack,
  onZoomCloseTrack,
}) {
  // ---------------------------------------------------------------------------
  // 1. 状態管理（State）
  // ---------------------------------------------------------------------------
  const [zoomCenterIndex, setZoomCenterIndex] = useState(0);
  const [zoomStageMetrics, setZoomStageMetrics] = useState({ height: 0, width: 0 });

  const {
    handleCaptureFromZoom,
    handleOpenPolaroidModal,
    handleClosePolaroidModal,
    isPolaroidModalOpen,
    polaroidSceneIndex,
    polaroidInitialZoom,
    polaroidInitialPan,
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

  const zoomMinSlices = isByobuScroll(data)
    ? ZOOM_STRIP_MIN_SLICES_BYOBU
    : ZOOM_STRIP_MIN_SLICES;

  const readingDirection = data?.readingDirection === "ltr" ? "ltr" : "rtl";
  const isLtrScroll = readingDirection === "ltr";

  const getArticleUnitHeight = useCallback(
    (el) => (el ? el.offsetHeight || el.clientHeight || 0 : 0),
    []
  );

  // ---------------------------------------------------------------------------
  // [フロー 1] ズームストリップ用のスライス抽出
  // centerIndex を中心に、前後の必要なスライス範囲（from 〜 to）を特定
  // ---------------------------------------------------------------------------
  const collectZoomSlices = useCallback(
    (centerIndex, metrics = {}) => {
      const items = processedEmakis;
      if (!items?.length) return [];
      const el = articleRef.current;
      const heightEl = entryContainerRef.current;
      let rowHeightPx =
        metrics.height || heightEl?.clientHeight || el?.clientHeight || 0;
      if (!(rowHeightPx > 0) && typeof window !== "undefined") {
        rowHeightPx = window.innerHeight || 0;
      }
      if (!(rowHeightPx > 0)) return [];
      const stageWidthPx = metrics.width || el?.clientWidth || 0;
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
      [data?.titleen, processedEmakis, zoomMinSlices, articleRef, entryContainerRef]
  );

  const zoomSlices = useMemo(
    () => collectZoomSlices(zoomCenterIndex, zoomStageMetrics),
    [collectZoomSlices, zoomCenterIndex, zoomStageMetrics]
  );

  // portrait ズーム時の vh-45→vh-100 等でステージ寸法が変わったらストリップを追従させる
  useEffect(() => {
    if (!isZoomed) return undefined;
    const update = () => {
      const h = entryContainerRef.current?.clientHeight || 0;
      const w = articleRef.current?.clientWidth || 0;
      if (!(h > 0 || w > 0)) return;
      setZoomStageMetrics((prev) =>
        prev.height === h && prev.width === w
          ? prev
          : { height: h, width: w }
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [isZoomed, articleRef, entryContainerRef]);

  // ---------------------------------------------------------------------------
  // [フロー 2] ズーム突入時の中央合わせ（PanX 計算）
  // ---------------------------------------------------------------------------
  const computeZoomAlignPanX = useCallback(
    (centerIndex, rowHeightPx) => {
      const el = articleRef.current;
      const items = processedEmakis;
      if (!el || !items?.length || !(rowHeightPx > 0)) return 0;
      const { from, to } = computeZoomStripRange(
        items,
        centerIndex,
        rowHeightPx,
        el.clientWidth,
        zoomMinSlices
      );
      let offsetFrom = 0;
      for (let i = 0; i < from; i += 1) {
        offsetFrom += sceneWidthPx(items[i], rowHeightPx);
      }
      let stripWidth = 0;
      for (let i = from; i <= to; i += 1) {
        stripWidth += sceneWidthPx(items[i], rowHeightPx);
      }
      const articleUnit = getArticleUnitHeight(el);
      const k = articleUnit > 0 ? rowHeightPx / articleUnit : 1;
      const scrollAlong =
        isLtrScroll
          ? Math.max(0, el.scrollLeft)
          : Math.abs(el.scrollLeft);
      const viewportCenterFromStart = (scrollAlong + el.clientWidth / 2) * k;
      const deltaFromStripCenter = viewportCenterFromStart - offsetFrom - stripWidth / 2;
      return isLtrScroll ? -deltaFromStripCenter : deltaFromStripCenter;
    },
    [processedEmakis, zoomMinSlices, getArticleUnitHeight, articleRef, isLtrScroll]
  );

  // ---------------------------------------------------------------------------
  // [フロー 3] ズーム突入ハンドラ
  // ---------------------------------------------------------------------------
  const enterZoomAtPoint = useCallback(
    (clientX, clientY, initialScale, preferredCenterIndex) => {
      const el = articleRef.current;
      const containerHeight =
        entryContainerRef.current?.clientHeight || el?.clientHeight || 0;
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
        const focusX = Number.isFinite(clientX)
          ? clientX
          : rect.left + rect.width / 2;
        const contentX = isLtrScroll
          ? el.scrollLeft + (focusX - rect.left)
          : Math.abs(el.scrollLeft) + (rect.right - focusX);
        const estimated = sceneIndexAtContentX(
          data.emakis,
          contentX,
          getArticleUnitHeight(el) || containerHeight
        );
        if (Number.isFinite(estimated)) centerIndex = estimated;
      }

      const measuredHeight = containerHeight;
      const measuredWidth = el?.clientWidth || 0;
      if (measuredHeight > 0 || measuredWidth > 0) {
        setZoomStageMetrics({ height: measuredHeight, width: measuredWidth });
      }
      setZoomCenterIndex(centerIndex);
      const startScale =
        typeof initialScale === "number" && Number.isFinite(initialScale)
          ? initialScale
          : undefined;
      let initialPanX = computeZoomAlignPanX(centerIndex, measuredHeight);
      let initialPanY = 0;
      if (
        Number.isFinite(clientX) &&
        Number.isFinite(clientY) &&
        startScale > 0
      ) {
        const stageEl = entryContainerRef.current || el;
        const stageRect = stageEl?.getBoundingClientRect?.();
        if (stageRect) {
          const stageCenterX = stageRect.left + stageRect.width / 2;
          const stageCenterY = stageRect.top + stageRect.height / 2;
          initialPanX -= (clientX - stageCenterX) / startScale;
          initialPanY -= (clientY - stageCenterY) / startScale;
        }
      }
      openZoom(clientX, clientY, initialPanX, initialScale, initialPanY);
    },
    [
      data.emakis,
      zoomCenterIndex,
      computeZoomAlignPanX,
      getArticleUnitHeight,
      contentWindowCenterRef,
      openZoom,
      articleRef,
      entryContainerRef,
      isLtrScroll,
    ]
  );

  if (enterZoomRef) {
    enterZoomRef.current = enterZoomAtPoint;
  }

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
    }) => {
      const scrollLtr =
        (readingDirectionArg ?? data?.readingDirection) === "ltr";
      const el = articleRef.current;
      const items = processedEmakis;
      const containerHeight =
        entryContainerRef.current?.clientHeight || el?.clientHeight || 0;
      const measuredHeight = containerHeight;
      const measuredWidth = el?.clientWidth || 0;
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
        const fromSlice = findSliceByEmakiIndex(layout, from);
        const toSlice = findSliceByEmakiIndex(layout, to);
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
          // ZoomLayer strip は RTL 時 row-reverse のため u→x を左右反転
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
      // スマホ縦のスポットジャンプは fitScale 含め上限クランプ（PC・横は据え置き）
      const startScale =
        typeof rawStartScale === "number"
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
      openZoom(undefined, undefined, initialPanX, startScale, initialPanY);
    },
    [
      processedEmakis,
      zoomMinSlices,
      openZoom,
      articleRef,
      entryContainerRef,
      data?.readingDirection,
      data?.emakis,
    ]
  );

  if (zoomToSlicePercentRef) {
    zoomToSlicePercentRef.current = zoomToSlicePercent;
  }

  // ---------------------------------------------------------------------------
  // [フロー 8] ズームリセット時の状態初期化
  // ---------------------------------------------------------------------------
  const resetZoom = useCallback(() => {
    if (onZoomCloseTrack) onZoomCloseTrack();
    setZoomCenterIndex(0);
    setZoomStageMetrics({ height: 0, width: 0 });
    originalResetZoom();
  }, [onZoomCloseTrack, originalResetZoom]);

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
    polaroidModalKey,
  };
}