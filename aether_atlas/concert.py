"""Compile the concert as a portable document. No HTTP server is required."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
from functools import lru_cache
from pathlib import Path

from . import build_field

STATIC = Path(__file__).resolve().parent.parent / "static"

# Stable positions in this catalogue are part of the v1 share format.
MOVEMENTS = (
    ("Midnight Relay", "#9574ff", -21, "Tap a star to start from its note, or play all five worlds in a single concert."),
    ("Sunset", "#f59346", 17, "Two suns rise through amber dust. Notes glint along the bright edges of the rings."),
    ("Moon", "#23dfcb", -39, "A sea of ice reflects the night sky. A second melody answers from below the ice."),
    ("Mirror", "#ff6598", 32, "A rose storm spills over the equator. Light darts from one shore of the storm to the other."),
    ("Night", "#669cff", -9, "Beyond the last blue moon, a constellation sends its closing signal home."),
)


def catalogue() -> list[dict]:
    """Freeze only the stars needed by the player. Exclude time and gallery data."""
    result = []
    for seed, color, tilt, description in MOVEMENTS:
        field = build_field(seed, mood="umbra", density=118, physics="drift")
        result.append({
            "title": field["title"], "recipe": field["recipe"], "score": field["score"],
            "stars": field["stars"], "color": color, "tilt": tilt, "description": description,
        })
    return result


@lru_cache(maxsize=1)
def compile_concert() -> tuple[bytes, str]:
    """Return UTF-8 HTML and the exact script source for the server's CSP."""
    shell = Path(__file__).with_name("concert.html").read_text(encoding="utf-8")
    styles = "\n".join((STATIC / name).read_text(encoding="utf-8")
                       for name in ("concert.css", "expedition.css"))
    scripts = "\n".join((STATIC / name).read_text(encoding="utf-8") for name in
                        ("music.js", "concert-model.js", "planet.js", "terrain-model.js",
                         "landscape.js", "expedition.js", "concert.js"))
    if "</script" in scripts.lower():
        raise ValueError("Concert scripts must not contain HTML closing script tags")
    digest = base64.b64encode(hashlib.sha256(scripts.encode()).digest()).decode()
    data = json.dumps(catalogue(), separators=(",", ":")).replace("<", "\\u003c")
    icon = base64.b64encode((STATIC / "icon.svg").read_bytes()).decode()
    page = (shell.replace("{{icon}}", icon).replace("{{styles}}", styles)
            .replace("{{catalogue}}", data).replace("{{scripts}}", scripts))
    return page.encode(), f"'sha256-{digest}'"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("dist/index.html"))
    parser.add_argument("--surface", type=int, choices=range(len(MOVEMENTS)),
                        help="Open the standalone edition directly on this planet (0–4).")
    args = parser.parse_args()
    path = args.output
    page = compile_concert()[0]
    if args.surface is not None:
        page = page.replace(b'data-plan=""', f'data-plan="surface={args.surface}"'.encode(), 1)
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_bytes(page)
    print(f"Built {path} ({path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
