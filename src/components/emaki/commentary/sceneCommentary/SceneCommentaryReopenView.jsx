/**
 * コメントバー閉じ状態 — 再表示ピル。
 */
import styles from "@/styles/SceneCommentaryBar.module.css";
import { faBookOpen } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export function SceneCommentaryReopenView({
  shell,
  orientation,
  isLtr,
  showLabel,
  folkloreChrome,
}) {
  return (
    <div
      ref={shell.barRef}
      className={`${styles.reopenBar} ${isLtr ? styles.ltr : ""}`}
      data-orientation={orientation}
      data-fullscreen={shell.cardFloats ? "true" : "false"}
    >
      <button
        type="button"
        className={styles.reopenBtn}
        onClick={() => shell.setClosed(false)}
        aria-label={showLabel}
      >
        <FontAwesomeIcon icon={faBookOpen} />
        <span>{showLabel}</span>
      </button>
      {folkloreChrome}
    </div>
  );
}