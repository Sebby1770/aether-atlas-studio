"""Chart geometry, interchange and gallery regressions."""

import copy
import json
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

import app
from aether_atlas import build_field, remix_fields, validate_field
from aether_atlas.field import _greedy_modularity


class ChartTests(unittest.TestCase):
    def test_seeded_score_is_a_reproducible_clockwise_melody(self):
        field = build_field("Midnight Relay", mood="umbra", density=118)
        self.assertEqual(field["score"], {
            "key": 52, "scale": "major", "bpm": 118, "voice": "glass",
            "route": [93, 117, 70, 52, 31, 73, 34, 8, 58, 24, 82, 69],
        })
        self.assertEqual(field["score"], build_field(**field["recipe"])["score"])
        self.assertCountEqual(field["score"]["route"], [star["id"] for star in field["stars"]])

    def test_score_validation_accepts_drafts_but_rejects_invalid_notes(self):
        field = build_field("Composer")
        score = field.pop("score")
        self.assertTrue(validate_field(field)["valid"])
        for route in ([], [0], [2, 3, 2]):
            field["score"] = {**score, "route": route}
            self.assertTrue(validate_field(field)["valid"])
        for key, value in (
            ("key", 67), ("scale", "unknown"), ("voice", "none"), ("bpm", 0),
            ("route", [True]), ("route", [10000]), ("route", [0] * 25),
        ):
            field["score"] = {**score, key: value}
            self.assertFalse(validate_field(field)["valid"])

    def test_paths_connect_every_named_star_without_cycles(self):
        for mode in ("drift", "wells", "flock", "lattice"):
            field = build_field("Night flight", density=82, symmetry=2, physics=mode)
            named = {star["id"] for star in field["stars"]}
            visited = {field["stars"][0]["id"]}
            self.assertEqual(len(field["paths"]), len(named) - 1)
            for path in field["paths"]:
                self.assertIn(path[0], visited)
                self.assertIn(path[-1], named)
                for node in path[1:]:
                    self.assertNotIn(node, visited)
                    self.assertLess(node, len(field["nodes"]))
                    visited.add(node)
            self.assertTrue(named.issubset(visited))

    def test_exact_normalized_recipe_restores_remix_after_json_round_trip(self):
        field = build_field(
            "  Test field  ", mood="frost", density=80, layers=4, symmetry=3,
            gravity=0, turbulence=.137, physics="wells", mood_b="ember",
            blend=.625, remix_with="sister field", mix=.482,
        )
        recipe = json.loads(json.dumps(field["recipe"]))
        self.assertEqual(recipe["density"], 80)
        self.assertEqual(recipe["seed"], "Test field")
        self.assertEqual(field["metrics"]["glyphs"], 320)
        restored = build_field(**recipe)
        for key in ("nodes", "links", "stars", "paths", "rings", "palette", "checksum", "share_code"):
            self.assertEqual(field[key], restored[key], key)

    def test_visible_ring_or_blend_edits_make_distinct_saves(self):
        variants = [
            build_field("Moon"),
            build_field("Moon", layers=3),
            build_field("Moon", mood_b="solar", blend=.4),
        ]
        self.assertEqual(len({item["share_code"] for item in variants}), len(variants))

    def test_default_geometry_is_compatible_with_existing_seed(self):
        field = build_field("Midnight Relay", mood="umbra", density=118)
        self.assertEqual(field["share_code"], "LMUE96")
        self.assertEqual(field["title"], "Violet Current")
        self.assertEqual(len(field["links"]), 259)

    def test_modularity_uses_stable_tie_breaking_and_handles_isolates(self):
        edges = [
            {"source": 0, "target": 1, "weight": 1},
            {"source": 1, "target": 2, "weight": 1},
            {"source": 2, "target": 3, "weight": 1},
            {"source": 3, "target": 0, "weight": 1},
        ]
        self.assertEqual(_greedy_modularity(5, edges), [0, 0, 1, 1, 2])
        self.assertEqual(_greedy_modularity(5, list(reversed(edges))), [0, 0, 1, 1, 2])

    def test_legacy_export_and_maximum_density_import(self):
        field = build_field("Layered", density=220, layers=6, symmetry=3)
        self.assertTrue(validate_field({"field": field})["valid"])
        field.pop("paths")
        field.pop("recipe")
        self.assertTrue(validate_field(field)["valid"])

    def test_import_rejects_broken_geometry_and_unsafe_colors(self):
        field = build_field("Check")
        for section, key, invalid in (
            ("nodes", "id", 5), ("nodes", "r", -1), ("nodes", "x", float("nan")),
            ("links", "source", -1), ("links", "target", 900),
            ("rings", "radius", -1), ("stars", "id", "0"),
            ("clusters", "color", "red;"), ("palette", "primary", '#fff" />'),
        ):
            with self.subTest(section=section, key=key):
                payload = copy.deepcopy(field)
                target = payload[section] if section == "palette" else payload[section][0]
                target[key] = invalid
                self.assertFalse(validate_field(payload)["valid"])
        field["paths"] = [[0, 2000]]
        self.assertFalse(validate_field(field)["valid"])


class GalleryTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name)
        patcher = patch.multiple(app, DATA=self.folder, GALLERY_FILE=self.folder / "gallery.json")
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_concurrent_saves_preserve_all_entries_and_leave_no_temp_files(self):
        entries = [{"checksum": str(i)} for i in range(18)]
        with ThreadPoolExecutor(max_workers=6) as workers:
            list(workers.map(app._save_gallery_entry, entries))
        self.assertCountEqual(app._load_gallery(), entries)
        self.assertEqual(list(self.folder.iterdir()), [app.GALLERY_FILE])

    def test_corrupt_gallery_is_preserved(self):
        app.GALLERY_FILE.write_text("broken", encoding="utf-8")
        with self.assertRaises(ValueError):
            app._save_gallery_entry({"checksum": "new"})
        self.assertEqual(app.GALLERY_FILE.read_text(encoding="utf-8"), "broken")

    def test_dual_payload_remix_uses_its_own_recipe(self):
        field = remix_fields(
            {"seed": "a", "mood": "ion", "density": 60},
            {"seed": "b", "mood": "ember", "density": 99},
            mix=.673,
        )
        entry = app._gallery_entry_from_field(field)
        self.assertIsNone(entry["recipe"])
        restored = remix_fields(entry["remix"]["a"], entry["remix"]["b"], entry["remix"]["mix"])
        self.assertEqual(restored["checksum"], field["checksum"])


if __name__ == "__main__":
    unittest.main()
