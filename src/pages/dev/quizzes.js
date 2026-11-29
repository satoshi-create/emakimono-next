import Head from "next/head";
import Link from "next/link";
// import { QuizCatalogList } from "@/components/dev/quizzes/QuizCatalogList";
// import { QuizPublishSchedule } from "@/components/dev/quizzes/QuizPublishSchedule";
import { QuizJsonPasteEditor } from "@/components/dev/quizzes/QuizJsonPasteEditor";
import { QuizQuestionEditor } from "@/components/dev/quizzes/QuizQuestionEditor";
import { QuizScrollSelect } from "@/components/dev/quizzes/QuizScrollSelect";
import {
  wideInnerStyle,
  navRowStyle,
  pageStyle,
  secondaryLinkStyle,
  subStyle,
  titleStyle,
  errorStyle,
  metaStyle,
  rowStyle,
  linkButtonStyle,
  dangerButtonStyle,
} from "@/components/dev/quizzes/quizzesStyles";
import { useDevQuizzes } from "@/hooks/dev/useDevQuizzes";
import { QuizAnalyticsPanel } from "@/components/dev/quizzes/QuizAnalyticsPanel";
import { useState } from "react";

/** 一覧・公開スケジュール UI は一時非表示（保存ロジックは editor 経由で維持） */
const SHOW_QUIZ_CATALOG_AND_SCHEDULE = false;

const hubTabStyle = (active) => ({
  padding: "8px 14px",
  borderRadius: "8px",
  border: active ? "2px solid #2d6a4f" : "1px solid #c8ccd4",
  background: active ? "#e8f5ef" : "#f4f6f8",
  fontWeight: active ? 700 : 500,
  cursor: "pointer",
  fontSize: "0.9rem",
});

export default function DevQuizzesPage({ scrolls = [] }) {
  const [hubTab, setHubTab] = useState("edit");
  const {
    saving,
    deleting,
    error,
    message,
    selectedScrollSlug,
    scrollQuizStatusBySlug,
    editor,
    dirty,
    handleScrollChange,
    handleStartNewQuiz,
    patchQuestion,
    addQuestion,
    removeQuestion,
    moveQuestion,
    handleSave,
    handleDelete,
    handleJsonPasteApply,
    handleJsonPasteValidateAndSave,
    handleQuickStatusSave,
    hasQuizForSelection,
    loadQuizById,
    patchEditor,
  } = useDevQuizzes(scrolls);

  const editSpotsHref = selectedScrollSlug
    ? `/${selectedScrollSlug}?editSpots=1`
    : null;

  return (
    <>
      <Head>
        <title>クイズ作成・編集 — Dev — emakimono</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <main style={pageStyle}>
        <div style={wideInnerStyle}>
          <nav style={navRowStyle}>
            <Link href="/dev">
              <a style={secondaryLinkStyle}>← 開発ツール ハブへ戻る</a>
            </Link>
          </nav>

          <h1 style={titleStyle}>クイズ作成・編集・定期更新</h1>
          <p style={subStyle}>
            development のみ。作品単位で設問編集と公開スケジュールを管理します。
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "1.25rem",
            }}
            role="tablist"
            aria-label="クイズハブ"
          >
            <button
              type="button"
              role="tab"
              aria-selected={hubTab === "edit"}
              style={hubTabStyle(hubTab === "edit")}
              onClick={() => setHubTab("edit")}
            >
              クイズ作成・編集
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={hubTab === "analytics"}
              style={hubTabStyle(hubTab === "analytics")}
              onClick={() => setHubTab("analytics")}
            >
              統計・アナリティクス
            </button>
          </div>

          {error ? <p style={errorStyle}>{error}</p> : null}
          {message ? (
            <p style={{ ...metaStyle, color: "#2d6a4f", fontWeight: 600 }}>
              {message}
            </p>
          ) : null}
          {dirty ? (
            <p style={metaStyle}>未保存の変更があります。</p>
          ) : null}

          {hubTab === "analytics" ? (
            <QuizAnalyticsPanel
              onEditQuiz={(quizId) => {
                setHubTab("edit");
                loadQuizById(quizId);
              }}
            />
          ) : (
            <>
              <QuizScrollSelect
                scrolls={scrolls}
                scrollQuizStatusBySlug={scrollQuizStatusBySlug}
                selectedScrollSlug={selectedScrollSlug}
                onScrollChange={handleScrollChange}
                onStartNewQuiz={handleStartNewQuiz}
                editSpotsHref={editSpotsHref}
                status={editor.status}
                publishAtLocal={editor.publishAtLocal}
                onStatusPatch={patchEditor}
                onQuickStatusSave={handleQuickStatusSave}
                statusSaving={saving}
                hasQuizForSelection={hasQuizForSelection}
              />

              {SHOW_QUIZ_CATALOG_AND_SCHEDULE ? (
                <>
                  {/* <QuizCatalogList
                    quizzes={quizzes}
                    loading={loading}
                    activeQuizId={editor.quizId}
                    onSelect={loadQuizById}
                  />
                  <QuizPublishSchedule editor={editor} onPatch={patchEditor} /> */}
                </>
              ) : null}

              <QuizJsonPasteEditor
                editor={editor}
                selectedScrollSlug={selectedScrollSlug}
                saving={saving}
                onApplyToForm={handleJsonPasteApply}
                onValidateAndSave={handleJsonPasteValidateAndSave}
              />

              <QuizQuestionEditor
                questions={editor.questions}
                onAddQuestion={addQuestion}
                onPatchQuestion={patchQuestion}
                onRemoveQuestion={removeQuestion}
                onMoveQuestion={moveQuestion}
              />

              <div style={rowStyle}>
                <button
                  type="button"
                  style={linkButtonStyle}
                  disabled={saving}
                  onClick={handleSave}
                >
                  {saving ? "保存中…" : "保存する"}
                </button>
                <button
                  type="button"
                  style={dangerButtonStyle}
                  disabled={deleting || !editor.quizId}
                  onClick={handleDelete}
                >
                  {deleting ? "削除中…" : "管理 JSON を削除"}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}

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