import unittest

from aether_atlas import (
    batch_fields,
    build_field,
    evolve_seed,
    generate_share_code,
    list_presets,
    lookup_lore,
    remix_fields,
    search_constellations,
    suggest_mood_for_hour,
)
from aether_atlas.field import PALETTES, _blend_hex, mutate_seed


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

    def test_field_includes_lore(self):
        field = build_field("lore signal", mood="aurora")

        self.assertIn("lore", field)
        self.assertGreater(len(field["lore"].split(".")), 1)

    def test_lookup_lore_is_deterministic(self):
        first = lookup_lore("story seed", mood="tide")
        second = lookup_lore("story seed", mood="tide")

        self.assertEqual(first, second)
        self.assertIn("lore", first)

    def test_mood_blend_interpolates_palette(self):
        pure = build_field("blend check", mood="aurora", mood_b="ember", blend=0.0)
        blended = build_field("blend check", mood="aurora", mood_b="ember", blend=0.5)
        full = build_field("blend check", mood="aurora", mood_b="ember", blend=1.0)

        self.assertEqual(pure["palette"]["primary"], PALETTES["aurora"]["primary"])
        self.assertEqual(full["palette"]["primary"], PALETTES["ember"]["primary"])
        self.assertEqual(
            blended["palette"]["primary"],
            _blend_hex(PALETTES["aurora"]["primary"], PALETTES["ember"]["primary"], 0.5),
        )

    def test_seed_remix_blends_geometry(self):
        primary = build_field("alpha seed", mood="aurora", density=80)
        secondary = build_field("beta seed", mood="aurora", density=80)
        remixed = build_field("alpha seed", mood="aurora", density=80, remix_with="beta seed", mix=0.5)

        self.assertEqual(remixed["remix_with"], "beta seed")
        self.assertEqual(remixed["mix"], 0.5)
        self.assertNotEqual(remixed["checksum"], primary["checksum"])
        self.assertNotEqual(remixed["nodes"], primary["nodes"])
        self.assertEqual(remixed["nodes"][0]["x"], round((primary["nodes"][0]["x"] + secondary["nodes"][0]["x"]) / 2, 5))

    def test_remix_fields_accepts_two_payloads(self):
        payload_a = {"seed": "alpha seed", "mood": "aurora", "density": 72}
        payload_b = {"seed": "beta seed", "mood": "ember", "density": 72}
        remixed = remix_fields(payload_a, payload_b, mix=0.4)

        self.assertIn("remix", remixed)
        self.assertEqual(remixed["mix"], 0.4)
        self.assertIn("lore", remixed)
        self.assertEqual(remixed["remix"]["a"]["seed"], "alpha seed")
        self.assertEqual(remixed["remix"]["b"]["seed"], "beta seed")

    def test_field_includes_star_catalog_and_share_code(self):
        field = build_field("star catalog seed", mood="aurora", density=96)

        self.assertIn("stars", field)
        self.assertEqual(len(field["stars"]), 12)
        self.assertIn("name", field["stars"][0])
        self.assertIn("share_code", field)
        self.assertEqual(len(field["share_code"]), 6)

    def test_share_code_is_deterministic(self):
        field = build_field("share code seed", mood="ember")
        first = generate_share_code(field["seed"], field["checksum"])
        second = generate_share_code(field["seed"], field["checksum"])

        self.assertEqual(first, second)
        self.assertEqual(len(first), 6)

    def test_mutate_seed_changes_phrase_deterministically(self):
        first = mutate_seed("origin seed", generation=1)
        second = mutate_seed("origin seed", generation=1)
        third = mutate_seed("origin seed", generation=2)

        self.assertEqual(first, second)
        self.assertNotEqual(first, third)

    def test_evolve_seed_returns_family_tree(self):
        result = evolve_seed("evolve origin", generations=5, mood="aurora", density=80)

        self.assertEqual(result["generations"], 5)
        self.assertEqual(len(result["lineage"]), 5)
        self.assertIn("fitness", result["lineage"][0])
        self.assertIn("best", result)
        self.assertIn(result["best"], result["lineage"])

    def test_batch_fields_generates_multiple_maps(self):
        fields = batch_fields(["alpha", "beta", "gamma"], mood="tide", density=72)

        self.assertEqual(len(fields), 3)
        self.assertEqual({field["seed"] for field in fields}, {"alpha", "beta", "gamma"})

    def test_suggest_mood_for_hour_maps_periods(self):
        self.assertEqual(suggest_mood_for_hour(6)["mood"], "ember")
        self.assertEqual(suggest_mood_for_hour(12)["mood"], "aurora")
        self.assertEqual(suggest_mood_for_hour(18)["mood"], "dusk")
        self.assertEqual(suggest_mood_for_hour(23)["mood"], "nebula")

    def test_search_constellations_matches_seed_and_checksum(self):
        gallery = [{"seed": "copper bloom relay", "checksum": "abc123def4", "title": "Copper"}]
        presets = list_presets()
        by_seed = search_constellations("copper", gallery=gallery, presets=presets)
        by_checksum = search_constellations("abc123", gallery=gallery, presets=presets)

        self.assertTrue(any(item["source"] == "gallery" for item in by_seed))
        self.assertTrue(any(item["source"] == "preset" for item in by_seed))
        self.assertEqual(by_checksum[0]["checksum"], "abc123def4")


if __name__ == "__main__":
    unittest.main()