import { useState, useCallback } from "react";
import { trackPolaroidOpen } from "@/libs/api/measurementUtils";
import {
  PHOTO_DW,
  PHOTO_DH,
  ZOOM_MIN,
  ZOOM_MAX,
} from "@/components/emaki/viewer/polaroid/polaroidCanvasRenderer";
import { findSceneIndexAtViewportCenter } from "@/utils/emakiSceneDom";

// =============================================================================
// デバッグスイッチ（ポラロイド／Bridge 撮影フロー）
// =============================================================================
const DEBUG_BRIDGE = false;

function logBridge(tag, ...args) {
  if (!DEBUG_BRIDGE) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][Bridge:${tag}]`, "color: #10b981; font-weight: bold;", ...args);
}

export default function useEmakiPolaroidBridge({
  data,
  processedEmakis,
  articleRef,
  entryContainerRef,
  zoomScale,
  zoomCenterIndex,
  liveSceneIndex,
}) {
  const scrollId = typeof data?.titleen === "string" ? data.titleen : "";

  // ---------------------------------------------------------------------------
  // 1. 状態管理（State）
  // ---------------------------------------------------------------------------
  const [isPolaroidModalOpen, setIsPolaroidModalOpen] = useState(false);
  const [polaroidSceneIndex, setPolaroidSceneIndex] = useState(0);
  const [polaroidInitialZoom, setPolaroidInitialZoom] = useState(undefined);
  const [polaroidInitialPan, setPolaroidInitialPan] = useState(undefined);
  // 初期レイアウト（"polaroid" | "short"）。縦画面ズームの「切り出し」では "short" が入る
  const [polaroidInitialLayout, setPolaroidInitialLayout] = useState("polaroid");
  const [captureRevision, setCaptureRevision] = useState(0);

  // ---------------------------------------------------------------------------
  // 2. ヘルパー・DOMサンプリング
  // ---------------------------------------------------------------------------
  const resolvePanoramaSliceIndex = (items, idx) => {
    const isPanoramaSlice = (item) => Boolean(item?.src) && item?.cat !== "ekotoba";
    for (let i = idx; i >= 0; i -= 1) {
      if (isPanoramaSlice(items[i])) return i;
    }
    for (let i = idx + 1; i < items.length; i += 1) {
      if (isPanoramaSlice(items[i])) return i;
    }
    return idx;
  };

  // ---------------------------------------------------------------------------
  // 3. アクションハンドラ
  // ---------------------------------------------------------------------------
  // [フロー 5] ズーム中からのポラロイド撮影（DOM 1点サンプリング方式）
  const handleCaptureFromZoom = useCallback((initialLayout = "polaroid") => {
    const items = processedEmakis || [];
    const currentScale = Number.isFinite(zoomScale) && zoomScale > 0 ? zoomScale : 1;
    const clampedZoom = Math.min(Math.max(currentScale, ZOOM_MIN), ZOOM_MAX);

    let targetIndex = zoomCenterIndex ?? liveSceneIndex;
    let initialPan = { x: 0, y: 0 };

    const stageEl = entryContainerRef.current || articleRef.current;
    const stageRect = stageEl ? stageEl.getBoundingClientRect() : {
      left: 0,
      top: 0,
      width: typeof window !== "undefined" ? window.innerWidth : 0,
      height: typeof window !== "undefined" ? window.innerHeight : 0,
    };
    const cx = stageRect.left + stageRect.width / 2;
    const cy = stageRect.top + stageRect.height / 2;

    logBridge("CaptureFromZoom:StageCenter", {
      cx: cx.toFixed(1),
      cy: cy.toFixed(1),
      stageRect: { left: stageRect.left.toFixed(1), width: stageRect.width.toFixed(1) },
    });

    const stripEl = typeof document !== "undefined" ? document.querySelector('[data-zoom-strip="true"]') : null;
    const imgs = stripEl ? Array.from(stripEl.querySelectorAll("img[data-scene-index]")) : [];

    logBridge("CaptureFromZoom:StripFound", {
      hasStripEl: Boolean(stripEl),
      imgCount: imgs.length,
      sceneIndices: imgs.map((img) => img.dataset.sceneIndex),
    });

    let hitImg = null;
    let hitRect = null;

    if (imgs.length > 0) {
      hitImg = imgs.find((img) => {
        const r = img.getBoundingClientRect();
        return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
      });

      if (!hitImg) {
        logBridge("CaptureFromZoom:ExactHitFailed", "中央最近接の画像を探索します");
        let minDistance = Infinity;
        imgs.forEach((img) => {
          const r = img.getBoundingClientRect();
          const imgCenterX = r.left + r.width / 2;
          const dist = Math.abs(cx - imgCenterX);
          if (dist < minDistance) {
            minDistance = dist;
            hitImg = img;
          }
        });
      }
    }

    if (hitImg) {
      hitRect = hitImg.getBoundingClientRect();
      const rawIdx = Number(hitImg.dataset.sceneIndex);
      if (!Number.isNaN(rawIdx) && rawIdx >= 0 && rawIdx < items.length) {
        targetIndex = rawIdx;
      }
      const resolvedIdx = resolvePanoramaSliceIndex(items, targetIndex);

      logBridge("CaptureFromZoom:HitResult", {
        rawIdx,
        resolvedIdx,
        hitRect: { left: hitRect.left.toFixed(1), right: hitRect.right.toFixed(1), width: hitRect.width.toFixed(1) },
      });

      targetIndex = resolvedIdx;

      const targetItem = items[targetIndex];
      if (targetItem && hitRect.width > 0 && hitRect.height > 0) {
        const u = Math.min(Math.max((cx - hitRect.left) / hitRect.width, 0), 1);
        const v = Math.min(Math.max((cy - hitRect.top) / hitRect.height, 0), 1);

        const iw = hitImg.naturalWidth || targetItem.srcWidth || hitRect.width;
        const ih = hitImg.naturalHeight || targetItem.srcHeight || hitRect.height;
        const cs = Math.max(PHOTO_DW / iw, PHOTO_DH / ih);
        const renderedSliceW = iw * cs * clampedZoom;
        const renderedSliceH = ih * cs * clampedZoom;

        initialPan = {
          x: (0.5 - u) * renderedSliceW,
          y: (0.5 - v) * renderedSliceH,
        };

        logBridge("CaptureFromZoom:CalculatedPan", {
          u: u.toFixed(3),
          v: v.toFixed(3),
          renderedSliceW: renderedSliceW.toFixed(1),
          initialPan,
        });
      }
    } else {
      logBridge("CaptureFromZoom:NoHitWarning", "サンプリング画像が見つからず、デフォルト index を採用", {
        fallbackTargetIndex: targetIndex,
      });
    }

    logBridge("CaptureFromZoom:FinalPropsEmitted", {
      polaroidSceneIndex: targetIndex,
      polaroidInitialZoom: clampedZoom,
      polaroidInitialPan: initialPan,
    });

    setPolaroidSceneIndex(targetIndex);
    setPolaroidInitialZoom(clampedZoom);
    setPolaroidInitialPan(initialPan);
    setPolaroidInitialLayout(initialLayout === "short" ? "short" : "polaroid");
    setCaptureRevision((rev) => rev + 1);
    setIsPolaroidModalOpen(true);

    trackPolaroidOpen({
      source: "zoom_capture",
      scrollId,
      sceneIndex: targetIndex,
    });
  }, [
    processedEmakis,
    zoomScale,
    zoomCenterIndex,
    liveSceneIndex,
    articleRef,
    entryContainerRef,
    captureRevision,
  ]);

  // [フロー 6] 通常表示時（非ズーム時）のポラロイド起動
  const handleOpenPolaroidModal = useCallback((initialLayout = "polaroid") => {
    const el = articleRef.current;
    const items = processedEmakis || [];

    const probed = el ? findSceneIndexAtViewportCenter(el) : null;
    const targetIndex =
      probed !== null && !Number.isNaN(probed) ? probed : liveSceneIndex;

    let initialPan = { x: 0, y: 0 };
    const cx = typeof window !== "undefined" ? window.innerWidth / 2 : 0;
    const cy = typeof window !== "undefined" ? window.innerHeight / 2 : 0;

    const targetSection = el ? el.querySelector(`section#scene-${targetIndex}`) : null;
    const hitImg = targetSection ? targetSection.querySelector("img") : null;

    if (hitImg) {
      const hitRect = hitImg.getBoundingClientRect();
      const targetItem = items[targetIndex];

      if (hitRect.width > 0 && hitRect.height > 0) {
        const u = Math.min(Math.max((cx - hitRect.left) / hitRect.width, 0), 1);
        const v = Math.min(Math.max((cy - hitRect.top) / hitRect.height, 0), 1);

        const iw = hitImg.naturalWidth || targetItem?.srcWidth || hitRect.width;
        const ih = hitImg.naturalHeight || targetItem?.srcHeight || hitRect.height;
        const cs = Math.max(PHOTO_DW / iw, PHOTO_DH / ih);
        const openZoom = 1.5;
        const renderedSliceW = iw * cs * openZoom;
        const renderedSliceH = ih * cs * openZoom;

        initialPan = {
          x: (0.5 - u) * renderedSliceW,
          y: (0.5 - v) * renderedSliceH,
        };
      }
    }

    logBridge("NormalOpen:Triggered", {
      scrollLeft: el?.scrollLeft,
      clientWidth: el?.clientWidth,
      probedCenterIndex: probed,
      liveSceneIndexFallback: liveSceneIndex,
      finalTargetIndex: targetIndex,
      calculatedInitialPan: initialPan,
    });

    setPolaroidSceneIndex(targetIndex);
    setPolaroidInitialZoom(undefined);
    setPolaroidInitialPan(initialPan);
    setPolaroidInitialLayout(initialLayout === "short" ? "short" : "polaroid");
    setCaptureRevision((rev) => rev + 1);
    setIsPolaroidModalOpen(true);

    trackPolaroidOpen({
      source: "commentary",
      scrollId,
      sceneIndex: targetIndex,
    });
  }, [articleRef, liveSceneIndex, processedEmakis]);

  // [フロー 7] モーダル閉鎖時のクリーンアップ
  const handleClosePolaroidModal = useCallback(() => {
    logBridge("ModalClosed");
    setIsPolaroidModalOpen(false);
    setPolaroidInitialZoom(undefined);
    setPolaroidInitialPan(undefined);
    setPolaroidInitialLayout("polaroid");
  }, []);

  return {
    handleCaptureFromZoom,
    handleOpenPolaroidModal,
    handleClosePolaroidModal,
    isPolaroidModalOpen,
    polaroidSceneIndex,
    polaroidInitialZoom,
    polaroidInitialPan,
    polaroidInitialLayout,
    polaroidModalKey: `${polaroidSceneIndex}-${captureRevision}`,
  };
}