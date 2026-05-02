import unittest

from aether_atlas import build_field


class FieldGenerationTests(unittest.TestCase):
    def test_same_seed_is_repeatable_for_core_geometry(self):
        first = build_field("repeatable signal", mood="ember", density=96)
        second = build_field("repeatable signal", mood="ember", density=96)

        self.assertEqual(first["checksum"], second["checksum"])
        self.assertEqual(first["nodes"], second["nodes"])
        self.assertEqual(first["links"], second["links"])

    def test_input_ranges_are_clamped(self):
        field = build_field("range check", density=999, turbulence=3, gravity=-4)

        self.assertEqual(field["metrics"]["glyphs"], 220)
        self.assertEqual(field["metrics"]["gravity"], 0.0)
        self.assertEqual(field["metrics"]["turbulence"], 1.0)

    def test_unknown_mood_falls_back_to_aurora(self):
        field = build_field("fallback", mood="unknown")

        self.assertEqual(field["mood"], "aurora")
        self.assertEqual(field["palette"]["name"], "Aurora")


if __name__ == "__main__":
    unittest.main()
