"""Deterministic procedural atlas data for the Aether Atlas UI."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import random
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any


PALETTES: dict[str, dict[str, str]] = {
    "aurora": {
        "name": "Aurora",
        "ink": "#080b0f",
        "veil": "#172018",
        "mist": "#e7f0d6",
        "primary": "#54f0b2",
        "secondary": "#f7c05f",
        "accent": "#ff6f91",
        "quiet": "#7ba7ff",
    },
    "ember": {
        "name": "Ember",
        "ink": "#100b0b",
        "veil": "#251815",
        "mist": "#fff0d0",
        "primary": "#ffb13d",
        "secondary": "#5ee3c2",
        "accent": "#ff5c7a",
        "quiet": "#a8b4ff",
    },
    "tide": {
        "name": "Tide",
        "ink": "#071014",
        "veil": "#132323",
        "mist": "#d5fff2",
        "primary": "#42d9c8",
        "secondary": "#ffcf70",
        "accent": "#e87bbf",
        "quiet": "#9fb8ff",
    },
    "orchid": {
        "name": "Orchid",
        "ink": "#0f0b12",
        "veil": "#211823",
        "mist": "#f6e4ff",
        "primary": "#d986ff",
        "secondary": "#72efb4",
        "accent": "#ff8758",
        "quiet": "#87b8ff",
    },
    "nebula": {
        "name": "Nebula",
        "ink": "#0a0812",
        "veil": "#1a1428",
        "mist": "#e8d4ff",
        "primary": "#b06cff",
        "secondary": "#ff6eb4",
        "accent": "#5ce1ff",
        "quiet": "#ffd166",
    },
    "dusk": {
        "name": "Dusk",
        "ink": "#120c10",
        "veil": "#241820",
        "mist": "#f5e0d8",
        "primary": "#ff8a5b",
        "secondary": "#c77dff",
        "accent": "#ffd166",
        "quiet": "#6ec8ff",
    },
    "frost": {
        "name": "Frost",
        "ink": "#060a10",
        "veil": "#101a24",
        "mist": "#e0f4ff",
        "primary": "#7dd3fc",
        "secondary": "#a5f3fc",
        "accent": "#f0abfc",
        "quiet": "#c4b5fd",
    },
    "signal": {
        "name": "Signal",
        "ink": "#050807",
        "veil": "#0f1814",
        "mist": "#d8ffe8",
        "primary": "#39ff88",
        "secondary": "#faff00",
        "accent": "#ff3366",
        "quiet": "#00d4ff",
    },
}

PRESETS: list[dict[str, Any]] = [
    {
        "id": "copper-bloom",
        "name": "Copper Bloom",
        "seed": "copper bloom relay",
        "mood": "ember",
        "density": 132,
        "turbulence": 0.72,
        "gravity": 0.54,
        "layers": 2,
        "symmetry": 0,
    },
    {
        "id": "velvet-weather",
        "name": "Velvet Weather",
        "seed": "velvet weather engine",
        "mood": "orchid",
        "density": 148,
        "turbulence": 0.58,
        "gravity": 0.62,
        "layers": 3,
        "symmetry": 1,
    },
    {
        "id": "quiet-orbital",
        "name": "Quiet Orbital",
        "seed": "quiet orbital market",
        "mood": "aurora",
        "density": 96,
        "turbulence": 0.35,
        "gravity": 0.48,
        "layers": 1,
        "symmetry": 0,
    },
    {
        "id": "nebula-drift",
        "name": "Nebula Drift",
        "seed": "nebula drift cathedral",
        "mood": "nebula",
        "density": 168,
        "turbulence": 0.81,
        "gravity": 0.44,
        "layers": 4,
        "symmetry": 2,
    },
    {
        "id": "frost-lantern",
        "name": "Frost Lantern",
        "seed": "frost lantern archive",
        "mood": "frost",
        "density": 112,
        "turbulence": 0.42,
        "gravity": 0.58,
        "layers": 2,
        "symmetry": 1,
    },
    {
        "id": "dusk-relay",
        "name": "Dusk Relay",
        "seed": "dusk relay observatory",
        "mood": "dusk",
        "density": 140,
        "turbulence": 0.66,
        "gravity": 0.51,
        "layers": 3,
        "symmetry": 0,
    },
    {
        "id": "signal-pulse",
        "name": "Signal Pulse",
        "seed": "green signal archive",
        "mood": "signal",
        "density": 156,
        "turbulence": 0.88,
        "gravity": 0.72,
        "layers": 5,
        "symmetry": 2,
    },
    {
        "id": "tide-memory",
        "name": "Tide Memory",
        "seed": "saltwater memory loop",
        "mood": "tide",
        "density": 124,
        "turbulence": 0.55,
        "gravity": 0.46,
        "layers": 2,
        "symmetry": 1,
    },
]

NAMES_LEFT = [
    "Glass",
    "Copper",
    "Lumen",
    "Wild",
    "Violet",
    "Salt",
    "Echo",
    "Morrow",
    "Kite",
    "Bloom",
    "Nova",
    "Velvet",
]

NAMES_RIGHT = [
    "Harbor",
    "Engine",
    "Orchard",
    "Telescope",
    "Current",
    "Archive",
    "Relay",
    "Lantern",
    "Circuit",
    "Weather",
    "Spindle",
    "Atrium",
]

STAR_PREFIXES = [
    "Alpha",
    "Beta",
    "Gamma",
    "Delta",
    "Epsilon",
    "Zeta",
    "Eta",
    "Theta",
    "Iota",
    "Kappa",
    "Lambda",
    "Mu",
]

STAR_CORES = [
    "Velorum",
    "Caeli",
    "Astrum",
    "Nexus",
    "Lumen",
    "Drift",
    "Spire",
    "Haven",
    "Pulse",
    "Crown",
    "Vale",
    "Reach",
]

STAR_SUFFIXES = [
    "Prime",
    "Minor",
    "Major",
    "Nova",
    "Echo",
    "Halo",
    "Crown",
    "Gate",
    "Arc",
    "Fold",
    "Bloom",
    "Relay",
]

MUTATION_WORDS = [
    "bloom",
    "relay",
    "signal",
    "drift",
    "orbit",
    "pulse",
    "ember",
    "tide",
    "frost",
    "nebula",
    "lantern",
    "archive",
    "circuit",
    "weather",
    "harbor",
    "engine",
    "spindle",
    "atrium",
    "current",
    "velvet",
]

SHARE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

NOTE_FRAGMENTS = [
    "soft drift around a bright attractor",
    "paired arcs crossing the western shelf",
    "dense signal knots near the inner tide",
    "thin connective tissue between distant glyphs",
    "a quiet wake curling behind the slow bodies",
    "three bright anchors holding the field open",
    "a restless edge with unusually clean symmetry",
    "warm pulses leaking through the outer ring",
]

LORE_OPENERS = [
    "Long ago, travelers named this constellation {title} after the {mood} tides that once lit the horizon.",
    "In the old charts, {title} was drawn as a {mood} beacon guiding quiet fleets through open sky.",
    "Storytellers say {title} formed when a {mood} signal folded back on itself and never let go.",
    "The first observers of {title} described a {mood} lattice pulsing between memory and motion.",
]

LORE_MIDDLES = [
    "Its glyphs drift in patterns older than the seed that summoned them, weaving arcs across the inner field.",
    "Each node carries a faint echo of the phrase \"{seed}\", bending gravity into soft orbital rings.",
    "Pilots still use its brighter anchors to triangulate calm passages through restless turbulence.",
    "When stability falls, the outer rings brighten and the field whispers through its connective tissue.",
]

LORE_CLOSERS = [
    "Those who study it claim the map changes mood but never forgets its origin.",
    "Even paused at mid-phase, the constellation keeps its signature intact.",
    "Remixed with sister seeds, it becomes a bridge between two remembered skies.",
]


@dataclass(frozen=True)
class FieldParams:
    seed: str
    mood: str
    density: int
    turbulence: float
    gravity: float
    layers: int
    symmetry: int
    mood_b: str = "aurora"
    blend: float = 0.0
    remix_with: str = ""
    mix: float = 0.0


PALETTE_KEYS = ("ink", "veil", "mist", "primary", "secondary", "accent", "quiet")


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _hash_seed(seed: str, mood: str) -> int:
    digest = hashlib.sha256(f"{seed}::{mood}".encode("utf-8")).hexdigest()
    return int(digest[:16], 16)


def _norm(value: float) -> float:
    return round(_clamp(value, 0.0, 1.0), 5)


def _node_position(rng: random.Random, i: int, count: int, turbulence: float) -> tuple[float, float]:
    golden = math.pi * (3.0 - math.sqrt(5.0))
    radius = math.sqrt((i + 0.5) / count)
    angle = i * golden + rng.uniform(-0.26, 0.26) * turbulence

    swirl = math.sin(i * 0.19 + rng.random() * math.tau) * 0.035 * turbulence
    x = 0.5 + math.cos(angle) * (radius * 0.47 + swirl)
    y = 0.5 + math.sin(angle) * (radius * 0.47 - swirl)
    return _norm(x), _norm(y)


def _distance(a: dict[str, Any], b: dict[str, Any]) -> float:
    return math.hypot(a["x"] - b["x"], a["y"] - b["y"])


def _mirror_x(x: float) -> float:
    return _norm(1.0 - x)


def _mirror_y(y: float) -> float:
    return _norm(1.0 - y)


def _apply_symmetry(nodes: list[dict[str, Any]], symmetry: int) -> list[dict[str, Any]]:
    """Mirror nodes for symmetry modes: 0=none, 1=vertical, 2=horizontal, 3=both."""

    if symmetry <= 0:
        return nodes

    mirrored: list[dict[str, Any]] = []
    next_id = len(nodes)

    for node in nodes:
        mirrored.append(node)
        variants: list[tuple[float, float]] = []

        if symmetry in (1, 3):
            variants.append((_mirror_x(node["x"]), node["y"]))
        if symmetry in (2, 3):
            variants.append((node["x"], _mirror_y(node["y"])))
        if symmetry == 3:
            variants.append((_mirror_x(node["x"]), _mirror_y(node["y"])))

        for x, y in variants:
            mirrored.append(
                {
                    "id": next_id,
                    "x": x,
                    "y": y,
                    "r": node["r"],
                    "phase": round(node["phase"] + math.pi * 0.5, 5),
                    "drift": node["drift"],
                    "mass": node["mass"],
                    "family": node["family"],
                    "mirrored": True,
                }
            )
            next_id += 1

    for index, node in enumerate(mirrored):
        node["id"] = index

    return mirrored


def _build_nodes(rng: random.Random, params: FieldParams) -> list[dict[str, Any]]:
    nodes: list[dict[str, Any]] = []
    count = params.density
    for i in range(count):
        x, y = _node_position(rng, i, count, params.turbulence)
        magnitude = rng.random()
        nodes.append(
            {
                "id": i,
                "x": x,
                "y": y,
                "r": round(0.9 + magnitude * 3.3, 3),
                "phase": round(rng.random() * math.tau, 5),
                "drift": round(0.18 + rng.random() * 1.35 * params.turbulence, 5),
                "mass": round(0.4 + magnitude * (1.2 + params.gravity), 4),
                "family": rng.randrange(5),
                "mirrored": False,
            }
        )
    return _apply_symmetry(nodes, params.symmetry)


def _build_links(nodes: list[dict[str, Any]], gravity: float) -> list[dict[str, Any]]:
    links: list[dict[str, Any]] = []
    limit = 0.115 + gravity * 0.035

    for index, node in enumerate(nodes):
        candidates: list[tuple[float, int]] = []
        for other_index in range(index + 1, len(nodes)):
            other = nodes[other_index]
            dist = _distance(node, other)
            same_family = node["family"] == other["family"]
            threshold = limit * (1.22 if same_family else 0.86)
            if dist < threshold:
                candidates.append((dist, other_index))

        candidates.sort(key=lambda item: item[0])
        for dist, other_index in candidates[:3]:
            weight = round(1.0 - dist / max(limit, 0.001), 4)
            if weight > 0.1:
                links.append({"source": index, "target": other_index, "weight": weight})

    return links[: max(50, int(len(nodes) * 2.2))]


def _build_rings(rng: random.Random, gravity: float, layers: int) -> list[dict[str, Any]]:
    ring_count = 7 + max(0, layers) * 2
    rings = []
    for i in range(ring_count):
        layer_boost = (i % max(layers + 1, 1)) * 0.018
        rings.append(
            {
                "x": round(0.18 + rng.random() * 0.64, 5),
                "y": round(0.16 + rng.random() * 0.68, 5),
                "radius": round(0.08 + rng.random() * 0.33 + gravity * 0.035 + layer_boost, 5),
                "tilt": round(rng.uniform(-0.42, 0.42), 5),
                "phase": round(rng.random() * math.tau, 5),
                "width": round(0.55 + rng.random() * 1.8 + layers * 0.08, 3),
                "layer": i % max(layers + 1, 1),
            }
        )
    return rings


def _build_notes(rng: random.Random, symmetry: int) -> list[str]:
    notes = rng.sample(NOTE_FRAGMENTS, k=3)
    if symmetry > 0:
        labels = {1: "vertical mirror symmetry engaged", 2: "horizontal mirror symmetry engaged", 3: "quad mirror symmetry engaged"}
        notes.append(labels.get(symmetry, "mirror symmetry engaged"))
    return notes


def _make_name(rng: random.Random) -> str:
    return f"{rng.choice(NAMES_LEFT)} {rng.choice(NAMES_RIGHT)}"


def _make_star_name(rng: random.Random) -> str:
    return f"{rng.choice(STAR_PREFIXES)} {rng.choice(STAR_CORES)} {rng.choice(STAR_SUFFIXES)}"


def _fitness_score(metrics: dict[str, Any]) -> float:
    glyph_factor = metrics.get("glyphs", 0) / 220.0
    stability_factor = metrics.get("stability", 0) / 100.0
    return round(stability_factor * 0.62 + glyph_factor * 0.38, 4)


def mutate_seed(seed: str, generation: int = 1) -> str:
    """Return a deterministically mutated seed phrase for evolution."""

    seed = (seed or "Sebby's signal").strip()[:80]
    rng = random.Random(_hash_seed(f"{seed}::mutate::{generation}", "aurora"))
    words = [word for word in seed.split() if word]
    if not words:
        words = ["signal"]

    strategy = rng.randrange(4)
    if strategy == 0 and len(words) > 1:
        words[rng.randrange(len(words))] = rng.choice(MUTATION_WORDS)
    elif strategy == 1:
        words.insert(rng.randrange(len(words) + 1), rng.choice(MUTATION_WORDS))
    elif strategy == 2 and len(words) > 2:
        words.pop(rng.randrange(len(words)))
    else:
        words.append(rng.choice(MUTATION_WORDS))

    if generation > 1:
        words.append(str(generation))
    return " ".join(words)[:80]


def evolve_seed(
    seed: str,
    generations: int = 5,
    mood: str = "aurora",
    **kwargs: Any,
) -> dict[str, Any]:
    """Evolve a seed over N generations, returning a family tree ranked by fitness."""

    generations = int(_clamp(float(generations), 1, 12))
    lineage: list[dict[str, Any]] = []
    current_seed = (seed or "Sebby's signal").strip()[:80]

    for generation in range(generations):
        if generation > 0:
            current_seed = mutate_seed(current_seed, generation)
        field = build_field(current_seed, mood=mood, **kwargs)
        fitness = _fitness_score(field["metrics"])
        lineage.append(
            {
                "generation": generation,
                "seed": current_seed,
                "fitness": fitness,
                "checksum": field["checksum"],
                "metrics": {
                    "glyphs": field["metrics"]["glyphs"],
                    "stability": field["metrics"]["stability"],
                },
                "parent": generation - 1 if generation > 0 else None,
            }
        )

        if generation < generations - 1:
            best = max(lineage, key=lambda item: item["fitness"])
            current_seed = best["seed"]

    return {
        "origin": seed,
        "generations": generations,
        "lineage": lineage,
        "best": max(lineage, key=lambda item: item["fitness"]),
    }


def build_star_catalog(
    nodes: list[dict[str, Any]],
    seed: str,
    mood: str = "aurora",
    limit: int = 12,
) -> list[dict[str, Any]]:
    """Name the brightest nodes with procedural star names."""

    limit = int(_clamp(float(limit), 1, 12))
    ranked = sorted(nodes, key=lambda node: (node.get("mass", 0), node.get("r", 0)), reverse=True)[:limit]
    rng = random.Random(_hash_seed(f"{seed}::stars", mood))
    catalog: list[dict[str, Any]] = []
    for rank, node in enumerate(ranked):
        catalog.append(
            {
                "rank": rank + 1,
                "id": node["id"],
                "name": _make_star_name(rng),
                "x": node["x"],
                "y": node["y"],
                "mass": node["mass"],
                "r": node["r"],
            }
        )
    return catalog


def suggest_mood_for_hour(hour: int | None = None) -> dict[str, str]:
    """Suggest a mood palette based on local hour of day."""

    if hour is None:
        hour = datetime.now().astimezone().hour
    hour = int(hour) % 24

    if 5 <= hour < 8:
        period, mood = "dawn", "ember"
    elif 8 <= hour < 17:
        period, mood = "day", "aurora"
    elif 17 <= hour < 20:
        period, mood = "dusk", "dusk"
    else:
        period, mood = "night", "nebula"

    return {
        "hour": str(hour),
        "period": period,
        "mood": mood,
        "name": PALETTES[mood]["name"],
    }


def generate_share_code(seed: str, checksum: str) -> str:
    """Return a deterministic 6-character gallery share code."""

    digest = hashlib.sha256(f"{seed}::{checksum}".encode("utf-8")).hexdigest()
    value = int(digest[:12], 16)
    code = ""
    for _ in range(6):
        value, index = divmod(value, len(SHARE_ALPHABET))
        code += SHARE_ALPHABET[index]
    return code


def search_constellations(
    query: str,
    gallery: list[dict[str, Any]] | None = None,
    presets: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Search gallery entries and presets by seed substring or checksum."""

    needle = (query or "").strip().lower()
    if not needle:
        return []

    gallery = gallery or []
    presets = presets or []
    results: list[dict[str, Any]] = []

    for item in gallery:
        seed = str(item.get("seed", "")).lower()
        checksum = str(item.get("checksum", "")).lower()
        share_code = str(item.get("share_code", "")).lower()
        if needle in seed or needle in checksum or (share_code and needle in share_code):
            results.append({"source": "gallery", **item})

    for preset in presets:
        seed = str(preset.get("seed", "")).lower()
        preset_id = str(preset.get("id", "")).lower()
        if needle in seed or needle in preset_id or needle in str(preset.get("name", "")).lower():
            results.append({"source": "preset", **preset})

    return results


def batch_fields(seeds: list[str], mood: str = "aurora", **kwargs: Any) -> list[dict[str, Any]]:
    """Generate multiple fields from a list of seeds."""

    fields: list[dict[str, Any]] = []
    for seed in seeds[:24]:
        fields.append(build_field(seed, mood=mood, **kwargs))
    return fields


def _hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    clean = hex_color.lstrip("#")
    return int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16)


def _rgb_to_hex(r: int, g: int, b: int) -> str:
    return f"#{r:02x}{g:02x}{b:02x}"


def _blend_hex(color_a: str, color_b: str, blend: float) -> str:
    mix = _clamp(blend, 0.0, 1.0)
    ar, ag, ab = _hex_to_rgb(color_a)
    br, bg, bb = _hex_to_rgb(color_b)
    return _rgb_to_hex(
        int(ar + (br - ar) * mix),
        int(ag + (bg - ag) * mix),
        int(ab + (bb - ab) * mix),
    )


def _blend_palettes(mood_a: str, mood_b: str, blend: float) -> dict[str, str]:
    palette_a = PALETTES[mood_a]
    palette_b = PALETTES[mood_b]
    mix = _clamp(blend, 0.0, 1.0)
    if mix <= 0.0:
        return dict(palette_a)
    if mix >= 1.0:
        return dict(palette_b)
    blended = {
        "name": f"{palette_a['name']} × {palette_b['name']}",
    }
    for key in PALETTE_KEYS:
        blended[key] = _blend_hex(palette_a[key], palette_b[key], mix)
    return blended


def _blend_nodes(nodes_a: list[dict[str, Any]], nodes_b: list[dict[str, Any]], mix: float) -> list[dict[str, Any]]:
    ratio = _clamp(mix, 0.0, 1.0)
    count = min(len(nodes_a), len(nodes_b))
    blended: list[dict[str, Any]] = []
    for index in range(count):
        left = nodes_a[index]
        right = nodes_b[index]
        blended.append(
            {
                "id": index,
                "x": _norm(left["x"] * (1.0 - ratio) + right["x"] * ratio),
                "y": _norm(left["y"] * (1.0 - ratio) + right["y"] * ratio),
                "r": round(left["r"] * (1.0 - ratio) + right["r"] * ratio, 3),
                "phase": round(left["phase"] * (1.0 - ratio) + right["phase"] * ratio, 5),
                "drift": round(left["drift"] * (1.0 - ratio) + right["drift"] * ratio, 5),
                "mass": round(left["mass"] * (1.0 - ratio) + right["mass"] * ratio, 4),
                "family": left["family"] if ratio < 0.5 else right["family"],
                "mirrored": bool(left.get("mirrored")) or bool(right.get("mirrored")),
            }
        )
    return blended


def _blend_rings(
    rings_a: list[dict[str, Any]],
    rings_b: list[dict[str, Any]],
    mix: float,
) -> list[dict[str, Any]]:
    ratio = _clamp(mix, 0.0, 1.0)
    count = min(len(rings_a), len(rings_b))
    blended: list[dict[str, Any]] = []
    for index in range(count):
        left = rings_a[index]
        right = rings_b[index]
        blended.append(
            {
                "x": round(left["x"] * (1.0 - ratio) + right["x"] * ratio, 5),
                "y": round(left["y"] * (1.0 - ratio) + right["y"] * ratio, 5),
                "radius": round(left["radius"] * (1.0 - ratio) + right["radius"] * ratio, 5),
                "tilt": round(left["tilt"] * (1.0 - ratio) + right["tilt"] * ratio, 5),
                "phase": round(left["phase"] * (1.0 - ratio) + right["phase"] * ratio, 5),
                "width": round(left["width"] * (1.0 - ratio) + right["width"] * ratio, 3),
                "layer": left["layer"] if ratio < 0.5 else right["layer"],
            }
        )
    return blended


def _build_lore(rng: random.Random, params: FieldParams, title: str) -> str:
    mood_name = PALETTES[params.mood]["name"].lower()
    opener = rng.choice(LORE_OPENERS).format(title=title, mood=mood_name, seed=params.seed)
    middle = rng.choice(LORE_MIDDLES).format(seed=params.seed)
    sentences = [opener, middle]
    if rng.random() > 0.35:
        sentences.append(rng.choice(LORE_CLOSERS))
    if params.remix_with and params.mix > 0.05:
        sentences.append(
            f"It now carries a blended memory of \"{params.remix_with}\" at {int(params.mix * 100)}% strength."
        )
    return " ".join(sentences)


def lookup_lore(seed: str, mood: str = "aurora") -> dict[str, str]:
    """Return a quick lore lookup without building full geometry."""

    seed = (seed or "Sebby's signal").strip()[:80]
    mood = mood if mood in PALETTES else "aurora"
    rng = random.Random(_hash_seed(seed, mood))
    title = _make_name(rng)
    params = FieldParams(seed=seed, mood=mood, density=132, turbulence=0.72, gravity=0.54, layers=2, symmetry=0)
    return {
        "seed": seed,
        "mood": mood,
        "title": title,
        "lore": _build_lore(rng, params, title),
    }


def _normalize_params(
    seed: str,
    mood: str = "aurora",
    density: int | str = 132,
    turbulence: float | str = 0.72,
    gravity: float | str = 0.54,
    layers: int | str = 2,
    symmetry: int | str = 0,
    mood_b: str | None = None,
    blend: float | str = 0.0,
    remix_with: str | None = None,
    mix: float | str = 0.0,
) -> FieldParams:
    seed = (seed or "Sebby's signal").strip()[:80]
    mood = mood if mood in PALETTES else "aurora"
    mood_b = mood_b if mood_b in PALETTES else mood
    remix_with = (remix_with or "").strip()[:80]
    return FieldParams(
        seed=seed,
        mood=mood,
        density=int(_clamp(float(density), 48, 220)),
        turbulence=_clamp(float(turbulence), 0.05, 1.0),
        gravity=_clamp(float(gravity), 0.0, 1.0),
        layers=int(_clamp(float(layers), 0, 6)),
        symmetry=int(_clamp(float(symmetry), 0, 3)),
        mood_b=mood_b,
        blend=_clamp(float(blend), 0.0, 1.0),
        remix_with=remix_with,
        mix=_clamp(float(mix), 0.0, 1.0),
    )


def _assemble_field(params: FieldParams, nodes: list[dict[str, Any]], links: list[dict[str, Any]], rings: list[dict[str, Any]], rng: random.Random) -> dict[str, Any]:
    checksum_seed = json.dumps(
        {
            "seed": params.seed,
            "remix_with": params.remix_with,
            "mix": params.mix,
            "nodes": nodes[:12],
        },
        sort_keys=True,
    ).encode("utf-8")
    checksum = hashlib.sha1(checksum_seed).hexdigest()[:10]
    stability = int(_clamp(100 - params.turbulence * 42 + params.gravity * 18 + len(links) / 20, 0, 100))
    title = _make_name(rng)
    palette = _blend_palettes(params.mood, params.mood_b, params.blend)
    slug_source = params.seed if not params.remix_with or params.mix <= 0.0 else f"{params.seed}-x-{params.remix_with}"
    return {
        "seed": params.seed,
        "slug": slug_source.lower().replace(" ", "-")[:48],
        "mood": params.mood,
        "mood_b": params.mood_b,
        "blend": round(params.blend, 2),
        "remix_with": params.remix_with or None,
        "mix": round(params.mix, 2),
        "title": title,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "checksum": checksum,
        "palette": palette,
        "metrics": {
            "glyphs": len(nodes),
            "arcs": len(links),
            "stability": stability,
            "gravity": round(params.gravity, 2),
            "turbulence": round(params.turbulence, 2),
            "layers": params.layers,
            "symmetry": params.symmetry,
            "rings": len(rings),
            "blend": round(params.blend, 2),
            "mix": round(params.mix, 2),
        },
        "rings": rings,
        "nodes": nodes,
        "links": links,
        "notes": _build_notes(rng, params.symmetry),
        "lore": _build_lore(rng, params, title),
        "stars": build_star_catalog(nodes, params.seed, params.mood),
        "share_code": generate_share_code(params.seed, checksum),
    }


def build_field(
    seed: str,
    mood: str = "aurora",
    density: int | str = 132,
    turbulence: float | str = 0.72,
    gravity: float | str = 0.54,
    layers: int | str = 2,
    symmetry: int | str = 0,
    mood_b: str | None = None,
    blend: float | str = 0.0,
    remix_with: str | None = None,
    mix: float | str = 0.0,
) -> dict[str, Any]:
    """Build deterministic atlas data from user-facing controls."""

    params = _normalize_params(
        seed=seed,
        mood=mood,
        density=density,
        turbulence=turbulence,
        gravity=gravity,
        layers=layers,
        symmetry=symmetry,
        mood_b=mood_b,
        blend=blend,
        remix_with=remix_with,
        mix=mix,
    )
    rng = random.Random(_hash_seed(params.seed, params.mood))

    if params.remix_with and params.mix > 0.0:
        primary = build_field(
            seed=params.seed,
            mood=params.mood,
            density=params.density,
            turbulence=params.turbulence,
            gravity=params.gravity,
            layers=params.layers,
            symmetry=params.symmetry,
            mood_b=params.mood_b,
            blend=params.blend,
            remix_with=None,
            mix=0.0,
        )
        secondary = build_field(
            seed=params.remix_with,
            mood=params.mood,
            density=params.density,
            turbulence=params.turbulence,
            gravity=params.gravity,
            layers=params.layers,
            symmetry=params.symmetry,
            mood_b=params.mood_b,
            blend=params.blend,
            remix_with=None,
            mix=0.0,
        )
        nodes = _blend_nodes(primary["nodes"], secondary["nodes"], params.mix)
        rings = _blend_rings(primary["rings"], secondary["rings"], params.mix)
        links = _build_links(nodes, gravity=params.gravity)
        return _assemble_field(params, nodes, links, rings, rng)

    nodes = _build_nodes(rng, params)
    links = _build_links(nodes, gravity=params.gravity)
    rings = _build_rings(rng, params.gravity, params.layers)
    return _assemble_field(params, nodes, links, rings, rng)


def remix_fields(payload_a: dict[str, Any], payload_b: dict[str, Any], mix: float | str = 0.5) -> dict[str, Any]:
    """Combine two seed parameter payloads into one blended field."""

    ratio = _clamp(float(mix), 0.0, 1.0)
    field_a = build_field(**_payload_to_field_kwargs(payload_a))
    field_b = build_field(**_payload_to_field_kwargs(payload_b))
    params = _normalize_params(
        seed=str(payload_a.get("seed", "Sebby's signal")),
        mood=str(payload_a.get("mood", "aurora")),
        density=payload_a.get("density", 132),
        turbulence=payload_a.get("turbulence", 0.72),
        gravity=payload_a.get("gravity", 0.54),
        layers=payload_a.get("layers", 2),
        symmetry=payload_a.get("symmetry", 0),
        mood_b=str(payload_b.get("mood", payload_a.get("mood_b", "aurora"))),
        blend=ratio,
        remix_with=str(payload_b.get("seed", "")),
        mix=ratio,
    )
    nodes = _blend_nodes(field_a["nodes"], field_b["nodes"], ratio)
    rings = _blend_rings(field_a["rings"], field_b["rings"], ratio)
    links = _build_links(nodes, gravity=params.gravity)
    blend_rng = random.Random(_hash_seed(f"{params.seed}::{params.remix_with}", params.mood))
    blended = _assemble_field(params, nodes, links, rings, blend_rng)
    blended["remix"] = {"a": payload_a, "b": payload_b, "mix": round(ratio, 2)}
    return blended


def _payload_to_field_kwargs(payload: dict[str, Any]) -> dict[str, Any]:
    return {
        "seed": payload.get("seed", "Sebby's signal"),
        "mood": payload.get("mood", "aurora"),
        "density": payload.get("density", 132),
        "turbulence": payload.get("turbulence", 0.72),
        "gravity": payload.get("gravity", 0.54),
        "layers": payload.get("layers", 2),
        "symmetry": payload.get("symmetry", 0),
        "mood_b": payload.get("mood_b"),
        "blend": payload.get("blend", 0.0),
    }


def list_presets() -> list[dict[str, Any]]:
    """Return built-in seed presets for the UI."""

    return [dict(preset) for preset in PRESETS]


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Aether Atlas field JSON.")
    parser.add_argument("seed", nargs="?", default="Sebby's signal")
    parser.add_argument("--mood", default="aurora", choices=sorted(PALETTES))
    parser.add_argument("--density", type=int, default=132)
    parser.add_argument("--turbulence", type=float, default=0.72)
    parser.add_argument("--gravity", type=float, default=0.54)
    parser.add_argument("--layers", type=int, default=2)
    parser.add_argument("--symmetry", type=int, default=0)
    parser.add_argument("--mood-b", default=None)
    parser.add_argument("--blend", type=float, default=0.0)
    parser.add_argument("--remix-with", default=None)
    parser.add_argument("--mix", type=float, default=0.0)
    args = parser.parse_args()
    print(
        json.dumps(
            build_field(
                args.seed,
                mood=args.mood,
                density=args.density,
                turbulence=args.turbulence,
                gravity=args.gravity,
                layers=args.layers,
                symmetry=args.symmetry,
                mood_b=args.mood_b,
                blend=args.blend,
                remix_with=args.remix_with,
                mix=args.mix,
            ),
            indent=2,
        )
    )


if __name__ == "__main__":
    main()