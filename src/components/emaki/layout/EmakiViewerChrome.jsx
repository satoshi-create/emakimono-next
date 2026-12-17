import EmakiNavigation from "@/components/emaki/navigation/EmakiNavigation";
import ActionButton from "@/components/emaki/viewer/ActionButton";
import FullScreen from "@/components/emaki/viewer/FullScreen";
import PositionIndicator from "@/components/emaki/viewer/PositionIndicator";
import WheelScrollIndicator from "@/components/emaki/viewer/WheelScrollIndicator";
import ViewerActionRail from "@/components/emaki/viewer/ViewerActionRail";
import { useZoomAskAi } from "@/components/emaki/viewer/useZoomAskAi";
import jaMessages from "../../../../messages/ja.json";
import enMessages from "../../../../messages/en.json";
import { useTranslation } from "next-i18next";
import {
  faMagnifyingGlass,
  faMagnifyingGlassMinus,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { TbRectangle } from "react-icons/tb";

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
  sceneLikeIndex = null,
  sceneLikeChapter = "",
  sceneShareUrl = "",
  sceneShareTitle = "",
  workTitle = "",
  sceneHeading = "",
  openPolaroidModal,
}) {
  const { i18n } = useTranslation("common");
  const locale = (i18n?.language || "ja").slice(0, 2);
  // messages/{ja,en}.json の zoomLayer は既存ラベルを通常表示でも共有する
  const zoomMessages =
    (locale === "ja" ? jaMessages : enMessages).zoomLayer ?? {};

  // 通常表示（非ズーム）: current scene の section#scene-{index} から Canvas 化
  const { askAi, isAskingAi, askAiToast } = useZoomAskAi({
    stageRef: entryContainerRef,
    containerRef: entryContainerRef,
    sceneIndex: sceneLikeIndex,
    workTitle,
    sceneHeading,
    isZoomed: false,
    locale,
    askMessages: zoomMessages,
  });

  const handleShareScene = async () => {
    const url =
      sceneShareUrl ||
      (typeof window !== "undefined" ? window.location.href : "");
    const shareTitleText = sceneShareTitle || workTitle || "";
    if (!url) return;
    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({
          title: shareTitleText,
          text: shareTitleText,
          url,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          shareTitleText ? `${shareTitleText}\n${url}` : url
        );
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error("[EmakiViewerChrome] Share failed:", err);
      }
    }
  };

  return (
    <>
      {scroll && process.env.NODE_ENV === "development" && (
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {!isQuizEditMode && (
            <button
              type="button"
              onClick={handleToggleEditSpots}
              style={{
                padding: "6px 10px",
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 6,
                border: "1px solid rgba(255, 255, 255, 0.35)",
                background: isSpotEditMode
                  ? "rgba(255, 140, 119, 0.92)"
                  : "rgba(45, 106, 79, 0.88)",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {isSpotEditMode ? "スポット編集終了" : "スポット編集"}
            </button>
          )}
          {!isSpotEditMode && (
            <button
              type="button"
              onClick={handleToggleEditQuiz}
              style={{
                padding: "6px 10px",
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 6,
                border: "1px solid rgba(255, 255, 255, 0.35)",
                background: isQuizEditMode
                  ? "rgba(255, 140, 119, 0.92)"
                  : "rgba(107, 33, 168, 0.88)",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {isQuizEditMode ? "クイズ編集終了" : "クイズ編集"}
            </button>
          )}
        </div>
      )}
      {scroll && !isZoomed && (
        <FullScreen isUIVisible={isUIVisible} isBarFloating={commentaryFloating} />
      )}
      {scroll && !isEditSpotsMode && (
        <WheelScrollIndicator
          showToast={showWheelToast}
          onToastComplete={() => setShowWheelToast(false)}
        />
      )}
      {scroll && !isEditSpotsMode && !isZoomed && (
        <PositionIndicator
          indicatorElRef={indicatorElRef}
          isScrolling={isScrolling}
          isUIVisible={isUIVisible}
          isLtr={isLtr}
        />
      )}
      {scroll && !isEditSpotsMode && !isZoomed && onToggleTheater && (
        <div className="hidden lg:block absolute inset-0 z-50 pointer-events-none -translate-x-24">
          <ActionButton
            icon={<TbRectangle style={{ fontSize: "1.5em" }} aria-hidden />}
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
      {scroll && !isZoomed && !isEditSpotsMode && (
        <>
          <ViewerActionRail
            positionClassName="right-3 bottom-[calc(var(--commentary-bar-full-h,0px)+5.5rem)] lg:right-4 lg:top-1/2 lg:bottom-auto lg:-translate-y-1/2"
            sceneLikeIndex={
              typeof sceneLikeIndex === "number" ? sceneLikeIndex : undefined
            }
            titleen={data?.titleen}
            title={data?.title}
            likeChapter={sceneLikeChapter}
            onCapture={
              openPolaroidModal
                ? () => openPolaroidModal("polaroid")
                : undefined
            }
            onShare={handleShareScene}
            onAskAi={askAi}
            isAskingAi={isAskingAi}
            labels={{
              like: zoomMessages.likeShort || "Like",
              capture: zoomMessages.captureShort || "Crop",
              share: zoomMessages.shareShort || "Share",
              askAi: zoomMessages.askAi || "Ask AI",
              askAiGenerating: zoomMessages.askAiGenerating || "Preparing",
            }}
          />
          {askAiToast && (
            <div
              className="pointer-events-none absolute left-1/2 top-[6.25rem] z-[75] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 bg-black/70 px-4 py-2.5 text-[11px] font-semibold leading-none text-white shadow-[0_2px_10px_rgba(0,0,0,0.35)] backdrop-blur-xs"
              role="status"
              aria-live="polite"
            >
              <span className="text-white/90">{askAiToast}</span>
            </div>
          )}
        </>
      )}
      {scroll && !isZoomed && (
        <>
          <div className="absolute inset-0 z-[80] pointer-events-none -translate-x-10 md:-translate-x-12">
            <ActionButton
              icon={
                <FontAwesomeIcon
                  icon={isZoomed ? faMagnifyingGlassMinus : faMagnifyingGlass}
                  style={{ fontSize: "1.5em" }}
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
      {scroll && !isEditSpotsMode && !isZoomed && (
        <>
          <EmakiNavigation
            handleToId={handleToId}
            data={data}
            isUIVisible={isUIVisible}
            isPlayMode={isPlayMode}
            isAutoScrolling={isAutoScrolling}
            onStartPlayMode={startPlayMode}
            onStopPlayMode={stopPlayMode}
          />
        </>
      )}
    </>
  );
}