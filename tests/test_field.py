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

    def test_malformed_numeric_controls_use_safe_defaults(self):
        field = build_field(
            "",
            density="not-a-number",
            turbulence=float("nan"),
            gravity=None,
        )

        self.assertEqual(field["seed"], "Sebby's signal")
        self.assertEqual(field["slug"], "sebby-s-signal")
        self.assertEqual(field["metrics"]["glyphs"], 132)
        self.assertEqual(field["metrics"]["gravity"], 0.54)
        self.assertEqual(field["metrics"]["turbulence"], 0.72)

    def test_slug_is_url_safe(self):
        field = build_field(" Weird / Atlas: 42! ")

        self.assertEqual(field["slug"], "weird-atlas-42")


if __name__ == "__main__":
    unittest.main()
