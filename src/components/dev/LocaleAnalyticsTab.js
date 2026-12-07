import { useMemo, useState } from "react";

const card = { background: "#fff", border: "1px solid #e2e6ec", borderRadius: "12px", padding: "1.25rem 1.35rem", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", marginBottom: "1.25rem" };
const h2Style = { fontSize: "1.05rem", fontWeight: 600, margin: "0 0 0.75rem 0" };
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "1.25rem" };
const statCard = { background: "#fff", border: "1px solid #e2e6ec", borderRadius: "12px", padding: "1rem 1.15rem", boxShadow: "0 1px 3px rgba(0,0,0,0.06)" };
const statVal = { fontSize: "1.35rem", fontWeight: 700, margin: "0.35rem 0 0 0" };
const tbl = { width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" };
const th = { textAlign: "left", padding: "0.5rem 0.65rem", borderBottom: "2px solid #e2e6ec", background: "#f8fafc", fontWeight: 600, whiteSpace: "nowrap" };
const td = { padding: "0.5rem 0.65rem", borderBottom: "1px solid #eef1f5", verticalAlign: "middle" };
const btn = { padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid #1e40af", background: "#1e40af", color: "#fff", fontSize: "0.875rem", fontWeight: 600, cursor: "pointer" };

function WowBadge({ percent, diff }) {
  if (percent === null || percent === undefined) return <span style={{ color: "#94a3b8", fontSize: "0.75rem" }}>—</span>;
  const pos = percent > 0;
  const bg = percent === 0 ? "#fef3c7" : pos ? "#dcfce7" : "#fee2e2";
  const color = percent === 0 ? "#92400e" : pos ? "#166534" : "#991b1b";
  const sign = pos ? "+" : "";
  return (
    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "6px", background: bg, color, fontWeight: 600, fontSize: "0.75rem" }}>
      {sign}{percent}%{diff !== null && diff !== undefined ? ` (${sign}${diff.toLocaleString()})` : ""}
    </span>
  );
}

export default function LocaleAnalyticsTab({ initialAnalytics, localeDefs = [] }) {
  const [stats, setStats] = useState(initialAnalytics);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function handleSync() {
    setBusy(true); setMsg(""); setErr("");
    try {
      const res = await fetch("/api/dev/i18n/analytics", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) { setErr(data.error || "週次ログの再集計に失敗しました"); return; }
      setStats(data.stats);
      setMsg(`週次レポート（全${data.stats.reportCount}週分）を再集計しました`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  const rows = useMemo(() => {
    const map = new Map((stats?.localeSummary ?? []).map((r) => [r.locale, r]));
    return localeDefs.map((d) => {
      const f = map.get(d.code);
      return {
        locale: d.code, label: d.label, btnColor: d.btnColor || "#1e40af",
        pageViews: f?.pageViews ?? 0, sessions: f?.sessions ?? 0, pageCount: f?.pageCount ?? 0,
        pvSharePercent: f?.pvSharePercent ?? 0, pvDiff: f?.pvDiff ?? null, pvWowPercent: f?.pvWowPercent ?? null,
        sessionDiff: f?.sessionDiff ?? null, sessionWowPercent: f?.sessionWowPercent ?? null,
      };
    });
  }, [stats, localeDefs]);

  const recentWeeks = stats?.recentWeeks ?? [];
  const maxWeekPv = useMemo(() => Math.max(1, ...recentWeeks.map((w) => w.totalPageViews || 0)), [recentWeeks]);

  return (
    <>
      <section style={card}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
          <div>
            <h2 style={{ ...h2Style, margin: 0 }}>言語別 トラフィック統計・週次アナリティクス</h2>
            <p style={{ fontSize: "0.8rem", color: "#555", margin: "0.25rem 0 0" }}>
              対象レポート: <strong>{stats?.latestReportDate ?? "未取得"}</strong>
              {stats?.previousReportDate ? `（前週比較: ${stats.previousReportDate}）` : ""}
              {" ／ "}最終集計: {stats?.updatedAt ?? "—"}
            </p>
          </div>
          <button type="button" style={btn} disabled={busy} onClick={handleSync}>
            {busy ? "集計中…" : "週次ログを再集計・同期"}
          </button>
        </div>
        {err ? <div style={{ padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid #fecaca", background: "#fef2f2", fontSize: "0.8125rem", marginBottom: "1rem" }}>{err}</div> : null}
        {msg ? <div style={{ padding: "0.75rem 1rem", borderRadius: "8px", border: "1px solid #bbf7d0", background: "#f0fdf4", fontSize: "0.8125rem", marginBottom: "1rem" }}>{msg}</div> : null}
        <div style={grid}>
          <div style={statCard}>
            <div style={{ fontSize: "0.8rem", color: "#555" }}>最新週 総ページビュー（PV）</div>
            <p style={statVal}>{(stats?.totals?.pageViews ?? 0).toLocaleString()}</p>
            <div style={{ marginTop: "0.35rem" }}><WowBadge percent={stats?.totals?.pvWowPercent} diff={null} /></div>
          </div>
          <div style={statCard}>
            <div style={{ fontSize: "0.8rem", color: "#555" }}>最新週 総セッション数</div>
            <p style={statVal}>{(stats?.totals?.sessions ?? 0).toLocaleString()}</p>
            <div style={{ marginTop: "0.35rem" }}><WowBadge percent={stats?.totals?.sessionsWowPercent} diff={null} /></div>
          </div>
          <div style={statCard}>
            <div style={{ fontSize: "0.8rem", color: "#555" }}>多言語（非日本語）PV 比率</div>
            <p style={statVal}>{stats?.totals?.nonDefaultSharePercent ?? 0}%</p>
            <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.35rem" }}>{(stats?.totals?.nonDefaultPageViews ?? 0).toLocaleString()} PV</div>
          </div>
          <div style={statCard}>
            <div style={{ fontSize: "0.8rem", color: "#555" }}>蓄積週次レポート数</div>
            <p style={statVal}>{stats?.reportCount ?? 0} 週</p>
            <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.35rem" }}>analytics/reports/</div>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={tbl}>
            <thead>
              <tr>
                <th style={th}>言語</th>
                <th style={th}>PV（最新週）</th>
                <th style={th}>PV シェア</th>
                <th style={th}>PV 前週比</th>
                <th style={th}>セッション（最新週）</th>
                <th style={th}>セッション前週比</th>
                <th style={th}>計測ページ数</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.locale}>
                  <td style={td}>
                    <span style={{ display: "inline-block", width: "10px", height: "10px", borderRadius: "9999px", background: r.btnColor, marginRight: "6px" }} />
                    <strong>{r.label}</strong> <code style={{ fontSize: "0.75rem", color: "#64748b" }}>({r.locale})</code>
                  </td>
                  <td style={{ ...td, fontWeight: 700 }}>{r.pageViews.toLocaleString()}</td>
                  <td style={{ ...td, minWidth: "150px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <div style={{ flex: 1, height: "8px", background: "#e2e8f0", borderRadius: "9999px", overflow: "hidden" }}>
                        <div style={{ width: `${Math.min(100, r.pvSharePercent)}%`, height: "100%", background: r.btnColor }} />
                      </div>
                      <span style={{ fontSize: "0.75rem", fontWeight: 600, minWidth: "42px" }}>{r.pvSharePercent}%</span>
                    </div>
                  </td>
                  <td style={td}><WowBadge percent={r.pvWowPercent} diff={r.pvDiff} /></td>
                  <td style={{ ...td, fontWeight: 600 }}>{r.sessions.toLocaleString()}</td>
                  <td style={td}><WowBadge percent={r.sessionWowPercent} diff={r.sessionDiff} /></td>
                  <td style={td}>{r.pageCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section style={card}>
        <h2 style={h2Style}>週次推移（直近 {recentWeeks.length} 週の言語別 PV 構成）</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={tbl}>
            <thead>
              <tr>
                <th style={th}>レポート週</th>
                <th style={th}>総PV</th>
                <th style={th}>総セッション</th>
                {localeDefs.map((l) => <th key={l.code} style={th}>{l.code} PV</th>)}
                <th style={th}>構成バー</th>
              </tr>
            </thead>
            <tbody>
              {[...recentWeeks].reverse().map((w) => {
                const barWidthPct = Math.round(((w.totalPageViews || 0) / maxWeekPv) * 100);
                return (
                  <tr key={w.reportDate}>
                    <td style={td}><strong>{w.reportDate}</strong></td>
                    <td style={td}>{(w.totalPageViews || 0).toLocaleString()}</td>
                    <td style={td}>{(w.totalSessions || 0).toLocaleString()}</td>
                    {localeDefs.map((l) => <td key={l.code} style={td}>{(w.byLocale?.[l.code]?.pageViews ?? 0).toLocaleString()}</td>)}
                    <td style={{ ...td, minWidth: "180px" }}>
                      <div style={{ width: `${Math.max(4, barWidthPct)}%`, height: "12px", display: "flex", borderRadius: "4px", overflow: "hidden", background: "#e2e8f0" }}>
                        {localeDefs.map((l) => {
                          const share = w.byLocale?.[l.code]?.pvSharePercent ?? 0;
                          const barStyle = { width: share + "%", background: l.btnColor || "#1e40af" };
                          return share > 0 ? <div key={l.code} title={l.code + ": " + share + "%"} style={barStyle} /> : null;
                        })}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
