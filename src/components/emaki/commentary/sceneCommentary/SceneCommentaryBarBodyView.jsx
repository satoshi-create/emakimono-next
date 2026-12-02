/**
 * コメントバー本文領域（目次・絵引・モードタブ・屏風/絵巻本文）。
 */
import {
  ByobuSpotIndexSection,
  ByobuSpotCategoryLine,
  ByobuSpotClampText,
  ByobuSpotPersistentActions,
} from "@/components/emaki/commentary/ByobuSpotCommentaryView";
import {
  EmakiSectionIndex,
  EmakiFolkloreListHeader,
  EmakiModeTabs,
  EmakiSceneBodyContent,
} from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import styles from "@/styles/SceneCommentaryBar.module.css";

export function SceneCommentaryBarBodyView({
  shell,
  byobu,
  emaki,
  allSpots,
  t,
  isLtr,
  showFolkloreList,
  showModeTabs,
  folkloreToggleLabel,
  onIdleActivity,
  selectedSpot,
  spotDisplay,
  locale,
  onClearSelectedSpot,
  setIsFolkloreOpen,
  data,
  toggleExpanded,
  onSelectSpotFromCommentary,
  titleen,
  readMoreLabel,
  activeSliceNumber,
}) {
  if (shell.viewMode === "index") {
    return byobu.isByobuSpotMode ? (
      <ByobuSpotIndexSection
        viewMode={shell.viewMode}
        isByobuSpotMode={byobu.isByobuSpotMode}
        spotActiveIndex={byobu.spotActiveIndex}
        spotIndexRows={byobu.spotIndexRows}
        handleNavigateSpot={byobu.handleNavigateSpot}
        t={t}
      />
    ) : (
      <EmakiSectionIndex
        viewMode={shell.viewMode}
        isByobuSpotMode={byobu.isByobuSpotMode}
        activeIndex={emaki.activeIndex}
        indexRows={emaki.indexRows}
        handleNavigate={emaki.handleNavigate}
        onSectionStep={emaki.handleSectionStep}
        isLtr={isLtr}
        t={t}
      />
    );
  }

  if (showFolkloreList) {
    return (
      <EmakiFolkloreListHeader
        showFolkloreList={showFolkloreList}
        showModeTabs={showModeTabs}
        availableModes={emaki.availableModes}
        handleTextMode={emaki.handleTextMode}
        t={t}
        chapterFolkloreItems={emaki.chapterFolkloreItems}
        sceneThumbSrc={emaki.sceneThumbSrc}
        handleFolkloreSelect={emaki.handleFolkloreSelect}
        onIdleActivity={onIdleActivity}
        folkloreToggleLabel={folkloreToggleLabel}
      />
    );
  }

  return (
    <>
      {byobu.isByobuSpotMode && byobu.activeByobuSpot ? (
        <ByobuSpotCategoryLine
          isByobuSpotMode={byobu.isByobuSpotMode}
          activeByobuSpot={byobu.activeByobuSpot}
          categoryLabel={spotDisplay?.categoryLabel}
        />
      ) : (
        <EmakiModeTabs
          showModeTabs={showModeTabs}
          isByobuSpotMode={byobu.isByobuSpotMode}
          availableModes={emaki.availableModes}
          contentTab={emaki.contentTab}
          activeMode={emaki.activeMode}
          locale={locale}
          t={t}
          handleTextMode={emaki.handleTextMode}
          selectedSpot={selectedSpot}
          spotDisplay={emaki.emakiSpotDisplay}
          setIsFolkloreOpen={setIsFolkloreOpen}
          setViewMode={shell.setViewMode}
          setContentTab={emaki.setContentTab}
          onClearSelectedSpot={onClearSelectedSpot}
          panels={data?.panels}
        />
      )}
      {byobu.isByobuSpotMode ? (
        <>
          <button
            type="button"
            className={styles.body}
            onClick={toggleExpanded}
            aria-expanded={shell.expanded}
            aria-label={
              shell.expanded
                ? t("viewer.closeDetails")
                : t("viewer.seeDetailsOfSection")
            }
          >
            <span className={styles.bodyText}>
              <ByobuSpotClampText
                isByobuSpotMode={byobu.isByobuSpotMode}
                activeByobuSpot={byobu.activeByobuSpot}
                locale={locale}
                spotDisplay={byobu.spotDisplay}
              />
            </span>
          </button>
          <div
            style={{
              padding: "0 14px 6px",
              width: "100%",
              flex: "0 0 auto",
            }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <ByobuSpotPersistentActions
              isByobuSpotMode={byobu.isByobuSpotMode}
              activeByobuSpot={byobu.activeByobuSpot}
              locale={locale}
              allSpots={allSpots}
              onSelectSpot={onSelectSpotFromCommentary}
              spotDisplay={byobu.spotDisplay}
              crossEditionLinks={byobu.crossEditionLinks}
              hubComparisonLink={byobu.hubComparisonLink}
              titleen={titleen}
            />
          </div>
        </>
      ) : (
        <EmakiSceneBodyBlock
          emaki={emaki}
          shell={shell}
          toggleExpanded={toggleExpanded}
          t={t}
          selectedSpot={selectedSpot}
          spotDisplay={spotDisplay}
          titleen={titleen}
          locale={locale}
          readMoreLabel={readMoreLabel}
          panels={data?.panels}
          activeSliceNumber={activeSliceNumber}
        />
      )}
    </>
  );
}

function EmakiSceneBodyBlock({
  emaki,
  shell,
  toggleExpanded,
  t,
  selectedSpot,
  spotDisplay,
  titleen,
  locale,
  readMoreLabel,
  panels,
  activeSliceNumber,
}) {
  const isPanelTab = emaki.contentTab === "panel";
  const bodyCommon = {
    className: styles.body,
    onClick: toggleExpanded,
    "aria-expanded": shell.expanded,
    "aria-label": shell.expanded
      ? t("viewer.closeDetails")
      : t("viewer.seeDetailsOfSection"),
  };
  const textWrapClass = isPanelTab
    ? styles.bodyTextPanelRoot
    : `${styles.bodyText} ${
        emaki.activeMode === "kobun" && emaki.contentTab === "scene"
          ? styles.bodyTextClassical
          : ""
      }`;

  const bodyContentProps = {
    isByobuSpotMode: false,
    contentTab: emaki.contentTab,
    selectedSpot,
    spotDisplay: emaki.emakiSpotDisplay,
    activeMode: emaki.activeMode,
    tansakuData: emaki.tansakuData,
    titleen,
    filterEkotobas: emaki.filterEkotobas,
    handleNavigate: emaki.handleNavigate,
    setSelectedMotifId: emaki.setSelectedMotifId,
    relatedScenes: emaki.relatedScenes,
    selectedMotifId: emaki.selectedMotifId,
    souData: emaki.souData,
    chapterTexts: emaki.chapterTexts,
    expanded: shell.expanded,
    locale,
    readMoreLabel,
    panels,
    activeSliceNumber,
  };

  const bodyInner = (
    <span className={textWrapClass}>
      <EmakiSceneBodyContent {...bodyContentProps} />
    </span>
  );

  return isPanelTab ? (
    <div
      {...bodyCommon}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleExpanded();
        }
      }}
    >
      {bodyInner}
    </div>
  ) : (
    <button type="button" {...bodyCommon}>
      {bodyInner}
    </button>
  );
}