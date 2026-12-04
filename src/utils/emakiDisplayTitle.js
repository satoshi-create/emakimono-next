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
  if (locale === "fr") {
    return (
      spot.name_fr ||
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
  if (locale === "fr") {
    return (
      item[`${baseKey}_fr`] ||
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
  if (locale === "fr") {
    return (
      data.title_fr ||
      data.title_en ||
      data.titleen ||
      data.title ||
      ""
    );
  }
  return data.title_en || data.titleen || data.title || "";
}
