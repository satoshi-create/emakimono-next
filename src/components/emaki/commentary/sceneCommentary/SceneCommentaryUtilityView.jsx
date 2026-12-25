/**
 * コメントバー下部 — quizFab・屏風ナビ・絵引・目次・閉じる。
 */
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
import { ByobuSpotFooterNav } from "@/components/emaki/commentary/ByobuSpotCommentaryView";
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import { faList } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export function SceneCommentaryUtilityView({
  quizFab,
  byobu,
  allSpots,
  locale,
  emaki,
  isFolkloreOpen,
  isPlayMode,
  folkloreToggleLabel,
  onIdleActivity,
  setIsFolkloreOpen,
  shell,
  hasMultipleSections,
  t,
}) {
  return (
    <div className={styles.utilityActions}>
      {quizFab}
      <ByobuSpotFooterNav
        isByobuSpotMode={byobu.isByobuSpotMode}
        activeByobuSpot={byobu.activeByobuSpot}
        allSpots={allSpots}
        spotActiveIndex={byobu.spotActiveIndex}
        locale={locale}
        handleNavigateSpot={byobu.handleNavigateSpot}
        prevSpot={byobu.prevSpot}
        nextSpot={byobu.nextSpot}
      />
      <div className={styles.utilityActionsEnd}>
        <FolkloreToggleButton
          count={emaki.folkloreCount}
          open={isFolkloreOpen}
          disabled={isPlayMode}
          label={folkloreToggleLabel}
          onToggle={() => {
            onIdleActivity?.();
            setIsFolkloreOpen((v) => {
              const next = !v;
              if (next) shell.setViewMode("commentary");
              return next;
            });
          }}
        />
        {hasMultipleSections ? (
          <button
            type="button"
            className={`${styles.listBtn} ${
              shell.viewMode === "index" ? styles.listBtnActive : ""
            }`}
            onClick={() => {
              setIsFolkloreOpen(false);
              shell.setViewMode((v) =>
                v === "index" ? "commentary" : "index"
              );
            }}
            aria-label={
              shell.viewMode === "index"
                ? t("viewer.backToCommentary")
                : t("viewer.sectionList")
            }
            aria-expanded={shell.viewMode === "index"}
            title={
              shell.viewMode === "index"
                ? t("viewer.backToCommentary")
                : t("viewer.sectionList")
            }
          >
            <FontAwesomeIcon icon={faList} />
          </button>
        ) : null}
      </div>
    </div>
  );
}