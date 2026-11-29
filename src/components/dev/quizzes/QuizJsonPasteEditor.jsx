import { useCallback, useState } from "react";
import { buildQuizJsonExport } from "@/libs/dev/quizzes/quizDevForm";
import {
  cardStyle,
  cardTitleStyle,
  errorStyle,
  linkButtonStyle,
  metaStyle,
  smallButtonStyle,
  textareaStyle,
} from "@/components/dev/quizzes/quizzesStyles";

export function QuizJsonPasteEditor({
  editor,
  selectedScrollSlug,
  saving,
  onApplyToForm,
  onValidateAndSave,
}) {
  const [pasteText, setPasteText] = useState("");
  const [localMessage, setLocalMessage] = useState("");
  const [localError, setLocalError] = useState("");

  const handleCopyCurrent = useCallback(async () => {
    setLocalError("");
    setLocalMessage("");
    const text =
      editor.questions?.length > 0
        ? buildQuizJsonExport(editor)
        : JSON.stringify(
            {
              id: editor.quizId || `${selectedScrollSlug || "slug"}-quiz`,
              titleen: editor.titleen || selectedScrollSlug || "",
              titleJa: editor.titleJa || "",
              status: editor.status || "draft",
              questions: [
                {
                  id: "q1",
                  order: 1,
                  promptJa: "（問題文）",
                  promptEn: "(Prompt)",
                  choices: [
                    { id: "A", labelJa: "選択肢A", labelEn: "Choice A" },
                    { id: "B", labelJa: "選択肢B", labelEn: "Choice B" },
                  ],
                  correctIndex: 0,
                  explanationJa: "",
                  explanationEn: "",
                },
              ],
            },
            null,
            2,
          );
    try {
      await navigator.clipboard.writeText(text);
      setLocalMessage("現在のクイズ JSON をクリップボードにコピーしました。");
    } catch {
      setPasteText(text);
      setLocalMessage("コピーできないため、下のテキスト欄に JSON を展開しました。");
    }
  }, [editor, selectedScrollSlug]);

  const handleApply = () => {
    setLocalError("");
    setLocalMessage("");
    const result = onApplyToForm(pasteText);
    const ok = result?.ok ?? result === true;
    if (!ok) {
      const err =
        (typeof result === "object" && result?.error) ||
        "JSON の検証に失敗しました（詳細はページ上部のエラーも確認してください）";
      setLocalError(err);
      return;
    }
    setLocalMessage("フォームに反映しました。必要なら下の手入力エディタで確認してください。");
  };

  const handleSave = async () => {
    setLocalError("");
    setLocalMessage("");
    const result = await onValidateAndSave(pasteText);
    const ok = result?.ok ?? result === true;
    if (!ok) {
      const err =
        (typeof result === "object" && result?.error) ||
        "JSON の検証または保存に失敗しました";
      setLocalError(err);
      return;
    }
    setLocalMessage("JSON を検証して保存しました。");
  };

  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>② 設問エディタ（JSON）</h2>
      <p style={{ ...metaStyle, marginTop: 0 }}>
        AI 等で作成したクイズ定義 JSON を貼り付け、検証後にフォームへ反映するか、そのまま保存できます。
        選択中の作品: <strong>{selectedScrollSlug || "（未選択）"}</strong>
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.65rem" }}>
        <button type="button" style={smallButtonStyle} onClick={handleCopyCurrent}>
          現在のクイズ JSON をコピー
        </button>
      </div>

      <label htmlFor="dev-quiz-json-paste" style={{ display: "block", fontSize: "0.85rem", marginBottom: "0.35rem" }}>
        貼り付け用 JSON（questions 配列を含むクイズオブジェクト）
      </label>
      <textarea
        id="dev-quiz-json-paste"
        value={pasteText}
        onChange={(e) => setPasteText(e.target.value)}
        placeholder='{ "questions": [ ... ] }'
        style={{ ...textareaStyle, minHeight: "220px", fontFamily: "monospace", fontSize: "0.82rem" }}
      />

      {localError ? <p style={errorStyle}>{localError}</p> : null}
      {localMessage ? (
        <p style={{ ...metaStyle, color: "#2d6a4f", fontWeight: 600 }}>{localMessage}</p>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginTop: "0.75rem" }}>
        <button type="button" style={smallButtonStyle} disabled={saving} onClick={handleApply}>
          JSON を検証してフォームに反映
        </button>
        <button
          type="button"
          style={linkButtonStyle}
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? "保存中…" : "JSON を検証して保存"}
        </button>
      </div>
    </section>
  );
}