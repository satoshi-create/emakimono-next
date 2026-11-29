import {
  cardStyle,
  cardTitleStyle,
  metaStyle,
  secondaryLinkStyle,
  listItemStyle,
} from "@/components/dev/quizzes/quizzesStyles";
import { resolveQuizStatus } from "@/libs/quiz/mergeQuizDefinitions";

function statusLabel(quiz) {
  const status = resolveQuizStatus(quiz);
  if (status === "draft") return "下書き";
  if (status === "scheduled") return "予約";
  return "公開";
}

export function QuizCatalogList({ quizzes, loading, activeQuizId, onSelect }) {
  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>クイズ一覧</h2>
      {loading ? (
        <p style={metaStyle}>読み込み中…</p>
      ) : quizzes.length === 0 ? (
        <p style={metaStyle}>登録済みクイズがありません。</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {quizzes.map((quiz) => (
            <li key={quiz.id} style={listItemStyle}>
              <button
                type="button"
                onClick={() => onSelect(quiz.id)}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  textAlign: "left",
                  font: "inherit",
                }}
              >
                <span
                  style={{
                    ...secondaryLinkStyle,
                    fontWeight: activeQuizId === quiz.id ? 700 : 500,
                  }}
                >
                  {quiz.titleJa || quiz.id}
                </span>
              </button>
              <p style={metaStyle}>
                {quiz.id} · {quiz.titleen} · [{statusLabel(quiz)}]
                {quiz.publishAt ? ` · ${quiz.publishAt}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}