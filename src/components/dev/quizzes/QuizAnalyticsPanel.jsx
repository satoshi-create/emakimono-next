import { useCallback, useEffect, useState } from "react";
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

function QuestionRow({ qid, stat }) {
  const attempts = stat?.attempts ?? 0;
  const rate = stat?.correctRate ?? 0;
  const hard = rate < 40 && attempts >= 5;
  return (
    <li
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: "0.75rem",
        padding: "0.35rem 0",
        borderBottom: "1px solid #e8ebf0",
        fontSize: "0.88rem",
      }}
    >
      <span style={{ fontFamily: "monospace", color: "#444" }}>{qid}</span>
      <span style={{ color: "#555" }}>
        {attempts} 回 / 正答率 {rate}%
        {hard ? (
          <span
            style={{
              marginLeft: "0.5rem",
              fontSize: "0.75rem",
              fontWeight: 600,
              color: "#b45309",
              background: "#fef3c7",
              padding: "2px 6px",
              borderRadius: "4px",
            }}
          >
            難問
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dev/quiz-analytics");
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

  const maxDist = rows.reduce((acc, row) => {
    const dist = row?.summary?.scoreDistribution ?? {};
    const m = Math.max(...Object.values(dist).map(Number), 0);
    return Math.max(acc, m);
  }, 0);

  return (
    <section>
      <div style={tabBarStyle}>
        <button type="button" style={successButtonStyle} onClick={load}>
          {loading ? "更新中…" : "統計を再読み込み"}
        </button>
        {liveUpdatedAt ? (
          <span style={metaStyle}>ライブ集計更新: {liveUpdatedAt}</span>
        ) : (
          <span style={metaStyle}>
            ライブ集計はまだありません（本番 POST で蓄積）
          </span>
        )}
      </div>

      {error ? <p style={errorStyle}>{error}</p> : null}
      {loading && rows.length === 0 ? (
        <p style={metaStyle}>統計を読み込み中…</p>
      ) : null}

      {!loading && rows.length === 0 && !error ? (
        <p style={metaStyle}>表示できる統計がありません。</p>
      ) : null}

      {rows.map((row) => {
        const summary = row.summary ?? {};
        const total = summary.totalCompletions ?? 0;
        const avg =
          summary.averageScore != null
            ? summary.averageScore
            : "—";
        const dist = summary.scoreDistribution ?? {};
        const qEntries = Object.entries(row.questions ?? {}).sort((a, b) =>
          a[0].localeCompare(b[0])
        );

        return (
          <article key={row.quizId} style={{ ...cardStyle, marginBottom: "1rem" }}>
            <h2 style={cardTitleStyle}>
              {row.titleJa}
              <span style={{ ...metaStyle, marginLeft: "0.5rem" }}>
                ({row.quizId})
              </span>
            </h2>
            <p style={metaStyle}>
              総挑戦数 <strong>{total}</strong>
              {" · "}
              平均スコア <strong>{avg}</strong>
              {row.canonicalKey && row.canonicalKey !== row.quizId ? (
                <>
                  {" · "}
                  集計キー <code>{row.canonicalKey}</code>
                </>
              ) : null}
            </p>

            <h3 style={{ fontSize: "0.95rem", margin: "0.75rem 0 0.25rem" }}>
              スコア分布
            </h3>
            <ScoreBar dist={dist} maxCount={maxDist} />

            <h3 style={{ fontSize: "0.95rem", margin: "1rem 0 0.35rem" }}>
              設問別正答率
            </h3>
            {qEntries.length === 0 ? (
              <p style={metaStyle}>設問統計なし</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {qEntries.map(([qid, stat]) => (
                  <QuestionRow key={qid} qid={qid} stat={stat} />
                ))}
              </ul>
            )}

            {typeof onEditQuiz === "function" && !row.quizId.startsWith("__orphan__") ? (
              <p style={{ marginTop: "0.85rem" }}>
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
                  }}
                >
                  このクイズを編集タブで開く →
                </button>
              </p>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}