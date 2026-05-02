"""Aether Atlas procedural field generator."""

from __future__ import annotations

from typing import Any


def build_field(*args: Any, **kwargs: Any) -> dict[str, Any]:
    from .field import build_field as _build_field

    return _build_field(*args, **kwargs)

__all__ = ["build_field"]
