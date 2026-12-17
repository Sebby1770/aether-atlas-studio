"""Deterministic procedural atlas data for the Aether Atlas UI."""

from __future__ import annotations

import argparse
import hashlib
import heapq
import json
import math
import random
import re
from dataclasses import asdict, dataclass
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
    "magma": {
        "name": "Magma",
        "ink": "#140706",
        "veil": "#2c100c",
        "mist": "#ffe4d2",
        "primary": "#ff4b2e",
        "secondary": "#ffb020",
        "accent": "#ff7a18",
        "quiet": "#ff8b6b",
    },
    "ion": {
        "name": "Ion",
        "ink": "#070814",
        "veil": "#12182c",
        "mist": "#dce8ff",
        "primary": "#5ce1ff",
        "secondary": "#7d6bff",
        "accent": "#ff4fd8",
        "quiet": "#64f5c4",
    },
    "umbra": {
        "name": "Umbra",
        "ink": "#08070c",
        "veil": "#16141c",
        "mist": "#e8e2d6",
        "primary": "#c4b08a",
        "secondary": "#6e7dff",
        "accent": "#e06c75",
        "quiet": "#8a9bb5",
    },
    "solar": {
        "name": "Solar",
        "ink": "#120e08",
        "veil": "#261c10",
        "mist": "#fff4d8",
        "primary": "#ffd166",
        "secondary": "#ff9f1c",
        "accent": "#5ee0ff",
        "quiet": "#ffe08a",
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
    physics: str = "drift"


PALETTE_KEYS = ("ink", "veil", "mist", "primary", "secondary", "accent", "quiet")
SPECTRAL_CLASSES = ("O", "B", "A", "F", "G", "K", "M")
PHYSICS_MODES = ("drift", "wells", "flock", "lattice")
CVD_MODES = ("none", "deuteranopia", "protanopia", "tritanopia")
AUDIO_SCALES: dict[str, list[int]] = {
    "pentatonic": [0, 2, 4, 7, 9],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "lydian": [0, 2, 4, 6, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "major": [0, 2, 4, 5, 7, 9, 11],
    "whole": [0, 2, 4, 6, 8, 10],
}

# Viénot / Color-Oracle style simulation matrices (RGB 0–1).
CVD_MATRICES: dict[str, tuple[tuple[float, float, float], ...]] = {
    "none": (
        (1.0, 0.0, 0.0),
        (0.0, 1.0, 0.0),
        (0.0, 0.0, 1.0),
    ),
    "protanopia": (
        (0.56667, 0.43333, 0.0),
        (0.55833, 0.44167, 0.0),
        (0.0, 0.24167, 0.75833),
    ),
    "deuteranopia": (
        (0.625, 0.375, 0.0),
        (0.7, 0.3, 0.0),
        (0.0, 0.3, 0.7),
    ),
    "tritanopia": (
        (0.95, 0.05, 0.0),
        (0.0, 0.43333, 0.56667),
        (0.0, 0.475, 0.525),
    ),
}

SKY_ASTERISMS: list[dict[str, Any]] = [
    {
        "id": "ursa-major",
        "name": "Ursa Major",
        "iau": "UMa",
        "points": [
            [0.10, 0.28],
            [0.16, 0.24],
            [0.23, 0.23],
            [0.30, 0.26],
            [0.33, 0.33],
            [0.26, 0.36],
            [0.21, 0.31],
            [0.30, 0.26],
        ],
    },
    {
        "id": "orion",
        "name": "Orion",
        "iau": "Ori",
        "points": [
            [0.46, 0.22],
            [0.52, 0.38],
            [0.48, 0.40],
            [0.44, 0.39],
            [0.52, 0.38],
            [0.58, 0.24],
            [0.52, 0.38],
            [0.54, 0.55],
            [0.48, 0.40],
            [0.42, 0.56],
        ],
    },
    {
        "id": "cassiopeia",
        "name": "Cassiopeia",
        "iau": "Cas",
        "points": [
            [0.58, 0.10],
            [0.64, 0.16],
            [0.70, 0.11],
            [0.76, 0.18],
            [0.82, 0.12],
        ],
    },
    {
        "id": "crux",
        "name": "Crux",
        "iau": "Cru",
        "points": [
            [0.20, 0.66],
            [0.20, 0.86],
            [0.20, 0.76],
            [0.12, 0.76],
            [0.28, 0.76],
        ],
    },
    {
        "id": "summer-triangle",
        "name": "Summer Triangle",
        "iau": "Aql",
        "points": [
            [0.72, 0.28],
            [0.88, 0.42],
            [0.70, 0.52],
            [0.72, 0.28],
        ],
    },
    {
        "id": "cygnus",
        "name": "Cygnus",
        "iau": "Cyg",
        "points": [
            [0.78, 0.58],
            [0.82, 0.68],
            [0.86, 0.80],
            [0.82, 0.68],
            [0.74, 0.70],
            [0.82, 0.68],
            [0.90, 0.66],
        ],
    },
    {
        "id": "scorpius",
        "name": "Scorpius",
        "iau": "Sco",
        "points": [
            [0.34, 0.62],
            [0.38, 0.66],
            [0.42, 0.70],
            [0.44, 0.76],
            [0.42, 0.82],
            [0.38, 0.86],
            [0.34, 0.88],
            [0.30, 0.86],
        ],
    },
    {
        "id": "leo",
        "name": "Leo",
        "iau": "Leo",
        "points": [
            [0.55, 0.70],
            [0.58, 0.62],
            [0.64, 0.58],
            [0.70, 0.60],
            [0.68, 0.68],
            [0.62, 0.74],
            [0.55, 0.70],
        ],
    },
]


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

    # A link with weight above 0.1 cannot leave the surrounding 3×3 cells.
    cells: dict[tuple[int, int], list[int]] = {}
    for index, node in enumerate(nodes):
        key = int(node["x"] / limit), int(node["y"] / limit)
        cells.setdefault(key, []).append(index)
    for index, node in enumerate(nodes):
        candidates: list[tuple[float, int]] = []
        cx, cy = int(node["x"] / limit), int(node["y"] / limit)
        nearby = (
            other_index
            for x in range(cx - 1, cx + 2)
            for y in range(cy - 1, cy + 2)
            for other_index in cells.get((x, y), ())
            if other_index > index
        )
        for other_index in nearby:
            other = nodes[other_index]
            dist = _distance(node, other)
            same_family = node["family"] == other["family"]
            threshold = limit * (1.22 if same_family else 0.86)
            if dist < threshold:
                candidates.append((dist, other_index))

        candidates.sort()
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

    seed = (seed or "").strip()[:80] or "Sebby's signal"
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
    current_seed = (seed or "").strip()[:80] or "Sebby's signal"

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


def _trace_constellation(nodes: list[dict[str, Any]], stars: list[dict[str, Any]]) -> list[list[int]]:
    """Join named stars with a Euclidean minimum spanning tree.

    Route longer edges through nearby unnamed stars. Each intermediate point
    is used only once, keeping the finished figure a tree with no loops.
    """

    named = {star["id"] for star in stars}
    if not named:
        return []
    connected = {stars[0]["id"]}
    unused = set(range(len(nodes))) - named
    paths = []
    while connected != named:
        distance, left, right = min(
            (_distance(nodes[i], nodes[j]), i, j)
            for i in connected for j in named - connected
        )
        connected.add(right)
        path = [left]
        steps = min(3, max(1, round(distance / 0.14)))
        for step in range(1, steps):
            point = {
                axis: nodes[left][axis] + (nodes[right][axis] - nodes[left][axis]) * step / steps
                for axis in ("x", "y")
            }
            nearest = min((_distance(point, nodes[i]), i) for i in unused) if unused else None
            if nearest and nearest[0] < distance / steps * 0.55:
                path.append(nearest[1])
                unused.remove(nearest[1])
        paths.append([*path, right])
    return paths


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


def identicon_svg(seed: str, mood: str = "aurora") -> str:
    """Return a compact mirrored 5x5 identicon SVG for a seed and mood."""

    seed = (seed or "").strip()[:80] or "Sebby's signal"
    mood = mood if mood in PALETTES else "aurora"
    palette = PALETTES[mood]
    digest = hashlib.sha256(f"{seed}::{mood}::identicon".encode("utf-8")).digest()
    fills = (palette["primary"], palette["secondary"], palette["accent"], palette["quiet"])
    rects = [f'<rect width="5" height="5" fill="{palette["ink"]}"/>']
    bit_index = 0
    for row in range(5):
        pattern: list[tuple[bool, int]] = []
        for _col in range(3):
            cell = digest[bit_index]
            pattern.append((cell > 127, cell % 4))
            bit_index += 1
        mirrored = [pattern[0], pattern[1], pattern[2], pattern[1], pattern[0]]
        for col, (on, color_idx) in enumerate(mirrored):
            if on:
                rects.append(
                    f'<rect x="{col}" y="{row}" width="1" height="1" fill="{fills[color_idx]}"/>'
                )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 5" width="32" height="32" '
        f'shape-rendering="crispEdges">{"".join(rects)}</svg>'
    )


def audio_map(field: dict[str, Any] | None = None, seed: str | None = None, mood: str | None = None) -> dict[str, Any]:
    """Build a deterministic Web Audio soundtrack map from a field or seed."""

    field = field or {}
    seed = (seed or str(field.get("seed") or "Sebby's signal")).strip()[:80]
    mood = mood or str(field.get("mood") or "aurora")
    mood = mood if mood in PALETTES else "aurora"
    checksum = str(field.get("checksum") or "")
    digest = hashlib.sha256(f"{seed}::{mood}::{checksum}::audio".encode("utf-8")).digest()
    scale_names = tuple(AUDIO_SCALES.keys())
    scale = scale_names[digest[2] % len(scale_names)]
    degrees = AUDIO_SCALES[scale]
    root_hz = round(110.0 * (2.0 ** ((digest[1] % 24) / 12.0)), 4)
    intervals = [round(2.0 ** (degree / 12.0), 5) for degree in degrees]
    return {
        "bpm": 72 + digest[0] % 89,
        "root_hz": root_hz,
        "intervals": intervals,
        "lfo_hz": round(0.08 + (digest[3] / 255.0) * 0.72, 4),
        "scale": scale,
    }


def _orbit_score(stars: list[dict[str, Any]], audio: dict[str, Any]) -> dict[str, Any]:
    """Start with a clockwise circuit of the named stars in chart coordinates."""
    orbit = sorted(stars, key=lambda star: (math.atan2(star["y"] - .5, star["x"] - .5), star["id"]))
    pitch = round(69 + 12 * math.log2(audio["root_hz"] / 440))
    return {
        "route": [star["id"] for star in orbit],
        "bpm": audio["bpm"],
        "scale": audio["scale"],
        "key": 48 + pitch % 12,
        "voice": "glass",
    }


def _valid_score(score: Any, count: int) -> bool:
    if not isinstance(score, dict):
        return False
    route = score.get("route")
    return (
        isinstance(route, list) and len(route) <= 24
        and all(type(step) is int and 0 <= step < count for step in route)
        and type(score.get("bpm")) is int and 48 <= score["bpm"] <= 180
        and type(score.get("key")) is int and 48 <= score["key"] <= 59
        and isinstance(score.get("scale"), str) and score["scale"] in AUDIO_SCALES
        and score.get("voice") in ("glass", "harp", "halo")
    )


def sky_catalog() -> list[dict[str, Any]]:
    """Return eight IAU-inspired asterisms as 0–1 polylines (seed-independent)."""

    return [dict(item, points=[list(point) for point in item["points"]]) for item in SKY_ASTERISMS]


def palettes_for_cvd(cvd: str = "none") -> dict[str, dict[str, str]]:
    """Return PALETTES transformed by a simple Dalton-style CVD matrix."""

    mode = (cvd or "none").strip().lower()
    if mode not in CVD_MATRICES:
        mode = "none"
    matrix = CVD_MATRICES[mode]
    transformed: dict[str, dict[str, str]] = {}
    for mood, palette in PALETTES.items():
        next_palette = dict(palette)
        for key in PALETTE_KEYS:
            next_palette[key] = _apply_cvd_hex(palette[key], matrix)
        transformed[mood] = next_palette
    return transformed


def _renderable(data: dict[str, Any]) -> bool:
    """Check the bounded drawing data consumed by the canvas and SVG exporters."""

    nodes, links = data["nodes"], data["links"]

    def number(value: Any, low: float = -100, high: float = 100) -> bool:
        return type(value) in (int, float) and low <= value <= high

    def index(value: Any) -> bool:
        return type(value) is int and 0 <= value < len(nodes)

    def color(value: Any) -> bool:
        return isinstance(value, str) and bool(re.fullmatch(r"#[0-9a-fA-F]{6}", value))

    def collection(key: str, limit: int) -> bool:
        values = data.get(key, [])
        return isinstance(values, list) and len(values) <= limit and all(isinstance(v, dict) for v in values)

    if not all(isinstance(data.get(key), str) for key in ("seed", "mood", "title", "slug", "generated_at")):
        return False
    if not isinstance(data.get("metrics"), dict) or not isinstance(data.get("palette"), dict):
        return False
    if not all(color(data["palette"].get(key)) for key in PALETTE_KEYS):
        return False
    if not isinstance(data.get("notes", []), list) or not isinstance(data.get("recipe", {}), dict):
        return False
    if not isinstance(data.get("share_code", ""), str):
        return False
    if "recipe" in data:
        try:
            if data["recipe"] != asdict(_normalize_params(**data["recipe"])):
                return False
        except (TypeError, ValueError, AttributeError, OverflowError):
            return False
    if not collection("nodes", 880) or not collection("links", 2000):
        return False
    if not collection("stars", 12) or not collection("clusters", 880) or not collection("rings", 19):
        return False
    for i, node in enumerate(nodes):
        if not index(node.get("id")) or node["id"] != i or not number(node.get("r"), 0, 10):
            return False
        if not all(number(node.get(key)) for key in ("x", "y", "mass", "phase", "drift", "family")):
            return False
        if not number(node["x"], 0, 1) or not number(node["y"], 0, 1):
            return False
        if type(node["family"]) is not int or not 0 <= node["family"] <= 4:
            return False
    for link in links:
        if not index(link.get("source")) or not index(link.get("target")) or not number(link.get("weight"), 0, 1):
            return False
    for ring in data.get("rings", []):
        if not all(number(ring.get(k)) for k in ("x", "y", "tilt", "phase", "width", "layer")):
            return False
        if not number(ring.get("radius"), 0, 1):
            return False
    for cluster in data.get("clusters", []):
        if not color(cluster.get("color")) or not isinstance(cluster.get("node_ids"), list):
            return False
    for star in data.get("stars", []):
        if not index(star.get("id")) or not isinstance(star.get("name"), str) or not number(star.get("rank")):
            return False
    if "score" in data and not _valid_score(data["score"], len(nodes)):
        return False
    paths = data.get("paths", [])
    return isinstance(paths, list) and len(paths) <= 11 and all(
        isinstance(path, list) and 2 <= len(path) <= 4 and all(index(i) for i in path)
        for path in paths
    )


def validate_field(payload: Any) -> dict[str, Any]:
    """Check that a studio export contains bounded, renderable atlas data."""

    if not isinstance(payload, dict):
        return {
            "valid": False,
            "error": "payload_must_be_object",
            "message": "Field payload must be an object",
        }
    data = payload
    if "nodes" not in payload and isinstance(payload.get("field"), dict):
        data = payload["field"]
    missing = [key for key in ("nodes", "links", "checksum") if key not in data]
    if missing:
        return {
            "valid": False,
            "error": "missing_fields",
            "missing": missing,
            "message": f"Missing required fields: {', '.join(missing)}",
        }
    nodes = data["nodes"]
    links = data["links"]
    checksum = data["checksum"]
    if not isinstance(nodes, list) or not nodes:
        return {"valid": False, "error": "invalid_nodes", "message": "nodes must be a non-empty list"}
    if not isinstance(links, list):
        return {"valid": False, "error": "invalid_links", "message": "links must be a list"}
    if not isinstance(checksum, str) or not checksum.strip():
        return {
            "valid": False,
            "error": "invalid_checksum",
            "message": "checksum must be a non-empty string",
        }
    if not _renderable(data):
        return {"valid": False, "error": "invalid_geometry", "message": "Invalid atlas data, geometry or colors"}
    return {
        "valid": True,
        "checksum": checksum,
        "nodes": len(nodes),
        "links": len(links),
        "seed": data.get("seed"),
        "mood": data.get("mood"),
    }


def _apply_cvd_hex(hex_color: str, matrix: tuple[tuple[float, float, float], ...]) -> str:
    red, green, blue = _hex_to_rgb(hex_color)
    channels = (red / 255.0, green / 255.0, blue / 255.0)
    mapped = [
        _clamp(sum(row[idx] * channels[idx] for idx in range(3)), 0.0, 1.0)
        for row in matrix
    ]
    return _rgb_to_hex(int(mapped[0] * 255), int(mapped[1] * 255), int(mapped[2] * 255))


def _node_magnitude(mass: float, radius: float) -> float:
    return round(float(mass) / max(float(radius), 0.01), 4)


def _node_spectral(node_id: int, seed: str) -> str:
    digest = hashlib.sha256(f"{int(node_id)}::{seed}::spectral".encode("utf-8")).hexdigest()
    return SPECTRAL_CLASSES[int(digest[:8], 16) % len(SPECTRAL_CLASSES)]


def _annotate_nodes(nodes: list[dict[str, Any]], seed: str) -> None:
    for node in nodes:
        node["magnitude"] = _node_magnitude(float(node.get("mass", 0.0)), float(node.get("r", 1.0)))
        node["spectral"] = _node_spectral(int(node.get("id", 0)), seed)


def _cluster_color(cluster_id: int, palette: dict[str, str]) -> str:
    keys = ("primary", "secondary", "accent", "quiet")
    left = palette[keys[cluster_id % 4]]
    right = palette[keys[(cluster_id + 1) % 4]]
    mix = ((cluster_id // 4) % 5) / 8.0
    return _blend_hex(left, right, mix)


def _cluster_name(seed: str, cluster_id: int) -> str:
    rng = random.Random(_hash_seed(f"{seed}::cluster::{cluster_id}", "atlas"))
    return f"{rng.choice(STAR_PREFIXES)} {rng.choice(STAR_CORES)}"


def _assign_clusters(
    nodes: list[dict[str, Any]],
    links: list[dict[str, Any]],
    seed: str,
    palette: dict[str, str],
) -> list[dict[str, Any]]:
    """Greedy modularity clustering. Deterministic; covers every node."""

    count = len(nodes)
    membership = _greedy_modularity(count, links)
    grouped: dict[int, list[int]] = {}
    for node_id, cluster_id in enumerate(membership):
        grouped.setdefault(cluster_id, []).append(node_id)

    clusters: list[dict[str, Any]] = []
    for cluster_id, node_ids in grouped.items():
        clusters.append(
            {
                "id": cluster_id,
                "name": _cluster_name(seed, cluster_id),
                "node_ids": node_ids,
                "color": _cluster_color(cluster_id, palette),
            }
        )
    for node_id, cluster_id in enumerate(membership):
        nodes[node_id]["cluster"] = cluster_id
    return clusters


def _greedy_modularity(count: int, links: list[dict[str, Any]]) -> list[int]:
    if count <= 0:
        return []
    community = list(range(count))
    members: dict[int, set[int]] = {index: {index} for index in range(count)}
    degree = [0.0] * count
    edges: dict[tuple[int, int], float] = {}
    for link in links:
        source = int(link["source"])
        target = int(link["target"])
        if source == target or source < 0 or target < 0 or source >= count or target >= count:
            continue
        weight = float(link.get("weight", 0.0))
        degree[source] += weight
        degree[target] += weight
        pair = (source, target) if source < target else (target, source)
        edges[pair] = edges.get(pair, 0.0) + weight

    total = sum(edges.values())
    if total <= 0.0:
        return community

    # Only gains touching a merged community can change. A version on each
    # endpoint makes older entries in the priority queue harmless.
    adjacency: list[dict[int, float]] = [{} for _ in range(count)]
    versions = [0] * count
    queue: list[tuple[float, int, int, int, int]] = []

    def schedule(a: int, b: int, weight: float) -> None:
        left, right = sorted((a, b))
        gain = weight / total - degree[left] * degree[right] / (2.0 * total * total)
        score = round(gain, 12)
        if score > 0:
            heapq.heappush(queue, (-score, left, right, versions[left], versions[right]))

    for (a, b), weight in edges.items():
        adjacency[a][b] = adjacency[b][a] = weight
        schedule(a, b, weight)
    while queue:
        _, keep, drop, left_version, right_version = heapq.heappop(queue)
        if left_version != versions[keep] or right_version != versions[drop]:
            continue
        versions[keep] += 1
        versions[drop] += 1
        for node_id in members[drop]:
            community[node_id] = keep
        members[keep].update(members.pop(drop))
        degree[keep] += degree[drop]
        for other, weight in adjacency[drop].items():
            del adjacency[other][drop]
            if other != keep:
                weight += adjacency[keep].get(other, 0.0)
                adjacency[keep][other] = adjacency[other][keep] = weight
        adjacency[drop].clear()
        for other, weight in adjacency[keep].items():
            schedule(keep, other, weight)

    remap: dict[int, int] = {}
    compacted: list[int] = []
    next_id = 0
    for cluster_id in community:
        if cluster_id not in remap:
            remap[cluster_id] = next_id
            next_id += 1
        compacted.append(remap[cluster_id])
    return compacted


def _physics_wells(nodes: list[dict[str, Any]], gravity: float) -> list[dict[str, Any]]:
    ranked = sorted(nodes, key=lambda node: (-float(node.get("mass", 0.0)), int(node["id"])))
    wells = ranked[: max(3, min(5, max(1, len(ranked) // 28)))]
    pull = 0.12 + gravity * 0.18
    updated: list[dict[str, Any]] = []
    for node in nodes:
        nearest = min(wells, key=lambda well: (_distance(node, well), int(well["id"])))
        clone = dict(node)
        clone["x"] = _norm(node["x"] + (nearest["x"] - node["x"]) * pull)
        clone["y"] = _norm(node["y"] + (nearest["y"] - node["y"]) * pull)
        updated.append(clone)
    return updated


def _physics_flock(
    nodes: list[dict[str, Any]],
    links: list[dict[str, Any]],
    gravity: float,
) -> list[dict[str, Any]]:
    neighbors: list[list[int]] = [[] for _ in nodes]
    for link in links:
        source = int(link["source"])
        target = int(link["target"])
        if 0 <= source < len(nodes) and 0 <= target < len(nodes):
            neighbors[source].append(target)
            neighbors[target].append(source)
    mix = 0.22 + gravity * 0.2
    updated: list[dict[str, Any]] = []
    for index, node in enumerate(nodes):
        clone = dict(node)
        connected = neighbors[index]
        if connected:
            avg_x = sum(nodes[other]["x"] for other in connected) / len(connected)
            avg_y = sum(nodes[other]["y"] for other in connected) / len(connected)
            clone["x"] = _norm(node["x"] * (1.0 - mix) + avg_x * mix)
            clone["y"] = _norm(node["y"] * (1.0 - mix) + avg_y * mix)
        updated.append(clone)
    return updated


def _physics_lattice(nodes: list[dict[str, Any]], gravity: float) -> list[dict[str, Any]]:
    count = max(len(nodes), 1)
    mix = 0.45 + gravity * 0.25
    golden = math.pi * (3.0 - math.sqrt(5.0))
    updated: list[dict[str, Any]] = []
    for index, node in enumerate(nodes):
        radius = math.sqrt((index + 0.5) / count) * 0.47
        angle = index * golden
        target_x = 0.5 + math.cos(angle) * radius
        target_y = 0.5 + math.sin(angle) * radius
        clone = dict(node)
        clone["x"] = _norm(node["x"] * (1.0 - mix) + target_x * mix)
        clone["y"] = _norm(node["y"] * (1.0 - mix) + target_y * mix)
        updated.append(clone)
    return updated


def _apply_physics_mode(
    nodes: list[dict[str, Any]],
    links: list[dict[str, Any]],
    params: FieldParams,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    if params.physics == "drift" or not nodes:
        return nodes, links
    if params.physics == "wells":
        nodes = _physics_wells(nodes, params.gravity)
    elif params.physics == "flock":
        nodes = _physics_flock(nodes, links, params.gravity)
    elif params.physics == "lattice":
        nodes = _physics_lattice(nodes, params.gravity)
    return nodes, _build_links(nodes, params.gravity)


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

    seed = (seed or "").strip()[:80] or "Sebby's signal"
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


def _normalize_physics(physics: str | None) -> str:
    value = (physics or "drift").strip().lower()
    return value if value in PHYSICS_MODES else "drift"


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
    physics: str | None = "drift",
) -> FieldParams:
    seed = (seed or "").strip()[:80] or "Sebby's signal"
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
        physics=_normalize_physics(physics),
    )


def _assemble_field(params: FieldParams, nodes: list[dict[str, Any]], links: list[dict[str, Any]], rings: list[dict[str, Any]], rng: random.Random) -> dict[str, Any]:
    stars = build_star_catalog(nodes, params.seed, params.mood)
    # Keep historical identifiers for the default recipe. Changes to rings
    # and palette blends must produce independent gallery entries as well.
    variation = {}
    if params.layers != 2:
        variation["layers"] = params.layers
    if params.blend and params.mood_b != params.mood:
        variation.update(mood_b=params.mood_b, blend=params.blend)
    checksum_seed = json.dumps(
        {
            "seed": params.seed,
            "remix_with": params.remix_with,
            "mix": params.mix,
            "nodes": nodes[:12],
            **variation,
        },
        sort_keys=True,
    ).encode("utf-8")
    checksum = hashlib.sha1(checksum_seed).hexdigest()[:10]
    audio = audio_map({"seed": params.seed, "mood": params.mood, "checksum": checksum})
    stability = int(_clamp(100 - params.turbulence * 42 + params.gravity * 18 + len(links) / 20, 0, 100))
    title = _make_name(rng)
    palette = _blend_palettes(params.mood, params.mood_b, params.blend)
    _annotate_nodes(nodes, params.seed)
    clusters = _assign_clusters(nodes, links, params.seed, palette)
    slug_source = params.seed if not params.remix_with or params.mix <= 0.0 else f"{params.seed}-x-{params.remix_with}"
    return {
        "seed": params.seed,
        "slug": slug_source.lower().replace(" ", "-")[:48],
        "mood": params.mood,
        "mood_b": params.mood_b,
        "blend": round(params.blend, 2),
        "remix_with": params.remix_with or None,
        "mix": round(params.mix, 2),
        "physics": params.physics,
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
            "clusters": len(clusters),
            "physics": params.physics,
        },
        "rings": rings,
        "nodes": nodes,
        "links": links,
        "clusters": clusters,
        "notes": _build_notes(rng, params.symmetry),
        "lore": _build_lore(rng, params, title),
        "stars": stars,
        "paths": _trace_constellation(nodes, stars),
        "recipe": asdict(params),
        "share_code": generate_share_code(params.seed, checksum),
        "audio": audio,
        "score": _orbit_score(stars, audio),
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
    physics: str | None = "drift",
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
        physics=physics,
    )
    rng = random.Random(_hash_seed(params.seed, params.mood))

    if params.remix_with and params.mix > 0.0:
        # Only raw geometry is needed here. Clustering and star selection run
        # once, after the blend and physics transform.
        primary_rng = random.Random(_hash_seed(params.seed, params.mood))
        secondary_rng = random.Random(_hash_seed(params.remix_with, params.mood))
        nodes = _blend_nodes(_build_nodes(primary_rng, params), _build_nodes(secondary_rng, params), params.mix)
        rings = _blend_rings(
            _build_rings(primary_rng, params.gravity, params.layers),
            _build_rings(secondary_rng, params.gravity, params.layers),
            params.mix,
        )
        links = _build_links(nodes, gravity=params.gravity)
        nodes, links = _apply_physics_mode(nodes, links, params)
        return _assemble_field(params, nodes, links, rings, rng)

    nodes = _build_nodes(rng, params)
    links = _build_links(nodes, gravity=params.gravity)
    rings = _build_rings(rng, params.gravity, params.layers)
    nodes, links = _apply_physics_mode(nodes, links, params)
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
        physics=payload_a.get("physics", "drift"),
    )
    nodes = _blend_nodes(field_a["nodes"], field_b["nodes"], ratio)
    rings = _blend_rings(field_a["rings"], field_b["rings"], ratio)
    links = _build_links(nodes, gravity=params.gravity)
    nodes, links = _apply_physics_mode(nodes, links, params)
    blend_rng = random.Random(_hash_seed(f"{params.seed}::{params.remix_with}", params.mood))
    blended = _assemble_field(params, nodes, links, rings, blend_rng)
    blended.pop("recipe")  # Two independent parameter sets require the remix endpoint.
    blended["remix"] = {"a": payload_a, "b": payload_b, "mix": ratio}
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
        "physics": payload.get("physics", "drift"),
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
    parser.add_argument("--physics", default="drift", choices=sorted(PHYSICS_MODES))
    parser.add_argument("--json-clusters", action="store_true", help="Print clusters JSON only")
    args = parser.parse_args()
    field = build_field(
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
        physics=args.physics,
    )
    print(json.dumps(field["clusters"] if args.json_clusters else field, indent=2))


if __name__ == "__main__":
    main()