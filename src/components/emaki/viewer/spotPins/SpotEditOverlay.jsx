/**
 * SpotEditOverlay — 開発時のみの名所編集用オーバーレイ（基準点・枠・新規配置 UI）。
 */
import SpotPlaceNamePopup from "./SpotPlaceNamePopup";
import SpotQuizTargetPicker from "./SpotQuizTargetPicker";
import { BADGE_GAP, extractSliceImageName, fallbackOffset } from "./spotPinsGeometry";
import {
  getPendingUpdatesForSlug,
  markQuizTargetCleared,
  registerNewSpot,
  registerQuizTargetPlacement,
  setPlaceModeEnabled,
} from "./spotPinsEditStore";
import { resolvePanoramaCoordToSlice } from "@/hooks/emaki/useEmakiSpotNavigation";
import {
  RECT_BADGE_GAP,
  DEFAULT_SLICE_EDIT_RECT,
  clampRectWithinSlice,
  editLayerUsesStripLocalPercent,
  mapPanoramaCoordToStrip,
  quizPlacementStripToPanorama,
  resolveImageSliceStripBounds,
} from "./spotEditGeometry";
import { useTranslation } from "next-i18next";
import { useSpotDragResize } from "./useSpotDragResize";

const S_STOP = { onMouseDown: (e) => e.stopPropagation(), onTouchStart: (e) => e.stopPropagation() };
const S_INLINE = { display: "contents" };
const S_ANCHOR = {
  position: "absolute", left: 0, top: 0, width: 20, height: 20, marginLeft: -10, marginTop: -10,
  cursor: "move", pointerEvents: "auto", touchAction: "none", zIndex: 50,
};
const S_SVG_OVERLAY = {
  position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none", zIndex: 1,
};
const S_FULL_SVG = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none", zIndex: 1 };
const S_FRAME_SVG = { position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" };
const S_BADGE_LABEL = {
  flexShrink: 0, padding: "2px 6px", color: "#ffffff", fontSize: "10px", fontWeight: 800,
  lineHeight: 1.2, borderRadius: 2, userSelect: "none",
};
const S_BADGE_TITLE = {
  flex: 1, minWidth: 0, padding: "2px 6px", color: "#ffffff", fontSize: "11px", fontWeight: 700,
  lineHeight: 1.3, borderRadius: "0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", userSelect: "none",
};
const S_CLEAR_BTN = {
  flexShrink: 0, padding: "2px 5px", fontSize: 10, fontWeight: 600, background: "rgba(0,0,0,0.75)",
  color: "#fca5a5", border: "1px solid rgba(252,165,165,0.5)", borderRadius: 0, cursor: "pointer",
  transformOrigin: "100% 0",
};
const S_RESIZE = {
  position: "absolute", right: -6, bottom: -6, background: "#e11", cursor: "nwse-resize",
  pointerEvents: "auto", touchAction: "none", transformOrigin: "100% 100%",
};

export default function SpotEditOverlay({
  editSlug,
  sliceIndex,
  sliceImageName,
  invZoom,
  placeDraft,
  setPlaceDraft,
  mergedSpots,
  dragOverrides,
  setDragOverrides,
  resizingSpotId,
  setResizingSpotId,
  layerRef,
  stripBoundsForPointer,
  masterSpots,
  placedSpotIds,
  spotLabel: _spotLabel,
  percentFromPointer,
  isPanorama = false,
  imageSliceCount,
  editModeType = "spot",
  quizQuestions = [],
  readingDirection = "rtl",
  emakis,
  activeSpotId,
  setActiveSpotId,
}) {
  const { t } = useTranslation("common");
  const pendingBySpot = editSlug ? getPendingUpdatesForSlug(editSlug) : undefined;

  const resolveQuizFrameLayout = (spot) => {
    let currentX = dragOverrides[spot.id]?.x ?? spot.x;
    let currentY = dragOverrides[spot.id]?.y ?? spot.y;
    const rawRect = dragOverrides[spot.id]?.rect ?? spot.rect;
    let currentRect =
      rawRect && Number.isFinite(Number(rawRect.w)) && Number.isFinite(Number(rawRect.h))
        ? rawRect
        : fallbackRect;
    if (editModeType === "quiz" && !isPanorama) {
      const clamped = clampRectWithinSlice(currentX, currentY, currentRect);
      currentX = clamped.x;
      currentY = clamped.y;
      currentRect = clamped.rect;
    }
    return { currentX, currentY, currentRect };
  };

  const quizQuestionMetaById = new Map(
    (quizQuestions || []).map((q, i) => [
      String(q.id ?? q.questionId ?? ""),
      { index: i + 1, title: q.title ?? q.prompt ?? q.question ?? "" },
    ]),
  );

  const sliceStripBounds =
    !isPanorama && Number.isInteger(sliceIndex) && (Number(imageSliceCount) || 0) > 1
      ? resolveImageSliceStripBounds(emakis, sliceIndex, readingDirection)
      : null;
  const placementStripBounds = sliceStripBounds ?? stripBoundsForPointer ?? undefined;
  const fallbackRect = isPanorama
    ? (placementStripBounds?.spanPct
        ? { w: Math.max(0.5, Math.round((22 / 100) * placementStripBounds.spanPct * 100) / 100), h: 28 }
        : { w: 3, h: 28 })
    : DEFAULT_SLICE_EDIT_RECT;

  const placedQuestionIds = new Set(
    (mergedSpots || []).filter((s) => s.quizQuestionId).map((s) => s.quizQuestionId),
  );
  if (pendingBySpot) {
    for (const patch of pendingBySpot.values()) {
      if (patch.quizQuestionId && !patch.clearTarget && Number.isFinite(patch.x)) {
        placedQuestionIds.add(patch.quizQuestionId);
      }
    }
  }
  const { makeAnchorHandlers, makeRectFrameHandlers, makeResizeHandlers } = useSpotDragResize({
    editSlug, sliceIndex, isPanorama, percentFromPointer, dragOverrides,
    setDragOverrides, setResizingSpotId, layerRef,
    stripBoundsForPointer: placementStripBounds,
  });

  const handleQuizConfirm = ({ questionId, name }) => {
    if (!editSlug || !questionId) return;
    const pickerRect = isPanorama
      ? fallbackRect
      : (Number(imageSliceCount) || 0) > 1 ? DEFAULT_SLICE_EDIT_RECT : { w: 20, h: 10 };
    const inputIsStripLocalPercent = editLayerUsesStripLocalPercent(layerRef?.current, {
      isPanorama, stripBounds: placementStripBounds,
    });
    registerQuizTargetPlacement(editSlug, {
      questionId, name, x: placeDraft.x, y: placeDraft.y,
      ...(Number.isInteger(sliceIndex) ? { sliceIndex } : {}),
      sliceImageName, isPanorama, imageSliceCount, rect: pickerRect,
      stripBounds: placementStripBounds, readingDirection, emakis, inputIsStripLocalPercent,
    });
    const spotId = `quiz_target_${questionId}`;
    const pendingPatch = getPendingUpdatesForSlug(editSlug)?.get(spotId);
    const savedTarget = {
      x: pendingPatch?.x ?? placeDraft.x,
      y: pendingPatch?.y ?? placeDraft.y,
      rect: pendingPatch?.rect ?? pickerRect,
    };
    let displayOverride = { x: placeDraft.x, y: placeDraft.y, rect: pickerRect };
    if (isPanorama && placementStripBounds?.spanPct) {
      const displayed = mapPanoramaCoordToStrip(savedTarget, placementStripBounds, {
        includeRightEdge: true, skipPanoramaBoundsCheck: true,
      });
      if (displayed) {
        displayOverride = { x: displayed.x, y: displayed.y, rect: displayed.rect ?? pickerRect };
      }
    }
    setDragOverrides((prev) => ({ ...prev, [spotId]: displayOverride }));
    setPlaceDraft(null);
    setPlaceModeEnabled(true);
  };

  const handleSpotConfirm = (item) => {
    const { id, name, nameen, description } = item;
    if (!editSlug || !name) return;
    const inputIsStripLocalPercent = editLayerUsesStripLocalPercent(layerRef?.current, {
      isPanorama, stripBounds: placementStripBounds,
    });
    const panoramaPlace = quizPlacementStripToPanorama(placeDraft.x, placeDraft.y, undefined, {
      stripBounds: placementStripBounds,
      isPanorama,
      readingDirection,
      inputIsStripLocalPercent,
    });
    let resolvedSliceIndex = sliceIndex;
    let resolvedSliceImageName = sliceImageName;
    if (isPanorama && Array.isArray(emakis)) {
      const resolved = resolvePanoramaCoordToSlice(emakis, panoramaPlace.x, panoramaPlace.y, readingDirection);
      if (resolved?.sliceIndex != null) {
        resolvedSliceIndex = resolved.sliceIndex;
        const slice = emakis[resolved.sliceIndex];
        const href = typeof slice?.src === "string" ? slice.src : slice?.name ?? "";
        resolvedSliceImageName =
          extractSliceImageName({ src: href }, "") || slice?.name || `slice-${resolved.sliceIndex}`;
      }
    }
    if (!resolvedSliceImageName) return;
    const newSpotId = id || `spot-${Date.now()}`;
    registerNewSpot(editSlug, {
      spotId: newSpotId,
      ...(Number.isInteger(resolvedSliceIndex) ? { sliceIndex: resolvedSliceIndex } : {}),
      sliceImageName: resolvedSliceImageName, name, nameen,
      ...(description ? { description } : {}),
      x: panoramaPlace.x,
      y: panoramaPlace.y,
      panoramaX: panoramaPlace.x,
      panoramaY: panoramaPlace.y,
      isPanorama,
      imageSliceCount,
    });
    const savedRect = getPendingUpdatesForSlug(editSlug)?.get(newSpotId)?.rect;
    if (isPanorama && placementStripBounds?.spanPct && savedRect) {
      const displayed = mapPanoramaCoordToStrip(
        { x: panoramaPlace.x, y: panoramaPlace.y, rect: savedRect },
        placementStripBounds,
        { includeRightEdge: true, skipPanoramaBoundsCheck: true },
      );
      if (displayed) {
        setDragOverrides((prev) => ({
          ...prev,
          [newSpotId]: { x: displayed.x, y: displayed.y, rect: displayed.rect ?? savedRect },
        }));
      }
    }
    setPlaceDraft(null);
    setPlaceModeEnabled(true);
  };

  const placePopup =
    placeDraft != null && editModeType === "quiz" ? (
      <SpotQuizTargetPicker
        x={placeDraft.x} y={placeDraft.y} invZoom={invZoom}
        quizQuestions={quizQuestions} placedQuestionIds={placedQuestionIds}
        onCancel={() => setPlaceDraft(null)} onConfirm={handleQuizConfirm}
      />
    ) : placeDraft != null ? (
      <SpotPlaceNamePopup
        x={placeDraft.x} y={placeDraft.y} invZoom={invZoom}
        masterSpots={masterSpots} placedSpotIds={placedSpotIds}
        onCancel={() => setPlaceDraft(null)} onConfirm={handleSpotConfirm}
      />
    ) : null;

  const spotsForOverlay =
    editModeType === "quiz"
      ? (mergedSpots || []).filter((s) => s.quizQuestionId)
      : (mergedSpots || []).filter((s) => !s.quizQuestionId);

  const spotAnchorAndConnectors = spotsForOverlay.map((spot) => {
    const { currentX, currentY, currentRect } = resolveQuizFrameLayout(spot);
    const hasSpotRect = Boolean(dragOverrides[spot.id]?.rect ?? spot.rect);
    const currentBadgePos = dragOverrides[spot.id]?.badgePos ?? spot.badgePos ?? null;
    const useBadgePos = Boolean(currentBadgePos);
    const manualBadgePos = Boolean(dragOverrides[spot.id]?.badgePos ?? spot.badgePos);
    let guideX = -BADGE_GAP;
    let guideY = -BADGE_GAP;
    if (hasSpotRect) {
      guideX = currentX - currentRect.w / 2 < 10 ? RECT_BADGE_GAP : -RECT_BADGE_GAP;
      guideY = currentY - currentRect.h / 2 < 10 ? RECT_BADGE_GAP : -RECT_BADGE_GAP;
    } else {
      const measured = fallbackOffset(currentX, currentY);
      guideX = measured.guideX ?? -BADGE_GAP;
      guideY = measured.guideY ?? -BADGE_GAP;
    }
    const anchorHandlers = makeAnchorHandlers(spot, { manualBadgePos });
    return (
      <div key={`spot-edit-anchor-${spot.id}`} style={S_INLINE}>
        <div style={{ position: "absolute", left: `${currentX}%`, top: `${currentY}%` }}>
          <div
            data-spot-edit-anchor="1" aria-hidden="true" role="button" tabIndex={-1}
            style={S_ANCHOR}
            {...S_STOP}
            {...anchorHandlers}
            onPointerDown={(e) => { setActiveSpotId(spot.id); anchorHandlers.onPointerDown?.(e); }}
          >
            <span style={{ position: "absolute", left: "50%", top: 0, width: 1, height: 20, background: "#e11", transform: "translateX(-50%)" }} />
            <span style={{ position: "absolute", top: "50%", left: 0, height: 1, width: 20, background: "#e11", transform: "translateY(-50%)" }} />
          </div>
          {useBadgePos ? null : (
            <svg aria-hidden="true" style={S_SVG_OVERLAY} width={1} height={1}>
              <line x1={0} y1={0} x2={guideX} y2={guideY} stroke="rgba(225, 17, 17, 0.55)" strokeWidth={1} />
            </svg>
          )}
        </div>
        {useBadgePos ? (
          <svg aria-hidden="true" style={S_FULL_SVG}>
            <line
              x1={`${currentX}%`} y1={`${currentY}%`}
              x2={`${currentBadgePos.x}%`} y2={`${currentBadgePos.y}%`}
              stroke="rgba(225, 17, 17, 0.55)" strokeWidth={1}
            />
          </svg>
        ) : null}
      </div>
    );
  });

  const resizeFrames = spotsForOverlay.map((spot) => {
    const { currentX, currentY, currentRect } = resolveQuizFrameLayout(spot);
    const isResizing = resizingSpotId === spot.id;
    const isActive = activeSpotId === spot.id || isResizing;
    const frameHandlers = makeRectFrameHandlers(spot);
    const resizeHandlers = makeResizeHandlers(spot, { currentX, currentY, currentRect });
    const startFrameEdge = (e) => {
      e.stopPropagation();
      setActiveSpotId(spot.id);
      frameHandlers.onPointerDown?.(e);
    };
    const edgeBase = {
      position: "absolute", pointerEvents: "auto", cursor: "move", touchAction: "none", zIndex: 2,
    };
    const edgeHandlers = {
      onPointerDown: startFrameEdge,
      onPointerMove: frameHandlers.onPointerMove,
      onPointerUp: frameHandlers.onPointerUp,
      onPointerCancel: frameHandlers.onPointerCancel,
      ...S_STOP,
    };
    const qMeta = spot.quizQuestionId ? quizQuestionMetaById.get(String(spot.quizQuestionId)) : null;
    const shortTitle = qMeta?.title?.trim() || spot.name?.trim() || "";
    const badgeLabel = qMeta ? t("viewer.spotEditDev.quizFrameBadge", { n: qMeta.index }) : null;
    return (
      <div
        key={`spot-edit-rect-${spot.id}`}
        data-spot-edit-rect="1" aria-hidden="true"
        style={{
          position: "absolute", left: `${currentX}%`, top: `${currentY}%`,
          width: `${currentRect.w}%`, height: `${currentRect.h}%`,
          transform: "translate(-50%, -50%)", boxSizing: "border-box",
          pointerEvents: "none",
          zIndex: isResizing ? 62 : isActive ? 52 : 40,
          opacity: isActive ? 1 : 0.45,
        }}
      >
        <svg width="100%" height="100%" style={S_FRAME_SVG}>
          {isActive ? <rect x="0" y="0" width="100%" height="100%" fill="rgba(225, 17, 17, 0.14)" stroke="none" /> : null}
          <rect
            x="0" y="0" width="100%" height="100%" fill="none"
            stroke="rgba(225, 17, 17, 0.75)" strokeWidth={isActive ? 2 : 1}
            strokeDasharray={isActive ? undefined : "4 3"} vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div data-spot-edit-edge="top" style={{ ...edgeBase, left: 0, right: 0, top: -3, height: 6 }} {...edgeHandlers} />
        <div data-spot-edit-edge="bottom" style={{ ...edgeBase, left: 0, right: 0, bottom: -3, height: 6 }} {...edgeHandlers} />
        <div data-spot-edit-edge="left" style={{ ...edgeBase, top: 0, bottom: 0, left: -3, width: 6 }} {...edgeHandlers} />
        <div data-spot-edit-edge="right" style={{ ...edgeBase, top: 0, bottom: 0, right: -3, width: 6 }} {...edgeHandlers} />
        {spot.quizQuestionId && (badgeLabel || shortTitle) && (
          <div
            style={{
              position: "absolute", top: 2, left: 2, right: 2, display: "flex", alignItems: "center",
              gap: 4, pointerEvents: editModeType === "quiz" ? "auto" : "none",
            }}
          >
            {badgeLabel ? (
              <span
                style={{
                  ...S_BADGE_LABEL,
                  backgroundColor: isActive ? "rgba(185, 28, 28, 0.95)" : "rgba(120, 120, 120, 0.85)",
                }}
              >
                {badgeLabel}
              </span>
            ) : null}
            <div
              style={{
                ...S_BADGE_TITLE,
                backgroundColor: isActive ? "rgba(220, 38, 38, 0.88)" : "rgba(80, 80, 80, 0.75)",
              }}
              title={shortTitle}
            >
              {shortTitle}
            </div>
            {editModeType === "quiz" ? (
              <button
                type="button"
                title={t("viewer.spotEditDev.clearQuizFrame")}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  markQuizTargetCleared(editSlug, spot.quizQuestionId);
                  setDragOverrides((prev) => {
                    const next = { ...prev };
                    delete next[spot.id];
                    return next;
                  });
                }}
                style={{ ...S_CLEAR_BTN, transform: `scale(${invZoom})` }}
              >
                {t("viewer.spotEditDev.clearQuizFrameShort")}
              </button>
            ) : null}
          </div>
        )}
        <div
          data-spot-resize-handle="1" role="button" tabIndex={-1}
          style={{
            ...S_RESIZE,
            width: Math.max(14, 14 * invZoom), height: Math.max(14, 14 * invZoom),
            zIndex: isResizing ? 64 : 60, transform: `scale(${invZoom})`,
          }}
          onPointerDown={(e) => { e.stopPropagation(); setActiveSpotId(spot.id); resizeHandlers.onPointerDown?.(e); }}
          onPointerMove={resizeHandlers.onPointerMove}
          onPointerUp={resizeHandlers.onPointerUp}
          onPointerCancel={resizeHandlers.onPointerCancel}
          {...S_STOP}
        />
      </div>
    );
  });

  return (
    <>
      {placePopup}
      <div
        aria-hidden={placeDraft != null ? true : undefined}
        style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 50 }}
      >
        {resizeFrames}
        {spotAnchorAndConnectors}
      </div>
    </>
  );
}