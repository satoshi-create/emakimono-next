/** ハブページのタイトル・説明を locale に応じて解決する */
export function resolveHubTitle(hub, locale) {
  if (!hub) return "";
  if (locale === "zh-Hans") {
    return hub.titleZh || hub.titleEn || hub.titleJa || "";
  }
  if (locale === "fr") {
    return hub.titleFr || hub.titleEn || hub.titleJa || "";
  }
  if (locale === "en") {
    return hub.titleEn || hub.titleJa || "";
  }
  return hub.titleJa || "";
}

export function resolveHubDescription(hub, locale) {
  if (!hub) return "";
  if (locale === "zh-Hans") {
    return (
      hub.descriptionZh || hub.descriptionEn || hub.descriptionJa || ""
    );
  }
  if (locale === "fr") {
    return (
      hub.descriptionFr || hub.descriptionEn || hub.descriptionJa || ""
    );
  }
  if (locale === "en") {
    return hub.descriptionEn || hub.descriptionJa || "";
  }
  return hub.descriptionJa || "";
}