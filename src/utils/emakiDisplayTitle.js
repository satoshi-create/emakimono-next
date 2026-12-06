/**
 * Returns true when the active locale is Japanese.
 *
 * @param {string} [locale]
 * @returns {boolean}
 */
export function isJa(locale) {
  return locale === "ja";
}

/**
 * @param {string} [locale]
 * @returns {boolean}
 */
export function isZhLocale(locale) {
  return (
    locale === "zh-Hans" ||
    locale === "zh-Hant" ||
    (typeof locale === "string" && locale.startsWith("zh"))
  );
}

/**
 * @param {string} [locale]
 * @returns {string[]}
 */
function localeFieldSuffixes(locale) {
  if (!locale || locale === "ja" || locale === "en") return [];
  const out = [];
  if (isZhLocale(locale)) {
    out.push("_zhHans", "_zh", "zh");
  }
  const underscore = locale.includes("-")
    ? `_${locale.replace(/-/g, "_")}`
    : `_${locale}`;
  out.push(underscore, `_${locale}`);
  const camel = locale.replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
  out.push(camel);
  const cap =
    locale.charAt(0).toUpperCase() +
    locale.slice(1).replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
  out.push(cap);
  return [...new Set(out)];
}

/**
 * @param {Record<string, any>} item
 * @param {string} baseKey
 * @param {string} [locale]
 * @returns {string}
 */
function pickLocalizedBaseKey(item, baseKey, locale) {
  if (!item) return "";
  for (const suf of localeFieldSuffixes(locale)) {
    const keys = [
      `${baseKey}${suf}`,
      `${baseKey}${suf.replace(/^_/, "")}`,
    ];
    for (const k of keys) {
      const v = item[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
  }
  return "";
}

/**
 * Locale-aware spot display name (name / nameen / zh variants).
 *
 * @param {{ name?: string, nameen?: string, name_en?: string, name_zh?: string, name_zhHans?: string, namezh?: string }} spot
 * @param {string} [locale]
 * @returns {string}
 */
export function getLocalizedSpotName(spot, locale) {
  if (!spot) return "";
  if (locale === "ja") {
    return spot.name || "";
  }
  const localized = pickLocalizedBaseKey(spot, "name", locale);
  if (localized) return localized;
  if (isZhLocale(locale)) {
    return (
      spot.name_zhHans ||
      spot.name_zh ||
      spot.namezh ||
      spot.nameen ||
      spot.name_en ||
      spot.name ||
      ""
    );
  }
  return spot.nameen || spot.name_en || spot.name || "";
}

/**
 * Quiz choice / rank label with locale fallback (ja vs non-ja).
 *
 * @param {{ labelJa?: string, labelEn?: string, label_zh?: string, label_zhHans?: string }} item
 * @param {string} [locale]
 * @returns {string}
 */
export function getLocalizedQuizLabel(item, locale) {
  if (!item) return "";
  if (locale === "ja") {
    return item.labelJa || item.labelEn || item.label_zh || "";
  }
  return (
    item.label_zh ||
    item.label_zhHans ||
    item.labelEn ||
    item.labelJa ||
    ""
  );
}

/**
 * Resolves a localized field from an object with English fallback for non-Japanese locales.
 *
 * @param {Record<string, any>} item
 * @param {string} baseKey
 * @param {string} [locale]
 * @returns {string}
 */
export function getLocalizedField(item, baseKey, locale) {
  if (!item) return "";
  if (locale === "ja") {
    return item[baseKey] || item[`${baseKey}_en`] || item[`${baseKey}en`] || "";
  }
  const localized = pickLocalizedBaseKey(item, baseKey, locale);
  if (localized) return localized;
  if (locale === "zh-Hans") {
    return (
      item[`${baseKey}_zhHans`] ||
      item[`${baseKey}_zh`] ||
      item[`${baseKey}zh`] ||
      item[`${baseKey}_en`] ||
      item[`${baseKey}en`] ||
      item[baseKey] ||
      ""
    );
  }
  return item[`${baseKey}_en`] || item[`${baseKey}en`] || item[baseKey] || "";
}

/**
 * Locale-aware display title for an emaki scroll.
 * URL / analytics id remains `titleen`; optional `title_en` is English UI/SEO only.
 *
 * @param {{ title?: string, titleen?: string, title_en?: string, title_zh?: string, title_zhHans?: string }} data
 * @param {string} [locale]
 * @returns {string}
 */
export function emakiDisplayTitle(data, locale) {
  if (!data) return "";
  if (locale === "ja") {
    return data.title || "";
  }
  const localized = pickLocalizedBaseKey(data, "title", locale);
  if (localized) return localized;
  if (locale === "zh-Hans") {
    return (
      data.title_zhHans ||
      data.title_zh ||
      data.titlezh ||
      data.title_en ||
      data.titleen ||
      data.title ||
      ""
    );
  }
  return data.title_en || data.titleen || data.title || "";
}


/**
 * ハブ定義オブジェクトからロケールに応じたタイトルを解決する（全言語対応）
 */
export function getLocalizedHubTitle(hub, locale) {
  if (!hub || typeof hub !== "object") return "";
  if (locale === "ja") return hub.titleJa || hub.titleEn || "";
  if (locale === "en") return hub.titleEn || hub.titleJa || "";
  if (locale === "zh-Hans") return hub.titleZh || hub.titleEn || hub.titleJa || "";
  const cap = locale.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
  return hub[`title${cap}`] || hub.titleEn || hub.titleJa || "";
}

/**
 * キーワード・人物オブジェクトからロケールに応じた表示名を解決する
 */
export function getLocalizedEntityName(entity, locale) {
  if (!entity || typeof entity !== "object") return "";
  if (locale === "ja") return entity.name || entity.id || "";
  return (
    getLocalizedField(entity, "name", locale) ||
    entity.nameen ||
    entity.id ||
    entity.name ||
    ""
  );
}
