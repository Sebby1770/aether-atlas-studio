"""Aether Atlas procedural field generator."""

from __future__ import annotations

from typing import Any


def build_field(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import build_field as _build_field

    return _build_field(*args, **kwargs)


def list_presets() -> list[dict[str, Any]]:
    from .field import list_presets as _list_presets

    return _list_presets()


__all__ = ["build_field", "list_presets"]
