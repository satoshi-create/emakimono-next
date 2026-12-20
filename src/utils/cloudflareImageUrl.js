/**
 * 画像配信 URL（Cloudflare R2 + Image Transformations）。
 *
 * `src` はキャッシュ形式（naming-convention.md）:
 *   - 推奨: `v{version}/emakimono/{public_id}.jpg`
 *   - 旧: `emakimono/{public_id}.jpg`
 *
 * options:
 *   - purpose: "display" | "zoom" | "full"（zoom/full は原寸）
 *   - requestWidth: 表示要求幅（display 時に 800 / 1200 / 1600 へ丸める）
 *   - enableTransform: false で変換OFF（未指定時は env）
 *   - r2Key / delivery / workTitleEn: 既存どおり
 */
export const R2_UPLOAD_BASE = "https://assets.emakimono.com";

export const DISPLAY_WIDTH_MOBILE = 800;
/** スマホ縦画面・Retina 向け中間バケツ（横長絵巻のアップスケールボケ防止） */
export const DISPLAY_WIDTH_MOBILE_RETINA = 1200;
export const DISPLAY_WIDTH_DESKTOP = 1600;

/** 旧 Cloudinary 絶対URLを R2 URL へ正規化するための後方互換ホスト */
const LEGACY_CDN_HOST = "res.cloudinary.com";

/** Cloudflare R2 / Image Transformations 済み URL（Vercel `/_next/image` を通さない） */
export function isCloudflareDeliveredUrl(src) {
  if (typeof src !== "string" || !src) return false;
  return (
    src.includes("/cdn-cgi/image/") ||
    src.startsWith(R2_UPLOAD_BASE) ||
    src.includes("assets.emakimono.com")
  );
}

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

function r2UrlFromLegacyAbsoluteSrc(src) {
  if (!src.includes(LEGACY_CDN_HOST) || !src.includes("/emakimono/")) {
    return null;
  }
  const afterEmakimono = src.slice(src.indexOf("/emakimono/") + 1);
  const pathOnly = afterEmakimono.split("?")[0].split("#")[0];
  return `${R2_UPLOAD_BASE}/${normalizeR2Key(pathOnly)}`;
}

/** Image Transformations を使うか（デフォルト ON。`0`/`false`/`off` で無効） */
export function isCloudflareImageTransformEnabled(options = {}) {
  if (typeof options.enableTransform === "boolean") {
    return options.enableTransform;
  }
  const raw =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM
      : undefined;
  if (raw == null || raw === "") return true;
  const normalized = String(raw).trim().toLowerCase();
  return !(
    normalized === "0" ||
    normalized === "false" ||
    normalized === "off" ||
    normalized === "no"
  );
}

const DISPLAY_WIDTH_BUCKETS = [800, 1200, 1600, 2400, 3200, 4800, 6400];

export function bucketDisplayWidth(requestWidth, options = {}) {
  const w = Number(requestWidth);
  // forceMobileBucket でも 800 固定せず、要求幅に応じてバケツを選択
  const fallback = options?.forceMobileBucket
    ? DISPLAY_WIDTH_MOBILE_RETINA
    : DISPLAY_WIDTH_DESKTOP;
  if (!Number.isFinite(w) || w <= 0) return fallback;
  for (const bucket of DISPLAY_WIDTH_BUCKETS) {
    if (w <= bucket) return bucket;
  }
  return DISPLAY_WIDTH_BUCKETS[DISPLAY_WIDTH_BUCKETS.length - 1];
}

function stripCdnCgiPrefix(url) {
  const marker = "/cdn-cgi/image/";
  const idx = url.indexOf(marker);
  if (idx === -1) return url;
  const after = url.slice(idx + marker.length);
  const slash = after.indexOf("/");
  if (slash === -1) return url;
  const path = after.slice(slash + 1);
  return `${R2_UPLOAD_BASE}/${path.replace(/^\//, "")}`;
}

function applyImageTransform(absoluteR2Url, bucketWidth) {
  if (!absoluteR2Url.startsWith(R2_UPLOAD_BASE)) {
    return absoluteR2Url;
  }
  const path = absoluteR2Url.slice(R2_UPLOAD_BASE.length).replace(/^\//, "");
  if (!path || path.startsWith("cdn-cgi/")) {
    return absoluteR2Url;
  }
  return `${R2_UPLOAD_BASE}/cdn-cgi/image/width=${bucketWidth},quality=82,format=auto,onerror=redirect/${path}`;
}

function resolveRawR2Url(src, options = {}) {
  if (typeof src === "string" && src.startsWith("/dev-scroll-images/")) {
    return src;
  }

  if (
    typeof src === "string" &&
    (src.startsWith("http://") || src.startsWith("https://"))
  ) {
    if (src.startsWith(R2_UPLOAD_BASE)) {
      return stripCdnCgiPrefix(src);
    }
    const fromLegacy = r2UrlFromLegacyAbsoluteSrc(src);
    return fromLegacy ?? src;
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

/**
 * @param {string} src
 * @param {string[]} [_transforms] 旧CDN変換パラメータ互換（無視）
 * @param {object} [options]
 */
export function buildCloudflareImageUrl(src, _transforms = [], options = {}) {
  void _transforms;

  const rawUrl = resolveRawR2Url(src, options);
  const purpose = options?.purpose || "display";

  if (purpose === "zoom" || purpose === "full") {
    return rawUrl;
  }

  if (
    typeof rawUrl === "string" &&
    (rawUrl.startsWith("/dev-scroll-images/") || rawUrl.startsWith("/"))
  ) {
    return rawUrl;
  }

  if (!isCloudflareImageTransformEnabled(options)) {
    return rawUrl;
  }

  if (
    typeof rawUrl !== "string" ||
    !rawUrl.startsWith(R2_UPLOAD_BASE)
  ) {
    return rawUrl;
  }

  const bucketWidth = bucketDisplayWidth(options?.requestWidth, {
    forceMobileBucket: options?.forceMobileBucket,
  });
  return applyImageTransform(rawUrl, bucketWidth);
}

/** next/image 用サムネ loader */
export function cloudflareThumbLoader({ src, width, quality }) {
  void quality;
  return buildCloudflareImageUrl(src, [], {
    purpose: "display",
    requestWidth: width,
  });
}

/** next/image 用ヒーロー loader（CF 側は幅バケツのみ） */
export function createCloudflareHeroLoader(_gravity = "g_face") {
  void _gravity;
  return ({ src, width, quality }) => {
    void quality;
    return buildCloudflareImageUrl(src, [], {
      purpose: "display",
      requestWidth: width,
    });
  };
}

/**
 * 旧 upload パス互換（常に null — middleware 用）
 * @param {string} pathname
 * @returns {string | null}
 */
export function toCloudflareUploadRedirect(pathname) {
  void pathname;
  return null;
}

/** シーン config が CDN loader 対象か（cloudflare / r2） */
export function isCdnImageConfig(config) {
  return config === "cloudflare" || config === "r2";
}
