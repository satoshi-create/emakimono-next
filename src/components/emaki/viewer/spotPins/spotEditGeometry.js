import {
  buildPanoramaLayout,
  getSliceStripBounds,
  panoramaPercentToStripLocalWithBounds,
  panoramaXInStripBounds,
  stripLayerPercentToPanoramaPercent,
  stripLocalPercentToPanoramaPercent,
  viewportClientToStripContentPx,
  round1,
  round2,
} from "@/libs/viewer/emakiCameraEngine";

export { round1, round2 };
export const RECT_BADGE_GAP = 6;
export const DEFAULT_SLICE_EDIT_RECT = { w: 22, h: 28 };

/** 枠の中心 (x,y) と rect がスライス 0〜100% からはみ出さないようクランプ。 */
export function clampRectWithinSlice(x, y, rect) {
  const w = Number.isFinite(rect?.w) ? rect.w : DEFAULT_SLICE_EDIT_RECT.w;
  const h = Number.isFinite(rect?.h) ? rect.h : DEFAULT_SLICE_EDIT_RECT.h;
  let nw = Math.max(2, Math.min(w, 100));
  let nh = Math.max(1.5, Math.min(h, 100));
  let nx = Number.isFinite(x) ? x : 50;
  let ny = Number.isFinite(y) ? y : 50;
  const maxHalfW = Math.min(nx, 100 - nx);
  const maxHalfH = Math.min(ny, 100 - ny);
  if (w / 2 > maxHalfW && maxHalfW > 0) nw = round1(maxHalfW * 2);
  if (h / 2 > maxHalfH && maxHalfH > 0) nh = round1(maxHalfH * 2);
  nx = round1(Math.max(nw / 2, Math.min(100 - nw / 2, nx)));
  ny = round1(Math.max(nh / 2, Math.min(100 - nh / 2, ny)));
  return { x: nx, y: ny, rect: { w: round1(nw), h: round1(nh) } };
}

function clampPointerPercent(v) {
  return Math.round(Math.min(250, Math.max(-150, v)) * 10) / 10;
}

function parseStripTransform(transformStr) {
  const raw = String(transformStr || "");
  const tr = raw.match(/translate\(\s*([-\d.]+)px(?:\s*,\s*([-\d.]+)px)?\s*\)/);
  const sc = raw.match(/scale\(\s*([-\d.]+)\s*\)/);
  return {
    panX: tr ? parseFloat(tr[1]) || 0 : 0,
    panY: tr ? parseFloat(tr[2]) || 0 : 0,
    scale: sc ? parseFloat(sc[1]) || 1 : 1,
  };
}

/** 編集レイヤ上の client 座標 → 表示用 %（ズームストリップ上はストリップローカル %） */
export function percentFromPointerInEditLayer({
  clientX, clientY, layerEl, zoomScale = 1,
}) {
  if (!layerEl) return null;
  const stripEl = layerEl.closest('[data-zoom-strip="true"]');
  if (stripEl) {
    const stageEl = stripEl.parentElement;
    if (stageEl) {
      const stageRect = stageEl.getBoundingClientRect();
      const tf = parseStripTransform(stripEl.style?.transform || stripEl.style?.webkitTransform);
      const scale = Number.isFinite(tf.scale) && tf.scale > 0 ? tf.scale : zoomScale || 1;
      const stripWidthPx = stripEl.offsetWidth;
      const stripHeightPx = stripEl.offsetHeight;
      if (stripWidthPx > 0 && stripHeightPx > 0) {
        const content = viewportClientToStripContentPx({
          clientX, clientY, stageLeft: stageRect.left, stageTop: stageRect.top,
          stageWidth: stageRect.width, stageHeight: stageRect.height,
          stripWidthPx, stripHeightPx, panX: tf.panX, panY: tf.panY, scale,
        });
        return {
          x: clampPointerPercent((content.x / stripWidthPx) * 100),
          y: clampPointerPercent((content.y / stripHeightPx) * 100),
        };
      }
    }
  }
  const rect = layerEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: clampPointerPercent(((clientX - rect.left) / rect.width) * 100),
    y: clampPointerPercent(((clientY - rect.top) / rect.height) * 100),
  };
}

export function resolveCrossSliceTarget(rawX, currentSliceIndex) {
  if (!Number.isInteger(currentSliceIndex) || !Number.isFinite(rawX)) {
    return { x: rawX, targetSliceIndex: undefined, shiftX: 0 };
  }
  const sliceDelta = Math.floor(rawX / 100);
  if (sliceDelta === 0) return { x: rawX, targetSliceIndex: undefined, shiftX: 0 };
  const nextSliceIndex = Math.max(0, currentSliceIndex - sliceDelta);
  const shiftX = -(currentSliceIndex - nextSliceIndex) * 100;
  return {
    x: round1(rawX + shiftX),
    targetSliceIndex: nextSliceIndex !== currentSliceIndex ? nextSliceIndex : undefined,
    shiftX,
  };
}

/** 左上角固定・右下ハンドルがポインタに 1:1 追従するリサイズ。 */
export function computeBottomRightResize({ currentX, currentY, currentW, currentH, mx, my, isPanorama }) {
  const minW = isPanorama ? 0.3 : 2;
  const left = currentX - currentW / 2;
  const top = currentY - currentH / 2;
  let nextW = round1(Math.max(left + minW, mx) - left);
  let nextH = round1(Math.max(top + 1.5, my) - top);
  let nextX = round1(left + nextW / 2);
  let nextY = round1(top + nextH / 2);
  if (!isPanorama) {
    const clamped = clampRectWithinSlice(nextX, nextY, { w: nextW, h: nextH });
    ({ x: nextX, y: nextY } = clamped);
    nextW = clamped.rect.w;
    nextH = clamped.rect.h;
  }
  return { x: nextX, y: nextY, rect: { w: nextW, h: nextH } };
}

/** 編集レイヤのポインタ % がズームストリップローカルか */
export function editLayerUsesStripLocalPercent(layerEl, options = {}) {
  if (layerEl && typeof layerEl.closest === "function") {
    return Boolean(layerEl.closest('[data-zoom-strip="true"]'));
  }
  if (options.layerSpace === "strip") return true;
  if (options.layerSpace === "panorama") return false;
  return options.isPanorama !== true;
}

function panoramaCoordsPassthrough(px, py, rectObj) {
  const rect = rectObj != null ? { w: round2(rectObj.w), h: round2(rectObj.h) } : undefined;
  return { x: round2(px), y: round2(py), ...(rect ? { rect } : {}) };
}

export function resolveImageSliceStripBounds(emakis, emakiSliceIndex, readingDirection = "rtl") {
  if (!Number.isInteger(emakiSliceIndex)) return null;
  return getSliceStripBounds(buildPanoramaLayout(emakis, readingDirection), emakiSliceIndex);
}

/** クイズ枠クリック配置：strip % → 保存用パノラマ target %（ドラッグ確定と同じ単一パイプライン） */
export function quizPlacementStripToPanorama(
  stripX, stripY, rectObj,
  { stripBounds, isPanorama = false, readingDirection = "rtl", inputIsStripLocalPercent = false } = {},
) {
  if (isPanorama && !inputIsStripLocalPercent) return panoramaCoordsPassthrough(stripX, stripY, rectObj);
  if (stripBounds && Number.isFinite(stripBounds.spanPct) && Number.isFinite(stripBounds.leftPct)) {
    const unmapped = stripLocalPercentToPanoramaPercent(stripX, stripBounds, rectObj?.w);
    const fullX = Math.max(0, Math.min(100, round1(unmapped.x)));
    const fullY = Math.max(0, Math.min(100, round1(stripY)));
    const fullRect = rectObj
      ? { ...rectObj, ...(Number.isFinite(unmapped.w) ? { w: unmapped.w } : {}) }
      : undefined;
    return { x: fullX, y: fullY, ...(fullRect ? { rect: fullRect } : {}) };
  }
  const base = stripLayerPercentToPanoramaPercent(stripX, stripY, readingDirection, {
    isFullWidthPanorama: isPanorama,
  });
  const rect = rectObj != null ? { w: round2(rectObj.w), h: round2(rectObj.h) } : undefined;
  return { ...base, ...(rect ? { rect } : {}) };
}

export function panoramaXBelongsToStrip(panoramaX, stripBounds, options = {}) {
  return panoramaXInStripBounds(panoramaX, stripBounds, options);
}

/** 全巻パノラマ % → 当該スライス内ローカル %（表示・赤枠描画用） */
export function mapPanoramaCoordToStrip({ x, y, rect }, stripBounds, options = {}) {
  const allowOutOfStripClamp = options.allowOutOfStripClamp === true;
  const skipPanoramaBoundsCheck = options.skipPanoramaBoundsCheck === true;
  if (!stripBounds || !Number.isFinite(stripBounds.spanPct) || !Number.isFinite(stripBounds.leftPct) || !Number.isFinite(x)) {
    return { x: round2(x), y: round2(y), rect: rect ?? undefined };
  }
  if (
    !skipPanoramaBoundsCheck &&
    !allowOutOfStripClamp &&
    !panoramaXBelongsToStrip(x, stripBounds, { includeRightEdge: options.includeRightEdge === true })
  ) {
    return null;
  }
  const core = panoramaPercentToStripLocalWithBounds(x, y, stripBounds, rect);
  if (!core) return null;
  if (!allowOutOfStripClamp && (core.localX < 0 || core.localX > 100)) return null;
  const localX = round2(Math.max(0, Math.min(100, core.localX)));
  if (!core.rect) return { x: localX, y: core.localY, rect: undefined };
  const clamped = clampRectWithinSlice(localX, core.localY, core.rect);
  return { x: clamped.x, y: clamped.y, rect: clamped.rect };
}

/** スライスローカル % → 全巻パノラマ %（inputIsStripLocalPercent が true のときのみ変換） */
export function panoramaStorePatch(px, py, rectObj, spot, options = {}) {
  if (options.inputIsStripLocalPercent === true && spot?.stripBounds && Number.isFinite(spot.stripBounds.spanPct)) {
    return quizPlacementStripToPanorama(px, py, rectObj, {
      stripBounds: spot.stripBounds,
      inputIsStripLocalPercent: true,
    });
  }
  return panoramaCoordsPassthrough(px, py, rectObj);
}

/** ストア用 patch（パノラマ%）と表示用 dragOverrides（スライス strip %）を分離 */
export function dragOverrideFromPatch(isPanoramaTarget, px, py, saveRect, patch) {
  return isPanoramaTarget
    ? {
        x: px,
        y: py,
        rect: saveRect,
        ...(patch.badgePos ? { badgePos: patch.badgePos } : {}),
      }
    : patch;
}

export function isPanoramaSpot(spot, isPanoramaView) {
  return Boolean(isPanoramaView || spot.isPanorama || spot.quizQuestionId);
}

export function commonSpotMeta(spot, isPanoramaTarget) {
  return {
    ...(spot.quizQuestionId
      ? { quizQuestionId: spot.quizQuestionId, scale: spot.scale ?? 4.6 }
      : {}),
    ...(isPanoramaTarget && !spot.quizQuestionId ? { isPanorama: true } : {}),
  };
}

/**
 * 移動・リサイズ確定時の patch と dragOverrides を一括生成。
 */
export function buildSpotCommitPayload({
  spot,
  sliceIndex,
  isPanoramaView,
  px,
  py,
  saveRect,
  manualBadgePos,
  badgePosSnapshot,
  mode,
  inputIsStripLocalPercent = false,
  stripBounds: commitStripBounds,
  /** "manual" = 十字ドラッグ時の手動バッジのみ / "ifPresent" = 枠移動・リサイズ */
  badgeCommit = "manual",
}) {
  const isPanoramaTarget = isPanoramaSpot(spot, isPanoramaView);
  const meta = commonSpotMeta(spot, isPanoramaTarget);
  const saveBadgePos = badgePosSnapshot;
  const boundsForStore = commitStripBounds ?? spot?.stripBounds ?? undefined;
  const unmapStripLocal =
    isPanoramaTarget &&
    inputIsStripLocalPercent === true &&
    boundsForStore &&
    Number.isFinite(boundsForStore.spanPct) &&
    Number.isFinite(boundsForStore.leftPct);
  const includeBadge =
    Boolean(saveBadgePos) && !(badgeCommit === "manual" && !manualBadgePos);
  const displayBadgePos = includeBadge
    ? { x: saveBadgePos.x, y: saveBadgePos.y }
    : undefined;

  const attachBadge = (patch, resolvedShiftX = 0) => {
    if (!includeBadge) return patch;
    if (isPanoramaTarget) {
      if (unmapStripLocal) {
        const badge = stripLocalPercentToPanoramaPercent(saveBadgePos.x, boundsForStore);
        return { ...patch, badgePos: { x: badge.x, y: saveBadgePos.y } };
      }
      return { ...patch, badgePos: { x: saveBadgePos.x, y: saveBadgePos.y } };
    }
    return {
      ...patch,
      badgePos: {
        x: round1(saveBadgePos.x + resolvedShiftX),
        y: saveBadgePos.y,
      },
    };
  };

  if (mode === "resize" && !isPanoramaTarget) {
    const patch = attachBadge({ rect: saveRect });
    return {
      patch,
      dragOverride: { x: px, y: py, rect: saveRect, ...(patch.badgePos ? { badgePos: patch.badgePos } : {}) },
    };
  }

  let patch;
  let shiftX = 0;
  if (isPanoramaTarget) {
    if (unmapStripLocal) {
      patch = {
        ...quizPlacementStripToPanorama(px, py, saveRect, {
          stripBounds: boundsForStore,
          inputIsStripLocalPercent: true,
        }),
        ...meta,
      };
    } else {
      patch = {
        ...panoramaCoordsPassthrough(px, py, saveRect),
        ...meta,
      };
    }
  } else {
    const resolved = resolveCrossSliceTarget(px, Number.isInteger(spot.sliceIndex) ? spot.sliceIndex : sliceIndex);
    shiftX = resolved.shiftX;
    patch = {
      x: resolved.x, y: py, rect: saveRect,
      ...(resolved.targetSliceIndex != null ? { targetSliceIndex: resolved.targetSliceIndex } : {}),
    };
  }
  patch = attachBadge(patch, shiftX);
  const dragOverride = isPanoramaTarget
    ? {
        x: round2(px),
        y: round2(py),
        ...(saveRect ? { rect: { w: round2(saveRect.w), h: round2(saveRect.h) } } : {}),
        ...(displayBadgePos ? { badgePos: displayBadgePos } : {}),
      }
    : dragOverrideFromPatch(isPanoramaTarget, px, py, saveRect, patch);
  return { patch, dragOverride };
}