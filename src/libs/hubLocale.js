/** ハブページのタイトル・説明を locale に応じて解決する */
function capLocale(locale) {
  if (!locale) return "";
  return locale.charAt(0).toUpperCase() + locale.slice(1).replace(/-([a-z])/gi, (_, c) => c.toUpperCase());
}

export function resolveHubTitle(hub, locale) {
  if (!hub) return "";
  if (locale === "ja") return hub.titleJa || "";
  if (locale === "ko") return hub.titleKo || hub.titleEn || hub.titleJa || "";
  if (locale === "zh-Hans") {
    return hub.titleZhHans || hub.titleZh || hub.titleEn || hub.titleJa || "";
  }
  const key = `title${capLocale(locale)}`;
  return hub[key] || hub.titleEn || hub.titleJa || "";
}

export function resolveHubDescription(hub, locale) {
  if (!hub) return "";
  if (locale === "ja") return hub.descriptionJa || "";
  if (locale === "zh-Hans") {
    return hub.descriptionZhHans || hub.descriptionZh || hub.descriptionEn || hub.descriptionJa || "";
  }
  const key = `description${capLocale(locale)}`;
  return hub[key] || hub.descriptionEn || hub.descriptionJa || "";
}