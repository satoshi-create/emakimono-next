"""Post-sync JSON validation (scroll-metadata, scroll-texts)."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import TYPE_CHECKING

import sync_scroll as ss
from scroll_checks.i18n_keys import metadata_i18n_keys, scene_title_i18n_keys, text_layer_i18n_keys
from scroll_checks.scroll_id_guard import INVALID_SCROLL_IDS

if TYPE_CHECKING:
    from scroll_checks.report import ValidationReport

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
CACHE_PATH = REPO_ROOT / "src/data/scroll-metadata/scroll-metadata.json"
SCROLLS_CACHE_DIR = REPO_ROOT / "src/data/scroll-metadata/scrolls"
ORDER_JSON_PATH = SCROLLS_CACHE_DIR / "_order.json"
EMAKI_TEXT_DIR = REPO_ROOT / "src/data/scroll-texts"
DATA_EMAKIS_PATH = REPO_ROOT / "local-data/pipeline/dataEmakis.json"

PUBLIC_ID_RE = re.compile(r"^[a-z0-9-]+__[a-z0-9-]+_\d+_\d+__\d+$")


def expected_thumb_path(titleen: str) -> str:
    return f"/thumb/{titleen}_thumb.webp"


def load_cache() -> list[dict]:
    if not CACHE_PATH.is_file():
        return []
    with CACHE_PATH.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def load_cache_entry(titleen: str) -> dict | None:
    per_scroll = SCROLLS_CACHE_DIR / f"{titleen}.json"
    if per_scroll.is_file():
        with per_scroll.open("r", encoding="utf-8") as handle:
            entry = json.load(handle)
        return entry if isinstance(entry, dict) else None

    for entry in load_cache():
        if entry.get("titleen") == titleen:
            return entry
    return None


def _order_contains(titleen: str) -> bool | None:
    """None when _order.json is absent (legacy / skip)."""
    if not ORDER_JSON_PATH.is_file():
        return None
    with ORDER_JSON_PATH.open("r", encoding="utf-8") as handle:
        order = json.load(handle)
    if not isinstance(order, list):
        return False
    return titleen in order


def load_text_json(titleen: str) -> list[dict] | None:
    path = EMAKI_TEXT_DIR / f"{titleen}.json"
    if not path.is_file():
        return None
    with path.open("r", encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, list) else None


def _plain_text(value: str) -> str:
    text = re.sub(r"<br\s*/?>", " ", str(value), flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", "", text)
    return re.sub(r"\s+", " ", text).strip()


def _collect_public_ids(entry: dict) -> set[str]:
    ids: set[str] = set()
    for slot in entry.get("emakis") or []:
        name = slot.get("name")
        if isinstance(name, str) and name:
            ids.add(name.replace("emakimono/", ""))
        src = slot.get("src") or ""
        if isinstance(src, str) and "emakimono/" in src:
            ids.add(src.split("emakimono/", 1)[-1].replace(".jpg", ""))
    return ids


def check_metadata_json_public_id_alignment(
    config: dict,
    *,
    report: ValidationReport,
) -> None:
    """Detect stale public_id prefixes in per-scroll metadata JSON after sync."""
    scroll_id = (config.get("scroll_id") or "").strip()
    meta = config.get("metadata") or {}
    titleen = (meta.get("titleen") or "").strip()
    if not scroll_id:
        return

    candidates: list[Path] = []
    if titleen:
        candidates.append(SCROLLS_CACHE_DIR / f"{titleen}.json")
    if scroll_id != titleen:
        candidates.append(SCROLLS_CACHE_DIR / f"{scroll_id}.json")

    seen_paths: set[Path] = set()
    entry: dict | None = None
    loaded_from: Path | None = None
    for path in candidates:
        if path in seen_paths or not path.is_file():
            continue
        seen_paths.add(path)
        with path.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
        if isinstance(data, dict):
            entry = data
            loaded_from = path
            break

    if entry is None:
        report.warn(
            f"No scroll-metadata JSON found for scroll_id='{scroll_id}' "
            f"(expected scrolls/{titleen or scroll_id}.json under scroll-metadata)"
        )
        return

    expected_prefix = f"{scroll_id}__"
    cache_ids = _collect_public_ids(entry)
    mismatched = sorted(pid for pid in cache_ids if not pid.startswith(expected_prefix))
    placeholder_hits = sorted(
        pid
        for pid in cache_ids
        if any(reserved in pid for reserved in INVALID_SCROLL_IDS)
        or pid.startswith("scroll__")
    )

    if mismatched:
        sample = ", ".join(mismatched[:3])
        suffix = f" (+{len(mismatched) - 3} more)" if len(mismatched) > 3 else ""
        report.error(
            f"Metadata JSON ({loaded_from.name if loaded_from else '?'}) has public_id(s) "
            f"not prefixed with '{expected_prefix}': {sample}{suffix}. "
            f"Re-run full sync (sync_scroll / scroll_upload) after fixing scroll_id."
        )
    if placeholder_hits:
        report.error(
            f"Metadata JSON contains placeholder-style public_id(s): "
            f"{', '.join(placeholder_hits[:3])}. "
            f"Replace scroll_id in scroll_config.yaml and regenerate metadata."
        )


def check_post_sync(
    config: dict,
    *,
    report: ValidationReport,
    require_text_json: bool = True,
) -> None:
    meta = config.get("metadata") or {}
    titleen = meta.get("titleen", "")
    scroll_id = config.get("scroll_id", "")
    if not titleen:
        report.error("metadata.titleen is missing")
        return

    entry = load_cache_entry(titleen)
    if entry is None:
        report.error(
            f"No cache entry for titleen='{titleen}' "
            f"(expected scrolls/{titleen}.json or legacy scroll-metadata.json)"
        )
        return

    per_scroll = SCROLLS_CACHE_DIR / f"{titleen}.json"
    in_order = _order_contains(titleen)
    if per_scroll.is_file() and in_order is False:
        report.error(f"scrolls/{titleen}.json exists but titleen missing from scrolls/_order.json")
    elif per_scroll.is_file() and in_order is None:
        report.warn("scrolls/_order.json missing; cannot verify titleen order manifest")

    plan = ss.build_upload_plan(config)
    if not plan:
        report.error("Upload plan is empty")
        return

    cache_ids = _collect_public_ids(entry)
    missing_ids: list[str] = []
    for item in plan:
        public_id = ss.image_public_id(
            item["scroll_id"],
            item["volume_num"],
            item["chapter"],
            item["ordinal"],
        )
        if public_id not in cache_ids:
            missing_ids.append(public_id)

    if missing_ids:
        sample = ", ".join(missing_ids[:5])
        suffix = f" (+{len(missing_ids) - 5} more)" if len(missing_ids) > 5 else ""
        report.error(f"Missing R2 public_id(s) in cache emakis[]: {sample}{suffix}")

    first = next((item for item in plan if item["index"] == 1), None)
    if first is None:
        report.error("Upload plan does not include global index 1")
    else:
        first_id = ss.image_public_id(
            first["scroll_id"],
            first["volume_num"],
            first["chapter"],
            first["ordinal"],
        )
        if first_id not in cache_ids:
            report.error(
                f"Global index 1 public_id '{first_id}' not found in cache "
                "(viewer may start at wrong scene)"
            )

    invalid_ids = sorted(pid for pid in cache_ids if scroll_id and scroll_id in pid and not PUBLIC_ID_RE.match(pid))
    if invalid_ids:
        report.error(
            f"Non-canonical public_id format in cache: {', '.join(invalid_ids[:3])}"
        )

    scene_text = bool(meta.get("sceneText") or meta.get("kotobagaki"))
    text_json = load_text_json(titleen)
    if scene_text and require_text_json and text_json is None:
        report.error(
            f"sceneText/kotobagaki enabled but scroll-texts/{titleen}.json is missing"
        )

    scenes = ss.get_scenes_config(config)
    if text_json is not None:
        chapters = {str(row.get("chapter")) for row in text_json}
        scene_ids = {str(scene["id"]) for scene in scenes}
        extra = sorted(chapters - scene_ids)
        missing_ch = sorted(scene_ids - chapters)
        if extra:
            report.warn(f"scroll-texts chapters not in YAML scenes: {', '.join(extra)}")
        if missing_ch and scene_text:
            report.warn(f"YAML scenes without scroll-texts chapter: {', '.join(missing_ch)}")

        yaml_scene_by_id = {str(s["id"]): s for s in scenes}
        for row in text_json:
            chapter = row.get("chapter")
            desc = _plain_text(row.get("desc", ""))
            descen = _plain_text(row.get("descen", ""))
            if desc and not descen:
                report.error(
                    f"scroll-texts chapter {chapter}: desc set but descen empty (en locale issue)"
                )
            yaml_scene = yaml_scene_by_id.get(str(chapter)) or {}
            yaml_text = yaml_scene.get("text") or {}
            for title_key in scene_title_i18n_keys():
                if (yaml_scene.get(title_key) or yaml_text.get(title_key)) and not _plain_text(
                    row.get(title_key, "")
                ):
                    report.error(
                        f"scroll-texts chapter {chapter}: YAML has {title_key} but JSON {title_key} is missing"
                    )
            for desc_key in [k for k in text_layer_i18n_keys() if k.startswith("desc")]:
                if yaml_text.get(desc_key) and not _plain_text(row.get(desc_key, "")):
                    report.error(
                        f"scroll-texts chapter {chapter}: YAML has {desc_key} but JSON {desc_key} is missing"
                    )

    meta_desc = _plain_text(meta.get("desc", ""))
    meta_descen = _plain_text(meta.get("descen", ""))
    if meta_desc and not meta_descen:
        report.warn("metadata.desc is set but metadata.descen is empty")

    for meta_key in metadata_i18n_keys():
        if meta.get(meta_key) and not entry.get(meta_key):
            report.error(
                f"metadata.{meta_key} is set in YAML but missing in scrolls/{titleen}.json"
            )

    expected_thumb = expected_thumb_path(titleen)
    thumb = entry.get("thumb") or meta.get("thumb") or ""
    if thumb and thumb != expected_thumb:
        report.error(f"thumb path '{thumb}' (expected '{expected_thumb}')")
    elif not thumb:
        report.error(f"thumb not set (expected '{expected_thumb}')")

    if meta.get("sourceImageUrl") and not entry.get("sourceImageUrl"):
        report.warn("metadata.sourceImageUrl not reflected in cache entry")
