import { useEffect, useMemo, useState } from "react";
import {
  cardStyle,
  cardTitleStyle,
  inputStyle,
  labelStyle,
  rowStyle,
  smallButtonStyle,
  successButtonStyle,
  metaStyle,
} from "@/components/dev/quizzes/quizzesStyles";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "すべて" },
  { value: "uncreated", label: "未作成" },
  { value: "draft", label: "下書き" },
  { value: "scheduled", label: "予約公開" },
  { value: "published", label: "公開中" },
];

function filterPillStyle(active) {
  return {
    padding: "6px 12px",
    borderRadius: "8px",
    border: active ? "2px solid #2d6a4f" : "1px solid #c8ccd4",
    background: active ? "#e8f5ef" : "#f4f6f8",
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
    fontSize: "0.85rem",
    whiteSpace: "nowrap",
  };
}

function formatScheduledShort(publishAtIsoOrLocal) {
  if (!publishAtIsoOrLocal) return null;
  const d = new Date(publishAtIsoOrLocal);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function scrollOptionStatusPrefix(catalogStatus, publishAt) {
  if (catalogStatus === "uncreated") return "【未作成】";
  if (catalogStatus === "draft") return "【下書き】";
  if (catalogStatus === "published") return "【公開中】";
  if (catalogStatus === "scheduled") {
    const when = formatScheduledShort(publishAt);
    return when ? `【予約: ${when}】` : "【予約: 日時未設定】";
  }
  return "【—】";
}

function catalogStatusForSlug(scrollQuizStatusBySlug, slug) {
  return scrollQuizStatusBySlug[slug]?.status ?? "uncreated";
}

const PUBLISH_STATUS_OPTIONS = [
  { value: "published", label: "公開中" },
  { value: "draft", label: "下書き" },
  { value: "scheduled", label: "予約公開" },
];

export function QuizScrollSelect({
  scrolls,
  scrollQuizStatusBySlug = {},
  selectedScrollSlug,
  onScrollChange,
  onStartNewQuiz,
  editSpotsHref,
  status,
  publishAtLocal,
  onStatusPatch,
  onQuickStatusSave,
  statusSaving = false,
  hasQuizForSelection = false,
}) {
  const [statusFilter, setStatusFilter] = useState("uncreated");

  const statusCounts = useMemo(() => {
    const counts = {
      all: scrolls.length,
      uncreated: 0,
      draft: 0,
      scheduled: 0,
      published: 0,
    };
    for (const row of scrolls) {
      const st = catalogStatusForSlug(scrollQuizStatusBySlug, row.slug);
      if (st in counts) counts[st] += 1;
    }
    return counts;
  }, [scrolls, scrollQuizStatusBySlug]);

  const filteredScrolls = useMemo(() => {
    if (statusFilter === "all") return scrolls;
    return scrolls.filter(
      (row) =>
        catalogStatusForSlug(scrollQuizStatusBySlug, row.slug) === statusFilter,
    );
  }, [scrolls, scrollQuizStatusBySlug, statusFilter]);

  const uncreatedScrolls = useMemo(
    () =>
      scrolls.filter(
        (row) =>
          catalogStatusForSlug(scrollQuizStatusBySlug, row.slug) ===
          "uncreated",
      ),
    [scrolls, scrollQuizStatusBySlug],
  );

  useEffect(() => {
    if (filteredScrolls.length === 0) return;
    const inList = filteredScrolls.some((r) => r.slug === selectedScrollSlug);
    if (!inList) {
      onScrollChange(filteredScrolls[0].slug);
    }
  }, [statusFilter, filteredScrolls, selectedScrollSlug, onScrollChange]);

  const handleNextUncreated = () => {
    if (uncreatedScrolls.length === 0) return;
    if (statusFilter !== "uncreated") {
      setStatusFilter("uncreated");
    }
    const idx = uncreatedScrolls.findIndex((r) => r.slug === selectedScrollSlug);
    const next =
      uncreatedScrolls[
        idx < 0 ? 0 : (idx + 1) % uncreatedScrolls.length
      ];
    onScrollChange(next.slug);
  };

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>① 作品を選択</h2>
      <p style={{ ...metaStyle, marginTop: 0 }}>
        scroll-metadata の全作品から選び、既存クイズの編集または新規作成を行います。
      </p>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.4rem",
          marginBottom: "0.75rem",
          alignItems: "center",
        }}
        role="group"
        aria-label="クイズステータスで絞り込み"
      >
        {STATUS_FILTER_OPTIONS.map((opt) => {
          const count =
            opt.value === "all"
              ? statusCounts.all
              : statusCounts[opt.value] ?? 0;
          return (
            <button
              key={opt.value}
              type="button"
              style={filterPillStyle(statusFilter === opt.value)}
              aria-pressed={statusFilter === opt.value}
              onClick={() => setStatusFilter(opt.value)}
            >
              {opt.label}（{count}）
            </button>
          );
        })}
        <button
          type="button"
          style={{
            ...smallButtonStyle,
            marginLeft: "auto",
          }}
          disabled={uncreatedScrolls.length === 0}
          onClick={handleNextUncreated}
          title="未作成の作品を順に選択"
        >
          次の未作成作品へ
        </button>
      </div>
      <label htmlFor="dev-quiz-scroll" style={labelStyle}>
        絵巻（titleen / slug）
      </label>
      <div style={rowStyle}>
        <select
          id="dev-quiz-scroll"
          value={selectedScrollSlug}
          onChange={(e) => onScrollChange(e.target.value)}
          style={{ ...inputStyle, flex: "1 1 260px", marginBottom: 0 }}
        >
          {filteredScrolls.length === 0 ? (
            <option value="">
              {scrolls.length === 0
                ? "（作品がありません）"
                : "（該当する作品がありません）"}
            </option>
          ) : (
            filteredScrolls.map((row) => {
              const rowCatalog =
                scrollQuizStatusBySlug[row.slug] ?? { status: "uncreated" };
              const prefix = scrollOptionStatusPrefix(
                rowCatalog.status,
                rowCatalog.publishAt,
              );
              return (
                <option key={row.slug} value={row.slug}>
                  {prefix}
                  {row.titleJa}（{row.slug}）
                </option>
              );
            })
          )}
        </select>
        <button type="button" style={smallButtonStyle} onClick={onStartNewQuiz}>
          この作品で新規クイズ
        </button>
        {editSpotsHref ? (
          <a
            href={editSpotsHref}
            target="_blank"
            rel="noopener noreferrer"
            style={successButtonStyle}
          >
              クイズ枠を編集（editQuiz）
          </a>
        ) : null}
      </div>
      {selectedScrollSlug && onStatusPatch ? (
        <div
          style={{
            ...rowStyle,
            marginTop: "0.5rem",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <label
            htmlFor="dev-quiz-scroll-publish-status"
            style={{ ...labelStyle, marginBottom: 0, flex: "0 0 auto" }}
          >
            公開状態
          </label>
          <select
            id="dev-quiz-scroll-publish-status"
            value={status ?? "draft"}
            disabled={false}
            onChange={(e) => {
              const next = e.target.value;
              onStatusPatch({
                status: next,
                ...(next !== "scheduled" ? { publishAtLocal: "" } : {}),
              });
            }}
            style={{
              ...inputStyle,
              flex: "0 1 140px",
              marginBottom: 0,
              minWidth: "120px",
            }}
          >
            {PUBLISH_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {status === "scheduled" ? (
            <input
              type="datetime-local"
              aria-label="予約公開日時"
              value={publishAtLocal ?? ""}
              onChange={(e) =>
                onStatusPatch({ publishAtLocal: e.target.value })
              }
              style={{
                ...inputStyle,
                flex: "1 1 200px",
                marginBottom: 0,
                maxWidth: "220px",
              }}
            />
          ) : null}
          {onQuickStatusSave ? (
            <button
              type="button"
              style={successButtonStyle}
              disabled={
                statusSaving || !selectedScrollSlug || !hasQuizForSelection
              }
              onClick={onQuickStatusSave}
              title={
                hasQuizForSelection
                  ? "公開状態のみ含めクイズ定義を保存（作品ページへ反映）"
                  : "クイズ保存後に公開状態をサーバーへ反映できます"
              }
            >
              {statusSaving ? "保存中…" : "状態を保存"}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}