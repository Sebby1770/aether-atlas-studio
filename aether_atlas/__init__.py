"""Aether Atlas procedural field generator."""

from __future__ import annotations

from typing import Any


def build_field(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import build_field as _build_field

    return _build_field(*args, **kwargs)


def identicon_svg(*args: Any, **kwargs: Any) -> str:
    from .field import identicon_svg as _identicon_svg

    return _identicon_svg(*args, **kwargs)


def audio_map(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import audio_map as _audio_map

    return _audio_map(*args, **kwargs)


def palettes_for_cvd(*args: Any, **kwargs: Any) -> dict[str, dict[str, str]]:
    from .field import palettes_for_cvd as _palettes_for_cvd

    return _palettes_for_cvd(*args, **kwargs)


def sky_catalog(*args: Any, **kwargs: Any) -> list[dict[str, Any]]:
    from .field import sky_catalog as _sky_catalog

    return _sky_catalog(*args, **kwargs)


def validate_field(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import validate_field as _validate_field

    return _validate_field(*args, **kwargs)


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
    "audio_map",
    "batch_fields",
    "build_field",
    "evolve_seed",
    "generate_share_code",
    "identicon_svg",
    "list_presets",
    "lookup_lore",
    "palettes_for_cvd",
    "remix_fields",
    "search_constellations",
    "sky_catalog",
    "suggest_mood_for_hour",
    "validate_field",
]
