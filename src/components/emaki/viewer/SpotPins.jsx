/**
 * SpotPins — 屏風の名所スポットピン（アノテーション）オーバーレイ（閲覧専用）。
 *
 * 親 section（position: relative）内に x / y%（スライス左上原点）でタグを重ねる。
 * 開発編集は SpotEditLayer が担当する。
 */
import { AppContext } from "@/context/AppContext";
import styles from "@/styles/SpotPins.module.css";
import { useRouter } from "next/router";
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import { BYOBU_SPOT_LIKE_INDEX_OFFSET } from "@/components/emaki/commentary/useByobuSpotCommentary";
import {
  useCallback,
  useContext,
  useMemo,
  useRef,
} from "react";

import {
  BADGE_GAP,
  transformOriginFor,
} from "./spotPins/spotPinsGeometry";
import { useSpotLayout } from "./spotPins/useSpotLayout";
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";

const SpotPins = ({
  spots,
  linkId,
  zoomScale = 1,
  sliceIndex,
  data,
  ebikiPickerEnabled = false,
  getSpotKindClass = undefined,
  onSelectSpot,
  selectedSpotId,
}) => {
  const { handleToId, chapterToggle } = useContext(AppContext);
  const router = useRouter();
  const { locale } = router;
  const { isEditSpotsMode: isEditMode } = useSpotEditQueryMode();

  const spotLikeIndexById = useMemo(() => {
    const emakis = data?.emakis;
    if (!Array.isArray(emakis)) return {};
    /** @type {Record<string, number>} */
    const map = {};
    let globalSpotIndex = 0;
    emakis.forEach((slice) => {
      if (slice?.cat !== "image" || !Array.isArray(slice.spots)) return;
      slice.spots.forEach((spot) => {
        if (!spot?.id) return;
        const id = String(spot.id);
        map[id] = BYOBU_SPOT_LIKE_INDEX_OFFSET + globalSpotIndex;
        globalSpotIndex += 1;
      });
    });
    return map;
  }, [data?.emakis]);

  const emakiId = data?.titleen;
  const emakiTitle = data?.title;

  const pinRefs = useRef(new Map());
  const suppressClickRef = useRef(false);
  const layerRef = useRef(null);

  const spotLabel = useCallback(
    (spot) => (locale === "en" && spot.nameen ? spot.nameen : spot.name),
    [locale],
  );

  const { offsets: offsetById } = useSpotLayout({
    layerRef,
    badgeRefs: pinRefs,
    mergedSpots: spots,
    dragOverrides: {},
    spotLabel,
    locale,
  });

  const layoutOffsets = offsetById;

  if (isEditMode || !spots?.length) {
    return null;
  }

  const goToScene = (e, spot) => {
    e.stopPropagation();
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (typeof handleToId === "function") handleToId(linkId);
    onSelectSpot?.(spot);
  };

  const invZoom = 1 / (zoomScale || 1);

  return (
    <div
      ref={layerRef}
      data-spotpins-layer="1"
      className={`${styles.layer}${chapterToggle ? "" : ` ${styles.hidden}`}`}
      style={{ zIndex: 20 }}
    >
      {spots.map((spot) => {
        if (spot.quizQuestionId || spot.hidden === true) {
          return <div key={spot.id} style={{ display: "contents" }} />;
        }
        const label = spotLabel(spot);
        const kindClass =
          getSpotKindClass === null
            ? ""
            : typeof getSpotKindClass === "function"
              ? getSpotKindClass(spot, styles) || ""
              : "";
        const currentX = spot.x;
        const currentY = spot.y;
        const currentRect = spot.rect ?? { w: 24, h: 20 };
        const hasSpotRect = Boolean(spot.rect);
        const currentBadgePos = spot.badgePos ?? null;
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
        const isSelected =
          selectedSpotId != null &&
          String(selectedSpotId) === String(spot.id);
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
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.currentTarget.click();
              }
            }}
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
              ...(isSelected
                ? {
                    boxShadow:
                      "0 0 0 2px #ff8c77, 0 2px 10px rgba(255, 140, 119, 0.45)",
                    filter: "brightness(1.08)",
                  }
                : null),
            }}
            title={label}
            aria-label={label}
            draggable={false}
            onClick={(e) => goToScene(e, spot)}
          >
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.label}>{label}</span>
            {!ebikiPickerEnabled && emakiId && spotLikeIndexById[String(spot.id)] != null ? (
              <>
                <span className={styles.likeDivider} aria-hidden="true" />
                <span
                  className={styles.likeSlot}
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onDoubleClick={(e) => e.stopPropagation()}
                >
                  <SceneLikeButton
                    titleen={emakiId}
                    title={emakiTitle}
                    chapter={
                      locale === "en"
                        ? spot.nameen || spot.name
                        : spot.name
                    }
                    index={spotLikeIndexById[String(spot.id)]}
                    variant="bar"
                  />
                </span>
              </>
            ) : null}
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
    </div>
  );
};

export default SpotPins;