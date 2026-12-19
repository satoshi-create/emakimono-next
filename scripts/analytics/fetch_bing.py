#!/usr/bin/env python3
"""
fetch_bing.py — Fetch Bing Webmaster API traffic stats (stdlib only).

Env:
  BING_API_KEY  (optional; when unset the fetch is skipped safely)
  BING_SITE_URL (optional; default https://emakimono.com/)

Outputs (in report_dir):
  bing_traffic.json       — raw GetRankAndTrafficStats response
  bing_zh_hans_pages.json — GetPageStats entries whose URL contains /zh-Hans/
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

BING_API_BASE = "https://ssl.bing.com/webmaster/api.svc/json/"
DEFAULT_SITE_URL = "https://emakimono.com/"


def _site_url() -> str:
    raw = os.environ.get("BING_SITE_URL", "").strip().strip('"').strip("'")
    return raw or DEFAULT_SITE_URL


def _api_key() -> str:
    return os.environ.get("BING_API_KEY", "").strip().strip('"').strip("'")


def _bing_get(endpoint: str, *, site_url: str, api_key: str) -> Any:
    query = urllib.parse.urlencode({"siteUrl": site_url, "apikey": api_key})
    url = f"{BING_API_BASE}{endpoint}?{query}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"}, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Bing Webmaster API {endpoint} failed ({exc.code}): {detail}") from exc


def _items(payload: Any) -> list[dict]:
    if isinstance(payload, dict):
        data = payload.get("d", payload)
    else:
        data = payload
    if isinstance(data, dict):
        for key in ("value", "results"):
            if isinstance(data.get(key), list):
                data = data[key]
                break
    if not isinstance(data, list):
        return []
    return [item for item in data if isinstance(item, dict)]


def _entry_url(entry: dict) -> str:
    for key in ("Query", "Url", "URL", "Page", "PageUrl"):
        value = entry.get(key)
        if isinstance(value, str) and value:
            return value
    return ""


def run_fetch(report_dir: Path, *, dry_run: bool = False) -> dict:
    api_key = _api_key()
    if not api_key:
        print("Bing fetch skipped: BING_API_KEY not set")
        return {"skipped": True, "reason": "BING_API_KEY not set"}
    if dry_run:
        print("Bing fetch skipped: dry-run")
        return {"skipped": True, "reason": "dry-run"}

    site_url = _site_url()
    try:
        traffic_payload = _bing_get(
            "GetRankAndTrafficStats", site_url=site_url, api_key=api_key
        )
        page_stats_payload = _bing_get(
            "GetPageStats", site_url=site_url, api_key=api_key
        )
    except Exception as exc:  # noqa: BLE001 — never block the GSC/GA4 pipeline
        message = f"{type(exc).__name__}: {exc}"
        print(f"Warning: Bing fetch failed: {message}", file=sys.stderr)
        return {"error": message}

    traffic_rows = _items(traffic_payload)
    zh_pages = [
        entry for entry in _items(page_stats_payload) if "/zh-Hans/" in _entry_url(entry)
    ]

    report_dir.mkdir(parents=True, exist_ok=True)
    traffic_path = report_dir / "bing_traffic.json"
    pages_path = report_dir / "bing_zh_hans_pages.json"
    traffic_path.write_text(
        json.dumps(traffic_payload, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    pages_path.write_text(
        json.dumps(zh_pages, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    print(
        f"Bing fetch OK: traffic rows {len(traffic_rows)}, /zh-Hans/ pages {len(zh_pages)}"
    )
    return {
        "traffic_rows": len(traffic_rows),
        "zh_hans_pages": len(zh_pages),
        "files": [traffic_path.name, pages_path.name],
    }
