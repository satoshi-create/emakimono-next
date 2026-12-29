"""Overseas / multilingual GA4 aggregation with estimated bot exclusion."""

from __future__ import annotations

from collections import defaultdict
from typing import Any

LOCALE_ORDER = ("en", "ja", "fr", "es", "ko", "zh-Hans")
LOCALE_LABELS = {
    "en": "en",
    "ja": "ja (海外)",
    "fr": "fr",
    "es": "es",
    "ko": "ko",
    "zh-Hans": "zh-Hans",
}

OVERSEAS_COUNTRY_JAPAN = "Japan"


def locale_from_page_path(page_path: str) -> str:
    path = page_path or ""
    if path == "/ja" or path.startswith("/ja/"):
        return "ja"
    if path == "/fr" or path.startswith("/fr/"):
        return "fr"
    if path == "/es" or path.startswith("/es/"):
        return "es"
    if path == "/ko" or path.startswith("/ko/"):
        return "ko"
    if path == "/zh-Hans" or path.startswith("/zh-Hans/"):
        return "zh-Hans"
    if path == "/en" or path.startswith("/en/"):
        return "en"
    return "en"


def is_estimated_bot(row: dict[str, Any]) -> bool:
    device = row.get("deviceCategory") or ""
    if device != "desktop":
        return False
    country = row.get("country") or ""
    region = row.get("region") or ""
    city = row.get("city") or ""
    if country == "Singapore" and region in ("(not set)", ""):
        return True
    if city == "The Dalles":
        return True
    return False


def _int_metric(row: dict[str, Any], key: str) -> int:
    raw = row.get(key)
    if raw is None or raw == "":
        return 0
    try:
        return int(float(raw))
    except (TypeError, ValueError):
        return 0


def is_overseas_row(row: dict[str, Any]) -> bool:
    return (row.get("country") or "") != OVERSEAS_COUNTRY_JAPAN


def summarize_locale_overseas(rows: list[dict[str, Any]]) -> dict[str, Any]:
    overseas_sessions = 0
    bot_sessions = 0
    estimated_real_engaged = 0
    by_locale_country: dict[str, dict[str, dict[str, int]]] = defaultdict(
        lambda: defaultdict(lambda: {"sessions": 0, "engagedSessions": 0})
    )

    for row in rows:
        sessions = _int_metric(row, "sessions")
        engaged = _int_metric(row, "engagedSessions")
        bot = is_estimated_bot(row)
        if bot:
            bot_sessions += sessions
        if not is_overseas_row(row):
            continue
        overseas_sessions += sessions
        if bot:
            continue
        if engaged <= 0:
            continue
        estimated_real_engaged += engaged
        locale = locale_from_page_path(str(row.get("pagePath") or ""))
        country = row.get("country") or "(not set)"
        bucket = by_locale_country[locale][country]
        bucket["sessions"] += sessions
        bucket["engagedSessions"] += engaged

    table_rows: list[dict[str, Any]] = []
    for locale in LOCALE_ORDER:
        countries = by_locale_country.get(locale) or {}
        ranked = sorted(
            countries.items(),
            key=lambda kv: (kv[1]["engagedSessions"], kv[1]["sessions"]),
            reverse=True,
        )
        for country, metrics in ranked[:5]:
            table_rows.append(
                {
                    "locale": locale,
                    "locale_label": LOCALE_LABELS[locale],
                    "country": country,
                    "sessions": metrics["sessions"],
                    "engagedSessions": metrics["engagedSessions"],
                }
            )

    return {
        "overseas_sessions": overseas_sessions,
        "bot_sessions": bot_sessions,
        "estimated_real_engaged_sessions": estimated_real_engaged,
        "table_rows": table_rows,
        "row_count": len(rows),
    }


def bing_zh_hans_overseas_lines(pages_raw: Any) -> list[str]:
    pages = pages_raw.get("d", pages_raw) if isinstance(pages_raw, dict) else pages_raw
    if not isinstance(pages, list):
        return []
    items = [p for p in pages if isinstance(p, dict)]
    if not items:
        return []
    total_imp = sum(int(p.get("Impressions") or 0) for p in items)
    total_clicks = sum(int(p.get("Clicks") or 0) for p in items)
    lines = [
        "### Bing → `/zh-Hans/`（要約）",
        "",
        f"- レコード数: **{len(items)}** / Impressions 合計 **{total_imp}** / Clicks 合計 **{total_clicks}**",
        "",
    ]
    items.sort(key=lambda p: p.get("Impressions", 0) or 0, reverse=True)
    lines.append("| URL / Query | Impressions | Clicks |")
    lines.append("|---|---|---|")
    for page in items[:5]:
        url = (
            page.get("Query")
            or page.get("Url")
            or page.get("URL")
            or page.get("Page")
            or ""
        )
        lines.append(f"| `{url}` | {page.get('Impressions', 0)} | {page.get('Clicks', 0)} |")
    lines.append("")
    return lines


def format_overseas_locale_summary_lines(
    summary: dict[str, Any],
    *,
    bing_pages_raw: Any = None,
    data_missing: bool = False,
) -> list[str]:
    lines: list[str] = []
    if data_missing:
        lines.append(
            "- `ga4_locale_by_country.json` がありません。次回の GA4 取得後に本節が埋まります。"
        )
        lines.append("")
        return lines

    lines.extend(
        [
            f"- 海外全体セッション数（`country != Japan`）: **{summary.get('overseas_sessions', 0)}**",
            f"- 推定ボット除外（セッション）: **{summary.get('bot_sessions', 0)}**",
            "  - Singapore + `(not set)` region + desktop",
            "  - The Dalles (OR) + desktop",
            f"- 推定実ユーザー（海外・ボット除外後・`engagedSessions` 合計）: "
            f"**{summary.get('estimated_real_engaged_sessions', 0)}**",
            "",
        ]
    )

    table_rows = summary.get("table_rows") or []
    if table_rows:
        lines.append("### 言語 × 主要国（推定実ユーザー）")
        lines.append("")
        lines.append("| Locale | Country | Sessions | Engaged sessions |")
        lines.append("|---|---|---|---|")
        for row in table_rows:
            lines.append(
                f"| {row.get('locale_label')} | {row.get('country')} | "
                f"{row.get('sessions')} | {row.get('engagedSessions')} |"
            )
        lines.append("")

    if bing_pages_raw is not None:
        lines.extend(bing_zh_hans_overseas_lines(bing_pages_raw))

    return lines
