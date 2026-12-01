import {
  quizPlacementStripToPanorama,
  resolveImageSliceStripBounds,
} from "./spotEditGeometry";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_SPOT_EDIT_SAVE= false;
const DEBUG_COORD_SYNC = false;

function logDebug(tag, ...args) {
  if (!DEBUG_SPOT_EDIT_SAVE) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

function logCoordSync(tag, ...args) {
  if (!DEBUG_COORD_SYNC) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

const DEBUG_QUIZ_COORD = false;
function logQuizCoordDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

function sampleScrollContainerMetrics() {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(".scrollbar");
  if (!el) return null;
  const zoomLayer = el
    .closest("[data-viewer-mode]")
    ?.querySelector("[data-zoom-scale]");
  return {
    clientWidth: el.clientWidth,
    scrollWidth: el.scrollWidth,
    scrollLeft: el.scrollLeft,
    zoom: zoomLayer ? Number(zoomLayer.getAttribute("data-zoom-scale")) : null,
  };
}

/** 編集ストアキー用 — ハイフン/アンダースコア表記ゆれを吸収 */
export function normalizeEditSlug(slug) {
  return String(slug || "")
    .trim()
    .replace(/-/g, "_");
}

function normalizeStoreSlug(slug) {
  return normalizeEditSlug(slug);
}

// =============================================================================
// 1. モジュールスコープ共有ストア（slug 単位の編集差分・新規スポット・スライス配置）
//    SpotPins 複数インスタンス間で pending / 配置モードを同期するため Map / Set で保持
// =============================================================================

/** @type {Map<string, Map<string, object>>} */
const pendingUpdatesBySlug = new Map();

/** 保存 API 成功後の最新 target（リロード前の Props 上書き用）。値 null は target 削除済み */
/** @type {Map<string, Map<string, object|null>>} */
const savedQuizTargetsBySlug = new Map();

/** @type {Map<string, Array<{ spotId: string, sliceIndex?: number, sliceImageName: string, name: string, nameen: string, description?: string, x: number, y: number, rect: { w: number, h: number }, badgePos: object|null, isNew: true }>>} */
const addedSpotsBySlug = new Map();

/** @type {Map<string, Map<number, string[]>>} */
const sliceSpotIdsBySlug = new Map();

const pendingListeners = new Set();
const discardListeners = new Set();
const saveSuccessListeners = new Set();
const placeModeListeners = new Set();
const editModeTypeListeners = new Set();

let placeModeEnabled = false;
/** @type {"spot" | "quiz"} */
let editModeType = "spot";

/** @type {{ x: number, y: number, layer: string, at: number } | null} */
let lastPlaceClick = null;
const placeClickListeners = new Set();

/** 一括保存バーの単一ホスト（開発 editSpots / editQuiz 時に1コンポーネントのみ表示） */
const editBarHostRef = { taken: false };

// =============================================================================
// 2. 内部通知（購読者へ再描画を促す）
// =============================================================================

const notifyPending = () => {
  pendingListeners.forEach((fn) => {
    fn();
  });
};

const notifyPlaceMode = () => {
  placeModeListeners.forEach((fn) => {
    fn();
  });
};

const notifyEditModeType = () => {
  editModeTypeListeners.forEach((fn) => {
    fn();
  });
};

// =============================================================================
// 3. 購読 API — React 側は useEffect で登録・解除する
// =============================================================================

/** pending 件数・内容の変更を購読 */
export function subscribePendingUpdates(listener) {
  pendingListeners.add(listener);
  return () => pendingListeners.delete(listener);
}

/** 配置モード on/off を購読 */
export function subscribePlaceMode(listener) {
  placeModeListeners.add(listener);
  return () => placeModeListeners.delete(listener);
}

/** 編集種別（spot | quiz）を購読 */
export function subscribeEditModeType(listener) {
  editModeTypeListeners.add(listener);
  return () => editModeTypeListeners.delete(listener);
}

/** 破棄（discard）実行を購読 — 引数は slug */
export function subscribeDiscard(listener) {
  discardListeners.add(listener);
  return () => discardListeners.delete(listener);
}

/** API 保存成功を購読 — (slug, spotIds[]) */
export function subscribeSaveSuccess(listener) {
  saveSuccessListeners.add(listener);
  return () => saveSuccessListeners.delete(listener);
}

function notifySaveSuccess(slug, spotIds) {
  saveSuccessListeners.forEach((fn) => {
    fn(slug, spotIds);
  });
}

/** 保存成功時: dragOverrides 通知のあと pending をクリア */
export function commitSaveSuccessForSlug(slug, spotIds) {
  const key = normalizeStoreSlug(slug);
  if (!key) return;
  notifySaveSuccess(
    key,
    Array.isArray(spotIds) ? spotIds : [...(spotIds || [])],
  );
  clearPendingForSlug(key);
}

// =============================================================================
// 4. 読み取り API — 表示・バリデーション用
// =============================================================================

/** slug に紐づく未保存パッチ Map（spotId → merged patch）。無ければ undefined */
export function getPendingUpdatesForSlug(slug) {
  const key = normalizeStoreSlug(slug);
  if (!key) return undefined;
  return pendingUpdatesBySlug.get(key);
}

/** 編集セッションで追加した新規スポット一覧 */
export function getAddedSpotsForSlug(slug) {
  const key = normalizeStoreSlug(slug);
  if (!key) return [];
  return addedSpotsBySlug.get(key) || [];
}

/** マスター JSON と追加スポットから、既に配置済みの spotId 集合を得る */
export function getPlacedSpotIdsForSlug(slug) {
  const key = normalizeStoreSlug(slug);
  const ids = new Set();
  const bySlice = sliceSpotIdsBySlug.get(key);
  if (bySlice) {
    bySlice.forEach((list) => list.forEach((id) => ids.add(id)));
  }
  (addedSpotsBySlug.get(key) || []).forEach((a) => ids.add(a.spotId));
  return ids;
}

/** マスター行が alias 含めいずれかの ID で既配置か */
export function isMasterSpotPlaced(master, placedIds) {
  const keys = [master.masterId, ...(master.aliasSpotIds || [])];
  return keys.some((id) => placedIds.has(id));
}

/** スライスごとの既存 spotId 一覧をストアへ登録（マウント時のシード） */
export function registerSliceSpotIds(slug, sliceIndex, spotIds) {
  const key = normalizeStoreSlug(slug);
  if (!key || !Number.isInteger(sliceIndex)) return;
  let bySlice = sliceSpotIdsBySlug.get(key);
  if (!bySlice) {
    bySlice = new Map();
    sliceSpotIdsBySlug.set(key, bySlice);
  }
  bySlice.set(sliceIndex, Array.isArray(spotIds) ? spotIds : []);
}

// =============================================================================
// 5. 配置モード・編集バーホスト
// =============================================================================

export function setPlaceModeEnabled(next) {
  placeModeEnabled = Boolean(next);
  notifyPlaceMode();
}

export function getPlaceModeEnabled() {
  return placeModeEnabled;
}

/** 編集セッション開始時 — 配置クリックを既定 ON（ピッカー中のみ一時停止） */
export function ensurePlaceModeOnEditEnter() {
  if (!placeModeEnabled) {
    setPlaceModeEnabled(true);
  }
}

export function reportPlaceClick({ x, y, layer }) {
  lastPlaceClick = {
    x,
    y,
    layer: String(layer || "unknown"),
    at: Date.now(),
  };
  placeClickListeners.forEach((fn) => {
    fn();
  });
}

export function getLastPlaceClick() {
  return lastPlaceClick;
}

export function subscribePlaceClick(listener) {
  placeClickListeners.add(listener);
  return () => placeClickListeners.delete(listener);
}

export function getEditModeType() {
  return editModeType;
}

export function setEditModeType(next) {
  const v = next === "quiz" ? "quiz" : "spot";
  if (v === editModeType) return;
  editModeType = v;
  notifyEditModeType();
}

/** @deprecated 互換用 — editModeType === "quiz" */
export function getQuizOnlyEdit() {
  return editModeType === "quiz";
}

/** @deprecated */
export function subscribeQuizOnly(listener) {
  return subscribeEditModeType(listener);
}

/** @deprecated */
export function toggleQuizOnlyEdit() {
  setEditModeType(editModeType === "quiz" ? "spot" : "quiz");
}

/** 保存バー表示権を取得。既に他が保持していれば false */
export function claimEditBarHost() {
  if (editBarHostRef.taken) return false;
  editBarHostRef.taken = true;
  ensurePlaceModeOnEditEnter();
  return true;
}

export function releaseEditBarHost() {
  editBarHostRef.taken = false;
}

// =============================================================================
// 6. pending マージ・新規スポット登録・クリア・破棄
// =============================================================================

export function mergePendingUpdate(slug, spotId, patch) {
  const key = normalizeStoreSlug(slug);
  if (!key || !spotId) return;
  const { stripBounds: _ignored, ...cleanPatch } = patch;
  let bySpot = pendingUpdatesBySlug.get(key);
  if (!bySpot) {
    bySpot = new Map();
    pendingUpdatesBySlug.set(key, bySpot);
  }
  const prev = bySpot.get(spotId) || {};
  const merged = { spotId, ...prev, ...cleanPatch };
  const preserveKeys = [
    "isNew",
    "sliceImageName",
    "sliceIndex",
    "name",
    "nameen",
    "description",
  ];
  preserveKeys.forEach((key) => {
    if (!(key in cleanPatch) && key in prev) merged[key] = prev[key];
  });
  bySpot.set(spotId, merged);
  logDebug("STORE:mergePending", {
    slug,
    spotId,
    patch: cleanPatch,
    after: merged,
  });
  const isQuizPending =
    String(spotId).startsWith("quiz_target_") ||
    typeof cleanPatch.quizQuestionId === "string";
  if (isQuizPending) {
    const qid =
      cleanPatch.quizQuestionId ||
      String(spotId).replace(/^quiz_target_/, "");
    logQuizCoordDebug("QUIZ_COORD_SAVE", {
      questionId: qid,
      slug: key,
      rawRect: cleanPatch.rect ?? prev.rect ?? null,
      rawPointer:
        Number.isFinite(cleanPatch.x) && Number.isFinite(cleanPatch.y)
          ? { x: cleanPatch.x, y: cleanPatch.y }
          : null,
      normalizedOrSavedTarget: merged.clearTarget
        ? { clearTarget: true }
        : {
            x: merged.x,
            y: merged.y,
            ...(merged.rect
              ? { w: merged.rect.w, h: merged.rect.h }
              : {}),
            ...(Number.isFinite(merged.scale) ? { scale: merged.scale } : {}),
            ...(Number.isInteger(merged.sliceIndex)
              ? { sliceIndex: merged.sliceIndex }
              : {}),
          },
      naturalOrScrollSize: sampleScrollContainerMetrics(),
      source: "spotPinsEditStore.mergePendingUpdate",
    });
  }
  notifyPending();
}

export function clearPendingForSlug(slug) {
  const key = normalizeStoreSlug(slug);
  if (key) pendingUpdatesBySlug.delete(key);
  notifyPending();
}

export function registerNewSpot(
  slug,
  {
    spotId,
    sliceIndex,
    sliceImageName,
    name,
    nameen,
    description = "",
    x = 50,
    y = 50,
    isPanorama = false,
    imageSliceCount,
  },
) {
  const key = normalizeStoreSlug(slug);
  if (!key || !spotId || !sliceImageName) return;
  const sliceCount = Math.max(Number(imageSliceCount) || 1, 1);
  const initialRect =
    isPanorama === true || sliceCount > 1
      ? {
          w: Math.max(
            1.5,
            Number(((100 / sliceCount) * 0.6).toFixed(2)),
          ),
          h: 10,
        }
      : { w: 20, h: 10 };
  const entry = {
    spotId,
    ...(Number.isInteger(sliceIndex) ? { sliceIndex } : {}),
    sliceImageName,
    name,
    nameen,
    ...(description ? { description } : {}),
    x,
    y,
    rect: initialRect,
    badgePos: null,
    isNew: true,
    ...(isPanorama ? { isPanorama: true } : {}),
  };
  let list = addedSpotsBySlug.get(key);
  if (!list) {
    list = [];
    addedSpotsBySlug.set(key, list);
  }
  list.push(entry);
  mergePendingUpdate(key, spotId, {
    ...(Number.isInteger(sliceIndex) ? { sliceIndex } : {}),
    sliceImageName,
    name,
    nameen,
    ...(description ? { description } : {}),
    x,
    y,
    rect: initialRect,
    isNew: true,
    ...(isPanorama ? { isPanorama: true } : {}),
  });
}

/** クイズ設問の target を未配置に戻す（保存時に JSON から target 削除） */
export function markQuizTargetCleared(slug, questionId) {
  const key = normalizeStoreSlug(slug);
  const qid = String(questionId || "").trim();
  if (!key || !qid) return;
  const spotId = `quiz_target_${qid}`;
  mergePendingUpdate(key, spotId, {
    quizQuestionId: qid,
    clearTarget: true,
  });
}

export function registerQuizTargetPlacement(
  slug,
  {
    questionId,
    name,
    x,
    y,
    sliceIndex,
    sliceImageName,
    isPanorama = false,
    imageSliceCount,
    rect,
    scale = 4.6,
    stripBounds,
    readingDirection = "rtl",
    emakis,
    inputIsStripLocalPercent = false,
  },
) {
  const key = normalizeStoreSlug(slug);
  const qid = String(questionId || "").trim();
  if (!key || !qid || !Number.isFinite(x) || !Number.isFinite(y)) return;
  const sliceCount = Math.max(Number(imageSliceCount) || 1, 1);
  const initialRect =
    rect ??
    (isPanorama === true || sliceCount > 1
      ? { w: 6, h: 12 }
      : { w: 20, h: 10 });
  let effectiveStripBounds = stripBounds;
  if (
    isPanorama !== true &&
    sliceCount > 1 &&
    Number.isInteger(sliceIndex) &&
    (!effectiveStripBounds?.spanPct ||
      !Number.isFinite(effectiveStripBounds.leftPct))
  ) {
    const computed = resolveImageSliceStripBounds(
      emakis,
      sliceIndex,
      readingDirection,
    );
    if (computed) effectiveStripBounds = computed;
  }
  const hasStripBounds =
    effectiveStripBounds?.spanPct &&
    Number.isFinite(effectiveStripBounds.leftPct);
  const coordsAreFullPanorama =
    isPanorama === true || inputIsStripLocalPercent !== true;
  const panoramaCoords = coordsAreFullPanorama
    ? {
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        rect: {
          w: Math.round((initialRect.w ?? 0) * 100) / 100,
          h: Math.round((initialRect.h ?? 0) * 100) / 100,
        },
      }
    : quizPlacementStripToPanorama(x, y, initialRect, {
        stripBounds: hasStripBounds ? effectiveStripBounds : undefined,
        isPanorama: isPanorama === true,
        readingDirection,
        inputIsStripLocalPercent: Boolean(inputIsStripLocalPercent),
      });
  logCoordSync("COORD_SAVE_CONVERT", {
    questionId: qid,
    sliceIndex,
    readingDirection,
    stripBounds: effectiveStripBounds
      ? {
          leftPct: effectiveStripBounds.leftPct,
          spanPct: effectiveStripBounds.spanPct,
        }
      : null,
    sliceLocal: { x, y, rect: initialRect },
    panoramaTarget: {
      x: panoramaCoords.x,
      y: panoramaCoords.y,
      rect: panoramaCoords.rect ?? initialRect,
    },
  });
  const spotId = `quiz_target_${qid}`;
  mergePendingUpdate(key, spotId, {
    quizQuestionId: qid,
    clearTarget: false,
    ...(name ? { name } : {}),
    x: panoramaCoords.x,
    y: panoramaCoords.y,
    rect: panoramaCoords.rect ?? initialRect,
    scale,
    hidden: true,
    ...(Number.isInteger(sliceIndex) ? { sliceIndex } : {}),
    ...(sliceImageName ? { sliceImageName } : {}),
    ...(isPanorama === true ? { isPanorama: true } : {}),
    ...(hasStripBounds && inputIsStripLocalPercent === true
      ? { stripBounds: effectiveStripBounds }
      : {}),
  });
  logQuizCoordDebug("QUIZ_COORD_SAVE", {
    questionId: qid,
    slug: key,
    rawRect: {
      sliceLocal: { x, y, rect: initialRect },
      stripBounds: hasStripBounds
        ? {
            leftPct: effectiveStripBounds.leftPct,
            spanPct: effectiveStripBounds.spanPct,
          }
        : null,
      inputIsStripLocalPercent,
    },
    normalizedOrSavedTarget: {
      x: panoramaCoords.x,
      y: panoramaCoords.y,
      ...(panoramaCoords.rect
        ? { w: panoramaCoords.rect.w, h: panoramaCoords.rect.h }
        : {}),
      scale,
      ...(Number.isInteger(sliceIndex) ? { sliceIndex } : {}),
    },
    naturalOrScrollSize: sampleScrollContainerMetrics(),
    source: "spotPinsEditStore.registerQuizTargetPlacement",
  });
}

/**
 * 開発中の未保存クイズ target（panorama 座標）。clearTarget 時は null、pending 無しは undefined。
 */
export function getPendingQuizTargetForQuestion(slug, questionId) {
  const key = normalizeStoreSlug(slug);
  const qid = String(questionId || "").trim();
  if (!key || !qid) return undefined;
  const bySpot = getPendingUpdatesForSlug(key);
  if (!bySpot) return undefined;
  const patch = bySpot.get(`quiz_target_${qid}`);
  if (!patch) return undefined;
  if (patch.clearTarget === true) return null;
  if (!Number.isFinite(patch.x) || !Number.isFinite(patch.y)) return undefined;
  return {
    x: patch.x,
    y: patch.y,
    ...(patch.rect?.w != null ? { w: patch.rect.w } : {}),
    ...(patch.rect?.h != null ? { h: patch.rect.h } : {}),
    ...(Number.isFinite(patch.scale) ? { scale: patch.scale } : {}),
  };
}

export function recordSavedQuizTarget(slug, questionId, target) {
  const key = normalizeStoreSlug(slug);
  const qid = String(questionId || "").trim();
  if (!key || !qid) return;
  let byQ = savedQuizTargetsBySlug.get(key);
  if (!byQ) {
    byQ = new Map();
    savedQuizTargetsBySlug.set(key, byQ);
  }
  if (target == null) {
    byQ.set(qid, null);
    notifyPending();
    return;
  }
  if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) return;
  byQ.set(qid, {
    x: target.x,
    y: target.y,
    ...(target.w != null ? { w: target.w } : {}),
    ...(target.h != null ? { h: target.h } : {}),
    ...(Number.isFinite(target.scale) ? { scale: target.scale } : {}),
  });
  notifyPending();
}

/** undefined=未保存キャッシュなし / null=削除済み / object=保存済み target */
export function getSavedQuizTargetForQuestion(slug, questionId) {
  const key = normalizeStoreSlug(slug);
  const qid = String(questionId || "").trim();
  if (!key || !qid) return undefined;
  const byQ = savedQuizTargetsBySlug.get(key);
  if (!byQ || !byQ.has(qid)) return undefined;
  return byQ.get(qid);
}

/** pending → saved → Props の順でクイズ target を解決 */
export function resolveEffectiveQuizQuestionTarget(slug, questionId, propsTarget) {
  const pending = getPendingQuizTargetForQuestion(slug, questionId);
  if (pending === null) return null;
  if (pending) return { ...(propsTarget || {}), ...pending };
  const saved = getSavedQuizTargetForQuestion(slug, questionId);
  if (saved === null) return null;
  if (saved) return { ...(propsTarget || {}), ...saved };
  return propsTarget;
}

export function markSpotDeleted(slug, { spotId, sliceImageName, sliceIndex }) {
  const key = normalizeStoreSlug(slug);
  if (!key || !spotId) return;
  const added = addedSpotsBySlug.get(key);
  if (added) {
    const idx = added.findIndex(
      (a) => a.spotId === spotId && a.sliceImageName === sliceImageName,
    );
    if (idx !== -1) {
      added.splice(idx, 1);
      const bySpot = pendingUpdatesBySlug.get(key);
      if (bySpot) {
        bySpot.delete(spotId);
        if (bySpot.size === 0) pendingUpdatesBySlug.delete(key);
      }
      notifyPending();
      return;
    }
  }
  let bySpot = pendingUpdatesBySlug.get(key);
  if (!bySpot) {
    bySpot = new Map();
    pendingUpdatesBySlug.set(key, bySpot);
  }
  const deleteKey = `${spotId}::delete::${sliceImageName || sliceIndex || ""}`;
  bySpot.set(deleteKey, {
    spotId,
    sliceImageName,
    sliceIndex,
    deleted: true,
  });
  notifyPending();
}

export function isSpotMarkedDeleted(slug, spotId, sliceImageName) {
  const key = normalizeStoreSlug(slug);
  const bySpot = pendingUpdatesBySlug.get(key);
  if (!bySpot) return false;
  for (const u of bySpot.values()) {
    if (
      u.deleted === true &&
      u.spotId === spotId &&
      (!u.sliceImageName || !sliceImageName || u.sliceImageName === sliceImageName)
    ) {
      return true;
    }
  }
  return false;
}

export function discardPendingForSlug(slug) {
  const key = normalizeStoreSlug(slug);
  clearPendingForSlug(key);
  if (key) addedSpotsBySlug.delete(key);
  discardListeners.forEach((fn) => {
    fn(slug);
  });
}
