const adminKey = process.env.NEXT_PUBLIC_BOARD_ADMIN_KEY || "";

export function boardAdminHref(boardId) {
  const base = `/board?room=${encodeURIComponent(boardId)}`;
  if (!adminKey) return base;
  return `${base}&admin=${encodeURIComponent(adminKey)}`;
}

export function normalizeBoards(payload) {
  const raw = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.boards)
      ? payload.boards
      : [];
  return raw.filter((b) => b && b.id);
}

export function itemCountFor(board) {
  if (typeof board.itemCount === "number") return board.itemCount;
  if (typeof board.itemsCount === "number") return board.itemsCount;
  if (Array.isArray(board.items)) return board.items.length;
  return 0;
}

export function apiHeaders(json = true) {
  const headers = {};
  if (json) headers["Content-Type"] = "application/json";
  if (adminKey) headers["x-board-admin-key"] = adminKey;
  return headers;
}