/**
 * コメントバー共通ヘッダー（タイトル・件数・Like・Share・カメラ・×）。
 * 通常表示・ズームイン展開で同一構造。× はズーム展開時のみ titleActions 末尾に並列。
 */
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import ShareButtons from "@/components/emaki/viewer/ShareButtons";
import GenjiHubLink from "@/components/genji/GenjiHubLink";
import KusouzuHubLink from "@/components/emaki/kusouzu/KusouzuHubLink";
import { connectGenjiChapters } from "@/utils/emakiChapterText";
import { resolveCommentaryShareTitle } from "@/components/emaki/commentary/sceneCommentaryBarShareTitle";
import styles from "@/styles/SceneCommentaryBar.module.css";
import {
  faClockRotateLeft,
  faList,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import dynamic from "next/dynamic";
import Link from "next/link";

const EmakiEraTimeline = dynamic(
  () => import("@/components/chronology/EmakiEraTimeline"),
  { ssr: false }
);

// 年表データの eraen は aduchimomoyama。絵巻データ側の別名を正規化する
const TIMELINE_ERA_ALIAS = {
  "azuchi-momoyama-edo": "aduchimomoyama",
  "azuchi-momoyama": "aduchimomoyama",
};
const normalizeTimelineEraen = (eraen) =>
  TIMELINE_ERA_ALIAS[eraen] || eraen;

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
  sectionPageLabel = null,
  showHubLinks = true,
  showShare = true,
  // スマホ縦画面ズーム中は右端の縦積みバーへ Like / Share を移すため、
  // コメンタリーバー側のヘッダーからは非表示にする（他条件では従来表示）。
  hideSceneActions = false,
  showCloseButton = false,
  showSectionIndex = false,
  onOpenSectionIndexModal = null,
  extraActions = null,
  onClose = null,
  titleLineClassName = "",
  titleBtnClassName = "",
  titleClassName = "",
  titleActionsClassName = "",
  sectionPageClassName = "",
}) {
  const currentShareTitle = resolveCommentaryShareTitle({
    baseShareTitle,
    byobu,
    spotDisplay,
    emaki,
    locale,
  });

  const pageAria = byobu.isByobuSpotMode
    ? locale === "ja"
      ? `見どころ ${sectionPageLabel}`
      : `Highlight ${sectionPageLabel}`
    : emaki.contentTab === "panel"
      ? locale === "ja"
        ? `場面 ${sectionPageLabel}`
        : `Panel ${sectionPageLabel}`
      : locale === "ja"
        ? `段 ${sectionPageLabel}`
        : `Section ${sectionPageLabel}`;

  return (
    <div className={`${styles.titleLine} ${titleLineClassName}`.trim()}>
      {/* テキスト選択・コピーを許可するため button ではなく role="button" の div で描画 */}
      <div
        role="button"
        tabIndex={0}
        className={`${styles.titleBtn} ${titleBtnClassName}`.trim()}
        onClick={() => {
          // ドラッグ選択直後のクリックで折りたたみが誤発火しないよう選択中は無視
          if (typeof window !== "undefined" && window.getSelection?.()?.toString()) return;
          toggleExpanded();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleExpanded();
          }
        }}
        aria-expanded={shell.expanded}
        aria-label={
          shell.expanded
            ? t("viewer.closeDetails")
            : t("viewer.seeDetailsOfSection")
        }
      >
        <span
          className={`${styles.title} ${titleClassName}`.trim()}
          style={{ color: "var(--era-text)" }}
        >
          {chapterTitle}
        </span>
      </div>
      {showHubLinks && emaki.isGenji && emaki.current?.genji_chapter ? (
        <GenjiHubLink
          genjieslug={
            connectGenjiChapters(emaki.current.genji_chapter, "path") ||
            undefined
          }
          variant="icon"
          linkClassName={styles.genjiGuidePill}
        />
      ) : null}
      {showHubLinks && emaki.isKusouzu ? (
        <KusouzuHubLink
          variant="icon"
          linkClassName={styles.genjiGuidePill}
        />
      ) : null}
      <div
        className={`${styles.titleActions} ${titleActionsClassName}`.trim()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {sectionPageLabel ? (
          <span
            className={`${styles.sectionPageIndicator} ${sectionPageClassName}`.trim()}
            aria-label={pageAria}
          >
            {sectionPageLabel}
          </span>
        ) : null}
        {extraActions}
        {!hideSceneActions && (byobu.isByobuSpotMode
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
        {showShare && !hideSceneActions ? (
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
        ) : null}
        {emaki.eraen ? (
          <EmakiEraTimeline
            eraen={normalizeTimelineEraen(emaki.eraen)}
            t={t}
            trigger={(open) =>
              open ? (
                <button
                  type="button"
                  className={styles.floatCloseBtn}
                  onClick={open}
                  aria-haspopup="dialog"
                  aria-label={t("timeline.viewEraTimeline")}
                  title={t("timeline.viewEraTimeline")}
                >
                  <FontAwesomeIcon icon={faClockRotateLeft} />
                </button>
              ) : (
                <Link href="/timeline">
                  <a
                    className={styles.floatCloseBtn}
                    aria-label={t("timeline.viewEraTimeline")}
                    title={t("timeline.viewEraTimeline")}
                  >
                    <FontAwesomeIcon icon={faClockRotateLeft} />
                  </a>
                </Link>
              )
            }
          />
        ) : null}
        {showSectionIndex && onOpenSectionIndexModal ? (
          <button
            type="button"
            className={styles.floatCloseBtn}
            onClick={onOpenSectionIndexModal}
            aria-label={t("viewer.sectionList")}
            title={t("viewer.sectionList")}
          >
            <FontAwesomeIcon icon={faList} />
          </button>
        ) : null}
        {showCloseButton ? (
          <button
            type="button"
            className={styles.floatCloseBtn}
            onClick={() => {
              if (onClose) {
                onClose();
                return;
              }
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
        ) : null}
      </div>
    </div>
  );
}
