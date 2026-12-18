// =============================================================================
// Cloudflare R2 配信設定（全作品 R2 配信）
// =============================================================================

/**
 * 配信キルスイッチ:
 * R2 配信を無効化する場合に false へ切り替える
 */
export const ENABLE_R2_DELIVERY = true;

/**
 * R2 未移行（旧CDN配信）の titleen ブラックリスト（完全一致）
 * ※ 部分一致（includes）は jigokusoushi が kusoushi に誤爆する原因になるため厳禁
 */
export const LEGACY_NON_R2_WORK_TITLES = new Set([]);

/**
 * @param {string | undefined | null} titleen
 * @returns {boolean}
 */
export function shouldUseR2Delivery(titleen) {
  if (!ENABLE_R2_DELIVERY) return false;
  if (titleen == null || titleen === "") return true;

  const normalized = String(titleen);
  if (LEGACY_NON_R2_WORK_TITLES.has(normalized)) return false;

  const slugUnderscore = normalized.replace(/-/g, "_");
  const slugHyphen = normalized.replace(/_/g, "-");
  if (
    slugUnderscore !== normalized &&
    LEGACY_NON_R2_WORK_TITLES.has(slugUnderscore)
  ) {
    return false;
  }
  if (
    slugHyphen !== normalized &&
    LEGACY_NON_R2_WORK_TITLES.has(slugHyphen)
  ) {
    return false;
  }

  return true;
}

/**
 * @deprecated 名前はカナリア時代のまま。`has(titleen)` は shouldUseR2Delivery と同義（cloudflareImageUrl 互換）
 */
export const R2_CANARY_WORK_TITLES = {
  has(key) {
    return shouldUseR2Delivery(key);
  },
};