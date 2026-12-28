/**
 * ボトムコメントバー: ビューア最下部に常駐するシーン解説バー（View）。
 */
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import FolkloreToggleButton from "@/components/emaki/folklore/FolkloreToggleButton";
import PortraitCommentaryBar from "@/components/emaki/viewer/PortraitCommentaryBar";
import { SceneCommentaryBarBodyView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarBodyView";
import { SceneCommentaryBarFooterView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarFooterView";
import { SceneCommentaryBarHeaderView } from "@/components/emaki/commentary/sceneCommentary/SceneCommentaryBarHeaderView";
import { useSceneCommentaryBarController } from "@/components/emaki/commentary/useSceneCommentaryBarController";
import { faBookOpen, faList } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const SceneCommentaryBar = (props) => {
  const {
    quizFab = null,
    onIdleActivity,
    openPolaroidModal,
    selectedSpot = null,
    onClearSelectedSpot,
    allSpots = [],
    portraitFooterMeta = null,
    onOpenMetadataModal = null,
    isPlayMode = false,
  } = props;

  const c = useSceneCommentaryBarController(props);

  if (c.isEmpty) return null;

  if (c.hideBarEntirely) return null;
  if (c.closedIndexModalOnly) return c.sectionIndexModal;

  if (c.shell.closed) {
    return (
      <>
        <div
          ref={c.shell.barRef}
          className={`${styles.reopenBar} ${c.isLtr ? styles.ltr : ""}`}
          data-commentary-bar="true"
          data-orientation={c.orientation}
          data-fullscreen={c.shell.cardFloats ? "true" : "false"}
          style={
            c.isImmersed && c.isShortUI
              ? { maxWidth: "calc(100% - 4.5rem)" }
              : undefined
          }
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {quizFab}
          <button
            type="button"
            className={styles.reopenBtn}
            onClick={() => c.shell.openCommentary()}
            aria-label={c.closedReopenShowLabel}
          >
            <FontAwesomeIcon icon={faBookOpen} />
            <span className={styles.reopenBtnLabel}>{c.closedReopenShowLabel}</span>
          </button>
          {c.hasMultipleSections ? (
            <button
              type="button"
              className={styles.reopenBtn}
              onClick={() => c.shell.openIndexModal()}
              aria-label={c.t("viewer.sectionList")}
              title={c.t("viewer.sectionList")}
            >
              <FontAwesomeIcon icon={faList} />
            </button>
          ) : null}
          {c.folkloreChrome}
        </div>
        {c.sectionIndexModal}
      </>
    );
  }

  if (c.showPortraitInlineBranch) {
    return (
      <>
        <PortraitCommentaryBar
          data={c.data}
          navIndex={c.navIndex}
          locale={c.locale}
          t={c.t}
          isLtr={c.isLtr}
          orientation={c.orientation}
          shell={c.shell}
          emaki={c.emaki}
          byobu={c.byobu}
          viewerThemeStyle={c.viewerThemeStyle}
          viewerLayout={c.viewerLayout}
          chapterTitle={c.chapterTitle}
          sectionPageLabel={c.sectionPageLabel}
          hasMultipleSections={c.hasMultipleSections}
          showFolkloreList={c.showFolkloreList}
          showModeTabs={c.showModeTabs}
          folkloreToggleLabel={c.folkloreToggleLabel}
          readMoreLabel={c.readMoreLabel}
          activeSliceNumber={c.activeSliceNumber}
          title={c.title}
          titleen={c.titleen}
          allSpots={allSpots}
          selectedSpot={selectedSpot}
          onClearSelectedSpot={onClearSelectedSpot}
          onSelectSpotFromCommentary={c.onSelectSpotFromCommentary}
          onIdleActivity={onIdleActivity}
          isPlayMode={isPlayMode}
          setIsFolkloreOpen={c.setIsFolkloreOpen}
          isFolkloreOpen={c.isFolkloreOpen}
          portraitFooterMeta={portraitFooterMeta}
          onOpenMetadataModal={onOpenMetadataModal}
          showSectionIndex={c.hasMultipleSections}
          onOpenSectionIndexModal={c.shell.openIndexModal}
          onSectionSwipeStart={c.onSectionSwipeStart}
          onSectionSwipeEnd={c.onSectionSwipeEnd}
          onSectionSwipeCancel={c.onSectionSwipeCancel}
          folkloreChrome={c.folkloreChrome}
          openPolaroidModal={openPolaroidModal}
          baseShareTitle={c.baseShareTitle}
        />
        {c.sectionIndexModal}
      </>
    );
  }

  return (
    <>
      <div
        ref={c.shell.wrapRef}
        className={[
          styles.wrap,
          c.shell.isCardDragging ? styles.dragging : "",
          c.isLtr ? styles.ltr : "",
          c.isImmersed && c.isShortUI ? "max-w-[calc(100%-4.5rem)]" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        data-commentary-bar="true"
        data-viewer-mode={c.viewerLayout.viewerMode}
        data-layout-placement={c.viewerLayout.layoutPlacement}
        data-fullscreen={c.shell.cardFloats ? "true" : "false"}
        style={{
          ...c.viewerThemeStyle,
          ...(c.shell.cardFloats && c.shell.cardPos
            ? {
                transform: `translate3d(${c.shell.cardPos.x}px, ${c.shell.cardPos.y}px, 0)`,
              }
            : null),
        }}
        onDoubleClick={c.shell.onCardDoubleClick}
        onWheel={(e) => e.stopPropagation()}
        onTouchStart={c.onSectionSwipeStart}
        onTouchEnd={c.onSectionSwipeEnd}
        onTouchCancel={c.onSectionSwipeCancel}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <div
          ref={c.shell.barRef}
          className={`${styles.bar} ${c.isLtr ? styles.ltr : ""}`}
          data-orientation={c.orientation}
          data-fullscreen={c.shell.cardFloats ? "true" : "false"}
          data-expanded={c.shell.expanded ? "true" : "false"}
          data-text-mode={c.emaki.activeMode}
          data-content-tab={c.emaki.contentTab}
        >
          <div
            className={styles.header}
            onPointerDown={c.shell.onCardPointerDown}
            onPointerMove={c.shell.onCardPointerMove}
            onPointerUp={c.shell.onCardPointerUp}
            onPointerCancel={c.shell.onCardPointerCancel}
            onClickCapture={c.shell.onCardClickCapture}
          >
            <SceneCommentaryBarHeaderView
              shell={c.shell}
              chapterTitle={c.chapterTitle}
              toggleExpanded={c.toggleExpanded}
              t={c.t}
              emaki={c.emaki}
              byobu={c.byobu}
              titleen={c.titleen}
              title={c.title}
            />
            <SceneCommentaryBarBodyView
              shell={c.shell}
              byobu={c.byobu}
              emaki={c.emaki}
              allSpots={allSpots}
              t={c.t}
              isLtr={c.isLtr}
              showFolkloreList={c.showFolkloreList}
              showModeTabs={c.showModeTabs}
              folkloreToggleLabel={c.folkloreToggleLabel}
              onIdleActivity={onIdleActivity}
              selectedSpot={selectedSpot}
              spotDisplay={c.spotDisplay}
              locale={c.locale}
              onClearSelectedSpot={onClearSelectedSpot}
              setIsFolkloreOpen={c.setIsFolkloreOpen}
              data={c.data}
              toggleExpanded={c.toggleExpanded}
              onSelectSpotFromCommentary={c.onSelectSpotFromCommentary}
              titleen={c.titleen}
              title={c.title}
              readMoreLabel={c.readMoreLabel}
              activeSliceNumber={c.activeSliceNumber}
              sectionNav={c.carouselNav}
              navIndex={c.navIndex}
              onOpenSectionIndexModal={c.shell.openIndexModal}
            />
            <SceneCommentaryBarFooterView
              shell={c.shell}
              t={c.t}
              emaki={c.emaki}
              byobu={c.byobu}
              titleen={c.titleen}
              title={c.title}
              baseShareTitle={c.baseShareTitle}
              spotDisplay={c.spotDisplay}
              locale={c.locale}
              navIndex={c.navIndex}
              openPolaroidModal={openPolaroidModal}
              sectionPageLabel={c.sectionPageLabel}
              showHubLinks={!c.isShortUI}
              showShare={false}
              showSectionIndex={false}
              onOpenSectionIndexModal={c.shell.openIndexModal}
              showCloseButton={!c.isPortraitLike || c.isImmersed}
            />
            <div className={styles.utilityActions}>
              {quizFab}
              <div className={styles.utilityActionsEnd}>
                <FolkloreToggleButton
                  count={c.emaki.folkloreCount}
                  open={c.isFolkloreOpen}
                  disabled={isPlayMode}
                  label={c.folkloreToggleLabel}
                  onToggle={c.onFolkloreToggle}
                />
              </div>
            </div>
          </div>
        </div>
        {c.folkloreChrome}
      </div>
      {c.sectionIndexModal}
    </>
  );
};

export default SceneCommentaryBar;