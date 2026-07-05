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


@dataclass(frozen=True)
class FieldParams:
    seed: str
    mood: str
    density: int
    turbulence: float
    gravity: float
    layers: int
    symmetry: int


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


def build_field(
    seed: str,
    mood: str = "aurora",
    density: int | str = 132,
    turbulence: float | str = 0.72,
    gravity: float | str = 0.54,
    layers: int | str = 2,
    symmetry: int | str = 0,
) -> dict[str, Any]:
    """Build deterministic atlas data from user-facing controls."""

    seed = (seed or "Sebby's signal").strip()[:80]
    mood = mood if mood in PALETTES else "aurora"
    density = int(_clamp(float(density), 48, 220))
    turbulence = _clamp(float(turbulence), 0.05, 1.0)
    gravity = _clamp(float(gravity), 0.0, 1.0)
    layers = int(_clamp(float(layers), 0, 6))
    symmetry = int(_clamp(float(symmetry), 0, 3))

    params = FieldParams(
        seed=seed,
        mood=mood,
        density=density,
        turbulence=turbulence,
        gravity=gravity,
        layers=layers,
        symmetry=symmetry,
    )
    rng = random.Random(_hash_seed(params.seed, params.mood))

    nodes = _build_nodes(rng, params)
    links = _build_links(nodes, gravity=params.gravity)
    rings = _build_rings(rng, params.gravity, params.layers)
    checksum = hashlib.sha1(json.dumps(nodes[:12], sort_keys=True).encode("utf-8")).hexdigest()[:10]
    stability = int(_clamp(100 - params.turbulence * 42 + params.gravity * 18 + len(links) / 20, 0, 100))

    return {
        "seed": params.seed,
        "slug": params.seed.lower().replace(" ", "-")[:48],
        "mood": params.mood,
        "title": _make_name(rng),
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "checksum": checksum,
        "palette": PALETTES[params.mood],
        "metrics": {
            "glyphs": len(nodes),
            "arcs": len(links),
            "stability": stability,
            "gravity": round(params.gravity, 2),
            "turbulence": round(params.turbulence, 2),
            "layers": params.layers,
            "symmetry": params.symmetry,
            "rings": len(rings),
        },
        "rings": rings,
        "nodes": nodes,
        "links": links,
        "notes": _build_notes(rng, params.symmetry),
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
            ),
            indent=2,
        )
    )


if __name__ == "__main__":
    main()