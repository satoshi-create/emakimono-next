/**
 * コメントバー閉じ状態 — 再表示ピル + quizFab スロット（全画面時は右下隅の1行コンパクト）。
 */
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import { faBookOpen } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export function SceneCommentaryReopenView({
  shell,
  orientation,
  isLtr,
  showLabel,
  quizFab,
  folkloreChrome,
}) {
  return (
    <div
      ref={shell.barRef}
      className={`${styles.reopenBar} ${isLtr ? styles.ltr : ""}`}
      data-orientation={orientation}
      data-fullscreen={shell.cardFloats ? "true" : "false"}
    >
      {quizFab}
      <button
        type="button"
        className={styles.reopenBtn}
        onClick={() => shell.setClosed(false)}
        aria-label={showLabel}
      >
        <FontAwesomeIcon icon={faBookOpen} aria-hidden="true" />
        <span>{showLabel}</span>
      </button>
      {folkloreChrome}
    </div>
  );
}