import fs from "node:fs";
import path from "node:path";
import i18nConfig from "../../../../next-i18next.config.js";

const REPORTS_ROOT = path.join(process.cwd(), "analytics", "reports");
const OUTPUT_PATH = path.join(process.cwd(), "src", "data", "analytics", "i18n-weekly-stats.json");

function getLocales() {
  const locales = i18nConfig?.i18n?.locales || ["ja", "en", "zh-Hans", "fr", "es", "ko"];
  const defaultLocale = i18nConfig?.i18n?.defaultLocale || "ja";
  return { locales, defaultLocale };
}

function calcWow(c, p) {
  if (p === null || p === undefined) return { diff: null, percent: null };
  const diff = c - p;
  return { diff, percent: p === 0 ? (c > 0 ? 100 : 0) : Math.round((diff / p) * 1000) / 10 };
}

export function syncI18nWeeklyAnalytics() {
  const { locales, defaultLocale } = getLocales();
  const dates = fs.existsSync(REPORTS_ROOT)
    ? fs.readdirSync(REPORTS_ROOT, { withFileTypes: true })
        .filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(d.name))
        .map((d) => d.name).sort()
    : [];
  const weeks = [];
  for (const d of dates) {
    const f = path.join(REPORTS_ROOT, d, "ga4_pages.json");
    if (!fs.existsSync(f)) continue;
    let rows = [];
    try { rows = JSON.parse(fs.readFileSync(f, "utf8")); } catch { continue; }
    if (!Array.isArray(rows)) continue;
    const byLocale = {};
    for (const c of locales) byLocale[c] = { locale: c, pageViews: 0, sessions: 0, pageCount: 0 };
    let totalPageViews = 0, totalSessions = 0;
    for (const r of rows) {
      const seg = String(r.pagePath || "").split("?")[0].replace(/^\/+/, "").split("/")[0];
      const loc = seg && locales.includes(seg) ? seg : defaultLocale;
      const pv = Number(r.screenPageViews || r.pageViews || 0);
      const sess = Number(r.sessions || 0);
      byLocale[loc].pageViews += pv;
      byLocale[loc].sessions += sess;
      byLocale[loc].pageCount += 1;
      totalPageViews += pv;
      totalSessions += sess;
    }
    for (const c of locales) {
      byLocale[c].pvSharePercent = totalPageViews > 0 ? Math.round((byLocale[c].pageViews / totalPageViews) * 1000) / 10 : 0;
      byLocale[c].sessionSharePercent = totalSessions > 0 ? Math.round((byLocale[c].sessions / totalSessions) * 1000) / 10 : 0;
    }
    weeks.push({ reportDate: d, dateRange: null, totalPageViews, totalSessions, byLocale });
  }
  const latest = weeks[weeks.length - 1] || null;
  const previous = weeks[weeks.length - 2] || null;
  const localeSummary = locales.map((code) => {
    const curr = latest?.byLocale?.[code] || { locale: code, pageViews: 0, sessions: 0, pageCount: 0, pvSharePercent: 0, sessionSharePercent: 0 };
    const prev = previous?.byLocale?.[code] || null;
    const pvWow = calcWow(curr.pageViews, prev ? prev.pageViews : null);
    const sessWow = calcWow(curr.sessions, prev ? prev.sessions : null);
    return { ...curr, label: code, prevPageViews: prev ? prev.pageViews : null, prevSessions: prev ? prev.sessions : null, pvDiff: pvWow.diff, pvWowPercent: pvWow.percent, sessionDiff: sessWow.diff, sessionWowPercent: sessWow.percent };
  });
  const nonDefaultPv = localeSummary.filter((r) => r.locale !== defaultLocale).reduce((a, r) => a + r.pageViews, 0);
  const totalPv = latest?.totalPageViews || 0;
  const payload = {
    updatedAt: new Date().toISOString(),
    reportCount: weeks.length,
    latestReportDate: latest?.reportDate || null,
    latestDateRange: null,
    previousReportDate: previous?.reportDate || null,
    totals: {
      pageViews: totalPv,
      sessions: latest?.totalSessions || 0,
      pvWowPercent: calcWow(totalPv, previous ? previous.totalPageViews : null).percent,
      sessionsWowPercent: calcWow(latest?.totalSessions || 0, previous ? previous.totalSessions : null).percent,
      nonDefaultPageViews: nonDefaultPv,
      nonDefaultSharePercent: totalPv > 0 ? Math.round((nonDefaultPv / totalPv) * 1000) / 10 : 0,
    },
    localeSummary,
    recentWeeks: weeks.slice(-10),
  };
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  return payload;
}

export function readI18nWeeklyAnalytics() {
  if (fs.existsSync(OUTPUT_PATH)) {
    try { return JSON.parse(fs.readFileSync(OUTPUT_PATH, "utf8")); } catch {}
  }
  return syncI18nWeeklyAnalytics();
}
