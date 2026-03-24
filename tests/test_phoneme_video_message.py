import sys
import unittest
from pathlib import Path
from types import ModuleType
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

if "python_multipart" not in sys.modules:
    stub = ModuleType("python_multipart")
    stub.__version__ = "0.0.20"
    sys.modules["python_multipart"] = stub

import server


class PhonemeVideoMessageTests(unittest.TestCase):
    def test_extract_grouped_focus_word_phonemes_keeps_word_order_and_word_specific_phonemes(self):
        payload = {
            "analysis": {
                "weak_words": ["going", "ice", "sausages"],
                "weak_phonemes": ["T", "R"],
            },
            "alignment": {
                "phonemes": [
                    {"phoneme": "ih", "score": 51.0, "tag": "weak", "in_word": "going"},
                    {"phoneme": "ng", "score": 55.0, "tag": "weak", "in_word": "going"},
                    {"phoneme": "ow", "score": 59.0, "tag": "weak", "in_word": "going"},
                    {"phoneme": "s", "score": 57.0, "tag": "weak", "in_word": "ice"},
                    {"phoneme": "jh", "score": 49.0, "tag": "weak", "in_word": "sausages"},
                    {"phoneme": "ih", "score": 58.0, "tag": "weak", "in_word": "sausages"},
                    {"phoneme": "z", "score": 61.0, "tag": "weak", "in_word": "sausages"},
                    {"phoneme": "g", "score": 92.0, "tag": "ok", "in_word": "going"},
                ]
            },
        }

        result = server._extract_grouped_focus_word_phonemes(payload, top_n=8, per_word=3)

        self.assertEqual(
            result,
            [
                {"word": "going", "phonemes": ["IH", "NG", "OW"]},
                {"word": "ice", "phonemes": ["S"]},
                {"word": "sausages", "phonemes": ["JH", "IH", "Z"]},
            ],
        )

    def test_extract_focus_word_phonemes_prefers_low_phonemes_from_focus_words(self):
        payload = {
            "analysis": {
                "weak_words": ["sausages"],
                "weak_phonemes": ["T", "R"],
            },
            "alignment": {
                "phonemes": [
                    {"phoneme": "s", "score": 62.0, "tag": "weak", "in_word": "sausages"},
                    {"phoneme": "jh", "score": 58.0, "tag": "weak", "in_word": "sausages"},
                    {"phoneme": "t", "score": 40.0, "tag": "weak", "in_word": "today"},
                    {"phoneme": "r", "score": 55.0, "tag": "weak", "in_word": "harbin"},
                ]
            },
        }

        result = server._extract_focus_word_phonemes(payload, top_n=3)

        self.assertEqual(result, ["S", "JH"])

    def test_prioritize_recommendation_phonemes_falls_back_to_global_weak_phonemes(self):
        result = server._prioritize_recommendation_phonemes(
            focus_word_phonemes=["S"],
            weak_phonemes=["T", "R"],
            top_n=3,
        )

        self.assertEqual(result, ["S", "T", "R"])

    def test_parent_push_message_groups_focus_words_with_their_phonemes(self):
        message = server._build_parent_push_message(
            student_name="",
            focus_words=["going", "ice", "sausages"],
            weak_phonemes=["T", "R"],
            recommended_phonemes=["NG", "G", "OW"],
            grouped_focus_word_phonemes=[
                {"word": "going", "phonemes": ["IH", "NG", "OW"]},
                {"word": "ice", "phonemes": ["S"]},
                {"word": "sausages", "phonemes": ["JH", "IH", "Z"]},
            ],
            links=[{"phoneme": "NG", "url": "https://example.com/ng.mp4"}],
            grouped_links=[
                {"word": "going", "phoneme": "IH", "url": "https://example.com/going-ih.mp4"},
                {"word": "ice", "phoneme": "S", "url": "https://example.com/ice-s.mp4"},
            ],
        )

        self.assertIn("重点练习词与对应音素：", message)
        self.assertIn("going：/IH/ /NG/ /OW/", message)
        self.assertIn("ice：/S/", message)
        self.assertIn("sausages：/JH/ /IH/ /Z/", message)
        self.assertIn("对应发音示范视频：", message)
        self.assertIn("going /IH/：https://example.com/going-ih.mp4", message)
        self.assertIn("ice /S/：https://example.com/ice-s.mp4", message)

    def test_pick_grouped_parent_push_links_prefers_first_available_link_for_each_focus_word(self):
        items = [
            {
                "phoneme": "IH",
                "matches": [
                    {"signed_url": "https://example.com/ih-1.mp4", "kind": "sound"},
                    {"signed_url": "https://example.com/ih-2.mp4", "kind": "sound"},
                ],
            },
            {
                "phoneme": "S",
                "matches": [
                    {"signed_url": "https://example.com/s-1.mp4", "kind": "sound"},
                ],
            },
            {
                "phoneme": "JH",
                "matches": [
                    {"signed_url": "https://example.com/jh-1.mp4", "kind": "sound"},
                ],
            },
        ]

        grouped_links = server._pick_grouped_parent_push_links(
            items=items,
            grouped_focus_word_phonemes=[
                {"word": "going", "phonemes": ["IH", "NG", "OW"]},
                {"word": "ice", "phonemes": ["S"]},
                {"word": "sausages", "phonemes": ["JH", "IH", "Z"]},
            ],
            max_links=3,
            per_word=1,
        )

        self.assertEqual(
            grouped_links,
            [
                {"word": "going", "phoneme": "IH", "kind": "sound", "url": "https://example.com/ih-1.mp4"},
                {"word": "ice", "phoneme": "S", "kind": "sound", "url": "https://example.com/s-1.mp4"},
                {"word": "sausages", "phoneme": "JH", "kind": "sound", "url": "https://example.com/jh-1.mp4"},
            ],
        )

    def test_pick_parent_push_links_prefers_signed_url_when_probe_is_inconclusive(self):
        items = [
            {
                "phoneme": "W",
                "matches": [
                    {
                        "signed_url": "https://cdn.example.com/w.mp4",
                        "local_url": "/api/sos/assets/phonemes/w-sound/animation/w-sound.mp4",
                        "kind": "animation",
                    }
                ],
            }
        ]

        with mock.patch.object(server, "_probe_signed_video_url", return_value=None, create=True):
            links = server._pick_parent_push_links(items, max_links=1, public_base_url="")

        self.assertEqual(
            links,
            [
                {
                    "phoneme": "W",
                    "kind": "animation",
                    "url": "https://cdn.example.com/w.mp4",
                }
            ],
        )

    def test_pick_parent_push_links_builds_absolute_local_fallback_when_public_base_is_available(self):
        items = [
            {
                "phoneme": "W",
                "matches": [
                    {
                        "signed_url": "https://bad.example.com/w.mp4",
                        "local_url": "/api/sos/assets/phonemes/w-sound/animation/w-sound.mp4",
                        "kind": "animation",
                    }
                ],
            }
        ]

        with mock.patch.object(server, "_probe_signed_video_url", return_value=False, create=True):
            links = server._pick_parent_push_links(
                items,
                max_links=1,
                public_base_url="https://school.example.com",
            )

        self.assertEqual(
            links,
            [
                {
                    "phoneme": "W",
                    "kind": "animation",
                    "url": "https://school.example.com/api/sos/assets/phonemes/w-sound/animation/w-sound.mp4",
                }
            ],
        )

    def test_pick_grouped_parent_push_links_omits_relative_local_fallback_without_public_base(self):
        items = [
            {
                "phoneme": "W",
                "matches": [
                    {
                        "signed_url": "https://bad.example.com/w.mp4",
                        "local_url": "/api/sos/assets/phonemes/w-sound/animation/w-sound.mp4",
                        "kind": "animation",
                    }
                ],
            }
        ]

        with mock.patch.object(server, "_probe_signed_video_url", return_value=False, create=True):
            grouped_links = server._pick_grouped_parent_push_links(
                items=items,
                grouped_focus_word_phonemes=[{"word": "wardrobe", "phonemes": ["W"]}],
                max_links=1,
                per_word=1,
                public_base_url="",
            )

        self.assertEqual(grouped_links, [])


if __name__ == "__main__":
    unittest.main()
