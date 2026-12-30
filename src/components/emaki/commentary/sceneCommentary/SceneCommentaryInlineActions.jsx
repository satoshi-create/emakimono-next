/**
 * 解説本文直下 — 小さめ・右寄せのシーンアクション行（いいね・共有・AIに聞く）。
 */
import { resolveCommentaryShareTitle } from "@/components/emaki/commentary/sceneCommentaryBarShareTitle";
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import ShareButtons from "@/components/emaki/viewer/ShareButtons";
import { faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const INLINE_ACTIONS_ROW_CLASS =
  "pcb-scene-actions flex w-full min-w-0 shrink-0 items-center justify-end gap-2.5 pt-0.5 pb-0.5 px-3 text-slate-500 [&_button]:border-0 [&_button]:bg-transparent [&_button]:p-0 [&_button]:shadow-none [&_button]:text-slate-500 [&_button]:transition-colors [&_button]:hover:text-slate-800 [&_.slb-bar-button]:h-auto [&_.slb-bar-button]:w-auto [&_.slb-bar-button]:min-h-0 [&_.slb-bar-button]:min-w-0 [&_.slb-bar-button]:hover:scale-100 [&_svg]:h-[14px] [&_svg]:w-[14px] [&_svg]:text-[14px]";

export function SceneCommentaryInlineActions({
  t,
  byobu,
  emaki,
  titleen,
  title,
  navIndex,
  openPolaroidModal,
  baseShareTitle = "",
  spotDisplay,
  locale,
  onAskAi = null,
  isAskingAi = false,
  className = "",
}) {
  const canLike = byobu.isByobuSpotMode
    ? byobu.activeByobuSpot && byobu.spotLikeSceneIndex != null
    : emaki.current != null;

  const currentShareTitle = resolveCommentaryShareTitle({
    baseShareTitle,
    byobu,
    spotDisplay,
    emaki,
    locale,
  });

  const askAiLabel =
    t("zoomLayer.askAi", { defaultValue: "Ask AI" }) || "Ask AI";

  return (
    <div
      className={`${INLINE_ACTIONS_ROW_CLASS} ${className}`.trim()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {canLike ? (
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
        tone="light"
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
      {onAskAi ? (
        <button
          type="button"
          className="inline-flex items-center justify-center border-0 bg-transparent p-0 text-slate-500 transition-colors hover:text-slate-800 disabled:cursor-default disabled:opacity-50"
          onClick={onAskAi}
          disabled={Boolean(isAskingAi)}
          aria-label={askAiLabel}
          title={askAiLabel}
        >
          <FontAwesomeIcon icon={faWandMagicSparkles} />
        </button>
      ) : null}
    </div>
  );
}