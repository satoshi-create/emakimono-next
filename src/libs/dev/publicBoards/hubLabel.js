export function hubLabel(hub) {
  if (!hub) return "";
  return hub.titleJa || hub.titleEn || hub.slug || "";
}