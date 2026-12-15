import Head from "next/head";
import Link from "next/link";
import { SpotDashboardHeader } from "@/components/dev/spots/SpotDashboardHeader";
import { SpotEditorPanel } from "@/components/dev/spots/SpotEditorPanel";
import { SpotScrollSidebar } from "@/components/dev/spots/SpotScrollSidebar";
import { useDevSpots } from "@/hooks/dev/useDevSpots";

export default function DevSpotsPage() {
  const {
    works,
    filteredWorks,
    workTypes,
    summary,
    loading,
    error,
    saving,
    adding,
    deletingId,
    filters,
    selectedSlug,
    selectedWork,
    selectWork,
    drafts,
    dirty,
    updateDraftSpot,
    saveAll,
    newSpot,
    setNewSpotField,
    addSpot,
    deleteSpot,
    importSpotsJson,
  } = useDevSpots();

  return (
    <>
      <Head>
        <title>スポット作成・多言語管理 — Dev — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main className="min-h-screen bg-[#f4f6f9] px-4 py-6 font-sans text-slate-900">
        <div className="mx-auto max-w-[1440px]">
          <nav className="mb-4 flex flex-wrap items-center gap-4 text-sm">
            <Link href="/dev">
              <a className="font-medium text-blue-700 hover:underline">
                ← 開発ツール ハブへ戻る
              </a>
            </Link>
          </nav>

          <header className="mb-4">
            <h1 className="text-2xl font-bold text-slate-900">
              スポット作成・多言語管理（開発用）
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              development のみ。全作品のスポットを横断検索し、新規追加・削除・6言語の名称と解説を一括編集できます。
            </p>
          </header>

          <SpotDashboardHeader
            summary={summary}
            works={works}
            filters={filters}
            workTypes={workTypes}
            loading={loading}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
            <SpotScrollSidebar
              works={filteredWorks}
              selectedSlug={selectedSlug}
              onSelect={selectWork}
              loading={loading}
            />
            <SpotEditorPanel
              selectedWork={selectedWork}
              drafts={drafts}
              dirty={dirty}
              saving={saving}
              adding={adding}
              deletingId={deletingId}
              error={error}
              loading={loading}
              newSpot={newSpot}
              onChangeNewSpot={setNewSpotField}
              onUpdateDraft={updateDraftSpot}
              onAddSpot={addSpot}
              onSaveAll={saveAll}
              onDeleteSpot={deleteSpot}
              onImportSpotsJson={importSpotsJson}
            />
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
