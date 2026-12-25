"""Assemble the offline Singing Sea reef player for a browser or mission frame."""

import argparse
import base64
import hashlib
from functools import lru_cache
from pathlib import Path

from .concert import STATIC


@lru_cache(maxsize=1)
def compile_reef() -> tuple[bytes, str]:
    shell = Path(__file__).with_name("ocean.html").read_text(encoding="utf-8")
    scripts = "\n".join((STATIC / name).read_text(encoding="utf-8") for name in (
        "reef-model.js", "reef-forms.js", "reef-water.js", "reef-score.js", "reef.js",
    ))
    if "</script" in scripts.lower():
        raise ValueError("Reef scripts must not close their own script element")
    style = (STATIC / "reef.css").read_text(encoding="utf-8")
    icon = base64.b64encode((STATIC / "icon.svg").read_bytes()).decode()
    page = shell.replace("{{icon}}", icon).replace("{{styles}}", style).replace("{{scripts}}", scripts)
    digest = base64.b64encode(hashlib.sha256(scripts.encode()).digest()).decode()
    return page.encode(), f"'sha256-{digest}'"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("docs/ocean.html"))
    target = parser.parse_args().output
    target.parent.mkdir(exist_ok=True, parents=True)
    target.write_bytes(compile_reef()[0])
    print(f"Built {target} ({target.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
