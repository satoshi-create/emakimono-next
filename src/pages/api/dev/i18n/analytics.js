import {
  readI18nWeeklyAnalytics,
  syncI18nWeeklyAnalytics,
} from "@/libs/dev/i18n/localeAnalytics";

export default function handler(req, res) {
  if (process.env.NODE_ENV !== "development") {
    return res.status(403).json({ error: "Development only" });
  }

  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "GET") {
    const stats = readI18nWeeklyAnalytics();
    return res.status(200).json({ ok: true, stats });
  }

  if (req.method === "POST") {
    const stats = syncI18nWeeklyAnalytics();
    return res.status(200).json({ ok: true, stats });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed" });
}
