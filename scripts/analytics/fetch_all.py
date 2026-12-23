#!/usr/bin/env python3
"""
fetch_all.py — Run the full GSC + GA4 analytics pipeline.

Usage:
  py -3.14 scripts/analytics/fetch_all.py
  py -3.14 scripts/analytics/fetch_all.py --dry-run
  py -3.14 scripts/analytics/fetch_all.py --date 2026-07-24
  py -3.14 scripts/analytics/fetch_all.py --skip-gsc
  py -3.14 scripts/analytics/fetch_all.py --skip-bing
  py -3.14 scripts/analytics/fetch_all.py --skip-merge

See docs/operations/analytics-pipeline.md
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import date, datetime, timezone
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from _config import load_kpi_config, load_project_config  # noqa: E402
from _paths import REPORTS_DIR, REPO_ROOT  # noqa: E402
from fetch_ga4 import run_fetch as run_ga4_fetch  # noqa: E402
from fetch_bing import run_fetch as run_bing_fetch  # noqa: E402
from fetch_gsc import ga4_style_to_iso, run_fetch as run_gsc_fetch  # noqa: E402
from merge_report import merge_report  # noqa: E402
from locale_overseas import (  # noqa: E402
    format_overseas_locale_summary_lines,
    summarize_locale_overseas,
)
from _errors import format_google_api_error  # noqa: E402


def _run_build_content_map() -> int:
    proc = subprocess.run(
        [sys.executable, str(SCRIPT_DIR / "build_content_map.py"), "--if-stale"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if proc.stdout:
        print(proc.stdout.strip())
    if proc.returncode != 0:
        print(proc.stderr or proc.stdout, file=sys.stderr)
    return proc.returncode


def _load_json_list(path: Path) -> list:
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    return data if isinstance(data, list) else []


def _total_sessions(report_dir: Path) -> int:
    rows = _load_json_list(report_dir / "ga4_pages.json")
    return sum(int(r.get("sessions") or 0) for r in rows)


def _total_gsc_rows(report_dir: Path) -> int:
    return len(_load_json_list(report_dir / "gsc_queries.json"))


def _find_previous_report_dir(current_dir: Path) -> Path | None:
    siblings = sorted(
        [p for p in REPORTS_DIR.iterdir() if p.is_dir() and p.name != current_dir.name],
        key=lambda p: p.name,
        reverse=True,
    )
    for sibling in siblings:
        if (sibling / "merged.json").is_file() or (sibling / "manifest.json").is_file():
            return sibling
    return None




def _fmt_wow_delta_count(delta: int | None) -> str:
    if delta is None:
        return "—"
    return f"+{delta}" if delta >= 0 else str(delta)


def _fmt_wow_delta_pct(delta_pct: float | None) -> str:
    if delta_pct is None:
        return "—"
    sign = "+" if delta_pct >= 0 else ""
    return f"{sign}{delta_pct}%"


def _fmt_engagement_rate(rate: float | None) -> str:
    if rate is None:
        return "—"
    return f"{rate * 100:.1f}%"


def _fmt_wow_delta_pp(delta_pp: float | None) -> str:
    if delta_pp is None:
        return "—"
    sign = "+" if delta_pp >= 0 else ""
    return f"{sign}{delta_pp}pp"


def _week_over_week_summary_lines(merged_path: Path) -> list[str]:
    lines = ["## Week-over-week (load_error · GA4 engagement)", ""]
    if not merged_path.is_file():
        lines.append("- 前週比較データなし（merged.json 未生成）")
        lines.append("")
        return lines

    merged = json.loads(merged_path.read_text(encoding="utf-8"))
    wow = merged.get("week_over_week")
    site_kpis = merged.get("site_kpis") or {}
    if wow:
        prev_label = wow.get("previous_label", "—")
        prev_period = wow.get("previous_period")
        if prev_period:
            lines.append(f"- Previous report: `{prev_label}` ({prev_period})")
        else:
            lines.append(f"- Previous report: `{prev_label}`")
        lines.append("")
        lines.append("| metric | current | previous | Δ | Δ% / Δpp |")
        lines.append("|---|---|---|---|---|")

        let = wow.get("load_error_total") or {}
        lines.append(
            f"| load_error (all) | {let.get('current', '—')} | {let.get('previous', '—')} | "
            f"{_fmt_wow_delta_count(let.get('delta'))} | {_fmt_wow_delta_pct(let.get('delta_pct'))} |"
        )
        lt = wow.get("load_error_tablet") or {}
        lines.append(
            f"| load_error (tablet) | {lt.get('current', '—')} | {lt.get('previous', '—')} | "
            f"{_fmt_wow_delta_count(lt.get('delta'))} | {_fmt_wow_delta_pct(lt.get('delta_pct'))} |"
        )
        eng = wow.get("engagement_rate_weighted") or {}
        lines.append(
            f"| GA4 engagementRate (session-weighted) | {_fmt_engagement_rate(eng.get('current'))} | "
            f"{_fmt_engagement_rate(eng.get('previous'))} | {_fmt_wow_delta_pp(eng.get('delta_pp'))} | — |"
        )
    else:
        lines.append("- 前週比較データなし")
        if site_kpis:
            lines.append(
                f"- 今週: load_error 全体 **{site_kpis.get('load_error_total', '—')}** / "
                f"tablet **{site_kpis.get('load_error_tablet', '—')}** / "
                f"engagementRate（セッション加重） **{_fmt_engagement_rate(site_kpis.get('engagement_rate_weighted'))}**"
            )
    lines.append("")
    return lines



def _build_overseas_locale_lines(report_dir: Path) -> list[str]:
    locale_json_path = report_dir / "ga4_locale_by_country.json"
    bing_zh_path = report_dir / "bing_zh_hans_pages.json"
    bing_zh_raw = None
    if bing_zh_path.is_file():
        try:
            bing_zh_raw = json.loads(bing_zh_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            bing_zh_raw = None
    if locale_json_path.is_file():
        locale_rows = _load_json_list(locale_json_path)
        if locale_rows:
            return format_overseas_locale_summary_lines(
                summarize_locale_overseas(locale_rows),
                bing_pages_raw=bing_zh_raw,
            )
        return format_overseas_locale_summary_lines({}, data_missing=True)
    if bing_zh_raw is not None:
        return format_overseas_locale_summary_lines(
            {
                "overseas_sessions": 0,
                "bot_sessions": 0,
                "estimated_real_engaged_sessions": 0,
                "table_rows": [],
            },
            bing_pages_raw=bing_zh_raw,
            data_missing=True,
        )
    return []

def write_summary(report_dir: Path, manifest: dict) -> Path:
    kpi = load_kpi_config()
    project = load_project_config()
    phase = kpi.get("phase", "steady")
    bootstrap = kpi.get("bootstrap", {})

    current = kpi["date_ranges"]["current"]
    start_date, end_date = ga4_style_to_iso(current["start"], current["end"])

    gsc_rows = _total_gsc_rows(report_dir)
    ga4_sessions = _total_sessions(report_dir)
    previous_dir = _find_previous_report_dir(report_dir)

    merged_path = report_dir / "merged.json"
    top_findings: list[str] = []
    fallback_reason_lines: list[str] = []
    like_lines: list[str] = []
    feedback_lines: list[str] = []
    share_lines: list[str] = []
    quiz_lines: list[str] = []
    polaroid_lines: list[str] = []
    education_geo_lines: list[str] = []
    overseas_locale_lines: list[str] = []
    env_lines: list[str] = []
    severity_lines: list[str] = []
    overseas_locale_lines = _build_overseas_locale_lines(report_dir)
    if merged_path.is_file():
        merged = json.loads(merged_path.read_text(encoding="utf-8"))
        flagged = [r for r in merged.get("rows", []) if r.get("insight_flags")]
        flagged.sort(key=lambda r: r.get("gsc_impressions", 0), reverse=True)
        for row in flagged[:3]:
            flags = ", ".join(row.get("insight_flags") or [])
            title = row.get("title") or row.get("slug")
            top_findings.append(
                f"- **{title}** (`/{row.get('slug')}`): {flags} "
                f"(GSC imp {row.get('gsc_impressions')}, sessions {row.get('ga4_sessions')})"
            )
        breakdown = merged.get("fallback_reason_breakdown") or {}
        recovered_breakdown = merged.get("recovered_reason_breakdown") or {}
        if breakdown:
            total = sum(breakdown.values())
            if total > 0:
                fallback_reason_lines.append(
                    "| reason | Fallback | Recovered | Unrecovered | Recovery % | share % |"
                )
                fallback_reason_lines.append("|---|---|---|---|---|---|")
                for reason, count in breakdown.items():
                    fb = int(count or 0)
                    rec = int(recovered_breakdown.get(reason) or 0)
                    unrec = max(0, fb - rec)
                    rec_pct = round(rec / fb * 100, 1) if fb else 0.0
                    share_pct = round(fb / total * 100, 1)
                    fallback_reason_lines.append(
                        f"| `{reason}` | {fb} | {rec} | {unrec} | {rec_pct}% | {share_pct}% |"
                    )

        # Like 系（絵巻別）: scene_like / like_emaki のサマリ
        scene_like_breakdown = merged.get("scene_like_breakdown") or {}
        like_emaki_breakdown = merged.get("like_emaki_breakdown") or {}
        scene_total = sum(scene_like_breakdown.values())
        like_total = sum(like_emaki_breakdown.values())
        if scene_total > 0 or like_total > 0:
            like_lines.append(f"- **scene_like** 計 **{scene_total}** 回 / **like_emaki** 計 **{like_total}** 回")
            top_scene = sorted(scene_like_breakdown.items(), key=lambda kv: kv[1], reverse=True)[:5]
            if top_scene:
                like_lines.append("\n| 絵巻 | scene_like |")
                like_lines.append("|---|---|")
                for slug, count in top_scene:
                    like_lines.append(f"| `{slug}` | {count} |")
            top_like = sorted(like_emaki_breakdown.items(), key=lambda kv: kv[1], reverse=True)[:5]
            if top_like:
                like_lines.append("\n| 絵巻 | like_emaki |")
                like_lines.append("|---|---|")
                for slug, count in top_like:
                    like_lines.append(f"| `{slug}` | {count} |")

        # Scroll feedback（choice 別・絵巻別）: scroll_feedback のサマリ
        feedback_choice = merged.get("scroll_feedback_choice_breakdown") or {}
        feedback_by_emaki = merged.get("scroll_feedback_breakdown") or {}
        feedback_total = sum(feedback_choice.values()) or sum(feedback_by_emaki.values())
        if feedback_total > 0:
            feedback_lines.append(f"- **scroll_feedback** 計 **{feedback_total}** 回")
            if feedback_choice:
                feedback_lines.append("\n| choice | events |")
                feedback_lines.append("|---|---|")
                for choice, count in feedback_choice.items():
                    feedback_lines.append(f"| `{choice}` | {count} |")
            top_feedback = sorted(feedback_by_emaki.items(), key=lambda kv: kv[1], reverse=True)[:5]
            if top_feedback:
                feedback_lines.append("\n| 絵巻 | scroll_feedback |")
                feedback_lines.append("|---|---|")
                for slug, count in top_feedback:
                    feedback_lines.append(f"| `{slug}` | {count} |")

        # SNS share（platform 別・絵巻別）
        share_by_emaki = merged.get("sns_share_breakdown") or {}
        share_by_platform = merged.get("sns_share_platform_breakdown") or {}
        share_total = sum(share_by_emaki.values()) or sum(share_by_platform.values())
        if share_total > 0:
            share_lines.append(f"- **sns_share_click** 計 **{share_total}** 回")
            if share_by_platform:
                share_lines.append("\n| platform | events |")
                share_lines.append("|---|---|")
                for platform, count in share_by_platform.items():
                    share_lines.append(f"| `{platform}` | {count} |")
            top_share = sorted(share_by_emaki.items(), key=lambda kv: kv[1], reverse=True)[:5]
            if top_share:
                share_lines.append("\n| 絵巻 | sns_share_click |")
                share_lines.append("|---|---|")
                for slug, count in top_share:
                    share_lines.append(f"| `{slug}` | {count} |")

        # 観察力クイズ（イベント集計・DB なし）
        quiz_funnel = merged.get("quiz_funnel") or {}
        quiz_by_question = merged.get("quiz_by_question") or []
        quiz_ranks = merged.get("quiz_rank_breakdown") or {}
        quiz_flags = merged.get("quiz_insight_flags") or []
        quiz_start = int(quiz_funnel.get("start") or 0)
        if quiz_start > 0 or quiz_by_question or quiz_flags:
            completion = quiz_funnel.get("completion_rate")
            jump_ratio = quiz_funnel.get("jump_per_complete")
            completion_s = f"{round(completion * 100, 1)}%" if completion is not None else "n/a"
            jump_s = f"{round(jump_ratio * 100, 1)}%" if jump_ratio is not None else "n/a"
            quiz_lines.append(
                f"- **funnel**: start **{quiz_start}** / complete **{quiz_funnel.get('complete', 0)}** "
                f"({completion_s}) / jump **{quiz_funnel.get('jump', 0)}** "
                f"(jump÷complete {jump_s}) / answer **{quiz_funnel.get('answer', 0)}**"
            )
            quiz_lines.append(
                "- ※ 件数は回答イベントベース（再挑戦で母数増）。ユニークユーザーではない。"
            )
            if quiz_flags:
                quiz_lines.append(f"- **insight_flags**: {', '.join(f'`{f}`' for f in quiz_flags)}")
            if quiz_ranks:
                quiz_lines.append("\n| rank | completes |")
                quiz_lines.append("|---|---|")
                for rank, count in quiz_ranks.items():
                    quiz_lines.append(f"| `{rank}` | {count} |")
            if quiz_by_question:
                quiz_lines.append("\n| question_id | answers | correct | rate | jumps |")
                quiz_lines.append("|---|---|---|---|---|")
                for row in quiz_by_question:
                    rate = row.get("correct_rate")
                    rate_s = f"{round(rate * 100, 1)}%" if rate is not None else "n/a"
                    quiz_lines.append(
                        f"| `{row.get('question_id')}` | {row.get('answers', 0)} | "
                        f"{row.get('correct', 0)} | {rate_s} | {row.get('jumps', 0)} |"
                    )

            quiz_by_emaki_question = merged.get("quiz_by_emaki_question") or []
            quiz_rank_by_emaki = merged.get("quiz_rank_by_emaki") or {}
            emaki_ids: set[str] = set()
            for row in quiz_by_emaki_question:
                eid = row.get("emaki_id")
                if eid:
                    emaki_ids.add(str(eid))
            emaki_ids.update(quiz_rank_by_emaki.keys())
            for emaki_id in sorted(emaki_ids):
                ranks = quiz_rank_by_emaki.get(emaki_id) or {}
                rows_eq = [r for r in quiz_by_emaki_question if r.get("emaki_id") == emaki_id]
                if not ranks and not rows_eq:
                    continue
                quiz_lines.append(f"\n#### `{emaki_id}`")
                if ranks:
                    quiz_lines.append("\n達成ランク内訳:")
                    quiz_lines.append("\n| rank | completes |")
                    quiz_lines.append("|---|---|")
                    for rank in ("master", "observer", "beginner"):
                        if rank in ranks:
                            quiz_lines.append(f"| `{rank}` | {ranks[rank]} |")
                    for rank, count in ranks.items():
                        if rank not in ("master", "observer", "beginner"):
                            quiz_lines.append(f"| `{rank}` | {count} |")
                if rows_eq:
                    quiz_lines.append("\n| question_id | answers | correct | accuracy |")
                    quiz_lines.append("|---|---|---|---|")
                    for row in sorted(rows_eq, key=lambda r: str(r.get("question_id") or "")):
                        acc = row.get("accuracy")
                        acc_s = f"{round(acc * 100, 1)}%" if acc is not None else "n/a"
                        quiz_lines.append(
                            f"| `{row.get('question_id')}` | {row.get('answers', 0)} | "
                            f"{row.get('correct', 0)} | {acc_s} |"
                        )
            quiz_lines.append(
                "\n※ `question_id` / `is_correct` / `rank` が GA4 未登録の場合、設問表・rank は空です。"
            )

        # ポラロイド保存・共有
        ps = merged.get("polaroid_summary") or {}
        modal_open = int(ps.get("modal_open") or 0)
        sheet_open = int(ps.get("sheet_open") or 0)
        export_total = int(ps.get("export_total") or 0)
        completion = ps.get("completion_rate")
        completion_s = f"{round(completion * 100, 1)}%" if completion is not None else "n/a"
        msg_rate = ps.get("message_input_rate")
        msg_s = f"{round(msg_rate * 100, 1)}%" if msg_rate is not None else "n/a"
        polaroid_lines.append(
            f"- **funnel**: modal_open **{modal_open}** → sheet_open **{sheet_open}** → "
            f"export **{export_total}** (export÷open {completion_s})"
        )
        polaroid_lines.append(
            f"- **modal_close**: **{int(ps.get('modal_close') or 0)}** / "
            f"exports_with_message: **{int(ps.get('export_with_message') or 0)}** ({msg_s})"
        )
        open_by_source = ps.get("open_by_source") or {}
        if isinstance(open_by_source, dict) and open_by_source:
            polaroid_lines.append("\n| trigger_source | modal_open |")
            polaroid_lines.append("|---|---|")
            for source, count in open_by_source.items():
                polaroid_lines.append(f"| `{source}` | {count} |")
        export_by_type = ps.get("export_by_type") or {}
        type_order = ("polaroid", "reel", "video", "x_copy", "reel_copy")
        type_labels = {
            "polaroid": "4:5",
            "reel": "9:16",
            "video": "動画",
            "x_copy": "Xコピー",
            "reel_copy": "reel_copy",
        }
        polaroid_lines.append("\n| format | export_type | exports |")
        polaroid_lines.append("|---|---|---|")
        seen_types: set[str] = set()
        for key in type_order:
            count = int((export_by_type or {}).get(key) or 0)
            seen_types.add(key)
            polaroid_lines.append(f"| {type_labels.get(key, key)} | `{key}` | {count} |")
        if isinstance(export_by_type, dict):
            for key, count in export_by_type.items():
                if key in seen_types:
                    continue
                polaroid_lines.append(f"| — | `{key}` | {int(count or 0)} |")
        rank_open = ps.get("ranking_by_open") or []
        rank_export = ps.get("ranking_by_export") or []
        if rank_open:
            polaroid_lines.append("\n| 絵巻 (起動 Top) | modal_open | export |")
            polaroid_lines.append("|---|---|---|")
            for row in rank_open[:10]:
                polaroid_lines.append(
                    f"| `{row.get('emaki_id')}` | {row.get('modal_open', 0)} | {row.get('export_success', 0)} |"
                )
        if rank_export:
            polaroid_lines.append("\n| 絵巻 (エクスポート Top) | modal_open | export |")
            polaroid_lines.append("|---|---|---|")
            for row in rank_export[:10]:
                polaroid_lines.append(
                    f"| `{row.get('emaki_id')}` | {row.get('modal_open', 0)} | {row.get('export_success', 0)} |"
                )
        polaroid_lines.append(
            "\n※ `trigger_source` / `export_type` / `has_message` が GA4 未登録の場合、内訳・ランキングは空です。"
        )

        # 教育利用の地域クラスタ（弱い代理）
        geo_clusters = merged.get("education_geo_clusters") or []
        geo_flags = merged.get("education_geo_insight_flags") or []
        region_top = merged.get("geo_region_top") or []
        day_breakdown = merged.get("day_of_week_breakdown") or {}
        if geo_clusters or region_top or geo_flags:
            education_geo_lines.append(
                "- ※ 地域セッション塊は教育利用の**弱い代理**。確定ではない。"
                " 閾値: region/city ≥ `min_*_cluster_sessions`（kpi.yaml）。"
            )
            if geo_flags:
                education_geo_lines.append(
                    f"- **insight_flags**: {', '.join(f'`{f}`' for f in geo_flags)}"
                )
            if geo_clusters:
                education_geo_lines.append(
                    f"- **clusters (≥閾値)**: **{len(geo_clusters)}** 件"
                )
                education_geo_lines.append("\n| level | name | region | country | sessions | devices |")
                education_geo_lines.append("|---|---|---|---|---|---|")
                for c in geo_clusters[:10]:
                    devices = c.get("device_breakdown") or {}
                    device_s = ", ".join(f"{k}:{v}" for k, v in list(devices.items())[:3]) or "—"
                    education_geo_lines.append(
                        f"| `{c.get('level')}` | {c.get('name')} | {c.get('region') or '—'} | "
                        f"{c.get('country') or '—'} | {c.get('sessions', 0)} | {device_s} |"
                    )
            elif region_top:
                education_geo_lines.append("- 閾値超えクラスタなし。地域 Top:")
                education_geo_lines.append("\n| region | country | sessions |")
                education_geo_lines.append("|---|---|---|")
                for r in region_top[:8]:
                    education_geo_lines.append(
                        f"| {r.get('name')} | {r.get('country') or '—'} | {r.get('sessions', 0)} |"
                    )
            if day_breakdown:
                education_geo_lines.append("\n| dayOfWeek | sessions |")
                education_geo_lines.append("|---|---|")
                for day, count in day_breakdown.items():
                    education_geo_lines.append(f"| {day} | {count} |")

        # デバイス・通信・遅延（ビューア改善）
        device_cat = merged.get("device_category_breakdown") or {}
        sess_device = merged.get("session_context_device_breakdown") or {}
        sess_conn = merged.get("session_context_connection_breakdown") or {}
        slow_breakdown = merged.get("image_load_slow_breakdown") or {}
        if device_cat or sess_device or sess_conn or slow_breakdown:
            if device_cat:
                env_lines.append("\n| deviceCategory (GA4) | sessions |")
                env_lines.append("|---|---|")
                for device, count in device_cat.items():
                    env_lines.append(f"| `{device}` | {count} |")
            if sess_device:
                env_lines.append("\n| session_context device_type | events |")
                env_lines.append("|---|---|")
                for device, count in sess_device.items():
                    env_lines.append(f"| `{device}` | {count} |")
            elif not device_cat:
                env_lines.append(
                    "- `device_type` 未登録の場合 `session_context_by_device` は空です。"
                )
            if sess_conn:
                env_lines.append("\n| session_context connection_type | events |")
                env_lines.append("|---|---|")
                for conn, count in sess_conn.items():
                    env_lines.append(f"| `{conn}` | {count} |")
            else:
                env_lines.append(
                    "- `connection_type` 未登録の場合 `session_context_by_connection` は空です。"
                )
            if slow_breakdown:
                top_slow = sorted(slow_breakdown.items(), key=lambda kv: kv[1], reverse=True)[:8]
                env_lines.append("\n| 絵巻 | image_load_slow |")
                env_lines.append("|---|---|")
                for slug, count in top_slow:
                    env_lines.append(f"| `{slug}` | {count} |")

        # 致命度切り分け: deviceCategory × reason × 閲覧継続（fallback_crosstab / continuity_crosstab）
        fb_dev = merged.get("fallback_crosstab_by_device_reason") or {}
        slow_dev = merged.get("slow_crosstab_by_device_emaki") or {}
        cont_dev = merged.get("continuity_by_device_event") or {}
        if fb_dev or slow_dev or cont_dev:
            severity_lines.append(
                "- ※ 未登録ディメンションがあると crosstab は空。GA4 Admin で "
                "`emaki_id` / `fallback_reason` / `connection_type`（イベントスコープ）を登録後に有効。"
            )
            devices = sorted(set(fb_dev) | set(slow_dev) | set(cont_dev))
            rec_dev = merged.get("recovered_crosstab_by_device_reason") or {}
            if fb_dev:
                severity_lines.append(
                    "\n| deviceCategory | reason | Fallback | Recovered | Unrecovered | Recovery % | share % |"
                )
                severity_lines.append("|---|---|---|---|---|---|---|")
                for device in devices:
                    total = sum(fb_dev[device].values()) if fb_dev.get(device) else 0
                    for reason, count in (fb_dev.get(device) or {}).items():
                        fb = int(count or 0)
                        rec = int((rec_dev.get(device) or {}).get(reason) or 0)
                        unrec = max(0, fb - rec)
                        rec_pct = round(rec / fb * 100, 1) if fb else 0.0
                        share_pct = round(fb / total * 100, 1) if total else 0.0
                        severity_lines.append(
                            f"| `{device}` | `{reason}` | {fb} | {rec} | {unrec} | {rec_pct}% | {share_pct}% |"
                        )
            if cont_dev:
                severity_lines.append("\n| deviceCategory | fallback | viewer_engagement | scene_dwell | eng÷fallback |")
                severity_lines.append("|---|---|---|---|---|")
                for device in devices:
                    c = cont_dev.get(device) or {}
                    fb = int(c.get("image_load_fallback") or 0)
                    eng = int(c.get("viewer_engagement") or 0)
                    dwell = int(c.get("scene_dwell") or 0)
                    ratio = round(eng / fb, 2) if fb else "—"
                    severity_lines.append(f"| `{device}` | {fb} | {eng} | {dwell} | {ratio} |")
            if slow_dev:
                severity_lines.append("\n| deviceCategory | 絵巻 | image_load_slow |")
                severity_lines.append("|---|---|---|")
                for device in devices:
                    for emaki, count in (slow_dev.get(device) or {}).items():
                        severity_lines.append(f"| `{device}` | `{emaki}` | {count} |")
    below_gsc = gsc_rows < int(bootstrap.get("min_gsc_rows", 10))
    below_ga4 = ga4_sessions < int(bootstrap.get("min_ga4_sessions", 50))
    review_mode = "bootstrap" if phase == "bootstrap" or below_gsc or below_ga4 else "steady"

    lines = [
        f"# Analytics Summary — {report_dir.name}",
        "",
        f"- Site: {project['site']['url']}",
        f"- Phase (config): {phase}",
        f"- Review mode: {review_mode}",
        f"- Period: {start_date} .. {end_date}",
        f"- Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
        "",
        "## Totals",
        f"- GSC query rows: {gsc_rows}",
        f"- GA4 sessions (pages report sum): {ga4_sessions}",
        "",
    ]

    lines.extend(_week_over_week_summary_lines(merged_path))

    if previous_dir:
        lines.extend(
            [
                "## Previous report",
                f"- `{previous_dir.relative_to(REPO_ROOT).as_posix()}/`",
                "",
            ]
        )

    if top_findings:
        lines.extend(["## Top findings (auto)", *top_findings, ""])
    else:
        lines.extend(["## Top findings (auto)", "- No insight flags in merged.json", ""])

    if fallback_reason_lines:
        lines.extend(
            [
                "## Fallback reasons (image_load_fallback)",
                "",
                "※ `fallback_reason` が GA4 に未登録の場合は空です。",
                *fallback_reason_lines,
                "",
            ]
        )

    if like_lines:
        lines.extend(["## Like / engagement (scene_like · like_emaki)", "", *like_lines, ""])

    if share_lines:
        lines.extend(["## SNS share (sns_share_click)", "", *share_lines, ""])

    if feedback_lines:
        lines.extend(["## Scroll feedback (user choice)", "", *feedback_lines, ""])

    _summary_merged: dict = {}
    if merged_path.is_file():
        _summary_merged = json.loads(merged_path.read_text(encoding="utf-8"))
    zoom_open_total = _summary_merged.get("zoom_open_total", 0)
    zoom_close_total = _summary_merged.get("zoom_close_total", 0)
    zoom_breakdown = _summary_merged.get("zoom_open_breakdown") or {}
    zoom_lines: list[str] = []
    if zoom_breakdown:
        zoom_lines.append("\n| 絵巻 | zoom_open |")
        zoom_lines.append("|---|---|")
        for slug, count in sorted(zoom_breakdown.items(), key=lambda kv: kv[1], reverse=True)[:10]:
            zoom_lines.append(f"| `{slug}` | {count} |")
    lines.extend(
        [
            "## Zoom engagement (emaki_zoom_open · emaki_zoom_close)",
            "",
            f"- **emaki_zoom_open** 計 **{zoom_open_total}** 回 / **emaki_zoom_close** 計 **{zoom_close_total}** 回",
            "",
            *zoom_lines,
            "",
        ]
    )

    if quiz_lines:
        lines.extend(
            [
                "## Quiz (observe / education)",
                "",
                *quiz_lines,
                "",
            ]
        )

    if polaroid_lines:
        lines.extend(
            [
                "## Polaroid",
                "",
                *polaroid_lines,
                "",
            ]
        )

    if education_geo_lines:
        lines.extend(
            [
                "## Education geo clusters (weak proxy)",
                "",
                *education_geo_lines,
                "",
            ]
        )

    if overseas_locale_lines or (report_dir / "ga4_locale_by_country.json").is_file():
        lines.extend(
            [
                "## 海外・多言語（推定実ユーザー）",
                "",
                *(
                    overseas_locale_lines
                    if overseas_locale_lines
                    else format_overseas_locale_summary_lines({}, data_missing=True)
                ),
                "",
            ]
        )

    if env_lines:
        lines.extend(
            [
                "## Viewer environment (device · connection · slow)",
                "",
                *env_lines,
                "",
            ]
        )

    if severity_lines:
        lines.extend(
            [
                "## Image load severity (device × reason × continuation)",
                "",
                "※ 教育現場（低速回線・タブレット一斉アクセス）での致命的障害かを切り分けるためのクロス集計。",
                "",
                *severity_lines,
                "",
            ]
        )

    bing_traffic_path = report_dir / "bing_traffic.json"
    bing_pages_path = report_dir / "bing_zh_hans_pages.json"
    if bing_traffic_path.is_file() and bing_pages_path.is_file():
        bing_lines: list[str] = []
        try:
            traffic_raw = json.loads(bing_traffic_path.read_text(encoding="utf-8"))
            pages_raw = json.loads(bing_pages_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            traffic_raw, pages_raw = {}, []
        traffic_items = traffic_raw.get("d", traffic_raw) if isinstance(traffic_raw, dict) else traffic_raw
        traffic_items = (
            [x for x in traffic_items if isinstance(x, dict)]
            if isinstance(traffic_items, list)
            else []
        )
        if traffic_items:
            bing_lines.append("### Site traffic (latest)")
            bing_lines.append("")
            bing_lines.append("| Date | Impressions | Clicks |")
            bing_lines.append("|---|---|---|")
            for item in traffic_items[-7:]:
                raw_date = item.get("Date")
                label = raw_date
                if isinstance(raw_date, str) and raw_date.startswith("/Date("):
                    try:
                        millis = int(raw_date[6:].split(")", 1)[0].split("+", 1)[0])
                        label = datetime.fromtimestamp(
                            millis / 1000, tz=timezone.utc
                        ).strftime("%Y-%m-%d")
                    except (ValueError, OverflowError):
                        label = raw_date
                bing_lines.append(
                    f"| {label} | {item.get('Impressions', 0)} | {item.get('Clicks', 0)} |"
                )
            bing_lines.append("")
        pages = pages_raw.get("d", pages_raw) if isinstance(pages_raw, dict) else pages_raw
        pages = [p for p in pages if isinstance(p, dict)] if isinstance(pages, list) else []
        if pages:
            pages.sort(key=lambda p: p.get("Impressions", 0) or 0, reverse=True)
            bing_lines.append("### /zh-Hans/ pages (top)")
            bing_lines.append("")
            bing_lines.append("| URL | Impressions | Clicks |")
            bing_lines.append("|---|---|---|")
            for page in pages[:10]:
                url = (
                    page.get("Query")
                    or page.get("Url")
                    or page.get("URL")
                    or page.get("Page")
                    or ""
                )
                bing_lines.append(
                    f"| `{url}` | {page.get('Impressions', 0)} | {page.get('Clicks', 0)} |"
                )
            bing_lines.append("")
        if bing_lines:
            lines.extend(["## Bing Webmaster", "", *bing_lines])

    # 2026-10-13 main: /emaki-assets プロキシ（甲巻のみ）。混在週の before/after 指示
    # 2026-10-27 以降のレポートでは通常の前週比に戻す（この節を出さない）
    proxy_verify_until = date(2026, 10, 27)
    try:
        report_day = date.fromisoformat(report_dir.name)
    except ValueError:
        report_day = date.today()
    if report_day < proxy_verify_until:
        lines.extend(
            [
                "## Infra verification (Vercel CDN proxy — Choju first)",
                "",
                "**Change:** 2026-10-13 main merge — `/emaki-assets` → Cloudinary（甲巻 `choju-giga-yamazaki-kou` のみ）。",
                "**Agent instruction:** 7 日窓がマージ日をまたぐときは **10/13 で before/after を分割**し、",
                "`actions.md` の **Infra / cost** に短表で記録すること（SEO / Quiz と混ぜない）。",
                "",
                "| Period | Compare |",
                "|--------|---------|",
                "| **Before**（〜10/12） | Cloudinary credits / bandwidth / transformations。"
                " GA4 `image_load_fallback` / `image_load_slow`（特に `Chōjū-jinbutsu-giga_first`）。"
                " Education geo スパイク週の 429・load_error 有無 |",
                "| **After**（10/13〜） | 同指標。期待: 甲巻オリジン負荷の伸び抑制、甲巻 fallback/slow の悪化なし。"
                " 他作品は直 Cloudinary のため全体 credits は部分効果 |",
                "",
                "詳細手順: `docs/operations/cursor-analytics-prompt.md` §6 / analytics-review Skill Infra §4。",
                "2026-10-27 以降の週次では本節は出ない（通常の前週比へ）。",
                "",
            ]
        )

    lines.extend(
        [
            "## Files (read order for Cursor Agent)",
            "1. `summary.md` — this file",
            "2. `merged.json` — per-emaki GSC × GA4 join（`quiz_funnel` / `polaroid_summary` / `education_geo_clusters` 含む）",
            "3. `gsc_queries.json` — query detail",
            "4. `ga4_events_summary.json` — event counts",
            "5. `ga4_fallback_by_reason.json` — fallback reason breakdown",
            "6. `ga4_sessions_by_region.json` / `ga4_sessions_by_city.json` — geo",
            "6b. `ga4_locale_by_country.json` — overseas locale × country（ボット除外集計用）",
            "7. `ga4_quiz_*.json` / `ga4_polaroid_*.json` — optional breakdowns（Admin 登録後）",
            "8. `ga4_fallback_crosstab.json` / `ga4_slow_crosstab.json` — device × emaki × reason",
            "9. `ga4_continuity_crosstab.json` — 閲覧継続の並列集計（Admin 登録後）",
            "",
            "## Next step",
            "Run the weekly review prompt from `docs/operations/cursor-analytics-prompt.md`.",
            "",
        ]
    )

    if review_mode == "bootstrap":
        lines.extend(
            [
                "## Bootstrap note",
                f"- GSC rows {gsc_rows} (threshold {bootstrap.get('min_gsc_rows', 10)})",
                f"- GA4 sessions {ga4_sessions} (threshold {bootstrap.get('min_ga4_sessions', 50)})",
                "- Focus on measurement health and baseline snapshots until thresholds are met.",
                "",
            ]
        )

    summary_path = report_dir / "summary.md"
    summary_path.write_text("\n".join(lines), encoding="utf-8")
    return summary_path


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Fetch GSC + GA4 analytics reports")
    parser.add_argument("--date", help="Report folder name (YYYY-MM-DD). Default: today")
    parser.add_argument("--dry-run", action="store_true", help="Print plan without API calls")
    parser.add_argument("--skip-config-check", action="store_true")
    parser.add_argument("--skip-gsc", action="store_true")
    parser.add_argument("--skip-ga4", action="store_true")
    parser.add_argument("--skip-bing", action="store_true")
    parser.add_argument("--skip-merge", action="store_true")
    parser.add_argument("--skip-content-map", action="store_true")
    args = parser.parse_args(argv)

    report_name = args.date or date.today().isoformat()
    report_dir = REPORTS_DIR / report_name

    print(f"=== Analytics fetch - {report_name} ===\n")
    print(f"Output: {report_dir.relative_to(REPO_ROOT)}")

    if not args.skip_config_check and not args.dry_run:
        check_cmd = [sys.executable, str(SCRIPT_DIR / "check_analytics_config.py")]
        if args.skip_gsc:
            check_cmd.append("--skip-gsc")
        if args.skip_ga4:
            check_cmd.append("--skip-ga4")
        proc = subprocess.run(check_cmd, cwd=str(REPO_ROOT))
        if proc.returncode != 0:
            return proc.returncode

    if not args.skip_content_map and not args.dry_run:
        code = _run_build_content_map()
        if code != 0:
            return code

    manifest: dict = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "report_dir": report_name,
        "dry_run": args.dry_run,
        "sources": {},
    }

    try:
        if not args.skip_gsc:
            gsc_manifest = run_gsc_fetch(report_dir, dry_run=args.dry_run)
            manifest["sources"]["gsc"] = gsc_manifest

        if not args.skip_ga4:
            ga4_manifest = run_ga4_fetch(report_dir, dry_run=args.dry_run)
            manifest["sources"]["ga4"] = ga4_manifest

        if not args.skip_bing:
            bing_manifest = run_bing_fetch(report_dir, dry_run=args.dry_run)
            manifest["sources"]["bing"] = bing_manifest

        if not args.skip_merge and not args.dry_run:
            merge_payload = merge_report(report_dir)
            merged_path = report_dir / "merged.json"
            merged_path.write_text(json.dumps(merge_payload, indent=2, ensure_ascii=False), encoding="utf-8")
            manifest["merge"] = {"rows": merge_payload["row_count"], "path": "merged.json"}
            try:
                from sync_quiz_stats import sync_from_merged
                sync_from_merged(merged_path)
            except Exception as sync_exc:
                print(f"Warning: sync_quiz_stats skipped: {sync_exc}", file=sys.stderr)

    except Exception as exc:
        print(f"Pipeline failed:\n{format_google_api_error(exc, service='gsc')}", file=sys.stderr)
        return 1

    if not args.dry_run:
        summary_path = write_summary(report_dir, manifest)
        manifest["summary"] = summary_path.name
        manifest_path = report_dir / "manifest.json"
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"\nWrote {manifest_path.relative_to(REPO_ROOT)}")
        print(f"Wrote {summary_path.relative_to(REPO_ROOT)}")
    else:
        print(json.dumps(manifest, indent=2, ensure_ascii=False))

    print("\nAnalytics fetch OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
