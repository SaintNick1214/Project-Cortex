from copy import deepcopy
from unittest import TestCase, main

from source_packing import TITLE, pack_windows, render_turn


def turn(key):
    return {
        "id": key, "role": "user", "text": "\u00e9" * 90,
        "saidAt": "2024-01-02T02:30:00.123+02:00",
    }


class SourcePacking(TestCase):
    def test_priority_when_tight_and_transcript_order_when_full(self):
        window = {"anchors": ["b", "a"], "sources": [turn("a"), turn("b")]}
        saved = deepcopy(window)
        tight, = pack_windows([window], 300)
        self.assertEqual(tight["turnIds"], ["b"])
        self.assertLessEqual(len((TITLE + tight["memory"]).encode("utf-8")), 300)
        full, = pack_windows([window], 1000)
        self.assertEqual(full["turnIds"], ["a", "b"])
        self.assertEqual(full["anchors"], ["b", "a"])
        self.assertIn("2024-01-02T00:30:00.123Z", full["memory"])
        self.assertEqual(full["created_at"], turn("a")["saidAt"])
        self.assertEqual(window, saved)

    def test_other_windows_anchor_before_nearby_context(self):
        first = {"anchors": ["a"], "sources": [turn("a"), turn("b")]}
        second = {"anchors": ["c"], "sources": [turn("c")]}
        kept = pack_windows([first, second], 600)
        self.assertEqual([item["turnIds"] for item in kept], [["a"], ["c"]])
        self.assertEqual(pack_windows([first], 1), [])

    def test_missing_repeated_and_unmerged_sources_are_rejected(self):
        valid = {"anchors": ["a"], "sources": [turn("a")]}
        for invalid in [
            [valid, valid],
            [{**valid, "anchors": ["b"]}],
            [{**valid, "anchors": ["a", "a"]}],
            [{**valid, "sources": [turn("a"), turn("a")]}],
        ]:
            with self.assertRaises(ValueError):
                pack_windows(invalid, 1000)

    def test_unresolved_timestamps_are_rejected(self):
        for stamp in ["2024-01-02T02:30:00", "2024-01-02T02:30:00.123456Z"]:
            with self.assertRaises(ValueError):
                render_turn({**turn("a"), "saidAt": stamp})


if __name__ == "__main__":
    main()
