import { getLocalizedSpotName } from "@/utils/emakiDisplayTitle";
/**
 * SpotEditLayer — 開発時（?editSpots=1 / ?editQuiz=1）のみマウントする編集専用レイヤ。
 * 配置ヒット面・ピン編集・SpotEditOverlay・保存バーを SpotPins から分離して担う。
 */
import { AppContext } from "@/context/AppContext";
import styles from "@/styles/SpotPins.module.css";
import { useRouter } from "next/router";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import SpotEditOverlay from "./SpotEditOverlay";
import SpotPinsEditSaveBar from "./SpotPinsEditSaveBar";
import {
  BADGE_GAP,
  extractSliceImageName,
  getSlugFromPath,
  transformOriginFor,
} from "./spotPinsGeometry";
import {
  ensurePlaceModeOnEditEnter,
  getPlacedSpotIdsForSlug,
  setEditModeType,
} from "./spotPinsEditStore";
import {
  ALL_QUIZZES,
  findQuizForScrollKey,
  getAllQuizzesForDev,
} from "@/data/quiz/index";
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";
import { useSpotLayout } from "./useSpotLayout";
import { useSpotPinsEditor } from "./useSpotPinsEditor";

const QUIZ_EDIT_ACCENT = "#2563eb";

function getSliceImageNameFromLayer(layerEl) {
  if (!layerEl) return null;
  let el = layerEl;
  let img = null;
  for (let depth = 0; depth < 4 && el; depth += 1) {
    img = el.querySelector("img");
    if (img) break;
    el = el.parentElement;
  }
  const baseHref =
    typeof window !== "undefined" ? window.location.href : "";
  return extractSliceImageName(img, baseHref);
}

export default function SpotEditLayer({
  spots,
  linkId: _linkId,
  zoomScale = 1,
  sliceIndex,
  data,
  ebikiPickerEnabled: _ebikiPickerEnabled = false,
  masterSpots = [],
  getSpotKindClass = undefined,
  slugOverride,
  apiEndpoint = "/api/dev/update-spot",
  onSelectSpot: _onSelectSpot,
  selectedSpotId: _selectedSpotId,
  isPanorama = false,
}) {
  const { chapterToggle } = useContext(AppContext);
  const router = useRouter();
  const { locale } = router;

  const resolveSlug = useCallback(() => {
    if (slugOverride) return slugOverride;
    if (typeof window !== "undefined") {
      return getSlugFromPath(window.location.pathname);
    }
    return getSlugFromPath(String(router.asPath || "").split("?")[0]);
  }, [slugOverride, router.asPath]);

  const { isQuizEditMode, isEditSpotsMode: isEditMode } = useSpotEditQueryMode();

  useLayoutEffect(() => {
    if (!isEditMode) return;
    setEditModeType(isQuizEditMode ? "quiz" : "spot");
    ensurePlaceModeOnEditEnter();
  }, [isEditMode, isQuizEditMode]);

  const imageSliceCount = useMemo(() => {
    const emakis = data?.emakis;
    if (!Array.isArray(emakis)) return 1;
    return emakis.filter((slice) => slice?.cat === "image").length || 1;
  }, [data?.emakis]);

  const quizQuestions = useMemo(() => {
    const quizList =
      process.env.NODE_ENV === "development" || isQuizEditMode
        ? getAllQuizzesForDev()
        : ALL_QUIZZES;
    return findQuizForScrollKey(data, quizList)?.questions ?? [];
  }, [data, isQuizEditMode]);

  const layerRef = useRef(null);
  const [sliceImageName, setSliceImageName] = useState(null);
  const pinRefs = useRef(new Map());

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const name = getSliceImageNameFromLayer(layer);
    if (name) setSliceImageName(name);
  }, [sliceIndex, spots]);

  const effectiveSliceIndex = Number.isInteger(sliceIndex) ? sliceIndex : null;
  const editSlug = isEditMode ? resolveSlug() : "";

  const {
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
    layerNeedsFront: layerNeedsFrontFromEditor,
    percentFromPointer,
    handleLayerPointerDown,
    handlePlaceSurfacePointerDown,
    getPinEditHandlers,
    activeSpotId,
    setActiveSpotId,
    stripBoundsForPointer,
  } = useSpotPinsEditor({
    isEditMode,
    isPanorama,
    spots,
    sliceIndex,
    effectiveSliceIndex,
    editSlug,
    sliceImageName,
    zoomScale,
    layerRef,
    quizQuestions,
    emakis: data?.emakis,
    readingDirection:
      data?.readingDirection === "ltr" ? "ltr" : "rtl",
  });

  const layerNeedsFront =
    Boolean(layerNeedsFrontFromEditor) || resizingSpotId != null;

  const spotLabel = useCallback(
    (spot) => getLocalizedSpotName(spot, locale),
    [locale],
  );

  const { offsets: offsetById } = useSpotLayout({
    layerRef,
    badgeRefs: pinRefs,
    mergedSpots,
    dragOverrides,
    spotLabel,
    locale,
  });

  const layoutOffsets = offsetById;

  if (!isEditMode) {
    return null;
  }

  const invZoom = 1 / (zoomScale || 1);

  return (
    <>
      <SpotPinsEditSaveBar
        slugOverride={slugOverride}
        apiEndpoint={apiEndpoint}
        isPanorama={isPanorama}
        sliceImageName={sliceImageName}
      />
      <div
        ref={layerRef}
        data-spot-edit-layer="1"
        data-spotpins-layer="1"
        className={`${styles.layer}${chapterToggle ? "" : ` ${styles.hidden}`}`}
        style={{
          position: "absolute",
          inset: 0,
          overflow: "visible",
          zIndex: placeModeOn ? 58 : layerNeedsFront ? 57 : 55,
          ...(placeModeOn
            ? { pointerEvents: "auto", cursor: "crosshair" }
            : { pointerEvents: "auto" }),
        }}
        onPointerDown={
          placeModeOn && placeDraft == null
            ? handleLayerPointerDown
            : undefined
        }
      >
        {placeModeOn && placeDraft == null ? (
          <div
            aria-hidden
            data-spot-place-surface="1"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 0,
              cursor: "crosshair",
              pointerEvents: "auto",
            }}
            onPointerDown={handlePlaceSurfacePointerDown}
          />
        ) : null}
        {mergedSpots.map((spot) => {
          if (spot.quizQuestionId) {
            return <div key={spot.id} style={{ display: "contents" }} />;
          }
          const pinEditHandlers = getPinEditHandlers(spot);
          const isQuizHiddenSpot = spot.hidden === true;
          const label = spotLabel(spot);
          const kindClass =
            getSpotKindClass === null
              ? ""
              : typeof getSpotKindClass === "function"
                ? getSpotKindClass(spot, styles) || ""
                : "";
          const currentX = dragOverrides[spot.id]?.x ?? spot.x;
          const currentY = dragOverrides[spot.id]?.y ?? spot.y;
          const currentRect =
            dragOverrides[spot.id]?.rect ?? spot.rect ?? { w: 24, h: 20 };
          const hasSpotRect = Boolean(
            dragOverrides[spot.id]?.rect ?? spot.rect,
          );
          const currentBadgePos =
            dragOverrides[spot.id]?.badgePos ?? spot.badgePos ?? null;
          const useBadgePos = Boolean(currentBadgePos);
          const RECT_BADGE_GAP = 6;
          let offsetX;
          let offsetY;
          if (hasSpotRect) {
            const rw = currentRect.w;
            const rh = currentRect.h;
            const flipX = currentX - rw / 2 < 10;
            const flipY = currentY - rh / 2 < 10;
            if (flipX) {
              offsetX = `calc(${rw / 2}% + ${RECT_BADGE_GAP}px)`;
            } else {
              offsetX = `calc(-${rw / 2}% - 100% - ${RECT_BADGE_GAP}px)`;
            }
            if (flipY) {
              offsetY = `calc(${rh / 2}% + ${RECT_BADGE_GAP}px)`;
            } else {
              offsetY = `calc(-${rh / 2}% - 100% - ${RECT_BADGE_GAP}px)`;
            }
          } else {
            const measured =
              layoutOffsets[spot.id] ??
              {
                offsetX: `calc(-100% - ${BADGE_GAP}px)`,
                offsetY: `calc(-100% - ${BADGE_GAP}px)`,
              };
            offsetX = measured.offsetX;
            offsetY = measured.offsetY;
          }
          const isDragging = draggingSpotId === spot.id;
          const pinButton = (
            <div
              data-spot-pin="1"
              role="button"
              tabIndex={0}
              ref={(el) => {
                if (el) pinRefs.current.set(spot.id, el);
                else pinRefs.current.delete(spot.id);
              }}
              className={`${styles.pin} ${kindClass}`}
              style={{
                ...(useBadgePos
                  ? {
                      position: "absolute",
                      left: `${currentBadgePos.x}%`,
                      top: `${currentBadgePos.y}%`,
                      transform: `translate(-50%, -50%) scale(${invZoom})`,
                      transformOrigin: "center center",
                    }
                  : {
                      left: 0,
                      top: 0,
                      transform: `translate(${offsetX}, ${offsetY}) scale(${invZoom})`,
                      transformOrigin: transformOriginFor(offsetX, offsetY),
                    }),
                cursor: isDragging ? "grabbing" : "grab",
                touchAction: "none",
                zIndex: 10,
                ...(isQuizHiddenSpot
                  ? {
                      boxShadow:
                        "0 0 0 2px #2563eb, 0 2px 10px rgba(37, 99, 235, 0.35)",
                    }
                  : null),
              }}
              title={label}
              aria-label={label}
              draggable={false}
              onPointerDown={pinEditHandlers?.onPointerDown}
              onPointerMove={pinEditHandlers?.onPointerMove}
              onPointerUp={pinEditHandlers?.onPointerUp}
              onPointerCancel={pinEditHandlers?.onPointerCancel}
            >
              <span
                className={styles.dot}
                aria-hidden="true"
                style={
                  isQuizHiddenSpot
                    ? {
                        backgroundColor: QUIZ_EDIT_ACCENT,
                        borderColor: QUIZ_EDIT_ACCENT,
                      }
                    : undefined
                }
              />
              <span className={styles.label}>{label}</span>
              <span
                role="button"
                aria-label="削除"
                style={{
                  marginLeft: 4,
                  padding: "0 4px",
                  fontSize: 12,
                  lineHeight: 1,
                  cursor: "pointer",
                  userSelect: "none",
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
                onClick={(e) => pinEditHandlers?.handleDeleteSpot(e, spot)}
              >
                ×
              </span>
            </div>
          );
          return (
            <div key={spot.id} style={{ display: "contents" }}>
              <div
                style={{
                  position: "absolute",
                  left: `${currentX}%`,
                  top: `${currentY}%`,
                }}
              >
                {!useBadgePos ? pinButton : null}
              </div>
              {useBadgePos ? pinButton : null}
            </div>
          );
        })}
        <SpotEditOverlay
          editSlug={editSlug}
          sliceIndex={sliceIndex}
          sliceImageName={sliceImageName}
          invZoom={invZoom}
          placeDraft={placeDraft}
          setPlaceDraft={setPlaceDraft}
          mergedSpots={mergedSpots}
          dragOverrides={dragOverrides}
          setDragOverrides={setDragOverrides}
          layerRef={layerRef}
          stripBoundsForPointer={stripBoundsForPointer}
          masterSpots={masterSpots}
          placedSpotIds={getPlacedSpotIdsForSlug(editSlug)}
          percentFromPointer={percentFromPointer}
          resizingSpotId={resizingSpotId}
          setResizingSpotId={setResizingSpotId}
          isPanorama={isPanorama}
          imageSliceCount={imageSliceCount}
          editModeType={editModeType}
          quizQuestions={quizQuestions}
          readingDirection={
            data?.readingDirection === "ltr" ? "ltr" : "rtl"
          }
          emakis={data?.emakis}
          spotLabel={spotLabel}
          activeSpotId={activeSpotId}
          setActiveSpotId={setActiveSpotId}
        />
      </div>
    </>
  );
}