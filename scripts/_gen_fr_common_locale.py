#!/usr/bin/env python3
"""One-off: generate public/locales/fr/common.json from en with French translations."""
from __future__ import annotations

import json
import re
import time
from copy import deepcopy
from pathlib import Path

try:
    from deep_translator import GoogleTranslator
except ImportError:
    import subprocess
    subprocess.check_call(["pip", "install", "-q", "deep-translator"])
    from deep_translator import GoogleTranslator

BASE = Path(__file__).resolve().parents[1] / "public/locales"
EN_PATH = BASE / "en/common.json"
FR_PATH = BASE / "fr/common.json"

KEEP_EN_PATHS = {
    "meta.siteLang",
    "meta.siteLocale",
    "personname.worksTitleEn",
    "personname.noWorksEn",
    "languageSwitcher.en.short",
    "languageSwitcher.en.ariaLabel",
    "languageSwitcher.ja.short",
    "languageSwitcher.ja.ariaLabel",
    "languageSwitcher.zhHans.short",
    "languageSwitcher.zhHans.ariaLabel",
}

KEEP_EN_VALUES = {"Emakimono Viewer"}

MANUAL: dict[str, str] = {
    "meta.siteLang": "fr",
    "meta.siteLocale": "fr_FR",
    "header.siteTitle": "Emakimono Viewer",
    "home.metaTitle": "Emakimono Viewer",
    "meta.siteTitle": "Emakimono Viewer",
    "personname.worksTitleEn": "登場する絵巻",
    "personname.noWorksEn": "この人物が登場する絵巻は準備中です。",
    "languageSwitcher.en.short": "EN",
    "languageSwitcher.en.ariaLabel": "English",
    "languageSwitcher.ja.short": "JA",
    "languageSwitcher.ja.ariaLabel": "日本語",
    "languageSwitcher.zhHans.short": "简体",
    "languageSwitcher.zhHans.ariaLabel": "简体中文",
    "languageSwitcher.fr.short": "FR",
    "languageSwitcher.fr.ariaLabel": "Français",
}


def leaves(d: object, p: str = "") -> list[tuple[str, object]]:
    if isinstance(d, dict):
        out: list[tuple[str, object]] = []
        for k, v in d.items():
            out.extend(leaves(v, f"{p}.{k}" if p else k))
        return out
    return [(p, d)]


def set_path(root: dict, path: str, value: object) -> None:
    parts = path.split(".")
    cur = root
    for part in parts[:-1]:
        cur = cur[part]
    cur[parts[-1]] = value


def should_skip_translate(path: str, value: str) -> bool:
    if path in KEEP_EN_PATHS or path in MANUAL:
        return True
    if path.endswith("siteTitle") and value in KEEP_EN_VALUES:
        return True
    if "url" in path.lower():
        return True
    if value.startswith("http"):
        return True
    if path.startswith("copyright.sections") and path.endswith(".name"):
        return True
    return False


def protect_placeholders(text: str) -> tuple[str, list[str]]:
    found = re.findall(r"\{\{[^}]+\}\}", text)
    protected = text
    tokens: list[str] = []
    for i, ph in enumerate(found):
        tok = f"__PH{i}__"
        tokens.append(ph)
        protected = protected.replace(ph, tok, 1)
    return protected, tokens


def restore_placeholders(text: str, tokens: list[str]) -> str:
    for i, ph in enumerate(tokens):
        text = text.replace(f"__PH{i}__", ph)
    return text


def translate_text(translator: GoogleTranslator, text: str) -> str:
    if not text.strip() or text.isascii() and len(text) < 3:
        pass
    protected, tokens = protect_placeholders(text)
    # Split HTML-ish: translate text segments between tags
    if "<" in protected and ">" in protected:
        parts = re.split(r"(<[^>]+>)", protected)
        out_parts = []
        for part in parts:
            if part.startswith("<") and part.endswith(">"):
                out_parts.append(part)
            elif part.strip():
                try:
                    out_parts.append(translator.translate(part))
                except Exception:
                    out_parts.append(part)
                time.sleep(0.05)
            else:
                out_parts.append(part)
        result = "".join(out_parts)
    else:
        try:
            result = translator.translate(protected)
        except Exception:
            result = protected
        time.sleep(0.05)
    return restore_placeholders(result, tokens)


def main() -> None:
    en = json.loads(EN_PATH.read_text(encoding="utf-8"))
    # Start from current fr file if partially translated (preserves manual work)
    if FR_PATH.exists():
        fr = json.loads(FR_PATH.read_text(encoding="utf-8"))
    else:
        fr = deepcopy(en)

    translator = GoogleTranslator(source="en", target="fr")
    en_leaves = dict(leaves(en))
    fr_leaves = dict(leaves(fr))

    for path, en_val in en_leaves.items():
        if not isinstance(en_val, str):
            continue
        if path in MANUAL:
            set_path(fr, path, MANUAL[path])
            continue
        if should_skip_translate(path, en_val):
            set_path(fr, path, en_val)
            continue
        cur = fr_leaves.get(path, en_val)
        if cur != en_val:
            continue  # already translated manually
        if cur == en_val:
            set_path(fr, path, translate_text(translator, en_val))

    # Terminology pass (emaki / paravent / kotobagaki)
    for path, val in dict(leaves(fr)).items():
        if not isinstance(val, str):
            continue
        v = val
        v = v.replace("rouleaux peints peints", "rouleaux peints")
        v = re.sub(r"picture scroll", "rouleau peint (emaki)", v, flags=re.I)
        v = re.sub(r"picture scrolls", "rouleaux peints (emaki)", v, flags=re.I)
        v = re.sub(r"\bfolding screen\b", "paravent (byōbu)", v, flags=re.I)
        v = re.sub(r"\bfolding screens\b", "paravents (byōbu)", v, flags=re.I)
        v = re.sub(r"\bcaptions\b", "kotobagaki (textes descriptifs)", v, flags=re.I)
        v = re.sub(r"\bCaption\b", "Kotobagaki", v)
        if v != val:
            set_path(fr, path, v)

    FR_PATH.write_text(json.dumps(fr, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Wrote", FR_PATH)


if __name__ == "__main__":
    main()