/**
 * SpotPinsEditSaveBar — 開発モード（?editSpots=1）時の上部固定一括保存ツールバー。
 */
import { useRouter } from "next/router";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "next-i18next";

import {
  claimEditBarHost,
  discardPendingForSlug,
  getEditModeType,
  getPendingUpdatesForSlug,
  getPlaceModeEnabled,
  releaseEditBarHost,
  savePendingUpdatesToApi,
  setEditModeType,
  setPlaceModeEnabled,
  subscribeEditModeType,
  subscribePendingUpdates,
  subscribePlaceMode,
} from "./spotPinsEditStore";
import { getSlugFromPath } from "./spotPinsGeometry";

/**
 * @param {object} props
 * @param {string} [props.slugOverride]
 * @param {string} [props.apiEndpoint]
 */
export default function SpotPinsEditSaveBar({
  slugOverride,
  apiEndpoint = "/api/dev/update-spot",
}) {
  const router = useRouter();
  const { t } = useTranslation("common");
  const isEditMode =
    process.env.NODE_ENV === "development" && router.query.editSpots === "1";
  const [isHost, setIsHost] = useState(false);
  const [, bump] = useState(0);
  const [saveStatus, setSaveStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [, placeModeBump] = useState(0);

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
    setSaving(true);
    const result = await savePendingUpdatesToApi(normalizedSlug, apiEndpoint);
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
              <button
                type="button"
                style={modeBtn("spot")}
                aria-pressed={editModeType === "spot"}
                onClick={() => setEditModeType("spot")}
              >
                {t("viewer.spotEditDev.modeSpot")}
              </button>
              <button
                type="button"
                style={modeBtn("quiz")}
                aria-pressed={editModeType === "quiz"}
                onClick={() => setEditModeType("quiz")}
              >
                {t("viewer.spotEditDev.modeQuiz")}
              </button>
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