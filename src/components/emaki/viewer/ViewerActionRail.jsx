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
  faWandMagicSparkles,
  faList,
  faShareNodes,
  faVideo,
  faMagnifyingGlass,
  faMagnifyingGlassMinus,
  faExpand,
  faCompress,
  faTableColumns,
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
  onOpenSectionIndex,
  sectionIndexLabel,
  isAskingAi,
  isGeneratingShort,
  onToggleTheater,
  isTheaterMode = false,
  onToggleZoom,
  isZoomed = false,
  onToggleFullscreen,
  isFullscreen = false,
  labels,
}) => {
  const isHorizontal = variant === "horizontal";
  const isHorizontalOverlay = variant === "horizontal-overlay";
  const isHorizontalLike = isHorizontal || isHorizontalOverlay;
  const position = positionClassName ?? POSITION_CLASS[variant] ?? POSITION_CLASS.default;
  const containerClass = isHorizontalLike
    ? "flex flex-row items-center gap-5 pointer-events-auto"
    : `absolute z-[70] flex flex-col items-center gap-4 pointer-events-auto ${position}`;
  const itemButtonClass = isHorizontalOverlay
    ? "flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white transition-transform duration-150 active:scale-95 disabled:cursor-default disabled:opacity-50"
    : isHorizontal
      ? "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent p-0 text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white disabled:cursor-default disabled:opacity-50"
      : "flex cursor-pointer flex-col items-center gap-1 border-none bg-transparent p-0 text-white disabled:cursor-default disabled:opacity-50";
  const iconClass = isHorizontalOverlay
    ? "text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
    : isHorizontal
      ? "text-[0.95rem]"
      : "text-[1.3rem] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]";
  const labelClass = isHorizontal
    ? "sr-only"
    : "text-[10px] font-medium leading-none text-white drop-shadow";

  return (
    <div
      className={containerClass}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {typeof sceneLikeIndex === "number" ? (
        <div
          className={
            isHorizontalLike
              ? isHorizontalOverlay
                ? "flex flex-col items-center gap-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] text-[1.15rem]"
                : "flex flex-col items-center justify-center"
              : "flex flex-col items-center gap-1 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] text-[1.15rem]"
          }
        >
          <SceneLikeButton
            titleen={titleen}
            title={title}
            chapter={likeChapter}
            index={sceneLikeIndex}
            variant={isHorizontalOverlay ? "overlay" : isHorizontal ? "bar" : "overlay"}
          />
          <span className={labelClass}>{labels?.like || "Like"}</span>
        </div>
      ) : null}
      {onCapture && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onCapture}
          aria-label={labels?.capture || "Crop"}
          title={labels?.capture || "Crop"}
        >
          <FontAwesomeIcon
            icon={faCamera}
            className={iconClass}
          />
          <span className={labelClass}>
            {labels?.capture || "Crop"}
          </span>
        </button>
      )}
      {onGenerateShort && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onGenerateShort}
          disabled={Boolean(isGeneratingShort)}
          aria-label={labels?.short || "Short"}
          title={labels?.short || "Short"}
        >
          <FontAwesomeIcon
            icon={faVideo}
            className={iconClass}
          />
          <span className={labelClass}>
            {labels?.short || "Short"}
          </span>
        </button>
      )}
      {onShare && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onShare}
          aria-label={labels?.share || "Share"}
          title={labels?.share || "Share"}
        >
          <FontAwesomeIcon
            icon={faShareNodes}
            className={iconClass}
          />
          <span className={labelClass}>
            {labels?.share || "Share"}
          </span>
        </button>
      )}
      {onAskAi && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onAskAi}
          disabled={Boolean(isAskingAi)}
          aria-label={labels?.askAi || "Ask AI"}
          title={labels?.askAi || "Ask AI"}
        >
          <FontAwesomeIcon
            icon={faWandMagicSparkles}
            className={iconClass}
          />
          <span className={labelClass}>
            {isAskingAi
              ? labels?.askAiGenerating || "Preparing"
              : labels?.askAi || "Ask AI"}
          </span>
        </button>
      )}
      {onOpenSectionIndex && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onOpenSectionIndex}
          aria-label={sectionIndexLabel || labels?.sectionIndex || "Index"}
          title={sectionIndexLabel || labels?.sectionIndex || "Index"}
        >
          <FontAwesomeIcon
            icon={faList}
            className={iconClass}
          />
          <span className={labelClass}>
            {sectionIndexLabel || labels?.sectionIndex || "Index"}
          </span>
        </button>
      )}
      {onToggleTheater && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onToggleTheater}
          aria-label={labels?.theater || (isTheaterMode ? "Expand" : "Theater")}
          title={labels?.theater || (isTheaterMode ? "Expand" : "Theater")}
        >
          <FontAwesomeIcon icon={faTableColumns} className={iconClass} />
          <span className={labelClass}>
            {labels?.theater || "Theater"}
          </span>
        </button>
      )}
      {onToggleZoom && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onToggleZoom}
          aria-label={labels?.zoom || (isZoomed ? "Zoom out" : "Zoom in")}
          title={labels?.zoom || (isZoomed ? "Zoom out" : "Zoom in")}
        >
          <FontAwesomeIcon
            icon={isZoomed ? faMagnifyingGlassMinus : faMagnifyingGlass}
            className={iconClass}
          />
          <span className={labelClass}>
            {labels?.zoom || (isZoomed ? "Out" : "Zoom")}
          </span>
        </button>
      )}
      {onToggleFullscreen && (
        <button
          type="button"
          className={itemButtonClass}
          onClick={onToggleFullscreen}
          aria-label={labels?.fullscreen || (isFullscreen ? "Exit" : "Full")}
          title={labels?.fullscreen || (isFullscreen ? "Exit" : "Full")}
        >
          <FontAwesomeIcon
            icon={isFullscreen ? faCompress : faExpand}
            className={iconClass}
          />
          <span className={labelClass}>
            {labels?.fullscreen || (isFullscreen ? "Exit" : "Full")}
          </span>
        </button>
      )}
    </div>
  );
};

export default ViewerActionRail;
