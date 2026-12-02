/**
 * 画像配信 URL（Cloudflare R2 一本化）。
 * 関数名は既存呼び出し互換のため cloudinary プレフィックスを維持する。
 *
 * `src` はキャッシュ形式（naming-convention.md）:
 *   - 推奨: `v{version}/emakimono/{public_id}.jpg`
 *   - 旧: `emakimono/{public_id}.jpg`
 */
export const R2_UPLOAD_BASE = "https://assets.emakimono.com";

const CLOUDINARY_HOST = "res.cloudinary.com";

function resolveWorkTitleEn(publicId, options = {}) {
  if (options?.workTitleEn) {
    return String(options.workTitleEn);
  }
  const normalized = String(publicId || "").replace(/^v\d+\//, "");
  const match = normalized.match(/^(?:emakimono\/)?([^/_]+?)__/);
  return match ? match[1] : null;
}

function isWorkInLocalPreviewList(workTitleEn) {
  const raw =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_LOCAL_PREVIEW_SCROLLS
      : "";
  if (!raw || !workTitleEn) return false;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .includes(workTitleEn);
}

function shouldUseLocalDelivery(publicId, options = {}) {
  if (
    String(publicId || "").startsWith("/dev-scroll-images/") ||
    String(publicId || "").replace(/^\//, "").startsWith("dev-scroll-images/")
  ) {
    return true;
  }
  if (options?.delivery === "local") return true;
  const workTitleEn = resolveWorkTitleEn(publicId, options);
  return isWorkInLocalPreviewList(workTitleEn);
}

function extractLocalImageFileName(publicId, r2Key) {
  if (r2Key) {
    const key = String(r2Key).replace(/^\//, "");
    const segment = key.split("/").pop();
    if (segment) return segment;
  }
  const id = String(publicId || "").replace(/^\//, "").replace(/^v\d+\//, "");
  const segment = id.split("/").pop();
  return segment || id;
}

function normalizeR2Key(key) {
  let r2Key = String(key || "")
    .replace(/^\//, "")
    .replace(/^v\d+\//, "")
    .replace(/\.(jpg|jpeg|png)$/i, ".webp");
  if (!r2Key.startsWith("emakimono/")) {
    r2Key = `emakimono/${r2Key}`;
  }
  return r2Key;
}

function r2UrlFromAbsoluteSrc(src) {
  if (!src.includes(CLOUDINARY_HOST) || !src.includes("/emakimono/")) {
    return null;
  }
  const afterEmakimono = src.slice(src.indexOf("/emakimono/") + 1);
  const pathOnly = afterEmakimono.split("?")[0].split("#")[0];
  return `${R2_UPLOAD_BASE}/${normalizeR2Key(pathOnly)}`;
}

export function buildCloudinaryUrl(src, transforms = [], options = {}) {
  void transforms;

  if (typeof src === "string" && src.startsWith("/dev-scroll-images/")) {
    return src;
  }

  if (
    typeof src === "string" &&
    (src.startsWith("http://") || src.startsWith("https://"))
  ) {
    const fromCloudinary = r2UrlFromAbsoluteSrc(src);
    return fromCloudinary ?? src;
  }

  let publicId = String(src || "").replace(/^\//, "");

  if (shouldUseLocalDelivery(publicId, options)) {
    const workTitleEn = resolveWorkTitleEn(publicId, options);
    const baseName = extractLocalImageFileName(publicId, options?.r2Key);
    if (workTitleEn && baseName) {
      return `/dev-scroll-images/${workTitleEn}/${baseName}`;
    }
  }

  if (options?.r2Key) {
    return `${R2_UPLOAD_BASE}/${String(options.r2Key).replace(/^\//, "")}`;
  }

  return `${R2_UPLOAD_BASE}/${normalizeR2Key(publicId)}`;
}

export function cloudinaryThumbLoader({ src, width, quality }) {
  return buildCloudinaryUrl(src, [
    "c_limit",
    "f_auto",
    `w_${width}`,
    `q_${quality || 75}`,
  ]);
}

export function createCloudinaryHeroLoader(gravity = "g_face") {
  return ({ src, width, quality }) =>
    buildCloudinaryUrl(src, [
      `c_fill,w_${width},ar_16:9,${gravity}`,
      "f_auto",
      `q_${quality || 75}`,
      "co_black,e_gradient_fade:y_-0.4",
    ]);
}

/**
 * @param {string} pathname
 * @returns {string | null}
 */
export function toCloudinaryUploadRedirect(pathname) {
  void pathname;
  return null;
}