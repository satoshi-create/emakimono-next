import Link from "next/link";
import { boardAdminHref, itemCountFor } from "@/libs/dev/publicBoards/boardApi";
import { parseBoardMeta } from "@/libs/dev/publicBoards/boardMeta";
import { hubLabel } from "@/libs/dev/publicBoards/hubLabel";
import {
  cardStyle,
  cardTitleStyle,
  linkButtonStyle,
  listItemStyle,
  metaStyle,
} from "@/components/dev/publicBoards/publicBoardsStyles";

export function PublicBoardList({
  boards,
  loading,
  allHubs,
  reorderingId,
  deletingId,
  togglingId,
  onMoveBoard,
  onToggleVisibility,
  onDeleteBoard,
}) {
  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>作成済み公開ボード</h2>
      {loading ? (
        <p style={metaStyle}>読み込み中…</p>
      ) : boards.length === 0 ? (
        <p style={metaStyle}>まだボードがありません。</p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {boards.map((board, index) => {
            const meta = parseBoardMeta(board.description);
            const count = itemCountFor(board);
            const isBusy =
              Boolean(reorderingId) ||
              deletingId === board.id ||
              togglingId === board.id;
            return (
              <li key={board.id} style={listItemStyle}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          padding: "2px 7px",
                          borderRadius: "6px",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          background: "#eef2ff",
                          color: "#3730a3",
                          border: "1px solid #c7d2fe",
                        }}
                      >
                        #{index + 1}
                      </span>
                      <strong style={{ fontSize: "1rem" }}>
                        {board.title || "（無題）"}
                      </strong>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "999px",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          background:
                            board.visibility === "public" ? "#dcfce7" : "#f1f5f9",
                          color: board.visibility === "public" ? "#166534" : "#475569",
                          border: `1px solid ${
                            board.visibility === "public" ? "#86efac" : "#cbd5e1"
                          }`,
                        }}
                      >
                        {board.visibility === "public" ? "公開中" : "非公開（編集中）"}
                      </span>
                    </div>
                    {meta.odai?.prompt ? (
                      <div
                        style={{
                          marginTop: "0.4rem",
                          padding: "0.35rem 0.6rem",
                          background: "#fef3c7",
                          border: "1px solid #fcd34d",
                          borderRadius: "6px",
                          fontSize: "0.85rem",
                          color: "#92400e",
                          fontWeight: 600,
                        }}
                      >
                        📜 お題: {meta.odai.prompt}
                        {meta.odai.targetCount > 0
                          ? `（目標 ${count} / ${meta.odai.targetCount}枚）`
                          : ""}
                        {meta.odai.onePerUser ? " · 🔒 1人1枚限定" : ""}
                      </div>
                    ) : null}
                    {meta.cleanDescription ? (
                      <p style={{ ...metaStyle, marginTop: "0.5rem" }}>
                        {meta.cleanDescription}
                      </p>
                    ) : null}
                    {meta.relatedHubSlugs?.length > 0 ? (
                      <p style={{ ...metaStyle, marginTop: "0.35rem" }}>
                        関連ハブ:{" "}
                        {meta.relatedHubSlugs
                          .map((slug) => {
                            const hub = allHubs.find((h) => h.slug === slug);
                            return hub ? hubLabel(hub) : slug;
                          })
                          .join(" · ")}
                      </p>
                    ) : null}
                    <p style={metaStyle}>
                      アイテム数: {count} · ID: <code>{board.id}</code>
                    </p>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      flexShrink: 0,
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onMoveBoard(index, -1)}
                      disabled={index === 0 || isBusy}
                      title="優先順位を1つ上げる"
                      aria-label="優先順位を1つ上げる"
                      style={{
                        padding: "6px 9px",
                        background: "#f8fafc",
                        color: index === 0 ? "#94a3b8" : "#334155",
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        cursor: index === 0 || isBusy ? "not-allowed" : "pointer",
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveBoard(index, 1)}
                      disabled={index === boards.length - 1 || isBusy}
                      title="優先順位を1つ下げる"
                      aria-label="優先順位を1つ下げる"
                      style={{
                        padding: "6px 9px",
                        background: "#f8fafc",
                        color: index === boards.length - 1 ? "#94a3b8" : "#334155",
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        fontWeight: 700,
                        cursor:
                          index === boards.length - 1 || isBusy
                            ? "not-allowed"
                            : "pointer",
                      }}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleVisibility(board)}
                      disabled={togglingId === board.id || deletingId === board.id}
                      style={{
                        padding: "6px 10px",
                        background:
                          board.visibility === "public" ? "#fef3c7" : "#dbeafe",
                        color: board.visibility === "public" ? "#92400e" : "#1e40af",
                        border: `1px solid ${
                          board.visibility === "public" ? "#fcd34d" : "#93c5fd"
                        }`,
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {togglingId === board.id
                        ? "切替中…"
                        : board.visibility === "public"
                          ? "非公開にする"
                          : "再公開する"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBoard(board)}
                      disabled={deletingId === board.id || togglingId === board.id}
                      title="この公開ボードを完全削除"
                      aria-label="この公開ボードを完全削除"
                      style={{
                        padding: "6px 10px",
                        background: "#fee2e2",
                        color: "#b91c1c",
                        border: "1px solid #fecaca",
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {deletingId === board.id ? "削除中…" : "🗑️ 完全削除"}
                    </button>
                  </div>
                </div>
                <Link href={boardAdminHref(board.id)}>
                  <a style={linkButtonStyle}>管理者モードで開く</a>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}