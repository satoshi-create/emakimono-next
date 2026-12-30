/**
 * コメントバー共通ヘッダー（段タイトル＋Like）。
 */
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import ShareButtons from "@/components/emaki/viewer/ShareButtons";
import { resolveCommentaryShareTitle } from "@/components/emaki/commentary/sceneCommentaryBarShareTitle";
import {
  SCB_TITLE_ACTIONS,
  SCB_TITLE_BTN,
  SCB_TITLE_LINE,
} from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import { faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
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
  // スマホ縦画面ズーム中は右端の縦積みバーへ Like を移すためヘッダーから非表示
  hideSceneActions = false,
  showShareInHeader = false,
  navIndex,
  openPolaroidModal,
  baseShareTitle = "",
  spotDisplay,
  locale,
  onAskAi = null,
  isAskingAi = false,
  titleLineClassName = "",
  titleBtnClassName = "",
  titleClassName = "",
  titleActionsClassName = "",
  titleOnly = false,
}) {
  const currentShareTitle = showShareInHeader
    ? resolveCommentaryShareTitle({
        baseShareTitle,
        byobu,
        spotDisplay,
        emaki,
        locale,
      })
    : "";

  const askAiLabel =
    t("zoomLayer.askAi", { defaultValue: "Ask AI" }) || "Ask AI";

  const canLike = byobu.isByobuSpotMode
    ? byobu.activeByobuSpot && byobu.spotLikeSceneIndex != null
    : emaki.current != null;

  const showTitleActions =
    !titleOnly &&
    ((!hideSceneActions && (canLike || showShareInHeader)) || onAskAi);

  return (
    <div
      className={`${SCB_TITLE_LINE} flex w-full min-w-0 box-border items-center ${titleOnly ? "justify-start" : "justify-between"} gap-2 px-3 pt-1 pb-0.5 ${titleLineClassName}`.trim()}
    >
        <div
          role="button"
          tabIndex={0}
          className={`${SCB_TITLE_BTN} min-w-0 w-full flex-1 cursor-pointer border-none bg-transparent p-0 text-left ${titleBtnClassName}`.trim()}
          onClick={() => {
            if (
              typeof window !== "undefined" &&
              window.getSelection?.()?.toString()
            )
              return;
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
            className={`block min-w-0 max-w-full truncate text-[0.9rem] font-bold leading-snug ${titleClassName}`.trim()}
            style={{ color: "var(--era-text)" }}
          >
            {chapterTitle}
          </span>
        </div>
        {showTitleActions ? (
        <div
          className={`${SCB_TITLE_ACTIONS} ml-auto flex shrink-0 items-center justify-end gap-1 [&_button]:h-7 [&_button]:w-7 [&_button]:min-h-7 [&_button]:min-w-7 [&_button]:rounded-[var(--radius-control,6px)] [&_button]:p-0 [@media(pointer:coarse)]:[&_button]:h-[30px] [@media(pointer:coarse)]:[&_button]:w-[30px] ${titleActionsClassName}`.trim()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {!hideSceneActions && canLike ? (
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
          {showShareInHeader && !hideSceneActions ? (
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
          {onAskAi ? (
            <button
              type="button"
              className="inline-flex h-7 w-7 min-h-7 min-w-7 shrink-0 items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent p-0 text-[var(--clr-text-muted,#666)] text-[0.9rem] cursor-pointer transition-[color,transform] duration-200 ease-out hover:text-[var(--clr-accent)] hover:scale-[1.08] disabled:opacity-50 disabled:cursor-default [@media(pointer:coarse)]:h-[30px] [@media(pointer:coarse)]:w-[30px] [@media(pointer:coarse)]:min-h-[30px] [@media(pointer:coarse)]:min-w-[30px]"
              onClick={onAskAi}
              disabled={Boolean(isAskingAi)}
              aria-label={askAiLabel}
              title={askAiLabel}
            >
              <FontAwesomeIcon icon={faWandMagicSparkles} />
            </button>
          ) : null}
        </div>
        ) : null}
    </div>
  );
}