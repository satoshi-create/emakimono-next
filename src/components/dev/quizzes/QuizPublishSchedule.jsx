import {
  cardStyle,
  cardTitleStyle,
  inputStyle,
  labelStyle,
  metaStyle,
} from "@/components/dev/quizzes/quizzesStyles";

const STATUS_OPTIONS = [
  { value: "draft", label: "下書き（非公開）" },
  { value: "published", label: "公開中" },
  { value: "scheduled", label: "予約公開" },
];

export function QuizPublishSchedule({ editor, onPatch }) {
  const showSchedule = editor.status === "scheduled";

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>公開ステータス・予約差し替え</h2>
      <p style={{ ...metaStyle, marginTop: 0 }}>
        定期差し替えは「予約公開」と公開日時（ISO 8601）で管理します。
      </p>

      <label htmlFor="dev-quiz-id" style={labelStyle}>
        クイズ ID
      </label>
      <input
        id="dev-quiz-id"
        value={editor.quizId}
        onChange={(e) => onPatch({ quizId: e.target.value })}
        style={inputStyle}
        disabled={!editor.isCustom}
        aria-describedby="dev-quiz-id-hint"
      />
      <p id="dev-quiz-id-hint" style={metaStyle}>
        {editor.isCustom
          ? "新規クイズは ID を編集できます（英数字・_- のみ）。"
          : "既存クイズの ID は変更できません。"}
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <div>
          <label htmlFor="dev-quiz-title-ja" style={labelStyle}>
            タイトル（日本語）
          </label>
          <input
            id="dev-quiz-title-ja"
            value={editor.titleJa}
            onChange={(e) => onPatch({ titleJa: e.target.value })}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="dev-quiz-title-en" style={labelStyle}>
            タイトル（英語）
          </label>
          <input
            id="dev-quiz-title-en"
            value={editor.titleEn}
            onChange={(e) => onPatch({ titleEn: e.target.value })}
            style={inputStyle}
          />
        </div>
      </div>

      <label htmlFor="dev-quiz-status" style={labelStyle}>
        公開ステータス
      </label>
      <select
        id="dev-quiz-status"
        value={editor.status}
        onChange={(e) => onPatch({ status: e.target.value })}
        style={inputStyle}
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {showSchedule ? (
        <>
          <label htmlFor="dev-quiz-publish-at" style={labelStyle}>
            公開日時（ローカル → ISO 保存）
          </label>
          <input
            id="dev-quiz-publish-at"
            type="datetime-local"
            value={editor.publishAtLocal}
            onChange={(e) => onPatch({ publishAtLocal: e.target.value })}
            style={inputStyle}
          />
        </>
      ) : null}
    </section>
  );
}