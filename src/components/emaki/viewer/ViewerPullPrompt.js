import styles from "@/components/emaki/viewer/viewerPullPromptStyles";
import { useTranslation } from "next-i18next";

// ---------------------------------------------------------------------------
// 1. プレゼンテーション（Presentation）
// ---------------------------------------------------------------------------
// 中盤プル: 共有コピー / 中盤フィードバック誘導。永続化・表示条件は useEmakiPrompts 側。

/**
 * Mid-session / end pull CTAs (share copy, mid feedback).
 * @param {"share"|"mid_feedback"} props.mode
 */
const ViewerPullPrompt = ({
  mode,
  isVisible,
  onPrimary,
  onDismiss,
  primaryLabel,
}) => {
  const { t } = useTranslation("common");

  // ---------------------------------------------------------------------------
  // 2. 文言・ラベル（Derived copy）
  // ---------------------------------------------------------------------------
  const text =
    mode === "share"
      ? t("pullPrompt.shareText")
      : t("pullPrompt.midFeedbackText");

  const primary =
    primaryLabel ||
    (mode === "share" ? t("pullPrompt.shareAction") : t("pullPrompt.midFeedbackAction"));

  return (
    <div
      className={`${styles.prompt} ${isVisible ? "" : styles.hidden}`}
      role="status"
      aria-live="polite"
    >
      <p className={styles.text}>{text}</p>
      <button type="button" className={styles.openBtn} onClick={onPrimary}>
        {primary}
      </button>
      <button
        type="button"
        className={styles.closeBtn}
        onClick={onDismiss}
        aria-label={t("pullPrompt.dismiss")}
      >
        ×
      </button>
    </div>
  );
};

export default ViewerPullPrompt;
