/**
 * useSpotPinsEditor — スポット編集モードの状態・ストア購読・合成スポット・ドラッグ／削除。
 * SpotPins から切り出し；振る舞いは spotPinsEditStore 連携をそのまま維持する。
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  getAddedSpotsForSlug, getPendingUpdatesForSlug, getPlaceModeEnabled,
  getEditModeType, isSpotMarkedDeleted, markSpotDeleted, ensurePlaceModeOnEditEnter,
  mergePendingUpdate, registerSliceSpotIds, reportPlaceClick, subscribeDiscard,
  subscribeEditModeType, subscribePendingUpdates, subscribePlaceMode, subscribeSaveSuccess,
} from "./spotPinsEditStore";
import {
  mapPanoramaCoordToStrip,
  percentFromPointerInEditLayer,
  resolveImageSliceStripBounds,
} from "./spotEditGeometry";

const isQuizEditSpot = (spot) =>
  Boolean(spot?.quizQuestionId || String(spot?.id || "").startsWith("quiz_target_"));

export function useSpotPinsEditor({
  isPanorama = false, isEditMode, spots, sliceIndex, effectiveSliceIndex,
  editSlug, sliceImageName, zoomScale, layerRef, quizQuestions = [],
  emakis, readingDirection = "rtl",
}) {
  const [dragOverrides, setDragOverrides] = useState({});
  const [draggingSpotId, setDraggingSpotId] = useState(null);
  const [resizingSpotId, setResizingSpotId] = useState(null);
  const [activeSpotId, setActiveSpotId] = useState(null);
  const draggingRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [, pendingBump] = useState(0);
  const [placeModeOn, setPlaceModeOn] = useState(() => getPlaceModeEnabled());
  const [placeDraft, setPlaceDraft] = useState(null);
  const editModeType = useSyncExternalStore(subscribeEditModeType, getEditModeType, getEditModeType);

  useEffect(() => {
    if (!isEditMode) return undefined;
    ensurePlaceModeOnEditEnter();
    const syncPlace = () => setPlaceModeOn(getPlaceModeEnabled());
    syncPlace();
    return subscribePlaceMode(syncPlace);
  }, [isEditMode]);

  useEffect(() => {
    if (!placeModeOn) setPlaceDraft(null);
  }, [placeModeOn]);

  useEffect(() => {
    if (!isEditMode) return undefined;
    return subscribePendingUpdates(() => pendingBump((n) => n + 1));
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode) return undefined;
    return subscribeDiscard((s) => {
      if (s !== editSlug) return;
      setDragOverrides({});
      pendingBump((n) => n + 1);
    });
  }, [isEditMode, editSlug]);

  useEffect(() => {
    if (!isEditMode || !editSlug) return undefined;
    const normalized = String(editSlug).trim().replace(/-/g, "_");
    return subscribeSaveSuccess((slug, spotIds) => {
      if (slug !== normalized && slug !== editSlug) return;
      setDragOverrides((prev) => {
        if (!spotIds?.length) return {};
        const next = { ...prev };
        for (const id of spotIds) delete next[id];
        return next;
      });
      pendingBump((n) => n + 1);
    });
  }, [isEditMode, editSlug]);

  useEffect(() => {
    if (isPanorama || !editSlug || !Number.isInteger(effectiveSliceIndex)) return;
    registerSliceSpotIds(editSlug, effectiveSliceIndex, (spots || []).map((s) => s.id).filter(Boolean));
  }, [isPanorama, editSlug, effectiveSliceIndex, spots]);

  // ---------------------------------------------------------------------------
  // 3. 計算・定数（Pure Logic）
  // ---------------------------------------------------------------------------

  const addedForSlice =
    isEditMode && editSlug
      ? isPanorama
        ? getAddedSpotsForSlug(editSlug)
        : sliceImageName
          ? getAddedSpotsForSlug(editSlug).filter((a) => a.sliceImageName === sliceImageName)
          : []
      : [];

  const pendingBySpot =
    isEditMode && editSlug
      ? getPendingUpdatesForSlug(editSlug) || getPendingUpdatesForSlug(String(editSlug).trim().replace(/-/g, "_"))
      : undefined;
  const activeQuizTargetIds = new Set();
  if (isEditMode && pendingBySpot) {
    for (const [, patch] of pendingBySpot.entries()) {
      if (patch?.quizQuestionId && patch.clearTarget !== true) {
        activeQuizTargetIds.add(String(patch.quizQuestionId));
      }
    }
  }

  const baseMerged = [
    ...(spots || []).filter((s) => {
      if (!isEditMode || editModeType !== "quiz" || !s?.quizQuestionId) return true;
      const qid = String(s.quizQuestionId);
      const canonicalId = `quiz_target_${qid}`;
      if (!activeQuizTargetIds.has(qid) || s.id === canonicalId) return true;
      return !pendingBySpot?.has(canonicalId);
    }),
    ...addedForSlice.map((a) => ({
      id: a.spotId, name: a.name, nameen: a.nameen,
      ...(a.description ? { description: a.description } : {}),
      x: a.x, y: a.y, rect: a.rect, badgePos: a.badgePos ?? null,
    })),
  ];

  if (isEditMode && pendingBySpot) {
    for (const [spotId, patch] of pendingBySpot.entries()) {
      if (!patch.quizQuestionId || patch.clearTarget) continue;
      if (!isPanorama && patch.sliceImageName && patch.sliceImageName !== sliceImageName) continue;
      if (!Number.isFinite(patch.x) || !Number.isFinite(patch.y)) continue;
      const existingIdx = baseMerged.findIndex((s) => s.id === spotId);
      const quizStripBounds = patch.stripBounds ?? undefined;
      const common = {
        quizQuestionId: patch.quizQuestionId,
        name: patch.name || patch.quizQuestionId,
        x: patch.x,
        y: patch.y,
        rect: patch.rect ?? { w: 6, h: 12 },
        scale: patch.scale ?? 4.6,
        hidden: true,
        ...(patch.isPanorama ? { isPanorama: true } : {}),
        ...(quizStripBounds ? { stripBounds: quizStripBounds } : {}),
      };
      if (existingIdx !== -1) {
        const existing = baseMerged[existingIdx];
        baseMerged[existingIdx] = {
          ...existing,
          ...common,
          quizQuestionId: patch.quizQuestionId ?? existing.quizQuestionId,
          name: patch.name || existing.name || patch.quizQuestionId,
          rect: patch.rect ?? existing.rect ?? { w: 6, h: 12 },
          scale: patch.scale ?? existing.scale ?? 4.6,
        };
      } else {
        baseMerged.push({ id: spotId, ...common });
      }
    }
  }

  const mergedSpots = baseMerged
    .filter((s) => {
      if (pendingBySpot?.get(s.id)?.clearTarget === true) return false;
      if (isEditMode && editSlug && isSpotMarkedDeleted(editSlug, s.id, isPanorama ? null : sliceImageName)) {
        return false;
      }
      if (!isEditMode) return !s.hidden;
      const spotQuizId =
        s.quizQuestionId ??
        pendingBySpot?.get(s.id)?.quizQuestionId ??
        (String(s.id || "").startsWith("quiz_target_") ? String(s.id).slice("quiz_target_".length) : undefined);
      return editModeType === "quiz" ? Boolean(spotQuizId) : !spotQuizId;
    })
    .map((spot) => {
      const patch = pendingBySpot?.get(spot.id);
      const quizId =
        patch?.quizQuestionId ??
        spot.quizQuestionId ??
        (String(spot.id || "").startsWith("quiz_target_") ? String(spot.id).slice("quiz_target_".length) : undefined);
      let next = patch ? { ...spot, ...patch, quizQuestionId: quizId } : { ...spot, ...(quizId ? { quizQuestionId: quizId } : {}) };
      const stripBounds =
        next.stripBounds ??
        spot.stripBounds ??
        (!isPanorama && Number.isInteger(effectiveSliceIndex) && Array.isArray(emakis)
          ? resolveImageSliceStripBounds(emakis, effectiveSliceIndex, readingDirection)
          : undefined);
      const quizOnSlice = !isPanorama && isEditMode && isQuizEditSpot(next);
      if (!dragOverrides[spot.id] && stripBounds?.spanPct && Number.isFinite(next.x) && (isPanorama || quizOnSlice)) {
        const panoSource =
          isPanorama && patch && Number.isFinite(patch.x)
            ? { x: patch.x, y: patch.y, rect: patch.rect }
            : { x: next.x, y: next.y, rect: next.rect };
        const displayed = mapPanoramaCoordToStrip(panoSource, stripBounds, {
          includeRightEdge: true,
          skipPanoramaBoundsCheck: isPanorama,
        });
        if (!displayed) {
          if (quizOnSlice) return null;
        } else {
          next = { ...next, x: displayed.x, y: displayed.y, ...(displayed.rect ? { rect: displayed.rect } : {}) };
        }
      }
      if (stripBounds?.spanPct) next = { ...next, stripBounds };
      if (isEditMode && editModeType === "quiz" && isQuizEditSpot(next)) {
        next = { ...next, hidden: false, clearTarget: false };
      }
      return next;
    })
    .filter(Boolean);

  const stripBoundsForPointer = useMemo(() => {
    if (!isPanorama) {
      return Number.isInteger(effectiveSliceIndex) && Array.isArray(emakis)
        ? resolveImageSliceStripBounds(emakis, effectiveSliceIndex, readingDirection)
        : null;
    }
    return (spots || []).find((s) => s?.stripBounds && Number.isFinite(s.stripBounds.spanPct))?.stripBounds ?? null;
  }, [isPanorama, spots, emakis, effectiveSliceIndex, readingDirection]);

  const percentFromPointer = useCallback(
    (clientX, clientY) =>
      percentFromPointerInEditLayer({
        clientX, clientY, layerEl: layerRef.current,
        isPanorama, readingDirection, stripBounds: stripBoundsForPointer ?? undefined, zoomScale,
      }),
    [isPanorama, layerRef, readingDirection, stripBoundsForPointer, zoomScale],
  );

  const percentFromPointerEvent = useCallback((e) => percentFromPointer(e.clientX, e.clientY), [percentFromPointer]);

  const placeLayerLabel = useCallback(() => {
    if (isPanorama) return "panorama";
    if (sliceImageName) return sliceImageName;
    return Number.isInteger(effectiveSliceIndex) ? `slice#${effectiveSliceIndex}` : "layer";
  }, [isPanorama, sliceImageName, effectiveSliceIndex]);

  const isBlockedPlaceTarget = useCallback(
    (target) =>
      !(target instanceof Element) ||
      Boolean(target.closest('[role="dialog"], [data-spot-edit-rect], [data-spot-edit-anchor], [data-spot-resize-handle], [data-spot-pin]')),
    [],
  );

  const commitPlaceDraftFromPointer = useCallback(
    (e) => {
      if (!isEditMode || !placeModeOn || placeDraft || isBlockedPlaceTarget(e.target)) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const pos = percentFromPointerEvent(e);
      if (!pos) return;
      const onUp = (upEvent) => {
        window.removeEventListener("pointerup", onUp);
        if (Math.hypot(upEvent.clientX - startX, upEvent.clientY - startY) > 5) return;
        reportPlaceClick({ x: pos.x, y: pos.y, layer: placeLayerLabel() });
        setActiveSpotId(null);
        setPlaceDraft({ x: pos.x, y: pos.y });
      };
      window.addEventListener("pointerup", onUp, { once: true });
    },
    [isEditMode, placeModeOn, placeDraft, percentFromPointerEvent, isBlockedPlaceTarget, placeLayerLabel],
  );

  const handleLayerPointerDown = useCallback((e) => commitPlaceDraftFromPointer(e), [commitPlaceDraftFromPointer]);

  const handlePlaceSurfacePointerDown = useCallback(
    (e) => {
      if (isBlockedPlaceTarget(e.target)) return;
      e.stopPropagation();
      commitPlaceDraftFromPointer(e);
    },
    [commitPlaceDraftFromPointer, isBlockedPlaceTarget],
  );

  const handleDeleteSpot = useCallback(
    (e, spot) => {
      e.stopPropagation();
      e.preventDefault();
      markSpotDeleted(editSlug, { spotId: spot.id, sliceImageName, sliceIndex });
    },
    [editSlug, sliceImageName, sliceIndex],
  );

  const getPinEditHandlers = useCallback(
    (spot) => {
      const isDragging = (e) => isEditMode && draggingRef.current?.spotId === spot.id;
      const buildOverride = (baseX, baseY, baseRect, pos) => ({
        ...(baseRect ? { rect: baseRect } : {}),
        x: baseX, y: baseY, badgePos: { x: pos.x, y: pos.y },
      });

      const onPointerDown = (e) => {
        e.stopPropagation();
        if (!isEditMode) return;
        draggingRef.current = { spotId: spot.id, pointerId: e.pointerId, moved: false };
        setDraggingSpotId(spot.id);
        e.currentTarget.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e) => {
        if (!isDragging(e)) return;
        const pos = percentFromPointerEvent(e);
        if (!pos) return;
        draggingRef.current.moved = true;
        setDragOverrides((prev) => {
          const cur = prev[spot.id];
          return {
            ...prev,
            [spot.id]: buildOverride(cur?.x ?? spot.x, cur?.y ?? spot.y, cur?.rect ?? spot.rect ?? { w: 24, h: 20 }, pos),
          };
        });
      };

      const onPointerUp = (e) => {
        if (!isDragging(e)) return;
        e.currentTarget.releasePointerCapture(e.pointerId);
        const moved = draggingRef.current.moved;
        draggingRef.current = null;
        setDraggingSpotId(null);
        if (!moved) return;
        suppressClickRef.current = true;
        const pos = percentFromPointerEvent(e);
        if (!pos) return;
        const cur = dragOverrides[spot.id];
        const saveX = cur?.x ?? spot.x;
        const saveY = cur?.y ?? spot.y;
        const saveRect = cur?.rect ?? spot.rect ?? { w: 24, h: 20 };
        const override = buildOverride(saveX, saveY, saveRect, pos);
        setDragOverrides((prev) => ({ ...prev, [spot.id]: override }));
        mergePendingUpdate(editSlug, spot.id, override);
      };

      const onPointerCancel = (e) => {
        if (draggingRef.current?.spotId !== spot.id) return;
        e.currentTarget.releasePointerCapture(e.pointerId);
        draggingRef.current = null;
        setDraggingSpotId(null);
      };

      return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, handleDeleteSpot };
    },
    [isEditMode, editSlug, dragOverrides, percentFromPointerEvent, handleDeleteSpot],
  );

  return {
    mergedSpots, editModeType, placeModeOn, placeDraft, setPlaceDraft,
    dragOverrides, setDragOverrides, draggingSpotId, resizingSpotId, setResizingSpotId,
    activeSpotId, setActiveSpotId,
    layerNeedsFront: draggingSpotId != null || resizingSpotId != null || placeDraft != null,
    stripBoundsForPointer, percentFromPointer,
    handleLayerPointerDown, handlePlaceSurfacePointerDown, getPinEditHandlers,
  };
}