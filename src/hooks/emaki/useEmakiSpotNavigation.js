// 1. スポット深リンク解決の純粋関数
// 鑑賞者向け通し番号・?scene= 逆引き・?spot= ランディング座標を URL とデータから決定する。

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getFolkloreItemById } from "@/data/folklore/folkloreIndex";
import { isSpotGuideScroll } from "@/utils/isByobuScroll";
import { buildPanoramaSpots } from "@/hooks/emaki/usePanoramaSpots";
import { scrollPositionStore } from "@/hooks/emaki/scrollPositionStore";
import {
  buildPanoramaLayout,
  findSliceByEmakiIndex,
  resolvePanoramaCoordToSlice,
  round2,
  scrollOffsetPercentFromCenterX,
} from "@/libs/viewer/emakiCameraEngine";

export { resolvePanoramaCoordToSlice };

/** スマホ縦画面のスポットジャンプ拡大上限（周囲の文脈を残す） */
const PORTRAIT_NARROW_SPOT_ZOOM_CAP = 1.6;
/** デスクトップ等のスポットジャンプ拡大上限（対象が見切れないよう引きで収める） */
const DESKTOP_SPOT_ZOOM_CAP = 2.6;

function isPortraitNarrowViewport() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(orientation: portrait)").matches && window.innerWidth <= 767;
}

/** スポットジャンプ倍率を上限クランプ。スマホ縦は 1.6、それ以外も 2.6 で頭打ち。 */
export function clampSpotJumpScale(scale) {
  if (typeof scale !== "number" || !Number.isFinite(scale)) return scale;
  return isPortraitNarrowViewport()
    ? Math.min(scale, PORTRAIT_NARROW_SPOT_ZOOM_CAP)
    : Math.min(scale, DESKTOP_SPOT_ZOOM_CAP);
}

/** 鑑賞者向け通し番号（1始まり）の算出: 詞書ありは段数(activeIndex+1)、詞書なしはスライス通し番号 */
export function getVisitorSceneNumber(emakis, navIndex) {
  if (!Array.isArray(emakis) || emakis.length === 0) return 1;
  const ekotobas = emakis.filter((item) => item.cat === "ekotoba");
  if (ekotobas.length > 0) {
    let segment = 0;
    ekotobas.forEach((item, i) => { if (item.linkId <= navIndex) segment = i; });
    return segment + 1;
  }
  return Number.isFinite(Number(navIndex)) && Number(navIndex) >= 0 ? Number(navIndex) + 1 : 1;
}

// ?scene=N 入場時にジャンプすべき linkId の逆引き
export function getLinkIdForVisitorScene(emakis, sceneNum) {
  if (!Array.isArray(emakis) || emakis.length === 0) return 0;
  const n = Math.max(1, Math.floor(Number(sceneNum) || 1));
  const ekotobas = emakis.filter((item) => item.cat === "ekotoba");
  if (ekotobas.length > 0) {
    const ek = ekotobas[Math.min(n - 1, ekotobas.length - 1)];
    const ekIdx = emakis.findIndex((item) => item.linkId === ek.linkId);
    if (ekIdx >= 0) {
      for (let j = ekIdx + 1; j < emakis.length; j += 1) {
        if (emakis[j].cat === "image") return emakis[j].linkId;
      }
    }
    return ek.linkId;
  }
  return n - 1;
}

const PIN_TIMERS = [50, 200, 500, 1000];
const firstQuery = (v) => (Array.isArray(v) ? v[0] : v);
const pinTop = () => { if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "instant" }); };
function schedulePinTop() {
  pinTop();
  const timers = PIN_TIMERS.map((ms) => setTimeout(pinTop, ms));
  return () => timers.forEach(clearTimeout);
}

function resolveSpotCenter(spot) {
  const rect = spot?.rect;
  let centerX = Number(spot?.x);
  let centerY = Number(spot?.y);
  let rectW = null;
  let rectH = null;
  if (rect && Number.isFinite(Number(rect.x)) && Number.isFinite(Number(rect.w))) {
    centerX = Number(rect.x) + Number(rect.w) / 2;
    rectW = Number(rect.w);
    if (Number.isFinite(Number(rect.y)) && Number.isFinite(Number(rect.h))) {
      centerY = Number(rect.y) + Number(rect.h) / 2;
      rectH = Number(rect.h);
    }
  }
  return {
    centerX: Number.isFinite(centerX) ? centerX : 50,
    centerY: Number.isFinite(centerY) ? centerY : 50,
    rectW, rectH,
  };
}

function buildSpotLanding(emakis, sliceIndex, c, readingDirection, rectWH = {}) {
  const rectW = rectWH.rectW ?? c.rectW;
  const rectH = rectWH.rectH ?? c.rectH;
  const slice = emakis[sliceIndex];
  const targetScale =
    rectW != null && rectH != null
      ? Math.min(DESKTOP_SPOT_ZOOM_CAP, Math.max(2.2, Math.min(60 / Math.max(rectW, 12), 60 / Math.max(rectH, 12))))
      : 2.6;
  return {
    linkId: typeof slice?.linkId === "number" ? slice.linkId : sliceIndex, sliceIndex,
    offsetPercent: scrollOffsetPercentFromCenterX(c.centerX, readingDirection),
    centerX: c.centerX, centerY: c.centerY, rectW, rectH, targetScale,
  };
}

function resolveZoomTargetScale(rectW, rectH, explicitScale) {
  let scale = typeof explicitScale === "number" && Number.isFinite(explicitScale)
    ? Math.min(5.5, Math.max(1.2, explicitScale)) : 2.6;
  if (explicitScale === undefined && rectW != null && rectH != null) {
    scale = Math.min(DESKTOP_SPOT_ZOOM_CAP, Math.max(1.2, Math.min(60 / Math.max(rectW, 4), 60 / Math.max(rectH, 4))));
  }
  return clampSpotJumpScale(scale);
}

export function resolveSpotDeepLink(emakisOrData, querySpot) {
  const spotId = String(Array.isArray(querySpot) ? querySpot[0] : querySpot ?? "").trim();
  const isData = emakisOrData && typeof emakisOrData === "object" && !Array.isArray(emakisOrData);
  const emakis = isData ? emakisOrData.emakis : emakisOrData;
  const topLevelSpots = isData ? emakisOrData.spots : null;
  if (!spotId || !Array.isArray(emakis)) return null;
  const rd = isData && emakisOrData.readingDirection === "ltr" ? "ltr" : "rtl";
  const layout = buildPanoramaLayout(emakis, rd);

  for (let sliceIndex = 0; sliceIndex < emakis.length; sliceIndex += 1) {
    const slice = emakis[sliceIndex];
    if (slice?.cat !== "image" || !Array.isArray(slice.spots)) continue;
    const spot = slice.spots.find((s) => s?.id === spotId);
    if (spot) {
      const center = resolveSpotCenter(spot);
      // rectW は全巻パノラマ幅 % 契約へ統一（スライスローカル % から換算）
      const sliceLayout = findSliceByEmakiIndex(layout, sliceIndex);
      const sliceSpanPct = sliceLayout?.spanPct;
      const rectW =
        center.rectW != null && Number.isFinite(sliceSpanPct) && sliceSpanPct > 0
          ? round2((center.rectW / 100) * sliceSpanPct)
          : center.rectW;
      return buildSpotLanding(emakis, sliceIndex, center, rd, { rectW });
    }
  }
  if (!Array.isArray(topLevelSpots)) return null;
  const topSpot = topLevelSpots.find((s) => s?.id === spotId);
  if (!topSpot) return null;

  const panelMatch = /^panel-inscription-(\d+)$/.exec(spotId);
  if (panelMatch) {
    const imageSlices = emakis.filter((item) => item?.cat === "image");
    const target = imageSlices[Math.max(0, Math.min(Number(panelMatch[1]) - 1, imageSlices.length - 1))];
    if (target) {
      const centerY = Number.isFinite(Number(topSpot.y)) ? Number(topSpot.y) : 22;
      return buildSpotLanding(emakis, emakis.indexOf(target), { centerX: 50, centerY, rectW: null, rectH: null }, rd);
    }
  }
  if (Number.isInteger(topSpot.sliceIndex) && topSpot.isPanorama !== true && emakis[topSpot.sliceIndex]?.cat === "image") {
    const layoutSlice = findSliceByEmakiIndex(layout, topSpot.sliceIndex);
    const targetSliceIndex = layoutSlice ? layoutSlice.emakiIndex : topSpot.sliceIndex;
    return buildSpotLanding(emakis, targetSliceIndex, resolveSpotCenter(topSpot), rd);
  }
  const resolved = resolvePanoramaCoordToSlice(emakis, Number(topSpot.x), Number(topSpot.y), rd);
  if (!resolved) return null;
  const rectW = Number(topSpot?.rect?.w);
  const rectH = Number(topSpot?.rect?.h);
  return buildSpotLanding(emakis, resolved.sliceIndex, resolved, rd, {
    rectW: Number.isFinite(rectW) && rectW > 0 ? rectW : null,
    rectH: Number.isFinite(rectH) && rectH > 0 ? rectH : null,
  });
}

// 2. スポット選択状態と URL クエリ同期
// selectedSpotId / allSpots / 浅いルーター replace と commentary・ズーム層へのハンドラを提供する。

export default function useEmakiSpotNavigation({
  scroll, isReady, data, query, pathname, replace, handleToId, navIndex,
  liveSceneIndex, articleRef, zoomToSlicePercentRef, isZoomedRef,
}) {
  const pendingInitialHashRef = useRef(0);
  const [hashFollowEnabled, setHashFollowEnabled] = useState(false);
  const didApplyEntryHashRef = useRef(false);
  const appliedSpotRef = useRef(null);
  const pendingSpotRef = useRef(null);
  const [pendingSpotZoom, setPendingSpotZoom] = useState(null);
  const [selectedSpotId, setSelectedSpotId] = useState(null);

  const selectedSpot = useMemo(() => {
    if (!selectedSpotId) return null;
    const match = (s) => s?.id && String(s.id) === String(selectedSpotId);
    const top = Array.isArray(data?.spots) ? data.spots.find(match) : null;
    if (top) return top;
    for (const slice of Array.isArray(data?.emakis) ? data.emakis : []) {
      if (slice?.cat === "image" && Array.isArray(slice.spots)) {
        const found = slice.spots.find(match);
        if (found) return found;
      }
    }
    return null;
  }, [selectedSpotId, data?.spots, data?.emakis]);

  const allSpots = useMemo(() => {
    if (!isSpotGuideScroll(data) || !Array.isArray(data?.emakis)) return [];
    const rows = [];
    const pushRow = (spot, sliceIndex, slice) => {
      rows.push({
        spot,
        linkId: typeof slice?.linkId === "number" ? slice.linkId : sliceIndex,
        sliceIndex,
        spotGlobalIndex: rows.length,
        sliceSrc: slice?.src ?? null,
      });
    };
    data.emakis.forEach((slice, sliceIndex) => {
      if (slice?.cat === "image" && Array.isArray(slice.spots)) {
        slice.spots.forEach((spot) => { if (spot?.id) pushRow(spot, sliceIndex, slice); });
      }
    });
    const seenIds = new Set(rows.map((r) => String(r.spot.id)));
    const rd = data?.readingDirection === "ltr" ? "ltr" : "rtl";
    for (const spot of buildPanoramaSpots(data).panoramaSpots) {
      if (!spot?.id || seenIds.has(String(spot.id))) continue;
      const resolved = resolvePanoramaCoordToSlice(data.emakis, Number(spot.x), Number(spot.y), rd);
      const sliceIndex = resolved?.sliceIndex ?? 0;
      pushRow(spot, sliceIndex, data.emakis[sliceIndex]);
      seenIds.add(String(spot.id));
    }
    return rows;
  }, [data]);

  const updateSpotQuery = useCallback(
    (id) => {
      pendingSpotRef.current = id;
      setSelectedSpotId(id);
      const nextQuery = { ...query, spot: id };
      delete nextQuery.scene;
      replace({ pathname, query: nextQuery }, undefined, { shallow: true });
    }, [query, pathname, replace],
  );

  const onSelectSpotFromCommentary = useCallback(
    (spot) => {
      if (!spot?.id) return;
      const id = String(spot.id);
      updateSpotQuery(id);
      const landing = resolveSpotDeepLink(data, id);
      if (!landing) return;
      appliedSpotRef.current = id;
      handleToId(landing.linkId, { realign: true, offsetPercent: landing.offsetPercent, behavior: "smooth" });
      const isPortrait = isPortraitNarrowViewport() ||
        (typeof window !== "undefined" && window.matchMedia("(orientation: portrait)").matches);
      if (isPortrait && !isZoomedRef?.current) return;
      setPendingSpotZoom(landing);
    }, [updateSpotQuery, data, handleToId, isZoomedRef],
  );

  useEffect(() => {
    if (!isReady) return;
    const raw = query?.spot;
    const spotId = raw ? String(firstQuery(raw)).trim() : "";
    const pending = pendingSpotRef.current;
    if (pending !== null) {
      if (spotId !== String(pending)) return;
      pendingSpotRef.current = null;
    }
    setSelectedSpotId(spotId || null);
  }, [isReady, query?.spot]);

  const onSelectSpot = useCallback(
    (spot) => {
      if (!spot?.id) return;
      const id = String(spot.id);
      updateSpotQuery(id);
      const landing = resolveSpotDeepLink(data, id);
      if (!landing) return;
      appliedSpotRef.current = id;
      handleToId(landing.linkId, { realign: true, offsetPercent: landing.offsetPercent, behavior: "auto" });
      setPendingSpotZoom(landing);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("emaki:spot-badge-select", { detail: { spotId: id } }));
      }
    }, [updateSpotQuery, data, handleToId, zoomToSlicePercentRef],
  );

  const onClearSelectedSpot = useCallback(() => {
    pendingSpotRef.current = ""; appliedSpotRef.current = null; pendingInitialHashRef.current = 0;
    setPendingSpotZoom(null); setSelectedSpotId(null); setHashFollowEnabled(true);
    const nextQuery = { ...query };
    delete nextQuery.spot; replace({ pathname, query: nextQuery }, undefined, { shallow: true });
  }, [query, pathname, replace]);

  // 入場時ハッシュ / ?ebiki / ?scene とライブシーンの history 同期
  useEffect(() => {
    if (!scroll) return;
    setHashFollowEnabled(false);
    if (query?.ebiki) {
      const id = String(firstQuery(query.ebiki)).trim();
      const found = id ? getFolkloreItemById(id) : null;
      pendingInitialHashRef.current = typeof found?.link_id === "number" ? found.link_id : 0;
      return;
    }
    const hash = Number(String(window.location.hash || "").replace("#", "")) || 0;
    pendingInitialHashRef.current = hash;
    if (hash <= 0 && !query?.scene && !query?.spot) setHashFollowEnabled(true);
  }, [scroll, data.id, query?.ebiki, query?.scene, query?.spot]);

  useEffect(() => {
    if (typeof window === "undefined" || !scroll) return;
    const urlHasSpot = Boolean(query?.spot) || new URL(window.location.href).searchParams.has("spot");
    if (selectedSpotId || urlHasSpot) return;
    const pending = pendingInitialHashRef.current;
    if (!hashFollowEnabled) {
      if (pending > 0) {
        const url = new URL(window.location.href);
        url.searchParams.set("scene", String(pending));
        url.hash = "";
        window.history.replaceState(null, "", url.pathname + url.search);
      }
      return;
    }
    if (pending > 0 && liveSceneIndex !== pending && liveSceneIndex === 0) return;
    pendingInitialHashRef.current = 0;
    const url = new URL(window.location.href);
    url.searchParams.set("scene", String(getVisitorSceneNumber(data?.emakis || [], liveSceneIndex)));
    url.hash = "";
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [liveSceneIndex, scroll, hashFollowEnabled, data?.emakis, selectedSpotId, query?.spot]);

  useEffect(() => {
    if (!scroll || hashFollowEnabled) return;
    const el = articleRef?.current;
    if (!el) return;
    let lastLeft = el.scrollLeft;
    const onScroll = () => {
      if (!scrollPositionStore.isProgrammaticScroll && Math.abs(el.scrollLeft - lastLeft) > 1) {
        pendingInitialHashRef.current = 0;
        setHashFollowEnabled(true);
      }
      lastLeft = el.scrollLeft;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [scroll, data.id, articleRef, hashFollowEnabled]);

  useEffect(() => {
    if (!pendingSpotZoom) return undefined;
    const { centerX, centerY, rectW, rectH, sliceIndex, explicitScale } = pendingSpotZoom;
    const zoomTimer = setTimeout(() => {
      zoomToSlicePercentRef.current?.({
        sliceIndex, centerX, centerY,
        targetScale: resolveZoomTargetScale(rectW, rectH, explicitScale),
        rectW, rectH, readingDirection: data?.readingDirection,
      });
      setPendingSpotZoom(null);
    }, 300);
    return () => clearTimeout(zoomTimer);
  }, [pendingSpotZoom, zoomToSlicePercentRef, data?.readingDirection]);

  // 4. 初回 ?spot / ?scene / レガシーハッシュによるジャンプ
  useEffect(() => {
    if (!scroll || !isReady) return;
    if (query?.ebiki) {
      if (!didApplyEntryHashRef.current) didApplyEntryHashRef.current = true;
      return;
    }
    const rawSlice = firstQuery(query?.slice);
    const rawCx = firstQuery(query?.cx);
    const rawCy = firstQuery(query?.cy);
    const rawCz = firstQuery(query?.cz);
    if (!query?.spot && rawSlice !== undefined && rawCx !== undefined && rawCy !== undefined) {
      const sliceIndex = Number(rawSlice);
      const centerX = Number(rawCx);
      const centerY = Number(rawCy);
      const explicitScale = rawCz !== undefined ? Number(rawCz) : undefined;
      const coordKey = `${sliceIndex}:${centerX}:${centerY}:${explicitScale ?? ""}`;
      const emakis = Array.isArray(data?.emakis) ? data.emakis : [];
      const targetSlice = Number.isInteger(sliceIndex) ? emakis[sliceIndex] : null;
      const linkId = typeof targetSlice?.linkId === "number" ? targetSlice.linkId : sliceIndex;
      if (typeof linkId === "number" && Number.isFinite(centerX) && Number.isFinite(centerY) && appliedSpotRef.current !== coordKey) {
        appliedSpotRef.current = coordKey;
        const offsetPercent = scrollOffsetPercentFromCenterX(centerX, data?.readingDirection);
        handleToId(linkId, { realign: true, offsetPercent, behavior: "auto" });
        const cleanup = schedulePinTop();
        setPendingSpotZoom({ centerX, centerY, rectW: null, rectH: null, sliceIndex, linkId, offsetPercent, explicitScale });
        return cleanup;
      }
    }
    const querySpot = query?.spot;
    if (querySpot) {
      const spotId = String(firstQuery(querySpot) ?? "").trim();
      const pending = pendingSpotRef.current;
      const queryStale = pending !== null && spotId !== String(pending);
      if (!queryStale) {
        if (spotId && appliedSpotRef.current !== spotId) {
          const landing = resolveSpotDeepLink(data, querySpot);
          if (landing) {
            appliedSpotRef.current = spotId;
            setSelectedSpotId(spotId);
            handleToId(landing.linkId, { realign: true, offsetPercent: landing.offsetPercent, behavior: "auto" });
            const cleanup = schedulePinTop();
            setPendingSpotZoom(landing);
            return cleanup;
          }
        } else if (spotId && appliedSpotRef.current === spotId) {
          setSelectedSpotId(spotId);
          return;
        }
      }
    }
    let targetIndex = null;
    if (query?.scene !== undefined && query?.scene !== null) {
      const parsed = Number(query.scene);
      if (!Number.isNaN(parsed) && parsed >= 1) targetIndex = getLinkIdForVisitorScene(data?.emakis || [], parsed);
    }
    if (targetIndex === null) {
      const hashflag = Number(String(typeof window !== "undefined" ? window.location.hash || "" : "").replace("#", ""));
      if (!Number.isNaN(hashflag) && hashflag > 0) targetIndex = hashflag;
    }
    if (didApplyEntryHashRef.current) return;
    didApplyEntryHashRef.current = true;
    if (targetIndex === null || targetIndex === undefined) return;
    if (navIndex === targetIndex) { pinTop(); return; }
    const isLtr = data?.readingDirection === "ltr";
    handleToId(targetIndex, { realign: true, scrollBehavior: "auto", edgeAlign: true, isLtr });
    return schedulePinTop();
  }, [scroll, isReady, data.id, handleToId, navIndex, query?.ebiki, query?.spot, data?.emakis]);

  return { selectedSpotId, selectedSpot, allSpots, onSelectSpot, onSelectSpotFromCommentary, onClearSelectedSpot };
}