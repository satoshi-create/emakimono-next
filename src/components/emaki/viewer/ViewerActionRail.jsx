/**
 * ViewerActionRail.jsx — ビューア右端の縦積みアクションバー（共通View）。
 *
 * いいね / 切り出し / ショート / 共有 / AIに聞く を縦に並べる。
 * 配置は `variant` もしくは `positionClassName` で外から制御し、
 * 未指定（undefined）のアクションは描画しない。
 */
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCamera,
  faCommentDots,
  faShareNodes,
  faVideo,
} from "@fortawesome/free-solid-svg-icons";
import SceneLikeButton from "./SceneLikeButton";

const POSITION_CLASS = {
  short:
    "right-3 bottom-24 [@media(max-height:450px)]:bottom-14 [@media(max-height:450px)]:gap-2",
  default: "right-4 top-1/2 -translate-y-1/2",
};

const ViewerActionRail = ({
  variant = "default",
  positionClassName,
  sceneLikeIndex,
  titleen,
  title,
  likeChapter,
  onCapture,
  onGenerateShort,
  onShare,
  onAskAi,
  isAskingAi,
  isGeneratingShort,
  labels,
}) => {
  const position = positionClassName ?? POSITION_CLASS[variant] ?? POSITION_CLASS.default;

  return (
    <div
      className={`absolute z-[70] flex flex-col items-center gap-4 pointer-events-auto ${position}`}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {typeof sceneLikeIndex === "number" ? (
        <div className="flex flex-col items-center gap-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] text-[1.15rem]">
          <SceneLikeButton
            titleen={titleen}
            title={title}
            chapter={likeChapter}
            index={sceneLikeIndex}
            variant="overlay"
          />
          <span className="text-[10px] font-medium leading-none text-white drop-shadow">
            {labels?.like || "Like"}
          </span>
        </div>
      ) : null}
      {onCapture && (
        <button
          type="button"
          className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white"
          onClick={onCapture}
          aria-label={labels?.capture || "Crop"}
          title={labels?.capture || "Crop"}
        >
          <FontAwesomeIcon
            icon={faCamera}
            className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="text-[10px] font-medium leading-none text-white drop-shadow">
            {labels?.capture || "Crop"}
          </span>
        </button>
      )}
      {onGenerateShort && (
        <button
          type="button"
          className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white disabled:opacity-50 disabled:cursor-default"
          onClick={onGenerateShort}
          disabled={Boolean(isGeneratingShort)}
          aria-label={labels?.short || "Short"}
          title={labels?.short || "Short"}
        >
          <FontAwesomeIcon
            icon={faVideo}
            className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="text-[10px] font-medium leading-none text-white drop-shadow">
            {labels?.short || "Short"}
          </span>
        </button>
      )}
      {onShare && (
        <button
          type="button"
          className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white"
          onClick={onShare}
          aria-label={labels?.share || "Share"}
          title={labels?.share || "Share"}
        >
          <FontAwesomeIcon
            icon={faShareNodes}
            className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="text-[10px] font-medium leading-none text-white drop-shadow">
            {labels?.share || "Share"}
          </span>
        </button>
      )}
      {onAskAi && (
        <button
          type="button"
          className="flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white disabled:opacity-50 disabled:cursor-default"
          onClick={onAskAi}
          disabled={Boolean(isAskingAi)}
          aria-label={labels?.askAi || "Ask AI"}
          title={labels?.askAi || "Ask AI"}
        >
          <FontAwesomeIcon
            icon={faCommentDots}
            className="text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
          />
          <span className="text-[10px] font-medium leading-none text-white drop-shadow">
            {isAskingAi
              ? labels?.askAiGenerating || "Preparing"
              : labels?.askAi || "Ask AI"}
          </span>
        </button>
      )}
    </div>
  );
};

export default ViewerActionRail;
