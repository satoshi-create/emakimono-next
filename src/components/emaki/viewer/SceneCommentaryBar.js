/**
 * ボトムコメントバー: ビューア最下部に常駐するシーン解説バー（オーケストレーター）。
 */
import * as gtag from "@/libs/api/gtag";
import { AppContext } from "@/context/AppContext";
import styles from "@/styles/SceneCommentaryBar.module.css";
import FolkloreDetailSheet from "@/components/emaki/folklore/FolkloreDetailSheet";
import {
  buildViewerThemeStyle,
  resolveViewerLayoutMode,
} from "@/theme/colorMode";
import {
  useCommentaryBarShell,
  useCommentaryBarMetrics,
} from "@/components/emaki/commentary/useCommentaryBarShell";
import { useByobuSpotCommentary } from "@/components/emaki/commentary/useByobuSpotCommentary";
import { useEmakiSceneCommentary } from "@/components/emaki/commentary/useEmakiSceneCommentary";
import { useSceneCommentaryBarSync } from "@/components/emaki/commentary/useSceneCommentaryBarSync";
import { useSceneCommentaryBarDerived } from "@/components/emaki/commentary/useSceneCommentaryBarDerived";
import { SceneCommentaryReopenView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryReopenView";
import { SceneCommentaryBarHeaderView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarHeaderView";
import { SceneCommentaryBarBodyView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarBodyView";
import { SceneCommentaryUtilityView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryUtilityView";
import { useRouter } from "next/router";
import { useCallback, useContext, useState } from "react";
import { useTranslation } from "next-i18next";

const SceneCommentaryBar = ({
  data,
  navIndex,
  isFullscreen = false,
  commentaryFloating = false,
  entryContainerRef,
  quizFab = null,
  isPlayMode = false,
  onIdlePauseChange,
  onIdleActivity,
  openPolaroidModal,
  selectedSpot = null,
  onClearSelectedSpot,
  allSpots = [],
  onSelectSpot,
  isZoomed = false,
  onOpenMapDrawer,
}) => {
  const { handleToId, orientation } = useContext(AppContext);
  const router = useRouter();
  const { locale } = router;
  const { t } = useTranslation("common");
  const { title, titleen } = data;
  const isLtr = data?.readingDirection === "ltr";

  const [isFolkloreOpen, setIsFolkloreOpen] = useState(false);

  const shell = useCommentaryBarShell({
    isFullscreen,
    commentaryFloating,
    entryContainerRef,
    orientation,
    setIsFolkloreOpen,
    isFolkloreOpen,
    workKey: titleen,
    isLtr,
  });

  const { onSelectSpotFromCommentary } = useSceneCommentaryBarSync({
    shell,
    selectedSpot,
    onSelectSpot,
    isZoomed,
    barWrapRef: shell.wrapRef,
  });

  const byobu = useByobuSpotCommentary({
    data,
    allSpots,
    selectedSpot,
    navIndex,
    viewMode: shell.viewMode,
    locale,
    titleen,
    onSelectSpot: onSelectSpotFromCommentary,
    setViewMode: shell.setViewMode,
    setIsFolkloreOpen,
  });

  const emaki = useEmakiSceneCommentary({
    data,
    navIndex,
    router,
    locale,
    titleen,
    title,
    handleToId,
    viewMode: shell.viewMode,
    setViewMode: shell.setViewMode,
    selectedSpot,
    isByobuSpotMode: byobu.isByobuSpotMode,
    onIdlePauseChange,
    isFolkloreOpen,
    setIsFolkloreOpen,
    isLtr,
  });

  useCommentaryBarMetrics({
    barRef: shell.barRef,
    wrapRef: shell.wrapRef,
    entryContainerRef,
    expanded: shell.expanded,
    closed: shell.closed,
    textMode: emaki.textMode,
    contentTab: emaki.contentTab,
    isFolkloreOpen,
    viewMode: shell.viewMode,
    cardPos: shell.cardPos,
    selectedSpot,
  });

  const derived = useSceneCommentaryBarDerived({
    data,
    navIndex,
    locale,
    title,
    titleen,
    emaki,
    byobu,
    allSpots,
    selectedSpot,
  });

  const toggleExpanded = useCallback(() => {
    const next = !shell.expanded;
    if (next) {
      gtag.event("scene_modal_open", {
        emaki_title: title,
        emaki_id: titleen,
        scene_index: byobu.isByobuSpotMode
          ? byobu.activeByobuSpotEntry?.linkId ?? navIndex
          : emaki.current?.linkId,
        scene_chapter: byobu.isByobuSpotMode
          ? byobu.activeByobuSpot?.name
          : emaki.current?.chapter,
        text_mode: byobu.isByobuSpotMode ? "spot" : emaki.activeMode,
      });
    }
    shell.setExpanded(next);
  }, [
    shell.expanded,
    shell.setExpanded,
    title,
    titleen,
    byobu.isByobuSpotMode,
    byobu.activeByobuSpotEntry?.linkId,
    byobu.activeByobuSpot?.name,
    navIndex,
    emaki.current?.linkId,
    emaki.current?.chapter,
    emaki.activeMode,
  ]);

  if (!emaki.current && !byobu.isByobuSpotMode) return null;

  const folkloreChrome = (
    <FolkloreDetailSheet
      item={emaki.folkloreItem}
      open={Boolean(emaki.folkloreItem)}
      onClose={() => emaki.setFolkloreItem(null)}
      onActivity={onIdleActivity}
    />
  );

  if (shell.closed) {
    const defaultShow =
      locale === "en" ? "Show commentary" : "解説を表示";
    let showLabel = t("viewer.showCommentary", {
      defaultValue: defaultShow,
    });
    const spot = byobu.activeByobuSpot;
    if (byobu.isByobuSpotMode && spot) {
      const name =
        locale === "en" ? spot.nameen || spot.name : spot.name;
      showLabel =
        locale === "en" ? `Show: ${name}` : `${name}の解説`;
    }
    return (
      <SceneCommentaryReopenView
        shell={shell}
        orientation={orientation}
        isLtr={isLtr}
        showLabel={showLabel}
        quizFab={quizFab}
        folkloreChrome={folkloreChrome}
      />
    );
  }

  const viewerThemeStyle = buildViewerThemeStyle(data);
  const viewerLayout = resolveViewerLayoutMode({
    data,
    commentaryFloating,
    isFullscreen: shell.cardFloats,
  });

  const showFolkloreList =
    isFolkloreOpen && !isPlayMode && emaki.folkloreCount > 0;
  const folkloreToggleLabel =
    emaki.folkloreCount > 0
      ? t("viewer.folkloreToggleCount", {
          count: emaki.folkloreCount,
          defaultValue:
            locale === "en"
              ? `Folklore tags (${emaki.folkloreCount})`
              : `絵引（${emaki.folkloreCount}件）`,
        })
      : t("viewer.folkloreToggle", {
          defaultValue:
            locale === "en"
              ? "Folklore tags (daily life & tools)"
              : "絵引（生活誌・民具）",
        });

  return (
    <div
      ref={shell.wrapRef}
      className={`${styles.wrap} ${shell.isCardDragging ? styles.dragging : ""} ${
        isLtr ? styles.ltr : ""
      }`}
      data-viewer-mode={viewerLayout.viewerMode}
      data-layout-placement={viewerLayout.layoutPlacement}
      data-fullscreen={shell.cardFloats ? "true" : "false"}
      style={{
        ...viewerThemeStyle,
        ...(shell.cardFloats && shell.cardPos
          ? {
              transform: `translate3d(${shell.cardPos.x}px, ${shell.cardPos.y}px, 0)`,
            }
          : null),
      }}
      onDoubleClick={shell.onCardDoubleClick}
    >
      <div
        ref={shell.barRef}
        className={`${styles.bar} ${isLtr ? styles.ltr : ""}`}
        data-orientation={orientation}
        data-fullscreen={shell.cardFloats ? "true" : "false"}
        data-expanded={shell.expanded ? "true" : "false"}
        data-text-mode={emaki.activeMode}
        data-content-tab={emaki.contentTab}
      >
        <div
          className={styles.header}
          onPointerDown={shell.onCardPointerDown}
          onPointerMove={shell.onCardPointerMove}
          onPointerUp={shell.onCardPointerUp}
          onPointerCancel={shell.onCardPointerCancel}
          onClickCapture={shell.onCardClickCapture}
        >
          <SceneCommentaryBarHeaderView
            shell={shell}
            chapterTitle={derived.chapterTitle}
            toggleExpanded={toggleExpanded}
            t={t}
            emaki={emaki}
            byobu={byobu}
            titleen={titleen}
            title={title}
            baseShareTitle={derived.baseShareTitle}
            spotDisplay={derived.spotDisplay}
            locale={locale}
            navIndex={navIndex}
            openPolaroidModal={openPolaroidModal}
            activeGeoSpot={derived.activeGeoSpot}
            onOpenMapDrawer={onOpenMapDrawer}
            onIdleActivity={onIdleActivity}
          />
          <SceneCommentaryBarBodyView
            shell={shell}
            byobu={byobu}
            emaki={emaki}
            allSpots={allSpots}
            t={t}
            isLtr={isLtr}
            showFolkloreList={showFolkloreList}
            showModeTabs={derived.showModeTabs}
            folkloreToggleLabel={folkloreToggleLabel}
            onIdleActivity={onIdleActivity}
            selectedSpot={selectedSpot}
            spotDisplay={derived.spotDisplay}
            locale={locale}
            onClearSelectedSpot={onClearSelectedSpot}
            setIsFolkloreOpen={setIsFolkloreOpen}
            data={data}
            toggleExpanded={toggleExpanded}
            onSelectSpotFromCommentary={onSelectSpotFromCommentary}
            titleen={titleen}
            readMoreLabel={derived.readMoreLabel}
            activeSliceNumber={derived.activeSliceNumber}
          />
          <SceneCommentaryUtilityView
            quizFab={quizFab}
            byobu={byobu}
            allSpots={allSpots}
            locale={locale}
            emaki={emaki}
            isFolkloreOpen={isFolkloreOpen}
            isPlayMode={isPlayMode}
            folkloreToggleLabel={folkloreToggleLabel}
            onIdleActivity={onIdleActivity}
            setIsFolkloreOpen={setIsFolkloreOpen}
            shell={shell}
            hasMultipleSections={derived.hasMultipleSections}
            t={t}
          />
        </div>
      </div>
      {folkloreChrome}
    </div>
  );
};

export default SceneCommentaryBar;