/**
 * StructureDiagram.jsx — 目次「構造」タブ用の簡易SVG図解。
 * originalStructure.image があれば背景画像として表示し、
 * regions の矩形とラベルを viewBox ベースで重ねる。
 * sceneCommentaryBarStyles の sectionIndex と CSS 変数トークンのみ流用する。
 */
import React from "react";
import styles from "@/components/emaki/commentary/sceneCommentaryBarStyles";

function pickLocalized(locale, ja, en) {
  if (locale === "ja") return ja || en || "";
  return en || ja || "";
}

function resolveRegionLabel(region, locale) {
  if (!region) return "";
  if (locale === "ja") return region.label || region.labelEn || "";
  return region.labelEn || region.label || "";
}

const CJK_RE = /[\u3000-\u9fff\uf900-\ufaff\uff00-\uffef]/;

function estimateTextEm(text) {
  let em = 0;
  for (const ch of Array.from(text)) em += CJK_RE.test(ch) ? 1 : 0.55;
  return em;
}

// 既存の1行に収まるラベルはそのまま、収まらない場合のみ単語・文字単位で折り返す
function wrapLabel(text, maxEm) {
  if (!text) return [];
  if (estimateTextEm(text) <= maxEm) return [text];
  const tokens = [];
  let word = "";
  for (const ch of Array.from(text)) {
    if (CJK_RE.test(ch) || /\s/.test(ch)) {
      if (word) {
        tokens.push({ text: word, em: estimateTextEm(word) });
        word = "";
      }
      if (/\s/.test(ch)) tokens.push({ text: " ", em: 0.55 });
      else tokens.push({ text: ch, em: 1 });
    } else {
      word += ch;
    }
  }
  if (word) tokens.push({ text: word, em: estimateTextEm(word) });

  const lines = [];
  let current = "";
  let currentEm = 0;
  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) lines.push(trimmed);
    current = "";
    currentEm = 0;
  };
  for (const token of tokens) {
    const isSpace = token.text.trim().length === 0;
    if (isSpace && current.length === 0) continue;
    if (currentEm + token.em > maxEm && current.trim().length > 0) {
      flush();
      if (isSpace) continue;
    }
    if (token.em > maxEm && !isSpace) {
      for (const ch of Array.from(token.text)) {
        const em = CJK_RE.test(ch) ? 1 : 0.55;
        if (currentEm + em > maxEm && current.trim().length > 0) flush();
        current += ch;
        currentEm += em;
      }
    } else {
      current += token.text;
      currentEm += token.em;
    }
  }
  flush();
  return lines;
}

function fitRegionLabel(label, rw, rh, baseFontSize) {
  const empty = {
    lines: [],
    fontSize: baseFontSize,
    lineHeight: baseFontSize * 1.2,
  };
  if (!label) return empty;
  let size = baseFontSize;
  let lines = wrapLabel(label, Math.max((rw - 2) / size, 1));
  let lineHeight = size * 1.2;
  // 縦幅に収まらない場合は当該領域のみフォントを縮小（既存の収まるラベルは不変）
  while (lines.length * lineHeight > rh && size > 2.2) {
    size *= 0.9;
    lines = wrapLabel(label, Math.max((rw - 2) / size, 1));
    lineHeight = size * 1.2;
  }
  return { lines, fontSize: size, lineHeight };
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
  compact = false,
  activeEmakiIndex = null,
  onExpand = null,
  expandLabel = "",
}) {
  if (!structure) return null;

  const title = pickLocalized(locale, structure.title, structure.titleEn);
  const caption = pickLocalized(locale, structure.caption, structure.captionEn);
  const regions = Array.isArray(structure.regions) ? structure.regions : [];
  const ratio = parseAspectRatio(structure.aspect);
  const viewW = 100;
  const viewH = viewW / ratio;
  const fontSize = compact
    ? Math.max(2.2, Math.min(viewH * 0.08, 4.0))
    : Math.max(2.2, Math.min(viewH * 0.075, 4.2));
  const activeEmaki =
    Array.isArray(emakis) &&
    Number.isInteger(activeEmakiIndex) &&
    activeEmakiIndex >= 0 &&
    activeEmakiIndex < emakis.length
      ? emakis[activeEmakiIndex]
      : null;

  return (
    <div
      className={styles.sectionIndex}
      style={{
        padding: compact ? "0" : "8px 10px 10px",
        gap: compact ? "2px" : "6px",
        ...(compact
          ? {
              background: "transparent",
              maxHeight: "none",
              overflowY: "visible",
            }
          : null),
      }}
    >
      {title || (compact && onExpand) ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "6px",
            minWidth: 0,
            fontFamily: "var(--font-ui)",
            fontSize: compact ? "0.68rem" : "0.8rem",
            fontWeight: 700,
            lineHeight: 1.35,
            color: "var(--clr-text)",
          }}
        >
          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {title}
          </span>
          {compact && onExpand ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExpand();
              }}
              aria-label={expandLabel || "Expand"}
              title={expandLabel || "Expand"}
              style={{
                flex: "0 0 auto",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 22,
                height: 22,
                padding: 0,
                border: "1px solid var(--bar-border, rgba(0, 0, 0, 0.12))",
                borderRadius: "var(--radius-control, 6px)",
                background: "var(--bar-surface-solid, #fff)",
                color: "var(--clr-text-muted, #666)",
                cursor: "pointer",
                lineHeight: 1,
                fontSize: "0.8rem",
              }}
            >
              <span aria-hidden="true">⤢</span>
            </button>
          ) : null}
        </div>
      ) : null}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: `${viewW} / ${viewH}`,
          background: compact
            ? "transparent"
            : "var(--bar-subtle-bg, #f0ece6)",
          border: compact
            ? "none"
            : "1px solid var(--bar-border, rgba(0, 0, 0, 0.08))",
          borderRadius: compact ? "0" : "var(--radius-badge, 4px)",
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
            const regionText = fitRegionLabel(label, rw, rh, fontSize);
            const targetIndex = resolveTargetIndex(region.target, rows, emakis);
            const clickable =
              targetIndex >= 0 && typeof onNavigate === "function";
            const targetEmakiIndex = region.target?.emakiIndex;
            const isActive =
              activeEmakiIndex != null &&
              ((Number.isInteger(targetEmakiIndex) &&
                targetEmakiIndex === activeEmakiIndex) ||
                (Boolean(activeEmaki) &&
                  targetIndex >= 0 &&
                  rows[targetIndex]?.linkId != null &&
                  Number(rows[targetIndex].linkId) ===
                    Number(activeEmaki.linkId)));
            return (
              <g
                key={region.id || `region-${idx}`}
                role={clickable ? "button" : undefined}
                tabIndex={clickable ? 0 : undefined}
                onClick={
                  clickable
                    ? (e) => {
                        e.stopPropagation();
                        onNavigate(targetIndex);
                      }
                    : undefined
                }
                onKeyDown={
                  clickable
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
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
                    isActive
                      ? "var(--era-soft-bg, rgba(255, 140, 119, 0.24))"
                      : clickable
                        ? "var(--era-soft-bg, rgba(255, 140, 119, 0.12))"
                        : "transparent"
                  }
                  stroke="var(--era-accent, #ff8c77)"
                  strokeWidth={isActive ? "1.4" : "0.6"}
                  vectorEffect="non-scaling-stroke"
                />
                {regionText.lines.length > 0 ? (
                  <text
                    x={rx + rw / 2}
                    y={
                      regionText.lines.length === 1
                        ? ry + rh / 2
                        : ry +
                          rh / 2 -
                          ((regionText.lines.length - 1) *
                            regionText.lineHeight) /
                            2
                    }
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="var(--clr-text)"
                    fontSize={regionText.fontSize}
                    style={{
                      fontFamily: "var(--font-ui)",
                      fontWeight: 700,
                      pointerEvents: "none",
                      paintOrder: "stroke",
                      stroke: "rgba(255, 255, 255, 0.9)",
                      strokeWidth: compact ? 1.0 : 0.7,
                    }}
                  >
                    {regionText.lines.length === 1 ? (
                      label
                    ) : (
                      regionText.lines.map((line, lineIdx) => (
                        <tspan
                          key={lineIdx}
                          x={rx + rw / 2}
                          dy={lineIdx === 0 ? 0 : regionText.lineHeight}
                        >
                          {line}
                        </tspan>
                      ))
                    )}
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
            fontSize: compact ? "0.66rem" : "0.7rem",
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
