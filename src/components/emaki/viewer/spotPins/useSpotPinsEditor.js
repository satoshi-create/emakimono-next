/**
 * useSpotPinsEditor — スポット編集モードの状態・ストア購読・合成スポット・ドラッグ／削除。
 * SpotPins から切り出し；振る舞いは spotPinsEditStore 連携をそのまま維持する。
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  getPlaceModeEnabled,
  getEditModeType, markSpotDeleted, ensurePlaceModeOnEditEnter,
  mergePendingUpdate, registerSliceSpotIds, reportPlaceClick, subscribeDiscard,
  subscribeEditModeType, subscribePendingUpdates, subscribePlaceMode, subscribeSaveSuccess,
} from "./spotPinsEditStore";
import {
  editLayerUsesStripLocalPercent,
  percentFromPointerInEditLayer,
  resolveImageSliceStripBounds,
  round2,
} from "./spotEditGeometry";
import { stripLocalPercentToPanoramaPercent } from "@/libs/viewer/emakiCameraEngine";

const isQuizEditSpot = (spot) =>
  Boolean(spot?.quizQuestionId || String(spot?.id || "").startsWith("quiz_target_"));

export function useSpotPinsEditor({
  isPanorama = false, isEditMode, spots, sliceIndex, effectiveSliceIndex,
  editSlug, sliceImageName, zoomScale, layerRef, quizQuestions = [],
  emakis, readingDirection = "rtl",
  layerSpace: layerSpaceProp,
  stripBounds: propStripBounds = null,
}) {
  const resolvedLayerSpace = layerSpaceProp ?? (isPanorama ? "panorama" : "slice");
  const isStripLayer = resolvedLayerSpace === "strip";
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

  const stripBoundsForPointer = useMemo(() => {
    if (isStripLayer) {
      if (propStripBounds?.spanPct) return propStripBounds;
      return (spots || []).find((s) => s?.stripBounds && Number.isFinite(s.stripBounds.spanPct))?.stripBounds ?? null;
    }
    if (!isPanorama) {
      return Number.isInteger(effectiveSliceIndex) && Array.isArray(emakis)
        ? resolveImageSliceStripBounds(emakis, effectiveSliceIndex, readingDirection)
        : null;
    }
    return (spots || []).find((s) => s?.stripBounds && Number.isFinite(s.stripBounds.spanPct))?.stripBounds ?? null;
  }, [isStripLayer, propStripBounds, isPanorama, spots, emakis, effectiveSliceIndex, readingDirection]);

  const mergedSpots = (spots || [])
    .filter((s) => {
      if (!isEditMode) return !s.hidden;
      const spotQuizId =
        s.quizQuestionId ??
        (String(s.id || "").startsWith("quiz_target_") ? String(s.id).slice("quiz_target_".length) : undefined);
      return editModeType === "quiz" ? Boolean(spotQuizId) : !spotQuizId;
    })
    .map((spot) => {
      const quizId =
        spot.quizQuestionId ??
        (String(spot.id || "").startsWith("quiz_target_") ? String(spot.id).slice("quiz_target_".length) : undefined);
      let next = quizId && spot.quizQuestionId == null ? { ...spot, quizQuestionId: quizId } : { ...spot };
      if (isStripLayer && !next.stripBounds && stripBoundsForPointer) {
        next = { ...next, stripBounds: stripBoundsForPointer };
      }
      if (isEditMode && editModeType === "quiz" && isQuizEditSpot(next)) {
        next = { ...next, hidden: false, clearTarget: false };
      }
      return next;
    });

  const percentFromPointer = useCallback(
    (clientX, clientY) =>
      percentFromPointerInEditLayer({
        clientX, clientY, layerEl: layerRef.current,
        zoomScale,
      }),
    [layerRef, zoomScale],
  );

  const percentFromPointerEvent = useCallback((e) => percentFromPointer(e.clientX, e.clientY), [percentFromPointer]);

  const placeLayerLabel = useCallback(() => {
    if (isStripLayer) return "strip";
    if (isPanorama) return "panorama";
    if (sliceImageName) return sliceImageName;
    return Number.isInteger(effectiveSliceIndex) ? `slice#${effectiveSliceIndex}` : "layer";
  }, [isStripLayer, isPanorama, sliceImageName, effectiveSliceIndex]);

  const isBlockedPlaceTarget = useCallback((target) => {
    if (!(target instanceof Element)) return true;
    if (
      target.closest(
        '[data-spot-place-popup="1"], [data-spot-edit-rect], [data-spot-edit-edge], [data-spot-edit-anchor], [data-spot-resize-handle], [data-spot-pin]',
      )
    ) {
      return true;
    }
    const dialog = target.closest('[role="dialog"]');
    if (!dialog) return false;
    // 自前 ZoomLayer の role="dialog" は配置対象外扱いにしない（外部モーダルのみブロック）
    return (
      !dialog.matches('[data-zoom-layer="true"]') &&
      !dialog.closest('[data-zoom-layer="true"]')
    );
  }, []);

  const commitPlaceDraftFromPointer = useCallback(
    (e) => {
      if (!isEditMode || !placeModeOn || placeDraft || isBlockedPlaceTarget(e.target)) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const pos = percentFromPointerEvent(e);
      if (!pos) return;
      const onUp = (upEvent) => {
        if (upEvent.pointerId !== e.pointerId) return;
        window.removeEventListener("pointerup", onUp, true);
        if (Math.hypot(upEvent.clientX - startX, upEvent.clientY - startY) > 5) return;
        reportPlaceClick({ x: pos.x, y: pos.y, layer: placeLayerLabel() });
        setActiveSpotId(null);
        setPlaceDraft({ x: pos.x, y: pos.y });
      };
      window.addEventListener("pointerup", onUp, { capture: true });
    },
    [isEditMode, placeModeOn, placeDraft, percentFromPointerEvent, isBlockedPlaceTarget, placeLayerLabel],
  );

  const handleLayerPointerDown = useCallback((e) => commitPlaceDraftFromPointer(e), [commitPlaceDraftFromPointer]);

  const handleDeleteSpot = useCallback(
    (e, spot) => {
      e?.stopPropagation?.();
      e?.preventDefault?.();
      if (!editSlug || !spot?.id) return;
      markSpotDeleted(editSlug, {
        spotId: spot.id,
        sliceImageName: spot.sliceImageName ?? sliceImageName,
        sliceIndex: Number.isInteger(spot.sliceIndex) ? spot.sliceIndex : sliceIndex,
      });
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
        if (e.target instanceof Element && e.target.closest("button, [data-spot-delete-btn]")) return;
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
        let storePatch = override;
        const pointerIsStrip = editLayerUsesStripLocalPercent(layerRef?.current, {
          layerSpace: resolvedLayerSpace, isPanorama, stripBounds: stripBoundsForPointer,
        });
        const bounds = spot.stripBounds ?? stripBoundsForPointer;
        if (pointerIsStrip && bounds?.spanPct) {
          const span = bounds.spanPct;
          const panoPos = stripLocalPercentToPanoramaPercent(saveX, bounds);
          const panoBadge = stripLocalPercentToPanoramaPercent(pos.x, bounds);
          storePatch = {
            x: panoPos.x,
            y: round2(saveY),
            ...(saveRect ? { rect: { ...saveRect, w: round2((Number(saveRect.w) / 100) * span) } } : {}),
            badgePos: { x: panoBadge.x, y: round2(pos.y) },
          };
        }
        if (isPanorama || spot.isPanorama) {
          storePatch = {
            ...storePatch,
            ...(spot.quizQuestionId ? { quizQuestionId: spot.quizQuestionId, scale: spot.scale ?? 4.6 } : {}),
            isPanorama: true,
          };
        }
        mergePendingUpdate(editSlug, spot.id, storePatch);
      };

      const onPointerCancel = (e) => {
        if (draggingRef.current?.spotId !== spot.id) return;
        e.currentTarget.releasePointerCapture(e.pointerId);
        draggingRef.current = null;
        setDraggingSpotId(null);
      };

      return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, handleDeleteSpot };
    },
    [
      isEditMode,
      isPanorama,
      resolvedLayerSpace,
      editSlug,
      dragOverrides,
      percentFromPointerEvent,
      handleDeleteSpot,
      layerRef,
      stripBoundsForPointer,
    ],
  );

  return {
    mergedSpots, editModeType, placeModeOn, placeDraft, setPlaceDraft,
    dragOverrides, setDragOverrides, draggingSpotId, resizingSpotId, setResizingSpotId,
    activeSpotId, setActiveSpotId,
    layerNeedsFront: draggingSpotId != null || resizingSpotId != null || placeDraft != null,
    stripBoundsForPointer, percentFromPointer,
    handleLayerPointerDown, getPinEditHandlers,
  };
}