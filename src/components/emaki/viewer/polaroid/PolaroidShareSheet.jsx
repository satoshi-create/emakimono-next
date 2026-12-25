import { useTranslation } from "next-i18next";
import React from "react";
import styles from "@/components/emaki/viewer/polaroid/polaroidModalStyles";
import polaroidAnim from "./PolaroidModal.anim.module.css";

const optionBtnStyle = {
  display: "flex",
  width: "100%",
  alignItems: "center",
  justifyContent: "space-between",
  borderRadius: "0",
  border: "1px solid #e0e0e0",
  background: "#fafafa",
  padding: "12px 14px",
  textAlign: "left",
  fontSize: "14px",
  color: "#222222",
  cursor: "pointer",
  transition: "all 0.15s ease",
};

const cancelBtnStyle = {
  marginTop: "6px",
  width: "100%",
  borderRadius: "0",
  border: "none",
  background: "transparent",
  padding: "10px",
  textAlign: "center",
  fontSize: "13px",
  color: "#888888",
  cursor: "pointer",
};

/**
 * ポラロイド画像の保存・SNS共有・動画書き出し用ボトムシートダイアログ
 */
export function PolaroidShareSheet({
  isOpen,
  onClose,
  sheetMode,
  shareStep,
  setShareStep,
  src,
  isEn,
  isRecording,
  recordingProgress,
  canShareFiles,
  handleDownload,
  handleShareCopy,
  handleGenerateVideo,
  handleShareVideo,
  getShareTextPayload,
  setFeedbackMessage,
}) {
  const { t } = useTranslation("common");
  if (!isOpen) return null;

  return (
    <div
      className={`${styles.shareSheetOverlay} ${polaroidAnim?.polaroidShareOverlay || ""}`}
    >
      <div
        className={`${styles.shareSheetContent} ${polaroidAnim?.polaroidShareContent || ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        {shareStep === "select" ? (
          <>
            <div className="mb-1 text-center text-sm font-semibold text-[#333]">
              {sheetMode === "save" ? t("polaroid.shareSheet.selectSaveFormat") : t("polaroid.shareSheet.selectSharePurpose")}
            </div>
            {sheetMode === "save" ? (
              <>
                {/* 4:5 ポラロイド静止画保存 */}
                <button
                  type="button"
                  style={optionBtnStyle}
                  disabled={!src}
                  onClick={() => {
                    handleDownload("polaroid");
                    onClose();
                  }}
                >
                  <span style={{ fontWeight: 600 }}>
                    {t("polaroid.shareSheet.polaroidImageTitle")}
                  </span>
                  <span style={{ fontSize: "12px", color: "#666" }}>
                    {t("polaroid.shareSheet.polaroidImageDesc")}
                  </span>
                </button>
                {/* 9:16 縦型フル画面静止画保存 */}
                <button
                  type="button"
                  style={optionBtnStyle}
                  disabled={!src || isRecording}
                  onClick={() => {
                    handleDownload("reel");
                    onClose();
                  }}
                >
                  <span style={{ fontWeight: 600 }}>
                    {t("polaroid.shareSheet.fullScreenTitle")}
                  </span>
                  <span style={{ fontSize: "12px", color: "#666" }}>
                    {t("polaroid.shareSheet.fullScreenDesc")}
                  </span>
                </button>
                {/* 9:16 5秒ループ動画生成・保存 */}
                <button
                  type="button"
                  disabled={!src || isRecording}
                  onClick={handleGenerateVideo}
                  style={{
                    ...optionBtnStyle,
                    ...(isRecording
                      ? { background: "#f0f7ff", borderColor: "#90caf9" }
                      : {}),
                  }}
                >
                  <span style={{ fontWeight: 600 }}>
                    {isRecording ? t("polaroid.shareSheet.recordingVideo", { progress: recordingProgress }) : t("polaroid.shareSheet.loopVideoTitle")}
                  </span>
                  <span style={{ fontSize: "12px", color: "#666" }}>
                    {t("polaroid.shareSheet.loopVideoDesc")}
                  </span>
                </button>
              </>
            ) : (
              <>
                {/* X (Twitter) 向け画像コピー */}
                <button
                  type="button"
                  style={optionBtnStyle}
                  disabled={!src}
                  onClick={() => handleShareCopy("x")}
                >
                  <span style={{ fontWeight: 600 }}>
                    {t("polaroid.shareSheet.xShareTitle")}
                  </span>
                  <span style={{ fontSize: "12px", color: "#666" }}>
                    {t("polaroid.shareSheet.xShareDesc")}
                  </span>
                </button>
                {/* Instagram リール向け画像コピー */}
                <button
                  type="button"
                  style={optionBtnStyle}
                  disabled={!src || isRecording}
                  onClick={() => handleShareCopy("reel")}
                >
                  <span style={{ fontWeight: 600 }}>
                    {t("polaroid.shareSheet.igShareTitle")}
                  </span>
                  <span style={{ fontSize: "12px", color: "#666" }}>
                    {t("polaroid.shareSheet.igShareDesc")}
                  </span>
                </button>
                {/* ショート動画向け動画生成＆共有/保存 */}
                <button
                  type="button"
                  disabled={!src || isRecording}
                  onClick={handleShareVideo}
                  style={{
                    ...optionBtnStyle,
                    ...(isRecording
                      ? { background: "#f0f7ff", borderColor: "#90caf9" }
                      : {}),
                  }}
                >
                  <span style={{ fontWeight: 600 }}>
                    {isRecording ? t("polaroid.shareSheet.recordingVideo", { progress: recordingProgress }) : canShareFiles ? t("polaroid.shareSheet.shortVideoShareTitle") : t("polaroid.shareSheet.shortVideoSaveTitle")}
                  </span>
                  <span style={{ fontSize: "12px", color: "#666" }}>
                    {canShareFiles ? t("polaroid.shareSheet.shortVideoShareDesc") : t("polaroid.shareSheet.shortVideoSaveDesc")}
                  </span>
                </button>
              </>
            )}
            <button
              type="button"
              style={cancelBtnStyle}
              onClick={() => {
                onClose();
                setShareStep("select");
              }}
            >
              {t("polaroid.shareSheet.cancel")}
            </button>
          </>
        ) : (
          /* クリップボード貼付案内ステップ */
          <>
            <div className="mb-1 text-center text-sm font-semibold text-[#2e7d32]">
              {t("polaroid.shareSheet.imageCopied")}
            </div>
            <p style={{ fontSize: "12px", color: "#666", margin: "4px 0 8px", lineHeight: "1.4" }}>
              <>{t("polaroid.shareSheet.pasteStep1")}<br />{t("polaroid.shareSheet.pasteStep2")}</>
            </p>
            <div
              style={{
                background: "#f8f9fa",
                border: "1px solid #e9ecef",
                padding: "12px 14px",
                borderRadius: "0",
                fontSize: "13px",
                lineHeight: "1.6",
                color: "#212529",
                maxHeight: "160px",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
                textAlign: "left",
              }}
            >
              {getShareTextPayload()}
            </div>
            <button
              type="button"
              style={{
                ...optionBtnStyle,
                justifyContent: "center",
                background: "#1976d2",
                color: "#fff",
                fontWeight: "bold",
              }}
              onClick={async () => {
                const text = getShareTextPayload();
                await navigator.clipboard.writeText(text);
                setFeedbackMessage(t("polaroid.shareSheet.captionCopied"));
                onClose();
                setShareStep("select");
              }}
            >
              {t("polaroid.shareSheet.copyCaptionAndClose")}
            </button>
            <button
              type="button"
              style={cancelBtnStyle}
              onClick={() => {
                onClose();
                setShareStep("select");
              }}
            >
              {isEn ? "Close" : "閉じる"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
export default PolaroidShareSheet;
