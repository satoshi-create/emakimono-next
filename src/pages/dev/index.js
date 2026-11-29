import Head from "next/head";
import Link from "next/link";
import { useState } from "react";

function countRegisteredSpots(meta) {
  if (!meta || typeof meta !== "object") return 0;
  let n = Array.isArray(meta.spots) ? meta.spots.length : 0;
  const slices = Array.isArray(meta.emakis)
    ? meta.emakis
    : Array.isArray(meta.scenes)
      ? meta.scenes
      : [];
  for (const scene of slices) {
    if (Array.isArray(scene?.spots)) n += scene.spots.length;
  }
  return n;
}

const pageStyle = {
  minHeight: "100vh",
  background: "#f4f6f9",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  color: "#1a1a1a",
  padding: "2rem 1.5rem",
};

const innerStyle = {
  maxWidth: "880px",
  margin: "0 auto",
};

const titleStyle = {
  fontSize: "1.75rem",
  fontWeight: 700,
  margin: "0 0 0.5rem",
};

const subStyle = {
  fontSize: "0.9rem",
  color: "#5a5a5a",
  margin: "0 0 1.5rem",
};

const slugRowStyle = {
  display: "flex",
  gap: "0.75rem",
  alignItems: "center",
  marginBottom: "1.5rem",
  flexWrap: "wrap",
};

const inputStyle = {
  flex: "1 1 200px",
  minWidth: "180px",
  padding: "0.6rem 0.75rem",
  border: "1px solid #c8ccd4",
  borderRadius: "8px",
  fontSize: "0.95rem",
};

const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e6ec",
  borderRadius: "12px",
  padding: "1.25rem 1.35rem",
  marginBottom: "1rem",
  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
};

const cardTitleStyle = {
  fontSize: "1.05rem",
  fontWeight: 600,
  margin: "0 0 0.5rem",
};

const cardDescStyle = {
  fontSize: "0.85rem",
  color: "#555",
  margin: "0 0 0.85rem",
  lineHeight: 1.5,
};

const linkButtonStyle = {
  display: "inline-block",
  padding: "10px 18px",
  background: "#1e40af",
  color: "#fff",
  borderRadius: "8px",
  textDecoration: "none",
  fontSize: "0.9rem",
  fontWeight: 500,
};

const externalLinkStyle = {
  ...linkButtonStyle,
  background: "#2d6a4f",
};

function optionLabel(row) {
  return `${row.titleJa}（${row.slug}） [${row.spotCount}]`;
}

export default function DevHubPage({ scrolls = [] }) {
  const [selectedSlug, setSelectedSlug] = useState(() => scrolls[0]?.slug ?? "");
  const [selectedQuizSlug, setSelectedQuizSlug] = useState(() => scrolls[0]?.slug ?? "");

  const openEditSpotsTab = () => {
    if (!selectedSlug) return;
    window.open(`/${selectedSlug}?editSpots=1`, "_blank", "noopener,noreferrer");
  };

  const openEditQuizTab = () => {
    if (!selectedQuizSlug) return;
    window.open(`/${selectedQuizSlug}?editQuiz=1`, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <Head>
        <title>Dev tools — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main style={pageStyle}>
        <div style={innerStyle}>
          <h1 style={titleStyle}>開発ツール ハブ</h1>
          <p style={subStyle}>
            本番では表示されません（development のみ）。
          </p>

          <section style={cardStyle}>
            <h2 style={cardTitleStyle}>① 絵巻一発登録・R2アップロード</h2>
            <p style={cardDescStyle}>
              YAML・シーン・画像からメタデータ生成と R2 アップロードまで一括。
            </p>
            <Link href="/dev/upload-scroll">
              <a style={linkButtonStyle}>/dev/upload-scroll を開く</a>
            </Link>
          </section>

          <section style={cardStyle}>
            <h2 style={cardTitleStyle}>② ビューア上スポットバッジ編集</h2>
            <p style={cardDescStyle}>
              全作品から <code>?editSpots=1</code>{" "}
              付きビューアを開き、通常スポットのピン位置・領域・バッジ座標のみを調整します（保存は開発
              API 経由）。
            </p>
            <label
              htmlFor="dev-edit-spots-select"
              style={{ fontSize: "0.85rem", fontWeight: 600, display: "block" }}
            >
              作品を選択
            </label>
            <div style={slugRowStyle}>
              <select
                id="dev-edit-spots-select"
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                style={{ ...inputStyle, flex: "1 1 280px", cursor: "pointer" }}
                aria-label="スポット編集対象の作品を選択"
              >
                {scrolls.length === 0 ? (
                  <option value="">（作品がありません）</option>
                ) : (
                  scrolls.map((row) => (
                    <option key={row.slug} value={row.slug}>
                      {optionLabel(row)}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={openEditSpotsTab}
                disabled={!selectedSlug}
                style={{
                  ...externalLinkStyle,
                  border: "none",
                  cursor: selectedSlug ? "pointer" : "not-allowed",
                  opacity: selectedSlug ? 1 : 0.55,
                }}
              >
                {selectedSlug
                  ? `/${selectedSlug}?editSpots=1 を新しいタブで開く`
                  : "作品を選択してください"}
              </button>
            </div>
            {scrolls.length === 0 ? (
              <p style={{ ...cardDescStyle, marginBottom: 0 }}>
                メタデータを読み込めませんでした（scrolls が空です）。
              </p>
            ) : null}
          </section>

          <section style={cardStyle}>
            <h2 style={cardTitleStyle}>⑤ ビューア上クイズ枠編集</h2>
            <p style={cardDescStyle}>
              全作品から <code>?editQuiz=1</code>{" "}
              付きビューアを開き、クイズ対象枠（クイズスポット）の配置・リサイズ・設問紐付けのみを独立して調整します。
            </p>
            <label
              htmlFor="dev-edit-quiz-select"
              style={{ fontSize: "0.85rem", fontWeight: 600, display: "block" }}
            >
              作品を選択
            </label>
            <div style={slugRowStyle}>
              <select
                id="dev-edit-quiz-select"
                value={selectedQuizSlug}
                onChange={(e) => setSelectedQuizSlug(e.target.value)}
                style={{ ...inputStyle, flex: "1 1 280px", cursor: "pointer" }}
                aria-label="クイズ枠編集対象の作品を選択"
              >
                {scrolls.length === 0 ? (
                  <option value="">（作品がありません）</option>
                ) : (
                  scrolls.map((row) => (
                    <option key={row.slug} value={row.slug}>
                      {optionLabel(row)}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={openEditQuizTab}
                disabled={!selectedQuizSlug}
                style={{
                  ...externalLinkStyle,
                  background: "#6b21a8",
                  border: "none",
                  cursor: selectedQuizSlug ? "pointer" : "not-allowed",
                  opacity: selectedQuizSlug ? 1 : 0.55,
                }}
              >
                {selectedQuizSlug
                  ? `/${selectedQuizSlug}?editQuiz=1 を新しいタブで開く`
                  : "作品を選択してください"}
              </button>
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={cardTitleStyle}>③ 公開ポラロイドボード作成・管理</h2>
            <p style={cardDescStyle}>
              効果測定用の公開ボード（歌合お題・テーマボード）の新規作成と管理を行います。
            </p>
            <Link href="/dev/public-boards">
              <a style={linkButtonStyle}>/dev/public-boards を開く</a>
            </Link>
          </section>

          <section style={cardStyle}>
            <h2 style={cardTitleStyle}>④ クイズ作成・編集・定期更新</h2>
            <p style={cardDescStyle}>
              全作品のクイズを新規作成・設問編集し、公開ステータスと予約公開日時で差し替えを管理します。
            </p>
            <Link href="/dev/quizzes">
              <a style={linkButtonStyle}>/dev/quizzes を開く</a>
            </Link>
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
  const scrolls = emakiMetadataList.map((meta) => ({
    slug: meta.titleen,
    titleJa: meta.title || meta.titleja || meta.titleen,
    spotCount: countRegisteredSpots(meta),
  }));
  return { props: { scrolls } };
}