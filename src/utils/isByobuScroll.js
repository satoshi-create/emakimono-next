/**
 * 屏風作品（typeen === "byobu"）判定。
 *
 * 屏風は 1段 = 複数扇のスライスで構成され、絵巻（emaki）と鑑賞 UI が異なる。
 * 段タイトルバー（OverlayEkotoba の黒帯）非表示・名所スポットピン表示の分岐に使う。
 * 既存絵巻へのリグレッションを避けるため、判定は typeen の完全一致のみとする。
 *
 * @param {{ typeen?: string } | null | undefined} data
 * @returns {boolean}
 */
export function isByobuScroll(data) {
  return data?.typeen === "byobu";
}

/** 鳥瞰図（typeen === "birdseye"） */
export function isBirdseyeScroll(data) {
  return data?.typeen === "birdseye";
}

function hasSpotEntries(value) {
  return (
    Array.isArray(value) &&
    value.some((spot) => spot && typeof spot === "object")
  );
}

/**
 * 作品にスポットが 1 件以上登録されているか。
 * 屏風・鳥瞰図以外の汎用作品でも、`spots`（パノラマ用）または
 * `emakis[].spots` / `panels[].spots` にスポットがあれば見どころガイドを有効化する。
 *
 * @param {any} data
 * @returns {boolean}
 */
export function hasScrollSpots(data) {
  if (!data || typeof data !== "object") return false;
  if (hasSpotEntries(data.spots)) return true;
  if (
    Array.isArray(data.emakis) &&
    data.emakis.some((slice) => hasSpotEntries(slice?.spots))
  ) {
    return true;
  }
  if (
    Array.isArray(data.panels) &&
    data.panels.some((panel) => hasSpotEntries(panel?.spots))
  ) {
    return true;
  }
  return false;
}

/**
 * スポットバッジ式コメントバー（屏風・鳥瞰図・スポット登録済みの汎用作品）。
 * 物理レイアウト（屏風スライス寸法等）は isByobuScroll のまま分離する。
 */
export function isSpotGuideScroll(data) {
  return (
    isByobuScroll(data) || isBirdseyeScroll(data) || hasScrollSpots(data)
  );
}

export default isByobuScroll;
