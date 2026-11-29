import ja from "../../../messages/ja.json";
import en from "../../../messages/en.json";

export function pickLocale(req) {
  const header = String(req?.headers?.["accept-language"] ?? "").toLowerCase();
  if (header.startsWith("ja")) return "ja";
  return "en";
}

export function devQuizApiMessage(locale, key) {
  const dict = locale === "ja" ? ja : en;
  const section = dict.devQuizApi ?? {};
  return section[key] ?? section.unknown ?? key;
}