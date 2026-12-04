import Head from "next/head";
import Link from "next/link";
import { useMemo, useState } from "react";

const TARGET_LOCALES = [
  {
    code: "en",
    label: "English",
    titleKeys: ["titleen", "title_en", "titleEn"],
    descKeys: ["descen", "desc_en", "descEn"],
    spotKeys: ["nameen", "name_en", "nameEn"],
    previewPath: (slug) => `/${slug}`,
    btnColor: "#1e40af",
  },
  {
    code: "zh-Hans",
    label: "简体中文",
    titleKeys: ["title_zh", "title_zhHans"],
    descKeys: ["desc_zh", "desc_zhHans"],
    spotKeys: ["name_zh", "name_zhHans"],
    previewPath: (slug) => `/zh-Hans/${slug}`,
    btnColor: "#0f766e",
  },
];

const PREVIEW_ONLY_LOCALES = [
  {
    code: "ja",
    label: "日本語",
    previewPath: (slug) => `/ja/${slug}`,
    btnColor: "#6b21a8",
  },
];

const TABLE_COL_COUNT = 2 + TARGET_LOCALES.length + 1;

const pageStyle = {
  minHeight: "100vh",
  background: "#f4f6f9",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  color: "#1a1a1a",
  padding: "2rem 1.5rem",
};

const innerStyle = {
  maxWidth: "1280px",
  margin: "0 auto",
};

const titleStyle = {
  fontSize: "1.75rem",
  fontWeight: 700,
  margin: "0 0 0.5rem 0",
};

const subStyle = {
  fontSize: "0.875rem",
  color: "#5a5a5a",
  margin: "0 0 1.25rem 0",
};

const navLinkStyle = {
  color: "#1e40af",
  fontSize: "0.875rem",
  textDecoration: "none",
  fontWeight: 500,
};

const summaryGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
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

const statValueStyle = {
  fontSize: "1.5rem",
  fontWeight: 700,
  margin: "0.25rem 0 0 0",
};

const sectionCardStyle = {
  background: "#fff",
  border: "1px solid #e2e6ec",
  borderRadius: "12px",
  padding: "1.25rem 1.35rem",
  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
  marginBottom: "1.25rem",
};

const sectionTitleStyle = {
  fontSize: "1.05rem",
  fontWeight: 600,
  margin: "0 0 0.75rem 0",
};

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

const tableWrapStyle = {
  overflowX: "auto",
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  fontSize: "0.8125rem",
};

const thStyle = {
  textAlign: "left",
  padding: "0.5rem 0.65rem",
  borderBottom: "2px solid #e2e6ec",
  background: "#f8fafc",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "0.5rem 0.65rem",
  borderBottom: "1px solid #eef1f5",
  verticalAlign: "top",
};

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

function collectAllSpots(meta) {
  const spots = [];
  if (!meta || typeof meta !== "object") return spots;
  if (Array.isArray(meta.spots)) spots.push(...meta.spots);
  const slices = Array.isArray(meta.emakis)
    ? meta.emakis
    : Array.isArray(meta.scenes)
      ? meta.scenes
      : [];
  for (const scene of slices) {
    if (Array.isArray(scene?.spots)) spots.push(...scene.spots);
  }
  return spots;
}

function firstNonemptyString(obj, keys) {
  if (!obj || typeof obj !== "object") return "";
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === "string" && v.trim().length > 0) return v.trim();
  }
  return "";
}

function hasAnyNonempty(obj, keys) {
  return Boolean(firstNonemptyString(obj, keys));
}

function buildCoverageRow(meta) {
  const spots = collectAllSpots(meta);
  const totalSpots = spots.length;
  const locales = {};
  for (const locale of TARGET_LOCALES) {
    const titleValue = firstNonemptyString(meta, locale.titleKeys);
    const hasTitle = Boolean(titleValue);
    const hasDesc = hasAnyNonempty(meta, locale.descKeys);
    const spotTranslated = spots.filter((spot) =>
      hasAnyNonempty(spot, locale.spotKeys)
    ).length;
    const isComplete =
      hasTitle &&
      hasDesc &&
      (totalSpots === 0 || spotTranslated === totalSpots);
    locales[locale.code] = {
      titleValue,
      hasTitle,
      hasDesc,
      spotTranslated,
      totalSpots,
      isComplete,
    };
  }
  const missingLocales = TARGET_LOCALES.filter(
    (l) => !locales[l.code].isComplete
  ).map((l) => l.code);
  const isAllComplete = missingLocales.length === 0;
  return {
    slug: meta.titleen,
    titleJa: meta.title || meta.titleja || meta.titleen,
    locales,
    missingLocales,
    isAllComplete,
    totalSpots,
  };
}

export default function DevI18nPage({ coverageRows = [], summary = {} }) {
  const [filterMode, setFilterMode] = useState("all");
  const [query, setQuery] = useState("");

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
      const localeTitles = TARGET_LOCALES.map(
        (l) => row.locales[l.code]?.titleValue || ""
      );
      return (
        row.slug.toLowerCase().includes(q) ||
        row.titleJa.toLowerCase().includes(q) ||
        localeTitles.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [coverageRows, filterMode, query]);

  return (
    <>
      <Head>
        <title>多言語カバレッジ — Dev — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main style={pageStyle}>
        <div style={innerStyle}>
          <p style={{ margin: "0 0 1rem 0" }}>
            <Link href="/dev">
              <a style={navLinkStyle}>← 開発ツール ハブへ戻る</a>
            </Link>
          </p>
          <h1 style={titleStyle}>多言語プレビュー＆翻訳カバレッジ</h1>
          <p style={subStyle}>
            development のみ。作品メタの多言語（en / ja / zh-Hans）カバレッジを一覧します。
          </p>

          <div style={summaryGridStyle}>
            <div style={statCardStyle}>
              <div style={{ fontSize: "0.8rem", color: "#555" }}>全作品数</div>
              <p style={statValueStyle}>{summary.totalWorks ?? 0}</p>
            </div>
            {TARGET_LOCALES.map((l) => (
              <div key={l.code} style={statCardStyle}>
                <div style={{ fontSize: "0.8rem", color: "#555" }}>
                  {l.label} ({l.code}) 完了作品数（タイトル・概要・スポット全揃い）
                </div>
                <p style={statValueStyle}>
                  {summary.localeComplete?.[l.code] ?? 0}
                </p>
              </div>
            ))}
            <div style={statCardStyle}>
              <div style={{ fontSize: "0.8rem", color: "#555" }}>
                全言語完了作品数
              </div>
              <p style={statValueStyle}>{summary.allCompleteWorks ?? 0}</p>
            </div>
          </div>

          <section style={sectionCardStyle}>
            <h2 style={sectionTitleStyle}>
              作品別 多言語カバレッジ＆実画面プレビュー
            </h2>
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
                  {TARGET_LOCALES.map((l) => (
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
                    {TARGET_LOCALES.map((l) => (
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
                      <td
                        colSpan={TABLE_COL_COUNT}
                        style={{ ...tdStyle, color: "#666" }}
                      >
                        該当する作品がありません。
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const langItemStyle = {
                        display: "block",
                        marginBottom: "0.35rem",
                      };
                      const zhHansTitle = row.locales["zh-Hans"]?.titleValue;
                      return (
                        <tr key={row.slug}>
                          <td style={tdStyle}>
                            <strong>{row.titleJa}</strong>
                            {zhHansTitle ? (
                              <>
                                <br />
                                <span style={{ color: "#666" }}>{zhHansTitle}</span>
                              </>
                            ) : null}
                            <br />
                            <code style={{ fontSize: "0.75rem" }}>{row.slug}</code>
                          </td>
                          <td style={tdStyle}>
                            <span
                              style={
                                row.isAllComplete ? badgeOkStyle : badgeNgStyle
                              }
                            >
                              {row.isAllComplete
                                ? "全言語完了"
                                : `未対応あり（${row.missingLocales.join(", ")}）`}
                            </span>
                          </td>
                          {TARGET_LOCALES.map((l) => {
                            const loc = row.locales[l.code];
                            const spotsComplete =
                              loc.totalSpots === 0 ||
                              loc.spotTranslated === loc.totalSpots;
                            return (
                              <td key={l.code} style={tdStyle}>
                                <span style={langItemStyle}>
                                  タイトル:{" "}
                                  <span
                                    style={
                                      loc.hasTitle ? badgeOkStyle : badgeNgStyle
                                    }
                                  >
                                    {loc.hasTitle ? "○" : "×"}
                                  </span>
                                </span>
                                <span style={langItemStyle}>
                                  概要:{" "}
                                  <span
                                    style={
                                      loc.hasDesc ? badgeOkStyle : badgeNgStyle
                                    }
                                  >
                                    {loc.hasDesc ? "○" : "×"}
                                  </span>
                                </span>
                                <span style={langItemStyle}>
                                  {loc.totalSpots === 0 ? (
                                    <span
                                      style={{ color: "#888", fontSize: "0.75rem" }}
                                    >
                                      スポット未設定
                                    </span>
                                  ) : (
                                    <>
                                      スポット:{" "}
                                      <span
                                        style={
                                          spotsComplete
                                            ? badgeOkStyle
                                            : badgeNgStyle
                                        }
                                      >
                                        {loc.spotTranslated} / {loc.totalSpots}
                                      </span>
                                    </>
                                  )}
                                </span>
                              </td>
                            );
                          })}
                          <td style={tdStyle}>
                            {TARGET_LOCALES.map((l) => (
                              <a
                                key={l.code}
                                href={l.previewPath(row.slug)}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={previewBtnStyle(l.btnColor)}
                              >
                                {l.code}
                              </a>
                            ))}
                            {PREVIEW_ONLY_LOCALES.map((l) => (
                              <a
                                key={l.code}
                                href={l.previewPath(row.slug)}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={previewBtnStyle(l.btnColor)}
                              >
                                {l.code}
                              </a>
                            ))}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: "0.75rem", color: "#666", margin: "0.75rem 0 0" }}>
              表示 {filteredRows.length} / {coverageRows.length} 作品
            </p>
          </section>
        </div>
      </main>
    </>
  );
}

export async function getServerSideProps() {
  if (process.env.NODE_ENV !== "development") {
    return { notFound: true };
  }

  const { loadEmakiMetadataFresh } = await import(
    "@/data/scroll-metadata/loadFresh"
  );
  const emakiMetadataList = loadEmakiMetadataFresh();
  const coverageRows = emakiMetadataList.map(buildCoverageRow);
  const localeComplete = {};
  for (const l of TARGET_LOCALES) {
    localeComplete[l.code] = coverageRows.filter(
      (r) => r.locales[l.code].isComplete
    ).length;
  }
  const allCompleteWorks = coverageRows.filter((r) => r.isAllComplete).length;

  return {
    props: {
      coverageRows,
      summary: {
        totalWorks: coverageRows.length,
        localeComplete,
        allCompleteWorks,
      },
    },
  };
}