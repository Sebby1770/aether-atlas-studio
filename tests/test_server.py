import json
import socket
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

import app


class ServerApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tempdir = tempfile.TemporaryDirectory()
        cls.data_dir = Path(cls.tempdir.name) / "data"
        cls.gallery_file = cls.data_dir / "gallery.json"
        cls.data_dir.mkdir(parents=True, exist_ok=True)
        cls.gallery_file.write_text("[]", encoding="utf-8")

        cls._gallery_patch = patch.object(app, "DATA", cls.data_dir)
        cls._gallery_file_patch = patch.object(app, "GALLERY_FILE", cls.gallery_file)
        cls._gallery_patch.start()
        cls._gallery_file_patch.start()

        cls.port = cls._free_port()
        cls.server = ThreadingHTTPServer(("127.0.0.1", cls.port), app.AtlasHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls._gallery_file_patch.stop()
        cls._gallery_patch.stop()
        cls.tempdir.cleanup()

    @classmethod
    def _free_port(cls) -> int:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
            probe.bind(("127.0.0.1", 0))
            return probe.getsockname()[1]

    def _request(self, method: str, path: str, body: dict | None = None):
        import http.client

        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        payload = None
        headers = {}
        if body is not None:
            payload = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
            headers["Content-Length"] = str(len(payload))
        connection.request(method, path, body=payload, headers=headers)
        response = connection.getresponse()
        data = response.read()
        connection.close()
        return response, data

    def test_get_field_returns_json(self):
        response, data = self._request("GET", "/api/field?seed=test-signal&mood=signal&layers=3&symmetry=1")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["seed"], "test-signal")
        self.assertEqual(payload["mood"], "signal")
        self.assertEqual(payload["metrics"]["layers"], 3)
        self.assertEqual(response.getheader("X-Content-Type-Options"), "nosniff")

    def test_post_field_accepts_json_body(self):
        response, data = self._request(
            "POST",
            "/api/field",
            {
                "seed": "post body",
                "mood": "frost",
                "density": 88,
                "turbulence": 0.4,
                "gravity": 0.5,
                "layers": 2,
                "symmetry": 2,
            },
        )
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["seed"], "post body")
        self.assertEqual(payload["mood"], "frost")
        self.assertEqual(payload["metrics"]["symmetry"], 2)

    def test_presets_endpoint_lists_builtins(self):
        response, data = self._request("GET", "/api/presets")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertIn("presets", payload)
        self.assertGreaterEqual(len(payload["presets"]), 6)

    def test_gallery_save_and_list(self):
        save_response, save_data = self._request(
            "POST",
            "/api/gallery/save",
            {"seed": "gallery seed", "mood": "dusk", "density": 100, "layers": 1, "symmetry": 0},
        )
        self.assertEqual(save_response.status, 200)
        saved = json.loads(save_data.decode("utf-8"))
        self.assertEqual(saved["saved"]["seed"], "gallery seed")

        list_response, list_data = self._request("GET", "/api/gallery")
        self.assertEqual(list_response.status, 200)
        gallery = json.loads(list_data.decode("utf-8"))
        self.assertEqual(gallery["items"][0]["seed"], "gallery seed")

    def test_rate_limit_blocks_excess_requests(self):
        with patch.object(app, "RATE_LIMIT", 3), patch.object(app, "RATE_WINDOW", 60.0):
            app._rate_buckets.clear()
            statuses = []
            for _ in range(4):
                response, _ = self._request("GET", "/api/presets")
                statuses.append(response.status)
            self.assertEqual(statuses[:3], [200, 200, 200])
            self.assertEqual(statuses[3], 429)

    def test_get_lore_endpoint(self):
        response, data = self._request("GET", "/api/lore?seed=lore-signal&mood=nebula")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["seed"], "lore-signal")
        self.assertEqual(payload["mood"], "nebula")
        self.assertIn("lore", payload)

    def test_field_accepts_remix_and_blend_params(self):
        response, data = self._request(
            "GET",
            "/api/field?seed=alpha&mood=aurora&mood_b=ember&blend=0.5&remix_with=beta&mix=0.25&density=90",
        )
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["remix_with"], "beta")
        self.assertEqual(payload["mix"], 0.25)
        self.assertEqual(payload["blend"], 0.5)
        self.assertIn("lore", payload)

    def test_post_remix_combines_payloads(self):
        response, data = self._request(
            "POST",
            "/api/remix",
            {
                "a": {"seed": "alpha", "mood": "aurora", "density": 80},
                "b": {"seed": "beta", "mood": "ember", "density": 80},
                "mix": 0.6,
            },
        )
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["mix"], 0.6)
        self.assertIn("remix", payload)
        self.assertEqual(payload["remix"]["b"]["seed"], "beta")

    def test_post_batch_generates_multiple_fields(self):
        response, data = self._request(
            "POST",
            "/api/batch",
            {"seeds": ["one", "two", "three"], "mood": "frost", "density": 72},
        )
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["count"], 3)
        self.assertEqual(len(payload["fields"]), 3)
        self.assertTrue(all("stars" in field for field in payload["fields"]))

    def test_get_evolve_returns_lineage(self):
        response, data = self._request("GET", "/api/evolve?seed=evolve-me&generations=5&mood=aurora")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(len(payload["lineage"]), 5)
        self.assertIn("best", payload)

    def test_get_search_finds_gallery_and_presets(self):
        self._request(
            "POST",
            "/api/gallery/save",
            {"seed": "searchable copper bloom", "mood": "ember", "density": 90},
        )
        response, data = self._request("GET", "/api/search?q=copper")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertGreaterEqual(len(payload["results"]), 1)

    def test_get_mood_suggest_returns_period(self):
        response, data = self._request("GET", "/api/mood-suggest?hour=7")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["period"], "dawn")
        self.assertEqual(payload["mood"], "ember")

    def test_gallery_share_code_lookup(self):
        save_response, save_data = self._request(
            "POST",
            "/api/gallery/save",
            {"seed": "share code seed", "mood": "nebula", "density": 100},
        )
        self.assertEqual(save_response.status, 200)
        saved = json.loads(save_data.decode("utf-8"))
        code = saved["saved"]["share_code"]
        self.assertEqual(len(code), 6)

        lookup_response, lookup_data = self._request("GET", f"/api/gallery/{code}")
        self.assertEqual(lookup_response.status, 200)
        item = json.loads(lookup_data.decode("utf-8"))["item"]
        self.assertEqual(item["seed"], "share code seed")

        missing_response, _ = self._request("GET", "/api/gallery/ZZZZZZ")
        self.assertEqual(missing_response.status, 404)


if __name__ == "__main__":
    unittest.main()