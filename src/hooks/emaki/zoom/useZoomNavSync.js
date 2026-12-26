import { useCallback, useRef, useEffect } from "react";
import { sceneWidthPx } from "@/utils/emakiContentWindow";

export default function useZoomNavSync({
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
}) {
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
    const centerContentX = stripWidthPx / 2 - safePanX / safeScale;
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
    // ズーム中は裏側の scroll_detect 等による navIndex 変化で強制ジャンプさせない
    if (isZoomed) return;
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
    programmaticJumpUntilRef,
  ]);
}