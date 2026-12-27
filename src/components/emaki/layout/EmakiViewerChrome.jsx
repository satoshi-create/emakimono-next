import ActionButton from "@/components/emaki/viewer/ActionButton";
import FullScreen from "@/components/emaki/viewer/FullScreen";
import WheelScrollIndicator from "@/components/emaki/viewer/WheelScrollIndicator";
import {
  faMagnifyingGlass,
  faMagnifyingGlassMinus,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { TbRectangle } from "react-icons/tb";
import { ImmersedViewerShortChrome } from "@/components/emaki/viewer/ImmersedViewerShortChrome";
import ViewerActionRail from "@/components/emaki/viewer/ViewerActionRail";
import { useViewerChromeVariant } from "@/hooks/emaki/useViewerChromeVariant";

export function EmakiViewerChrome({
  scroll,
  isEditSpotsMode,
  isSpotEditMode,
  isQuizEditMode,
  handleToggleEditSpots,
  handleToggleEditQuiz,
  isUIVisible,
  commentaryFloating,
  showWheelToast,
  setShowWheelToast,
  indicatorElRef,
  isScrolling,
  onToggleTheater,
  isTheaterMode,
  t,
  toggleFullscreen,
  isZoomed,
  toggleZoom,
  entryContainerRef,
  handleToId,
  data,
  isPlayMode,
  isAutoScrolling,
  startPlayMode,
  stopPlayMode,
  isLtr = false,
  onOpenSectionIndexModal = null,
  showSectionIndex = false,
  orientation = "",
  isMobileLandscape = false,
  onExitImmersed,
  articleRef,
  getScrollRatio,
  onOpenCommentary,
  onCapture,
  isCommentaryExpanded = false,
  sceneLikeIndex = null,
  sceneLikeChapter = "",
  sceneShareUrl = "",
  sceneShareTitle = "",
  workTitle = "",
  sceneHeading = "",
}) {
  const { isShortUI } = useViewerChromeVariant({
    orientation,
    isMobileLandscape,
    isZoomed,
    isFullscreen: toggleFullscreen,
  });
  const showImmersedShortChrome = Boolean(
    toggleFullscreen && !isZoomed && isShortUI
  );
  const hideStandardChrome = isZoomed || showImmersedShortChrome;

  const handleImmersedTogglePlay = () => {
    if (isAutoScrolling) {
      stopPlayMode?.();
    } else {
      startPlayMode?.();
    }
  };

  return (
    <>
      {scroll && process.env.NODE_ENV === "development" && (
        <div className="absolute top-3 right-3 z-[120] flex items-center gap-2">
          {!isQuizEditMode && (
            <button
              type="button"
              onClick={handleToggleEditSpots}
              className={"px-[10px] py-[6px] text-xs font-semibold rounded-[6px] border border-white/35 text-white cursor-pointer " + (isSpotEditMode ? "bg-[rgba(255,140,119,0.92)]" : "bg-[rgba(45,106,79,0.88)]")}
            >
              {isSpotEditMode ? "スポット編集終了" : "スポット編集"}
            </button>
          )}
          {!isSpotEditMode && (
            <button
              type="button"
              onClick={handleToggleEditQuiz}
              className={
                "px-[10px] py-[6px] text-xs font-semibold rounded-[6px] border border-white/35 text-white cursor-pointer " +
                (isQuizEditMode
                  ? "bg-[rgba(255,140,119,0.92)]"
                  : "bg-[rgba(107,33,168,0.88)]")
              }
            >
              {isQuizEditMode ? "クイズ編集終了" : "クイズ編集"}
            </button>
          )}
        </div>
      )}
      {scroll && !hideStandardChrome && (
        <FullScreen isUIVisible={isUIVisible} isBarFloating={commentaryFloating} />
      )}
      {scroll && !isEditSpotsMode && (
        <WheelScrollIndicator
          showToast={showWheelToast}
          onToastComplete={() => setShowWheelToast(false)}
        />
      )}
      {scroll &&
        !isEditSpotsMode &&
        !hideStandardChrome &&
        onToggleTheater &&
        !toggleFullscreen && (
        <div className="hidden lg:block absolute inset-0 z-50 pointer-events-none -translate-x-24">
          <ActionButton
            icon={<TbRectangle className="text-[1.5em]" aria-hidden />}
            description={
              isTheaterMode
                ? t("discovery.railExpand")
                : t("discovery.railCollapse")
            }
            onClick={onToggleTheater}
            variant="fullscreen"
            isOn={false}
            isFullscreen={toggleFullscreen}
            isBarFloating={commentaryFloating || isZoomed}
            isUIVisible={isUIVisible}
          />
        </div>
      )}
      {scroll && !hideStandardChrome && (
        <>
          <div className="absolute inset-0 z-[80] pointer-events-none -translate-x-10 md:-translate-x-12">
            <ActionButton
              icon={
                <FontAwesomeIcon
                  icon={isZoomed ? faMagnifyingGlassMinus : faMagnifyingGlass}
                  className="text-[1.5em]"
                />
              }
              description={
                isZoomed ? t("viewer.zoomToggleOut") : t("viewer.zoomToggleIn")
              }
              onClick={() => {
                const rect = entryContainerRef.current?.getBoundingClientRect();
                toggleZoom(
                  rect ? rect.left + rect.width / 2 : null,
                  rect ? rect.top + rect.height / 2 : null
                );
              }}
              variant="fullscreen"
              isOn={isZoomed}
              isFullscreen={toggleFullscreen}
              isBarFloating={commentaryFloating || isZoomed}
              isUIVisible={isUIVisible}
            />
          </div>
        </>
      )}
      {showImmersedShortChrome && (
        <ImmersedViewerShortChrome
          toggleFullscreen={toggleFullscreen}
          isZoomed={isZoomed}
          orientation={orientation}
          isMobileLandscape={isMobileLandscape}
          onExitImmersed={onExitImmersed}
          articleRef={articleRef}
          getScrollRatio={getScrollRatio}
          isAutoScrolling={isAutoScrolling}
          onTogglePlay={handleImmersedTogglePlay}
          onOpenCommentary={onOpenCommentary}
          onOpenSectionIndexModal={onOpenSectionIndexModal}
          showSectionIndex={showSectionIndex}
          workTitle={workTitle}
          sceneHeading={sceneHeading}
          sceneLikeIndex={orientation === "portrait" ? undefined : sceneLikeIndex}
          sceneLikeChapter={sceneLikeChapter}
          sceneShareUrl={sceneShareUrl}
          sceneShareTitle={sceneShareTitle}
          data={data}
          onCapture={orientation === "portrait" ? undefined : onCapture}
          isCommentaryExpanded={isCommentaryExpanded}
          isLtr={isLtr}
        />
      )}
      {scroll && !isEditSpotsMode && !hideStandardChrome && orientation !== "portrait" && (
        <>
          <div
            className={`transition-opacity duration-300 ${
              isUIVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
          >
            <ViewerActionRail
              variant="short"
              positionClassName={
                orientation === "portrait"
                  ? "right-2 bottom-[calc(var(--commentary-bar-full-h,var(--commentary-bar-h,0px))+12px)] gap-2 scale-90 sm:right-3 sm:bottom-[calc(var(--commentary-bar-full-h,var(--commentary-bar-h,0px))+16px)] sm:scale-100 md:scale-110 origin-bottom-right"
                  : "right-3 bottom-24 [@media(max-height:450px)]:bottom-14 [@media(max-height:450px)]:gap-2"
              }
              sceneLikeIndex={sceneLikeIndex}
              titleen={data?.titleen}
              title={data?.title}
              likeChapter={sceneLikeChapter}
              onCapture={onCapture}
              onShare={
                orientation !== "portrait" && sceneShareUrl
                  ? () => {
                      if (typeof navigator !== "undefined" && navigator.share) {
                        navigator.share({
                          title: sceneShareTitle || workTitle || data?.title || "",
                          url: sceneShareUrl,
                        }).catch(() => {});
                      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
                        navigator.clipboard.writeText(sceneShareUrl).catch(() => {});
                      }
                    }
                  : undefined
              }
              onOpenSectionIndex={
                orientation !== "portrait" && showSectionIndex && onOpenSectionIndexModal
                  ? onOpenSectionIndexModal
                  : undefined
              }
              sectionIndexLabel="Chapter"
            />
          </div>
        </>
      )}
    </>
  );
}