import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import { useSceneLikeCounts } from "@/context/SceneLikeCountsContext";
import StructureDiagram from "@/components/emaki/commentary/StructureDiagram";
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";

// 目次タブの多言語ラベル（未定義ロケールは en にフォールバック）
const INDEX_TAB_LABELS = {
  ja: { sections: "目次", likes: "いいね", spots: "スポットピン", structure: "構造" },
  en: { sections: "Chapters", likes: "Most Liked", spots: "Spots", structure: "Structure" },
  es: { sections: "Índice", likes: "Más gustados", spots: "Puntos", structure: "Estructura" },
  fr: { sections: "Index", likes: "Plus aimés", spots: "Points", structure: "Structure" },
  ko: { sections: "목차", likes: "좋아요순", spots: "스팟", structure: "구조" },
  "zh-Hans": { sections: "目录", likes: "点赞最多", spots: "看点", structure: "结构" },
};

const CommentarySectionIndex = ({
  indexRows = [],
  activeIndex,
  onNavigate,
  onSectionStep,
  isLtr = false,
  variant = "inline",
  t,
  enableSceneLikes = false,
  titleen = "",
  title = "",
  spotIndexRows = [],
  spotActiveIndex = -1,
  onNavigateSpot,
  structure = null,
  emakis = null,
}) => {
  const router = useRouter();
  const locale = router?.locale || "ja";
  const tabLabels = INDEX_TAB_LABELS[locale] || INDEX_TAB_LABELS.en;
  const activeItemRef = useRef(null);
  const [sortOrder, setSortOrder] = useState("default");
  const [indexTab, setIndexTab] = useState("sections");
  const { getCount } = useSceneLikeCounts();

  const sortedRows = useMemo(() => {
    const indexed = indexRows.map((row, order) => ({ row, order }));
    if (!enableSceneLikes || sortOrder !== "likes") return indexed;
    return [...indexed].sort((a, b) => {
      const diff = getCount(b.row.linkId) - getCount(a.row.linkId);
      if (diff !== 0) return diff;
      if (a.order !== b.order) return a.order - b.order;
      return String(a.row.linkId).localeCompare(String(b.row.linkId), undefined, {
        numeric: true,
      });
    });
  }, [enableSceneLikes, getCount, indexRows, sortOrder]);

  const activeLinkId = indexRows[activeIndex]?.linkId;
  const hasSpotTab = spotIndexRows.length > 0;
  const hasStructureTab = Boolean(structure);
  const isSpotTab = hasSpotTab && indexTab === "spots";
  const isStructureTab = hasStructureTab && indexTab === "structure";
  const spotRows = useMemo(
    () => spotIndexRows.map((row, order) => ({ row, order })),
    [spotIndexRows]
  );
  const displayRows = isSpotTab ? spotRows : sortedRows;

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({
      block: "nearest",
      inline: isLtr ? "start" : "nearest",
      behavior: "smooth",
    });
  }, [activeIndex, spotActiveIndex, indexTab, isLtr, sortOrder]);

  const onKeyDown = (e) => {
    if (!isLtr || typeof onSectionStep !== "function") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onSectionStep(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onSectionStep(1);
    }
  };

  return (
    <>
      <div
        className={styles.indexTabs}
        role="tablist"
        aria-label={t("viewer.sectionList")}
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSpotTab && !isStructureTab && sortOrder === "default"}
          className={`${styles.indexTab} ${
            !isSpotTab && !isStructureTab && sortOrder === "default"
              ? styles.indexTabActive
              : ""
          }`}
          onClick={() => {
            setIndexTab("sections");
            setSortOrder("default");
          }}
        >
          {tabLabels.sections}
        </button>
        {enableSceneLikes ? (
          <button
            type="button"
            role="tab"
            aria-selected={!isSpotTab && !isStructureTab && sortOrder === "likes"}
            className={`${styles.indexTab} ${
              !isSpotTab && !isStructureTab && sortOrder === "likes"
                ? styles.indexTabActive
                : ""
            }`}
            onClick={() => {
              setIndexTab("sections");
              setSortOrder("likes");
            }}
          >
            {tabLabels.likes}
          </button>
        ) : null}
        {hasSpotTab ? (
          <button
            type="button"
            role="tab"
            aria-selected={isSpotTab}
            className={`${styles.indexTab} ${
              isSpotTab ? styles.indexTabActive : ""
            }`}
            onClick={() => setIndexTab("spots")}
          >
            {`${tabLabels.spots} (${spotIndexRows.length})`}
          </button>
        ) : null}
        {hasStructureTab ? (
          <button
            type="button"
            role="tab"
            aria-selected={isStructureTab}
            className={`${styles.indexTab} ${
              isStructureTab ? styles.indexTabActive : ""
            }`}
            onClick={() => setIndexTab("structure")}
          >
            {tabLabels.structure}
          </button>
        ) : null}
      </div>
      {isStructureTab ? (
        <StructureDiagram
          structure={structure}
          locale={locale}
          rows={indexRows}
          emakis={emakis}
          onNavigate={onNavigate}
        />
      ) : (
      <nav
        className={`${styles.sectionIndex} ${isLtr ? styles.ltr : ""} ${variant === "modal" ? styles.modalSectionIndex : ""}`}
        aria-label={t("viewer.sectionList")}
        onKeyDown={onKeyDown}
      >
        {displayRows.map(({ row, order }) => {
          const isActive = isSpotTab
            ? spotActiveIndex === order
            : activeLinkId != null && row.linkId === activeLinkId;
          return (
            <div
              key={isSpotTab ? `spot-${order}` : row.linkId ?? order}
              ref={isActive ? activeItemRef : undefined}
              className={`${styles.indexItem} ${
                isActive ? styles.indexItemActive : ""
              }`}
            >
              <button
                type="button"
                className={styles.indexMain}
                onClick={() =>
                  isSpotTab ? onNavigateSpot?.(order) : onNavigate(order)
                }
              >
                <span className={styles.indexThumbWrap}>
                  {row.thumb ? (
                    <img
                      className={styles.indexThumb}
                      src={row.thumb}
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <span className={styles.indexThumb} aria-hidden="true" />
                  )}
                  <span className={styles.indexChapterBadge} aria-hidden="true">
                    {String(order + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className={styles.indexText}>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                    <span className={styles.indexTitle} style={{ minWidth: 0 }}>
                      {row.title}
                    </span>
                    {row.coords ? (
                      <span
                        style={{
                          flexShrink: 0,
                          fontFamily:
                            "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                          fontVariantNumeric: "tabular-nums",
                          fontSize: "0.62rem",
                          lineHeight: 1.4,
                          color: "var(--clr-text-muted)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.coords}
                      </span>
                    ) : null}
                  </span>
                  {row.desc ? (
                    <span className={styles.indexDesc}>{row.desc}</span>
                  ) : null}
                </span>
                {isActive && (
                  <span className={styles.indexCurrent}>
                    {t("viewer.currentSection")}
                  </span>
                )}
              </button>
              {enableSceneLikes && !isSpotTab ? (
                <SceneLikeButton
                  titleen={titleen}
                  title={title}
                  chapter={row.chapter ?? row.title}
                  index={row.linkId}
                  variant="bar"
                />
              ) : null}
            </div>
          );
        })}
      </nav>
      )}
    </>
  );
};

export default CommentarySectionIndex;
