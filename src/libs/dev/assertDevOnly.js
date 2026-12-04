/** @typedef {import("next").NextApiResponse} NextApiResponse */

export const LOCALE_PARAM_RE = /^[a-z]{2}(-[A-Za-z0-9]+)?$/;

const SCROLL_SLUG_RE = /^[^\0/\\]+$/;

/**
 * @param {NextApiResponse} res
 * @returns {boolean}
 */
export function assertDevOnly(res) {
  if (process.env.NODE_ENV !== "development") {
    res.status(403).json({ error: "Development only" });
    return false;
  }
  return true;
}

/**
 * @param {unknown} locale
 * @returns {string | null}
 */
export function parseLocaleParam(locale) {
  if (typeof locale !== "string" || !LOCALE_PARAM_RE.test(locale)) {
    return null;
  }
  return locale;
}

/**
 * @param {unknown} slug titleen（ファイル名ベース）
 * @returns {string | null}
 */
export function parseScrollSlug(slug) {
  if (typeof slug !== "string" || !slug.trim()) return null;
  const s = slug.trim();
  if (s.includes("..") || s.includes("/") || s.includes("\\")) return null;
  if (!SCROLL_SLUG_RE.test(s)) return null;
  return s;
}