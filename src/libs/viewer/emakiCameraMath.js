/**
 * emakiCameraMath — 絵巻ビューア共通のカメラ・パン・倍率計算の純粋関数群。
 * DOM・React・副作用なし。emakiCameraEngine から分離。
 *
 * 座標系の正本は emakiCameraEngine.js 冒頭の 4 系を参照。
 * ここでは ContentPx / ScreenPx 変換とそのクランプ・倍率計算のみを扱う。
 */

const DEFAULT_MIN_FIT_SCALE = 1.2;
const DEFAULT_MAX_FIT_SCALE = 5.5;
const VIEWPORT_MARGIN_RATIO = 0.8;

const DEBUG_QUIZ_JUMP_VERIFY = false;

export function logJumpVerify(tag, payload) {
  if (!DEBUG_QUIZ_JUMP_VERIFY) return;
  if (typeof performance === "undefined") return;
  const time = performance.now().toFixed(1);
  // eslint-disable-next-line no-console
  console.log(
    `%c[${time}ms][${tag}]`,
    "color: #ef4444; font-weight: bold;",
    JSON.stringify(payload)
  );
}

const DEBUG_QUIZ_COORD = false;
function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  const flatArgs = args.map((a) =>
    typeof a === "object" && a !== null ? JSON.stringify(a) : a
  );
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...flatArgs);
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function isFiniteNumber(n) {
  return typeof n === "number" && Number.isFinite(n);
}

export function round1(v) {
  return Math.round(v * 10) / 10;
}

export function round2(v) {
  return Math.round(v * 100) / 100;
}

export function round4(v) {
  return Math.round(v * 10000) / 10000;
}

/**
 * transform-origin: center center 前提の pan 可動域（useEmakiZoomPan.getPanBounds と同一）。
 * 返却 `maxX`/`maxY` は ScreenPx 側の上限（内部で `content * scale` を使用）。
 *
 * @returns {{ maxX: number, maxY: number } | null}
 */
export function computePanBoundsPx(contentW, contentH, viewportW, viewportH, scale) {
  if (!(contentW > 0) || !(viewportW > 0) || !(scale > 0)) return null;
  const ch = contentH > 0 ? contentH : viewportH;
  return {
    maxX: Math.max(0, (contentW * scale - viewportW) / 2),
    maxY: Math.max(0, (ch * scale - viewportH) / 2),
  };
}

/**
 * ScreenPx の pan をビューポート内にクランプ。
 * @param {number} panX ScreenPx
 * @param {number} panY ScreenPx
 * @returns {{ panX: number, panY: number }} ScreenPx
 */
export function clampPanPx(panX, panY, contentW, contentH, viewportW, viewportH, scale) {
  const bounds = computePanBoundsPx(
    contentW,
    contentH,
    viewportW,
    viewportH,
    scale
  );
  const x = isFiniteNumber(panX) ? panX : 0;
  const y = isFiniteNumber(panY) ? panY : 0;
  if (!bounds) return { panX: x, panY: y };
  return {
    panX: clamp(x, -bounds.maxX, bounds.maxX),
    panY: clamp(y, -bounds.maxY, bounds.maxY),
  };
}

/**
 * PanoramaUV `v` → ContentPx `panYContent`（scale 乗算前）。
 * useEmakiZoomBridge.zoomToSlicePercent: `-height * ((cy - 50) / 100)`
 *
 * @param {number} v PanoramaUV 縦（0=上, 1=下）
 * @param {number} stripHeightPx ストリップ論理高さ
 * @returns {number} ContentPx
 */
export function computeContentPanYFromV(v, stripHeightPx) {
  if (!(stripHeightPx > 0)) return 0;
  const vv = clamp(isFiniteNumber(v) ? v : 0.5, 0, 1);
  const cy = vv * 100;
  return -stripHeightPx * ((cy - 50) / 100);
}

/**
 * PanoramaUV `u` → ストリップ左端からの ContentPx 横位置（`uStripStart`〜`uStripEnd` を帯幅に線形写像）。
 *
 * @param {number} u PanoramaUV
 * @returns {number} ContentPx（ストリップ X、scale 前）
 */
export function panoramaUToStripXContentPx(u, stripRange) {
  const {
    stripWidthPx,
    uStripStart = 0,
    uStripEnd = 1,
  } = stripRange || {};
  if (!(stripWidthPx > 0)) return 0;
  const uu = clamp(u, uStripStart, uStripEnd);
  const span = Math.max(1e-6, uStripEnd - uStripStart);
  const t = (uu - uStripStart) / span;
  return t * stripWidthPx;
}

/**
 * PanoramaUV `u` → ContentPx `panXContent`（scale 乗算前）。
 * useEmakiZoomBridge.zoomToSlicePercent の `initialPanX` 相当。
 * row-reverse は strip DOM 側の前提のため、ここでは RTL 反転を行わない
 * （`viewportClientToPanoramaUV` との逆写像ペア）。
 *
 * @param {number} u PanoramaUV
 * @returns {number} ContentPx
 */
export function computeContentPanXFromU(u, stripRange) {
  const { stripWidthPx } = stripRange || {};
  if (!(stripWidthPx > 0)) {
    logJumpVerify("QUIZ_JUMP_VERIFY", {
      phase: "computeContentPanXFromU",
      input: { u, stripWidthPx },
      output: { panX: 0 },
    });
    return 0;
  }
  const xFromStripStart = panoramaUToStripXContentPx(u, stripRange);
  const panX = stripWidthPx / 2 - xFromStripStart;
  logJumpVerify("QUIZ_JUMP_VERIFY", {
    phase: "computeContentPanXFromU",
    input: {
      u,
      stripRange: {
        stripWidthPx: stripRange.stripWidthPx,
        stripHeightPx: stripRange.stripHeightPx,
        uStripStart: stripRange.uStripStart,
        uStripEnd: stripRange.uStripEnd,
      },
    },
    output: { panX, xFromStripStart },
  });
  return panX;
}

/**
 * 枠（スライス高さ基準の %）から推奨ズーム倍率（無次元 `scale`）。bridge の fitScale と同式。
 * 座標系には属さないが、ContentPx → ScreenPx 変換の係数。
 *
 * @param {number} rectWPercent パノラマまたはスライス幅に対する %
 * @param {number} rectHPercent スライス高さに対する %
 * @param {number} viewportWidthPx ビューポート ScreenPx
 * @param {number} viewportHeightPx ビューポート ScreenPx
 * @param {number} totalPanoramaWidthPx 全巻論理幅 ContentPx
 * @returns {number | undefined} scale
 */
export function computeFitScaleFromRectPercent(
  rectWPercent,
  rectHPercent,
  viewportWidthPx,
  viewportHeightPx,
  totalPanoramaWidthPx,
  {
    minScale = DEFAULT_MIN_FIT_SCALE,
    maxScale = DEFAULT_MAX_FIT_SCALE,
    marginRatio = VIEWPORT_MARGIN_RATIO,
  } = {}
) {
  const rh = Number(rectHPercent);
  if (!Number.isFinite(rh) || rh <= 0) return undefined;
  const fitY = (marginRatio * 100) / rh;
  const rw = Number(rectWPercent);
  let fitX = Infinity;
  if (
    Number.isFinite(rw) &&
    rw > 0 &&
    totalPanoramaWidthPx > 0 &&
    viewportWidthPx > 0
  ) {
    fitX = (viewportWidthPx * marginRatio) / (totalPanoramaWidthPx * (rw / 100));
  }
  const raw = Math.min(fitX, fitY);
  if (!Number.isFinite(raw)) return undefined;
  return round1(clamp(raw, minScale, maxScale));
}

/**
 * PanoramaUV 焦点とズーム帯からカメラを算出する単一エンジン。
 *
 * - 入力 `targetUV`: PanoramaUV
 * - 出力 `panXContent` / `panYContent`: ContentPx（scale 前）
 * - 出力 `panX` / `panY`: ScreenPx（ZoomLayer translate 用 = ContentPx × scale 後にクランプ）
 * - 出力 `scale`: ズーム倍率
 *
 * @param {object} params
 * @param {object} params.layout
 * @param {object} params.stripRange ContentPx 空間の帯寸法
 * @param {{ u: number, v: number }} params.targetUV PanoramaUV
 * @param {{ w?: number, h?: number }} [params.rectUV] 全巻幅・帯高さに対する比率
 * @param {number} params.viewportWidth ScreenPx
 * @param {number} params.viewportHeight ScreenPx
 * @param {number} [params.explicitScale]
 * @param {number} [params.minScale]
 * @param {number} [params.maxScale]
 * @param {number} [params.totalPanoramaWidthPx] fitScale 用（ContentPx 全幅）
 * @param {{ w?: number, h?: number }} [params.rectPercent] rectUV の代わりに % 指定（高さ=スライス%）
 */
export function computeCameraForUV({
  layout,
  stripRange,
  targetUV,
  rectUV,
  rectPercent,
  viewportWidth,
  viewportHeight,
  explicitScale,
  minScale = DEFAULT_MIN_FIT_SCALE,
  maxScale = DEFAULT_MAX_FIT_SCALE,
  totalPanoramaWidthPx,
}) {
  const u = targetUV?.u;
  const v = targetUV?.v;
  const stripW = stripRange?.stripWidthPx ?? 0;
  const stripH = stripRange?.stripHeightPx ?? viewportHeight;

  let scale = isFiniteNumber(explicitScale) ? explicitScale : minScale;

  const rhPct =
    rectPercent?.h ??
    (rectUV?.h != null ? rectUV.h * 100 : undefined);
  const rwPct =
    rectPercent?.w ??
    (rectUV?.w != null ? rectUV.w * 100 : undefined);

  const fit = computeFitScaleFromRectPercent(
    rwPct,
    rhPct,
    viewportWidth,
    viewportHeight,
    totalPanoramaWidthPx,
    { minScale, maxScale }
  );
  if (!isFiniteNumber(explicitScale) && typeof fit === "number") {
    scale = fit;
  }

  scale = clamp(scale, minScale, maxScale);

  const panXContent = computeContentPanXFromU(
    isFiniteNumber(u) ? u : 0.5,
    stripRange
  );
  const panYContent = computeContentPanYFromV(
    isFiniteNumber(v) ? v : 0.5,
    stripH
  );

  const panXScreen = panXContent * scale;
  const panYScreen = panYContent * scale;

  const clamped = clampPanPx(
    panXScreen,
    panYScreen,
    stripW,
    stripH,
    viewportWidth,
    viewportHeight,
    scale
  );

  const camera = {
    panX: clamped.panX,
    panY: clamped.panY,
    scale: round2(scale),
    panXContent: round2(panXContent),
    panYContent: round2(panYContent),
    fitScale: fit,
  };
  logDebug("QUIZ_COORD_JUMP", {
    phase: "computeCameraForUV",
    targetUV: { u, v },
    rectPercent: { w: rwPct, h: rhPct },
    rectUV,
    viewportWidth,
    viewportHeight,
    explicitScale,
    stripRange,
    camera,
    scrollLeftEquivalent: panXContent,
  });
  return camera;
}

/**
 * クリック着地点をステージ中央へ寄せるための pan 調整（useEmakiZoomPan.applyScaleCenteringFocus）。
 * 入出力 pan: ScreenPx。
 */
export function panDeltaToCenterClientFocus(panX, panY, focusClientX, focusClientY, stageCenterX, stageCenterY) {
  return {
    panX: panX + (stageCenterX - focusClientX),
    panY: panY + (stageCenterY - focusClientY),
  };
}

/**
 * カーソル固定ズーム時の pan 再計算（useEmakiZoomPan.applyScaleAtPoint の純粋版）。
 * 入出力 pan: ScreenPx。
 */
export function computePanForScaleAtClientPoint({
  prevPanX,
  prevPanY,
  prevScale,
  nextScale,
  focusClientX,
  focusClientY,
  originClientX,
  originClientY,
}) {
  const ps = prevScale > 0 ? prevScale : 1;
  const fx = focusClientX - originClientX;
  const fy = focusClientY - originClientY;
  const nextX = fx - ((fx - prevPanX) / ps) * nextScale;
  const nextY = fy - ((fy - prevPanY) / ps) * nextScale;
  return { panX: nextX, panY: nextY };
}
