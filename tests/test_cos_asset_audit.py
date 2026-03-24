import csv
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from tools import check_cos_signed_assets
from tools.check_cos_signed_assets import build_cos_object_key, load_manifest_candidates


class CosAssetAuditTests(unittest.TestCase):
    def test_load_manifest_candidates_keeps_only_ok_rows_with_saved_path(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            manifest = Path(tmpdir) / "manifest.csv"
            with manifest.open("w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(
                    f,
                    fieldnames=["folder", "kind", "source_url", "status", "bytes", "mime_type", "saved_path"],
                )
                writer.writeheader()
                writer.writerow(
                    {
                        "folder": "w-sound",
                        "kind": "animation",
                        "source_url": "https://example.com/w.mp4",
                        "status": "ok",
                        "bytes": "38242",
                        "mime_type": "video/mp4",
                        "saved_path": "phonemes/w-sound/animation/w-sound.mp4",
                    }
                )
                writer.writerow(
                    {
                        "folder": "w-sound",
                        "kind": "word1",
                        "source_url": "https://example.com/w1.mp4",
                        "status": "non_mp4",
                        "bytes": "0",
                        "mime_type": "text/html",
                        "saved_path": "",
                    }
                )

            rows = load_manifest_candidates(manifest)

        self.assertEqual(
            rows,
            [
                {
                    "folder": "w-sound",
                    "kind": "animation",
                    "saved_path": "phonemes/w-sound/animation/w-sound.mp4",
                }
            ],
        )

    def test_build_cos_object_key_uses_prefix_and_strips_phonemes_prefix(self):
        key = build_cos_object_key("phonemes/w-sound/animation/w-sound.mp4", "sos/phonemes")
        self.assertEqual(key, "sos/phonemes/w-sound/animation/w-sound.mp4")

    def test_probe_url_prefers_head_success_without_get_fallback(self):
        head_response = mock.Mock()
        head_response.status_code = 200
        head_response.close = mock.Mock()

        with mock.patch.object(check_cos_signed_assets.requests, "head", return_value=head_response) as head_mock:
            with mock.patch.object(check_cos_signed_assets.requests, "get") as get_mock:
                ok, status = check_cos_signed_assets._probe_url("https://example.com/video.mp4")

        self.assertEqual((ok, status), (True, 200))
        head_mock.assert_called_once()
        get_mock.assert_not_called()
        head_response.close.assert_called_once()

    def test_probe_url_falls_back_to_get_when_head_times_out(self):
        get_response = mock.Mock()
        get_response.status_code = 206
        get_response.close = mock.Mock()

        with mock.patch.object(
            check_cos_signed_assets.requests,
            "head",
            side_effect=check_cos_signed_assets.requests.exceptions.ReadTimeout("head timeout"),
        ) as head_mock:
            with mock.patch.object(check_cos_signed_assets.requests, "get", return_value=get_response) as get_mock:
                ok, status = check_cos_signed_assets._probe_url("https://example.com/video.mp4")

        self.assertEqual((ok, status), (True, 206))
        head_mock.assert_called_once()
        get_mock.assert_called_once()
        get_response.close.assert_called_once()


if __name__ == "__main__":
    unittest.main()
