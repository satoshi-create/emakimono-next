/**
 * emakiCameraEngine — 絵巻ビューア共通の正規化パノラマ UV とカメラ（pan / scale）純粋計算。
 * DOM・React・副作用なし。ZoomLayer の translate(pan) scale(s)（origin: center center）と同一前提。
 *
 * --- 本エンジンで扱う 4 つの座標系（混同防止の正本） ---
 *
 * 1. **PanoramaUV** (`u`, `v` ∈ `[0, 1]`)
 *    絵巻全体の物理左端 `u=0` 〜 物理右端 `u=1`、上端 `v=0` 〜 下端 `v=1` の正規化座標。
 *    RTL 閲覧でも `u`/`v` の向きは反転しない統一基準。既存 JSON の横位置 % はアダプタ経由で UV へ写像する。
 *
 * 2. **ContentPx** (`panXContent`, `panYContent`, ストリップ内 `contentX`/`contentY`)
 *    ズーム `scale` を掛ける**前**のストリップ論理ピクセル座標。
 *    `ZoomLayer` の transform 入力のうち translate の「コンテンツ側」相当、`openZoom` / `computeContentPanXFromU` の戻り値。
 *
 * 3. **ScreenPx** (`panXScreen`, `panYScreen`; `computeCameraForUV` の `panX`/`panY`)
 *    `scale` 適用**後**のビューポート物理ピクセル移動量。関係: `ScreenPx ≈ ContentPx * scale`（origin: center center）。
 *    `clampPanPx` の入出力 pan は ScreenPx。
 *
 * 4. **ScrollLeftPx** (`scrollLeft`)
 *    通常ビューア（`.scrollbar`）の横スクロール位置（本ファイルは値を算出しないが、UV ジャンプ検証ログ等で参照）。
 *    LTR: `0` 〜 `+(scrollWidth - clientWidth)` / RTL: `-(scrollWidth - clientWidth)` 〜 `0`。
 */

const DEBUG_QUIZ_JUMP_VERIFY = false;

function logJumpVerify(tag, payload) {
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

// =============================================================================
// 0. 定数・型契約（座標系はファイル冒頭の 4 系を正本とする）
// =============================================================================

/** @typedef {"rtl" | "ltr"} ReadingDirection */

/**
 * @typedef {object} PanoramaSliceLayout
 * @property {number} emakiIndex emakis 配列上の index
 * @property {number} imageSliceIndex cat===image の通し番号（0..）
 * @property {number} uStart 正規化 u（このスライス論理左端・巻全体基準）
 * @property {number} uEnd 正規化 u（論理右端、開区間の上限）
 * @property {number} leftPct パノラマ横位置 0〜100（既存 JSON 互換）
 * @property {number} spanPct パノラマ上の幅 %
 * @property {number} widthRatio 論理幅 / 全幅
 */

/**
 * @typedef {object} PanoramaLayout
 * @property {ReadingDirection} readingDirection
 * @property {PanoramaSliceLayout[]} slices
 * @property {number} totalLogicalWidth 幅比の合計（px 未指定時の単位長）
 */

/**
 * @typedef {object} NormalizedUV
 * @property {number} u PanoramaUV: 物理左 0 〜 物理右 1
 * @property {number} v PanoramaUV: 上 0 〜 下 1
 * @property {{ u: number, v: number, w?: number, h?: number } | undefined} [rectUV]
 */

/**
 * @typedef {object} StripRangeSpec
 * @property {number} stripWidthPx ズーム帯のコンテンツ幅（px）
 * @property {number} stripHeightPx ズーム帯のコンテンツ高（px）
 * @property {number} [uStripStart] 帯がカバーするパノラマ u 下端（省略時 0）
 * @property {number} [uStripEnd] 帯がカバーするパノラマ u 上端（省略時 1）
 */

const DEFAULT_MIN_FIT_SCALE = 1.2;
const DEFAULT_MAX_FIT_SCALE = 5.5;
const VIEWPORT_MARGIN_RATIO = 0.8;

const DEBUG_QUIZ_COORD = false;
function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  const flatArgs = args.map((a) =>
    typeof a === "object" && a !== null ? JSON.stringify(a) : a
  );
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...flatArgs);
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function isFiniteNumber(n) {
  return typeof n === "number" && Number.isFinite(n);
}

export function round1(v) {
  return Math.round(v * 10) / 10;
}

export function round2(v) {
  return Math.round(v * 100) / 100;
}

function normalizeReadingDirection(rd) {
  return rd === "ltr" ? "ltr" : "rtl";
}

function sliceSourceWidth(item) {
  if (!item || typeof item !== "object") return 0;
  const sw = Number(item.srcWidth);
  if (Number.isFinite(sw) && sw > 0) return sw;
  const w = Number(item.width);
  if (Number.isFinite(w) && w > 0) return w;
  return item.src || item.cat === "image" ? 1 : 0;
}

function isImageSlice(item) {
  if (!item) return false;
  if (item.cat === "ekotoba" && !item.src) return false;
  if (item.cat === "image") return true;
  return Boolean(item.src) && item.cat !== "ekotoba";
}

// =============================================================================
// 1. レイアウト構築
// =============================================================================

/**
 * emakis から全巻パノラマ UV レイアウトを構築する。
 * 出力スライスの `uStart`/`uEnd` は PanoramaUV（物理左→右の累積幅比）。
 * `leftPct`/`spanPct` は既存 spots JSON 互換の保存用 %（ReadingDirection に依存）。
 *
 * @param {Array<object>} emakis
 * @param {ReadingDirection} [readingDirection]
 * @returns {PanoramaLayout}
 */
export function buildPanoramaLayout(emakis, readingDirection = "rtl") {
  const rd = normalizeReadingDirection(readingDirection);
  const list = Array.isArray(emakis) ? emakis : [];
  const imageEntries = [];
  list.forEach((item, emakiIndex) => {
    if (isImageSlice(item)) {
      imageEntries.push({ emakiIndex, width: sliceSourceWidth(item) });
    }
  });

  const total =
    imageEntries.reduce((s, e) => s + (e.width > 0 ? e.width : 0), 0) || 1;
  const slices = [];
  let accPct = 0;
  let accU = 0;
  let imageSliceIndex = 0;

  for (const entry of imageEntries) {
    const spanPct = (entry.width / total) * 100;
    const widthRatio = entry.width / total;
    const uSpan = widthRatio;
    const uStart = accU;
    const uEnd = accU + uSpan;
    const leftPct = rd === "ltr" ? accPct : 100 - accPct - spanPct;

    slices.push({
      emakiIndex: entry.emakiIndex,
      imageSliceIndex,
      uStart,
      uEnd,
      leftPct: round2(leftPct),
      spanPct: round2(spanPct),
      widthRatio,
    });

    accPct += spanPct;
    accU += uSpan;
    imageSliceIndex += 1;
  }

  return { readingDirection: rd, slices, totalLogicalWidth: total };
}

/**
 * PanoramaUV `u` から含有スライスを探す（`uEnd` は最終スライスのみ閉区間）。
 * @param {PanoramaLayout} layout
 * @param {number} u PanoramaUV
 */
export function findSliceByPanoramaU(layout, u) {
  if (!layout?.slices?.length || !isFiniteNumber(u)) return null;
  const uu = clamp(u, 0, 1);
  const last = layout.slices.length - 1;
  for (let i = 0; i < layout.slices.length; i += 1) {
    const s = layout.slices[i];
    const isLast = i === last;
    if ((uu >= s.uStart && uu < s.uEnd) || (isLast && uu >= s.uStart)) {
      return s;
    }
  }
  return layout.slices[last] ?? null;
}

/** emakis index からレイアウトスライスを取得 */
export function findSliceByEmakiIndex(layout, emakiIndex) {
  if (!layout?.slices) return null;
  return (
    layout.slices.find((s) => s.emakiIndex === emakiIndex) ??
    null
  );
}

// =============================================================================
// 2. UV・パーセント変換
// =============================================================================

/**
 * パノラマ横位置 %（0..100, 既存 spots JSON）→ PanoramaUV `u`。
 * 入力は保存形式の %（ReadingDirection により x の意味が異なる）。出力は統一 PanoramaUV。
 */
export function panoramaPercentXToU(xPercent, readingDirection = "rtl") {
  const x = clamp(Number(xPercent) || 0, 0, 100);
  const rd = normalizeReadingDirection(readingDirection);
  return rd === "ltr" ? x / 100 : (100 - x) / 100;
}

/**
 * PanoramaUV `u` → パノラマ横位置 %（保存形式への逆写像）。
 * @param {number} u PanoramaUV
 */
export function panoramaUToPercentX(u, readingDirection = "rtl") {
  const uu = clamp(Number(u) || 0, 0, 1);
  const rd = normalizeReadingDirection(readingDirection);
  const x = rd === "ltr" ? uu * 100 : 100 - uu * 100;
  return round2(x);
}

/**
 * パノラマ % 座標 → PanoramaUV。
 * @param {{ x?: number, y?: number, rect?: { w?: number, h?: number } }} input パノラマ %（spots JSON 系）
 * @param {ReadingDirection} [readingDirection]
 * @returns {NormalizedUV} PanoramaUV（`u`,`v`）+ 任意 `rectUV`（全巻幅比）
 */
export function panoramaPercentToUV(input, readingDirection = "rtl") {
  const rd = normalizeReadingDirection(readingDirection);
  const x = Number(input?.x);
  const y = Number(input?.y);
  const u = panoramaPercentXToU(isFiniteNumber(x) ? x : 50, rd);
  const v = clamp(isFiniteNumber(y) ? y / 100 : 0.5, 0, 1);
  const rect = input?.rect;
  let rectUV;
  if (rect && (isFiniteNumber(rect.w) || isFiniteNumber(rect.h))) {
    rectUV = {
      w: isFiniteNumber(rect.w) ? rect.w / 100 : undefined,
      h: isFiniteNumber(rect.h) ? rect.h / 100 : undefined,
    };
  }
  const result = { u: round4(u), v: round4(v), rectUV };
  logJumpVerify("QUIZ_JUMP_VERIFY", {
    phase: "panoramaPercentToUV",
    input: { x: isFiniteNumber(x) ? x : null, y: isFiniteNumber(y) ? y : null, readingDirection: rd },
    output: result,
  });
  return result;
}

/**
 * スライスローカル % → PanoramaUV。
 * @param {PanoramaLayout} layout
 * @param {{ sliceIndex?: number, emakiIndex?: number, x?: number, y?: number, rect?: { w?: number, h?: number } }} input スライス内 %
 * @returns {NormalizedUV | null} PanoramaUV
 */
export function slicePercentToPanoramaUV(layout, input) {
  if (!layout) return null;
  const idx =
    Number.isInteger(input?.sliceIndex) ? input.sliceIndex : input?.emakiIndex;
  const slice = findSliceByEmakiIndex(layout, idx);
  if (!slice) return null;

  const lx = clamp(isFiniteNumber(input?.x) ? input.x : 50, 0, 100);
  const ly = clamp(isFiniteNumber(input?.y) ? input.y : 50, 0, 100);
  const panoX = slice.leftPct + (lx / 100) * slice.spanPct;
  const u = panoramaPercentXToU(panoX, layout.readingDirection);
  const v = ly / 100;

  const rect = input?.rect;
  let rectUV;
  if (rect) {
    rectUV = {
      w: isFiniteNumber(rect.w)
        ? (rect.w / 100) * slice.widthRatio
        : undefined,
      h: isFiniteNumber(rect.h) ? rect.h / 100 : undefined,
    };
  }

  return { u: round4(u), v: round4(v), rectUV };
}

/**
 * パノラマ UV → スライスローカル %（resolvePanoramaCoordToSlice と同等の分割）
 * @param {PanoramaLayout} layout
 * @param {{ u: number, v?: number, rectUV?: { w?: number, h?: number } }} uv
 * @returns {{ emakiIndex: number, imageSliceIndex: number, localX: number, localY: number, panoramaX: number, panoramaY: number, rect?: { w: number, h: number } } | null}
 */
export function panoramaUVToSlicePercent(layout, uv) {
  if (!layout || !isFiniteNumber(uv?.u)) return null;
  const slice = findSliceByPanoramaU(layout, uv.u);
  if (!slice) return null;

  const panoX = panoramaUToPercentX(uv.u, layout.readingDirection);
  const span = slice.spanPct > 0 ? slice.spanPct : 0.001;
  const offsetFromSliceLeft = panoX - slice.leftPct;
  const localX = clamp(round1((offsetFromSliceLeft / span) * 100), 0, 100);
  const localY = clamp(
    round2(isFiniteNumber(uv.v) ? uv.v * 100 : 50),
    0,
    100
  );

  let rect;
  if (uv.rectUV && slice.widthRatio > 0) {
    const rw = uv.rectUV.w;
    const rh = uv.rectUV.h;
    if (isFiniteNumber(rw)) {
      rect = {
        w: round1((rw / slice.widthRatio) * 100),
        h: isFiniteNumber(rh) ? round1(rh * 100) : undefined,
      };
    }
  }

  return {
    emakiIndex: slice.emakiIndex,
    imageSliceIndex: slice.imageSliceIndex,
    localX,
    localY,
    panoramaX: panoX,
    panoramaY: localY,
    ...(rect ? { rect } : {}),
  };
}

/** スライス中心 X%（0=左端, 100=右端）→ handleToId 用 offsetPercent（0=右端, 100=左端） */
export function scrollOffsetPercentFromCenterX(centerX, readingDirection = "rtl") {
  const cx = round1(clamp(Number(centerX) || 0, 0, 100));
  return normalizeReadingDirection(readingDirection) === "ltr" ? cx : round1(100 - cx);
}

/**
 * パノラマ % 座標 → 対象スライス（emakis index）内ローカル % + offsetPercent。
 * クイズ・スポット双方の深リンク／保存変換が参照する単一 SSOT。
 * @param {Array<object>} emakis
 * @param {number} panoramaX パノラマ横位置 0..100
 * @param {number} panoramaY パノラマ縦位置 0..100
 * @param {ReadingDirection} [readingDirection]
 * @param {{ w?: number, h?: number }} [rect] パノラマ幅比 % の矩形（任意）
 */
export function resolvePanoramaCoordToSlice(
  emakis,
  panoramaX,
  panoramaY,
  readingDirection = "rtl",
  rect = null,
) {
  const list = Array.isArray(emakis) ? emakis : [];
  if (!isFiniteNumber(panoramaX) || !isFiniteNumber(panoramaY)) return null;
  const rd = normalizeReadingDirection(readingDirection);
  const layout = buildPanoramaLayout(list, rd);
  if (!layout.slices.length) return null;
  const input = { x: clamp(panoramaX, 0, 100), y: panoramaY };
  if (rect && (isFiniteNumber(rect.w) || isFiniteNumber(rect.h))) input.rect = rect;
  const uv = panoramaPercentToUV(input, rd);
  const split = panoramaUVToSlicePercent(layout, uv);
  if (!split) return null;
  const slice =
    layout.slices.find((s) => s.emakiIndex === split.emakiIndex) ?? null;
  const emaki = list[split.emakiIndex];
  const navLinkId =
    typeof emaki?.linkId === "number" ? emaki.linkId : split.emakiIndex;
  return {
    sliceIndex: split.emakiIndex,
    emakisIndex: split.emakiIndex,
    imageSliceIndex: split.imageSliceIndex,
    linkId: `scene-${split.emakiIndex}`,
    navLinkId,
    centerX: split.localX,
    centerY: split.localY,
    localX: split.localX,
    localY: split.localY,
    offsetPercent: scrollOffsetPercentFromCenterX(split.localX, rd),
    ...(split.rect ? { rect: split.rect } : {}),
    ...(slice ? { leftPct: slice.leftPct, spanPct: slice.spanPct } : {}),
  };
}

/** emaki index の stripBounds（leftPct / spanPct）をレイアウトから取得 */
export function getSliceStripBounds(layout, emakiIndex) {
  const slice = findSliceByEmakiIndex(layout, emakiIndex);
  if (!slice) return null;
  return { leftPct: slice.leftPct, spanPct: slice.spanPct };
}

/**
 * スライスローカル % + stripBounds → パノラマ保存 %（unmapStripCoordToPanorama と同一）
 * @param {number} localX
 * @param {{ leftPct: number, spanPct: number }} stripBounds
 * @param {number} [rectW]
 */
export function stripLocalPercentToPanoramaPercent(localX, stripBounds, rectW) {
  if (!stripBounds || !Number.isFinite(stripBounds.spanPct)) {
    return { x: localX, w: rectW };
  }
  const { leftPct, spanPct } = stripBounds;
  const fullX = leftPct + (localX / 100) * spanPct;
  const fullW = Number.isFinite(rectW) ? (rectW / 100) * spanPct : rectW;
  return {
    x: round1(Math.max(0, Math.min(100, fullX))),
    w: Number.isFinite(fullW)
      ? Math.max(0.5, Math.min(100, round1(fullW)))
      : fullW,
  };
}

/**
 * パノラマ % + stripBounds → スライスローカル %（rect.w は span 比で縮尺）
 * @returns {{ localX: number, localY: number, rect?: { w: number, h?: number } } | null}
 */
export function panoramaPercentToStripLocalWithBounds(
  panoramaX,
  panoramaY,
  stripBounds,
  rect,
) {
  if (
    !stripBounds ||
    !Number.isFinite(stripBounds.spanPct) ||
    !Number.isFinite(stripBounds.leftPct) ||
    !Number.isFinite(panoramaX)
  ) {
    return null;
  }
  const spanPct = stripBounds.spanPct > 0 ? stripBounds.spanPct : 0.001;
  const stripX = ((panoramaX - stripBounds.leftPct) / spanPct) * 100;
  const localY = round2(clamp(panoramaY, 0, 100));
  const localX = round2(stripX);
  let outRect;
  if (rect != null && Number.isFinite(rect.w)) {
    outRect = {
      ...rect,
      w: round2((rect.w / spanPct) * 100),
    };
  }
  return { localX, localY, ...(outRect ? { rect: outRect } : {}) };
}

/**
 * 全巻ストリップ編集レイヤ % → パノラマ保存 %（RTL 全幅では 100−x）
 */
export function stripLayerPercentToPanoramaPercent(
  stripX,
  stripY,
  readingDirection = "rtl",
  { isFullWidthPanorama = true } = {},
) {
  const rd = normalizeReadingDirection(readingDirection);
  const sx = Number.isFinite(stripX) ? stripX : 50;
  const sy = Number.isFinite(stripY) ? stripY : 50;
  const panoX =
    isFullWidthPanorama && rd !== "ltr" ? 100 - sx : sx;
  return { x: round2(panoX), y: round2(sy) };
}

/** パノラマ x が stripBounds 水平レンジ内か */
export function panoramaXInStripBounds(
  panoramaX,
  stripBounds,
  { includeRightEdge = false } = {},
) {
  if (
    !stripBounds ||
    !Number.isFinite(stripBounds.spanPct) ||
    !Number.isFinite(stripBounds.leftPct) ||
    !Number.isFinite(panoramaX)
  ) {
    return false;
  }
  const leftPct = stripBounds.leftPct;
  const rightPct = leftPct + stripBounds.spanPct;
  if (includeRightEdge) {
    return panoramaX >= leftPct && panoramaX <= rightPct;
  }
  return panoramaX >= leftPct && panoramaX < rightPct;
}

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

// =============================================================================
// 3. パン・スケール・クランプ計算
// =============================================================================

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
 * @param {PanoramaLayout} params.layout
 * @param {StripRangeSpec} params.stripRange ContentPx 空間の帯寸法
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
 * ステージ client 座標 → ズーム帯ローカル ContentPx（左上原点）。
 * 入力 `panX`/`panY`: ScreenPx。ZoomLayer: ステージ中心 + translate(pan) scale(s), origin 要素中心。
 *
 * @returns {{ x: number, y: number }} ContentPx（ストリップ内）
 */
export function viewportClientToStripContentPx({
  clientX,
  clientY,
  stageLeft,
  stageTop,
  stageWidth,
  stageHeight,
  stripWidthPx,
  stripHeightPx,
  panX,
  panY,
  scale,
}) {
  if (!(scale > 0) || !(stripWidthPx > 0)) {
    return { x: stripWidthPx / 2, y: stripHeightPx / 2 };
  }
  const cx = stageLeft + stageWidth / 2;
  const cy = stageTop + stageHeight / 2;
  const dx = (clientX - cx - panX) / scale + stripWidthPx / 2;
  const dy = (clientY - cy - panY) / scale + stripHeightPx / 2;
  return {
    x: clamp(dx, 0, stripWidthPx),
    y: clamp(dy, 0, stripHeightPx),
  };
}

/**
 * ContentPx（ストリップ内）→ PanoramaUV。
 */
export function stripContentPxToPanoramaUV(
  contentX,
  contentY,
  stripRange,
  stripHeightPx
) {
  const {
    stripWidthPx,
    uStripStart = 0,
    uStripEnd = 1,
  } = stripRange || {};
  const span = Math.max(1e-6, uStripEnd - uStripStart);
  const t = stripWidthPx > 0 ? clamp(contentX, 0, stripWidthPx) / stripWidthPx : 0.5;
  const u = uStripStart + t * span;
  const v = stripHeightPx > 0 ? clamp(contentY, 0, stripHeightPx) / stripHeightPx : 0.5;
  return { u: round4(u), v: round4(v) };
}

/**
 * client 座標 → PanoramaUV（カメラ ScreenPx + scale が既知のとき）。
 */
export function viewportClientToPanoramaUV(params) {
  const { x, y } = viewportClientToStripContentPx(params);
  return stripContentPxToPanoramaUV(
    x,
    y,
    {
      stripWidthPx: params.stripWidthPx,
      uStripStart: params.uStripStart,
      uStripEnd: params.uStripEnd,
    },
    params.stripHeightPx
  );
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