import { unmapStripCoordToPanorama } from "@/hooks/emaki/usePanoramaSpots";

const DEBUG_COORD_SYNC = false;
function logCoordSync(tag, ...args) {
  if (!DEBUG_COORD_SYNC) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

export const RECT_BADGE_GAP = 6;

/** 非パノラマ・スライス内クイズ枠の既定サイズ（%） */
export const DEFAULT_SLICE_EDIT_RECT = { w: 22, h: 28 };

/**
 * 枠の中心 (x,y) と rect がスライス 0〜100% からはみ出さないようクランプ。
 */
export function clampRectWithinSlice(x, y, rect) {
  const w = Number.isFinite(rect?.w) ? rect.w : DEFAULT_SLICE_EDIT_RECT.w;
  const h = Number.isFinite(rect?.h) ? rect.h : DEFAULT_SLICE_EDIT_RECT.h;
  const halfW = w / 2;
  const halfH = h / 2;
  let nw = Math.max(2, Math.min(w, 100));
  let nh = Math.max(1.5, Math.min(h, 100));
  let nx = Number.isFinite(x) ? x : 50;
  let ny = Number.isFinite(y) ? y : 50;
  const maxHalfW = Math.min(nx, 100 - nx);
  const maxHalfH = Math.min(ny, 100 - ny);
  if (halfW > maxHalfW && maxHalfW > 0) {
    nw = round1(maxHalfW * 2);
  }
  if (halfH > maxHalfH && maxHalfH > 0) {
    nh = round1(maxHalfH * 2);
  }
  const hW = nw / 2;
  const hH = nh / 2;
  nx = round1(Math.max(hW, Math.min(100 - hW, nx)));
  ny = round1(Math.max(hH, Math.min(100 - hH, ny)));
  return { x: nx, y: ny, rect: { w: round1(nw), h: round1(nh) } };
}

export function round1(v) {
  return Math.round(v * 10) / 10;
}

export function round2(v) {
  return Math.round(v * 100) / 100;
}

export function resolveCrossSliceTarget(rawX, currentSliceIndex) {
  if (!Number.isInteger(currentSliceIndex) || !Number.isFinite(rawX)) {
    return { x: rawX, targetSliceIndex: undefined, shiftX: 0 };
  }
  const sliceDelta = Math.floor(rawX / 100);
  if (sliceDelta === 0) {
    return { x: rawX, targetSliceIndex: undefined, shiftX: 0 };
  }
  const nextSliceIndex = Math.max(0, currentSliceIndex - sliceDelta);
  const actualDelta = currentSliceIndex - nextSliceIndex;
  const shiftX = -actualDelta * 100;
  const convertedX = round1(rawX + shiftX);
  return {
    x: convertedX,
    targetSliceIndex:
      nextSliceIndex !== currentSliceIndex ? nextSliceIndex : undefined,
    shiftX,
  };
}

/**
 * 左上角固定・右下ハンドルがポインタに 1:1 追従するリサイズ。
 */
export function computeBottomRightResize({
  currentX,
  currentY,
  currentW,
  currentH,
  mx,
  my,
  isPanorama,
}) {
  const minW = isPanorama ? 0.3 : 2;
  const minH = 1.5;
  const left = currentX - currentW / 2;
  const top = currentY - currentH / 2;
  const right = Math.max(left + minW, mx);
  const bottom = Math.max(top + minH, my);
  let nextW = round1(right - left);
  let nextH = round1(bottom - top);
  let nextX = round1(left + nextW / 2);
  let nextY = round1(top + nextH / 2);
  if (!isPanorama) {
    const clamped = clampRectWithinSlice(nextX, nextY, { w: nextW, h: nextH });
    nextX = clamped.x;
    nextY = clamped.y;
    nextW = clamped.rect.w;
    nextH = clamped.rect.h;
  }
  return { x: nextX, y: nextY, rect: { w: nextW, h: nextH } };
}

/**
 * 非パノラマ編集：emaki 配列上の sliceIndex（image スライス）の stripBounds（全巻 % 基準）。
 * resolvePanoramaCoordToSlice / usePanoramaSpots の leftPct 算出と同等。
 */
export function resolveImageSliceStripBounds(
  emakis,
  emakiSliceIndex,
  readingDirection = "rtl",
) {
  const list = Array.isArray(emakis) ? emakis : [];
  const imageEntries = [];
  list.forEach((item, emakiIndex) => {
    if (item?.cat === "image") {
      const w =
        Number.isFinite(Number(item.srcWidth)) && Number(item.srcWidth) > 0
          ? Number(item.srcWidth)
          : 1;
      imageEntries.push({ emakiIndex, width: w });
    }
  });
  if (
    imageEntries.length === 0 ||
    !Number.isInteger(emakiSliceIndex)
  ) {
    return null;
  }
  const totalWidth = imageEntries.reduce((sum, e) => sum + e.width, 0) || 1;
  const isLtr = readingDirection === "ltr";
  let acc = 0;
  for (const entry of imageEntries) {
    const spanPct = (entry.width / totalWidth) * 100;
    if (entry.emakiIndex === emakiSliceIndex) {
      const leftPct = isLtr ? acc : 100 - acc - spanPct;
      return {
        leftPct: round2(leftPct),
        spanPct: round2(spanPct),
      };
    }
    acc += spanPct;
  }
  return null;
}

/**
 * クイズ枠クリック配置：レイヤ上の strip % → 保存用パノラマ target %（ドラッグ確定と同じ基準）。
 * RTL 全幅ストリップでは右端（巻頭）が小さい x になるよう 100 - stripX を適用する。
 */
export function quizPlacementStripToPanorama(
  stripX,
  stripY,
  rectObj,
  { stripBounds, isPanorama = false, readingDirection = "rtl" } = {},
) {
  logCoordSync("COORD_GEOM:quizPlacementStripToPanorama:in", {
    stripX,
    stripY,
    rectObj,
    stripBounds,
    isPanorama,
    readingDirection,
  });
  let out;
  if (
    stripBounds &&
    Number.isFinite(stripBounds.spanPct) &&
    Number.isFinite(stripBounds.leftPct)
  ) {
    out = panoramaStorePatch(stripX, stripY, rectObj, { stripBounds });
  } else if (isPanorama && readingDirection !== "ltr") {
    const rect =
      rectObj != null
        ? { w: round2(rectObj.w), h: round2(rectObj.h) }
        : undefined;
    out = {
      x: round2(100 - stripX),
      y: round2(stripY),
      ...(rect ? { rect } : {}),
    };
  } else {
    const rect =
      rectObj != null
        ? { w: round2(rectObj.w), h: round2(rectObj.h) }
        : undefined;
    out = {
      x: round2(stripX),
      y: round2(stripY),
      ...(rect ? { rect } : {}),
    };
  }
  logCoordSync("COORD_GEOM:quizPlacementStripToPanorama:out", out);
  return out;
}

/**
 * パノラマ x% が stripBounds の水平レンジに属するか（クランプ前判定）。
 * includeRightEdge: 最終スライス右端（x === rightPct）を含める。
 */
export function panoramaXBelongsToStrip(panoramaX, stripBounds, { includeRightEdge = false } = {}) {
  if (!stripBounds || !Number.isFinite(stripBounds.spanPct) || !Number.isFinite(stripBounds.leftPct)) {
    return false;
  }
  if (!Number.isFinite(panoramaX)) return false;
  const leftPct = stripBounds.leftPct;
  const rightPct = leftPct + stripBounds.spanPct;
  if (includeRightEdge) {
    return panoramaX >= leftPct && panoramaX <= rightPct;
  }
  return panoramaX >= leftPct && panoramaX < rightPct;
}

/** 全巻パノラマ % → 当該スライス内ローカル %（表示・赤枠描画用） */
export function mapPanoramaCoordToStrip({ x, y, rect }, stripBounds, options = {}) {
  const allowOutOfStripClamp = options.allowOutOfStripClamp === true;
  const skipPanoramaBoundsCheck = options.skipPanoramaBoundsCheck === true;
  logCoordSync("COORD_GEOM:mapPanoramaCoordToStrip:in", {
    panorama: { x, y, rect },
    stripBounds,
    options,
  });
  if (
    !stripBounds ||
    !Number.isFinite(stripBounds.spanPct) ||
    !Number.isFinite(stripBounds.leftPct) ||
    !Number.isFinite(x)
  ) {
    const passthrough = {
      x: round2(x),
      y: round2(y),
      rect: rect ?? undefined,
    };
    logCoordSync("COORD_GEOM:mapPanoramaCoordToStrip:out", {
      ...passthrough,
      passthrough: true,
    });
    return passthrough;
  }
  const { leftPct, spanPct } = stripBounds;
  if (
    !skipPanoramaBoundsCheck &&
    !allowOutOfStripClamp &&
    !panoramaXBelongsToStrip(x, stripBounds, {
      includeRightEdge: options.includeRightEdge === true,
    })
  ) {
    logCoordSync("COORD_GEOM:mapPanoramaCoordToStrip:out", { rejected: true, panoramaX: x });
    return null;
  }
  const stripX = ((x - leftPct) / spanPct) * 100;
  const stripRect =
    rect != null
      ? {
          ...rect,
          ...(Number.isFinite(rect.w)
            ? { w: round2((rect.w / spanPct) * 100) }
            : {}),
        }
      : undefined;
  const localY = round2(Math.max(0, Math.min(100, y)));
  let localX = round2(stripX);
  if (!allowOutOfStripClamp && (localX < 0 || localX > 100)) {
    logCoordSync("COORD_GEOM:mapPanoramaCoordToStrip:out", { rejected: true, localX, stripX });
    return null;
  }
  localX = round2(Math.max(0, Math.min(100, localX)));
  if (!stripRect) {
    const noRect = { x: localX, y: localY, rect: undefined };
    logCoordSync("COORD_GEOM:mapPanoramaCoordToStrip:out", noRect);
    return noRect;
  }
  const clamped = clampRectWithinSlice(localX, localY, stripRect);
  const mapped = {
    x: clamped.x,
    y: clamped.y,
    rect: clamped.rect,
  };
  logCoordSync("COORD_GEOM:mapPanoramaCoordToStrip:out", mapped);
  return mapped;
}

/** stripBounds あり旧パノラマのみ unmap。panels 系は strip % を round2 でそのまま保存 */
export function panoramaStorePatch(px, py, rectObj, spot) {
  if (spot?.stripBounds && Number.isFinite(spot.stripBounds.spanPct)) {
    const unmapped = unmapStripCoordToPanorama(
      { x: px, w: rectObj?.w },
      spot.stripBounds,
    );
    const fullX = Math.max(0, Math.min(100, round1(unmapped.x)));
    const fullY = Math.max(0, Math.min(100, round1(py)));
    const fullRect = rectObj
      ? {
          ...rectObj,
          ...(Number.isFinite(unmapped.w) ? { w: unmapped.w } : {}),
        }
      : undefined;
    return {
      x: fullX,
      y: fullY,
      ...(fullRect ? { rect: fullRect } : {}),
    };
  }
  const rect =
    rectObj != null
      ? { w: round2(rectObj.w), h: round2(rectObj.h) }
      : undefined;
  return {
    x: round2(px),
    y: round2(py),
    ...(rect ? { rect } : {}),
  };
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
  /** "manual" = 十字ドラッグ時の手動バッジのみ / "ifPresent" = 枠移動・リサイズ */
  badgeCommit = "manual",
}) {
  const isPanoramaTarget = isPanoramaSpot(spot, isPanoramaView);
  const meta = commonSpotMeta(spot, isPanoramaTarget);
  const saveBadgePos = badgePosSnapshot;

  const attachBadge = (patch, resolvedShiftX = 0) => {
    if (!saveBadgePos) return patch;
    if (badgeCommit === "manual" && !manualBadgePos) return patch;
    if (isPanoramaTarget) {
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
      dragOverride: {
        x: px,
        y: py,
        rect: saveRect,
        ...(patch.badgePos ? { badgePos: patch.badgePos } : {}),
      },
    };
  }

  let patch;
  let shiftX = 0;
  if (isPanoramaTarget) {
    patch = { ...panoramaStorePatch(px, py, saveRect, spot), ...meta };
  } else {
    const spotSliceIndex = Number.isInteger(spot.sliceIndex)
      ? spot.sliceIndex
      : sliceIndex;
    const resolved = resolveCrossSliceTarget(px, spotSliceIndex);
    shiftX = resolved.shiftX;
    patch = {
      x: resolved.x,
      y: py,
      rect: saveRect,
      ...(resolved.targetSliceIndex != null
        ? { targetSliceIndex: resolved.targetSliceIndex }
        : {}),
    };
  }

  patch = attachBadge(patch, shiftX);

  const dragOverride =
    isPanoramaTarget &&
    !(spot?.stripBounds && Number.isFinite(spot.stripBounds.spanPct))
      ? {
          x: round2(px),
          y: round2(py),
          rect: { w: round2(saveRect.w), h: round2(saveRect.h) },
          ...(patch.badgePos ? { badgePos: patch.badgePos } : {}),
        }
      : dragOverrideFromPatch(isPanoramaTarget, px, py, saveRect, patch);

  return { patch, dragOverride };
}