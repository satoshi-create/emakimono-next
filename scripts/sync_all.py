#!/usr/bin/env python3
"""
sync_all.py — Unified pipeline for emakimono-next.

Reads an extended scroll_config.yaml and:
  1. Uploads images to Cloudinary  (via sync_scroll.py)
  2. Updates dataEmakis.json with new metadata + Cloudinary URLs
  3. Upserts scroll-metadata.json for this scroll (or full rebuild with --regenerate-cache)
  4. Generates scroll-texts/{titleen}.json from scenes[].text (when present)

Usage:
  python scripts/sync_all.py [path/to/scroll_config.yaml]

Env:
  CLOUDINARY_URL  (required for upload)
  SCROLL_IMAGES_DIR  (optional; auto-detects scrolls/{scroll_id}/images/)
  SYNC_UPLOAD_WORKERS / SYNC_UPLOAD_TIMEOUT / SYNC_UPLOAD_RETRIES  (see sync_scroll.py)

Flags:
  --dry-run           Print plan without uploading or writing files
  --skip-upload       Skip Cloudinary upload (update JSON only)
  --force-upload      Re-upload all images even if unchanged on Cloudinary
  --remote-check      Query Cloudinary when local .upload-cache.json misses
  --workers N         Parallel upload threads (default: 3)
  --skip-cache        Skip scroll-metadata update
  --skip-text         Skip scroll-texts JSON generation
  --regenerate-cache  Rebuild entire cache from all JSON (default: upsert one entry)
  --preflight         Run preflight checks only (no upload, no file writes)
  --skip-preflight    Skip preflight validation before sync
  --skip-postflight   Skip post-sync JSON validation (not recommended)
"""

from __future__ import annotations

import datetime
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import yaml

# We reuse sync_scroll's helpers
import preflight_scroll as pf
import sync_scroll as ss  # noqa: N812
from scroll_checks.i18n_keys import (
    copy_spot_i18n_fields,
    is_empty_i18n_merge_value,
    is_spot_name_i18n_key,
    merge_preserve_i18n_fields,
    metadata_i18n_keys,
    scene_has_any_title_i18n,
    scene_title_i18n_keys,
    text_keys_for_scene_has_text,
    text_layer_i18n_keys,
)

# ---------------------------------------------------------------------------
# 1. 境界定義・定数（YAML自動アップロード契約）
# scroll_config.yaml → sync_all.py が local-data/pipeline/dataEmakis.json を更新し、
# フロント正本 scroll-metadata.json へ upsert（既定）または regenerate_cache 経由で全件再生成。
# scroll-texts/{titleen}.json も同一パイプラインで scenes[].text から出力する。
# ---------------------------------------------------------------------------

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_EMAKIS_PATH = REPO_ROOT / "local-data/pipeline/dataEmakis.json"
CACHE_DIR = REPO_ROOT / "src/data/scroll-metadata"
SCROLLS_CACHE_DIR = CACHE_DIR / "scrolls"
ORDER_JSON_PATH = SCROLLS_CACHE_DIR / "_order.json"
EMAKI_TEXT_DIR = REPO_ROOT / "src/data/scroll-texts"
GENERATE_CACHE_SCRIPT = REPO_ROOT / "src/script/generateImageMetadata.js"
CACHE_PATH = CACHE_DIR / "scroll-metadata.json"
PERSON_PROFILES_PATH = REPO_ROOT / "src/data/persons/profiles.json"

# スクリプトが YAML から生成しないフィールドは、再 sync 時も既存 JSON の値を保持する
# （personname / kusouzuslug / genjieslug / sourceAuthor 等を手編集していても消えないようにする）


# ---------------------------------------------------------------------------
# 2. scroll-metadata 書き込み（dataEmakis エントリ → キャッシュ形式・upsert）
# フロントは @/data/scroll-metadata/scroll-metadata.json を静的 import するため、
# キー構造（titleen / emakis[] / srcWidth 等）を変えないこと。
# ---------------------------------------------------------------------------

def data_entry_to_cache_entry(entry: dict) -> dict:
    """Convert a dataEmakis entry to scroll-metadata format."""
    emakis = []
    for emaki in entry.get("emakis", []):
        cached = dict(emaki)
        src = cached.get("src", "")
        storage = cached.get("storage") or entry.get("storage")
        is_r2_webp = isinstance(src, str) and src.endswith(".webp")
        if isinstance(src, str) and src.startswith("/") and (
            cached.get("config") == "cloudinary"
            or storage == "r2"
            or is_r2_webp
        ):
            cached["src"] = src.lstrip("/")
        if cached.get("srcWidth") == "":
            cached["srcWidth"] = 0
        if cached.get("srcHeight") == "":
            cached["srcHeight"] = 0
        if cached.get("cat") == "image" and cached.get("config") == "cloudinary":
            cached["srcWidth"] = int(cached.get("srcWidth") or 0)
            cached["srcHeight"] = int(cached.get("srcHeight") or 0)
        emakis.append(cached)
    return {**entry, "emakis": emakis}


def _read_order_list() -> list[str]:
    if not ORDER_JSON_PATH.is_file():
        return []
    with ORDER_JSON_PATH.open("r", encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, list) else []


def _write_order_list(order: list[str]) -> None:
    SCROLLS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    with ORDER_JSON_PATH.open("w", encoding="utf-8") as handle:
        json.dump(order, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def _load_scroll_cache_entry(titleen: str) -> dict | None:
    scroll_path = SCROLLS_CACHE_DIR / f"{titleen}.json"
    if not scroll_path.is_file():
        return None
    with scroll_path.open("r", encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, dict) else None


def _merge_spots_i18n(new_spots: list[dict], old_spots: list[dict]) -> list[dict]:
    by_id = {
        str(spot["id"]): spot
        for spot in old_spots
        if isinstance(spot, dict) and spot.get("id")
    }
    merged_spots: list[dict] = []
    for idx, spot in enumerate(new_spots):
        if not isinstance(spot, dict):
            merged_spots.append(spot)
            continue
        out = dict(spot)
        old = by_id.get(str(spot.get("id")))
        if old is None and idx < len(old_spots) and isinstance(old_spots[idx], dict):
            old = old_spots[idx]
        if isinstance(old, dict):
            for key, value in old.items():
                if not is_spot_name_i18n_key(key):
                    continue
                if is_empty_i18n_merge_value(value):
                    continue
                if key not in out or is_empty_i18n_merge_value(out.get(key)):
                    out[key] = value
        merged_spots.append(out)
    return merged_spots


def _merge_emakis_i18n(new_emakis: list[dict], old_emakis: list[dict]) -> list[dict]:
    if not old_emakis:
        return new_emakis
    by_name: dict[str, dict] = {}
    for slot in old_emakis:
        if isinstance(slot, dict) and slot.get("name"):
            by_name[str(slot["name"])] = slot
    merged: list[dict] = []
    for idx, slot in enumerate(new_emakis):
        if not isinstance(slot, dict):
            merged.append(slot)
            continue
        out = dict(slot)
        old_slot: dict | None = old_emakis[idx] if idx < len(old_emakis) else None
        if not isinstance(old_slot, dict):
            old_slot = None
        name = out.get("name")
        if isinstance(name, str) and name and name in by_name:
            old_slot = by_name[name]
        if isinstance(old_slot, dict):
            merge_preserve_i18n_fields(out, old_slot)
            new_spots = out.get("spots")
            old_spots = old_slot.get("spots")
            if isinstance(new_spots, list) and isinstance(old_spots, list):
                out["spots"] = _merge_spots_i18n(new_spots, old_spots)
        merged.append(out)
    return merged


def _merge_text_json_entries(new_entries: list[dict], existing_entries: list[dict]) -> list[dict]:
    by_chapter = {
        str(row.get("chapter")): row for row in existing_entries if isinstance(row, dict)
    }
    merged: list[dict] = []
    for entry in new_entries:
        out = dict(entry)
        old = by_chapter.get(str(entry.get("chapter")))
        if isinstance(old, dict):
            merge_preserve_i18n_fields(out, old)
        merged.append(out)
    return merged


def upsert_cache_entry(new_entry: dict, dry_run: bool = False) -> None:
    """Insert or replace one scroll in scrolls/{titleen}.json; append titleen to _order.json if new."""
    cache_entry = data_entry_to_cache_entry(new_entry)
    titleen = cache_entry["titleen"]
    scroll_path = SCROLLS_CACHE_DIR / f"{titleen}.json"
    replaced = scroll_path.is_file()
    order = _read_order_list()
    order_append = titleen not in order

    if dry_run:
        action = "replace" if replaced else "write"
        order_note = " and append _order.json" if order_append else ""
        print(f"  [dry-run] Would {action} scrolls/{titleen}.json{order_note}")
        return

    if scroll_path.is_file():
        with scroll_path.open("r", encoding="utf-8") as handle:
            existing = json.load(handle)
        if isinstance(existing, dict):
            if existing.get("publishedAt"):
                cache_entry["publishedAt"] = existing["publishedAt"]
            merge_preserve_i18n_fields(cache_entry, existing)
            if isinstance(cache_entry.get("emakis"), list) and isinstance(
                existing.get("emakis"), list
            ):
                cache_entry["emakis"] = _merge_emakis_i18n(
                    cache_entry["emakis"], existing["emakis"]
                )
    if not cache_entry.get("publishedAt"):
        cache_entry["publishedAt"] = datetime.date.today().isoformat()

    SCROLLS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    with scroll_path.open("w", encoding="utf-8") as handle:
        json.dump(cache_entry, handle, ensure_ascii=False, indent=2)
        handle.write("\n")

    if order_append:
        _write_order_list([*order, titleen])

    action = "Replaced" if replaced else "Wrote"
    print(f"  {action} scrolls/{titleen}.json")


# ---------------------------------------------------------------------------
#  scroll-texts from scenes[].text
# ---------------------------------------------------------------------------

def text_json_path(titleen: str) -> Path:
    return EMAKI_TEXT_DIR / f"{titleen}.json"


def scene_has_text(scene: dict) -> bool:
    text = scene.get("text") or {}
    return any(str(text.get(k, "")).strip() for k in text_keys_for_scene_has_text())


def scene_includes_text_json_entry(scene: dict) -> bool:
    """True when a scene should appear in scroll-texts (body text and/or chapter title)."""
    if scene_has_text(scene):
        return True
    if (
        str(scene.get("title", "")).strip()
        or str(scene.get("titleen", "")).strip()
        or scene_has_any_title_i18n(scene)
    ):
        return True
    return False


def _normalize_text_value(value: str) -> str:
    return value.strip() if isinstance(value, str) else value


def _text_json_chapter_key(scene: dict) -> str:
    """Viewer lookup key: always scene id (1 entry per scene; matches ekotoba.chapter)."""
    return str(scene["id"])


def build_text_json(config: dict) -> list[dict]:
    """Build scroll-texts JSON array from scenes[].text in scroll_config.yaml.

    One entry per scene (``chapter`` = scene id). Optional ``genji_chapter`` is
    stored for 54帖マスター title lookup; it is not the text-JSON key.
    """
    entries: list[dict] = []
    for scene in ss.get_scenes_config(config):
        if not scene_includes_text_json_entry(scene):
            continue
        text = scene.get("text") or {}
        entry: dict = {
            "chapter": _text_json_chapter_key(scene),
            "title": _normalize_text_value(
                text.get("title") or scene.get("title", "")
            ),
            "gendaibun": _normalize_text_value(text.get("gendaibun", "")),
            "kobun": _normalize_text_value(text.get("kobun", "")),
            "desc": _normalize_text_value(text.get("desc", "")),
        }
        if scene.get("titleen"):
            entry["titleen"] = scene["titleen"]
        for key in scene_title_i18n_keys():
            val = _normalize_text_value(text.get(key) or scene.get(key, ""))
            if val:
                entry[key] = val
        if scene.get("genji_chapter") is not None:
            entry["genji_chapter"] = str(scene["genji_chapter"])
        if text.get("gendaibunen"):
            entry["gendaibunen"] = _normalize_text_value(text["gendaibunen"])
        if text.get("kobunen"):
            entry["kobunen"] = _normalize_text_value(text["kobunen"])
        if text.get("descen"):
            entry["descen"] = _normalize_text_value(text["descen"])
        for key in text_layer_i18n_keys():
            if key.startswith("desc") and text.get(key):
                entry[key] = _normalize_text_value(text[key])
        entries.append(entry)
    return entries


def write_text_json(config: dict, dry_run: bool = False) -> list[dict]:
    """Write scroll-texts/{titleen}.json from YAML scenes[].text."""
    meta = config.get("metadata", {})
    titleen = meta.get("titleen", "")
    if not titleen:
        print("  Skipped: metadata.titleen is missing")
        return []

    entries = build_text_json(config)
    path = text_json_path(titleen)
    kotobagaki = meta.get("kotobagaki", False)

    if not entries:
        if kotobagaki:
            print(f"  Warning: kotobagaki=true but no scenes[].text found for '{titleen}'")
        else:
            print(f"  No scenes[].text — skipped scroll-texts for '{titleen}'")
        return []

    if dry_run:
        print(f"  [dry-run] Would write {len(entries)} chapter(s) to {path}")
        for e in entries:
            preview = (e.get("gendaibun") or "")[:40].replace("\n", " ")
            print(f"    chapter {e['chapter']}: {e.get('title', '')[:50]} … {preview!r}")
        return entries

    if path.is_file():
        with open(path, "r", encoding="utf-8") as handle:
            existing_rows = json.load(handle)
        if isinstance(existing_rows, list):
            entries = _merge_text_json_entries(entries, existing_rows)

    EMAKI_TEXT_DIR.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(entries, f, ensure_ascii=False, indent=2)
    print(f"  Wrote {len(entries)} chapter(s) to {path}")
    return entries


def _image_row_to_src(ir: dict) -> str:
    src = ir.get("src", "")
    if src and not str(src).startswith("/"):
        return f"/{src}"
    return src or ""


def _build_image_emaki_slot(ir: dict, spots: list[dict] | None = None) -> dict:
    slot = {
        "cat": "image",
        "chapter": "",
        "config": "cloudinary" if ir.get("src") else "",
        "src": _image_row_to_src(ir),
        "name": ir["public_id"],
        "srcHeight": str(ir["height"]) if ir.get("height") else "",
        "srcWidth": str(ir["width"]) if ir.get("width") else "",
    }
    # 名所スポットピン（屏風等）。空なら鍵自体を付けない（絵巻の JSON を汚さない）
    if spots:
        slot["spots"] = spots
    return slot


def _build_ekotoba_emaki_slot(scene: dict, ir: dict | None = None) -> dict:
    # chapter = scene id（scroll-texts と一致）。源氏帖番号は genji_chapter に分離。
    ekotoba: dict = {
        "cat": "ekotoba",
        "chapter": str(scene["id"]),
        "config": "",
        "src": "",
        "name": "",
        "srcHeight": "",
        "srcWidth": "",
    }
    if scene.get("genji_chapter") is not None:
        ekotoba["genji_chapter"] = str(scene["genji_chapter"])
    if ir is not None:
        ekotoba["config"] = "cloudinary" if ir.get("src") else ""
        ekotoba["src"] = _image_row_to_src(ir)
        ekotoba["name"] = ir["public_id"]
        ekotoba["srcHeight"] = str(ir["height"]) if ir.get("height") else ""
        ekotoba["srcWidth"] = str(ir["width"]) if ir.get("width") else ""
    return ekotoba


def _scene_spot_map(scene: dict, image_slot_rows: list[dict]) -> dict[int, list[dict]]:
    """scene の spots を global index ごとに振り分ける（YAML → emakis[].spots）。

    - spot.index でスライス（扇）を指定。未指定は段の先頭スライスへ寄せる
    - 1段 = 複数スライス（屏風の 1段 = 2扇 等）でも扇単位でピンを置ける
    - ビューアへ渡すキーは id / name / nameen（任意）/ x / y（index は振り分け専用）
    - nameen: 英語ロケール表示用のスポット名。未指定ならビューア側で name へフォールバック
    - 画像スロットに存在しない index は誤ピン防止のためエラーで止める
    """
    raw_spots = scene.get("spots") or []
    if not raw_spots or not image_slot_rows:
        return {}
    valid_indexes = {ir["index"] for ir in image_slot_rows}
    first_index = image_slot_rows[0]["index"]
    out: dict[int, list[dict]] = {}
    for spot in raw_spots:
        if not isinstance(spot, dict):
            continue
        spot_id = spot.get("id")
        name = spot.get("name")
        x, y = spot.get("x"), spot.get("y")
        if not spot_id or not name:
            continue
        if not isinstance(x, (int, float)) or not isinstance(y, (int, float)):
            raise ValueError(
                f"Scene id={scene['id']}: spot {spot_id!r} needs numeric x / y (%)"
            )
        raw_index = spot.get("index")
        try:
            target = int(raw_index) if raw_index is not None else first_index
        except (TypeError, ValueError) as exc:
            raise ValueError(
                f"Scene id={scene['id']}: spot {spot_id!r} has non-numeric index {raw_index!r}"
            ) from exc
        if target not in valid_indexes:
            raise ValueError(
                f"Scene id={scene['id']}: spot {spot_id!r} index {target} is not an "
                f"image slot (expected one of {sorted(valid_indexes)})"
            )
        spot_entry = {"id": str(spot_id), "name": str(name), "x": x, "y": y}
        copy_spot_i18n_fields(spot, spot_entry)
        out.setdefault(target, []).append(spot_entry)
    return out


def _build_emakis_default(config: dict, image_rows: list[dict]) -> list[dict]:
    """Standard layout: empty ekotoba per scene + all range images as image slots."""
    emakis: list[dict] = []
    for scene in ss.get_scenes_config(config):
        start_global, end_global = scene["range"]
        scene_rows = sorted(
            (ir for ir in image_rows if start_global <= ir["index"] <= end_global),
            key=lambda x: x["index"],
        )
        emakis.append(_build_ekotoba_emaki_slot(scene))
        spots_by_index = _scene_spot_map(scene, scene_rows)
        for ir in scene_rows:
            emakis.append(
                _build_image_emaki_slot(ir, spots_by_index.get(ir["index"]))
            )
    return emakis


def _build_emakis_explicit(config: dict, image_rows: list[dict]) -> list[dict]:
    """Per-index slot layout via scenes[].slots (image | ekotoba).

    Preserves scene range / chapter ids for upload public_ids while allowing
    non-alternating kotobagaki patterns (e.g. 絵師草紙: 絵→词書→絵×n).

    When a scene has no ``ekotoba`` slot (painting-only), prepend a text-only
    ekotoba marker so the commentary bar / chapter nav still get ``chapter``.
    """
    emakis: list[dict] = []
    for scene in ss.get_scenes_config(config):
        start_global, end_global = scene["range"]
        slots = scene.get("slots") or []
        scene_rows = sorted(
            (ir for ir in image_rows if start_global <= ir["index"] <= end_global),
            key=lambda x: x["index"],
        )
        if not scene_rows:
            continue
        if len(slots) != len(scene_rows):
            raise ValueError(
                f"Scene id={scene['id']} range [{start_global}, {end_global}]: "
                f"slots length {len(slots)} != image count {len(scene_rows)}"
            )
        if "ekotoba" not in slots:
            emakis.append(_build_ekotoba_emaki_slot(scene, None))
        image_slot_rows = [
            ir for slot_type, ir in zip(slots, scene_rows, strict=True) if slot_type == "image"
        ]
        spots_by_index = _scene_spot_map(scene, image_slot_rows)
        for slot_type, ir in zip(slots, scene_rows, strict=True):
            if slot_type == "ekotoba":
                emakis.append(_build_ekotoba_emaki_slot(scene, ir))
            elif slot_type == "image":
                emakis.append(
                    _build_image_emaki_slot(ir, spots_by_index.get(ir["index"]))
                )
            else:
                raise ValueError(
                    f"Scene id={scene['id']}: invalid slot {slot_type!r} "
                    f"(expected 'image' or 'ekotoba')"
                )
    return emakis


def _build_emakis_alternating(config: dict, image_rows: list[dict]) -> list[dict]:
    """Kotobagaki layout: odd global indices → ekotoba+src, even → image (per scene range).

    Scene flag ``ekotoba_src: false`` — text-only ekotoba (no kotobagaki image) then all
    indices in range as image slots (e.g. 狐狼地獄: 词書なし + 絵画13).
    """
    emakis: list[dict] = []
    for scene in ss.get_scenes_config(config):
        start_global, end_global = scene["range"]
        scene_rows = sorted(
            (ir for ir in image_rows if start_global <= ir["index"] <= end_global),
            key=lambda x: x["index"],
        )
        if not scene_rows:
            continue
        if scene.get("ekotoba_src") is False:
            emakis.append(_build_ekotoba_emaki_slot(scene, None))
            spots_by_index = _scene_spot_map(scene, scene_rows)
            for ir in scene_rows:
                emakis.append(
                    _build_image_emaki_slot(ir, spots_by_index.get(ir["index"]))
                )
            continue
        start_odd = scene_rows[0]["index"] % 2 == 1
        image_slot_rows = [
            ir
            for i, ir in enumerate(scene_rows)
            if not ((start_odd and i % 2 == 0) or (not start_odd and i % 2 == 1))
        ]
        spots_by_index = _scene_spot_map(scene, image_slot_rows)
        for i, ir in enumerate(scene_rows):
            is_ekotoba = (start_odd and i % 2 == 0) or (not start_odd and i % 2 == 1)
            if is_ekotoba:
                emakis.append(_build_ekotoba_emaki_slot(scene, ir))
            else:
                emakis.append(
                    _build_image_emaki_slot(ir, spots_by_index.get(ir["index"]))
                )
    return emakis


def _merge_existing_image_src(emakis: list[dict], existing_entry: dict | None) -> list[dict]:
    """When skipping upload, preserve Cloudinary src/dimensions from an existing entry by name."""
    if not existing_entry:
        return emakis
    by_name: dict[str, dict] = {}
    for slot in existing_entry.get("emakis", []):
        name = slot.get("name")
        if name:
            by_name[name] = slot
    merged: list[dict] = []
    for slot in emakis:
        out = dict(slot)
        name = out.get("name")
        if name and name in by_name:
            old = by_name[name]
            for key in ("src", "srcSp", "srcTb", "srcWidth", "srcHeight", "config", "load"):
                if old.get(key) not in (None, ""):
                    out[key] = old[key]
        merged.append(out)
    return merged


def _load_person_profiles() -> list[dict]:
    """personprofiles.json（人物プロフィール正本）。無ければ空リスト。"""
    if not PERSON_PROFILES_PATH.exists():
        return []
    with open(PERSON_PROFILES_PATH, "r", encoding="utf-8") as handle:
        return json.load(handle)


def _build_personname(spec, profiles: list[dict]) -> list[dict]:
    """metadata.personname を dataEmakis.json 形式へ変換する。

    - 文字列スラッグの配列 ["ononokomachi", ...] → personprofiles.json から展開
    - 既に dict の配列 → そのまま
    """
    if not isinstance(spec, list) or not spec:
        return []
    if isinstance(spec[0], dict):
        return [dict(p) for p in spec]
    by_slug = {str(p.get("slug")): p for p in profiles}
    out: list[dict] = []
    for slug in spec:
        profile = by_slug.get(str(slug))
        if not profile:
            print(f"  Warning: personname slug '{slug}' not found in personprofiles.json")
            continue
        out.append(
            {
                "name": profile.get("name", ""),
                "id": profile.get("id", ""),
                "slug": profile.get("slug", ""),
                "ruby": profile.get("ruby", ""),
                "portrait": profile.get("portrait", ""),
            }
        )
    return out


def _build_kusouzuslug(spec) -> list[dict]:
    """metadata.kusouzuslug を dataEmakis.json 形式（[{"id": "0"}, ...]）へ変換する。"""
    if not isinstance(spec, list) or not spec:
        return []
    return [{"id": str(s)} for s in spec]


def _build_genjieslug(spec) -> list[dict]:
    """metadata.genjieslug を dataEmakis.json 形式へ変換する。

    - 文字列/数値の配列 ["15", 16] → [{"id": "15"}, ...]
    - dict の配列 → id/title/ruby/path を文字列化して保持
    """
    if not isinstance(spec, list) or not spec:
        return []
    out: list[dict] = []
    for item in spec:
        if isinstance(item, dict):
            entry = {"id": str(item.get("id", ""))}
            for key in ("title", "ruby", "path"):
                if item.get(key) is not None:
                    entry[key] = str(item[key])
            if entry["id"]:
                out.append(entry)
        else:
            out.append({"id": str(item)})
    return out


# ---------------------------------------------------------------------------
#  Build a dataEmakis.json entry from YAML + Cloudinary results
# ---------------------------------------------------------------------------

def build_emaki_entry(config: dict, image_rows: list[dict], existing_entry: dict | None = None, skip_images: bool = False) -> dict:
    """Construct one entry dict for dataEmakis.json from YAML metadata + upload results.
    
    If skip_images is True and an existing_entry is provided, the emakis array is
    preserved from the existing entry (only metadata fields are updated).
    """
    meta = config["metadata"]

    if ss.uses_panels_pipeline(config):
        emakis = ss.build_emakis_for_panels(config, image_rows)
    elif meta.get("kotobagaki_mode") == "explicit":
        emakis = _build_emakis_explicit(config, image_rows)
    elif meta.get("kotobagaki_mode") == "alternating":
        emakis = _build_emakis_alternating(config, image_rows)
    else:
        emakis = _build_emakis_default(config, image_rows)

    if skip_images and existing_entry:
        emakis = _merge_existing_image_src(emakis, existing_entry)

    entry = {
        "id": meta["id"],
        "title": meta["title"],
        "titleen": meta["titleen"],
        "author": meta.get("author", ""),
        "authoren": meta.get("authoren", ""),
        "edition": meta.get("edition", ""),
        "encodeUrl": meta.get("encodeUrl", ""),
        "backgroundImage": meta.get("backgroundImage", ""),
        "thumb": meta.get("thumb", ""),
        "thumb2": meta.get("thumb2", ""),
        "video": meta.get("video", ""),
        "era": meta.get("era", ""),
        "eraen": meta.get("eraen", ""),
        "desc": meta.get("desc", ""),
        "descen": meta.get("descen", ""),
        "readMore": meta.get("readMore", False),
        "type": meta.get("type", ""),
        "typeen": meta.get("typeen", ""),
        "keyword": meta.get("keywords", []),
        "kotobagaki": meta.get("kotobagaki", False),
        # 詞書を持たない巻でも、シーン別の解説テキスト（gendaibun/desc）を持つ場合は true
        "sceneText": meta.get("sceneText", False),
        "favorite": meta.get("favorite", False),
        "sourceImageUrl": meta.get("sourceImageUrl", ""),
        "sourceImage": meta.get("sourceImage", ""),
        "metadesc": meta.get("metadesc", ""),
        "gif": meta.get("gif", ""),
        "sourceEkotoba": meta.get("sourceEkotoba", ""),
        "reference": meta.get("reference", []),
        "emakis": emakis,
    }

    # 英語表示名（任意。URL slug の titleen とは別）
    if meta.get("title_en"):
        entry["title_en"] = meta["title_en"]

    # 進行方向（任意。既定は rtl、西洋タペストリー等の左→右進行のみ "ltr" を出力）
    reading_dir = meta.get("reading_direction") or meta.get("readingDirection")
    if reading_dir == "ltr":
        entry["readingDirection"] = "ltr"

    # ロケール別メタデータ（任意; EXTRA_LOCALE_SUFFIXES 参照）
    for key in metadata_i18n_keys():
        if meta.get(key):
            entry[key] = meta[key]

    # 出典・ライセンス（YAML に指定があるときのみ上書き。無ければ preserve が保持）
    for key in ("sourceAuthor", "sourceCollection", "sourceLicense"):
        if meta.get(key):
            entry[key] = meta[key]

    # 人物・九相段リンク（任意）。personname: [] は明示クリア（preserve しない）
    if "personname" in meta:
        pn = meta.get("personname")
        if isinstance(pn, list) and pn:
            entry["personname"] = _build_personname(pn, _load_person_profiles())
        else:
            entry["personname"] = []
    if meta.get("kusouzuslug"):
        entry["kusouzuslug"] = _build_kusouzuslug(meta["kusouzuslug"])
    if meta.get("genjieslug"):
        entry["genjieslug"] = _build_genjieslug(meta["genjieslug"])

    if ss.uses_panels_pipeline(config):
        entry["chapters"] = ss.build_viewer_chapters(config)
        panels = ss.build_panels_for_viewer(config)
        if panels:
            entry["panels"] = panels

    # 既存エントリにある、本スクリプトが生成しないフィールドを保持する（再 sync で失わない）
    # character / ebiki は旧ビューア注釈フラグ（廃止）。preserve しない。
    _drop_legacy = {"character", "ebiki"}
    if existing_entry:
        merge_preserve_i18n_fields(entry, existing_entry)
        for key, value in existing_entry.items():
            if key not in entry and key not in _drop_legacy:
                entry[key] = value
        if isinstance(entry.get("emakis"), list) and isinstance(
            existing_entry.get("emakis"), list
        ):
            entry["emakis"] = _merge_emakis_i18n(entry["emakis"], existing_entry["emakis"])

    scroll_cache = _load_scroll_cache_entry(meta["titleen"])
    if scroll_cache:
        merge_preserve_i18n_fields(entry, scroll_cache)
        if isinstance(entry.get("emakis"), list) and isinstance(scroll_cache.get("emakis"), list):
            entry["emakis"] = _merge_emakis_i18n(entry["emakis"], scroll_cache["emakis"])

    return entry


# ---------------------------------------------------------------------------
#  Update dataEmakis.json (upsert by titleen)
# ---------------------------------------------------------------------------

def upsert_data_emakis(new_entry: dict, dry_run: bool = False) -> tuple[list[dict], dict | None]:
    """Insert or replace the entry in dataEmakis.json matching titleen.
    Returns (all_entries, existing_entry_if_replaced).
    """
    if not DATA_EMAKIS_PATH.exists():
        entries = []
    else:
        with open(DATA_EMAKIS_PATH, "r", encoding="utf-8") as f:
            entries = json.load(f)

    titleen = new_entry["titleen"]
    existing_entry = None
    replaced = False
    for i, entry in enumerate(entries):
        if entry.get("titleen") == titleen:
            existing_entry = entry
            entries[i] = new_entry
            replaced = True
            if not dry_run:
                print(f"  Replaced entry titleen='{titleen}' (id={new_entry['id']})")
            break

    if not replaced:
        # Append new entry
        entries.append(new_entry)
        if not dry_run:
            print(f"  Added new entry titleen='{titleen}' (id={new_entry['id']})")

    if not dry_run:
        DATA_EMAKIS_PATH.parent.mkdir(parents=True, exist_ok=True)
        with open(DATA_EMAKIS_PATH, "w", encoding="utf-8") as f:
            json.dump(entries, f, ensure_ascii=False, indent=2)
        print(f"  Wrote {len(entries)} entries to {DATA_EMAKIS_PATH}")
    else:
        print(f"  [dry-run] Would write {len(entries)} entries")

    return entries, existing_entry


# ---------------------------------------------------------------------------
#  Regenerate scroll-metadata.json via Node.js
# ---------------------------------------------------------------------------

def regenerate_cache(dry_run: bool = False) -> None:
    """Run generateImageMetadata.js to rebuild scroll-metadata.json."""
    if not GENERATE_CACHE_SCRIPT.exists():
        print(f"  Warning: {GENERATE_CACHE_SCRIPT} not found, skipping cache regeneration")
        return
    if dry_run:
        print(f"  [dry-run] Would run: node {GENERATE_CACHE_SCRIPT}")
        return

    print("  Regenerating scroll-metadata.json...", end=" ", flush=True)
    # generateImageMetadata.js uses relative paths like "../../local-data/pipeline/"
    # so we must run it from the repo root
    result = subprocess.run(
        ["node", str(GENERATE_CACHE_SCRIPT.resolve())],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        print("FAILED")
        print(result.stderr, file=sys.stderr)
        raise SystemExit(f"Cache generation failed (exit code {result.returncode})")
    print("OK")
    if result.stdout.strip():
        for line in result.stdout.strip().split("\n"):
            print(f"    {line}")


# ---------------------------------------------------------------------------
#  Upload plan helpers
# ---------------------------------------------------------------------------

def build_image_rows_from_plan(config: dict) -> list[dict]:
    """Build image_rows with public_id placeholders (dry-run / skip-upload)."""
    image_rows = ss.build_upload_plan(config)
    volume_num = int(config.get("volume_num", 1))
    for ir in image_rows:
        ir["public_id"] = ss.image_public_id(
            config["scroll_id"],
            volume_num,
            ir["chapter"],
            ir.get("ordinal", ir["index"]),
        )
        ir["src"] = ""
        ir["width"] = 0
        ir["height"] = 0
    return image_rows


# ---------------------------------------------------------------------------
#  Main
# ---------------------------------------------------------------------------

def main() -> None:
    import argparse

    parser = argparse.ArgumentParser(description="Unified sync pipeline for emakimono-next")
    parser.add_argument("config_path", nargs="?", help="Path to scroll_config.yaml")
    parser.add_argument("--dry-run", action="store_true", help="Print plan only")
    parser.add_argument("--skip-upload", action="store_true", help="Skip Cloudinary upload")
    parser.add_argument(
        "--force-upload",
        action="store_true",
        help="Re-upload all images even if unchanged on Cloudinary",
    )
    parser.add_argument(
        "--remote-check",
        action="store_true",
        help="Query Cloudinary Admin API when local upload cache misses",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=int(os.environ.get("SYNC_UPLOAD_WORKERS", "3")),
        help="Parallel upload threads (default: 3)",
    )
    parser.add_argument(
        "--storage",
        choices=["cloudinary", "r2"],
        default="r2",
        help="Image upload storage backend (default: r2)",
    )
    parser.add_argument("--skip-cache", action="store_true", help="Skip cache update")
    parser.add_argument(
        "--regenerate-cache",
        action="store_true",
        help="Rebuild entire cache from all JSON sources (default: upsert one entry)",
    )
    parser.add_argument(
        "--skip-text",
        action="store_true",
        help="Skip scroll-texts JSON generation",
    )
    parser.add_argument(
        "--preflight",
        action="store_true",
        help="Run preflight validation only (no upload, no file writes)",
    )
    parser.add_argument(
        "--skip-preflight",
        action="store_true",
        help="Skip preflight validation before sync",
    )
    parser.add_argument(
        "--ack-no-color-correction",
        action="store_true",
        help="Acknowledge skipping contact-sheet color correction (passed to preflight)",
    )
    parser.add_argument(
        "--skip-postflight",
        action="store_true",
        help="Skip post-sync JSON validation after sync",
    )
    args = parser.parse_args()

    # 1. Load YAML
    config_path = ss.get_config_path(REPO_ROOT, args.config_path)
    if not config_path.exists():
        raise SystemExit(f"Config not found: {config_path}")
    config = ss.load_yaml(str(config_path))
    scroll_id = config["scroll_id"]
    meta = config.get("metadata", {})
    print(f"\n=== Sync: scroll_id={scroll_id}, titleen={meta.get('titleen', '(no metadata)')} ===")

    if args.preflight:
        report = pf.run_preflight(
            config_path,
            skip_upload=args.skip_upload,
            ack_no_color_correction=args.ack_no_color_correction,
        )
        pf.print_report(report, scroll_id=scroll_id, image_count=len(ss.build_upload_plan(config)))
        raise SystemExit(0 if report.ok else 1)

    if not args.skip_preflight:
        print("\n[Preflight] Validating scroll config...")
        report = pf.run_preflight(
            config_path,
            skip_upload=args.skip_upload,
            ack_no_color_correction=args.ack_no_color_correction,
        )
        pf.print_report(report, scroll_id=scroll_id, image_count=len(ss.build_upload_plan(config)))
        if not report.ok:
            raise SystemExit(1)

    # 2. Check that metadata section exists
    if not meta:
        raise SystemExit("Error: YAML must have a 'metadata' section (use the extended format)")

    # 3. Upload to Cloudinary
    if args.dry_run:
        print("\n[Upload] SKIPPED (dry-run)")
        image_rows = build_image_rows_from_plan(config)
        print(f"  Planned {len(image_rows)} image(s)")
    elif args.skip_upload:
        print("\n[Upload] SKIPPED (--skip-upload)")
        image_rows = build_image_rows_from_plan(config)
    else:
        print("\n[Upload] Running sync_scroll.py upload...")
        upload_args: list[str] = []
        if args.config_path:
            upload_args.append(args.config_path)
        if args.force_upload:
            upload_args.append("--force-upload")
        if args.remote_check:
            upload_args.append("--remote-check")
        upload_args.extend(["--workers", str(max(1, args.workers))])
        upload_args.extend(["--storage", args.storage])
        image_rows = ss.main(upload_args)
        print(f"  Processed {len(image_rows)} image(s)")

    # 4. Generate scroll-texts JSON from scenes[].text
    if args.skip_text:
        print("\n[TextData] SKIPPED (--skip-text)")
    else:
        print("\n[TextData] Generating scroll-texts JSON...")
        write_text_json(config, dry_run=args.dry_run)

    # 5. Update dataEmakis.json
    print("\n[dataEmakis] Updating entry...")

    existing_entry = None
    if DATA_EMAKIS_PATH.exists():
        with open(DATA_EMAKIS_PATH, "r", encoding="utf-8") as f:
            all_entries = json.load(f)
        titleen = config.get("metadata", {}).get("titleen", "")
        for e in all_entries:
            if e.get("titleen") == titleen:
                existing_entry = e
                break

    skip_images = args.skip_upload or args.dry_run
    new_entry = build_emaki_entry(config, image_rows, existing_entry, skip_images=skip_images)
    upsert_data_emakis(new_entry, dry_run=args.dry_run)

    # 6. Update scroll-metadata.json
    if args.skip_cache:
        print("\n[Cache] SKIPPED (--skip-cache)")
    elif args.regenerate_cache:
        print("\n[Cache] Full regeneration from all JSON...")
        regenerate_cache(dry_run=args.dry_run)
    else:
        print("\n[Cache] Upserting entry...")
        upsert_cache_entry(new_entry, dry_run=args.dry_run)

    if args.dry_run:
        print("\n  (dry-run: no files were written)")
    elif not args.skip_postflight:
        import postflight_sync as pfs

        print("\n[Postflight] Validating sync outputs...")
        post_report = pfs.run_postflight_sync(config_path)
        pfs.print_report(post_report, titleen=meta.get("titleen", scroll_id))
        if not post_report.ok:
            raise SystemExit(1)

    print(f"\n=== Done: {scroll_id} ===\n")


if __name__ == "__main__":
    main()
