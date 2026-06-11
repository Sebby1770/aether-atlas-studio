"""Deterministic procedural atlas data for the Aether Atlas UI."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import random
import re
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
}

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

DEFAULT_SEED = "Sebby's signal"
DEFAULT_DENSITY = 132
DEFAULT_TURBULENCE = 0.72
DEFAULT_GRAVITY = 0.54
SLUG_RE = re.compile(r"[^a-z0-9]+")


@dataclass(frozen=True)
class FieldParams:
    seed: str
    mood: str
    density: int
    turbulence: float
    gravity: float


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _coerce_float(value: float | str, default: float) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return default
    return number if math.isfinite(number) else default


def _slugify(seed: str) -> str:
    slug = SLUG_RE.sub("-", seed.lower()).strip("-")
    return slug[:48] or "aether-field"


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
            }
        )
    return nodes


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


def _build_rings(rng: random.Random, gravity: float) -> list[dict[str, Any]]:
    rings = []
    for i in range(7):
        rings.append(
            {
                "x": round(0.18 + rng.random() * 0.64, 5),
                "y": round(0.16 + rng.random() * 0.68, 5),
                "radius": round(0.08 + rng.random() * 0.33 + gravity * 0.035, 5),
                "tilt": round(rng.uniform(-0.42, 0.42), 5),
                "phase": round(rng.random() * math.tau, 5),
                "width": round(0.55 + rng.random() * 1.8, 3),
            }
        )
    return rings


def _build_notes(rng: random.Random) -> list[str]:
    return rng.sample(NOTE_FRAGMENTS, k=3)


def _make_name(rng: random.Random) -> str:
    return f"{rng.choice(NAMES_LEFT)} {rng.choice(NAMES_RIGHT)}"


def build_field(
    seed: str,
    mood: str = "aurora",
    density: int | str = 132,
    turbulence: float | str = 0.72,
    gravity: float | str = 0.54,
) -> dict[str, Any]:
    """Build deterministic atlas data from user-facing controls."""

    seed = (seed or DEFAULT_SEED).strip()[:80] or DEFAULT_SEED
    mood = mood if mood in PALETTES else "aurora"
    density = int(_clamp(_coerce_float(density, DEFAULT_DENSITY), 48, 220))
    turbulence = _clamp(_coerce_float(turbulence, DEFAULT_TURBULENCE), 0.05, 1.0)
    gravity = _clamp(_coerce_float(gravity, DEFAULT_GRAVITY), 0.0, 1.0)

    params = FieldParams(seed=seed, mood=mood, density=density, turbulence=turbulence, gravity=gravity)
    rng = random.Random(_hash_seed(params.seed, params.mood))

    nodes = _build_nodes(rng, params)
    links = _build_links(nodes, gravity=params.gravity)
    rings = _build_rings(rng, params.gravity)
    checksum = hashlib.sha1(json.dumps(nodes[:12], sort_keys=True).encode("utf-8")).hexdigest()[:10]
    stability = int(_clamp(100 - params.turbulence * 42 + params.gravity * 18 + len(links) / 20, 0, 100))

    return {
        "seed": params.seed,
        "slug": _slugify(params.seed),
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
        },
        "rings": rings,
        "nodes": nodes,
        "links": links,
        "notes": _build_notes(rng),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Aether Atlas field JSON.")
    parser.add_argument("seed", nargs="?", default="Sebby's signal")
    parser.add_argument("--mood", default="aurora", choices=sorted(PALETTES))
    parser.add_argument("--density", type=int, default=132)
    parser.add_argument("--turbulence", type=float, default=0.72)
    parser.add_argument("--gravity", type=float, default=0.54)
    args = parser.parse_args()
    print(
        json.dumps(
            build_field(
                args.seed,
                mood=args.mood,
                density=args.density,
                turbulence=args.turbulence,
                gravity=args.gravity,
            ),
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
