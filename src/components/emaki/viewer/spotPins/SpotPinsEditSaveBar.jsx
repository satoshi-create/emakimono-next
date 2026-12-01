/**
 * SpotPinsEditSaveBar — 開発モード（?editSpots=1 / ?editQuiz=1）時の上部固定一括保存ツールバー。
 */
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "next-i18next";

import {
  claimEditBarHost,
  discardPendingForSlug,
  getEditModeType,
  getLastPlaceClick,
  getPendingUpdatesForSlug,
  getPlaceModeEnabled,
  releaseEditBarHost,
  setPlaceModeEnabled,
  subscribeEditModeType,
  subscribePendingUpdates,
  subscribePlaceClick,
  subscribePlaceMode,
} from "./spotPinsEditStore";
import { getSlugFromPath } from "./spotPinsGeometry";
import { savePendingUpdatesToApi } from "./spotPinsSaveClient";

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

/**
 * @param {object} props
 * @param {string} [props.slugOverride]
 * @param {string} [props.apiEndpoint]
 * @param {boolean} [props.isPanorama]
 * @param {string | null} [props.sliceImageName]
 */
export default function SpotPinsEditSaveBar({
  slugOverride,
  apiEndpoint = "/api/dev/update-spot",
  isPanorama = false,
  sliceImageName = null,
}) {
  const { t } = useTranslation("common");
  const { isEditSpotsMode: isEditMode } = useSpotEditQueryMode();
  const [isHost, setIsHost] = useState(false);
  const [, bump] = useState(0);
  const [saveStatus, setSaveStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [, placeModeBump] = useState(0);
  const [, placeClickBump] = useState(0);
  const [lastSaveMeta, setLastSaveMeta] = useState(null);

  const editModeType = useSyncExternalStore(
    subscribeEditModeType,
    getEditModeType,
    getEditModeType,
  );

  useEffect(() => {
    if (!isEditMode) return undefined;
    if (!claimEditBarHost()) return undefined;
    setIsHost(true);
    return () => {
      releaseEditBarHost();
      setIsHost(false);
    };
  }, [isEditMode]);

  useEffect(() => {
    if (!isEditMode || !isHost) return undefined;
    return subscribePendingUpdates(() => bump((n) => n + 1));
  }, [isEditMode, isHost]);

  useEffect(() => {
    if (!isEditMode || !isHost) return undefined;
    return subscribePlaceMode(() => placeModeBump((n) => n + 1));
  }, [isEditMode, isHost]);

  useEffect(() => {
    if (!isEditMode || !isHost) return undefined;
    return subscribePlaceClick(() => placeClickBump((n) => n + 1));
  }, [isEditMode, isHost]);

  useEffect(() => {
    if (!saveStatus) return undefined;
    const timer = setTimeout(() => setSaveStatus(null), 4000);
    return () => clearTimeout(timer);
  }, [saveStatus]);

  if (!isEditMode || !isHost) return null;

  const slug =
    slugOverride ??
    getSlugFromPath(
      typeof window !== "undefined" ? window.location.pathname : "",
    );
  const normalizedSlug = String(slug || "").trim().replace(/-/g, "_");
  let bySpot = getPendingUpdatesForSlug(normalizedSlug);
  if (!bySpot?.size && slug) {
    const fallbackBySpot = getPendingUpdatesForSlug(slug);
    if (fallbackBySpot?.size) {
      bySpot = fallbackBySpot;
    }
  }
  const count = bySpot ? bySpot.size : 0;
  const placeModeEnabled = getPlaceModeEnabled();
  const isQuizMode = editModeType === "quiz";
  const lastPlaceClick = getLastPlaceClick();
  const pendingQuizTargets = bySpot
    ? [...bySpot.values()]
        .filter(
          (p) =>
            p.quizQuestionId &&
            p.clearTarget !== true &&
            Number.isFinite(p.x) &&
            Number.isFinite(p.y),
        )
        .map((p) => ({
          id: p.quizQuestionId,
          x: p.x,
          y: p.y,
          w: p.rect?.w,
          h: p.rect?.h,
          scale: p.scale,
        }))
    : [];
  const devVerifyHud =
    process.env.NODE_ENV === "development"
      ? {
          mode: editModeType,
          place: placeModeEnabled ? "ON" : "OFF",
          layer: isPanorama
            ? "panorama"
            : sliceImageName || "slice",
          click: lastPlaceClick
            ? `${lastPlaceClick.x}% / ${lastPlaceClick.y}% @ ${lastPlaceClick.layer}`
            : "—",
          quizPending:
            pendingQuizTargets.length > 0
              ? pendingQuizTargets
                  .map(
                    (p) =>
                      `${p.id}:{x:${p.x},y:${p.y},w:${p.w ?? "—"},h:${p.h ?? "—"},scale:${p.scale ?? "—"}}`,
                  )
                  .join(" · ")
              : "—",
        }
      : null;

  const onSaveAll = async () => {
    let pendingBySpot = getPendingUpdatesForSlug(normalizedSlug);
    if (!pendingBySpot?.size && slug) {
      const fallbackBySpot = getPendingUpdatesForSlug(slug);
      if (fallbackBySpot?.size) {
        pendingBySpot = fallbackBySpot;
      }
    }
    const saveCount = pendingBySpot ? pendingBySpot.size : 0;
    if (!slug || !pendingBySpot?.size || saving) return;
    pendingBySpot.forEach((patch, spotId) => {
      if (!String(spotId).startsWith("quiz_target_")) return;
      const questionId =
        patch.quizQuestionId || String(spotId).replace(/^quiz_target_/, "");
      logQuizCoordDebug("QUIZ_COORD_SAVE", {
        questionId,
        slug: normalizedSlug,
        rawRect: patch.rect ?? null,
        normalizedOrSavedTarget: patch.clearTarget
          ? { clearTarget: true }
          : {
              x: patch.x,
              y: patch.y,
              ...(patch.rect ? { w: patch.rect.w, h: patch.rect.h } : {}),
              ...(Number.isFinite(patch.scale) ? { scale: patch.scale } : {}),
              ...(Number.isInteger(patch.sliceIndex)
                ? { sliceIndex: patch.sliceIndex }
                : {}),
            },
        naturalOrScrollSize: sampleScrollContainerMetrics(),
        source: "SpotPinsEditSaveBar.onSaveAll",
      });
    });
    setSaving(true);
    const result = await savePendingUpdatesToApi(normalizedSlug, apiEndpoint);
    if (result.meta) {
      setLastSaveMeta(result.meta);
    }
    if (result.ok) {
      setSaveStatus(
        t("viewer.spotEditDev.saveSuccess", { count: saveCount }),
      );
    } else if (result.status) {
      setSaveStatus(
        t("viewer.spotEditDev.saveFailedStatus", { status: result.status }),
      );
    } else {
      setSaveStatus(t("viewer.spotEditDev.saveFailed"));
    }
    setSaving(false);
  };

  const onDiscard = () => {
    if (saving) return;
    discardPendingForSlug(slug);
    setPlaceModeEnabled(false);
    setSaveStatus(null);
  };

  const onTogglePlaceMode = () => {
    setPlaceModeEnabled(!placeModeEnabled);
  };

  const placeButtonLabel = isQuizMode
    ? t("viewer.spotEditDev.placeQuizToggle", {
        state: placeModeEnabled
          ? t("viewer.spotEditDev.on")
          : t("viewer.spotEditDev.off"),
      })
    : t("viewer.spotEditDev.placeSpotToggle", {
        state: placeModeEnabled
          ? t("viewer.spotEditDev.on")
          : t("viewer.spotEditDev.off"),
      });

  const placeGuide = placeModeEnabled
    ? isQuizMode
      ? t("viewer.spotEditDev.guideQuiz")
      : t("viewer.spotEditDev.guideSpot")
    : null;

  const modeBtn = (mode, label) => ({
    padding: "4px 10px",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    border: "1px solid rgba(255,255,255,0.25)",
    backgroundColor:
      editModeType === mode ? "#54896a" : "rgba(255,255,255,0.12)",
    color: "#fff",
  });

  return typeof document !== "undefined"
    ? createPortal(
        <div
          role="toolbar"
          aria-label={t("viewer.spotEditDev.toolbarAria")}
          style={{
            position: "fixed",
            top: 12,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 20000,
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 14px",
            background: "rgb(20 20 20 / 0.94)",
            color: "#fff",
            fontSize: 13,
            borderRadius: 10,
            boxShadow: "0 4px 20px rgb(0 0 0 / 0.35)",
          }}
        >
          {saveStatus ? (
            <span role="status" aria-live="polite">
              {saveStatus}
            </span>
          ) : (
            <>
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: 6,
                  background: isQuizMode ? "#6b21a8" : "#2d6a4f",
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {isQuizMode
                  ? t("viewer.spotEditDev.modeQuiz")
                  : t("viewer.spotEditDev.modeSpot")}
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={onTogglePlaceMode}
                aria-pressed={placeModeEnabled}
                style={{
                  padding: "6px 12px",
                  background: placeModeEnabled ? "#54896a" : "transparent",
                  color: "#fff",
                  border: placeModeEnabled
                    ? "1px solid #54896a"
                    : "1px solid #888",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                {placeButtonLabel}
              </button>
              {placeGuide ? (
                <span style={{ fontSize: 12, color: "#ccc", maxWidth: 280 }}>
                  {placeGuide}
                </span>
              ) : null}
              {devVerifyHud ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    fontSize: 10,
                    fontFamily:
                      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                    color: "#9ae6b4",
                    lineHeight: 1.35,
                    maxWidth: 360,
                  }}
                >
                  <span>
                    verify · mode:{devVerifyHud.mode} · place:
                    {devVerifyHud.place} · layer:{devVerifyHud.layer}
                  </span>
                  <span>click: {devVerifyHud.click}</span>
                  {isQuizMode ? (
                    <span>quiz target (panorama %): {devVerifyHud.quizPending}</span>
                  ) : null}
                  {lastSaveMeta ? (
                    <span style={{ color: "#fcd34d" }}>
                      last save · spot:{lastSaveMeta.spotUpdateCount} →{" "}
                      {lastSaveMeta.spotJsonPath || "—"} · quiz:
                      {lastSaveMeta.quizUpdateCount} →{" "}
                      {lastSaveMeta.quizJsonPath || "—"}
                    </span>
                  ) : null}
                </div>
              ) : null}
              <button
                type="button"
                disabled={saving || count === 0}
                onClick={onSaveAll}
                style={{
                  padding: "6px 12px",
                  background: "#ff8c77",
                  color: "#111",
                  border: "none",
                  borderRadius: 6,
                  fontWeight: 600,
                  cursor: saving ? "wait" : "pointer",
                  opacity: count === 0 ? 0.5 : 1,
                }}
              >
                {t("viewer.spotEditDev.saveAll", { count })}
              </button>
              <button
                type="button"
                disabled={saving || count === 0}
                onClick={onDiscard}
                style={{
                  padding: "6px 12px",
                  background: "transparent",
                  color: "#ccc",
                  border: "1px solid #666",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                {t("viewer.spotEditDev.discard")}
              </button>
            </>
          )}
        </div>,
        document.body,
      )
    : null;
}