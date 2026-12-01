import { useCallback, useEffect, useState } from "react";
import jaMessages from "../../../../messages/ja.json";
import {
  cardStyle,
  cardTitleStyle,
  metaStyle,
  errorStyle,
  secondaryLinkStyle,
  successButtonStyle,
} from "@/components/dev/quizzes/quizzesStyles";

const tabBarStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.5rem",
  marginBottom: "1rem",
};

const barTrackStyle = {
  display: "flex",
  alignItems: "flex-end",
  gap: "4px",
  height: "72px",
  marginTop: "0.5rem",
};

function ScoreBar({ dist, maxCount }) {
  const entries = Object.entries(dist || {}).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  );
  if (!entries.length) {
    return <p style={metaStyle}>スコア分布データなし</p>;
  }
  const peak = maxCount || Math.max(...entries.map(([, c]) => c), 1);
  return (
    <div style={barTrackStyle} aria-hidden>
      {entries.map(([score, count]) => {
        const h = Math.max(6, Math.round((count / peak) * 64));
        return (
          <div
            key={score}
            style={{
              flex: "1 1 0",
              minWidth: "24px",
              textAlign: "center",
            }}
          >
            <div
              style={{
                height: `${h}px`,
                background: "#54896a",
                borderRadius: "4px 4px 0 0",
              }}
              title={`${score}点: ${count}回`}
            />
            <span style={{ ...metaStyle, fontSize: "0.72rem" }}>{score}</span>
          </div>
        );
      })}
    </div>
  );
}

const analyticsMsg = jaMessages.devQuizAnalytics;

function QuestionRow({ qid, stat, prevAttempts }) {
  const attempts = stat?.attempts ?? 0;
  const rate = stat?.correctRate ?? 0;
  const hard = rate < 50 && attempts >= 10;
  const hasPrev = typeof prevAttempts === "number" && prevAttempts >= 10 && attempts > 0;
  const retention = hasPrev ? Math.round((attempts / prevAttempts) * 100) : null;
  const dropOff = retention !== null ? 100 - retention : 0;
  const rateLabel = analyticsMsg.questionRowAttemptsRate
    .replace("{attempts}", String(attempts))
    .replace("{rate}", String(rate));

  return (
    <li
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.35rem 0",
        borderBottom: "1px solid #e8ebf0",
        fontSize: "0.86rem",
      }}
    >
      <span style={{ fontFamily: "monospace", color: "#444" }}>{qid}</span>
      <span style={{ color: "#555", textAlign: "right" }}>
        {rateLabel}
        {retention !== null ? (
          <span
            style={{
              marginLeft: "0.45rem",
              fontSize: "0.72rem",
              color: dropOff >= 10 ? "#be123c" : "#64748b",
              background: dropOff >= 10 ? "#ffe4e6" : "#f1f5f9",
              padding: "1px 5px",
              borderRadius: "4px",
            }}
            title={analyticsMsg.retentionFromPrevTitle.replace(
              "{prevAttempts}",
              String(prevAttempts)
            )}
          >
            {dropOff >= 10
              ? analyticsMsg.dropOffBadge.replace("{dropOff}", String(dropOff))
              : analyticsMsg.retentionBadge.replace("{retention}", String(retention))}
          </span>
        ) : null}
        {hard ? (
          <span
            style={{
              marginLeft: "0.4rem",
              fontSize: "0.72rem",
              fontWeight: 600,
              color: "#b45309",
              background: "#fef3c7",
              padding: "2px 6px",
              borderRadius: "4px",
            }}
          >
            {analyticsMsg.hardQuestionBadge}
          </span>
        ) : null}
      </span>
    </li>
  );
}

export function QuizAnalyticsPanel({ onEditQuiz }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveUpdatedAt, setLiveUpdatedAt] = useState(null);
  const [syncingGa4, setSyncingGa4] = useState(false);
  const [notice, setNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | active | empty | hard
  const [sortBy, setSortBy] = useState("completions_desc"); // completions_desc | completions_asc | avg_asc | avg_desc | title_asc

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dev/quiz-analytics", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "読み込みに失敗しました");
      }
      setRows(Array.isArray(data.quizzes) ? data.quizzes : []);
      setLiveUpdatedAt(data.liveUpdatedAt ?? null);
    } catch (e) {
      setError(e?.message || "読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const MIN_HARD_ATTEMPTS = 10;
  const kpi = rows.reduce(
    (acc, row) => {
      const total = row?.summary?.totalCompletions ?? 0;
      const avg = row?.summary?.averageScore;
      const qs = Object.entries(row?.questions ?? {});
      const hardQs = qs.filter(
        ([, s]) => (s?.attempts ?? 0) >= MIN_HARD_ATTEMPTS && (s?.correctRate ?? 100) < 50
      );
      acc.totalCompletions += total;
      if (total > 0) acc.activeQuizzes += 1;
      if (hardQs.length > 0) acc.hardQuizCount += 1;
      if (typeof avg === "number" && total > 0) {
        acc.weightedScoreSum += avg * total;
        acc.weightedCount += total;
      }
      acc.hardQuestionCount += hardQs.length;
      for (const [qid, stat] of hardQs) {
        acc.hardItems.push({
          quizId: row.quizId,
          titleJa: row.titleJa || row.quizId,
          qid,
          attempts: stat.attempts ?? 0,
          correctRate: stat.correctRate ?? 0,
        });
      }
      return acc;
    },
    {
      totalCompletions: 0,
      activeQuizzes: 0,
      hardQuizCount: 0,
      weightedScoreSum: 0,
      weightedCount: 0,
      hardQuestionCount: 0,
      hardItems: [],
    }
  );

  const overallAvgScore =
    kpi.weightedCount > 0
      ? (kpi.weightedScoreSum / kpi.weightedCount).toFixed(2)
      : "—";
  const worstQuestions = [...kpi.hardItems]
    .sort((a, b) => a.correctRate - b.correctRate || b.attempts - a.attempts)
    .slice(0, 5);

  const filteredAndSortedRows = rows
    .filter((row) => {
      const total = row?.summary?.totalCompletions ?? 0;
      const hasHard = Object.values(row?.questions ?? {}).some(
        (s) => (s?.attempts ?? 0) >= MIN_HARD_ATTEMPTS && (s?.correctRate ?? 100) < 50
      );
      if (statusFilter === "active" && total <= 0) return false;
      if (statusFilter === "empty" && total > 0) return false;
      if (statusFilter === "hard" && !hasHard) return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      const hay = `${row.titleJa || ""} ${row.titleEn || ""} ${row.quizId || ""} ${row.canonicalKey || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      const totA = a?.summary?.totalCompletions ?? 0;
      const totB = b?.summary?.totalCompletions ?? 0;
      const avgA =
        typeof a?.summary?.averageScore === "number"
          ? a.summary.averageScore
          : null;
      const avgB =
        typeof b?.summary?.averageScore === "number"
          ? b.summary.averageScore
          : null;

      if (sortBy === "completions_desc")
        return totB - totA || (a.titleJa || "").localeCompare(b.titleJa || "", "ja");
      if (sortBy === "completions_asc")
        return totA - totB || (a.titleJa || "").localeCompare(b.titleJa || "", "ja");
      if (sortBy === "avg_asc") {
        if (avgA === null && avgB === null) return 0;
        if (avgA === null) return 1;
        if (avgB === null) return -1;
        return avgA - avgB;
      }
      if (sortBy === "avg_desc") {
        if (avgA === null && avgB === null) return 0;
        if (avgA === null) return 1;
        if (avgB === null) return -1;
        return avgB - avgA;
      }
      return (a.titleJa || "").localeCompare(b.titleJa || "", "ja");
    });

  return (
    <section style={{ maxWidth: "1360px", margin: "0 auto" }}>
      <div style={{ ...tabBarStyle, alignItems: "center" }}>
        <button type="button" style={successButtonStyle} onClick={load}>
          {loading ? "更新中…" : "統計を再読み込み"}
        </button>
        <button
          type="button"
          disabled={syncingGa4}
          onClick={async () => {
            setSyncingGa4(true);
            setError("");
            setNotice("");
            try {
              const res = await fetch("/api/dev/sync-quiz-stats", { method: "POST" });
              const data = await res.json();
              if (!res.ok) throw new Error(data?.error || analyticsMsg.syncGa4Failed);
              setNotice(data.message || analyticsMsg.syncGa4SuccessDefault);
              await load();
            } catch (e) {
              setError(e?.message || analyticsMsg.syncGa4Failed);
            } finally {
              setSyncingGa4(false);
            }
          }}
          style={{
            padding: "0.45rem 0.85rem",
            borderRadius: "6px",
            border: "1px solid #0f766e",
            background: "#f0fdfa",
            color: "#0f766e",
            fontWeight: 600,
            fontSize: "0.85rem",
            cursor: syncingGa4 ? "wait" : "pointer",
          }}
        >
          {syncingGa4 ? analyticsMsg.syncGa4Syncing : analyticsMsg.syncGa4}
        </button>
        <button
          type="button"
          onClick={async () => {
            const date = new Date().toISOString().slice(0, 10);
            const lines = [
              `# ${analyticsMsg.reportTitle.replace("{date}", date)}`,
              `- ${analyticsMsg.reportTotalCompletions.replace(
                "{count}",
                kpi.totalCompletions.toLocaleString()
              )}`,
              `- ${analyticsMsg.reportOverallAvg.replace("{score}", String(overallAvgScore))}`,
              `- ${analyticsMsg.reportActiveWorks
                .replace("{active}", String(kpi.activeQuizzes))
                .replace("{total}", String(rows.length))}`,
              `- ${analyticsMsg.reportHardWorks
                .replace("{hardQuizCount}", String(kpi.hardQuizCount))
                .replace("{hardQuestionCount}", String(kpi.hardQuestionCount))}`,
              "",
              analyticsMsg.reportWorstSection,
              ...worstQuestions.map((w) =>
                analyticsMsg.reportWorstLine
                  .replace("{titleJa}", w.titleJa)
                  .replace("{qid}", w.qid)
                  .replace("{correctRate}", String(w.correctRate))
                  .replace("{attempts}", String(w.attempts))
              ),
              "",
              analyticsMsg.reportSummarySection,
              ...filteredAndSortedRows.slice(0, 10).map((r) =>
                analyticsMsg.reportSummaryLine
                  .replace("{titleJa}", r.titleJa)
                  .replace("{quizId}", r.quizId)
                  .replace("{completions}", String(r.summary?.totalCompletions ?? 0))
                  .replace("{avg}", String(r.summary?.averageScore ?? "—"))
              ),
            ];
            await navigator.clipboard.writeText(lines.join("\n"));
            setNotice(analyticsMsg.markdownCopied);
          }}
          style={{
            padding: "0.45rem 0.8rem",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "#fff",
            color: "#334155",
            fontSize: "0.83rem",
            cursor: "pointer",
          }}
        >
          {analyticsMsg.markdownCopy}
        </button>
        <button
          type="button"
          onClick={() => {
            const header = [
              "quizId",
              "canonicalKey",
              "titleJa",
              "totalCompletions",
              "averageScore",
              "questionCount",
            ];
            const csvRows = [
              header.join(","),
              ...filteredAndSortedRows.map((r) =>
                [
                  `"${(r.quizId || "").replace(/"/g, '""')}"`,
                  `"${(r.canonicalKey || "").replace(/"/g, '""')}"`,
                  `"${(r.titleJa || "").replace(/"/g, '""')}"`,
                  r.summary?.totalCompletions ?? 0,
                  r.summary?.averageScore ?? "",
                  Object.keys(r.questions || {}).length,
                ].join(",")
              ),
            ];
            const blob = new Blob(["\uFEFF" + csvRows.join("\n")], {
              type: "text/csv;charset=utf-8;",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `quiz-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          style={{
            padding: "0.45rem 0.8rem",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            background: "#fff",
            color: "#334155",
            fontSize: "0.83rem",
            cursor: "pointer",
          }}
        >
          {analyticsMsg.csvExport}
        </button>
        {liveUpdatedAt ? (
          <span style={metaStyle}>ライブ集計更新: {liveUpdatedAt}</span>
        ) : (
          <span style={metaStyle}>
            ライブ集計はまだありません（本番 POST で蓄積）
          </span>
        )}
      </div>
      {notice ? (
        <p
          style={{
            fontSize: "0.85rem",
            color: "#0f766e",
            marginBottom: "0.75rem",
            fontWeight: 600,
          }}
        >
          ✓ {notice}
        </p>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <div style={{ ...cardStyle, padding: "0.85rem 1rem" }}>
          <div style={metaStyle}>全作品 累計挑戦数</div>
          <div style={{ fontSize: "1.45rem", fontWeight: 700, marginTop: "0.2rem" }}>
            {kpi.totalCompletions.toLocaleString()} 回
          </div>
        </div>
        <div style={{ ...cardStyle, padding: "0.85rem 1rem" }}>
          <div style={metaStyle}>全体加重 平均スコア</div>
          <div style={{ fontSize: "1.45rem", fontWeight: 700, marginTop: "0.2rem" }}>
            {overallAvgScore}
          </div>
        </div>
        <div style={{ ...cardStyle, padding: "0.85rem 1rem" }}>
          <div style={metaStyle}>データ稼働クイズ数</div>
          <div style={{ fontSize: "1.45rem", fontWeight: 700, marginTop: "0.2rem" }}>
            {kpi.activeQuizzes} / {rows.length} 作品
          </div>
        </div>
        <div style={{ ...cardStyle, padding: "0.85rem 1rem" }}>
          <div style={metaStyle}>{analyticsMsg.hardQuizKpiLabel}</div>
          <div
            style={{
              fontSize: "1.45rem",
              fontWeight: 700,
              marginTop: "0.2rem",
              color: kpi.hardQuizCount > 0 ? "#b45309" : "inherit",
            }}
          >
            {analyticsMsg.hardQuizKpiWorks.replace("{hardQuizCount}", String(kpi.hardQuizCount)).replace(
              "{totalWorks}",
              String(rows.length)
            )}
            <span style={{ ...metaStyle, fontSize: "0.85rem", fontWeight: 500, marginLeft: "0.4rem" }}>
              {analyticsMsg.hardQuizKpiQuestionNote.replace("{count}", String(kpi.hardQuestionCount))}
            </span>
          </div>
        </div>
      </div>

      {worstQuestions.length > 0 ? (
        <div
          style={{
            ...cardStyle,
            padding: "0.85rem 1rem",
            marginBottom: "1rem",
            background: "#fffbeb",
            borderColor: "#fde68a",
          }}
        >
          <div
            style={{
              fontSize: "0.9rem",
              fontWeight: 700,
              color: "#92400e",
              marginBottom: "0.45rem",
            }}
          >
            要改善・難問ピックアップ（正答率50%未満 ワースト{worstQuestions.length}）
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {worstQuestions.map((item) => (
              <button
                key={`${item.quizId}-${item.qid}`}
                type="button"
                onClick={() =>
                  typeof onEditQuiz === "function" && onEditQuiz(item.quizId)
                }
                style={{
                  fontSize: "0.8rem",
                  background: "#ffffff",
                  border: "1px solid #fcd34d",
                  borderRadius: "6px",
                  padding: "0.3rem 0.6rem",
                  cursor: "pointer",
                  color: "#78350f",
                }}
              >
                <strong>{item.titleJa}</strong> [{item.qid}] 正答率{" "}
                <strong>{item.correctRate}%</strong>（{item.attempts}回）→ 編集
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.6rem",
          alignItems: "center",
          marginBottom: "1rem",
          padding: "0.75rem",
          background: "#f8fafc",
          borderRadius: "8px",
          border: "1px solid #e2e8f0",
        }}
      >
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="作品名・ID・集計キーで検索…"
          style={{
            padding: "0.4rem 0.65rem",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            fontSize: "0.85rem",
            minWidth: "210px",
            flex: "1 1 210px",
          }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: "0.4rem 0.65rem",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            fontSize: "0.85rem",
            background: "#fff",
          }}
        >
          <option value="all">すべて表示 ({rows.length})</option>
          <option value="active">挑戦データあり (1回以上)</option>
          <option value="empty">データなし (0回)</option>
          <option value="hard">難問あり (正答率50%未満)</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: "0.4rem 0.65rem",
            borderRadius: "6px",
            border: "1px solid #cbd5e1",
            fontSize: "0.85rem",
            background: "#fff",
          }}
        >
          <option value="completions_desc">総挑戦数: 多い順</option>
          <option value="completions_asc">総挑戦数: 少ない順</option>
          <option value="avg_asc">平均スコア: 低い順（難問探し）</option>
          <option value="avg_desc">平均スコア: 高い順</option>
          <option value="title_asc">作品名順 (あいうえお)</option>
        </select>
        <span style={{ ...metaStyle, marginLeft: "auto" }}>
          表示中: <strong>{filteredAndSortedRows.length}</strong> / {rows.length} 件
        </span>
      </div>

      {error ? <p style={errorStyle}>{error}</p> : null}
      {loading && rows.length === 0 ? (
        <p style={metaStyle}>統計を読み込み中…</p>
      ) : null}

      {!loading && filteredAndSortedRows.length === 0 && !error ? (
        <p style={metaStyle}>条件に一致する統計がありません。</p>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
          gap: "1rem",
          alignItems: "start",
        }}
      >
        {filteredAndSortedRows.map((row, idx) => {
          const summary = row.summary ?? {};
          const total = summary.totalCompletions ?? 0;
          const avg =
            summary.averageScore != null ? summary.averageScore : "—";
          const dist = summary.scoreDistribution ?? {};
          const cardMaxDist = Math.max(
            ...Object.values(dist).map(Number),
            0
          );
          const qEntries = Object.entries(row.questions ?? {}).sort((a, b) =>
            a[0].localeCompare(b[0], undefined, { numeric: true })
          );

          return (
            <article
              key={`${row.quizId}-${row.canonicalKey || idx}`}
              style={{
                ...cardStyle,
                marginBottom: 0,
                display: "flex",
                flexDirection: "column",
                height: "100%",
              }}
            >
              <h2 style={{ ...cardTitleStyle, fontSize: "1.05rem" }}>
                {row.titleJa}
                <span
                  style={{
                    ...metaStyle,
                    marginLeft: "0.4rem",
                    fontSize: "0.78rem",
                  }}
                >
                  ({row.quizId})
                </span>
              </h2>
              <p style={metaStyle}>
                総挑戦数 <strong>{total.toLocaleString()}</strong>
                {" · "}
                平均スコア <strong>{avg}</strong>
                {row.canonicalKey && row.canonicalKey !== row.quizId ? (
                  <>
                    {" · "}
                    キー <code>{row.canonicalKey}</code>
                  </>
                ) : null}
              </p>

              <h3 style={{ fontSize: "0.88rem", margin: "0.65rem 0 0.25rem" }}>
                スコア分布
              </h3>
              <ScoreBar dist={dist} maxCount={cardMaxDist} />

              <h3 style={{ fontSize: "0.88rem", margin: "0.85rem 0 0.3rem" }}>
                設問別正答率
              </h3>
              {qEntries.length === 0 ? (
                <p style={metaStyle}>設問統計なし</p>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {qEntries.map(([qid, stat], qIdx) => (
                    <QuestionRow
                      key={qid}
                      qid={qid}
                      stat={stat}
                      prevAttempts={
                        qIdx > 0 ? qEntries[qIdx - 1][1]?.attempts : undefined
                      }
                    />
                  ))}
                </ul>
              )}

              {typeof onEditQuiz === "function" &&
              !row.quizId.startsWith("__orphan__") ? (
                <p style={{ marginTop: "auto", paddingTop: "0.75rem" }}>
                  <button
                    type="button"
                    onClick={() => onEditQuiz(row.quizId)}
                    style={{
                      ...secondaryLinkStyle,
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      font: "inherit",
                      fontSize: "0.85rem",
                    }}
                  >
                    このクイズを編集タブで開く →
                  </button>
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}