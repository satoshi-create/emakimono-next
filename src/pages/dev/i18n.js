import Head from "next/head";
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";

import { buildI18nCoverageReport } from "@/libs/dev/i18nCoverage";
import { readI18nWeeklyAnalytics } from "@/libs/dev/i18n/localeAnalytics";
import LocaleAnalyticsTab from "@/components/dev/LocaleAnalyticsTab";

const TABS = [
  { id: "allMissing", label: "未対応一覧（全データ横断）" },
  { id: "metadata", label: "絵巻メタデータ（28作品）" },
  { id: "scrollTexts", label: "絵巻シーン本文（28作品）" },
  { id: "common", label: "UI共通辞書（common.json）" },
  { id: "static", label: "静的データ（FAQ・Hub・年表）" },
  { id: "analytics", label: "統計・アナリティクス（週次ログ）" },
];

const pageStyle = {
  minHeight: "100vh",
  background: "#f4f6f9",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  color: "#1a1a1a",
  padding: "2rem 1.5rem",
};

const innerStyle = { maxWidth: "1280px", margin: "0 auto" };
const titleStyle = { fontSize: "1.75rem", fontWeight: 700, margin: "0 0 0.5rem 0" };
const subStyle = { fontSize: "0.875rem", color: "#5a5a5a", margin: "0 0 1.25rem 0" };
const navLinkStyle = { color: "#1e40af", fontSize: "0.875rem", textDecoration: "none", fontWeight: 500 };
const summaryGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: "1rem",
  marginBottom: "1.5rem",
};
const statCardStyle = {
  background: "#fff",
  border: "1px solid #e2e6ec",
  borderRadius: "12px",
  padding: "1rem 1.15rem",
  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
};
const statValueStyle = { fontSize: "1.35rem", fontWeight: 700, margin: "0.35rem 0 0 0" };
const sectionCardStyle = {
  background: "#fff",
  border: "1px solid #e2e6ec",
  borderRadius: "12px",
  padding: "1.25rem 1.35rem",
  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
  marginBottom: "1.25rem",
};
const sectionTitleStyle = { fontSize: "1.05rem", fontWeight: 600, margin: "0 0 0.75rem 0" };
const filterRowStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "1rem",
  alignItems: "center",
  marginBottom: "1rem",
};
const inputStyle = {
  flex: "1 1 220px",
  minWidth: "180px",
  padding: "0.5rem 0.75rem",
  border: "1px solid #c8ccd4",
  borderRadius: "8px",
  fontSize: "0.9rem",
};
const tableWrapStyle = { overflowX: "auto" };
const tableStyle = { width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" };
const thStyle = {
  textAlign: "left",
  padding: "0.5rem 0.65rem",
  borderBottom: "2px solid #e2e6ec",
  background: "#f8fafc",
  fontWeight: 600,
  whiteSpace: "nowrap",
};
const tdStyle = { padding: "0.5rem 0.65rem", borderBottom: "1px solid #eef1f5", verticalAlign: "top" };
const badgeOkStyle = {
  display: "inline-block",
  minWidth: "1.5rem",
  textAlign: "center",
  padding: "2px 8px",
  borderRadius: "6px",
  background: "#dcfce7",
  color: "#166534",
  fontWeight: 600,
  fontSize: "0.75rem",
};
const badgeNgStyle = {
  display: "inline-block",
  minWidth: "1.5rem",
  textAlign: "center",
  padding: "2px 8px",
  borderRadius: "6px",
  background: "#fee2e2",
  color: "#991b1b",
  fontWeight: 600,
  fontSize: "0.75rem",
};
const badgeWarnStyle = {
  display: "inline-block",
  padding: "2px 8px",
  borderRadius: "6px",
  background: "#fef3c7",
  color: "#92400e",
  fontWeight: 600,
  fontSize: "0.75rem",
};

const previewBtnStyle = (bg) => ({
  display: "inline-block",
  marginRight: "4px",
  marginBottom: "4px",
  padding: "4px 10px",
  background: bg,
  color: "#fff",
  borderRadius: "6px",
  textDecoration: "none",
  fontSize: "0.75rem",
  fontWeight: 500,
});

const tabBarStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.5rem",
  marginBottom: "1.25rem",
};

function tabButtonStyle(active) {
  return {
    padding: "0.45rem 0.85rem",
    borderRadius: "8px",
    border: active ? "1px solid #1e40af" : "1px solid #c8ccd4",
    background: active ? "#eff6ff" : "#fff",
    color: active ? "#1e3a8a" : "#334155",
    fontSize: "0.8125rem",
    fontWeight: active ? 600 : 500,
    cursor: "pointer",
  };
}

const primaryBtnStyle = {
  padding: "0.5rem 1rem",
  borderRadius: "8px",
  border: "1px solid #1e40af",
  background: "#1e40af",
  color: "#fff",
  fontSize: "0.875rem",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryBtnStyle = {
  ...primaryBtnStyle,
  background: "#fff",
  color: "#1e3a8a",
};

const resultBoxStyle = {
  marginTop: "0.75rem",
  padding: "0.75rem 1rem",
  borderRadius: "8px",
  background: "#f8fafc",
  border: "1px solid #e2e6ec",
  fontSize: "0.8125rem",
  whiteSpace: "pre-wrap",
};

const BATCH_TARGETS = [
  { id: "common", label: "common.json（UI辞書）" },
  { id: "scrollMetadata", label: "絵巻メタデータ" },
  { id: "scrollTexts", label: "絵巻シーン本文" },
  { id: "staticData", label: "静的データ（FAQ・Hub）" },
];

function AddLocalePanel({ localeDefs }) {
  const [locale, setLocale] = useState("");
  const [label, setLabel] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const existing = useMemo(
    () => new Set(localeDefs.map((d) => d.code)),
    [localeDefs]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setBusy(true);
    try {
      const res = await fetch("/api/dev/i18n/add-locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: locale.trim(), label: label.trim(), shortCode: shortCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "セットアップに失敗しました");
        return;
      }
      setResult(data);
      window.setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section style={sectionCardStyle}>
      <h2 style={sectionTitleStyle}>＋ 新規言語を追加</h2>
      <p style={{ fontSize: "0.8125rem", color: "#555", margin: "0 0 0.75rem 0" }}>
        next-i18next・common.json（英語コピー）・FAQ プレースホルダ・i18n_keys.py を一括セットアップします。
      </p>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.65rem" }}>
          <label style={{ fontSize: "0.8125rem" }}>
            言語コード
            <input
              type="text"
              placeholder="ko"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              style={{ ...inputStyle, flex: "unset", width: "100%", marginTop: "0.25rem" }}
              required
            />
          </label>
          <label style={{ fontSize: "0.8125rem" }}>
            母語表示名
            <input
              type="text"
              placeholder="한국어"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              style={{ ...inputStyle, flex: "unset", width: "100%", marginTop: "0.25rem" }}
              required
            />
          </label>
          <label style={{ fontSize: "0.8125rem" }}>
            短縮コード
            <input
              type="text"
              placeholder="KO"
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value)}
              style={{ ...inputStyle, flex: "unset", width: "100%", marginTop: "0.25rem" }}
              required
            />
          </label>
        </div>
        {existing.has(locale.trim()) && (
          <p style={{ fontSize: "0.78rem", color: "#b45309", margin: 0 }}>
            この言語コードは既に next-i18next に登録されています（上書きはしません）。
          </p>
        )}
        <div>
          <button type="submit" style={primaryBtnStyle} disabled={busy}>
            {busy ? "セットアップ中…" : "新規言語をセットアップ"}
          </button>
        </div>
      </form>
      {error ? <div style={{ ...resultBoxStyle, borderColor: "#fecaca", background: "#fef2f2" }}>{error}</div> : null}
      {result ? (
        <div style={resultBoxStyle}>
          <strong>完了:</strong> {result.locale}
          {"\n"}
          更新: {(result.updatedFiles || []).join(", ") || "（なし）"}
          {"\n"}
          スキップ: {(result.skipped || []).join(", ") || "（なし）"}
          {"\n\n"}
          <strong>手動フォローアップ:</strong>
          {"\n"}
          {(result.manualFollowUps || []).map((line) => `• ${line}`).join("\n")}
          {"\n\n"}
          ページを再読み込みします…
        </div>
      ) : null}
    </section>
  );
}

function BatchExportImportPanel({ localeDefs }) {
  const [targetLocale, setTargetLocale] = useState(localeDefs[0]?.code ?? "en");
  const [targets, setTargets] = useState(() => new Set(BATCH_TARGETS.map((t) => t.id)));
  const [mode, setMode] = useState("missing");
  const [importJson, setImportJson] = useState(null);
  const [importSummary, setImportSummary] = useState(null);
  const [importError, setImportError] = useState("");
  const [importBusy, setImportBusy] = useState(false);

  function toggleTarget(id) {
    setTargets((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next.size > 0 ? next : new Set([id]);
    });
  }

  function downloadExport() {
    const targetList = [...targets].join(",");
    const url = `/api/dev/i18n/export?locale=${encodeURIComponent(targetLocale)}&mode=${mode}&targets=${encodeURIComponent(targetList)}`;
    window.open(url, "_blank");
  }

  async function runImport(dryRun) {
    if (!importJson) {
      setImportError("JSON ファイルを選択してください");
      return;
    }
    setImportError("");
    setImportSummary(null);
    setImportBusy(true);
    try {
      const res = await fetch(
        `/api/dev/i18n/import?dryRun=${dryRun ? "true" : "false"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...importJson, dryRun }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || "インポートに失敗しました");
        return;
      }
      setImportSummary(data);
      if (!dryRun) {
        window.setTimeout(() => window.location.reload(), 1500);
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Network error");
    } finally {
      setImportBusy(false);
    }
  }

  function onFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) {
      setImportJson(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setImportJson(JSON.parse(String(reader.result)));
        setImportError("");
      } catch {
        setImportJson(null);
        setImportError("JSON のパースに失敗しました");
      }
    };
    reader.readAsText(file, "utf8");
  }

  return (
    <section style={sectionCardStyle}>
      <h2 style={sectionTitleStyle}>翻訳バッチ Export / Import</h2>
      <div style={{ display: "grid", gap: "0.75rem" }}>
        <div style={filterRowStyle}>
          <label style={{ fontSize: "0.8125rem" }}>
            対象ロケール
            <select
              value={targetLocale}
              onChange={(e) => setTargetLocale(e.target.value)}
              style={{
                display: "block",
                marginTop: "0.25rem",
                padding: "0.4rem 0.5rem",
                border: "1px solid #c8ccd4",
                borderRadius: "8px",
              }}
            >
              {localeDefs.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.code})
                </option>
              ))}
            </select>
          </label>
          <fieldset style={{ border: "none", margin: 0, padding: 0 }}>
            <legend style={{ fontSize: "0.8125rem", marginBottom: "0.35rem" }}>対象データ</legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              {BATCH_TARGETS.map((t) => (
                <label key={t.id} style={{ fontSize: "0.8125rem", display: "flex", gap: "0.35rem", alignItems: "center" }}>
                  <input
                    type="checkbox"
                    checked={targets.has(t.id)}
                    onChange={() => toggleTarget(t.id)}
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label style={{ fontSize: "0.8125rem" }}>
            エクスポートモード
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              style={{
                display: "block",
                marginTop: "0.25rem",
                padding: "0.4rem 0.5rem",
                border: "1px solid #c8ccd4",
                borderRadius: "8px",
              }}
            >
              <option value="missing">未翻訳のみ</option>
              <option value="all">全件</option>
            </select>
          </label>
          <button type="button" style={primaryBtnStyle} onClick={downloadExport}>
            JSONをダウンロード
          </button>
        </div>
        <div style={{ borderTop: "1px solid #eef1f5", paddingTop: "0.75rem" }}>
          <label style={{ fontSize: "0.8125rem", display: "block", marginBottom: "0.5rem" }}>
            翻訳済み JSON ファイル
            <input type="file" accept="application/json,.json" onChange={onFileChange} style={{ display: "block", marginTop: "0.35rem" }} />
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <button
              type="button"
              style={secondaryBtnStyle}
              disabled={importBusy}
              onClick={() => runImport(true)}
            >
              Dry-run（事前確認）
            </button>
            <button
              type="button"
              style={primaryBtnStyle}
              disabled={importBusy}
              onClick={() => runImport(false)}
            >
              本番インポート反映
            </button>
          </div>
        </div>
      </div>
      {importError ? (
        <div style={{ ...resultBoxStyle, borderColor: "#fecaca", background: "#fef2f2" }}>{importError}</div>
      ) : null}
      {importSummary ? (
        <div style={resultBoxStyle}>
          <strong>{importSummary.dryRun ? "Dry-run 結果" : "インポート完了"}</strong>
          {"\n"}
          {JSON.stringify(importSummary, null, 2)}
        </div>
      ) : null}
    </section>
  );
}

function ProgressMini({ ok, total, percent }) {
  return (
    <div style={{ fontSize: "0.8rem", lineHeight: 1.5 }}>
      <strong>{percent}%</strong>
      <span style={{ color: "#64748b" }}>
        {" "}
        ({ok}/{total})
      </span>
    </div>
  );
}

function DashboardSummaryCard({ row }) {
  return (
    <div style={statCardStyle}>
      <div style={{ fontSize: "0.8rem", color: "#555" }}>
        {row.label} ({row.locale})
      </div>
      <div style={{ marginTop: "0.5rem", fontSize: "0.78rem", color: "#444" }}>
        <div>
          UI辞書:{" "}
          <ProgressMini
            ok={row.common.ok}
            total={row.common.total}
            percent={row.common.percent}
          />
        </div>
        <div>
          静的データ:{" "}
          <ProgressMini
            ok={row.staticContents.faqOk + row.staticContents.hubOk}
            total={row.staticContents.faqTotal + row.staticContents.hubTotal}
            percent={row.staticContents.percent}
          />
        </div>
        <div>
          絵巻メタ:{" "}
          <ProgressMini
            ok={row.scrollMetadata.ok}
            total={row.scrollMetadata.total}
            percent={row.scrollMetadata.percent}
          />
        </div>
        <div>
          絵巻本文:{" "}
          <ProgressMini
            ok={row.scrollTexts.ok}
            total={row.scrollTexts.total}
            percent={row.scrollTexts.percent}
          />
        </div>
      </div>
    </div>
  );
}

function MetadataTab({ localeDefs, scrollMetadata }) {
  const { rows: coverageRows, summary } = scrollMetadata;
  const [filterMode, setFilterMode] = useState("all");
  const [query, setQuery] = useState("");
  const tableColCount = 2 + localeDefs.length + 1;

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coverageRows.filter((row) => {
      if (filterMode === "any_missing" && row.isAllComplete) return false;
      if (
        filterMode !== "all" &&
        filterMode !== "any_missing" &&
        row.locales[filterMode]?.isComplete
      ) {
        return false;
      }
      if (!q) return true;
      const localeTitles = localeDefs.map(
        (l) => row.locales[l.code]?.titleValue || ""
      );
      return (
        row.slug.toLowerCase().includes(q) ||
        row.titleJa.toLowerCase().includes(q) ||
        localeTitles.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [coverageRows, filterMode, query, localeDefs]);

  return (
    <section style={sectionCardStyle}>
      <h2 style={sectionTitleStyle}>作品別 多言語カバレッジ＆実画面プレビュー</h2>
      <div style={summaryGridStyle}>
        <div style={statCardStyle}>
          <div style={{ fontSize: "0.8rem", color: "#555" }}>全作品数</div>
          <p style={statValueStyle}>{summary.totalWorks ?? 0}</p>
        </div>
        {localeDefs.map((l) => (
          <div key={l.code} style={statCardStyle}>
            <div style={{ fontSize: "0.8rem", color: "#555" }}>
              {l.label} 完了（タイトル・概要・スポット）
            </div>
            <p style={statValueStyle}>{summary.localeComplete?.[l.code] ?? 0}</p>
          </div>
        ))}
      </div>
      <div style={filterRowStyle}>
        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.875rem" }}>
          <span>表示フィルタ</span>
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            style={{
              padding: "0.4rem 0.5rem",
              border: "1px solid #c8ccd4",
              borderRadius: "8px",
              fontSize: "0.875rem",
            }}
            aria-label="未対応言語フィルタ"
          >
            <option value="all">すべて表示</option>
            <option value="any_missing">いずれかの言語で未対応あり</option>
            {localeDefs.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.code}) 未対応ありのみ
              </option>
            ))}
          </select>
        </label>
        <input
          type="search"
          placeholder="作品名・slug で検索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={inputStyle}
          aria-label="作品名または slug で検索"
        />
      </div>
      <div style={tableWrapStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>作品名 / slug</th>
              <th style={thStyle}>総合状況</th>
              {localeDefs.map((l) => (
                <th key={l.code} style={thStyle}>
                  {l.label} ({l.code})
                </th>
              ))}
              <th style={thStyle}>実画面プレビュー</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={tableColCount} style={{ ...tdStyle, color: "#666" }}>
                  該当する作品がありません。
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr key={row.slug}>
                  <td style={tdStyle}>
                    <strong>{row.titleJa}</strong>
                    <br />
                    <code style={{ fontSize: "0.75rem" }}>{row.slug}</code>
                  </td>
                  <td style={tdStyle}>
                    <span style={row.isAllComplete ? badgeOkStyle : badgeNgStyle}>
                      {row.isAllComplete
                        ? "全言語完了"
                        : `未対応（${row.missingLocales.join(", ")}）`}
                    </span>
                  </td>
                  {localeDefs.map((l) => {
                    const loc = row.locales[l.code];
                    const spotsComplete =
                      loc.totalSpots === 0 || loc.spotTranslated === loc.totalSpots;
                    return (
                      <td key={l.code} style={tdStyle}>
                        <div>タイトル: <span style={loc.hasTitle ? badgeOkStyle : badgeNgStyle}>{loc.hasTitle ? "○" : "×"}</span></div>
                        <div>概要: <span style={loc.hasDesc ? badgeOkStyle : badgeNgStyle}>{loc.hasDesc ? "○" : "×"}</span></div>
                        <div>
                          {loc.totalSpots === 0 ? (
                            <span style={{ color: "#888", fontSize: "0.75rem" }}>スポット未設定</span>
                          ) : (
                            <>
                              スポット:{" "}
                              <span style={spotsComplete ? badgeOkStyle : badgeNgStyle}>
                                {loc.spotTranslated} / {loc.totalSpots}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                    );
                  })}
                  <td style={tdStyle}>
                    {row.previewLinks.map((link) => (
                      <a
                        key={link.locale}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={previewBtnStyle(link.btnColor)}
                      >
                        {link.locale}
                      </a>
                    ))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: "0.75rem", color: "#666", margin: "0.75rem 0 0" }}>
        表示 {filteredRows.length} / {coverageRows.length} 作品
      </p>
    </section>
  );
}

function AllMissingTab({ report = {}, localeDefs = [] }) {
  const [surfaceFilter, setSurfaceFilter] = useState("all");
  const [localeFilter, setLocaleFilter] = useState("all");
  const [query, setQuery] = useState("");

  const allItems = useMemo(() => {
    const list = [];

    for (const row of report.scrollMetadata?.rows ?? []) {
      if (row.isAllComplete) continue;
      const details = row.missingLocales.map((code) => {
        const loc = row.locales[code];
        const parts = [];
        if (!loc?.hasTitle) parts.push("タイトル");
        if (!loc?.hasDesc) parts.push("概要");
        if (loc && loc.totalSpots > 0 && loc.spotTranslated < loc.totalSpots) {
          parts.push(`スポット(${loc.spotTranslated}/${loc.totalSpots})`);
        }
        return `${code}: ${parts.join("・") || "未対応"}`;
      });
      list.push({
        id: `meta:${row.slug}`,
        surface: "scrollMetadata",
        surfaceLabel: "絵巻メタデータ",
        title: row.titleJa,
        identifier: row.slug,
        missingLocales: row.missingLocales,
        detail: details.join(" / "),
        previewLinks: row.previewLinks.filter((l) => row.missingLocales.includes(l.locale)),
      });
    }

    for (const row of report.scrollTexts?.rows ?? []) {
      const missingLocales = localeDefs
        .map((l) => l.code)
        .filter((code) => !row.locales[code]?.isComplete);
      if (missingLocales.length === 0) continue;
      const details = missingLocales.map((code) => {
        const loc = row.locales[code];
        return `${code}: ${loc.translatedScenes}/${loc.totalScenes}シーン (${loc.percent}%)`;
      });
      list.push({
        id: `text:${row.slug}`,
        surface: "scrollTexts",
        surfaceLabel: "絵巻シーン本文",
        title: row.titleJa,
        identifier: row.slug,
        missingLocales,
        detail: row.fileFound ? details.join(" / ") : "シーンJSONファイルなし",
        previewLinks: row.previewLinks.filter((l) => missingLocales.includes(l.locale)),
      });
    }

    const commonKeyMap = new Map();
    for (const l of localeDefs) {
      if (l.code === "en") continue;
      const rep = report.common?.localeReports?.[l.code];
      const keys = rep?.untranslatedSample ?? [];
      for (const k of keys) {
        if (!commonKeyMap.has(k)) {
          commonKeyMap.set(k, []);
        }
        commonKeyMap.get(k).push(l.code);
      }
    }
    for (const [key, missingLocales] of commonKeyMap.entries()) {
      list.push({
        id: `common:${key}`,
        surface: "common",
        surfaceLabel: "UI共通辞書",
        title: key,
        identifier: "public/locales/{locale}/common.json",
        missingLocales,
        detail: `未翻訳疑い・欠損 (${missingLocales.join(", ")})`,
        previewLinks: [],
      });
    }

    const faq = report.staticContents?.faq;
    if (faq) {
      const missingFaqLocales = [];
      const faqDetails = [];
      for (const row of faq.perLocale ?? []) {
        const badBlocks = ["meta", "guideSections", "faqItems"].filter((b) => {
          const blk = row.blocks[b];
          return !(blk?.hasDirectLocale && blk?.differsFromEn);
        });
        if (badBlocks.length > 0) {
          missingFaqLocales.push(row.locale);
          faqDetails.push(`${row.locale}: ${badBlocks.join(", ")}`);
        }
      }
      if (missingFaqLocales.length > 0) {
        list.push({
          id: "static:faq",
          surface: "static",
          surfaceLabel: "静的データ",
          title: "FAQ ページ (emakiFaq.js)",
          identifier: "src/data/emakiFaq.js",
          missingLocales: missingFaqLocales,
          detail: faqDetails.join(" / "),
          previewLinks: (faq.previewLinks ?? []).filter((l) =>
            missingFaqLocales.includes(l.locale)
          ),
        });
      }
    }

    for (const hub of report.staticContents?.hubs?.hubs ?? []) {
      const missingHubLocales = localeDefs
        .map((l) => l.code)
        .filter((code) => !hub.perLocale[code]?.isComplete);
      if (missingHubLocales.length === 0) continue;
      list.push({
        id: `static:hub:${hub.slug}`,
        surface: "static",
        surfaceLabel: "静的データ",
        title: `テーマ Hub: ${hub.slug}`,
        identifier: "src/data/hubPages.ts",
        missingLocales: missingHubLocales,
        detail: `未対応言語: ${missingHubLocales.join(", ")}`,
        previewLinks: (hub.previewLinks ?? []).filter((l) =>
          missingHubLocales.includes(l.locale)
        ),
      });
    }

    const timeline = report.staticContents?.timeline;
    for (const ds of timeline?.datasets ?? []) {
      const nonNative = localeDefs
        .map((l) => l.code)
        .filter((code) => !ds.nativeLocales?.[code]);
      if (nonNative.length === 0) continue;
      list.push({
        id: `static:timeline:${ds.id}`,
        surface: "static",
        surfaceLabel: "静的データ",
        title: `年表: ${ds.label}`,
        identifier: ds.id,
        missingLocales: nonNative,
        detail: `jaフォールバック中: ${nonNative.join(", ")}`,
        previewLinks: (timeline.previewLinks ?? []).filter((l) =>
          nonNative.includes(l.locale)
        ),
      });
    }

    return list;
  }, [report, localeDefs]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (surfaceFilter !== "all" && item.surface !== surfaceFilter) return false;
      if (localeFilter !== "all" && !item.missingLocales.includes(localeFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.identifier.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.surfaceLabel.toLowerCase().includes(q)
      );
    });
  }, [allItems, surfaceFilter, localeFilter, query]);

  const countsBySurface = useMemo(() => {
    const c = { all: allItems.length, scrollMetadata: 0, scrollTexts: 0, common: 0, static: 0 };
    for (const item of allItems) {
      c[item.surface] = (c[item.surface] || 0) + 1;
    }
    return c;
  }, [allItems]);

  return (
    <section style={sectionCardStyle}>
      <h2 style={sectionTitleStyle}>未対応項目 横断一覧（メタデータ・シーン本文・UI辞書・静的データ）</h2>
      <div style={summaryGridStyle}>
        <div style={statCardStyle}>
          <div style={{ fontSize: "0.8rem", color: "#555" }}>全未対応項目数</div>
          <p style={statValueStyle}>{countsBySurface.all}</p>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize: "0.8rem", color: "#555" }}>絵巻メタデータ</div>
          <p style={statValueStyle}>{countsBySurface.scrollMetadata}</p>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize: "0.8rem", color: "#555" }}>絵巻シーン本文</div>
          <p style={statValueStyle}>{countsBySurface.scrollTexts}</p>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize: "0.8rem", color: "#555" }}>UI共通辞書（サンプル上限30/言語）</div>
          <p style={statValueStyle}>{countsBySurface.common}</p>
        </div>
        <div style={statCardStyle}>
          <div style={{ fontSize: "0.8rem", color: "#555" }}>静的データ（FAQ・Hub・年表）</div>
          <p style={statValueStyle}>{countsBySurface.static}</p>
        </div>
      </div>

      <div style={filterRowStyle}>
        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.875rem" }}>
          <span>データ種別</span>
          <select
            value={surfaceFilter}
            onChange={(e) => setSurfaceFilter(e.target.value)}
            style={{
              padding: "0.4rem 0.5rem",
              border: "1px solid #c8ccd4",
              borderRadius: "8px",
              fontSize: "0.875rem",
            }}
            aria-label="データ種別フィルタ"
          >
            <option value="all">すべて（{countsBySurface.all}件）</option>
            <option value="scrollMetadata">
              絵巻メタデータ（{countsBySurface.scrollMetadata}件）
            </option>
            <option value="scrollTexts">
              絵巻シーン本文（{countsBySurface.scrollTexts}件）
            </option>
            <option value="common">UI共通辞書（{countsBySurface.common}件）</option>
            <option value="static">静的データ（{countsBySurface.static}件）</option>
          </select>
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.875rem" }}>
          <span>対象言語</span>
          <select
            value={localeFilter}
            onChange={(e) => setLocaleFilter(e.target.value)}
            style={{
              padding: "0.4rem 0.5rem",
              border: "1px solid #c8ccd4",
              borderRadius: "8px",
              fontSize: "0.875rem",
            }}
            aria-label="対象言語フィルタ"
          >
            <option value="all">いずれかの言語で未対応</option>
            {localeDefs.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.code}) のみ
              </option>
            ))}
          </select>
        </label>

        <input
          type="search"
          placeholder="作品名・slug・辞書キー・種別で検索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={inputStyle}
          aria-label="全データ横断検索"
        />
      </div>

      <div style={tableWrapStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>データ種別</th>
              <th style={thStyle}>対象項目 / ID</th>
              <th style={thStyle}>未対応言語</th>
              <th style={thStyle}>不足内容の詳細</th>
              <th style={thStyle}>プレビュー</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ ...tdStyle, color: "#666" }}>
                  条件に一致する未対応項目はありません。
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr key={item.id}>
                  <td style={tdStyle}>
                    <span style={badgeWarnStyle}>{item.surfaceLabel}</span>
                  </td>
                  <td style={tdStyle}>
                    <strong>{item.title}</strong>
                    <br />
                    <code style={{ fontSize: "0.75rem", color: "#475569" }}>{item.identifier}</code>
                  </td>
                  <td style={tdStyle}>
                    <span style={badgeNgStyle}>{item.missingLocales.join(", ")}</span>
                  </td>
                  <td style={{ ...tdStyle, fontSize: "0.82rem" }}>{item.detail}</td>
                  <td style={tdStyle}>
                    {item.previewLinks.length === 0 ? (
                      <span style={{ color: "#94a3b8", fontSize: "0.75rem" }}>—</span>
                    ) : (
                      item.previewLinks.map((link) => (
                        <a
                          key={link.locale}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={previewBtnStyle(
                            localeDefs.find((d) => d.code === link.locale)?.btnColor ?? "#475569"
                          )}
                        >
                          {link.locale}
                        </a>
                      ))
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: "0.75rem", color: "#666", margin: "0.75rem 0 0" }}>
        表示 {filteredItems.length} / {allItems.length} 件
      </p>
    </section>
  );
}

function ScrollTextsTab({ localeDefs, scrollTexts }) {
  const { rows, summary } = scrollTexts;
  const [filterMode, setFilterMode] = useState("all");
  const [query, setQuery] = useState("");
  const tableColCount = 3 + localeDefs.length + 1;

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const anyMissing = localeDefs.some((l) => !row.locales[l.code]?.isComplete);
      if (filterMode === "any_missing" && !anyMissing) return false;
      if (
        filterMode !== "all" &&
        filterMode !== "any_missing" &&
        row.locales[filterMode]?.isComplete
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.slug.toLowerCase().includes(q) ||
        row.titleJa.toLowerCase().includes(q)
      );
    });
  }, [rows, filterMode, query, localeDefs]);

  return (
    <section style={sectionCardStyle}>
      <h2 style={sectionTitleStyle}>絵巻シーン本文（title + desc）</h2>
      <p style={{ fontSize: "0.8rem", color: "#555", marginTop: 0 }}>
        各シーンでタイトルと解説の両方がロケール別フィールドに存在する場合を「翻訳済み」とカウントします。
      </p>
      <div style={filterRowStyle}>
        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.875rem" }}>
          <span>表示フィルタ</span>
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            style={{
              padding: "0.4rem 0.5rem",
              border: "1px solid #c8ccd4",
              borderRadius: "8px",
              fontSize: "0.875rem",
            }}
            aria-label="シーン本文未対応言語フィルタ"
          >
            <option value="all">すべて表示</option>
            <option value="any_missing">いずれかの言語で未対応あり</option>
            {localeDefs.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.code}) 未対応ありのみ
              </option>
            ))}
          </select>
        </label>
        <input
          type="search"
          placeholder="作品名または slug で検索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={inputStyle}
          aria-label="作品名または slug で検索"
        />
      </div>
      <div style={tableWrapStyle}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={thStyle}>作品</th>
              <th style={thStyle}>JSON</th>
              <th style={thStyle}>シーン数</th>
              {localeDefs.map((l) => (
                <th key={l.code} style={thStyle}>
                  {l.code}
                </th>
              ))}
              <th style={thStyle}>プレビュー</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={tableColCount} style={{ ...tdStyle, color: "#666" }}>
                  該当する作品がありません。
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr key={row.slug}>
                  <td style={tdStyle}>
                    <strong>{row.titleJa}</strong>
                    <br />
                    <code style={{ fontSize: "0.75rem" }}>{row.slug}</code>
                  </td>
                  <td style={tdStyle}>
                    <span style={row.fileFound ? badgeOkStyle : badgeNgStyle}>
                      {row.fileFound ? "あり" : "なし"}
                    </span>
                  </td>
                  <td style={tdStyle}>{row.totalScenes}</td>
                  {localeDefs.map((l) => {
                    const loc = row.locales[l.code];
                    const complete = loc.isComplete;
                    return (
                      <td key={l.code} style={tdStyle}>
                        <span style={complete ? badgeOkStyle : badgeNgStyle}>
                          {loc.translatedScenes} / {loc.totalScenes}
                        </span>
                        <div style={{ fontSize: "0.7rem", color: "#64748b" }}>
                          {loc.percent}%
                        </div>
                      </td>
                    );
                  })}
                  <td style={tdStyle}>
                    {row.previewLinks.map((link) => (
                      <a
                        key={link.locale}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={previewBtnStyle(link.btnColor)}
                      >
                        {link.locale}
                      </a>
                    ))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: "0.75rem", color: "#666", margin: "0.75rem 0 0" }}>
        表示 {filteredRows.length} / {rows.length} 作品（全言語完了: {summary.allCompleteWorks} / {summary.totalWorks} 作品）
      </p>
    </section>
  );
}

function CommonTab({ common, localeDefs }) {
  const [openLocale, setOpenLocale] = useState(null);
  return (
    <>
      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>ロケール別サマリー（基準: en）</h2>
        <div style={tableWrapStyle}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>ロケール</th>
                <th style={thStyle}>達成</th>
                <th style={thStyle}>欠損</th>
                <th style={thStyle}>空文字</th>
                <th style={thStyle}>未翻訳疑い</th>
              </tr>
            </thead>
            <tbody>
              {localeDefs.map((l) => {
                const r = common.localeReports[l.code];
                return (
                  <tr key={l.code}>
                    <td style={tdStyle}>{l.label}</td>
                    <td style={tdStyle}>
                      {r.ok} / {r.totalKeys} ({r.percent}%)
                    </td>
                    <td style={tdStyle}>{r.missingKeys}</td>
                    <td style={tdStyle}>{r.emptyKeys}</td>
                    <td style={tdStyle}>{r.sameAsEnKeys}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>セクション別達成率</h2>
        <div style={tableWrapStyle}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>セクション</th>
                {localeDefs.map((l) => (
                  <th key={l.code} style={thStyle}>
                    {l.code}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {common.sectionReports.map((section) => (
                <tr key={section.sectionKey}>
                  <td style={tdStyle}>
                    <code>{section.sectionKey}</code>
                  </td>
                  {localeDefs.map((l) => {
                    const s = section.locales[l.code];
                    const pct =
                      s.total > 0 ? Math.round((s.ok / s.total) * 1000) / 10 : 100;
                    return (
                      <td key={l.code} style={tdStyle}>
                        {s.ok} / {s.total} ({pct}%)
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>未翻訳疑いキー（先頭30件）</h2>
        {localeDefs
          .filter((l) => l.code !== "en")
          .map((l) => {
            const sample = common.localeReports[l.code]?.untranslatedSample ?? [];
            const isOpen = openLocale === l.code;
            return (
              <div key={l.code} style={{ marginBottom: "0.75rem" }}>
                  <button
                    type="button"
                    onClick={() => setOpenLocale(isOpen ? null : l.code)}
                    style={{
                      ...tabButtonStyle(isOpen),
                      fontSize: "0.8rem",
                    }}
                  >
                    {l.label} ({sample.length} 件表示)
                  </button>
                  {isOpen && (
                    <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.25rem", fontSize: "0.78rem" }}>
                      {sample.length === 0 ? (
                        <li>なし</li>
                      ) : (
                        sample.map((key) => <li key={key}><code>{key}</code></li>)
                      )}
                    </ul>
                  )}
              </div>
            );
          })}
      </section>

      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>主要ページプレビュー</h2>
        {common.pagePreviews.map((page) => (
          <div key={page.path} style={{ marginBottom: "0.65rem" }}>
            <strong>{page.label}</strong>{" "}
            <code style={{ fontSize: "0.75rem" }}>{page.path}</code>
            <div style={{ marginTop: "0.35rem" }}>
              {page.links.map((link) => (
                <a
                  key={link.locale}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={previewBtnStyle(
                    localeDefs.find((d) => d.code === link.locale)?.btnColor ?? "#475569"
                  )}
                >
                  {link.locale}
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

function StaticTab({ staticContents, localeDefs }) {
  const { faq, hubs, timeline } = staticContents;
  return (
    <>
      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>FAQ（emakiFaq.js）</h2>
        <div style={tableWrapStyle}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>ロケール</th>
                <th style={thStyle}>meta</th>
                <th style={thStyle}>guideSections</th>
                <th style={thStyle}>faqItems</th>
                <th style={thStyle}>備考</th>
              </tr>
            </thead>
            <tbody>
              {faq.perLocale.map((row) => (
                <tr key={row.locale}>
                  <td style={tdStyle}>{row.locale}</td>
                  {["meta", "guideSections", "faqItems"].map((block) => {
                    const b = row.blocks[block];
                    const ok = b.hasDirectLocale && b.differsFromEn;
                    return (
                      <td key={block} style={tdStyle}>
                        <span style={ok ? badgeOkStyle : badgeNgStyle}>{ok ? "○" : "×"}</span>
                      </td>
                    );
                  })}
                  <td style={tdStyle}>
                    {row.usesFallback ? (
                      <span style={badgeWarnStyle}>→ {row.resolvedLocale} フォールバック</span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: "0.75rem" }}>
            {faq.previewLinks.map((link) => (
              <a
                key={link.locale}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                style={previewBtnStyle(
                  localeDefs.find((d) => d.code === link.locale)?.btnColor ?? "#475569"
                )}
              >
                /faq ({link.locale})
              </a>
            ))}
        </div>
      </section>

      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>テーマ Hub（hubPages.ts）</h2>
        <div style={tableWrapStyle}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Hub</th>
                {localeDefs.map((l) => (
                  <th key={l.code} style={thStyle}>
                    {l.code}
                  </th>
                ))}
                <th style={thStyle}>プレビュー</th>
              </tr>
            </thead>
            <tbody>
              {hubs.hubs.map((hub) => (
                <tr key={hub.slug}>
                  <td style={tdStyle}>
                    <code>{hub.slug}</code>
                  </td>
                  {localeDefs.map((l) => {
                    const h = hub.perLocale[l.code];
                    return (
                      <td key={l.code} style={tdStyle}>
                        <span style={h.isComplete ? badgeOkStyle : badgeNgStyle}>
                          {h.hasTitle && h.hasDesc ? "○" : "×"}
                        </span>
                      </td>
                    );
                  })}
                  <td style={tdStyle}>
                    {hub.previewLinks.map((link) => (
                      <a
                        key={link.locale}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={previewBtnStyle(
                          localeDefs.find((d) => d.code === link.locale)?.btnColor ?? "#475569"
                        )}
                      >
                        {link.locale}
                      </a>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={sectionCardStyle}>
        <h2 style={sectionTitleStyle}>年表（chronology）</h2>
        {timeline.datasets.map((ds) => (
          <Fragment key={ds.id}>
            <h3 style={{ fontSize: "0.9rem", margin: "0.75rem 0 0.35rem" }}>{ds.label}</h3>
            <p style={{ fontSize: "0.78rem", color: "#555", margin: "0 0 0.5rem" }}>{ds.fallbackNote}</p>
            <div style={tableWrapStyle}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>ロケール</th>
                    <th style={thStyle}>状態</th>
                    <th style={thStyle}>行数</th>
                  </tr>
                </thead>
                <tbody>
                  {localeDefs.map((l) => {
                    const native = ds.nativeLocales[l.code];
                    const rows = ds.rowCounts[l.code];
                    return (
                      <tr key={l.code}>
                        <td style={tdStyle}>{l.code}</td>
                        <td style={tdStyle}>
                          <span style={native ? badgeOkStyle : badgeWarnStyle}>
                            {native ? "native" : "ja-fallback"}
                          </span>
                        </td>
                        <td style={tdStyle}>{rows ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Fragment>
        ))}
        <div style={{ marginTop: "0.75rem" }}>
          {timeline.previewLinks.map((link) => (
            <a
              key={link.locale}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              style={previewBtnStyle(
                localeDefs.find((d) => d.code === link.locale)?.btnColor ?? "#475569"
              )}
            >
              /timeline ({link.locale})
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

export default function DevI18nPage({ report, weeklyAnalytics }) {
  const [activeTab, setActiveTab] = useState("allMissing");
  const localeDefs = report?.config?.localeDefs ?? [];
  const dashboardSummary = report?.dashboardSummary ?? [];

  return (
    <>
      <Head>
        <title>多言語ダッシュボード — Dev — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main style={pageStyle}>
        <div style={innerStyle}>
          <p style={{ margin: "0 0 1rem 0" }}>
            <Link href="/dev">
              <a style={navLinkStyle}>← 開発ツール ハブへ戻る</a>
            </Link>
          </p>
          <h1 style={titleStyle}>サイト全体 多言語ダッシュボード</h1>
          <p style={subStyle}>
            development のみ。ロケールは next-i18next.config.js を正本とし、UI辞書・静的データ・絵巻メタ・シーン本文を一元表示します。
          </p>

          <AddLocalePanel localeDefs={localeDefs} />
          <BatchExportImportPanel localeDefs={localeDefs} />

          <div style={summaryGridStyle}>
            {dashboardSummary.map((row) => (
              <DashboardSummaryCard key={row.locale} row={row} />
            ))}
          </div>

          <div style={tabBarStyle} role="tablist" aria-label="多言語サーフェス">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                style={tabButtonStyle(activeTab === tab.id)}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "allMissing" && (
            <AllMissingTab report={report} localeDefs={localeDefs} />
          )}
          {activeTab === "metadata" && (
            <MetadataTab localeDefs={localeDefs} scrollMetadata={report.scrollMetadata} />
          )}
          {activeTab === "scrollTexts" && (
            <ScrollTextsTab localeDefs={localeDefs} scrollTexts={report.scrollTexts} />
          )}
          {activeTab === "common" && (
            <CommonTab common={report.common} localeDefs={localeDefs} />
          )}
          {activeTab === "analytics" && (
            <LocaleAnalyticsTab initialAnalytics={weeklyAnalytics} localeDefs={localeDefs} />
          )}
          {activeTab === "static" && (
            <StaticTab staticContents={report.staticContents} localeDefs={localeDefs} />
          )}
        </div>
      </main>
    </>
  );
}

export async function getServerSideProps() {
  if (process.env.NODE_ENV !== "development") {
    return { notFound: true };
  }

  const report = await buildI18nCoverageReport();
  const weeklyAnalytics = readI18nWeeklyAnalytics();
  return {
    props: {
      report: JSON.parse(JSON.stringify(report)),
      weeklyAnalytics: JSON.parse(JSON.stringify(weeklyAnalytics)),
    },
  };
}