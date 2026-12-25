/**
 * コメントバー本文領域（目次・絵引・モードタブ・屏風/絵巻本文）。
 */
import {
  ByobuSpotCategoryLine,
  ByobuSpotClampText,
  ByobuSpotPersistentActions,
} from "@/components/emaki/commentary/ByobuSpotCommentaryView";
import {
  EmakiFolkloreListHeader,
  EmakiModeTabs,
  EmakiSceneBodyContent,
} from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import StructureDiagram from "@/components/emaki/commentary/StructureDiagram";
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import portraitStyles from "@/components/emaki/commentary/portraitCommentaryBarStyles";

// 左右カルーセル矢印付きで本文を包む（矢印が無い場合は本文のみ）
function renderWithNav(bodyEl, sectionNav, compactNav = false) {
  if (!sectionNav) return bodyEl;
  const { left, right, onNavigate, emptyLeft, emptyRight, ariaLabel } = sectionNav;
  const navBtnCompactStyle = compactNav
    ? { flex: "0 0 20px", width: 20, minWidth: 18, maxWidth: 20, fontSize: "1.05rem" }
    : undefined;
  return (
    <div
      className={portraitStyles.bodyRow}
      role="navigation"
      aria-label={ariaLabel}
      style={compactNav ? { gap: 0, padding: "0 2px" } : undefined}
    >
      <button
        type="button"
        className={portraitStyles.bodyNavBtn}
        style={navBtnCompactStyle}
        disabled={!left}
        aria-label={left ? left.title : emptyLeft}
        onClick={(e) => {
          e.stopPropagation();
          if (left) onNavigate(left.idx);
        }}
      >
        <span aria-hidden="true">‹</span>
      </button>
      {bodyEl}
      <button
        type="button"
        className={portraitStyles.bodyNavBtn}
        style={navBtnCompactStyle}
        disabled={!right}
        aria-label={right ? right.title : emptyRight}
        onClick={(e) => {
          e.stopPropagation();
          if (right) onNavigate(right.idx);
        }}
      >
        <span aria-hidden="true">›</span>
      </button>
    </div>
  );
}

export function SceneCommentaryBarBodyView({
  shell,
  byobu,
  emaki,
  allSpots,
  t,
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
  sectionNav = null,
  navIndex = null,
  onOpenSectionIndexModal = null,
}) {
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

  if (byobu.isByobuSpotMode) {
    return (
      <>
        <ByobuSpotCategoryLine
          isByobuSpotMode={byobu.isByobuSpotMode}
          activeByobuSpot={byobu.activeByobuSpot}
          categoryLabel={spotDisplay?.categoryLabel}
        />
        {renderWithNav(
          <div
            role="button"
            tabIndex={0}
            className={styles.body}
            onClick={() => {
              // テキスト選択（ドラッグ）直後の誤トグルを抑止
              if (typeof window !== "undefined" && window.getSelection?.()?.toString()) return;
              toggleExpanded();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleExpanded();
              }
            }}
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
          </div>,
          sectionNav
        )}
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
            spotDisplay={byobu.spotDisplay}
            crossEditionLinks={byobu.crossEditionLinks}
            hubComparisonLink={byobu.hubComparisonLink}
            titleen={titleen}
            onClearSelectedSpot={onClearSelectedSpot}
          />
        </div>
      </>
    );
  }

  return (
    <>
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
        structure={emaki.structure}
      />
      {renderWithNav(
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
          emakis={data?.emakis}
          navIndex={navIndex}
          onOpenSectionIndexModal={onOpenSectionIndexModal}
        />,
        sectionNav,
        emaki.contentTab === "structure" && Boolean(emaki.structure)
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
  emakis = null,
  navIndex = null,
  onOpenSectionIndexModal = null,
}) {
  const isPanelTab = emaki.contentTab === "panel";
  const isStructureTab =
    emaki.contentTab === "structure" && Boolean(emaki.structure);
  if (isStructureTab) {
    return (
      <div
        className={styles.body}
        style={{ cursor: "default", padding: "0 2px 2px" }}
      >
        <StructureDiagram
          structure={emaki.structure}
          locale={locale}
          rows={emaki.indexRows}
          emakis={emakis}
          activeEmakiIndex={navIndex}
          onNavigate={emaki.handleNavigate}
          compact
          onExpand={onOpenSectionIndexModal || undefined}
          expandLabel={t("viewer.sectionList")}
        />
      </div>
    );
  }
  const bodyCommon = {
    className: styles.body,
    role: "button",
    tabIndex: 0,
    onClick: () => {
      // テキスト選択（ドラッグ）直後の誤トグルを抑止
      if (typeof window !== "undefined" && window.getSelection?.()?.toString()) return;
      toggleExpanded();
    },
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleExpanded();
      }
    },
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

  // テキスト選択・コピーを許可するため常に role="button" の div で描画
  return <div {...bodyCommon}>{bodyInner}</div>;
}