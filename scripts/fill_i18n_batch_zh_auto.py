#!/usr/bin/env python3
"""Fill tmp/i18n_batch_zh.json values via ja/en context + glossary (no extra deps)."""

from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BATCH_PATH = REPO / "tmp" / "i18n_batch_zh.json"
SCROLLS = REPO / "scrolls"

# Withdrawn / commented YAML: extract metadata from `#   key: value` lines
_META_COMMENT_RE = re.compile(r"^#\s+(title|titleen|desc|descen|author|authoren|era|eraen|type|typeen|sourceImage|sourceAuthor):\s*(.*)$")


GLOSSARY: list[tuple[str, str]] = [
    ("鳥獣人物戯画", "鸟兽人物戏画"),
    ("鳥獣戯画", "鸟兽戏画"),
    ("源氏物語絵巻", "源氏物语绘卷"),
    ("百鬼夜行絵巻", "百鬼夜行绘卷"),
    ("百鬼ノ図", "百鬼图"),
    ("百鬼図", "百鬼图"),
    ("餓鬼草紙", "饿鬼草纸"),
    ("地獄草紙", "地狱草纸"),
    ("九相図", "九相图"),
    ("九相詩絵巻", "九相诗绘卷"),
    ("洛中洛外図屏風", "洛中洛外图屏风"),
    ("絵師草紙", "绘师草纸"),
    ("直幹申文絵詞", "直干申文绘词"),
    ("付喪神絵巻", "付丧神绘卷"),
    ("起草紙", "草纸"),
    ("平安時代", "平安时代"),
    ("鎌倉時代", "镰仓时代"),
    ("室町時代", "室町时代"),
    ("安土桃山時代", "安土桃山时代"),
    ("江戸時代", "江户时代"),
    ("絵巻物", "绘卷"),
    ("絵巻", "绘卷"),
    ("屏風", "屏风"),
    ("掛幅", "挂轴"),
    ("甲巻", "甲卷"),
    ("乙巻", "乙卷"),
    ("丙巻", "丙卷"),
    ("丁巻", "丁卷"),
    ("東京国立博物館", "东京国立博物馆"),
    ("奈良国立博物館", "奈良国立博物馆"),
    ("京都国立博物館", "京都国立博物馆"),
    ("国立歴史民俗博物館", "国立历史民俗博物馆"),
    ("作者不詳", "作者不详"),
    ("不詳", "不详"),
    ("付喪神", "付丧神"),
    ("鳥獣", "鸟兽"),
    ("戯画", "戏画"),
    ("描く", "描绘"),
]

ERA_ZH = {
    "平安": "平安",
    "鎌倉": "镰仓",
    "室町": "室町",
    "安土桃山": "安土桃山",
    "江戸": "江户",
    "明治": "明治",
    "昭和": "昭和",
    "kamakura": "镰仓",
    "heian": "平安",
    "heiann": "平安",
    "edo": "江户",
    "muromachi": "室町",
}

TYPE_ZH = {"絵巻": "绘卷", "emaki": "绘卷", "屏风": "屏风", "byobu": "屏风", "掛幅": "挂轴"}

# Hard-coded metadata for commented-only scroll configs
WITHDRAWN_META_ZH: dict[str, dict[str, str]] = {
    "frolicking-animals-and-tengu-goblins": {
        "title_zh": "鸟兽戏画与天狗（檀香山美术馆）",
        "desc_zh": "檀香山美术馆所藏18世纪作品《嬉戏的动物与天狗》。前半描绘天狗行进，后半以鸟兽戏画风格绘出拟人化动物的嬉闹，为水墨淡彩绘卷。",
        "author_zh": "作者不详",
        "era_zh": "江户",
        "type_zh": "绘卷",
        "sourceImage_zh": "檀香山美术馆",
        "sourceAuthor_zh": "檀香山美术馆",
    },
    "jigokusoushi-genke": {
        "title_zh": "地狱草纸（原家本）",
        "desc_zh": "据阇那崛多汉译《起世经》所绘十六小地狱，奈良国立博物馆所藏重要文化财（原家旧藏本）。",
        "author_zh": "不详",
        "era_zh": "平安",
        "type_zh": "绘卷",
        "sourceImage_zh": "地狱草纸（ColBase）",
        "sourceAuthor_zh": "奈良国立博物馆",
    },
}

STATIC_ZH: dict[str, str] = {
    "author:藤原信実（緑栄斉道模）": "藤原信实（绿荣齐道模）",
    "author:Anonymous": "不详",
    "author:作者不詳": "作者不详",
}


def _parse_commented_meta(yaml_path: Path) -> dict[str, str]:
    if not yaml_path.is_file():
        return {}
    meta: dict[str, str] = {}
    for line in yaml_path.read_text(encoding="utf-8").splitlines():
        m = _META_COMMENT_RE.match(line)
        if m:
            key, val = m.group(1), m.group(2).strip().strip('"')
            meta[key] = val
    return meta


def _load_yaml_meta(scroll_id: str) -> dict[str, str]:
    path = SCROLLS / scroll_id / "scroll_config.yaml"
    import yaml

    data = yaml.safe_load(path.read_text(encoding="utf-8")) if path.is_file() else None
    if isinstance(data, dict) and isinstance(data.get("metadata"), dict):
        return {k: str(v) for k, v in data["metadata"].items() if v is not None}
    return _parse_commented_meta(path)


def _apply_glossary(text: str) -> str:
    out = text
    for src, dst in GLOSSARY:
        out = out.replace(src, dst)
    return out


def _translate(text: str, source: str = "auto") -> str:
    text = text.strip()
    if not text:
        return ""
    q = urllib.parse.quote(text[:4800])
    url = (
        "https://translate.googleapis.com/translate_a/single"
        f"?client=gtx&sl={source}&tl=zh-CN&dt=t&q={q}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    parts = [chunk[0] for chunk in payload[0] if chunk[0]]
    return _apply_glossary("".join(parts))


def _pick_source(ctx: dict, field: str) -> tuple[str, str]:
    """Return (source_lang, text)."""
    fk = field.rsplit(".", 1)[-1]
    if fk == "era_zh":
        return "fixed", ctx.get("era") or ctx.get("eraen") or ""
    if fk == "type_zh":
        return "fixed", ctx.get("type") or ctx.get("typeen") or ""
    if fk == "author_zh":
        return "ja", ctx.get("author") or ctx.get("authoren") or ""
    if fk == "sourceAuthor_zh":
        return "ja", ctx.get("sourceAuthor") or ctx.get("authoren") or ""
    if fk == "sourceImage_zh":
        return "ja", ctx.get("sourceImage") or ""
    if "desc" in fk or fk == "desc_zh":
        if ctx.get("descen"):
            return "en", ctx["descen"]
        return "ja", ctx.get("desc") or ""
    if "title" in fk:
        if ctx.get("titleen"):
            return "en", ctx["titleen"]
        return "ja", ctx.get("title") or ctx.get("name") or ""
    if fk == "name_zh":
        if ctx.get("nameen"):
            return "en", ctx["nameen"]
        return "ja", ctx.get("name") or ""
    if ctx.get("descen"):
        return "en", ctx["descen"]
    if ctx.get("desc"):
        return "ja", ctx["desc"]
    if ctx.get("titleen"):
        return "en", ctx["titleen"]
    if ctx.get("title"):
        return "ja", ctx["title"]
    return "ja", ""


def _enrich_context(scroll_id: str, field: str, ctx: dict) -> dict:
    if ctx:
        return ctx
    meta = _load_yaml_meta(scroll_id)
    fk = field.rsplit(".", 1)[-1]
    base = fk.replace("_zh", "")
    enriched: dict[str, str] = {}
    if base in meta:
        enriched[base] = meta[base]
    if base == "title" and meta.get("titleen"):
        enriched["titleen"] = meta["titleen"]
    en_key = f"{base}en"
    if meta.get(en_key):
        enriched[en_key] = meta[en_key]
    if base == "desc" and meta.get("descen"):
        enriched["descen"] = meta["descen"]
    return enriched


def fill_entry(scroll_id: str, field: str, ctx: dict) -> str:
    meta_key = field.replace("metadata.", "")
    withdrawn = WITHDRAWN_META_ZH.get(scroll_id, {})
    if field.startswith("metadata.") and meta_key in withdrawn:
        return withdrawn[meta_key]

    ctx = _enrich_context(scroll_id, field, ctx)
    lang, text = _pick_source(ctx, field)
    fk = field.rsplit(".", 1)[-1]

    if fk == "era_zh":
        for key in (ctx.get("era"), ctx.get("eraen"), text):
            if key and key in ERA_ZH:
                return ERA_ZH[key]
        return _translate(text or "平安", "ja") if text else "不详"

    if fk == "type_zh":
        for key in (ctx.get("type"), ctx.get("typeen"), text):
            if key and key in TYPE_ZH:
                return TYPE_ZH[key]
        return "绘卷"

    if fk == "author_zh" and not text.strip():
        return "不详"
    if fk == "sourceAuthor_zh" and not text.strip():
        m = _load_yaml_meta(scroll_id)
        if m.get("sourceImage"):
            return _translate(m["sourceImage"], "ja")
        return "不详"

    if fk == "desc_zh" and not text.strip():
        return ""

    static_key = f"author:{text}"
    if static_key in STATIC_ZH:
        return STATIC_ZH[static_key]

    if not text.strip():
        return ""

    sl = "en" if lang == "en" else "ja"
    try:
        out = _translate(text, sl)
    except Exception as exc:  # noqa: BLE001
        print(f"  translate fail {scroll_id} {field}: {exc}")
        out = ""
    time.sleep(0.08)
    return out


def main() -> None:
    with BATCH_PATH.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    entries = payload["entries"]
    filled = 0
    for i, entry in enumerate(entries):
        if str(entry.get("value", "")).strip():
            continue
        val = fill_entry(entry["scroll_id"], entry["field"], entry.get("context") or {})
        entry["value"] = val
        filled += 1
        if (i + 1) % 50 == 0:
            print(f"  progress {i + 1}/{len(entries)}")
    empty = sum(1 for e in entries if not str(e.get("value", "")).strip())
    with BATCH_PATH.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    print(f"Filled {filled} entries; empty remaining: {empty}")


if __name__ == "__main__":
    main()