import nextI18NextConfig from "../../../../next-i18next.config.js";

export const LOCALE_LABELS = {
  ja: "日本語",
  en: "English",
  "zh-Hans": "简体中文",
  fr: "Français (fr)",
  es: "Español (es)",
  ko: "한국어 (ko)",
};

export const LOCALE_BTN_COLORS = {
  en: "#1e40af",
  ja: "#6b21a8",
  "zh-Hans": "#0f766e",
  fr: "#1e3a8a",
  es: "#b45309",
  ko: "#0369a1",
};

export function languageSwitcherNsKey(code) {
  if (code === "zh-Hans") return "zhHans";
  return code.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

export function getI18nRuntimeConfig() {
  const { locales, defaultLocale } = nextI18NextConfig.i18n;
  return {
    locales: [...locales],
    defaultLocale,
  };
}

export function buildLocalePreviewPath(locale, pagePath, defaultLocale) {
  const normalized = pagePath.startsWith("/") ? pagePath : "/" + pagePath;
  if (locale === defaultLocale) {
    return normalized === "/" ? "/" : normalized;
  }
  if (normalized === "/") return "/" + locale;
  return "/" + locale + normalized;
}

/**
 * メタデータ / scroll-texts のフィールド名をロケールから解決する。
 * kind: "title" | "desc" | "spot" | "era" | "author" | "type" | "sourceImage" | "keyword"
 */
export function resolveMetaFieldKeys(locale, kind) {
  const baseMap = {
    title: "title",
    desc: "desc",
    spot: "name",
    era: "era",
    author: "author",
    type: "type",
    sourceImage: "sourceImage",
    keyword: "name",
  };
  const base = baseMap[kind];
  if (!base) return [];

  if (locale === "ja") {
    if (kind === "title") return ["title", "titleja"];
    if (kind === "desc") return ["desc", "descja"];
    return [base];
  }
  if (locale === "en") {
    return [base + "en", base + "_en", base + "En"];
  }
  if (locale === "zh-Hans") {
    return [base + "_zh", base + "_zhHans"];
  }

  const suffix = locale.includes("-")
    ? "_" + locale.replace(/-/g, "_")
    : "_" + locale;
  const camel =
    locale.charAt(0).toUpperCase() +
    locale.slice(1).replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
  return [base + suffix, base + camel, base + "_" + locale];
}

export function hubFieldKeysForLocale(locale) {
  if (locale === "ja") return { title: "titleJa", description: "descriptionJa" };
  if (locale === "en") return { title: "titleEn", description: "descriptionEn" };
  if (locale === "zh-Hans") return { title: "titleZh", description: "descriptionZh" };
  if (locale === "fr") return { title: "titleFr", description: "descriptionFr" };
  const cap = locale.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
  return { title: "title" + cap, description: "description" + cap };
}
