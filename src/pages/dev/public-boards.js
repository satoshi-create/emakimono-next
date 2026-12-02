import Head from "next/head";
import Link from "next/link";
import { PublicBoardCreateForm } from "@/components/dev/publicBoards/PublicBoardCreateForm";
import { PublicBoardList } from "@/components/dev/publicBoards/PublicBoardList";
import {
  innerStyle,
  navRowStyle,
  pageStyle,
  secondaryLinkStyle,
  subStyle,
  titleStyle,
} from "@/components/dev/publicBoards/publicBoardsStyles";
import { useDevPublicBoards } from "@/hooks/dev/useDevPublicBoards";

export default function DevPublicBoardsPage() {
  const {
    allHubs,
    boards,
    loading,
    error,
    submitting,
    deletingId,
    togglingId,
    reorderingId,
    createForm,
    handleSubmit,
    handleMoveBoard,
    handleToggleVisibility,
    handleDeleteBoard,
  } = useDevPublicBoards();

  return (
    <>
      <Head>
        <title>公開ボード作成 — Dev — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main style={pageStyle}>
        <div style={innerStyle}>
          <nav style={navRowStyle}>
            <Link href="/dev">
              <a style={secondaryLinkStyle}>← 開発ツール ハブへ戻る</a>
            </Link>
            <Link href="/board/public">
              <a style={secondaryLinkStyle}>一般向け公開ボード一覧を確認 ↗</a>
            </Link>
          </nav>

          <h1 style={titleStyle}>公開ポラロイドボード（開発用）</h1>
          <p style={subStyle}>
            development のみ。公開ボードを作成し、管理者モードで初期配置できます。
          </p>

          <PublicBoardCreateForm
            error={error}
            submitting={submitting}
            allHubs={allHubs}
            createForm={createForm}
            onSubmit={handleSubmit}
          />

          <PublicBoardList
            boards={boards}
            loading={loading}
            allHubs={allHubs}
            reorderingId={reorderingId}
            deletingId={deletingId}
            togglingId={togglingId}
            onMoveBoard={handleMoveBoard}
            onToggleVisibility={handleToggleVisibility}
            onDeleteBoard={handleDeleteBoard}
          />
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