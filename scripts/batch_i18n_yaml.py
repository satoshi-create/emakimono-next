#!/usr/bin/env python3
"""
batch_i18n_yaml.py — Export / import locale fields on scroll_config.yaml (YAML 正本).

Workflow:
  1. python3 scripts/batch_i18n_yaml.py --export _zh
  2. Fill translations in tmp/i18n_batch_zh.json
  3. python3 scripts/batch_i18n_yaml.py --import tmp/i18n_batch_zh.json
  4. python3 scripts/sync_all.py scrolls/<scroll_id>/scroll_config.yaml  (per scroll or batch)

Uses PyYAML + stdlib only. Only non-empty import values overwrite YAML; empty strings are skipped.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import yaml

REPO_ROOT = Path(__file__).resolve().parent.parent
SCROLLS_ROOT = REPO_ROOT / "scrolls"
TMP_DIR = REPO_ROOT / "tmp"

sys.path.insert(0, str(REPO_ROOT / "scripts"))

from scroll_checks.i18n_keys import (  # noqa: E402
    export_batch_json_name,
    set_yaml_field_by_path,
    spot_name_key_for_suffix,
    yaml_meta_fields_for_suffix,
    yaml_scene_text_fields_for_suffix,
)


def _iter_scroll_configs() -> list[tuple[str, Path]]:
    out: list[tuple[str, Path]] = []
    if not SCROLLS_ROOT.is_dir():
        return out
    for path in sorted(SCROLLS_ROOT.glob("*/scroll_config.yaml")):
        scroll_id = path.parent.name
        out.append((scroll_id, path))
    return out


def _load_config(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as handle:
        data = yaml.safe_load(handle) or {}
    return data if isinstance(data, dict) else {}


def _is_blank(value: object) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return not value.strip()
    return False


def _meta_context(meta: dict, field_key: str) -> dict:
    base = field_key
    for suffix in ("_zh", "_zh-Hant", "_fr"):
        if field_key.endswith(suffix):
            base = field_key[: -len(suffix)]
            break
    ctx: dict[str, str] = {}
    if base in meta and meta[base]:
        ctx[base] = str(meta[base])
    en_key = f"{base}en" if base not in ("title",) else None
    if base == "title" and meta.get("titleen"):
        ctx["titleen"] = str(meta["titleen"])
    if meta.get("title_en"):
        ctx["title_en"] = str(meta["title_en"])
    if en_key and meta.get(en_key):
        ctx[en_key] = str(meta[en_key])
    return ctx


def export_locale(suffix: str, out_path: Path) -> int:
    entries: list[dict] = []
    for scroll_id, config_path in _iter_scroll_configs():
        config = _load_config(config_path)
        meta = config.get("metadata") or {}

        for field_key in yaml_meta_fields_for_suffix(suffix):
            if not _is_blank(meta.get(field_key)):
                continue
            entries.append(
                {
                    "scroll_id": scroll_id,
                    "field": f"metadata.{field_key}",
                    "context": _meta_context(meta, field_key),
                    "value": "",
                }
            )

        for scene in config.get("scenes") or []:
            if not isinstance(scene, dict):
                continue
            scene_id = scene.get("id")
            text = scene.get("text") or {}

            for field_key in yaml_scene_text_fields_for_suffix(suffix):
                if not _is_blank(scene.get(field_key)) or not _is_blank(text.get(field_key)):
                    continue
                ctx: dict[str, str] = {}
                base = field_key[: -len(suffix)]
                if scene.get(base):
                    ctx[base] = str(scene[base])
                if base == "title" and scene.get("titleen"):
                    ctx["titleen"] = str(scene["titleen"])
                if text.get(base):
                    ctx[base] = str(text[base])
                en_key = f"{base}en"
                if text.get(en_key):
                    ctx[en_key] = str(text[en_key])
                if base == "title":
                    field_path = f"scenes.{scene_id}.{field_key}"
                else:
                    field_path = f"scenes.{scene_id}.text.{field_key}"
                entries.append(
                    {
                        "scroll_id": scroll_id,
                        "field": field_path,
                        "context": ctx,
                        "value": "",
                    }
                )

            name_key = spot_name_key_for_suffix(suffix)
            for spot_idx, spot in enumerate(scene.get("spots") or []):
                if not isinstance(spot, dict):
                    continue
                if not _is_blank(spot.get(name_key)):
                    continue
                ctx = {}
                if spot.get("name"):
                    ctx["name"] = str(spot["name"])
                if spot.get("nameen"):
                    ctx["nameen"] = str(spot["nameen"])
                entries.append(
                    {
                        "scroll_id": scroll_id,
                        "field": f"scenes.{scene_id}.spots.{spot_idx}.{name_key}",
                        "context": ctx,
                        "value": "",
                    }
                )

    payload = {
        "locale_suffix": suffix,
        "entries": entries,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    print(f"Wrote {len(entries)} missing field(s) to {out_path}")
    return len(entries)


def import_locale(json_path: Path, *, dry_run: bool) -> int:
    with json_path.open("r", encoding="utf-8") as handle:
        payload = json.load(handle)
    entries = payload.get("entries") if isinstance(payload, dict) else None
    if not isinstance(entries, list):
        raise SystemExit("Invalid JSON: expected object with 'entries' array")

    by_scroll: dict[str, list[dict]] = {}
    for item in entries:
        if not isinstance(item, dict):
            continue
        value = item.get("value")
        if _is_blank(value):
            continue
        scroll_id = str(item.get("scroll_id", ""))
        field = str(item.get("field", ""))
        if not scroll_id or not field:
            continue
        by_scroll.setdefault(scroll_id, []).append({"field": field, "value": str(value).strip()})

    updated = 0
    for scroll_id, changes in sorted(by_scroll.items()):
        config_path = SCROLLS_ROOT / scroll_id / "scroll_config.yaml"
        if not config_path.is_file():
            print(f"  Skip {scroll_id}: no scroll_config.yaml")
            continue
        config = _load_config(config_path)
        applied = 0
        for change in changes:
            if set_yaml_field_by_path(config, change["field"], change["value"]):
                applied += 1
            else:
                print(f"  Warning: could not set {scroll_id} {change['field']}")
        if applied:
            updated += applied
            if dry_run:
                print(f"  [dry-run] Would update {scroll_id}: {applied} field(s)")
            else:
                with config_path.open("w", encoding="utf-8") as handle:
                    yaml.safe_dump(
                        config,
                        handle,
                        allow_unicode=True,
                        sort_keys=False,
                        default_flow_style=False,
                    )
                print(f"  Updated {scroll_id}: {applied} field(s)")

    action = "Would apply" if dry_run else "Applied"
    print(f"{action} {updated} field update(s) from {json_path}")
    return updated


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Export/import locale fields on scrolls/*/scroll_config.yaml",
        epilog=(
            "Example: python3 scripts/batch_i18n_yaml.py --export _zh && "
            "python3 scripts/batch_i18n_yaml.py --import tmp/i18n_batch_zh.json && "
            "python3 scripts/sync_all.py scrolls/<id>/scroll_config.yaml"
        ),
    )
    parser.add_argument("--export", metavar="SUFFIX", help="Locale suffix, e.g. _zh or _zh-Hant")
    parser.add_argument("--import", dest="import_path", metavar="JSON", help="Translated batch JSON path")
    parser.add_argument(
        "--output",
        metavar="PATH",
        help="Export output path (default: tmp/i18n_batch_<suffix>.json)",
    )
    parser.add_argument("--dry-run", action="store_true", help="Import: preview writes only")
    args = parser.parse_args()

    if bool(args.export) == bool(args.import_path):
        parser.error("Specify exactly one of --export SUFFIX or --import JSON")

    if args.export:
        suffix = args.export if args.export.startswith("_") else f"_{args.export}"
        out = Path(args.output) if args.output else TMP_DIR / export_batch_json_name(suffix)
        export_locale(suffix, out)
        return

    import_locale(Path(args.import_path), dry_run=args.dry_run)


if __name__ == "__main__":
    main()