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


__all__ = ["build_field", "list_presets", "lookup_lore", "remix_fields"]
