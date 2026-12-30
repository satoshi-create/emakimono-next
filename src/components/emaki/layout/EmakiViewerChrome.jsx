import EmakiNavigation from "@/components/emaki/navigation/EmakiNavigation";
import ActionButton from "@/components/emaki/viewer/ActionButton";
import FullScreen from "@/components/emaki/viewer/FullScreen";
import PositionIndicator from "@/components/emaki/viewer/PositionIndicator";
import WheelScrollIndicator from "@/components/emaki/viewer/WheelScrollIndicator";
import { AppContext } from "@/context/AppContext";
import { isPortraitLiveDialogueActive } from "@/libs/viewer/portraitLiveDialogue";
import {
  faMagnifyingGlass,
  faMagnifyingGlassMinus,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useContext, useEffect, useState } from "react";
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
  onOpenSectionIndexModal = null,
  showSectionIndex = false,
}) {
  const { orientation, devToolsVisible } = useContext(AppContext);
  const [isZoomCleanMode, setIsZoomCleanMode] = useState(false);
  const [isPhoneNarrow, setIsPhoneNarrow] = useState(false);
  const isPortrait = orientation === "portrait";

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsPhoneNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onZoomCleanMode = (e) => {
      setIsZoomCleanMode(Boolean(e?.detail?.clean));
    };
    window.addEventListener("emaki:zoom-clean-mode", onZoomCleanMode);
    return () =>
      window.removeEventListener("emaki:zoom-clean-mode", onZoomCleanMode);
  }, []);

  const portraitLiveActive = isPortraitLiveDialogueActive({
    orientation,
    isZoomCleanMode,
  });
  const chromeUIVisible = isUIVisible && !portraitLiveActive;

  return (
    <>
      {scroll && devToolsVisible && (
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
        <FullScreen
          isUIVisible={chromeUIVisible}
          isBarFloating={commentaryFloating}
        />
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
          isUIVisible={chromeUIVisible}
          isLtr={isLtr}
        />
      )}
      {scroll && !isEditSpotsMode && !isZoomed && onToggleTheater && !toggleFullscreen && (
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
            isUIVisible={chromeUIVisible}
          />
        </div>
      )}
      {scroll && !isZoomed && !portraitLiveActive && (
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
              isUIVisible={chromeUIVisible}
            />
          </div>
        </>
      )}
      {scroll && !isEditSpotsMode && !isZoomed && !portraitLiveActive && (
        <>
          <EmakiNavigation
            handleToId={handleToId}
            data={data}
            isUIVisible={chromeUIVisible}
            isPlayMode={isPlayMode}
            isAutoScrolling={isAutoScrolling}
            onStartPlayMode={startPlayMode}
            onStopPlayMode={stopPlayMode}
            onOpenSectionIndexModal={onOpenSectionIndexModal}
            showSectionIndex={showSectionIndex}
          />
        </>
      )}
    </>
  );
}