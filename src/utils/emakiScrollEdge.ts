/**
 * emakiScrollEdge
 *
 * 絵巻ビューアのスクロール端点判定と、先頭・末尾で強制表示するシーン index を解決する純粋関数群。
 * - LTR: scrollLeft 0 → maxScrollLeft（先頭 → 末尾）
 * - RTL: scrollLeft 0 → -maxScrollLeft（先頭 → 末尾）
 * - maxScrollLeft <= 0（コンテンツが画面内に収まる）場合は先頭かつ末尾として扱う
 */

export type EdgeScene = "start" | "end";

export type ResolveEdgeStateParams = {
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
  isLtr: boolean;
  threshold?: number;
};

export type EdgeState = {
  atStart: boolean;
  atEnd: boolean;
  maxScrollLeft: number;
};

export type EdgeSceneEntry = { cat?: string } | null | undefined;

const DEFAULT_EDGE_THRESHOLD = 20;

export function resolveEdgeState({
  scrollLeft,
  scrollWidth,
  clientWidth,
  isLtr,
  threshold = DEFAULT_EDGE_THRESHOLD,
}: ResolveEdgeStateParams): EdgeState {
  const safeScrollWidth = Number.isFinite(scrollWidth) ? scrollWidth : 0;
  const safeClientWidth = Number.isFinite(clientWidth) ? clientWidth : 0;
  const rawMaxScrollLeft = safeScrollWidth - safeClientWidth;
  const maxScrollLeft = rawMaxScrollLeft > 0 ? rawMaxScrollLeft : 0;

  // コンテンツが画面内に収まりスクロール不能な場合は先頭かつ末尾
  if (maxScrollLeft <= 0) {
    return { atStart: true, atEnd: true, maxScrollLeft: 0 };
  }

  const safeThreshold =
    Number.isFinite(threshold) && threshold > 0 ? threshold : 0;
  // 極端に小さい maxScrollLeft で atStart / atEnd が同時に立たないように半分で clamp
  const edgeMargin = Math.min(safeThreshold, maxScrollLeft / 2);
  const position = Number.isFinite(scrollLeft) ? scrollLeft : 0;

  if (isLtr) {
    return {
      atStart: position <= edgeMargin,
      atEnd: position >= maxScrollLeft - edgeMargin,
      maxScrollLeft,
    };
  }

  // RTL は標準で負値（右端 0 → 左端 -maxScrollLeft）。
  // 一部エンジンの正値表現も考慮し、絶対値と正値 max 付近の両方を先頭として扱う。
  const absPosition = Math.abs(position);
  return {
    atStart:
      absPosition <= edgeMargin ||
      position >= maxScrollLeft - edgeMargin,
    atEnd: absPosition >= maxScrollLeft - edgeMargin,
    maxScrollLeft,
  };
}

/**
 * 端点で強制表示する有効な画像シーン（cat === "image"）の index を返す。
 * 該当が無い場合は先頭なら 0、末尾なら最終 index にフォールバックし、空配列は -1。
 */
export function resolveEdgeSceneIndex(
  emakis: ReadonlyArray<EdgeSceneEntry> | null | undefined,
  edge: EdgeScene
): number {
  const list = emakis ?? [];
  const len = list.length;
  if (len <= 0) return -1;

  if (edge === "start") {
    for (let i = 0; i < len; i += 1) {
      if (list[i]?.cat === "image") return i;
    }
    return 0;
  }

  for (let i = len - 1; i >= 0; i -= 1) {
    if (list[i]?.cat === "image") return i;
  }
  return len - 1;
}
