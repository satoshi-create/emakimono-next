/**
 * コメントバー共通フッター（ページ番号・Share・カメラ・年表・段一覧・×）。
 * Portrait ではシーンアクションは本文直下へ移し、showShare=false のまま hidden 維持。
 */
import ShareButtons from "@/components/emaki/viewer/ShareButtons";
import GenjiHubLink from "@/components/genji/GenjiHubLink";
import KusouzuHubLink from "@/components/emaki/kusouzu/KusouzuHubLink";
import { connectGenjiChapters } from "@/utils/emakiChapterText";
import { resolveCommentaryShareTitle } from "@/components/emaki/commentary/sceneCommentaryBarShareTitle";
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

const TIMELINE_ERA_ALIAS = {
  "azuchi-momoyama-edo": "aduchimomoyama",
  "azuchi-momoyama": "aduchimomoyama",
};
const normalizeTimelineEraen = (eraen) =>
  TIMELINE_ERA_ALIAS[eraen] || eraen;

const iconBtnClass =
  "inline-flex h-7 w-7 min-h-7 min-w-7 shrink-0 items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[var(--clr-text-muted,#666)] text-[0.9rem] cursor-pointer transition-[color,transform] duration-200 ease-out hover:text-[var(--clr-accent)] hover:scale-[1.08] [@media(pointer:coarse)]:h-[30px] [@media(pointer:coarse)]:w-[30px] [@media(pointer:coarse)]:min-h-[30px] [@media(pointer:coarse)]:min-w-[30px]";

const actionClusterClass =
  "inline-flex shrink-0 items-center gap-1.5 [&_button]:h-7 [&_button]:w-7 [&_button]:min-h-7 [&_button]:min-w-7 [&_button]:p-0 [&_button]:rounded-[var(--radius-control,6px)] [@media(pointer:coarse)]:[&_button]:h-[30px] [@media(pointer:coarse)]:[&_button]:w-[30px]";

export function SceneCommentaryBarFooterView({
  shell,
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
  hideSceneActions = false,
  showCloseButton = false,
  showSectionIndex = false,
  onOpenSectionIndexModal = null,
  extraActionsEnd = null,
  onClose = null,
  footerClassName = "",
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
    <div
      className={`hidden w-full items-center justify-between gap-2 border-t border-black/[0.06] px-3.5 py-2 ${footerClassName}`.trim()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {sectionPageLabel ? (
          <span
            className="scb-section-page-indicator shrink-0 rounded-[var(--radius-badge,4px)] bg-slate-400/20 px-2 py-0.5 text-[0.72rem] font-semibold leading-snug tracking-wide text-slate-600 whitespace-nowrap"
            aria-label={pageAria}
          >
            {sectionPageLabel}
          </span>
        ) : null}
        {showHubLinks && emaki.isGenji && emaki.current?.genji_chapter ? (
          <GenjiHubLink
            genjieslug={
              connectGenjiChapters(emaki.current.genji_chapter, "path") ||
              undefined
            }
            variant="icon"
            linkClassName="inline-flex shrink-0 items-center gap-0.5 border-none bg-transparent px-0 text-[0.72rem] font-semibold leading-normal text-[var(--clr-text-muted,#666)] no-underline transition-colors hover:text-[var(--era-accent,#ff8c77)] hover:underline"
          />
        ) : null}
        {showHubLinks && emaki.isKusouzu ? (
          <KusouzuHubLink
            variant="icon"
            linkClassName="inline-flex shrink-0 items-center gap-0.5 border-none bg-transparent px-0 text-[0.72rem] font-semibold leading-normal text-[var(--clr-text-muted,#666)] no-underline transition-colors hover:text-[var(--era-accent,#ff8c77)] hover:underline"
          />
        ) : null}
      </div>
      {(showShare || emaki.eraen || showSectionIndex || showCloseButton || extraActionsEnd) ? (
        <div className={actionClusterClass}>
          {extraActionsEnd}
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
                    className={iconBtnClass}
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
                      className={iconBtnClass}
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
              className={iconBtnClass}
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
              className={iconBtnClass}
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
      ) : null}
    </div>
  );
}