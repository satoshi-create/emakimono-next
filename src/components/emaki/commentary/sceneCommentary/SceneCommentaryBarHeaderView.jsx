/**
 * コメントバー ヘッダー（タイトル・Like・Share・地図ピル）。
 */
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import ShareButtons from "@/components/emaki/viewer/ShareButtons";
import GenjiHubLink from "@/components/genji/GenjiHubLink";
import KusouzuHubLink from "@/components/emaki/kusouzu/KusouzuHubLink";
import { connectGenjiChapters } from "@/utils/emakiChapterText";
import { resolveCommentaryShareTitle } from "@/components/emaki/commentary/sceneCommentaryBarShareTitle";
import styles from "@/styles/SceneCommentaryBar.module.css";
import { faLocationDot } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export function SceneCommentaryBarHeaderView({
  shell,
  chapterTitle,
  toggleExpanded,
  t,
  emaki,
  byobu,
  titleen,
  title,
  baseShareTitle,
  spotDisplay,
  locale,
  navIndex,
  openPolaroidModal,
  activeGeoSpot,
  onOpenMapDrawer,
  onIdleActivity,
}) {
  const currentShareTitle = resolveCommentaryShareTitle({
    baseShareTitle,
    byobu,
    spotDisplay,
    emaki,
    locale,
  });

  return (
      <div className={styles.titleLine}>
        <button
          type="button"
          className={styles.titleBtn}
          onClick={toggleExpanded}
          aria-expanded={shell.expanded}
          aria-label={
            shell.expanded
              ? t("viewer.closeDetails")
              : t("viewer.seeDetailsOfSection")
          }
        >
          <span className={styles.title} style={{ color: "var(--era-text)" }}>
            {chapterTitle}
          </span>
        </button>
        {emaki.isGenji && emaki.current?.genji_chapter ? (
          <GenjiHubLink
            genjieslug={
              connectGenjiChapters(emaki.current.genji_chapter, "path") ||
              undefined
            }
            variant="icon"
            linkClassName={styles.genjiGuidePill}
          />
        ) : null}
        {emaki.isKusouzu ? (
          <KusouzuHubLink
            variant="icon"
            linkClassName={styles.genjiGuidePill}
          />
        ) : null}
        <div
          className={styles.titleActions}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {(byobu.isByobuSpotMode
            ? byobu.activeByobuSpot && byobu.spotLikeSceneIndex != null
            : emaki.current != null) ? (
            <SceneLikeButton
              titleen={titleen}
              title={title}
              chapter={
                byobu.isByobuSpotMode
                  ? byobu.activeByobuSpot?.name
                  : emaki.current?.chapter
              }
              index={
                byobu.isByobuSpotMode
                  ? byobu.spotLikeSceneIndex
                  : emaki.current?.linkId
              }
              variant="bar"
            />
          ) : null}
          <ShareButtons
            variant="share"
            navIndex={
              byobu.isByobuSpotMode
                ? byobu.activeByobuSpotEntry?.linkId ?? navIndex
                : navIndex
            }
            emakiId={titleen}
            openPolaroidModal={openPolaroidModal}
            shareTitle={currentShareTitle}
            spotId={
              byobu.isByobuSpotMode && byobu.activeByobuSpot?.id
                ? String(byobu.activeByobuSpot.id)
                : undefined
            }
          />
          {activeGeoSpot && onOpenMapDrawer ? (
            <button
              type="button"
              className={styles.timelineBtn}
              onClick={() => {
                onIdleActivity?.();
                onOpenMapDrawer();
              }}
              aria-label={
                locale === "en"
                  ? `View ${activeGeoSpot.nameEn || activeGeoSpot.nameJa} on Kyoto Map`
                  : `${activeGeoSpot.nameJa}を京都マップで見る`
              }
              title={
                locale === "en"
                  ? `View ${activeGeoSpot.nameEn || activeGeoSpot.nameJa} on Kyoto Map`
                  : `${activeGeoSpot.nameJa}を京都マップで見る`
              }
            >
              <FontAwesomeIcon
                icon={faLocationDot}
                style={{ color: "#c2410c" }}
              />
            </button>
          ) : null}
        </div>
      </div>
  );
}