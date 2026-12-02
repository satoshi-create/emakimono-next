/**
 * コメントバー下部 — quizFab・屏風ナビ・絵引・目次・年表・閉じる。
 */
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
import { ByobuSpotFooterNav } from "@/components/emaki/commentary/ByobuSpotCommentaryView";
import styles from "@/styles/SceneCommentaryBar.module.css";
import { faList, faTimeline, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import dynamic from "next/dynamic";
import Link from "next/link";

const EmakiEraTimeline = dynamic(
  () => import("@/components/chronology/EmakiEraTimeline"),
  { ssr: false }
);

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
        {emaki.eraen ? (
          <EmakiEraTimeline
            eraen={emaki.eraen}
            t={t}
            trigger={(open) =>
              open ? (
                <button
                  type="button"
                  className={styles.timelineBtn}
                  onClick={open}
                  aria-haspopup="dialog"
                  aria-label={t("timeline.embedTitle")}
                  title={t("timeline.embedTitle")}
                >
                  <FontAwesomeIcon icon={faTimeline} />
                </button>
              ) : (
                <Link href="/timeline">
                  <a
                    className={styles.timelineBtn}
                    aria-label={t("timeline.embedTitle")}
                    title={t("timeline.embedTitle")}
                  >
                    <FontAwesomeIcon icon={faTimeline} />
                  </a>
                </Link>
              )
            }
          />
        ) : null}
        <button
          type="button"
          className={styles.closeBtn}
          onClick={() => {
            shell.setViewMode("commentary");
            shell.setClosed(true);
          }}
          aria-label={t("viewer.closeCommentaryBar", {
            defaultValue:
              locale === "en"
                ? "Close commentary bar"
                : "解説バーを閉じる",
          })}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
    </div>
  );
}