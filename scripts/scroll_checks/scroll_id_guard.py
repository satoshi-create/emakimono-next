"""scroll_id placeholder / reserved-word guard (shared by preflight & post-sync)."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from scroll_checks.report import ValidationReport

INVALID_SCROLL_IDS = frozenset(
    {
        "scroll",
        "new-scroll-id",
        "test",
        "example",
        "demo",
        "sample",
        "tmp",
    }
)


def normalize_scroll_id_for_guard(scroll_id: str) -> str:
    return (scroll_id or "").strip().lower()


def is_reserved_scroll_id(scroll_id: str) -> bool:
    norm = normalize_scroll_id_for_guard(str(scroll_id))
    return not norm or norm in INVALID_SCROLL_IDS


def check_scroll_id_not_reserved(scroll_id: str, *, report: ValidationReport) -> None:
    if not str(scroll_id or "").strip():
        report.error("scroll_id is required")
        return
    value = str(scroll_id).strip()
    norm = normalize_scroll_id_for_guard(value)
    if norm in INVALID_SCROLL_IDS:
        known = ", ".join(sorted(INVALID_SCROLL_IDS))
        report.error(
            f"scroll_id '{value}' is a reserved placeholder id "
            f"(use a real kebab-case scroll id; blocked: {known})"
        )