import Head from "next/head";
import Link from "next/link";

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

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
  gap: "1.25rem",
  alignItems: "stretch",
};

const cardStyle = {
  background: "#fff",
  border: "1px solid #e2e6ec",
  borderRadius: "12px",
  padding: "1.25rem 1.35rem",
  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
};

const titleStyle = {
  fontSize: "1.75rem",
  fontWeight: 700,
  margin: "0 0 0.5rem 0",
};

const subStyle = {
  fontSize: "0.875rem",
  color: "#5a5a5a",
  margin: "0 0 1.5rem 0",
};

const cardTitleStyle = {
  fontSize: "1.05rem",
  fontWeight: 600,
  margin: "0 0 0.5rem 0",
};

const cardDescStyle = {
  fontSize: "0.875rem",
  color: "#555",
  margin: "0 0 0.875rem 0",
  lineHeight: 1.625,
};

const linkButtonStyle = {
  display: "inline-block",
  padding: "0.625rem 18px",
  background: "#1e40af",
  color: "#fff",
  borderRadius: "8px",
  textDecoration: "none",
  fontSize: "0.875rem",
  fontWeight: 500,
};

const externalLinkStyle = linkButtonStyle;

export default function DevHubPage() {
  return (
    <>
      <Head>
        <title>Dev tools — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main style={pageStyle}>
        <div style={innerStyle}>
          <h1 style={titleStyle}>開発ツール ハブ</h1>
          <p style={subStyle}>本番では表示されません（development のみ）。</p>

          <div style={gridStyle}>
            <section style={cardStyle}>
              <div>
                <h2 style={cardTitleStyle}>① 絵巻一発登録・R2アップロード</h2>
                <p style={cardDescStyle}>
                  YAML・シーン・画像からメタデータ生成と R2 アップロードまで一括。
                </p>
              </div>
              <div>
                <Link href="/dev/upload-scroll">
                  <a style={linkButtonStyle}>/dev/upload-scroll を開く</a>
                </Link>
              </div>
            </section>

            <section style={cardStyle}>
              <div>
                <h2 style={cardTitleStyle}>③ 公開ポラロイドボード作成・管理</h2>
                <p style={cardDescStyle}>
                  効果測定用の公開ボード（歌合お題・テーマボード）の新規作成と管理を行います。
                </p>
              </div>
              <div>
                <Link href="/dev/public-boards">
                  <a style={externalLinkStyle}>/dev/public-boards を開く</a>
                </Link>
              </div>
            </section>

            <section style={cardStyle}>
              <div>
                <h2 style={cardTitleStyle}>④ クイズ作成・編集・定期更新</h2>
                <p style={cardDescStyle}>
                  全作品のクイズを新規作成・設問編集し、公開ステータスと予約公開日時で差し替えを管理します。
                </p>
              </div>
              <div>
                <Link href="/dev/quizzes">
                  <a style={linkButtonStyle}>/dev/quizzes を開く</a>
                </Link>
              </div>
            </section>

            <section style={cardStyle}>
              <div>
                <h2 style={cardTitleStyle}>
                  ⑥ 多言語プレビュー＆翻訳カバレッジ確認
                </h2>
                <p style={cardDescStyle}>
                  簡体字（zh-Hans）のタイトル・概要・スポット名の登録状況と辞書一覧を確認します。
                </p>
              </div>
              <div>
                <Link href="/dev/i18n">
                  <a style={linkButtonStyle}>
                    /dev/i18n（全作品カバレッジ・辞書一覧）を開く
                  </a>
                </Link>
              </div>
            </section>

            <section style={cardStyle}>
              <div>
                <h2 style={cardTitleStyle}>⑦ スポット作成・多言語管理</h2>
                <p style={cardDescStyle}>
                  全作品のスポットを横断検索・新規追加・削除し、6言語の名称と解説を一括編集します。
                </p>
              </div>
              <div>
                <Link href="/dev/spots">
                  <a style={linkButtonStyle}>/dev/spots を開く</a>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

export async function getServerSideProps() {
  if (process.env.NODE_ENV !== "development") {
    return { notFound: true };
  }
  return { props: {} };
}