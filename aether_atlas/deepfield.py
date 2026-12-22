"""Build the standalone and embeddable Deepfield landing instrument."""

import argparse
import base64
import hashlib
from functools import lru_cache
from pathlib import Path

from .concert import STATIC


@lru_cache(maxsize=1)
def compile_land() -> tuple[bytes, str]:
    """Keep all assets inline, including the procedural sky and terrain."""
    shell = Path(__file__).with_name("deepfield.html").read_text(encoding="utf-8")
    shell = shell.replace("{{rover}}", Path(__file__).with_name("rover.html").read_text(encoding="utf-8"))
    shell = shell.replace("{{outpost}}", Path(__file__).with_name("outpost.html").read_text(encoding="utf-8"))
    scripts = "\n".join((STATIC / name).read_text(encoding="utf-8") for name in (
        "music.js", "planet.js", "terrain-model.js", "landscape.js", "land-model.js",
        "rover-model.js", "rover-art.js", "rover.js", "outpost-model.js",
        "outpost-mesh.js", "outpost-art.js", "outpost.js", "land.js",
    ))
    if "</script" in scripts.lower():
        raise ValueError("Landing scripts must not close their own script element")
    style = "\n".join((STATIC / name).read_text(encoding="utf-8") for name in ("land.css", "rover.css", "outpost.css"))
    icon = base64.b64encode((STATIC / "icon.svg").read_bytes()).decode()
    page = shell.replace("{{icon}}", icon).replace("{{styles}}", style).replace("{{scripts}}", scripts)
    digest = base64.b64encode(hashlib.sha256(scripts.encode()).digest()).decode()
    return page.encode(), f"'sha256-{digest}'"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("docs/deepfield.html"))
    target = parser.parse_args().output
    target.parent.mkdir(exist_ok=True, parents=True)
    target.write_bytes(compile_land()[0])
    print(f"Built {target} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
