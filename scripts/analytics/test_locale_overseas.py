#!/usr/bin/env python3
"""Unit tests for overseas locale / bot exclusion aggregation."""

from __future__ import annotations

import unittest

from locale_overseas import (
    is_estimated_bot,
    locale_from_page_path,
    summarize_locale_overseas,
)


class LocaleOverseasTests(unittest.TestCase):
    def test_locale_from_page_path(self) -> None:
        self.assertEqual(locale_from_page_path("/"), "en")
        self.assertEqual(locale_from_page_path("/kusouzumaki"), "en")
        self.assertEqual(locale_from_page_path("/en"), "en")
        self.assertEqual(locale_from_page_path("/en/foo"), "en")
        self.assertEqual(locale_from_page_path("/ja"), "ja")
        self.assertEqual(locale_from_page_path("/ja/foo"), "ja")
        self.assertEqual(locale_from_page_path("/fr/foo"), "fr")
        self.assertEqual(locale_from_page_path("/es/foo"), "es")
        self.assertEqual(locale_from_page_path("/ko/foo"), "ko")
        self.assertEqual(locale_from_page_path("/zh-Hans/foo"), "zh-Hans")

    def test_bot_singapore_desktop(self) -> None:
        row = {
            "country": "Singapore",
            "region": "(not set)",
            "city": "Singapore",
            "deviceCategory": "desktop",
            "pagePath": "/en/foo",
            "sessions": 10,
            "engagedSessions": 0,
        }
        self.assertTrue(is_estimated_bot(row))

    def test_bot_dalles_desktop(self) -> None:
        row = {
            "country": "United States",
            "region": "Oregon",
            "city": "The Dalles",
            "deviceCategory": "desktop",
            "sessions": 5,
        }
        self.assertTrue(is_estimated_bot(row))

    def test_summarize_excludes_bot_and_counts_engaged(self) -> None:
        rows = [
            {
                "country": "Singapore",
                "region": "(not set)",
                "city": "Singapore",
                "deviceCategory": "desktop",
                "pagePath": "/en/a",
                "sessions": 20,
                "engagedSessions": 0,
            },
            {
                "country": "United States",
                "region": "California",
                "city": "Los Angeles",
                "deviceCategory": "mobile",
                "pagePath": "/en/b",
                "sessions": 4,
                "engagedSessions": 3,
            },
            {
                "country": "Japan",
                "region": "Tokyo",
                "city": "Tokyo",
                "deviceCategory": "mobile",
                "pagePath": "/ja/c",
                "sessions": 100,
                "engagedSessions": 80,
            },
        ]
        s = summarize_locale_overseas(rows)
        self.assertEqual(s["overseas_sessions"], 24)
        self.assertEqual(s["bot_sessions"], 20)
        self.assertEqual(s["estimated_real_engaged_sessions"], 3)
        self.assertEqual(len(s["table_rows"]), 1)
        self.assertEqual(s["table_rows"][0]["locale_label"], "en")


if __name__ == "__main__":
    unittest.main()
