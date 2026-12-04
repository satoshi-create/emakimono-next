#!/usr/bin/env python3
"""Merge tmp/initial_8_scroll_zh.json into scroll-texts JSON (title_zh, desc_zh only)."""
from __future__ import annotations

import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
TEXT_DIR = REPO / "src/data/scroll-texts"
DATA_PATH = REPO / "tmp/initial_8_scroll_zh.json"

TARGETS = [
    "Chōjū-jinbutsu-giga_first.json",
    "Chōjū-jinbutsu-giga_second.json",
    "Chōjū-jinbutsu-giga_third.json",
    "Chōjū-jinbutsu-giga_fourth.json",
    "kusouzumaki.json",
    "kusouzu_kobayasieieitaku.json",
    "kusoushiemaki.json",
    "nine-stages-of-decay-empress-danrin.json",
]


def main() -> int:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    total = 0
    for filename in TARGETS:
        if filename not in data:
            errors.append(f"missing bundle: {filename}")
            continue
        path = TEXT_DIR / filename
        scenes = json.loads(path.read_text(encoding="utf-8"))
        by_chapter = {str(e["chapter"]): e for e in data[filename]}
        if len(by_chapter) != len(data[filename]):
            errors.append(f"duplicate chapter keys in {filename}")
        for scene in scenes:
            ch = str(scene.get("chapter", ""))
            if ch not in by_chapter:
                errors.append(f"{filename}: no zh for chapter {ch!r}")
                continue
            zh = by_chapter[ch]
            t, d = zh.get("title_zh", "").strip(), zh.get("desc_zh", "").strip()
            if not t or not d:
                errors.append(f"{filename} chapter {ch}: empty title_zh or desc_zh")
            scene["title_zh"] = t
            scene["desc_zh"] = d
            total += 1
        path.write_text(
            json.dumps(scenes, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    if errors:
        for e in errors:
            print(e, file=sys.stderr)
        return 1
    if total != 82:
        print(f"expected 82 scenes, got {total}", file=sys.stderr)
        return 1
    print(f"OK: applied zh to {total} scenes in {len(TARGETS)} files")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())