"""Aether Atlas procedural field generator."""

from __future__ import annotations

from typing import Any


def build_field(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import build_field as _build_field

    return _build_field(*args, **kwargs)


def list_presets() -> list[dict[str, Any]]:
    from .field import list_presets as _list_presets

    return _list_presets()


def lookup_lore(*args: Any, **kwargs: Any) -> dict[str, str]:
    from .field import lookup_lore as _lookup_lore

    return _lookup_lore(*args, **kwargs)


def remix_fields(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import remix_fields as _remix_fields

    return _remix_fields(*args, **kwargs)


def evolve_seed(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import evolve_seed as _evolve_seed

    return _evolve_seed(*args, **kwargs)


def batch_fields(*args: Any, **kwargs: Any) -> list[dict[str, Any]]:
    from .field import batch_fields as _batch_fields

    return _batch_fields(*args, **kwargs)


def search_constellations(*args: Any, **kwargs: Any) -> list[dict[str, Any]]:
    from .field import search_constellations as _search_constellations

    return _search_constellations(*args, **kwargs)


def suggest_mood_for_hour(*args: Any, **kwargs: Any) -> dict[str, str]:
    from .field import suggest_mood_for_hour as _suggest_mood_for_hour

    return _suggest_mood_for_hour(*args, **kwargs)


def generate_share_code(*args: Any, **kwargs: Any) -> str:
    from .field import generate_share_code as _generate_share_code

    return _generate_share_code(*args, **kwargs)


__all__ = [
    "batch_fields",
    "build_field",
    "evolve_seed",
    "generate_share_code",
    "list_presets",
    "lookup_lore",
    "remix_fields",
    "search_constellations",
    "suggest_mood_for_hour",
]
