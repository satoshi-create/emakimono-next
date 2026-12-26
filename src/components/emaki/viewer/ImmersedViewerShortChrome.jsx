/**
 * 全画面ボタン由来の没入ビュー（ズーム層なし）向けショート UI。
 * ZoomLayer 上の ZoomPlayerControls と同型のオーバーレイを通常スクロール面の上に重ねる。
 */
import { useEffect, useState } from "react";
import { useTranslation } from "next-i18next";
import jaMessages from "../../../../messages/ja.json";
import enMessages from "../../../../messages/en.json";
import ZoomPlayerControls from "./ZoomPlayerControls";
import { useViewerChromeVariant } from "@/hooks/emaki/useViewerChromeVariant";

export function ImmersedViewerShortChrome({
  toggleFullscreen = false,
  isZoomed = false,
  orientation = "",
  isMobileLandscape = false,
  onExitImmersed,
  articleRef,
  getScrollRatio,
  isAutoScrolling = false,
  onTogglePlay,
  onOpenCommentary,
  onOpenSectionIndexModal = null,
  showSectionIndex = false,
  workTitle = "",
  sceneHeading = "",
  sceneLikeIndex = null,
  sceneLikeChapter = "",
  sceneShareUrl = "",
  sceneShareTitle = "",
  data,
  onCapture,
  isCommentaryExpanded = false,
  isLtr = false,
}) {
  const { t, i18n } = useTranslation("common");
  const locale = (i18n?.language || "ja").slice(0, 2);
  const zoomMessages =
    (locale === "ja" ? jaMessages : enMessages).zoomLayer ?? {};

  const { isShortUI, isDesktopLandscapeZoom } = useViewerChromeVariant({
    orientation,
    isMobileLandscape,
    isZoomed: false,
    isFullscreen: toggleFullscreen,
  });

  const [isCleanMode, setIsCleanMode] = useState(false);
  const [zoomProgress, setZoomProgress] = useState(null);

  useEffect(() => {
    if (!toggleFullscreen || isZoomed) {
      setIsCleanMode(false);
    }
  }, [toggleFullscreen, isZoomed]);

  useEffect(() => {
    if (!getScrollRatio || !toggleFullscreen || isZoomed) return undefined;
    const update = () => {
      const ratio = getScrollRatio();
      setZoomProgress(typeof ratio === "number" ? ratio : null);
    };
    update();
    const el = articleRef?.current;
    el?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [getScrollRatio, articleRef, toggleFullscreen, isZoomed]);

  if (!toggleFullscreen || isZoomed || !isShortUI) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[70]">
      <ZoomPlayerControls
        t={t}
        zoomMessages={zoomMessages}
        isShortUI={isShortUI}
        isDesktopLandscapeZoom={isDesktopLandscapeZoom}
        isCleanMode={isCleanMode}
        setIsCleanMode={setIsCleanMode}
        isZoomPlaying={Boolean(isAutoScrolling)}
        onToggleZoomPlay={onTogglePlay}
        resetZoom={onExitImmersed}
        zoomIn={() => {}}
        zoomOut={() => {}}
        showHint={false}
        safeScale={1}
        onCapture={onCapture}
        stripRef={articleRef}
        data={data}
        trackShortAction={() => {}}
        shortState="idle"
        shortProgress={0}
        shortSavedHintVisible={false}
        shortShareUnsupported={false}
        canShareShortFile={false}
        handleShareShortVideo={() => {}}
        handleSaveShortVideo={() => {}}
        handleDismissShortVideo={() => {}}
        handleGenerateShortVideo={() => {}}
        sceneLikeIndex={sceneLikeIndex}
        sceneLikeChapter={sceneLikeChapter}
        sceneShareUrl={sceneShareUrl}
        sceneShareTitle={sceneShareTitle}
        workTitle={workTitle}
        sceneHeading={sceneHeading}
        onOpenCommentary={onOpenCommentary}
        onOpenSectionIndexModal={onOpenSectionIndexModal}
        showSectionIndex={showSectionIndex}
        isCommentaryExpanded={isCommentaryExpanded}
        zoomProgress={zoomProgress}
        isLtr={isLtr}
        onAskAi={undefined}
        isAskingAi={false}
        askAiToast={null}
        pendingAskAiPrompt={null}
        copyPendingPrompt={null}
      />
    </div>
  );
}