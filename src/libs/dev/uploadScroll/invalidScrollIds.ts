/** Reserved / placeholder scroll_id values — must match scripts/scroll_checks/metadata_conventions.py */

export const INVALID_SCROLL_IDS = new Set([
  "scroll",
  "new-scroll-id",
  "test",
  "example",
  "demo",
  "sample",
  "tmp",
]);

export function normalizeScrollIdForGuard(scrollId: string): string {
  return (scrollId || "").trim().toLowerCase();
}

export function isReservedScrollId(scrollId: string): boolean {
  const norm = normalizeScrollIdForGuard(scrollId);
  return !norm || INVALID_SCROLL_IDS.has(norm);
}

export function scrollIdGuardMessage(scrollId: string): string | null {
  const trimmed = (scrollId || "").trim();
  if (!trimmed) {
    return "scroll_id を入力してください（仮IDのまま同期・アップロードはできません）";
  }
  if (isReservedScrollId(trimmed)) {
    return `scroll_id「${trimmed}」は仮ID・予約語です。実際の kebab-case ID（例: isanaemaki）を指定してください`;
  }
  return null;
}