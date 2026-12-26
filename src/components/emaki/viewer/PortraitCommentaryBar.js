import ShareButtons from "@/components/emaki/viewer/ShareButtons";
/**
 * 縦画面インライン解説バー（フッター固定・本文縦スクロール・段ナビ・発見スロット）。
 */
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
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
  resolveActivePanel,
} from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import { SceneCommentaryBarFooterView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarFooterView";
import { SceneCommentaryBarHeaderView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarHeaderView";
import StructureDiagram from "@/components/emaki/commentary/StructureDiagram";
import shared from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import styles from "@/components/emaki/commentary/portraitCommentaryBarStyles";
import { faCircleInfo, faList } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export default function PortraitCommentaryBar({
  data,
  navIndex,
  locale,
  t,
  isLtr,
  orientation,
  shell,
  emaki,
  byobu,
  viewerThemeStyle,
  viewerLayout,
  chapterTitle,
  sectionPageLabel,
  hasMultipleSections,
  showFolkloreList,
  showModeTabs,
  folkloreToggleLabel,
  readMoreLabel,
  activeSliceNumber,
  title,
  titleen,
  allSpots,
  selectedSpot,
  onClearSelectedSpot,
  onIdleActivity,
  isPlayMode,
  setIsFolkloreOpen,
  onSectionSwipeStart,
  onSectionSwipeEnd,
  onSectionSwipeCancel,
  isFolkloreOpen,
  folkloreChrome,
  openPolaroidModal,
  baseShareTitle = "",
  portraitFooterMeta = null,
  onOpenMetadataModal = null,
  showSectionIndex = false,
  onOpenSectionIndexModal = null,
}) {
  const spotDisplay = byobu.isByobuSpotMode
    ? byobu.spotDisplay
    : emaki.emakiSpotDisplay;

  const renderBody = () => {
    if (byobu.isByobuSpotMode) {
      const clampBody = (
        <button
          type="button"
          className={`${shared.body} ${styles.body}`}
          onClick={() => {}}
          aria-expanded={shell.expanded}
          aria-label={
            shell.expanded
              ? t("viewer.closeDetails")
              : t("viewer.seeDetailsOfSection")
          }
        >
          <span className={`${shared.bodyText} ${styles.bodyText}`}>
            <ByobuSpotClampText
              isByobuSpotMode={byobu.isByobuSpotMode}
              activeByobuSpot={byobu.activeByobuSpot}
              locale={locale}
              spotDisplay={byobu.spotDisplay}
            />
          </span>
        </button>
      );
      const actionsRow = (
        <div
          className={styles.byobuActionsRow}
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
      );

      const canSpotNav =
        Boolean(byobu.activeByobuSpot) &&
        Array.isArray(allSpots) &&
        allSpots.length > 1;
      if (!canSpotNav) {
        return (
          <>
            {clampBody}
            {actionsRow}
          </>
        );
      }

      const prev = byobu.prevSpot;
      const next = byobu.nextSpot;
      const leftItem = isLtr ? prev : next;
      const rightItem = isLtr ? next : prev;
      const emptyPrev =
        locale === "ja" ? "前のスポットなし" : "No previous spot";
      const emptyNext =
        locale === "ja" ? "次のスポットなし" : "No next spot";

      return (
        <>
          <div
            className={`${styles.bodyRow} !items-center !justify-center`}
            role="navigation"
            aria-label={
              locale === "ja" ? "前後のスポットへ移動" : "Spot navigation"
            }
          >
            <button
              type="button"
              className={styles.bodyNavBtn}
              disabled={!leftItem}
              aria-label={leftItem ? leftItem.title : isLtr ? emptyPrev : emptyNext}
              onClick={(e) => {
                e.stopPropagation();
                if (leftItem) byobu.handleNavigateSpot(leftItem.index);
              }}
            >
              <span aria-hidden="true">‹</span>
            </button>
            {clampBody}
            <button
              type="button"
              className={styles.bodyNavBtn}
              disabled={!rightItem}
              aria-label={
                rightItem ? rightItem.title : isLtr ? emptyNext : emptyPrev
              }
              onClick={(e) => {
                e.stopPropagation();
                if (rightItem) byobu.handleNavigateSpot(rightItem.index);
              }}
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
          {actionsRow}
        </>
      );
    }

    const isPanelTab = emaki.contentTab === "panel";
    const isStructureTab =
      emaki.contentTab === "structure" && Boolean(emaki.structure);
    const textWrapClass = isPanelTab
      ? shared.bodyTextPanelRoot
      : `${shared.bodyText} ${styles.bodyText} ${
          emaki.activeMode === "kobun" && emaki.contentTab === "scene"
            ? shared.bodyTextClassical
            : ""
        }`;
    const bodyInner = isStructureTab ? (
      <StructureDiagram
        structure={emaki.structure}
        locale={locale}
        rows={emaki.indexRows}
        emakis={data?.emakis}
        activeEmakiIndex={navIndex}
        onNavigate={emaki.handleNavigate}
        compact
        onExpand={onOpenSectionIndexModal || undefined}
        expandLabel={t("viewer.sectionList")}
      />
    ) : (
      <span className={textWrapClass}>
        <EmakiSceneBodyContent
          isByobuSpotMode={false}
          contentTab={emaki.contentTab}
          selectedSpot={selectedSpot}
          spotDisplay={emaki.emakiSpotDisplay}
          activeMode={emaki.activeMode}
          tansakuData={emaki.tansakuData}
          titleen={titleen}
          filterEkotobas={emaki.filterEkotobas}
          handleNavigate={emaki.handleNavigate}
          setSelectedMotifId={emaki.setSelectedMotifId}
          relatedScenes={emaki.relatedScenes}
          selectedMotifId={emaki.selectedMotifId}
          souData={emaki.souData}
          chapterTexts={emaki.chapterTexts}
          expanded={shell.expanded}
          locale={locale}
          readMoreLabel={readMoreLabel}
          panels={data?.panels}
          activeSliceNumber={activeSliceNumber}
          selectedPanelIndex={emaki.selectedPanelIndex}
        />
      </span>
    );

    const bodyNode = (
      <div
        className={`${shared.body} ${styles.body}`}
        {...(isStructureTab
          ? { style: { cursor: "default", padding: "0 2px 2px" } }
          : {
              role: "button",
              tabIndex: 0,
              "aria-expanded": shell.expanded,
              "aria-label": shell.expanded
                ? t("viewer.closeDetails")
                : t("viewer.seeDetailsOfSection"),
            })}
      >
        <div className="mx-auto max-w-[60ch] w-full">{bodyInner}</div>
      </div>
    );

    const panels = data?.panels;
    const usePanelNav =
      isPanelTab && Array.isArray(panels) && panels.length > 1;
    const useChapterNav =
      !usePanelNav &&
      hasMultipleSections &&
      Array.isArray(emaki.indexRows) &&
      emaki.indexRows.length > 1;

    if (!usePanelNav && !useChapterNav) return bodyNode;

    let leftItem = null;
    let rightItem = null;
    let onNav = null;
    let navAria = locale === "ja" ? "前後の段へ移動" : "Section navigation";
    let emptyPrev =
      locale === "ja" ? "前の段なし" : "No previous section";
    let emptyNext = locale === "ja" ? "次の段なし" : "No next section";

    if (usePanelNav) {
      navAria =
        locale === "ja" ? "前後の場面へ移動" : "Panel navigation";
      emptyPrev =
        locale === "ja" ? "前の場面なし" : "No previous panel";
      emptyNext = locale === "ja" ? "次の場面なし" : "No next panel";
      const hasExplicitPanel =
        Number.isInteger(emaki.selectedPanelIndex) &&
        emaki.selectedPanelIndex >= 0 &&
        emaki.selectedPanelIndex < panels.length;
      const activePanel = hasExplicitPanel
        ? panels[emaki.selectedPanelIndex]
        : (resolveActivePanel(panels, activeSliceNumber) ?? panels[0]);
      const cur = hasExplicitPanel
        ? emaki.selectedPanelIndex
        : Math.max(0, panels.indexOf(activePanel));
      const prevIdx = cur > 0 ? cur - 1 : null;
      const nextIdx = cur < panels.length - 1 ? cur + 1 : null;
      const prevTitle =
        prevIdx !== null
          ? panels[prevIdx]?.title ||
            panels[prevIdx]?.titleen ||
            `Panel ${prevIdx + 1}`
          : null;
      const nextTitle =
        nextIdx !== null
          ? panels[nextIdx]?.title ||
            panels[nextIdx]?.titleen ||
            `Panel ${nextIdx + 1}`
          : null;
      leftItem = isLtr
        ? prevIdx !== null
          ? { idx: prevIdx, title: prevTitle }
          : null
        : nextIdx !== null
          ? { idx: nextIdx, title: nextTitle }
          : null;
      rightItem = isLtr
        ? nextIdx !== null
          ? { idx: nextIdx, title: nextTitle }
          : null
        : prevIdx !== null
          ? { idx: prevIdx, title: prevTitle }
          : null;
      onNav = (idx) => emaki.handleNavigatePanel?.(idx);
    } else {
      const total = emaki.indexRows.length;
      const cur = Number.isInteger(emaki.activeIndex) ? emaki.activeIndex : 0;
      const prevIdx = cur > 0 ? cur - 1 : null;
      const nextIdx = cur < total - 1 ? cur + 1 : null;
      const prevRow = prevIdx !== null ? emaki.indexRows[prevIdx] : null;
      const nextRow = nextIdx !== null ? emaki.indexRows[nextIdx] : null;
      leftItem = isLtr
        ? prevRow
          ? { idx: prevIdx, title: prevRow.title }
          : null
        : nextRow
          ? { idx: nextIdx, title: nextRow.title }
          : null;
      rightItem = isLtr
        ? nextRow
          ? { idx: nextIdx, title: nextRow.title }
          : null
        : prevRow
          ? { idx: prevIdx, title: prevRow.title }
          : null;
      onNav = (idx) => emaki.handleNavigate(idx);
    }

    const compactNavBtnStyle = isStructureTab
      ? { flex: "0 0 20px", width: 20, minWidth: 18, maxWidth: 20, fontSize: "1.05rem" }
      : undefined;
    return (
      <div
        className={styles.bodyRow}
        role="navigation"
        aria-label={navAria}
        style={isStructureTab ? { gap: 0, padding: "0 2px" } : undefined}
      >
        <button
          type="button"
          className={styles.bodyNavBtn}
          style={compactNavBtnStyle}
          disabled={!leftItem}
          aria-label={leftItem ? leftItem.title : emptyPrev}
          onClick={(e) => {
            e.stopPropagation();
            if (leftItem) onNav(leftItem.idx);
          }}
        >
          <span aria-hidden="true">‹</span>
        </button>
        {bodyNode}
        <button
          type="button"
          className={styles.bodyNavBtn}
          style={compactNavBtnStyle}
          disabled={!rightItem}
          aria-label={rightItem ? rightItem.title : emptyNext}
          onClick={(e) => {
            e.stopPropagation();
            if (rightItem) onNav(rightItem.idx);
          }}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
    );
  };

  return (
    <div
      ref={shell.wrapRef}
      className={`${shared.wrap} ${styles.wrap} ${
        shell.isCardDragging ? shared.dragging : ""
      } ${isLtr ? shared.ltr : ""}`}
      data-commentary-bar="true"
      data-viewer-mode={viewerLayout.viewerMode}
      data-layout-placement={viewerLayout.layoutPlacement}
      data-fullscreen="false"
      style={viewerThemeStyle}
      onWheel={(e) => e.stopPropagation()}
      onTouchStart={onSectionSwipeStart}
      onTouchEnd={onSectionSwipeEnd}
      onTouchCancel={onSectionSwipeCancel}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div
        ref={shell.barRef}
        className={`${shared.bar} ${styles.portraitInlineBar} ${
          isLtr ? shared.ltr : ""
        }`}
        data-orientation={orientation}
        data-fullscreen="false"
        data-expanded={shell.expanded ? "true" : "false"}
        data-text-mode={emaki.activeMode}
        data-content-tab={emaki.contentTab}
        data-view-mode={shell.viewMode}
      >
        {!byobu.isByobuSpotMode &&
        hasMultipleSections &&
        Array.isArray(emaki.indexRows) &&
        emaki.indexRows.length > 1 ? (
          <div
            className={`${styles.scrollSegmentBar} ${isLtr ? styles.ltr : ""}`}
            role="tablist"
            aria-label={
              locale === "ja" ? "巻物の進行位置" : "Scroll section progress"
            }
          >
            {emaki.indexRows.map((row, idx) => {
              const cur = Number.isInteger(emaki.activeIndex)
                ? emaki.activeIndex
                : 0;
              const isCurrent = idx === cur;
              const isPassed = idx < cur;
              return (
                <button
                  key={row.linkId || idx}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={row.title}
                  className={`${styles.scrollSegment} ${
                    isCurrent
                      ? styles.scrollSegmentCurrent
                      : isPassed
                        ? styles.scrollSegmentPassed
                        : ""
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    emaki.handleNavigate(idx);
                  }}
                />
              );
            })}
          </div>
        ) : null}

        <div
          className={`${shared.header} ${styles.header}`}
          onPointerDown={shell.onCardPointerDown}
          onPointerMove={shell.onCardPointerMove}
          onPointerUp={shell.onCardPointerUp}
          onPointerCancel={shell.onCardPointerCancel}
          onClickCapture={shell.onCardClickCapture}
        >
          <SceneCommentaryBarHeaderView
            shell={shell}
            chapterTitle={chapterTitle}
            toggleExpanded={() => {}}
            t={t}
            emaki={emaki}
            byobu={byobu}
            titleen={titleen}
            title={title}
            titleLineClassName={`${styles.titleLine} !flex !flex-row !flex-nowrap !items-center !justify-between !pt-1 !pb-0.5`}
            titleBtnClassName={`${styles.titleBtn} !w-auto !min-w-0 !flex-1`}
            titleClassName={styles.title}
            titleActionsClassName={`${styles.titleActions} !flex !flex-row !flex-nowrap !w-auto !shrink-0 !items-center gap-0.5 sm:gap-1 [&_button]:!h-[22px] [&_button]:!w-[22px] [&_button]:!min-h-[22px] [&_button]:!min-w-[22px] sm:[&_button]:!h-7 sm:[&_button]:!w-7 sm:[&_button]:!min-h-7 sm:[&_button]:!min-w-7 [&_button]:text-[0.85rem] sm:[&_button]:text-[0.95rem] [&_button]:!p-0`}
            extraActions={
              <ShareButtons
                variant="share"
                navIndex={
                  byobu.isByobuSpotMode
                    ? byobu.activeByobuSpotEntry?.linkId ?? navIndex
                    : navIndex
                }
                emakiId={titleen}
                shareTitle={baseShareTitle}
                spotId={
                  byobu.isByobuSpotMode && byobu.activeByobuSpot?.id
                    ? String(byobu.activeByobuSpot.id)
                    : undefined
                }
              />
            }
          />

          {shell.viewMode === "index" ? (
            byobu.isByobuSpotMode ? (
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
                titleen={titleen}
                title={title}
                enableSceneLikes
                spotIndexRows={byobu.spotIndexRows}
                spotActiveIndex={byobu.spotActiveIndex}
                onNavigateSpot={byobu.handleNavigateSpot}
                structure={emaki.structure}
                emakis={data?.emakis}
              />
            )
          ) : showFolkloreList ? (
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
          ) : (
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
                  structure={emaki.structure}
                />
              )}
              {renderBody()}
            </>
          )}

          {false && (
          <SceneCommentaryBarFooterView
            shell={shell}
            t={t}
            emaki={emaki}
            byobu={byobu}
            titleen={titleen}
            title={title}
            baseShareTitle={baseShareTitle}
            spotDisplay={spotDisplay}
            locale={locale}
            navIndex={navIndex}
            openPolaroidModal={openPolaroidModal}
            sectionPageLabel={sectionPageLabel}
            showHubLinks={false}
            showShare={false}
            footerClassName="!py-1"
            showSectionIndex={false}
            onOpenSectionIndexModal={onOpenSectionIndexModal}
          />
          )}
        </div>
        <div className={`${styles.utilityActions} ${styles.portraitMetaRow}`}>
          {portraitFooterMeta ? (
            <div
              role="button"
              tabIndex={0}
              className={`${styles.portraitMetaFooter} ${styles.portraitMetaFooterBtn}`}
              onClick={() => onOpenMetadataModal?.()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenMetadataModal?.();
                }
              }}
              aria-label={
                locale === "ja" ? "作品情報を開く" : "Open work details"
              }
              title={
                locale === "ja" ? "作品情報を開く" : "Open work details"
              }
            >
              {portraitFooterMeta.titleNode}
              {portraitFooterMeta.subNode}
            </div>
          ) : (
            <span className={styles.portraitMetaFooter} />
          )}
          <div className={`${styles.utilityActionsEnd} !gap-0.5`}>
            <FolkloreToggleButton
              count={emaki.folkloreCount}
              open={isFolkloreOpen}
              disabled={isPlayMode}
              label={folkloreToggleLabel}
              onToggle={() => {
                onIdleActivity?.();
                setIsFolkloreOpen((v) => {
                  const next = !v;
                  if (next) shell.setViewMode("commentary");
                  return next;
                });
              }}
            />
            <button
              type="button"
              className={`${shared.listBtn} ${styles.metaListBtn} !h-6 !w-6 !min-h-6 !min-w-6 sm:!h-7 sm:!w-7 sm:!min-h-7 sm:!min-w-7 !p-0 text-[0.85rem] sm:text-[0.95rem]`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenMetadataModal?.();
              }}
              aria-label={
                locale === "ja" ? "作品情報を開く" : "Open work details"
              }
              title={locale === "ja" ? "作品情報を開く" : "Open work details"}
            >
              <FontAwesomeIcon icon={faCircleInfo} />
            </button>
            {showSectionIndex && onOpenSectionIndexModal ? (
              <button
                type="button"
                className={`${shared.listBtn} ${styles.metaListBtn} !h-6 !w-6 !min-h-6 !min-w-6 sm:!h-7 sm:!w-7 sm:!min-h-7 sm:!min-w-7 !p-0 text-[0.85rem] sm:text-[0.95rem]`}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSectionIndexModal?.();
                }}
                aria-label={t("viewer.sectionList")}
                title={t("viewer.sectionList")}
              >
                <FontAwesomeIcon icon={faList} />
              </button>
            ) : null}
          </div>
        </div>
      </div>
      {folkloreChrome}
    </div>
  );
}
