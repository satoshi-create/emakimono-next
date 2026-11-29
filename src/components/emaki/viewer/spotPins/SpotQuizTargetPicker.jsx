/**
 * SpotQuizTargetPicker — クイズ枠編集モード用の設問選択ポップアップ。
 */
import { useEffect, useRef } from "react";
import { useTranslation } from "next-i18next";

/**
 * @param {object} props
 * @param {number} props.x
 * @param {number} props.y
 * @param {number} props.invZoom
 * @param {Array<{ id: string, order?: number, jumpLabelJa?: string, target?: object }>} props.quizQuestions
 * @param {Set<string>} props.placedQuestionIds — 配置済み questionId
 * @param {(payload: { questionId: string, name: string }) => void} props.onConfirm
 * @param {() => void} props.onCancel
 */
export default function SpotQuizTargetPicker({
  x,
  y,
  invZoom,
  quizQuestions = [],
  placedQuestionIds,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation("common");
  const listRef = useRef(null);

  useEffect(() => {
    listRef.current?.focus();
  }, []);

  const shellStyle = {
    position: "absolute",
    left: `${x}%`,
    top: `${y}%`,
    transform: `translate(10px, 10px) scale(${invZoom})`,
    transformOrigin: "0 0",
    zIndex: 200,
    pointerEvents: "auto",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    padding: "8px 10px",
    minWidth: 220,
    maxWidth: 280,
    background: "rgb(20 20 20 / 0.96)",
    color: "#fff",
    fontSize: 12,
    borderRadius: 8,
    boxShadow: "0 4px 16px rgb(0 0 0 / 0.4)",
    border: "1px solid #666",
  };

  const questionLabel = (q) => {
    const order = q.order ?? "";
    const label = q.jumpLabelJa || q.id;
    return `Q${order} · ${label}`;
  };

  return (
    <div
      role="dialog"
      aria-label={t("viewer.spotEditDev.quizPickerAria")}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={shellStyle}
    >
      <div style={{ fontSize: 11, color: "#aaa", marginBottom: 2 }}>
        {t("viewer.spotEditDev.quizPickerHint")}
      </div>
      <ul
        ref={listRef}
        tabIndex={-1}
        style={{
          margin: 0,
          padding: 0,
          listStyle: "none",
          maxHeight: 240,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        {quizQuestions.map((q) => {
          const placed = placedQuestionIds?.has(q.id);
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() =>
                  onConfirm({
                    questionId: q.id,
                    name: `【Q${q.order ?? ""}】${q.jumpLabelJa || q.id}`,
                  })
                }
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "5px 6px",
                  borderRadius: 4,
                  border: "1px solid #444",
                  background: "#2a2a2a",
                  color: "#fff",
                  cursor: "pointer",
                  fontSize: 12,
                  lineHeight: 1.35,
                }}
              >
                <span style={{ fontWeight: 600 }}>{questionLabel(q)}</span>
                <span
                  style={{
                    display: "inline-block",
                    marginLeft: 6,
                    fontSize: 10,
                    color: placed ? "#9cf" : "#888",
                  }}
                >
                  {placed
                    ? t("viewer.spotEditDev.quizPlaced")
                    : t("viewer.spotEditDev.quizUnplaced")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={onCancel}
        style={{
          padding: "4px 8px",
          background: "transparent",
          color: "#aaa",
          border: "1px solid #555",
          borderRadius: 6,
          cursor: "pointer",
        }}
      >
        {t("viewer.spotEditDev.cancel")}
      </button>
    </div>
  );
}