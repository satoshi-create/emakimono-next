import { useEffect, useState } from "react";
import {
  cardStyle,
  cardTitleStyle,
  inputStyle,
  labelStyle,
  linkButtonStyle,
  questionCardStyle,
  smallButtonStyle,
  textareaStyle,
  dangerButtonStyle,
  metaStyle,
} from "@/components/dev/quizzes/quizzesStyles";
import { emptyChoice } from "@/libs/dev/quizzes/quizDevForm";

const DEBUG_QUIZ_COORD = false;
function logDebug(tag, ...args) {
  if (!DEBUG_QUIZ_COORD) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

function ChoiceRow({
  groupName,
  choice,
  choiceIndex,
  correctIndex,
  onChange,
  onCorrect,
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "auto 1fr 1fr",
        gap: "0.5rem",
        alignItems: "center",
        marginBottom: "0.45rem",
      }}
    >
      <label style={{ fontSize: "0.82rem", display: "flex", gap: "0.35rem" }}>
        <input
          type="radio"
          name={groupName}
          checked={correctIndex === choiceIndex}
          onChange={() => onCorrect(choiceIndex)}
        />
        正解
      </label>
      <input
        placeholder={`選択肢 ${choice.id}（日本語）`}
        value={choice.labelJa}
        onChange={(e) => onChange({ labelJa: e.target.value })}
        style={{ ...inputStyle, marginBottom: 0 }}
      />
      <input
        placeholder={`Choice ${choice.id} (EN)`}
        value={choice.labelEn}
        onChange={(e) => onChange({ labelEn: e.target.value })}
        style={{ ...inputStyle, marginBottom: 0 }}
      />
    </div>
  );
}

function QuestionBlock({
  question,
  index,
  total,
  onPatch,
  onRemove,
  onMove,
}) {
  useEffect(() => {
    if (!question?.target) return;
    logDebug("QUIZ_COORD_SAVE", {
      questionId: question.id,
      normalizedOrSavedTarget: question.target,
      source: "QuizQuestionEditor.hydrate",
    });
  }, [
    question.id,
    question.target?.x,
    question.target?.y,
    question.target?.w,
    question.target?.h,
    question.target?.scale,
  ]);

  const patchQuestionWithLog = (patch) => {
    if (patch?.target) {
      logDebug("QUIZ_COORD_SAVE", {
        questionId: question.id,
        normalizedOrSavedTarget: patch.target,
        source: "QuizQuestionEditor.onPatch",
      });
    }
    onPatch(patch);
  };

  const patchChoice = (ci, patch) => {
    const choices = question.choices.map((c, i) =>
      i === ci ? { ...c, ...patch } : c,
    );
    patchQuestionWithLog({ choices });
  };

  const addChoice = () => {
    patchQuestionWithLog({
      choices: [...question.choices, emptyChoice(question.choices.length)],
    });
  };

  const removeChoice = (ci) => {
    if (question.choices.length <= 2) return;
    const choices = question.choices.filter((_, i) => i !== ci);
    let correctIndex = question.correctIndex;
    if (correctIndex === ci) correctIndex = 0;
    else if (correctIndex > ci) correctIndex -= 1;
    patchQuestionWithLog({ choices, correctIndex });
  };

  return (
    <article style={questionCardStyle}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          alignItems: "center",
          marginBottom: "0.65rem",
        }}
      >
        <strong style={{ fontSize: "0.95rem" }}>
          設問 {index + 1}（{question.id}）
        </strong>
        <span style={{ flex: 1 }} />
        <button
          type="button"
          style={smallButtonStyle}
          disabled={index === 0}
          onClick={() => onMove(-1)}
        >
          ↑
        </button>
        <button
          type="button"
          style={smallButtonStyle}
          disabled={index >= total - 1}
          onClick={() => onMove(1)}
        >
          ↓
        </button>
        <button
          type="button"
          style={{ ...dangerButtonStyle, padding: "6px 10px", fontSize: "0.8rem" }}
          onClick={onRemove}
        >
          削除
        </button>
      </div>

      <label style={labelStyle}>問題文（日本語）</label>
      <textarea
        value={question.promptJa}
        onChange={(e) => patchQuestionWithLog({ promptJa: e.target.value })}
        style={textareaStyle}
      />
      <label style={labelStyle}>Prompt (English)</label>
      <textarea
        value={question.promptEn}
        onChange={(e) => patchQuestionWithLog({ promptEn: e.target.value })}
        style={textareaStyle}
      />

      <p style={{ ...metaStyle, fontWeight: 600 }}>選択肢</p>
      {question.choices.map((choice, ci) => (
        <div key={`${question.id}-${choice.id}-${ci}`}>
          <ChoiceRow
            groupName={`correct-${question.id}`}
            choice={choice}
            choiceIndex={ci}
            correctIndex={question.correctIndex}
            onChange={(patch) => patchChoice(ci, patch)}
            onCorrect={(idx) => patchQuestionWithLog({ correctIndex: idx })}
          />
          {question.choices.length > 2 ? (
            <button
              type="button"
              style={{ ...smallButtonStyle, marginBottom: "0.5rem" }}
              onClick={() => removeChoice(ci)}
            >
              選択肢を削除
            </button>
          ) : null}
        </div>
      ))}
      <button type="button" style={smallButtonStyle} onClick={addChoice}>
        選択肢を追加
      </button>

      <label style={{ ...labelStyle, marginTop: "0.75rem" }}>解説（日本語）</label>
      <textarea
        value={question.explanationJa}
        onChange={(e) => patchQuestionWithLog({ explanationJa: e.target.value })}
        style={textareaStyle}
      />
      <label style={labelStyle}>Explanation (English)</label>
      <textarea
        value={question.explanationEn}
        onChange={(e) => patchQuestionWithLog({ explanationEn: e.target.value })}
        style={textareaStyle}
      />

      {question.target ? (
        <p style={metaStyle}>
          枠座標（target）: x={question.target.x}, y={question.target.y}, w=
          {question.target.w}, h={question.target.h}
        </p>
      ) : (
        <p style={metaStyle}>
          枠座標はビューアの editSpots で保存できます。
        </p>
      )}
    </article>
  );
}

export function QuizQuestionEditor({
  questions,
  onAddQuestion,
  onPatchQuestion,
  onRemoveQuestion,
  onMoveQuestion,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const count = questions.length;

  return (
    <section style={cardStyle}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        style={{
          display: "flex",
          width: "100%",
          alignItems: "center",
          gap: "0.75rem",
          padding: 0,
          border: "none",
          background: "transparent",
          cursor: "pointer",
          textAlign: "left",
          marginBottom: isOpen ? "0.65rem" : 0,
        }}
      >
        <h2 style={{ ...cardTitleStyle, margin: 0, flex: 1 }}>
          ③ 設問エディタ（手入力）〔全{count}問〕 — クリックして{isOpen ? "閉じる" : "開く"}
        </h2>
        <span style={{ ...metaStyle, fontWeight: 600 }} aria-hidden="true">
          {isOpen ? "▲" : "▼"}
        </span>
      </button>

      {isOpen ? (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "0.65rem",
            }}
          >
            <button type="button" style={linkButtonStyle} onClick={onAddQuestion}>
              設問を追加
            </button>
          </div>

          {questions.length === 0 ? (
            <p style={metaStyle}>
              設問がありません。「設問を追加」または上の JSON エディタから取り込んでください。
            </p>
          ) : (
            questions.map((q, i) => (
              <QuestionBlock
                key={q.id || `q-${i}`}
                question={q}
                index={i}
                total={questions.length}
                onPatch={(patch) => onPatchQuestion(i, patch)}
                onRemove={() => onRemoveQuestion(i)}
                onMove={(dir) => onMoveQuestion(i, dir)}
              />
            ))
          )}
        </>
      ) : null}
    </section>
  );
}