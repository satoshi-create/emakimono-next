/**
 * コメントバー共通ヘッダー（段タイトル＋Like）。
 */
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import {
  SCB_TITLE_ACTIONS,
  SCB_TITLE_BTN,
  SCB_TITLE_LINE,
} from "@/components/emaki/commentary/sceneCommentaryBarStyles";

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
  titleLineClassName = "",
  titleBtnClassName = "",
  titleClassName = "",
  titleActionsClassName = "",
  extraActions = null,
}) {
  return (
    <div
      className={`${SCB_TITLE_LINE} flex w-full min-w-0 box-border items-start justify-between gap-2 px-3.5 pt-1.5 pb-1 ${titleLineClassName}`.trim()}
    >
        <div
          role="button"
          tabIndex={0}
          className={`${SCB_TITLE_BTN} min-w-0 flex-1 cursor-pointer border-none bg-transparent p-0 text-left ${titleBtnClassName}`.trim()}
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
            className={`block min-w-0 max-w-full break-words text-[0.9rem] font-bold leading-snug ${titleClassName}`.trim()}
            style={{ color: "var(--era-text)" }}
          >
            {chapterTitle}
          </span>
        </div>
        <div
          className={`${SCB_TITLE_ACTIONS} shrink-0 [&_button]:h-7 [&_button]:w-7 [&_button]:min-h-7 [&_button]:min-w-7 [&_button]:rounded-[var(--radius-control,6px)] [&_button]:p-0 [@media(pointer:coarse)]:[&_button]:h-[30px] [@media(pointer:coarse)]:[&_button]:w-[30px] ${titleActionsClassName}`.trim()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {!hideSceneActions &&
          (byobu.isByobuSpotMode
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
          {extraActions}
        </div>
    </div>
  );
}