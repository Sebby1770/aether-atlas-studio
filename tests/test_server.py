import json
import socket
import tempfile
import threading
import unittest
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
        cls.server = app.AtlasServer(("127.0.0.1", cls.port), app.AtlasHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    def setUp(self):
        # Each test starts with its own request budget and empty gallery.
        app._rate_buckets.clear()
        self.gallery_file.write_text("[]", encoding="utf-8")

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

    def test_deepfield_matches_the_standalone_player(self):
        expected, script_hash = app.compile_land()
        response, body = self._request("GET", "/deepfield")
        self.assertEqual(response.status, 200)
        self.assertEqual(body, expected)
        self.assertEqual(body, (Path(__file__).resolve().parents[1] / "docs" / "deepfield.html").read_bytes())
        self.assertIn(script_hash, response.getheader("Content-Security-Policy"))
        head, empty = self._request("HEAD", "/deepfield")
        self.assertEqual(int(head.getheader("Content-Length")), len(body))
        self.assertEqual(empty, b"")
        _, editor = self._request("GET", "/")
        self.assertIn(b'href="/deepfield"', editor)

    def test_reef_demo_and_local_link_share_a_csp_hash(self):
        html, digest = app.compile_reef()
        self.assertEqual(html, (Path(__file__).resolve().parents[1] / "docs" / "ocean.html").read_bytes())
        for path in ("/ocean", "/ocean.html"):
            response, body = self._request("GET", path)
            self.assertEqual(body, html)
            self.assertIn(digest, response.getheader("Content-Security-Policy"))
        studio, index = self._request("GET", "/")
        self.assertIn(b'href="/ocean"', index)
        self.assertNotIn(digest, studio.getheader("Content-Security-Policy"))

    def test_skyferry_routes_match_portable_game_and_policy(self):
        html, digest = app.compile_ports()
        self.assertEqual(html, (Path(__file__).resolve().parents[1] / "docs" / "sky.html").read_bytes())
        for path in ("/sky", "/sky.html"):
            response, body = self._request("GET", path)
            self.assertEqual(response.status, 200)
            self.assertEqual(body, html)
            self.assertIn(digest, response.getheader("Content-Security-Policy"))
        studio, index = self._request("GET", "/")
        self.assertIn(b'href="/sky"', index)
        self.assertNotIn(digest, studio.getheader("Content-Security-Policy"))
        self.assertIn(b'href="sky.html"', app.compile_land()[0])

    def test_concert_policy_is_limited_to_the_bundled_player(self):
        expected, script_hash = app.compile_concert()
        get, html = self._request("GET", "/concert")
        head, empty = self._request("HEAD", "/concert")
        studio, index = self._request("GET", "/")
        self.assertEqual(get.status, 200)
        self.assertEqual(html, expected)
        self.assertIn(script_hash, get.getheader("Content-Security-Policy"))
        self.assertNotIn(script_hash, studio.getheader("Content-Security-Policy"))
        self.assertIn(b'href="/concert"', index)
        self.assertEqual(head.status, 200)
        self.assertEqual(empty, b"")
        self.assertEqual(int(head.getheader("Content-Length")), len(html))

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

    def test_gallery_restores_the_latest_edited_score_for_a_map(self):
        response, data = self._request("GET", "/api/field?seed=scored")
        field = json.loads(data)
        self.assertEqual(response.status, 200)
        for route in ([1, 2, 3], [5, 4, 5, 7]):
            field["score"].update({"route": route, "bpm": 109, "voice": "harp"})
            response, data = self._request("POST", "/api/gallery/save", {"field": field})
            self.assertEqual(response.status, 200)
            self.assertEqual(len(json.loads(data)["items"]), 1)
        response, data = self._request("GET", "/api/gallery/" + field["share_code"])
        self.assertEqual(json.loads(data)["item"]["score"], field["score"])

    def test_gallery_preserves_complete_recipe_and_preview(self):
        recipe = {
            "seed": "a & b", "mood": "nebula", "mood_b": "tide", "blend": .34,
            "physics": "wells", "remix_with": "second", "mix": .63,
            "symmetry": 3, "density": 71, "gravity": 0,
        }
        response, data = self._request("POST", "/api/field", recipe)
        self.assertEqual(response.status, 200)
        field = json.loads(data)
        response, data = self._request("POST", "/api/gallery/save", {"field": field})
        self.assertEqual(response.status, 200)
        saved = json.loads(data)["saved"]
        self.assertEqual(saved["recipe"], field["recipe"])
        self.assertEqual(len(saved["preview"]), len(field["paths"]))
        response, data = self._request("POST", "/api/field", saved["recipe"])
        self.assertEqual(response.status, 200)
        self.assertEqual(json.loads(data)["nodes"], field["nodes"])

    def test_invalid_input_returns_json_without_touching_gallery(self):
        for method, path, body in [
            ("GET", "/api/field?density=wrong", None),
            ("GET", "/api/evolve?generations=wrong", None),
            ("POST", "/api/field", {"gravity": []}),
            ("POST", "/api/gallery/save", {"field": {"seed": "incomplete"}}),
        ]:
            with self.subTest(path=path):
                response, data = self._request(method, path, body)
                self.assertEqual(response.status, 400)
                self.assertEqual(json.loads(data)["error"], "bad_request")
        self.assertEqual(app._load_gallery(), [])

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

    def test_health_reports_version_5(self):
        response, data = self._request("GET", "/api/health")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertTrue(payload["ok"])
        self.assertEqual(payload["version"], "5.0")
        self.assertIn("uptime_s", payload)
        self.assertEqual(response.getheader("Cross-Origin-Opener-Policy"), "same-origin")

    def test_identicon_endpoint_returns_svg(self):
        response, data = self._request("GET", "/api/identicon?seed=hello&mood=ion")
        self.assertEqual(response.status, 200)
        body = data.decode("utf-8")
        self.assertIn("<svg", body)
        payload = json.loads(body)
        self.assertIn("<svg", payload["svg"])

    def test_audio_map_endpoint(self):
        response, data = self._request("GET", "/api/audio-map?seed=score-seed&mood=solar")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertIn("bpm", payload)
        self.assertIn("root_hz", payload)

    def test_palettes_cvd_endpoint(self):
        none_response, none_data = self._request("GET", "/api/palettes?cvd=none")
        deut_response, deut_data = self._request("GET", "/api/palettes?cvd=deuteranopia")
        self.assertEqual(none_response.status, 200)
        self.assertEqual(deut_response.status, 200)
        none = json.loads(none_data.decode("utf-8"))
        deut = json.loads(deut_data.decode("utf-8"))
        self.assertIn("palettes", none)
        self.assertIn("magma", none["palettes"])
        self.assertNotEqual(
            none["palettes"]["aurora"]["primary"],
            deut["palettes"]["aurora"]["primary"],
        )

    def test_validate_endpoint_accepts_field(self):
        _, field_data = self._request("GET", "/api/field?seed=validate-me&mood=umbra&density=80")
        field = json.loads(field_data.decode("utf-8"))
        response, data = self._request("POST", "/api/validate", field)
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertTrue(payload["valid"])
        self.assertEqual(payload["checksum"], field["checksum"])

        bad_response, bad_data = self._request("POST", "/api/validate", {"seed": "nope"})
        self.assertIn(bad_response.status, (200, 400))
        bad = json.loads(bad_data.decode("utf-8"))
        self.assertFalse(bad["valid"])

    def test_gallery_export_and_delete(self):
        save_response, save_data = self._request(
            "POST",
            "/api/gallery/save",
            {"seed": "export seed", "mood": "magma", "density": 90},
        )
        self.assertEqual(save_response.status, 200)
        saved = json.loads(save_data.decode("utf-8"))
        code = saved["saved"]["share_code"]

        export_response, export_data = self._request("GET", "/api/gallery/export")
        self.assertEqual(export_response.status, 200)
        exported = json.loads(export_data.decode("utf-8"))
        if isinstance(exported, dict):
            items = exported.get("items", [])
        else:
            items = exported
        self.assertTrue(any(item.get("share_code") == code for item in items))

        delete_response, delete_data = self._request("DELETE", f"/api/gallery/{code}")
        self.assertEqual(delete_response.status, 200)
        deleted = json.loads(delete_data.decode("utf-8"))
        self.assertEqual(str(deleted.get("deleted")).upper(), code.upper())

        missing_response, _ = self._request("GET", f"/api/gallery/{code}")
        self.assertEqual(missing_response.status, 404)

    def test_sky_catalog_endpoint(self):
        response, data = self._request("GET", "/api/sky-catalog")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        asterisms = payload.get("asterisms") or payload.get("items") or payload
        self.assertEqual(len(asterisms), 8)

    def test_field_accepts_physics_and_new_mood(self):
        response, data = self._request("GET", "/api/field?seed=ion-field&mood=ion&physics=drift&density=80")
        self.assertEqual(response.status, 200)
        payload = json.loads(data.decode("utf-8"))
        self.assertEqual(payload["mood"], "ion")
        self.assertEqual(payload["physics"], "drift")
        self.assertIn("clusters", payload)
        self.assertIn("magnitude", payload["nodes"][0])
        self.assertIn("spectral", payload["nodes"][0])


if __name__ == "__main__":
    unittest.main()
