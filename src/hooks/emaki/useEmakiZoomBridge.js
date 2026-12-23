import { useState, useMemo, useCallback, useRef, useEffect, useLayoutEffect } from "react";
import {
  buildSceneLayoutFromEmakis,
  computeZoomPanSliceShift,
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
  computePanBoundsPx,
  findSliceByEmakiIndex,
  panoramaUToStripXContentPx,
  slicePercentToPanoramaUV,
} from "@/libs/viewer/emakiCameraEngine";
import { clampSpotJumpScale } from "@/hooks/emaki/useEmakiSpotNavigation";
import { trackZoomShortSwipe } from "@/libs/api/measurementUtils";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_QUIZ_JUMP = false;

function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_JUMP) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

/** スライス境界上では直後の image を優先（第4段左端で第3段 image が選ばれるのを防ぐ） */
function sceneIndexAtContentXForZoom(emakis, contentX, rowHeightPx) {
  const idx = sceneIndexAtContentX(emakis, contentX, rowHeightPx);
  if (!emakis?.length || !(rowHeightPx > 0)) return idx;
  const layout = buildSceneLayoutFromEmakis(emakis, rowHeightPx);
  const x = Number.isFinite(contentX) ? contentX : 0;
  for (let i = 0; i < layout.widths.length - 1; i += 1) {
    if (!(layout.widths[i] > 0)) continue;
    const boundary = layout.starts[i] + layout.widths[i];
    if (Math.abs(x - boundary) < 0.5 && emakis[i + 1]?.cat === "image") return i + 1;
  }
  return idx;
}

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

  const zoomMinSlices = isByobuScroll(data)
    ? ZOOM_STRIP_MIN_SLICES_BYOBU
    : ZOOM_STRIP_MIN_SLICES;

  const readingDirection = data?.readingDirection === "ltr" ? "ltr" : "rtl";
  const isLtrScroll = readingDirection === "ltr";

  const getArticleUnitHeight = useCallback(
    (el) => (el ? el.offsetHeight || el.clientHeight || 0 : 0),
    []
  );

  // ステージ寸法の計測元を entry-container に統一する（ZoomLayer .stage と同寸法）。
  // ズーム倍率・初期パン・クランプ・リサイズ補正がすべて同じ寸法基準を使う。
  const getStageEl = useCallback(
    () => entryContainerRef.current || stageRef?.current || null,
    [entryContainerRef, stageRef]
  );

  // ---------------------------------------------------------------------------
  // [フロー 1] ズームストリップ用のスライス抽出
  // centerIndex を中心に、前後の必要なスライス範囲（from 〜 to）を特定
  // ---------------------------------------------------------------------------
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

  // ---------------------------------------------------------------------------
  // [フロー 1.5] パン端でのスライス窓スライド追従
  //   パンが現在の strip 可動域の端に達し、さらに外側へ動かそうとしたら
  //   zoomCenterIndex を隣接方向へ1つ進める。窓の入替後に strip 実寸が変わるため、
  //   既存コンテンツの画面上位置を保つ panX 補正を layoutEffect で相殺適用する。
  // ---------------------------------------------------------------------------
  const prevZoomPanRef = useRef({ x: panX, y: panY });
  const panSlideRef = useRef(null);
  const programmaticJumpUntilRef = useRef(0);
  const lastZoomShortSwipeRef = useRef("");
  const isLtrScrollRef = useRef(isLtrScroll);
  isLtrScrollRef.current = isLtrScroll;
  // ズーム突入後、DOM 実測確定タイミングで 1 回だけ先頭ズレを再補正するための ref
  const pendingZoomAlignRef = useRef(null);
  const zoomAlignSettledRef = useRef(false);
  const tryApplyZoomRealignRef = useRef(null);
  const liveZoomPanRef = useRef({ x: panX, y: panY });
  liveZoomPanRef.current = { x: panX, y: panY };

  useLayoutEffect(() => {
    if (!isZoomed) {
      panSlideRef.current = null;
      programmaticJumpUntilRef.current = 0;
      lastZoomShortSwipeRef.current = "";
      prevZoomPanRef.current = { x: panX, y: panY };
      pendingZoomAlignRef.current = null;
      zoomAlignSettledRef.current = false;
      return;
    }
    const prev = prevZoomPanRef.current;
    prevZoomPanRef.current = { x: panX, y: panY };
    if (panSlideRef.current) return;
    if (programmaticJumpUntilRef.current && Date.now() < programmaticJumpUntilRef.current) {
      // プログラム的ジャンプ直後はパン端到達と誤認して窓をスライドさせない
      return;
    }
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
    // 端に到達し、かつ外側（pan の符号と同じ向き）へ動かそうとしている時だけスライド
    if (Math.abs(panX) < bounds.maxX - 1.5) return;
    if (Math.sign(panX) !== direction) return;
    const rowHeightPx =
      zoomStageMetrics.height || stage.clientHeight || 0;
    const stageWidthPx =
      zoomStageMetrics.width || stage.clientWidth || 0;
    const count = processedEmakis?.length || 0;
    if (!count || !(rowHeightPx > 0)) return;
    // RTL(row-reverse) は右方向パンで to 側、LTR は from 側が窓の左端になる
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

  // 窓入替の再描画後（DOM 幅更新後・ペイント前）に panX を相殺補正する。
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

  // portrait ズーム時の vh-45→vh-100 やタブレット回転・コメンタリーバー高さ変化で
  // ステージ寸法が変わったら追従させる（window.resize + ResizeObserver）
  useEffect(() => {
    if (!isZoomed) return undefined;
    const update = () => {
      const stageEl = getStageEl();
      const h = stageEl?.clientHeight || 0;
      const w = stageEl?.clientWidth || 0;
      if (!(h > 0 || w > 0)) return;
      setZoomStageMetrics((prev) => {
        if (prev.height === h && prev.width === w) return prev;
        zoomAlignSettledRef.current = false;
        return { height: h, width: w };
      });
      tryApplyZoomRealignRef.current?.();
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

  // ---------------------------------------------------------------------------
  // [フロー 2] ズーム突入時の中央合わせ（PanX 計算）
  // ---------------------------------------------------------------------------
  const computeZoomAlignPanX = useCallback(
    (centerIndex, rowHeightPx) => {
      const el = articleRef.current;
      const stageEl = getStageEl();
      const items = processedEmakis;
      if (!el || !items?.length || !(rowHeightPx > 0)) return 0;
      const stageW = stageEl?.clientWidth || el.clientWidth || 0;
      const articleW = el.clientWidth || 0;
      let articleInsetX = 0;
      if (Math.abs(stageW - articleW) > 1) {
        const articleRect = el.getBoundingClientRect?.();
        const stageRect = stageEl?.getBoundingClientRect?.();
        if (articleRect && stageRect) {
          articleInsetX = articleRect.left - stageRect.left;
        }
      }
      const { from, to } = computeZoomStripRange(
        items,
        centerIndex,
        rowHeightPx,
        stageW,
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
      const k =
        articleUnit > 0
          ? Math.min(rowHeightPx, articleUnit) / articleUnit
          : 1;
      const scrollAlong =
        isLtrScroll
          ? Math.max(0, el.scrollLeft)
          : Math.abs(el.scrollLeft);
      const viewportCenterFromStart = (scrollAlong + articleW / 2 + articleInsetX) * k;
      const deltaFromStripCenter = viewportCenterFromStart - offsetFrom - stripWidth / 2;
      return isLtrScroll ? -deltaFromStripCenter : deltaFromStripCenter;
    },
    [processedEmakis, zoomMinSlices, getArticleUnitHeight, articleRef, getStageEl, isLtrScroll]
  );

  // ズーム突入後（strip / stage の実測 rect が確定したタイミング）に、
  // 記事側の中心が指す内容とストリップ中心の差分を 1 回だけ再適用する。
  // settled ref で再実行ループを防止する（初回のみ）。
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
    const contentPanAdjust = Number.isFinite(pending.contentPanAdjust)
      ? pending.contentPanAdjust
      : 0;
    const contentPanX = alignPanX + contentPanAdjust;
    const safeScale =
      Number.isFinite(zoomScale) && zoomScale > 0 ? zoomScale : 1;
    zoomAlignSettledRef.current = true;
    pending.rowHeightPx = rowHeightPx;
    if (typeof applyPan === "function") {
      applyPan(contentPanX * safeScale, liveZoomPanRef.current.y);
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
    // pan フックの初期補正反映後に最新の pan で再アラインする（ペイント前 rAF）
    const rafId = requestAnimationFrame(() => {
      applyZoomRealign();
    });
    return () => cancelAnimationFrame(rafId);
  }, [isZoomed, zoomSlices, zoomCenterIndex, zoomStageMetrics, applyZoomRealign]);

  // ---------------------------------------------------------------------------
  // [フロー 3] ズーム突入ハンドラ
  // ---------------------------------------------------------------------------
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
        const focusX = Number.isFinite(clientX)
          ? clientX
          : rect.left + rect.width / 2;
        const contentX = isLtrScroll
          ? el.scrollLeft + (focusX - rect.left)
          : Math.abs(el.scrollLeft) + (rect.right - focusX);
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
      let initialPanX = alignAtCenter;
      // 突入時のスライス index と中央合わせからの相対オフセットを固定アンカーとして保持
      const touchAnchored =
        startScale === 1 &&
        Number.isFinite(clientX) &&
        Number.isFinite(clientY);
      pendingZoomAlignRef.current = {
        centerIndex,
        rowHeightPx: measuredHeight,
        contentPanAdjust: 0,
        touchAnchored,
      };
      zoomAlignSettledRef.current = false;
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
      if (pendingZoomAlignRef.current) {
        pendingZoomAlignRef.current.contentPanAdjust = initialPanX - alignAtCenter;
      }
      openZoom(clientX, clientY, initialPanX, initialScale, initialPanY);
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
          // from が詞書（非画像スライス）の場合、範囲内の最初の画像スライスへフォールバック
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
          // to が詞書（非画像スライス）の場合、範囲内の最後の画像スライスへフォールバック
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
      // スポットジャンプは倍率上限クランプ。目次ジャンプ時は現在倍率を維持する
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
      // ジャンプ直後のパン変化をユーザーのパン操作と誤認しないようガードする
      programmaticJumpUntilRef.current = Date.now() + 600;
      pendingZoomAlignRef.current = null;
      zoomAlignSettledRef.current = false;
      openZoom(undefined, undefined, initialPanX, startScale, initialPanY);
    },
    [
      processedEmakis,
      zoomMinSlices,
      openZoom,
      articleRef,
      entryContainerRef,
      getStageEl,
      data?.readingDirection,
      data?.emakis,
    ]
  );

  if (zoomToSlicePercentRef) {
    zoomToSlicePercentRef.current = zoomToSlicePercent;
  }

  // ---------------------------------------------------------------------------
  // [フロー 7.5] ズーム中の現在シーン → navIndex 同期 / navIndex ジャンプ → カメラ移動
  //   - ユーザーのパン/スワイプで中央シーンが変わったら navIndex を更新し、
  //     コメンタリーバー/下部キャプションを連動させる
  //   - 目次等の handleNavigate / handleToId（navIndex 変更）ではズームカメラも対象段へ移動する
  // ---------------------------------------------------------------------------
  const prevNavIndexRef = useRef(navIndex);
  const selfNavLinkIdRef = useRef(null);

  const resolveEmakiIndexForNav = useCallback(
    (navValue) => {
      const emakis = Array.isArray(data?.emakis) ? data.emakis : [];
      const asNum = Number(navValue);
      if (!emakis.length) {
        return Number.isFinite(asNum) ? Math.max(0, Math.trunc(asNum)) : 0;
      }
      let idx = emakis.findIndex((it) => Number(it?.linkId) === asNum);
      if (idx < 0 && Number.isInteger(asNum) && asNum >= 0 && asNum < emakis.length) {
        idx = asNum;
      }
      if (idx < 0) idx = 0;
      // 詞書など画像を持たない段は近傍の画像スライスへ寄せる（カメラ計算の前提）
      if (emakis[idx]?.src) return idx;
      for (let i = idx + 1; i < emakis.length; i += 1) {
        if (emakis[i]?.src) return i;
      }
      for (let i = idx - 1; i >= 0; i -= 1) {
        if (emakis[i]?.src) return i;
      }
      return idx;
    },
    [data?.emakis]
  );

  const computeZoomCenterEmakiIndex = useCallback(() => {
    const slices = zoomSlices;
    if (!Array.isArray(slices) || !slices.length) return null;
    const stageEl = getStageEl();
    const rowH = zoomStageMetrics.height || stageEl?.clientHeight || 0;
    if (!(rowH > 0)) return null;
    const safeScale =
      Number.isFinite(zoomScale) && zoomScale > 0 ? zoomScale : 1;
    const safePanX = Number.isFinite(panX) ? panX : 0;
    let stripWidthPx = 0;
    for (let i = 0; i < slices.length; i += 1) {
      stripWidthPx += sceneWidthPx(slices[i], rowH);
    }
    if (!(stripWidthPx > 0)) return null;
    // ZoomLayer の transform は translate(panX) scale(scale)（origin: center center）
    const centerContentX = stripWidthPx / 2 - safePanX / safeScale;
    // RTL(row-reverse) は左→右が配列の逆順
    const ordered = isLtrScroll ? slices : [...slices].reverse();
    let acc = 0;
    let fallback = ordered[ordered.length - 1]?.key ?? null;
    for (let i = 0; i < ordered.length; i += 1) {
      const slice = ordered[i];
      const w = sceneWidthPx(slice, rowH);
      if (!(w > 0)) continue;
      if (centerContentX < acc + w + 0.5) return slice.key;
      acc += w;
      fallback = slice.key;
    }
    return fallback;
  }, [zoomSlices, zoomStageMetrics.height, zoomScale, panX, getStageEl, isLtrScroll]);

  // navIndex（目次ジャンプ / handleToId 由来）の変更に追従してズームカメラを対象段へ移す。
  // パン同期で自分が setnavIndex した値は selfNavLinkIdRef で読み飛ばす。
  useEffect(() => {
    const prev = prevNavIndexRef.current;
    prevNavIndexRef.current = navIndex;
    if (!isZoomed) return;
    if (prev === navIndex) return;
    if (
      selfNavLinkIdRef.current != null &&
      Number(selfNavLinkIdRef.current) === Number(navIndex)
    ) {
      selfNavLinkIdRef.current = null;
      return;
    }
    if (!Number.isFinite(Number(navIndex))) return;
    const targetIndex = resolveEmakiIndexForNav(navIndex);
    zoomToSlicePercent({
      sliceIndex: targetIndex,
      centerX: 50,
      centerY: 50,
      targetScale: zoomScale,
      skipSpotClamp: true,
      readingDirection: data?.readingDirection,
    });
  }, [
    navIndex,
    isZoomed,
    resolveEmakiIndexForNav,
    zoomToSlicePercent,
    zoomScale,
    data?.readingDirection,
  ]);

  // ズーム中のパン/スワイプで中央シーンが変わったら navIndex を更新する。
  useEffect(() => {
    if (!isZoomed || typeof setnavIndex !== "function") return;
    if (
      programmaticJumpUntilRef.current &&
      Date.now() < programmaticJumpUntilRef.current
    ) {
      return;
    }
    const centerKey = computeZoomCenterEmakiIndex();
    if (!Number.isInteger(centerKey)) return;
    const emakis = Array.isArray(data?.emakis) ? data.emakis : [];
    const linkId =
      typeof emakis[centerKey]?.linkId === "number"
        ? emakis[centerKey].linkId
        : centerKey;
    if (!Number.isFinite(Number(linkId))) return;
    const nextNav = Number(linkId);
    if (nextNav === Number(navIndex)) return;
    if (
      selfNavLinkIdRef.current != null &&
      Number(selfNavLinkIdRef.current) === nextNav
    ) {
      return;
    }
    selfNavLinkIdRef.current = nextNav;
    setnavIndex(nextNav);
  }, [
    isZoomed,
    setnavIndex,
    computeZoomCenterEmakiIndex,
    data?.emakis,
    navIndex,
    panX,
    panY,
    zoomScale,
    zoomCenterIndex,
    zoomStageMetrics,
    zoomSlices,
  ]);

  // ---------------------------------------------------------------------------
  // [フロー 8] ズームリセット時の状態初期化
  // ---------------------------------------------------------------------------
  const resetZoom = useCallback(() => {
    if (onZoomCloseTrack) onZoomCloseTrack();
    programmaticJumpUntilRef.current = 0;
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
    polaroidInitialLayout,
    polaroidModalKey,
  };
}