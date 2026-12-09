/**
 * 縦画面インライン解説バー（フッター固定・本文縦スクロール・段ナビ・発見スロット）。
 */
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
import {
  ByobuSpotIndexSection,
  ByobuSpotCategoryLine,
  ByobuSpotClampText,
  ByobuSpotPersistentActions,
  ByobuSpotFooterNav,
} from "@/components/emaki/commentary/ByobuSpotCommentaryView";
import {
  EmakiSectionIndex,
  EmakiFolkloreListHeader,
  EmakiModeTabs,
  EmakiSceneBodyContent,
  resolveActivePanel,
} from "@/components/emaki/commentary/EmakiSceneCommentaryView";
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import ShareButtons from "@/components/emaki/viewer/ShareButtons";
import PortraitDiscoverySlot from "@/components/emaki/viewer/PortraitDiscoverySlot";
import { resolveCommentaryShareTitle } from "@/components/emaki/commentary/sceneCommentaryBarShareTitle";
import shared from "@/styles/SceneCommentaryBar.module.css";
import styles from "@/styles/PortraitCommentaryBar.module.css";
import {
  faList,
  faTimeline,
  faXmark,
  faCircleInfo,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import dynamic from "next/dynamic";
import Link from "next/link";

const EmakiEraTimeline = dynamic(
  () => import("@/components/chronology/EmakiEraTimeline"),
  { ssr: false }
);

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
  onSelectSpotFromCommentary,
  onIdleActivity,
  isPlayMode,
  setIsFolkloreOpen,
  portraitFooterMeta,
  onOpenMetadataModal,
  onOpenSectionIndexModal,
  onSectionSwipeStart,
  onSectionSwipeEnd,
  onSectionSwipeCancel,
  isFolkloreOpen,
  folkloreChrome,
  openPolaroidModal,
  baseShareTitle = "",
}) {
  const spotDisplay = byobu.isByobuSpotMode
    ? byobu.spotDisplay
    : emaki.emakiSpotDisplay;

  const discoveryEnabled =
    !byobu.isByobuSpotMode &&
    shell.viewMode === "commentary" &&
    !showFolkloreList;

  const discoveryRemeasureKey = [
    shell.closed,
    shell.viewMode,
    shell.expanded,
    emaki.activeMode,
    emaki.contentTab,
    emaki.activeIndex,
    navIndex,
    byobu.isByobuSpotMode ? "byobu" : "emaki",
  ].join("|");

  const renderBody = () => {
    if (byobu.isByobuSpotMode) {
      return (
        <>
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
      );
    }

    const isPanelTab = emaki.contentTab === "panel";
    const textWrapClass = isPanelTab
      ? shared.bodyTextPanelRoot
      : `${shared.bodyText} ${styles.bodyText} ${
          emaki.activeMode === "kobun" && emaki.contentTab === "scene"
            ? shared.bodyTextClassical
            : ""
        }`;
    const bodyInner = (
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
        role="button"
        tabIndex={0}
        aria-expanded={shell.expanded}
        aria-label={
          shell.expanded
            ? t("viewer.closeDetails")
            : t("viewer.seeDetailsOfSection")
        }
      >
        {bodyInner}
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

    return (
      <div
        className={styles.bodyRow}
        role="navigation"
        aria-label={navAria}
      >
        <button
          type="button"
          className={styles.bodyNavBtn}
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
          <div className={`${shared.titleLine} ${styles.titleLine}`}>
            <button
              type="button"
              className={`${shared.titleBtn} ${styles.titleBtn}`}
              aria-expanded={shell.expanded}
              aria-label={
                shell.expanded
                  ? t("viewer.closeDetails")
                  : t("viewer.seeDetailsOfSection")
              }
            >
              <span
                className={`${shared.title} ${styles.title}`}
                style={{ color: "var(--era-text)" }}
              >
                {chapterTitle}
              </span>
            </button>
            <div
              className={`${shared.titleActions} ${styles.titleActions}`}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {sectionPageLabel ? (
                <span
                  className={styles.sectionPageIndicator}
                  aria-label={
                    emaki.contentTab === "panel"
                      ? locale === "ja"
                        ? `場面 ${sectionPageLabel}`
                        : `Panel ${sectionPageLabel}`
                      : locale === "ja"
                        ? `段 ${sectionPageLabel}`
                        : `Section ${sectionPageLabel}`
                  }
                >
                  {sectionPageLabel}
                </span>
              ) : null}
              {(byobu.isByobuSpotMode
                ? byobu.activeByobuSpot && byobu.spotLikeSceneIndex != null
                : emaki.current != null) ? (
                <SceneLikeButton
                  titleen={titleen}
                  title={title}
                  chapter={
                    byobu.isByobuSpotMode
                      ? byobu.activeByobuSpot?.name
                      : emaki.current?.chapter
                  }
                  index={
                    byobu.isByobuSpotMode
                      ? byobu.spotLikeSceneIndex
                      : emaki.current?.linkId
                  }
                  variant="bar"
                />
              ) : null}
              <ShareButtons
                variant="share"
                navIndex={
                  byobu.isByobuSpotMode
                    ? byobu.activeByobuSpotEntry?.linkId ?? navIndex
                    : navIndex
                }
                emakiId={titleen}
                openPolaroidModal={openPolaroidModal}
                shareTitle={resolveCommentaryShareTitle({
                  baseShareTitle,
                  byobu,
                  spotDisplay,
                  emaki,
                  locale,
                })}
                spotId={
                  byobu.isByobuSpotMode && byobu.activeByobuSpot?.id
                    ? String(byobu.activeByobuSpot.id)
                    : undefined
                }
              />
            </div>
          </div>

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
                />
              )}
              {renderBody()}
            </>
          )}

          <PortraitDiscoverySlot
            data={data}
            locale={locale}
            enabled={discoveryEnabled}
            remeasureKey={discoveryRemeasureKey}
          />

          <div className={`${shared.utilityActions} ${styles.utilityActions}`}>
            {!byobu.isByobuSpotMode && portraitFooterMeta ? (
              <div className={styles.portraitMetaRow}>
                <div className={styles.portraitMetaFooter}>
                  {portraitFooterMeta.titleNode}
                  {portraitFooterMeta.subNode}
                </div>
                <div className={`${shared.utilityActionsEnd} ${styles.utilityActionsEnd}`}>
                  {onOpenMetadataModal && (
                    <button
                      type="button"
                      className={`${shared.listBtn} ${styles.metaListBtn}`}
                      onClick={onOpenMetadataModal}
                      aria-label={t("viewer.workInfo", {
                        defaultValue:
                          locale === "ja"
                            ? "作品情報・関連作品"
                            : "Work info & related",
                      })}
                      title={t("viewer.workInfo", {
                        defaultValue:
                          locale === "ja"
                            ? "作品情報・関連作品"
                            : "Work info & related",
                      })}
                    >
                      <FontAwesomeIcon icon={faCircleInfo} />
                    </button>
                  )}
                  {hasMultipleSections && (
                    <button
                      type="button"
                      className={`${shared.listBtn} ${styles.metaListBtn} ${
                        shell.viewMode === "index" ? shared.listBtnActive : ""
                      }`}
                      onClick={() => {
                        setIsFolkloreOpen(false);
                        if (onOpenSectionIndexModal) {
                          onOpenSectionIndexModal({
                            indexRows: emaki.indexRows,
                            activeIndex: emaki.activeIndex,
                            onNavigate: emaki.handleNavigate,
                            onSectionStep: emaki.handleSectionStep,
                            isLtr,
                          });
                          return;
                        }
                        shell.setViewMode((v) =>
                          v === "index" ? "commentary" : "index"
                        );
                      }}
                      aria-label={t("viewer.sectionList")}
                      title={t("viewer.sectionList")}
                    >
                      <FontAwesomeIcon icon={faList} />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <ByobuSpotFooterNav
                  isByobuSpotMode={byobu.isByobuSpotMode}
                  activeByobuSpot={byobu.activeByobuSpot}
                  allSpots={allSpots}
                  spotActiveIndex={byobu.spotActiveIndex}
                  locale={locale}
                  handleNavigateSpot={byobu.handleNavigateSpot}
                  prevSpot={byobu.prevSpot}
                  nextSpot={byobu.nextSpot}
                />
                <div className={shared.utilityActionsEnd}>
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
                  {hasMultipleSections && (
                    <button
                      type="button"
                      className={`${shared.listBtn} ${
                        shell.viewMode === "index" ? shared.listBtnActive : ""
                      }`}
                      onClick={() => {
                        setIsFolkloreOpen(false);
                        shell.setViewMode((v) =>
                          v === "index" ? "commentary" : "index"
                        );
                      }}
                      aria-label={
                        shell.viewMode === "index"
                          ? t("viewer.backToCommentary")
                          : t("viewer.sectionList")
                      }
                      aria-expanded={shell.viewMode === "index"}
                      title={
                        shell.viewMode === "index"
                          ? t("viewer.backToCommentary")
                          : t("viewer.sectionList")
                      }
                    >
                      <FontAwesomeIcon icon={faList} />
                    </button>
                  )}
                  {emaki.eraen && (
                    <EmakiEraTimeline
                      eraen={emaki.eraen}
                      t={t}
                      trigger={(open) =>
                        open ? (
                          <button
                            type="button"
                            className={shared.timelineBtn}
                            onClick={open}
                            aria-haspopup="dialog"
                            aria-label={t("timeline.embedTitle")}
                            title={t("timeline.embedTitle")}
                          >
                            <FontAwesomeIcon icon={faTimeline} />
                          </button>
                        ) : (
                          <Link href="/timeline">
                            <a
                              className={shared.timelineBtn}
                              aria-label={t("timeline.embedTitle")}
                              title={t("timeline.embedTitle")}
                            >
                              <FontAwesomeIcon icon={faTimeline} />
                            </a>
                          </Link>
                        )
                      }
                    />
                  )}
                  <button
                    type="button"
                    className={shared.closeBtn}
                    onClick={() => {
                      shell.setViewMode("commentary");
                      shell.setClosed(true);
                    }}
                    aria-label={t("viewer.closeCommentaryBar", {
                      defaultValue:
                        locale === "en"
                          ? "Close commentary bar"
                          : "解説バーを閉じる",
                    })}
                  >
                    <FontAwesomeIcon icon={faXmark} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {folkloreChrome}
    </div>
  );
}
