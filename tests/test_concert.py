import base64
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from aether_atlas import build_field
from aether_atlas.concert import catalogue, compile_concert


class ConcertTests(unittest.TestCase):
    def test_all_movements_reopen_in_studio(self):
        movements = catalogue()
        self.assertEqual([m["title"] for m in movements], [
            "Violet Current", "Salt Lantern", "Echo Atrium", "Bloom Circuit", "Glass Engine",
        ])
        for item in movements:
            field = build_field(**item["recipe"])
            self.assertEqual(item["stars"], field["stars"])
            self.assertEqual(item["score"], field["score"])
            self.assertEqual(len(item["stars"]), 12)
            self.assertEqual({star["id"] for star in item["stars"]}, set(item["score"]["route"]))

    def test_single_file_has_exact_script_policy_and_static_catalogue(self):
        page, policy = compile_concert()
        self.assertLess(len(page), 100_000)
        self.assertNotIn(b"{{", page)
        self.assertNotIn(b"generated_at", page)
        self.assertNotIn(b"/api/", page)
        self.assertNotRegex(page, rb'<(?:script|img|audio|video)\s+[^>]*src=')
        self.assertNotIn(b'rel="stylesheet"', page)
        inline, = re.findall(b"<script>(.*?)</script>", page, re.S)
        digest = base64.b64encode(hashlib.sha256(inline).digest()).decode()
        self.assertEqual(policy, f"'sha256-{digest}'")
        actual = re.search(b'id="catalogue">(.*?)</script>', page, re.S)
        self.assertEqual(json.loads(actual[1]), catalogue())

    def test_build_in_a_fresh_process_is_reproducible_under_a_subdirectory(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "aether-atlas-studio" / "index.html"
            subprocess.run([sys.executable, "-m", "aether_atlas.concert", "--output", str(target)],
                           check=True, capture_output=True)
            self.assertEqual(target.read_bytes(), compile_concert()[0])
            self.assertEqual(list(target.parent.iterdir()), [target])
