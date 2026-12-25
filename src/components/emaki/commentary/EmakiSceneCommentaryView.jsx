import { getLocalizedField } from "@/utils/emakiDisplayTitle";
/**
 * 絵巻モード専用 UI 断片（目次・タブ・探索・詞書本文）。
 */
import CommentaryExploreView from "@/components/emaki/commentary/CommentaryExploreView";
import CommentaryTextView from "@/components/emaki/commentary/CommentaryTextView";
import CommentarySectionIndex from "@/components/emaki/commentary/CommentarySectionIndex";
import FolkloreSceneList from "@/components/emaki/folklore/FolkloreSceneList";
import { getMotifDefinition } from "@/utils/motifNetwork";
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";
import jaMessages from "../../../../messages/ja.json";
import enMessages from "../../../../messages/en.json";

const VIEWER_PANEL_LABELS = {
  panelTab: {
    ja: "場面の解説",
    en: "Scene Commentary",
    es: "Comentario de escena",
    fr: "Commentaire de scène",
    "zh-Hans": "场景解说",
    ko: "장면 해설",
  },
  chapterTab: {
    ja: "章の解説",
    en: "Chapter Commentary",
    es: "Comentario del capítulo",
    fr: "Commentaire du chapitre",
    "zh-Hans": "章节解说",
    ko: "장 해설",
  },
  structureTab: {
    ja: "配置図",
    en: "Layout",
    es: "Plano",
    fr: "Plan",
    "zh-Hans": "配置图",
    ko: "배치도",
  },
  folkloreChip: {
    ja: "絵引",
    en: "Folklore Index",
    es: "Índice folclórico",
    fr: "Index folklorique",
    "zh-Hans": "绘引",
    ko: "그림 색인",
  },
};

function viewerPanelLabel(key, locale) {
  const mapped = VIEWER_PANEL_LABELS[key]?.[locale];
  if (mapped) return mapped;
  const ns =
    (locale === "en" ? enMessages : jaMessages).viewerPanel ?? {};
  return ns[key] ?? VIEWER_PANEL_LABELS[key]?.en ?? key;
}

export function resolveActivePanel(panels, activeSliceNumber) {
  if (!Array.isArray(panels) || panels.length === 0 || activeSliceNumber == null) {
    return null;
  }
  const sliceNum = Number(activeSliceNumber);
  if (!Number.isFinite(sliceNum)) return null;
  const byId = panels.find(
    (p) =>
      p.id === sliceNum ||
      p.panel_id === sliceNum ||
      Number(p.id) === sliceNum ||
      Number(p.panel_id) === sliceNum
  );
  if (byId) return byId;
  return (
    panels.find((p) => {
      const range = p.slice_range;
      if (!Array.isArray(range) || range.length < 2) return false;
      return range[0] <= sliceNum && sliceNum <= range[1];
    }) ?? null
  );
}

/** panels[i] の先頭画像スライス → emakis 配列上の linkId（index） */
export function findEmakiLinkIdForPanel(emakis, panel) {
  if (!Array.isArray(emakis) || !panel) return -1;
  const pid = Number(panel.id ?? panel.panel_id);
  if (Number.isFinite(pid)) {
    const byPanelId = emakis.findIndex(
      (e) => e?.cat === "image" && Number(e.panel_id) === pid
    );
    if (byPanelId >= 0) return byPanelId;
  }
  const start = Number(panel.slice_range?.[0]);
  if (!Number.isFinite(start) || start < 1) return -1;
  let imgCount = 0;
  for (let i = 0; i < emakis.length; i += 1) {
    if (emakis[i]?.cat !== "image") continue;
    imgCount += 1;
    if (imgCount === start) return i;
  }
  return -1;
}

function formatPanelSceneTitle(title, panelId, locale) {
  if (!title || panelId == null) return title;
  const id = String(panelId);
  const t = String(title).trim();
  if (
    /^(?:場面|场面)\s*\d+\s*[：:]/i.test(t) ||
    /^Panel\s+\d+\s*:/i.test(t)
  ) {
    return t;
  }
  if (locale === "ja") return `場面${id}：${t}`;
  if (locale === "zh-Hans") return `场面${id}：${t}`;
  if (locale === "fr") return `Scène ${id} : ${t}`;
  if (locale === "es") return `Escena ${id}: ${t}`;
  return `Panel ${id}: ${t}`;
}

function panelLocalizedStrings(panel, locale) {
  const title = getLocalizedField(panel, "title", locale);
  const summaryObj = panel.summary;
  const summary = summaryObj ? getLocalizedField(summaryObj, "desc", locale) : "";
  return { title, summary };
}

// 1. 段目次
export function EmakiSectionIndex({
  viewMode,
  isByobuSpotMode,
  activeIndex,
  indexRows,
  handleNavigate,
  onSectionStep,
  isLtr = false,
  t,
  titleen = "",
  title = "",
  enableSceneLikes = false,
  spotIndexRows = [],
  spotActiveIndex = -1,
  onNavigateSpot,
  structure = null,
  emakis = null,
}) {
  if (viewMode !== "index" || isByobuSpotMode) return null;
  return (
    <CommentarySectionIndex
      activeIndex={activeIndex}
      indexRows={indexRows}
      onNavigate={handleNavigate}
      onSectionStep={onSectionStep}
      isLtr={isLtr}
      t={t}
      enableSceneLikes={enableSceneLikes}
      titleen={titleen}
      title={title}
      spotIndexRows={spotIndexRows}
      spotActiveIndex={spotActiveIndex}
      onNavigateSpot={onNavigateSpot}
      structure={structure}
      emakis={emakis}
    />
  );
}

// 2. 絵引リスト表示時ヘッダ（モードタブ＋リスト）
export function EmakiFolkloreListHeader({
  showFolkloreList,
  showModeTabs,
  availableModes,
  handleTextMode,
  t,
  chapterFolkloreItems,
  sceneThumbSrc,
  handleFolkloreSelect,
  onIdleActivity,
  folkloreToggleLabel,
}) {
  if (!showFolkloreList) return null;
  return (
    <>
      {showModeTabs && (
        <div
          className={styles.modeTabs}
          role="tablist"
          aria-label={t("viewer.textMode.label")}
          onClick={(e) => e.stopPropagation()}
        >
          {availableModes.map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={false}
              className={styles.modeTab}
              onClick={() => handleTextMode(mode)}
            >
              {t(`viewer.textMode.${mode}`)}
            </button>
          ))}
        </div>
      )}
      <FolkloreSceneList
        items={chapterFolkloreItems}
        sceneThumb={sceneThumbSrc}
        onSelect={handleFolkloreSelect}
        onActivity={onIdleActivity}
        ariaLabel={folkloreToggleLabel}
      />
    </>
  );
}

// 3. 現代文・古文・解説・探索タブ（スポットタブ含む）
export function EmakiModeTabs({
  showModeTabs,
  isByobuSpotMode,
  availableModes,
  contentTab,
  activeMode,
  locale,
  t,
  handleTextMode,
  selectedSpot,
  spotDisplay,
  setIsFolkloreOpen,
  setViewMode,
  setContentTab,
  onClearSelectedSpot,
  panels,
  structure = null,
}) {
  const hasPanels = Array.isArray(panels) && panels.length > 0;
  if (isByobuSpotMode || (!showModeTabs && !hasPanels && !structure)) return null;
  return (
    <div
      className={styles.modeTabs}
      role="tablist"
      aria-label={t("viewer.textMode.label")}
      onClick={(e) => e.stopPropagation()}
    >
      {availableModes.map((mode) => (
        <span key={mode} style={{ display: "contents" }}>
          <button
            type="button"
            role="tab"
            aria-selected={contentTab === "scene" && mode === activeMode}
            className={`${styles.modeTab} ${
              contentTab === "scene" && mode === activeMode
                ? styles.modeTabActive
                : ""
            }`}
            onClick={() => {
              setContentTab("scene");
              handleTextMode(mode);
            }}
          >
            {mode === "tansaku" || mode === "sou"
              ? t(`viewer.textMode.${mode}`, {
                  defaultValue:
                    {
                      ja: "探索",
                      en: "Explore",
                      es: "Explorar",
                      fr: "Explorer",
                      "zh-Hans": "探索",
                      ko: "탐색",
                    }[locale] || "Explore",
                })
              : t(`viewer.textMode.${mode}`)}
          </button>
          {mode === "desc" &&
          !isByobuSpotMode &&
          selectedSpot &&
          spotDisplay ? (
            <span
              className={`${styles.modeTab} ${
                contentTab === "spot" ? styles.modeTabActive : ""
              }`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={contentTab === "spot"}
                className={styles.modeTab}
                style={{
                  border: "none",
                  borderBottom: "none",
                  background: "transparent",
                  padding: 0,
                  marginBottom: 0,
                  boxShadow: "none",
                }}
                onClick={() => {
                  setIsFolkloreOpen(false);
                  setViewMode("commentary");
                  setContentTab("spot");
                }}
              >
                {spotDisplay.spotTitle}
              </button>
              <button
                type="button"
                aria-label={
                  locale === "en"
                    ? "Clear spot selection"
                    : "スポット選択を解除"
                }
                title={
                  locale === "en"
                    ? "Clear spot selection"
                    : "スポット選択を解除"
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onClearSelectedSpot?.();
                }}
                style={{
                  padding: "0 2px",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  lineHeight: 1,
                  opacity: 0.65,
                  fontSize: "0.85rem",
                }}
              >
                ×
              </button>
            </span>
          ) : null}
        </span>
      ))}
      {hasPanels ? (
        <button
          type="button"
          role="tab"
          aria-selected={contentTab === "panel"}
          className={`${styles.modeTab} ${
            contentTab === "panel" ? styles.modeTabActive : ""
          }`}
          onClick={() => setContentTab("panel")}
        >
          {viewerPanelLabel("panelTab", locale)}
        </button>
      ) : null}
      {structure ? (
        <button
          type="button"
          role="tab"
          aria-selected={contentTab === "structure"}
          className={`${styles.modeTab} ${
            contentTab === "structure" ? styles.modeTabActive : ""
          }`}
          onClick={() => {
            setIsFolkloreOpen?.(false);
            setViewMode?.("commentary");
            setContentTab("structure");
          }}
        >
          {viewerPanelLabel("structureTab", locale)}
        </button>
      ) : null}
    </div>
  );
}

// 4. 絵巻本文（探索 / 詞書 / ピンスポット）
export function EmakiSceneBodyContent({
  isByobuSpotMode,
  contentTab,
  selectedSpot,
  spotDisplay,
  activeMode,
  tansakuData,
  titleen,
  filterEkotobas,
  handleNavigate,
  setSelectedMotifId,
  relatedScenes,
  selectedMotifId,
  souData,
  chapterTexts,
  expanded,
  locale,
  readMoreLabel,
  panels,
  activeSliceNumber,
  selectedPanelIndex = null,
}) {
  if (isByobuSpotMode) return null;

  if (contentTab === "spot" && selectedSpot && spotDisplay) {
    return spotDisplay.spotBody ? (
      <span>
        {expanded
          ? spotDisplay.spotBody
          : spotDisplay.spotBody.length > 120
            ? `${spotDisplay.spotBody.slice(0, 120)}…`
            : spotDisplay.spotBody}
      </span>
    ) : null;
  }

  if ((activeMode === "tansaku" || activeMode === "sou") && tansakuData) {
    const activeMotif = getMotifDefinition(selectedMotifId);
    return (
      <CommentaryExploreView
        activeMotif={activeMotif}
        currentEmakiSlug={titleen}
        onNavigateSameEmaki={(chapter) => {
          const targetIdx = filterEkotobas.findIndex(
            (item) => String(item.chapter) === String(chapter)
          );
          if (targetIdx !== -1) {
            handleNavigate(targetIdx);
          }
        }}
        onSelectMotif={setSelectedMotifId}
        relatedScenes={relatedScenes}
        selectedMotifId={selectedMotifId}
        souData={souData}
      />
    );
  }

  const hasPanels = Array.isArray(panels) && panels.length > 0;

  if (hasPanels && contentTab === "panel") {
    const hasExplicitPanel =
      Number.isInteger(selectedPanelIndex) &&
      selectedPanelIndex >= 0 &&
      selectedPanelIndex < panels.length;
    const activePanel = hasExplicitPanel
      ? panels[selectedPanelIndex]
      : (resolveActivePanel(panels, activeSliceNumber) ?? panels[0]);
    const panelCopy = panelLocalizedStrings(activePanel, locale);
    const summaryText = panelCopy.summary ?? "";
    const summaryCollapsed =
      !expanded && summaryText.length > 120
        ? `${summaryText.slice(0, 120)}…`
        : summaryText;
    const showSummaryMore = !expanded && summaryText.length > 120;
    return (
      <span className={styles.bodyText}>
        {panelCopy.title ? (
          <span className={styles.panelSceneTitle}>
            {formatPanelSceneTitle(panelCopy.title, activePanel.id, locale)}
          </span>
        ) : null}
        {summaryText ? (
          <>
            {panelCopy.title ? " " : null}
            {summaryCollapsed}
            {showSummaryMore ? (
              <span
                style={{
                  display: "inline",
                  fontSize: "0.75rem",
                  color: "var(--bar-text-muted, rgba(0, 0, 0, 0.45))",
                  fontWeight: 400,
                  marginLeft: "6px",
                }}
              >
                …{readMoreLabel}
              </span>
            ) : null}
          </>
        ) : null}
      </span>
    );
  }

  return (
    <CommentaryTextView
      activeMode={activeMode}
      chapterTexts={chapterTexts}
      expanded={expanded}
      locale={locale}
      readMoreLabel={readMoreLabel}
    />
  );
}