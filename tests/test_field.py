import unittest

from aether_atlas import build_field, list_presets
from aether_atlas.field import PALETTES


class FieldGenerationTests(unittest.TestCase):
    def test_same_seed_is_repeatable_for_core_geometry(self):
        first = build_field("repeatable signal", mood="ember", density=96)
        second = build_field("repeatable signal", mood="ember", density=96)

        self.assertEqual(first["checksum"], second["checksum"])
        self.assertEqual(first["nodes"], second["nodes"])
        self.assertEqual(first["links"], second["links"])

    def test_input_ranges_are_clamped(self):
        field = build_field("range check", density=999, turbulence=3, gravity=-4, layers=12, symmetry=0)

        self.assertEqual(field["metrics"]["glyphs"], 220)
        self.assertEqual(field["metrics"]["gravity"], 0.0)
        self.assertEqual(field["metrics"]["turbulence"], 1.0)
        self.assertEqual(field["metrics"]["layers"], 6)
        self.assertEqual(field["metrics"]["symmetry"], 0)
        self.assertEqual(build_field("symmetry clamp", symmetry=9)["metrics"]["symmetry"], 3)

    def test_unknown_mood_falls_back_to_aurora(self):
        field = build_field("fallback", mood="unknown")

        self.assertEqual(field["mood"], "aurora")
        self.assertEqual(field["palette"]["name"], "Aurora")

    def test_new_moods_are_available(self):
        for mood in ("nebula", "dusk", "frost", "signal"):
            with self.subTest(mood=mood):
                field = build_field("palette check", mood=mood)
                self.assertEqual(field["mood"], mood)
                self.assertEqual(field["palette"]["name"], PALETTES[mood]["name"])

    def test_layers_adds_extra_rings(self):
        baseline = build_field("layered", layers=0)
        layered = build_field("layered", layers=4)

        self.assertGreater(layered["metrics"]["rings"], baseline["metrics"]["rings"])
        self.assertEqual(layered["metrics"]["layers"], 4)

    def test_symmetry_increases_glyph_count(self):
        plain = build_field("mirror", density=40, symmetry=0)
        mirrored = build_field("mirror", density=40, symmetry=1)

        self.assertGreater(mirrored["metrics"]["glyphs"], plain["metrics"]["glyphs"])
        self.assertTrue(any(node.get("mirrored") for node in mirrored["nodes"]))

    def test_quad_symmetry_produces_mirrored_nodes(self):
        field = build_field("quad", density=24, symmetry=3)

        self.assertGreater(field["metrics"]["glyphs"], 24)
        self.assertTrue(any("mirror symmetry" in note for note in field["notes"]))

    def test_presets_are_listed(self):
        presets = list_presets()

        self.assertGreaterEqual(len(presets), 6)
        self.assertTrue(all("seed" in preset and "mood" in preset for preset in presets))


if __name__ == "__main__":
    unittest.main()