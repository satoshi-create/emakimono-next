import { useEffect } from "react";
/**
 * EmakiConteiner.js
 *
 * 【責務（Step 2 責務分離後）】
 * - 絵巻ビューアのレイアウトオーケストレーター
 * - useEmakiViewerOrchestrator の戻り値を各レイアウトコンポーネントへ配線する
 */
import dynamic from "next/dynamic";
import ZoomLayer from "@/components/emaki/viewer/ZoomLayer";
import SpotPins from "@/components/emaki/viewer/SpotPins";
import SpotEditLayer from "@/components/emaki/viewer/spotPins/SpotEditLayer";
import { EmakiViewerChrome } from "@/components/emaki/layout/EmakiViewerChrome";
import SceneCommentaryBar from "@/components/emaki/viewer/SceneCommentaryBar";
import SwitcherEmaki from "@/components/emaki/viewer/SwitcherEmaki";
import { EmakiViewerOverlays } from "@/components/emaki/layout/EmakiViewerOverlays";
import { EbikiCoordinatePickerHud } from "@/components/dev/EbikiCoordinatePicker";
import { resolveScrollSpotConfig } from "@/components/emaki/viewer/spotPins/resolveScrollSpotConfig";
import { useMemo } from "react";
import useEmakiViewerOrchestrator from "@/hooks/emaki/useEmakiViewerOrchestrator";
import { useResizableSplit } from "@/hooks/useResizableSplit";
import { SplitResizeHandle } from "@/components/emaki/layout/SplitResizeHandle";
import styles from "@/components/emaki/layout/emakiConteinerStyles";
import commentaryStyles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import { buildViewerThemeStyle } from "@/theme/colorMode";

const QuizFab = dynamic(
  () => import("@/components/emaki/quiz/QuizFab"),
  { ssr: false }
);
const EndNudgeCard = dynamic(
  () => import("@/components/emaki/viewer/EndNudgeCard"),
  { ssr: false }
);

const EmakiContainer = ({
  data,
  height,
  width,
  scroll,
  overflowX,
  boxshadow,
  selectedRef,
  navIndex,
  editionLinks = [],
  showKusouzuHubLink = false,
  showChojuGigaHubLink = false,
  showHyakkiHubLink = false,
  showRakuchuRakugaiHubLink = false,
  onUserScrollStart,
  onReachStartBoundary,
  isTheaterMode,
  onToggleTheater,
  theaterSuppressRef,
  railPinFromExpandRef,
  railPinScrollLeftRef,
  portraitFooterMeta = null,
  onOpenMetadataModal = null,
  onOpenSectionIndexModal = null,
  onZoomChange = null,
}) => {
  // 1. オーケストレーターフック接続
  const {
    refs,
    layoutState,
    chromeProps,
    overlaysProps,
    stageProps,
    zoomLayerProps,
    commentaryBarProps,
    ebikiHudProps,
  } = useEmakiViewerOrchestrator({
    data,
    height,
    width,
    scroll,
    overflowX,
    boxshadow,
    selectedRef,
    navIndex,
    editionLinks,
    showKusouzuHubLink,
    showChojuGigaHubLink,
    showHyakkiHubLink,
    showRakuchuRakugaiHubLink,
    onUserScrollStart,
    onReachStartBoundary,
    isTheaterMode,
    onToggleTheater,
    theaterSuppressRef,
    railPinFromExpandRef,
    railPinScrollLeftRef,
  });

  useEffect(() => {
    onZoomChange?.(Boolean(layoutState?.isZoomed));
  }, [layoutState?.isZoomed, onZoomChange]);

  const { backgroundImage } = data;

  const stageTouchAction = "pan-x pan-y";

  const split = useResizableSplit(0.55);
  const portraitSplitActive =
    layoutState.orientation === "portrait" &&
    layoutState.hasCommentaryData &&
    !layoutState.ebikiPickerEnabled &&
    !layoutState.viewerLayout.isFullscreen;

  const SPLIT_RESIZE_HANDLE_PX = 20;
  useEffect(() => {
    if (!portraitSplitActive) return;
    const el = split.containerRef.current;
    if (!el) return;
    const syncSplitEmakiPx = () => {
      const containerH = el.getBoundingClientRect().height;
      if (containerH <= 0) return;
      const emakiPx = Math.floor(
        Math.max(
          100,
          (containerH - SPLIT_RESIZE_HANDLE_PX) * split.emakiRatio
        )
      );
      el.style.setProperty("--split-emaki-px", `${emakiPx}px`);
    };
    const ro = new ResizeObserver(() => {
      syncSplitEmakiPx();
    });
    ro.observe(el);
    syncSplitEmakiPx();
    return () => {
      ro.disconnect();
      el.style.removeProperty("--split-emaki-px");
    };
  }, [portraitSplitActive, split.emakiRatio, split.containerRef]);

  const spotConfig = useMemo(
    () => resolveScrollSpotConfig(data, {
      hasPanoramaSpots: layoutState.hasPanoramaSpots,
    }),
    [data, layoutState.hasPanoramaSpots]
  );

  const commentaryBarNode =
    layoutState.hasCommentaryData && !layoutState.ebikiPickerEnabled ? (
      <SceneCommentaryBar
        {...commentaryBarProps}
        portraitFooterMeta={portraitFooterMeta}
        onOpenMetadataModal={onOpenMetadataModal}
        onOpenSectionIndexModal={onOpenSectionIndexModal}
        quizFab={
          commentaryBarProps.canShowQuizChrome ? (
            <QuizFab
              onOpen={commentaryBarProps.openQuizUi}
              isUIVisible={commentaryBarProps.isUIVisible}
              mode={commentaryBarProps.fabMode}
              variant="bar"
            />
          ) : null
        }
      />
    ) : null;

  const articleClassName = [
    portraitSplitActive ? styles.containerPortraitSplit : styles.container,
    data?.readingDirection === "ltr" ? styles.lr : styles.rl,
    "scrollbar",
    layoutState.isPalmMode ? styles.palmMode : "",
  ]
    .filter(Boolean)
    .join(" ");

  const articleStyle = {
    "--screen-height": height,
    "--screen-width": width,
    "--overflow-x": overflowX,
    "--box-shadow": boxshadow,
    ...(portraitSplitActive
      ? {
          flex: `${split.emakiRatio} 1 0%`,
          minHeight: "25%",
        }
      : null),
    ...(layoutState.isZoomed
      ? { pointerEvents: "none", overflow: "hidden" }
      : null),
  };

  const articleNode = (
    <article
      className={articleClassName}
      style={articleStyle}
      onPointerDown={stageProps.handleRailPointerDown}
      {...stageProps.stageHandlers}
      onWheel={stageProps.handleRailWheel}
      ref={refs.articleRef}
    >
      <div
        className={`relative inline-flex w-max h-full shrink-0 ${
          data?.readingDirection === "ltr" ? "flex-row" : "flex-row-reverse"
        }`}
      >
        {layoutState.processedEmakis.map((item, index) => {
          const { cat, src } = item;
          return (
            <SwitcherEmaki
              key={index}
              cat={cat}
              data={data}
              item={item}
              index={index}
              src={src}
              backgroundImage={backgroundImage}
              selectedRef={selectedRef}
              navIndex={navIndex}
              sceneIndex={layoutState.windowCenter}
              uniqueIndex={item.uniqueIndex}
              scroll={scroll}
              isPlayMode={layoutState.windowIsPlaying}
              floatLandscape={
                layoutState.commentaryFloating &&
                !layoutState.viewerLayout.isFullscreen
              }
              mountContent={layoutState.nextContentMounted.has(index)}
              ebikiPickerEnabled={layoutState.ebikiPickerEnabled}
              onEbikiPick={stageProps.onEbikiPick}
              onSelectSpot={stageProps.onSelectSpot}
              selectedSpotId={layoutState.selectedSpotId}
              portraitSplit={portraitSplitActive}
            />
          );
        })}
        {!layoutState.isZoomed &&
          layoutState.hasPanoramaSpots &&
          !layoutState.isEditSpotsMode && (
            <SpotPins
              spots={layoutState.panoramaSpots}
              linkId={layoutState.panoramaLinkId}
              zoomScale={1}
              data={data}
              ebikiPickerEnabled={layoutState.ebikiPickerEnabled}
              onSelectSpot={stageProps.onSelectSpot}
              selectedSpotId={layoutState.selectedSpotId}
              getSpotKindClass={spotConfig.getSpotKindClass}
            />
          )}
        {!layoutState.isZoomed && layoutState.isEditSpotsMode && (
          <SpotEditLayer
            spots={layoutState.panoramaSpots}
            isPanorama
            layerSpace="panorama"
            linkId={layoutState.panoramaLinkId}
            zoomScale={1}
            data={data}
            onSelectSpot={stageProps.onSelectSpot}
            selectedSpotId={layoutState.selectedSpotId}
            masterSpots={spotConfig.masterSpots}
            getSpotKindClass={spotConfig.getSpotKindClass}
          />
        )}
      </div>
      {layoutState.hasNextVolume && layoutState.showEndNudge && (
        <EndNudgeCard
          editionLinks={editionLinks}
          showKusouzuHubLink={showKusouzuHubLink}
          showChojuGigaHubLink={showChojuGigaHubLink}
          showHyakkiHubLink={showHyakkiHubLink}
          showRakuchuRakugaiHubLink={showRakuchuRakugaiHubLink}
          showEndNudge
        />
      )}
      {layoutState.orientation === "portrait" && portraitSplitActive ? (
        <div
          className="emaki-canvas-overlay-root pointer-events-none absolute inset-0 z-[65]"
          aria-hidden
        />
      ) : null}
    </article>
  );

  const canvasOverlayNode =
    layoutState.orientation === "portrait" && !portraitSplitActive ? (
      <div
        className="emaki-canvas-overlay-root pointer-events-none absolute inset-x-0 top-0 bottom-[var(--commentary-bar-full-h,var(--commentary-bar-h,0px))] z-[65]"
        aria-hidden
      />
    ) : null;

  // 2. ビューアレイアウト描画
  return (
    <div
      className={`${
        layoutState.orientation === "landscape" && scroll
          ? styles.land
          : styles.prt
      }`}
    >
      <div
        ref={refs.entryContainerRef}
        data-commentary-float={
          layoutState.commentaryFloating ? "true" : undefined
        }
        data-orientation={layoutState.orientation || undefined}
        data-viewer-mode={layoutState.viewerLayout.viewerMode}
        data-layout-placement={layoutState.viewerLayout.layoutPlacement}
        data-viewer-immersed={
          layoutState.viewerLayout.isFullscreen ? "true" : undefined
        }
        data-split-dragging={
          portraitSplitActive && split.isDragging ? "true" : undefined
        }
        className={[
          "js-scrollable entry-container relative rounded-none",
          layoutState.hasCommentaryData ? commentaryStyles.hasCommentaryBar : "",
          layoutState.orientation === "landscape" &&
            scroll &&
            !layoutState.viewerLayout.isFullscreen
            ? "overflow-hidden"
            : "",
          layoutState.orientation === "portrait" &&
            !layoutState.viewerLayout.isFullscreen
            ? "flex flex-auto flex-col min-h-0"
            : "",
          "data-[viewer-immersed=true]:w-full data-[viewer-immersed=true]:h-full",
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          ...buildViewerThemeStyle(data),
          touchAction: stageTouchAction,
          ...(layoutState.viewerTopInset != null
            ? { "--emaki-top-inset": `${layoutState.viewerTopInset}px` }
            : null),
        }}
      >
        <EmakiViewerChrome {...chromeProps} />
        <EmakiViewerOverlays {...overlaysProps} />
        {portraitSplitActive ? (
          <div
            className="emaki-portrait-split relative flex flex-1 min-h-0 flex-col overflow-hidden"
            ref={split.containerRef}
            data-split-dragging={split.isDragging ? "true" : undefined}
          >
            {articleNode}
            <ZoomLayer {...zoomLayerProps} />
            <SplitResizeHandle
              handleProps={split.handleProps}
              isDragging={split.isDragging}
            />
            <div
              className="emaki-portrait-split-commentary flex min-h-0 flex-col overflow-hidden"
              style={{
                flex: `${1 - split.emakiRatio} 1 0%`,
                minHeight: "120px",
              }}
            >
              {commentaryBarNode}
            </div>
          </div>
        ) : (
          <>
            {articleNode}
            {canvasOverlayNode}
            <ZoomLayer {...zoomLayerProps} />
            {commentaryBarNode}
          </>
        )}
        {layoutState.ebikiPickerEnabled && (
          <EbikiCoordinatePickerHud {...ebikiHudProps} />
        )}
      </div>
    </div>
  );
};

export default EmakiContainer;
