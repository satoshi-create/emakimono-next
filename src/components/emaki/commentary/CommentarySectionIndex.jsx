import React, { useEffect, useMemo, useRef, useState } from "react";
import SceneLikeButton from "@/components/emaki/viewer/SceneLikeButton";
import { useSceneLikeCounts } from "@/context/SceneLikeCountsContext";
import styles from "@/styles/SceneCommentaryBar.module.css";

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
}) => {
  const activeItemRef = useRef(null);
  const [sortOrder, setSortOrder] = useState("default");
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

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({
      block: "nearest",
      inline: isLtr ? "start" : "nearest",
      behavior: "smooth",
    });
  }, [activeIndex, isLtr, sortOrder]);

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
      {enableSceneLikes ? (
        <div
          className="mb-1 flex items-center gap-1 px-1"
          role="group"
          aria-label={t("viewer.sectionList")}
        >
          <button
            type="button"
            aria-pressed={sortOrder === "default"}
            onClick={() => setSortOrder("default")}
            className={`rounded px-2 py-1 text-xs font-semibold transition-colors ${
              sortOrder === "default"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t("commentary.sortDefault")}
          </button>
          <button
            type="button"
            aria-pressed={sortOrder === "likes"}
            onClick={() => setSortOrder("likes")}
            className={`rounded px-2 py-1 text-xs font-semibold transition-colors ${
              sortOrder === "likes"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t("commentary.sortLikes")}
          </button>
        </div>
      ) : null}
      <nav
        className={`${styles.sectionIndex} ${isLtr ? styles.ltr : ""} ${variant === "modal" ? styles.modalSectionIndex : ""}`}
        aria-label={t("viewer.sectionList")}
        onKeyDown={onKeyDown}
      >
        {sortedRows.map(({ row, order }) => {
          const isActive = activeLinkId != null && row.linkId === activeLinkId;
          return (
            <div
              key={row.linkId ?? order}
              ref={isActive ? activeItemRef : undefined}
              className={`${styles.indexItem} ${
                isActive ? styles.indexItemActive : ""
              }`}
            >
              <button
                type="button"
                className={styles.indexMain}
                onClick={() => onNavigate(order)}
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
              {enableSceneLikes ? (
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
    </>
  );
};

export default CommentarySectionIndex;
