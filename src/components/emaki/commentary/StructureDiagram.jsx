/**
 * StructureDiagram.jsx — 目次「構造」タブ用の簡易SVG図解。
 * originalStructure.image があれば背景画像として表示し、
 * regions の矩形とラベルを viewBox ベースで重ねる。
 * 既存の styles.sectionIndex と CSS 変数トークンのみ流用する。
 */
import React from "react";
import styles from "@/styles/SceneCommentaryBar.module.css";

function pickLocalized(locale, ja, en) {
  if (locale === "ja") return ja || en || "";
  return en || ja || "";
}

function resolveRegionLabel(region, locale) {
  if (!region) return "";
  if (locale === "ja") return region.label || region.labelEn || "";
  return region.labelEn || region.label || "";
}

function parseAspectRatio(aspect) {
  if (typeof aspect === "number" && Number.isFinite(aspect) && aspect > 0) {
    return aspect;
  }
  if (typeof aspect === "string") {
    const parts = aspect
      .split("/")
      .map((v) => Number.parseFloat(v.trim()));
    if (
      parts.length === 2 &&
      Number.isFinite(parts[0]) &&
      Number.isFinite(parts[1]) &&
      parts[0] > 0 &&
      parts[1] > 0
    ) {
      return parts[0] / parts[1];
    }
    const num = Number.parseFloat(aspect);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 16 / 7;
}

function resolveTargetIndex(target, rows, emakis) {
  if (!target) return -1;
  if (target.linkId != null) {
    const byLink = rows.findIndex(
      (row) => Number(row?.linkId) === Number(target.linkId)
    );
    if (byLink >= 0) return byLink;
  }
  if (target.chapter != null) {
    const chapter = String(target.chapter);
    const byChapter = rows.findIndex(
      (row) =>
        row?.chapter != null && String(row.chapter) === chapter
    );
    if (byChapter >= 0) return byChapter;
  }
  if (Number.isInteger(target.emakiIndex) && target.emakiIndex >= 0) {
    if (Array.isArray(emakis)) {
      const linkId = emakis[target.emakiIndex]?.linkId;
      if (linkId != null) {
        const byLink = rows.findIndex(
          (row) => Number(row?.linkId) === Number(linkId)
        );
        if (byLink >= 0) return byLink;
      }
      const ekotobaOrdinal =
        emakis
          .slice(0, target.emakiIndex + 1)
          .filter((item) => item?.cat === "ekotoba").length - 1;
      if (ekotobaOrdinal >= 0 && ekotobaOrdinal < rows.length) {
        return ekotobaOrdinal;
      }
    } else if (target.emakiIndex < rows.length) {
      return target.emakiIndex;
    }
  }
  return -1;
}

export default function StructureDiagram({
  structure,
  locale = "ja",
  rows = [],
  emakis = null,
  onNavigate,
}) {
  if (!structure) return null;

  const title = pickLocalized(locale, structure.title, structure.titleEn);
  const caption = pickLocalized(locale, structure.caption, structure.captionEn);
  const regions = Array.isArray(structure.regions) ? structure.regions : [];
  const ratio = parseAspectRatio(structure.aspect);
  const viewW = 100;
  const viewH = viewW / ratio;
  const fontSize = Math.max(2.2, Math.min(viewH * 0.075, 4.2));

  return (
    <div
      className={styles.sectionIndex}
      style={{ padding: "8px 10px 10px", gap: "6px" }}
    >
      {title ? (
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontSize: "0.8rem",
            fontWeight: 700,
            lineHeight: 1.35,
            color: "var(--clr-text)",
          }}
        >
          {title}
        </div>
      ) : null}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: `${viewW} / ${viewH}`,
          background: "var(--bar-subtle-bg, #f0ece6)",
          border: "1px solid var(--bar-border, rgba(0, 0, 0, 0.08))",
          borderRadius: "var(--radius-badge, 4px)",
          overflow: "hidden",
        }}
      >
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          preserveAspectRatio="xMidYMid meet"
          width="100%"
          height="100%"
          role="img"
          aria-label={title || pickLocalized(locale, "構造", "Structure")}
          style={{ display: "block" }}
        >
          {structure.image ? (
            <image
              href={structure.image}
              x="0"
              y="0"
              width={viewW}
              height={viewH}
              preserveAspectRatio="none"
            />
          ) : null}
          {regions.map((region, idx) => {
            if (!region) return null;
            const rx = Number(region.x) || 0;
            const ry = ((Number(region.y) || 0) / 100) * viewH;
            const rw = Number(region.w) || 0;
            const rh = ((Number(region.h) || 0) / 100) * viewH;
            const label = resolveRegionLabel(region, locale);
            const targetIndex = resolveTargetIndex(region.target, rows, emakis);
            const clickable =
              targetIndex >= 0 && typeof onNavigate === "function";
            return (
              <g
                key={region.id || `region-${idx}`}
                role={clickable ? "button" : undefined}
                tabIndex={clickable ? 0 : undefined}
                onClick={clickable ? () => onNavigate(targetIndex) : undefined}
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onNavigate(targetIndex);
                        }
                      }
                    : undefined
                }
                style={{
                  cursor: clickable ? "pointer" : "default",
                  outline: "none",
                }}
              >
                <title>{label}</title>
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  rx="0.8"
                  fill={
                    clickable
                      ? "var(--era-soft-bg, rgba(255, 140, 119, 0.12))"
                      : "transparent"
                  }
                  stroke="var(--era-accent, #ff8c77)"
                  strokeWidth="0.6"
                  vectorEffect="non-scaling-stroke"
                />
                {label ? (
                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="var(--clr-text)"
                    fontSize={fontSize}
                    style={{
                      fontFamily: "var(--font-ui)",
                      fontWeight: 700,
                      pointerEvents: "none",
                      paintOrder: "stroke",
                      stroke: "rgba(255, 255, 255, 0.85)",
                      strokeWidth: 0.7,
                    }}
                  >
                    {label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
      {caption ? (
        <p
          style={{
            margin: 0,
            fontFamily: "var(--font-story)",
            fontSize: "0.7rem",
            lineHeight: 1.45,
            color: "var(--clr-text-muted)",
          }}
        >
          {caption}
        </p>
      ) : null}
    </div>
  );
}
