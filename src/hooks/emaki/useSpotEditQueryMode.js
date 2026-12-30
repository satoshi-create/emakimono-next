import { useRouter } from "next/router";

/**
 * URL クエリからスポット／クイズ編集モードを解決（router.query + window フォールバック）。
 * 編集 UI ボタンの表示は AppContext.devToolsVisible で別制御（?editSpots=1 等の URL は従来どおり有効）。
 * @param {Record<string, string | string[] | undefined> | undefined} query
 */
export function resolveSpotEditQueryMode(query) {
  const isDev = process.env.NODE_ENV === "development";
  if (!isDev) {
    return {
      isSpotEditMode: false,
      isQuizEditMode: false,
      isEditSpotsMode: false,
    };
  }
  const fromWindow =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : null;
  const isSpotEditMode =
    query?.editSpots === "1" || fromWindow?.get("editSpots") === "1";
  const isQuizEditMode =
    query?.editQuiz === "1" || fromWindow?.get("editQuiz") === "1";
  return {
    isSpotEditMode,
    isQuizEditMode,
    isEditSpotsMode: isSpotEditMode || isQuizEditMode,
  };
}

/** Router 非依存（ポインタハンドラ等）の window のみ判定 */
export function isSpotEditQueryActiveFromWindow() {
  if (process.env.NODE_ENV !== "development") return false;
  if (typeof window === "undefined") return false;
  const p = new URLSearchParams(window.location.search);
  return p.get("editSpots") === "1" || p.get("editQuiz") === "1";
}

export function useSpotEditQueryMode() {
  const router = useRouter();
  return resolveSpotEditQueryMode(router.query);
}