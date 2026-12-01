/**
 * SpotEditOverlay — 開発時のみの名所編集用オーバーレイ（基準点・枠・新規配置 UI）。
 */
import SpotPlaceNamePopup from "./SpotPlaceNamePopup";
import SpotQuizTargetPicker from "./SpotQuizTargetPicker";
import { BADGE_GAP, fallbackOffset } from "./spotPinsGeometry";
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
  resolveImageSliceStripBounds,
} from "./spotEditGeometry";
import { extractSliceImageName } from "./spotPinsGeometry";
import { useEffect } from "react";
import { useTranslation } from "next-i18next";
import { useSpotDragResize } from "./useSpotDragResize";

const DEBUG_SPOT_ADD = false;

function logDebug(tag, ...args) {
  if (!DEBUG_SPOT_ADD) return;
  const time = performance.now().toFixed(1);
  console.log(
    `%c[${time}ms][${tag}]`,
    "color: #3b82f6; font-weight: bold;",
    ...args,
  );
}

const DEBUG_QUIZ_PICKER = false;
function logQuizDebug(tag, ...args) {
  if (!DEBUG_QUIZ_PICKER) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

const DEBUG_QUIZ_COORD = false;
function logQuizCoordDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

function sampleScrollContainerMetrics(layerEl) {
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
    ...(layerEl
      ? {
          layerClientWidth: layerEl.clientWidth,
          layerClientHeight: layerEl.clientHeight,
        }
      : {}),
  };
}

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
    let currentRect =
      dragOverrides[spot.id]?.rect ?? spot.rect ?? DEFAULT_SLICE_EDIT_RECT;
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

  useEffect(() => {
    if (placeDraft == null) return;
    logQuizDebug("[QUIZ_OVERLAY]", "placeDraft set", {
      placeDraft,
      editModeType,
      quizQuestionsLength: quizQuestions.length,
      isPanorama,
    });
  }, [placeDraft, editModeType, quizQuestions.length, isPanorama]);

  useEffect(() => {
    logQuizDebug("[QUIZ_OVERLAY]", "render", {
      placeDraft,
      editModeType,
      quizQuestionsLength: quizQuestions.length,
      isPanorama,
    });
  }, [placeDraft, editModeType, quizQuestions.length, isPanorama]);

  const sliceStripBounds =
    !isPanorama &&
    Number.isInteger(sliceIndex) &&
    (Number(imageSliceCount) || 0) > 1
      ? resolveImageSliceStripBounds(emakis, sliceIndex, readingDirection)
      : null;
  const stripBoundsForPlacement = sliceStripBounds ?? undefined;
  const placementStripBounds =
    stripBoundsForPlacement ?? stripBoundsForPointer ?? undefined;

  const placedQuestionIds = new Set();
  (mergedSpots || []).forEach((s) => {
    if (s.quizQuestionId) placedQuestionIds.add(s.quizQuestionId);
  });
  if (pendingBySpot) {
    for (const patch of pendingBySpot.values()) {
      if (
        patch.quizQuestionId &&
        !patch.clearTarget &&
        Number.isFinite(patch.x)
      ) {
        placedQuestionIds.add(patch.quizQuestionId);
      }
    }
  }
  const {
    makeAnchorHandlers,
    makeRectFrameHandlers,
    makeResizeHandlers,
  } = useSpotDragResize({
    editSlug,
    sliceIndex,
    isPanorama,
    percentFromPointer,
    dragOverrides,
    setDragOverrides,
    setResizingSpotId,
    layerRef,
    stripBoundsForPointer: placementStripBounds,
  });

  /** pointer は各要素の onPointerDown で止める（後置 spread で上書きしない） */
  const stopBubbleNoPointer = {
    onMouseDown: (e) => e.stopPropagation(),
    onTouchStart: (e) => e.stopPropagation(),
  };

  const placePopup =
    placeDraft != null && editModeType === "quiz" ? (
      <SpotQuizTargetPicker
        x={placeDraft.x}
        y={placeDraft.y}
        invZoom={invZoom}
        quizQuestions={quizQuestions}
        placedQuestionIds={placedQuestionIds}
        onCancel={() => setPlaceDraft(null)}
        onConfirm={({ questionId, name }) => {
          if (!editSlug || !questionId) return;
          const pickerRect = isPanorama
            ? { w: 6, h: 12 }
            : (Number(imageSliceCount) || 0) > 1
              ? DEFAULT_SLICE_EDIT_RECT
              : { w: 20, h: 10 };
          const inputIsStripLocalPercent = editLayerUsesStripLocalPercent(
            layerRef?.current,
            { isPanorama, stripBounds: placementStripBounds },
          );
          registerQuizTargetPlacement(editSlug, {
            questionId,
            name,
            x: placeDraft.x,
            y: placeDraft.y,
            ...(Number.isInteger(sliceIndex) ? { sliceIndex } : {}),
            sliceImageName,
            isPanorama,
            imageSliceCount,
            rect: pickerRect,
            stripBounds: placementStripBounds,
            readingDirection,
            emakis,
            inputIsStripLocalPercent,
          });
          const spotId = `quiz_target_${questionId}`;
          const pendingPatch = getPendingUpdatesForSlug(editSlug)?.get(spotId);
          const savedTarget = {
            x: pendingPatch?.x ?? placeDraft.x,
            y: pendingPatch?.y ?? placeDraft.y,
            rect: pendingPatch?.rect ?? pickerRect,
          };
          let displayOverride = {
            x: placeDraft.x,
            y: placeDraft.y,
            rect: pickerRect,
          };
          if (isPanorama && placementStripBounds?.spanPct) {
            const displayed = mapPanoramaCoordToStrip(
              savedTarget,
              placementStripBounds,
              {
                includeRightEdge: true,
                skipPanoramaBoundsCheck: true,
              },
            );
            if (displayed) {
              displayOverride = {
                x: displayed.x,
                y: displayed.y,
                rect: displayed.rect ?? pickerRect,
              };
            }
          }
          setDragOverrides((prev) => ({
            ...prev,
            [spotId]: displayOverride,
          }));
          logQuizCoordDebug("QUIZ_COORD_SAVE", {
            questionId,
            slug: editSlug,
            rawRect: {
              placeDraft,
              pickerRect,
              displayOverride,
            },
            normalizedOrSavedTarget: pendingPatch
              ? {
                  x: pendingPatch.x,
                  y: pendingPatch.y,
                  ...(pendingPatch.rect
                    ? { w: pendingPatch.rect.w, h: pendingPatch.rect.h }
                    : {}),
                  ...(Number.isFinite(pendingPatch.scale)
                    ? { scale: pendingPatch.scale }
                    : {}),
                  ...(Number.isInteger(pendingPatch.sliceIndex)
                    ? { sliceIndex: pendingPatch.sliceIndex }
                    : {}),
                }
              : savedTarget,
            naturalOrScrollSize: sampleScrollContainerMetrics(
              layerRef?.current,
            ),
            source: "SpotEditOverlay.quizPlacementConfirm",
          });
          setPlaceDraft(null);
          setPlaceModeEnabled(true);
        }}
      />
    ) : placeDraft != null ? (
      <SpotPlaceNamePopup
        x={placeDraft.x}
        y={placeDraft.y}
        invZoom={invZoom}
        masterSpots={masterSpots}
        placedSpotIds={placedSpotIds}
        onCancel={() => setPlaceDraft(null)}
        onConfirm={(item) => {
          const { id, name, nameen, description } = item;
          logDebug("ADD_MASTER_SPOT", {
            slug: editSlug,
            sliceIndexProp: sliceIndex,
            sliceImageName,
            item,
          });
          if (!editSlug || !name) return;
          let resolvedSliceIndex = sliceIndex;
          let resolvedSliceImageName = sliceImageName;
          if (isPanorama && Array.isArray(emakis)) {
            const resolved = resolvePanoramaCoordToSlice(
              emakis,
              placeDraft.x,
              placeDraft.y,
              readingDirection,
            );
            if (resolved?.sliceIndex != null) {
              resolvedSliceIndex = resolved.sliceIndex;
              const slice = emakis[resolved.sliceIndex];
              const href =
                typeof slice?.src === "string" ? slice.src : slice?.name ?? "";
              resolvedSliceImageName =
                extractSliceImageName({ src: href }, "") ||
                slice?.name ||
                `slice-${resolved.sliceIndex}`;
            }
          }
          if (!resolvedSliceImageName) return;
          const spotId = id || `spot-${Date.now()}`;
          registerNewSpot(editSlug, {
            spotId,
            ...(Number.isInteger(resolvedSliceIndex)
              ? { sliceIndex: resolvedSliceIndex }
              : {}),
            sliceImageName: resolvedSliceImageName,
            name,
            nameen,
            ...(description ? { description } : {}),
            x: placeDraft.x,
            y: placeDraft.y,
            isPanorama,
            imageSliceCount,
          });
          setPlaceDraft(null);
          setPlaceModeEnabled(true);
        }}
      />
    ) : null;

  const spotsForOverlay =
    editModeType === "quiz"
      ? (mergedSpots || []).filter((s) => s.quizQuestionId)
      : (mergedSpots || []).filter((s) => !s.quizQuestionId);

  const spotAnchorAndConnectors = spotsForOverlay.map((spot) => {
    const { currentX, currentY, currentRect } = resolveQuizFrameLayout(spot);
    const hasSpotRect = Boolean(dragOverrides[spot.id]?.rect ?? spot.rect);
    const currentBadgePos =
      dragOverrides[spot.id]?.badgePos ?? spot.badgePos ?? null;
    const useBadgePos = Boolean(currentBadgePos);
    const manualBadgePos = Boolean(
      dragOverrides[spot.id]?.badgePos ?? spot.badgePos,
    );

    let guideX = -BADGE_GAP;
    let guideY = -BADGE_GAP;
    if (hasSpotRect) {
      const { w: rw, h: rh } = currentRect;
      const flipX = currentX - rw / 2 < 10;
      const flipY = currentY - rh / 2 < 10;
      guideX = flipX ? RECT_BADGE_GAP : -RECT_BADGE_GAP;
      guideY = flipY ? RECT_BADGE_GAP : -RECT_BADGE_GAP;
    } else {
      const measured = fallbackOffset(currentX, currentY);
      guideX = measured.guideX ?? -BADGE_GAP;
      guideY = measured.guideY ?? -BADGE_GAP;
    }

    const anchorHandlers = makeAnchorHandlers(spot, { manualBadgePos });

    return (
      <div key={`spot-edit-anchor-${spot.id}`} style={{ display: "contents" }}>
        <div
          style={{
            position: "absolute",
            left: `${currentX}%`,
            top: `${currentY}%`,
          }}
        >
        <div
          data-spot-edit-anchor="1"
          aria-hidden="true"
          role="button"
          tabIndex={-1}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 20,
            height: 20,
              marginLeft: -10,
              marginTop: -10,
              cursor: "move",
              pointerEvents: "auto",
              touchAction: "none",
              zIndex: 50,
            }}
            {...stopBubbleNoPointer}
            {...anchorHandlers}
            onPointerDown={(e) => {
              setActiveSpotId(spot.id);
              anchorHandlers.onPointerDown?.(e);
            }}
          >
            <span
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                width: 1,
                height: 20,
                background: "#e11",
                transform: "translateX(-50%)",
              }}
            />
            <span
              style={{
                position: "absolute",
                top: "50%",
                left: 0,
                height: 1,
                width: 20,
                background: "#e11",
                transform: "translateY(-50%)",
              }}
            />
          </div>
          {useBadgePos ? null : (
            <svg
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                overflow: "visible",
                pointerEvents: "none",
                zIndex: 1,
              }}
              width={1}
              height={1}
            >
              <line
                x1={0}
                y1={0}
                x2={guideX}
                y2={guideY}
                stroke="rgba(225, 17, 17, 0.55)"
                strokeWidth={1}
              />
            </svg>
          )}
        </div>
        {useBadgePos ? (
          <svg
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "100%",
              height: "100%",
              overflow: "visible",
              pointerEvents: "none",
              zIndex: 1,
            }}
          >
            <line
              x1={`${currentX}%`}
              y1={`${currentY}%`}
              x2={`${currentBadgePos.x}%`}
              y2={`${currentBadgePos.y}%`}
              stroke="rgba(225, 17, 17, 0.55)"
              strokeWidth={1}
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
    const resizeHandlers = makeResizeHandlers(spot, {
      currentX,
      currentY,
      currentRect,
    });
    const qMeta = spot.quizQuestionId
      ? quizQuestionMetaById.get(String(spot.quizQuestionId))
      : null;
    const shortTitle =
      qMeta?.title?.trim() || spot.name?.trim() || "";
    const badgeLabel = qMeta
      ? t("viewer.spotEditDev.quizFrameBadge", { n: qMeta.index })
      : null;

    return (
      <div
        key={`spot-edit-rect-${spot.id}`}
        data-spot-edit-rect="1"
        aria-hidden="true"
        role="button"
        tabIndex={-1}
        style={{
          position: "absolute",
          left: `${currentX}%`,
          top: `${currentY}%`,
          width: `${currentRect.w}%`,
          height: `${currentRect.h}%`,
          transform: "translate(-50%, -50%)",
          boxSizing: "border-box",
          pointerEvents: "auto",
          cursor: "move",
          touchAction: "none",
          zIndex: isResizing ? 62 : isActive ? 52 : 40,
          opacity: isActive ? 1 : 0.45,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          setActiveSpotId(spot.id);
          frameHandlers.onPointerDown?.(e);
        }}
        onPointerMove={frameHandlers.onPointerMove}
        onPointerUp={frameHandlers.onPointerUp}
        onPointerCancel={frameHandlers.onPointerCancel}
        {...stopBubbleNoPointer}
      >
        <svg
          width="100%"
          height="100%"
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          {isActive ? (
            <rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill="rgba(225, 17, 17, 0.14)"
              stroke="none"
            />
          ) : null}
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="none"
            stroke="rgba(225, 17, 17, 0.75)"
            strokeWidth={isActive ? 2 : 1}
            strokeDasharray={isActive ? undefined : "4 3"}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {spot.quizQuestionId && (badgeLabel || shortTitle) && (
          <div
            style={{
              position: "absolute",
              top: 2,
              left: 2,
              right: 2,
              display: "flex",
              alignItems: "center",
              gap: 4,
              pointerEvents: editModeType === "quiz" ? "auto" : "none",
            }}
          >
            {badgeLabel ? (
              <span
                style={{
                  flexShrink: 0,
                  padding: "2px 6px",
                  backgroundColor: isActive
                    ? "rgba(185, 28, 28, 0.95)"
                    : "rgba(120, 120, 120, 0.85)",
                  color: "#ffffff",
                  fontSize: "10px",
                  fontWeight: 800,
                  lineHeight: 1.2,
                  borderRadius: "999px",
                  userSelect: "none",
                }}
              >
                {badgeLabel}
              </span>
            ) : null}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                padding: "2px 6px",
                backgroundColor: isActive
                  ? "rgba(220, 38, 38, 0.88)"
                  : "rgba(80, 80, 80, 0.75)",
                color: "#ffffff",
                fontSize: "11px",
                fontWeight: 700,
                lineHeight: 1.3,
                borderRadius: "3px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                userSelect: "none",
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
                style={{
                  flexShrink: 0,
                  padding: "2px 5px",
                  fontSize: 10,
                  fontWeight: 600,
                  background: "rgba(0,0,0,0.75)",
                  color: "#fca5a5",
                  border: "1px solid rgba(252,165,165,0.5)",
                  borderRadius: 3,
                  cursor: "pointer",
                  transform: `scale(${invZoom})`,
                  transformOrigin: "100% 0",
                }}
              >
                {t("viewer.spotEditDev.clearQuizFrameShort")}
              </button>
            ) : null}
          </div>
        )}
        <div
          data-spot-resize-handle="1"
          role="button"
          tabIndex={-1}
          style={{
            position: "absolute",
            right: -6,
            bottom: -6,
            width: Math.max(14, 14 * invZoom),
            height: Math.max(14, 14 * invZoom),
            background: "#e11",
            cursor: "nwse-resize",
            pointerEvents: "auto",
            touchAction: "none",
            zIndex: isResizing ? 64 : 60,
            transform: `scale(${invZoom})`,
            transformOrigin: "100% 100%",
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            setActiveSpotId(spot.id);
            resizeHandlers.onPointerDown?.(e);
          }}
          onPointerMove={resizeHandlers.onPointerMove}
          onPointerUp={resizeHandlers.onPointerUp}
          onPointerCancel={resizeHandlers.onPointerCancel}
          {...stopBubbleNoPointer}
        />
      </div>
    );
  });

  return (
    <>
      {placePopup}
      <div
        aria-hidden={placeDraft != null ? true : undefined}
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          zIndex: 50,
        }}
      >
        {resizeFrames}
        {spotAnchorAndConnectors}
      </div>
    </>
  );
}