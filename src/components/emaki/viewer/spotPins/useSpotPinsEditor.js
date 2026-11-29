/**
 * useSpotPinsEditor — スポット編集モードの状態・ストア購読・合成スポット・ドラッグ／削除。
 * SpotPins から切り出し；振る舞いは spotPinsEditStore 連携をそのまま維持する。
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  getAddedSpotsForSlug,
  getPendingUpdatesForSlug,
  getPlaceModeEnabled,
  getEditModeType,
  isSpotMarkedDeleted,
  markSpotDeleted,
  ensurePlaceModeOnEditEnter,
  mergePendingUpdate,
  registerSliceSpotIds,
  reportPlaceClick,
  subscribeDiscard,
  subscribeEditModeType,
  subscribePendingUpdates,
  subscribePlaceMode,
  resolveEffectiveQuizQuestionTarget,
} from "./spotPinsEditStore";
import { resolvePanoramaCoordToSlice } from "@/hooks/emaki/useEmakiSpotNavigation";
import {
  mapPanoramaCoordToStrip,
  resolveImageSliceStripBounds,
} from "./spotEditGeometry";

function isQuizEditSpot(spot) {
  return Boolean(
    spot?.quizQuestionId ||
      String(spot?.id || "").startsWith("quiz_target_"),
  );
}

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

export function useSpotPinsEditor({
  isPanorama = false,
  isEditMode,
  spots,
  sliceIndex,
  effectiveSliceIndex,
  editSlug,
  sliceImageName,
  zoomScale,
  layerRef,
  quizQuestions = [],
  emakis,
  readingDirection = "rtl",
}) {
  // ---------------------------------------------------------------------------
  // 1. 状態（State）
  // ---------------------------------------------------------------------------

  // 編集ストアの再描画とドラッグ中の一時座標を React 側で保持する（ピンは % 座標）。
  const [dragOverrides, setDragOverrides] = useState({});
  const [draggingSpotId, setDraggingSpotId] = useState(null);
  const [resizingSpotId, setResizingSpotId] = useState(null);
  const draggingRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [, pendingBump] = useState(0);
  // 配置モードはグローバルストアと同期し、ドラフトはレイヤクリックで一度だけ置く。
  const [placeModeOn, setPlaceModeOn] = useState(() => getPlaceModeEnabled());
  const [placeDraft, setPlaceDraft] = useState(null);
  const editModeType = useSyncExternalStore(
    subscribeEditModeType,
    getEditModeType,
    getEditModeType,
  );

  // ---------------------------------------------------------------------------
  // 2. 同期（Effects / Observer）
  // ---------------------------------------------------------------------------

  // 配置モードの ON/OFF をストアから購読（保存バー等との整合）。
  useEffect(() => {
    if (!isEditMode) return undefined;
    ensurePlaceModeOnEditEnter();
    const syncPlace = () => setPlaceModeOn(getPlaceModeEnabled());
    syncPlace();
    return subscribePlaceMode(syncPlace);
  }, [isEditMode]);

  // 配置モード終了時は未確定ドラフトを破棄（幽霊プレビュー防止）。
  useEffect(() => {
    if (!placeModeOn) setPlaceDraft(null);
  }, [placeModeOn]);

  // ペンディング更新のコミット通知で mergedSpots 等を再計算させる。
  useEffect(() => {
    if (!isEditMode) return undefined;
    const fn = () => pendingBump((n) => n + 1);
    return subscribePendingUpdates(fn);
  }, [isEditMode]);

  // 編集破棄時はドラッグ上書きをクリアし、当該 slug のみ反応。
  useEffect(() => {
    if (!isEditMode) return undefined;
    const fn = (s) => {
      if (s !== editSlug) return;
      logDebug("EDITOR:discardFired", { sliceIndex: effectiveSliceIndex });
      setDragOverrides({});
      pendingBump((n) => n + 1);
    };
    return subscribeDiscard(fn);
  }, [isEditMode, editSlug, effectiveSliceIndex]);

  // スライス上の既存 spotId をストアに登録（追加・削除の差分管理の基準）。
  useEffect(() => {
    if (!editSlug || !Number.isInteger(effectiveSliceIndex)) return;
    registerSliceSpotIds(
      editSlug,
      effectiveSliceIndex,
      (spots || []).map((s) => s.id).filter(Boolean),
    );
  }, [editSlug, effectiveSliceIndex, spots]);

  // ---------------------------------------------------------------------------
  // 3. 計算・定数（Pure Logic）
  // ---------------------------------------------------------------------------

  // 本番 spots にストア由来の追加スポットを合成し、閲覧／編集で異なる hidden・削除フィルタを適用。
  const addedForSlice =
    isEditMode && editSlug && sliceImageName
      ? getAddedSpotsForSlug(editSlug).filter(
          (a) => a.sliceImageName && a.sliceImageName === sliceImageName,
        )
      : [];

  const pendingBySpot =
    isEditMode && editSlug
      ? getPendingUpdatesForSlug(editSlug) ||
        getPendingUpdatesForSlug(String(editSlug).trim().replace(/-/g, "_"))
      : undefined;

  const sliceStripBounds =
    !isPanorama && Number.isInteger(effectiveSliceIndex)
      ? resolveImageSliceStripBounds(emakis, effectiveSliceIndex, readingDirection)
      : null;

  const baseMerged = [
    ...(spots || []),
    ...addedForSlice.map((a) => ({
      id: a.spotId,
      name: a.name,
      nameen: a.nameen,
      ...(a.description ? { description: a.description } : {}),
      x: a.x,
      y: a.y,
      rect: a.rect,
      badgePos: a.badgePos ?? null,
    })),
  ];

  if (
    isEditMode &&
    editModeType === "quiz" &&
    !isPanorama &&
    Array.isArray(quizQuestions) &&
    Number.isInteger(effectiveSliceIndex)
  ) {
    for (const q of quizQuestions) {
      const target = resolveEffectiveQuizQuestionTarget(
        editSlug,
        q.id,
        q?.target,
      );
      if (
        !target ||
        !Number.isFinite(target.x) ||
        !Number.isFinite(target.y)
      ) {
        continue;
      }
      const spotId = `quiz_target_${q.id}`;
      if (baseMerged.some((s) => s.id === spotId)) continue;
      if (pendingBySpot?.has(spotId)) continue;
      const resolved = resolvePanoramaCoordToSlice(
        emakis,
        target.x,
        target.y,
        readingDirection,
      );
      if (!resolved || resolved.sliceIndex !== effectiveSliceIndex) {
        logCoordSync("COORD_LOAD_RESTORE:skip", {
          questionId: q.id,
          effectiveSliceIndex,
          resolvedSliceIndex: resolved?.sliceIndex ?? null,
        });
        continue;
      }
      const restoredLocal = sliceStripBounds
        ? mapPanoramaCoordToStrip(
            {
              x: target.x,
              y: target.y,
              rect: { w: target.w ?? 6, h: target.h ?? 12 },
            },
            sliceStripBounds,
            { skipPanoramaBoundsCheck: true },
          )
        : null;
      if (!restoredLocal) continue;
      logCoordSync("COORD_LOAD_RESTORE", {
        questionId: q.id,
        effectiveSliceIndex,
        targetFromJson: { x: target.x, y: target.y },
        restoredLocal,
      });
      const order = q.order ?? "";
      const label = q.jumpLabelJa || q.id;
      baseMerged.push({
        id: spotId,
        quizQuestionId: q.id,
        name: `【Q${order}】${label}`,
        x: target.x,
        y: target.y,
        rect: { w: target.w ?? 6, h: target.h ?? 12 },
        scale: target.scale ?? 4.6,
        hidden: true,
        ...(sliceStripBounds ? { stripBounds: sliceStripBounds } : {}),
      });
    }
  }

  if (isEditMode && pendingBySpot) {
    for (const [spotId, patch] of pendingBySpot.entries()) {
      if (!patch.quizQuestionId || patch.clearTarget) continue;
      if (patch.sliceImageName && patch.sliceImageName !== sliceImageName) {
        continue;
      }
      if (!isPanorama && Number.isInteger(effectiveSliceIndex)) {
        const resolved = resolvePanoramaCoordToSlice(
          emakis,
          patch.x,
          patch.y,
          readingDirection,
        );
        if (!resolved || resolved.sliceIndex !== effectiveSliceIndex) {
          continue;
        }
      }
      if (!Number.isFinite(patch.x) || !Number.isFinite(patch.y)) continue;
      const existingIdx = baseMerged.findIndex((s) => s.id === spotId);
      const quizStripBounds =
        patch.stripBounds ?? sliceStripBounds ?? undefined;
      if (existingIdx !== -1) {
        const existing = baseMerged[existingIdx];
        baseMerged[existingIdx] = {
          ...existing,
          quizQuestionId: patch.quizQuestionId ?? existing.quizQuestionId,
          name: patch.name || existing.name || patch.quizQuestionId,
          x: patch.x,
          y: patch.y,
          rect: patch.rect ?? existing.rect ?? { w: 6, h: 12 },
          scale: patch.scale ?? existing.scale ?? 4.6,
          hidden: true,
          ...(patch.isPanorama ? { isPanorama: true } : {}),
          ...(quizStripBounds ? { stripBounds: quizStripBounds } : {}),
        };
        continue;
      }
      baseMerged.push({
        id: spotId,
        quizQuestionId: patch.quizQuestionId,
        name: patch.name || patch.quizQuestionId,
        x: patch.x,
        y: patch.y,
        rect: patch.rect ?? { w: 6, h: 12 },
        scale: patch.scale ?? 4.6,
        hidden: true,
        ...(patch.isPanorama ? { isPanorama: true } : {}),
        ...(quizStripBounds ? { stripBounds: quizStripBounds } : {}),
      });
    }
  }

  const mergedSpots = baseMerged
    .filter((s) => {
      const pendingClear = pendingBySpot?.get(s.id)?.clearTarget === true;
      if (pendingClear) return false;
      const passesDeleted =
        !isEditMode ||
        !editSlug ||
        !isSpotMarkedDeleted(editSlug, s.id, sliceImageName);
      if (!passesDeleted) return false;
      if (
        isEditMode &&
        editModeType === "quiz" &&
        !isPanorama &&
        Number.isInteger(effectiveSliceIndex) &&
        isQuizEditSpot(s)
      ) {
        const pend = pendingBySpot?.get(s.id);
        const panoX = pend?.x !== undefined ? pend.x : s.x;
        const panoY = pend?.y !== undefined ? pend.y : s.y;
        if (Number.isFinite(panoX) && Number.isFinite(panoY)) {
          const resolved = resolvePanoramaCoordToSlice(
            emakis,
            panoX,
            panoY,
            readingDirection,
          );
          if (!resolved || resolved.sliceIndex !== effectiveSliceIndex) {
            return false;
          }
        }
      }
      if (!isEditMode) return !s.hidden;
      const pendingQuizId = pendingBySpot?.get(s.id)?.quizQuestionId;
      const spotQuizId =
        s.quizQuestionId ||
        pendingQuizId ||
        (String(s.id || "").startsWith("quiz_target_")
          ? String(s.id).slice("quiz_target_".length)
          : undefined);
      return editModeType === "quiz"
        ? Boolean(spotQuizId) && pendingBySpot?.get(s.id)?.clearTarget !== true
        : !spotQuizId;
    })
    .map((spot) => {
      const patch = pendingBySpot?.get(spot.id);
      const quizId =
        patch?.quizQuestionId ??
        spot.quizQuestionId ??
        (String(spot.id || "").startsWith("quiz_target_")
          ? String(spot.id).slice("quiz_target_".length)
          : undefined);
      let next = patch
        ? {
            ...spot,
            ...patch,
            quizQuestionId: quizId,
          }
        : { ...spot, ...(quizId ? { quizQuestionId: quizId } : {}) };
      if (isEditMode && editModeType === "quiz" && isQuizEditSpot(next)) {
        next = { ...next, hidden: false, clearTarget: false };
      }
      const panoramaTarget =
        !isPanorama &&
        isQuizEditSpot(next) &&
        !next.isPanorama &&
        !(patch?.isPanorama === true);
      if (panoramaTarget) {
        const bounds = next.stripBounds ?? sliceStripBounds;
        if (bounds?.spanPct) {
          const panoX =
            patch?.x !== undefined
              ? patch.x
              : Number.isFinite(next.x)
                ? next.x
                : undefined;
          const panoY =
            patch?.y !== undefined ? patch.y : next.y;
          const panoRect = patch?.rect ?? next.rect;
          if (Number.isFinite(panoX) && Number.isFinite(panoY)) {
            const resolved = resolvePanoramaCoordToSlice(
              emakis,
              panoX,
              panoY,
              readingDirection,
            );
            if (resolved?.sliceIndex === effectiveSliceIndex) {
              const local = mapPanoramaCoordToStrip(
                { x: panoX, y: panoY, rect: panoRect },
                bounds,
                { skipPanoramaBoundsCheck: true },
              );
              if (local) {
                next = {
                  ...next,
                  x: local.x,
                  y: local.y,
                  ...(local.rect ? { rect: local.rect } : {}),
                  stripBounds: bounds,
                };
              }
            }
          }
        }
      }
      return next;
    });

  // レイヤ矩形内の client 座標をスライス % に丸める（ドラッグ・配置の共通変換）。
  const percentFromPointer = useCallback(
    (clientX, clientY) => {
      const layer = layerRef.current;
      if (!layer) return null;
      const rect = layer.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = ((clientX - rect.left) / rect.width) * 100;
      const y = ((clientY - rect.top) / rect.height) * 100;
      return {
        x: Math.round(Math.min(250, Math.max(-150, x)) * 10) / 10,
        y: Math.round(Math.min(250, Math.max(-150, y)) * 10) / 10,
      };
    },
    [layerRef],
  );

  const percentFromPointerEvent = useCallback(
    (e) => percentFromPointer(e.clientX, e.clientY),
    [percentFromPointer],
  );

  const placeLayerLabel = useCallback(() => {
    if (isPanorama) return "panorama";
    if (sliceImageName) return sliceImageName;
    if (Number.isInteger(effectiveSliceIndex)) {
      return `slice#${effectiveSliceIndex}`;
    }
    return "layer";
  }, [isPanorama, sliceImageName, effectiveSliceIndex]);

  const isBlockedPlaceTarget = useCallback((target) => {
    if (!(target instanceof Element)) return true;
    return Boolean(
      target.closest(
        '[role="dialog"], [data-spot-edit-rect], [data-spot-edit-anchor], [data-spot-pin]',
      ),
    );
  }, []);

  const commitPlaceDraftFromPointer = useCallback(
    (e) => {
      if (!isEditMode || !placeModeOn || placeDraft) return;
      if (isBlockedPlaceTarget(e.target)) return;
      e.stopPropagation();
      const pos = percentFromPointerEvent(e);
      if (!pos) return;
      reportPlaceClick({
        x: pos.x,
        y: pos.y,
        layer: placeLayerLabel(),
      });
      if (process.env.NODE_ENV === "development") {
        console.groupCollapsed("[spotPins] place click");
        console.log({
          mode: editModeType,
          placeModeOn,
          layer: placeLayerLabel(),
          x: pos.x,
          y: pos.y,
        });
        console.groupEnd();
      }
      setPlaceDraft({ x: pos.x, y: pos.y });
    },
    [
      isEditMode,
      placeModeOn,
      placeDraft,
      percentFromPointerEvent,
      isBlockedPlaceTarget,
      placeLayerLabel,
      editModeType,
    ],
  );

  // ---------------------------------------------------------------------------
  // 4. ハンドラ・返却（Handlers）
  // ---------------------------------------------------------------------------

  // 配置モード：既存ピン・枠・ポップアップ以外のクリックでドラフト起点を置く。
  const handleLayerPointerDown = useCallback(
    (e) => {
      commitPlaceDraftFromPointer(e);
    },
    [commitPlaceDraftFromPointer],
  );

  /** 全画面ヒット面用（e.target チェックなし） */
  const handlePlaceSurfacePointerDown = useCallback(
    (e) => {
      commitPlaceDraftFromPointer(e);
    },
    [commitPlaceDraftFromPointer],
  );

  const handleDeleteSpot = useCallback(
    (e, spot) => {
      e.stopPropagation();
      e.preventDefault();
      markSpotDeleted(editSlug, {
        spotId: spot.id,
        sliceImageName,
        sliceIndex,
      });
    },
    [editSlug, sliceImageName, sliceIndex],
  );

  const getPinEditHandlers = useCallback(
    (spot) => {
      const onPointerDown = (e) => {
        e.stopPropagation();
        if (!isEditMode) return;
        draggingRef.current = {
          spotId: spot.id,
          pointerId: e.pointerId,
          moved: false,
        };
        setDraggingSpotId(spot.id);
        e.currentTarget.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e) => {
        if (
          !isEditMode ||
          draggingRef.current?.spotId !== spot.id ||
          !draggingRef.current
        ) {
          return;
        }
        const pos = percentFromPointerEvent(e);
        if (!pos) return;
        draggingRef.current.moved = true;
        const roundedX = pos.x;
        const roundedY = pos.y;
        setDragOverrides((prev) => {
          const saveX = prev[spot.id]?.x ?? spot.x;
          const saveY = prev[spot.id]?.y ?? spot.y;
          const currentRect =
            prev[spot.id]?.rect ??
            spot.rect ??
            { w: 24, h: 20 };
          return {
            ...prev,
            [spot.id]: {
              x: saveX,
              y: saveY,
              ...(currentRect ? { rect: currentRect } : {}),
              badgePos: { x: roundedX, y: roundedY },
            },
          };
        });
      };

      const onPointerUp = (e) => {
        if (
          !isEditMode ||
          draggingRef.current?.spotId !== spot.id ||
          !draggingRef.current
        ) {
          return;
        }
        e.currentTarget.releasePointerCapture(e.pointerId);
        const moved = draggingRef.current.moved;
        draggingRef.current = null;
        setDraggingSpotId(null);
        if (!moved) return;
        suppressClickRef.current = true;
        const pos = percentFromPointerEvent(e);
        if (!pos) return;
        const saveX = dragOverrides[spot.id]?.x ?? spot.x;
        const saveY = dragOverrides[spot.id]?.y ?? spot.y;
        const saveRect =
          dragOverrides[spot.id]?.rect ??
          spot.rect ??
          { w: 24, h: 20 };
        const roundedX = pos.x;
        const roundedY = pos.y;
        setDragOverrides((prev) => ({
          ...prev,
          [spot.id]: {
            x: saveX,
            y: saveY,
            ...(saveRect ? { rect: saveRect } : {}),
            badgePos: { x: roundedX, y: roundedY },
          },
        }));
        logDebug("EDITOR:dragEnd", {
          spotId: spot.id,
          hidden: spot.hidden,
          x: saveX,
          y: saveY,
          rect: saveRect,
        });
        mergePendingUpdate(editSlug, spot.id, {
          x: saveX,
          y: saveY,
          ...(saveRect ? { rect: saveRect } : {}),
          badgePos: { x: roundedX, y: roundedY },
        });
      };

      const onPointerCancel = (e) => {
        if (draggingRef.current?.spotId === spot.id) {
          e.currentTarget.releasePointerCapture(e.pointerId);
          draggingRef.current = null;
          setDraggingSpotId(null);
        }
      };

      return {
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel,
        handleDeleteSpot,
      };
    },
    [isEditMode, editSlug, dragOverrides, percentFromPointerEvent, handleDeleteSpot],
  );

  // ドラッグまたは配置ドラフト中はピン層を前面に（ズーム下でも操作可能に）。
  const layerNeedsFront =
    draggingSpotId != null || placeDraft != null;

  return {
    mergedSpots,
    editModeType,
    placeModeOn,
    placeDraft,
    setPlaceDraft,
    dragOverrides,
    setDragOverrides,
    draggingSpotId,
    resizingSpotId,
    setResizingSpotId,
    layerNeedsFront,
    percentFromPointer,
    handleLayerPointerDown,
    handlePlaceSurfacePointerDown,
    getPinEditHandlers,
  };
}