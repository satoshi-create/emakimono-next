"""Shared locale suffixes and derived field keys for scroll i18n pipelines."""

from __future__ import annotations

import re

# Extend when adding locales (YAML / scroll-metadata / scroll-texts use name{suffix} keys).
EXTRA_LOCALE_SUFFIXES: tuple[str, ...] = ("_zh", "_zh-Hant", "_fr")

METADATA_I18N_BASES: tuple[str, ...] = (
    "title",
    "desc",
    "author",
    "era",
    "type",
    "sourceImage",
    "sourceAuthor",
)

TEXT_LAYER_BASE_KEYS: tuple[str, ...] = (
    "gendaibun",
    "gendaibunen",
    "kobun",
    "kobunen",
    "desc",
    "descen",
)

SCENE_TEXT_I18N_BASES: tuple[str, ...] = ("title", "desc")


def metadata_i18n_keys() -> tuple[str, ...]:
    return tuple(f"{base}{suffix}" for suffix in EXTRA_LOCALE_SUFFIXES for base in METADATA_I18N_BASES)


def scene_title_i18n_keys() -> tuple[str, ...]:
    return tuple(f"title{suffix}" for suffix in EXTRA_LOCALE_SUFFIXES)


def text_layer_i18n_keys() -> tuple[str, ...]:
    return tuple(
        f"{base}{suffix}"
        for suffix in EXTRA_LOCALE_SUFFIXES
        for base in SCENE_TEXT_I18N_BASES
        if base == "desc" or base == "title"
    )


def text_keys_for_checks() -> tuple[str, ...]:
    """Keys validated as strings in scene text (preflight / post-sync)."""
    extra_desc = tuple(f"desc{suffix}" for suffix in EXTRA_LOCALE_SUFFIXES)
    return TEXT_LAYER_BASE_KEYS + extra_desc


def text_keys_for_scene_has_text() -> tuple[str, ...]:
    return text_keys_for_checks()


def is_spot_name_i18n_key(key: str) -> bool:
    if key == "nameen":
        return True
    if any(key == f"name{suffix}" for suffix in EXTRA_LOCALE_SUFFIXES):
        return True
    if key.startswith("name_"):
        return True
    return False


def copy_spot_i18n_fields(spot: dict, spot_entry: dict) -> None:
    for key, value in spot.items():
        if not is_spot_name_i18n_key(key):
            continue
        if isinstance(value, str) and value.strip():
            spot_entry[key] = value.strip()


def scene_has_any_title_i18n(scene: dict) -> bool:
    text = scene.get("text") or {}
    for key in scene_title_i18n_keys():
        if str(scene.get(key, "")).strip() or str(text.get(key, "")).strip():
            return True
    return False


def yaml_meta_fields_for_suffix(suffix: str) -> tuple[str, ...]:
    return tuple(f"{base}{suffix}" for base in METADATA_I18N_BASES)


def yaml_scene_text_fields_for_suffix(suffix: str) -> tuple[str, ...]:
    return tuple(f"{base}{suffix}" for base in SCENE_TEXT_I18N_BASES)


def spot_name_key_for_suffix(suffix: str) -> str:
    return f"name{suffix}"


def export_batch_json_name(suffix: str) -> str:
    """tmp/i18n_batch_zh.json for suffix '_zh'."""
    slug = suffix.lstrip("_").replace("-", "_")
    return f"i18n_batch_{slug}.json"


_SPOT_FIELD_RE = re.compile(r"^scenes\.(\d+)\.spots\.(\d+)\.(.+)$")
_SCENE_TEXT_FIELD_RE = re.compile(r"^scenes\.(\d+)\.text\.(.+)$")
_SCENE_FIELD_RE = re.compile(r"^scenes\.(\d+)\.(.+)$")
_META_FIELD_RE = re.compile(r"^metadata\.(.+)$")


def set_yaml_field_by_path(config: dict, field: str, value: str) -> bool:
    """Set one dotted path on in-memory config. Returns False if path invalid."""
    if field.startswith("metadata."):
        match = _META_FIELD_RE.match(field)
        if not match:
            return False
        config.setdefault("metadata", {})[match.group(1)] = value
        return True

    scenes = config.get("scenes") or []
    match = _SPOT_FIELD_RE.match(field)
    if match:
        scene_id, spot_idx, spot_key = int(match.group(1)), int(match.group(2)), match.group(3)
        for scene in scenes:
            if str(scene.get("id")) != str(scene_id):
                continue
            spots = scene.get("spots") or []
            if spot_idx >= len(spots):
                return False
            spots[spot_idx][spot_key] = value
            return True
        return False

    match = _SCENE_TEXT_FIELD_RE.match(field)
    if match:
        scene_id, text_key = int(match.group(1)), match.group(2)
        for scene in scenes:
            if str(scene.get("id")) != str(scene_id):
                continue
            scene.setdefault("text", {})[text_key] = value
            return True
        return False

    match = _SCENE_FIELD_RE.match(field)
    if match:
        scene_id, scene_key = int(match.group(1)), match.group(2)
        for scene in scenes:
            if str(scene.get("id")) != str(scene_id):
                continue
            scene[scene_key] = value
            return True
        return False
    return False

LOCALE_TO_SUFFIX: dict[str, str] = {
    "zh-Hans": "_zh",
    "zh-Hant": "_zh-Hant",
    "fr": "_fr",
}

MERGE_PROTECTED_BASES: tuple[str, ...] = (
    "title",
    "desc",
    "author",
    "era",
    "type",
    "edition",
    "sourceImage",
    "sourceAuthor",
    "name",
    "gendaibun",
    "kobun",
)


def locale_to_suffix(locale: str) -> str:
    if locale in LOCALE_TO_SUFFIX:
        return LOCALE_TO_SUFFIX[locale]
    return f"_{locale}"


def is_empty_i18n_merge_value(value: object) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return value.strip() == ""
    if isinstance(value, (list, dict)):
        return len(value) == 0
    return False


def is_merge_protected_i18n_key(key: str) -> bool:
    for base in MERGE_PROTECTED_BASES:
        if any(key == f"{base}{suffix}" for suffix in EXTRA_LOCALE_SUFFIXES):
            return True
        if key.startswith(f"{base}_") and len(key) > len(base) + 1:
            return True
    return False


def merge_preserve_i18n_fields(target: dict, existing: dict) -> dict:
    if not isinstance(existing, dict):
        return target
    for key, value in existing.items():
        if not is_merge_protected_i18n_key(key):
            continue
        if is_empty_i18n_merge_value(value):
            continue
        if key not in target or is_empty_i18n_merge_value(target.get(key)):
            target[key] = value
    return target
