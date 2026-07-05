"""Tiny standard-library web server for Aether Atlas Studio."""

from __future__ import annotations

import argparse
import json
import mimetypes
import socket
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from aether_atlas import (
    batch_fields,
    build_field,
    evolve_seed,
    generate_share_code,
    list_presets,
    lookup_lore,
    remix_fields,
    search_constellations,
    suggest_mood_for_hour,
)

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
DATA = ROOT / "data"
GALLERY_FILE = DATA / "gallery.json"
GALLERY_LIMIT = 12
RATE_LIMIT = 30
RATE_WINDOW = 60.0

_rate_lock = threading.Lock()
_rate_buckets: dict[str, list[float]] = {}


def _client_ip(handler: BaseHTTPRequestHandler) -> str:
    forwarded = handler.headers.get("X-Forwarded-For", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return handler.client_address[0]


def _rate_limited(ip: str) -> bool:
    now = time.monotonic()
    with _rate_lock:
        bucket = _rate_buckets.setdefault(ip, [])
        bucket[:] = [stamp for stamp in bucket if now - stamp < RATE_WINDOW]
        if len(bucket) >= RATE_LIMIT:
            return True
        bucket.append(now)
        return False


def _ensure_gallery_file() -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    if not GALLERY_FILE.exists():
        GALLERY_FILE.write_text("[]", encoding="utf-8")


def _load_gallery() -> list[dict[str, Any]]:
    _ensure_gallery_file()
    try:
        payload = json.loads(GALLERY_FILE.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    if not isinstance(payload, list):
        return []
    return payload[:GALLERY_LIMIT]


def _save_gallery_entry(entry: dict[str, Any]) -> dict[str, Any]:
    _ensure_gallery_file()
    gallery = _load_gallery()
    gallery = [item for item in gallery if item.get("checksum") != entry.get("checksum")]
    gallery.insert(0, entry)
    gallery = gallery[:GALLERY_LIMIT]
    GALLERY_FILE.write_text(json.dumps(gallery, indent=2), encoding="utf-8")
    return entry


def _parse_optional_float(value: Any, default: float = 0.0) -> float:
    if value is None or value == "":
        return default
    return float(value)


def _field_from_mapping(values: dict[str, Any]) -> dict[str, Any]:
    remix_with = values.get("remix_with")
    if remix_with is not None:
        remix_with = str(remix_with).strip() or None
    mood_b = values.get("mood_b")
    if mood_b is not None:
        mood_b = str(mood_b).strip() or None
    return build_field(
        str(values.get("seed", "Sebby's signal")),
        mood=str(values.get("mood", "aurora")),
        density=values.get("density", 132),
        turbulence=values.get("turbulence", 0.72),
        gravity=values.get("gravity", 0.54),
        layers=values.get("layers", 2),
        symmetry=values.get("symmetry", 0),
        mood_b=mood_b,
        blend=_parse_optional_float(values.get("blend"), 0.0),
        remix_with=remix_with,
        mix=_parse_optional_float(values.get("mix"), 0.0),
    )


def _gallery_entry_from_field(field: dict[str, Any]) -> dict[str, Any]:
    return {
        "seed": field["seed"],
        "slug": field["slug"],
        "mood": field["mood"],
        "title": field["title"],
        "checksum": field["checksum"],
        "share_code": field.get("share_code") or generate_share_code(field["seed"], field["checksum"]),
        "generated_at": field["generated_at"],
        "palette": field["palette"],
        "metrics": field["metrics"],
        "notes": field.get("notes", [])[:2],
    }


def _lookup_gallery_by_code(code: str) -> dict[str, Any] | None:
    normalized = (code or "").strip().upper()
    if not normalized:
        return None
    for item in _load_gallery():
        if str(item.get("share_code", "")).upper() == normalized:
            return item
    return None


class AtlasHandler(BaseHTTPRequestHandler):
    server_version = "AetherAtlas/4.0"

    def do_GET(self) -> None:
        self._route(send_body=True)

    def do_HEAD(self) -> None:
        self._route(send_body=False)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path in {"/api/field", "/api/gallery/save", "/api/remix", "/api/batch"}:
            if self._reject_rate_limit():
                return
            if parsed.path == "/api/field":
                self._handle_field_post(send_body=True)
                return
            if parsed.path == "/api/gallery/save":
                self._handle_gallery_save(send_body=True)
                return
            if parsed.path == "/api/remix":
                self._handle_remix_post(send_body=True)
                return
            if parsed.path == "/api/batch":
                self._handle_batch_post(send_body=True)
                return
        self.send_error(HTTPStatus.NOT_FOUND)

    def _route(self, send_body: bool) -> None:
        parsed = urlparse(self.path)
        api_paths = {
            "/api/field",
            "/api/presets",
            "/api/gallery",
            "/api/gallery/save",
            "/api/lore",
            "/api/evolve",
            "/api/search",
            "/api/mood-suggest",
        }
        if parsed.path in api_paths:
            if self._reject_rate_limit():
                return
            if parsed.path == "/api/field":
                self._send_json(self._field_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/presets":
                self._send_json({"presets": list_presets()}, send_body=send_body)
                return
            if parsed.path == "/api/gallery":
                self._send_json({"items": _load_gallery()}, send_body=send_body)
                return
            if parsed.path == "/api/lore":
                self._send_json(self._lore_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/evolve":
                self._send_json(self._evolve_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/search":
                self._send_json(self._search_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/mood-suggest":
                self._send_json(self._mood_suggest_payload(parsed.query), send_body=send_body)
                return
        if parsed.path.startswith("/api/gallery/") and parsed.path != "/api/gallery/save":
            if self._reject_rate_limit():
                return
            code = parsed.path.rsplit("/", 1)[-1]
            entry = _lookup_gallery_by_code(code)
            if entry is None:
                self._send_json(
                    {"error": "not_found", "message": "Gallery entry not found"},
                    status=HTTPStatus.NOT_FOUND,
                    send_body=send_body,
                )
                return
            self._send_json({"item": entry}, send_body=send_body)
            return
        self._send_static(parsed.path, send_body=send_body)

    def log_message(self, fmt: str, *args: object) -> None:
        print(f"[aether] {self.address_string()} - {fmt % args}")

    def _reject_rate_limit(self) -> bool:
        if _rate_limited(_client_ip(self)):
            self._send_json(
                {"error": "rate_limit_exceeded", "message": "Too many requests. Try again shortly."},
                status=HTTPStatus.TOO_MANY_REQUESTS,
            )
            return True
        return False

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise ValueError("Invalid JSON body") from exc
        if not isinstance(payload, dict):
            raise ValueError("JSON body must be an object")
        return payload

    def _field_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        mapping = {
            "seed": values.get("seed", ["Sebby's signal"])[0],
            "mood": values.get("mood", ["aurora"])[0],
            "density": values.get("density", [132])[0],
            "turbulence": values.get("turbulence", [0.72])[0],
            "gravity": values.get("gravity", [0.54])[0],
            "layers": values.get("layers", [2])[0],
            "symmetry": values.get("symmetry", [0])[0],
            "mood_b": values.get("mood_b", [None])[0],
            "blend": values.get("blend", [0])[0],
            "remix_with": values.get("remix_with", [None])[0],
            "mix": values.get("mix", [0])[0],
        }
        return _field_from_mapping(mapping)

    def _lore_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        seed = values.get("seed", ["Sebby's signal"])[0]
        mood = values.get("mood", ["aurora"])[0]
        return lookup_lore(seed, mood=mood)

    def _evolve_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        mapping = {
            "seed": values.get("seed", ["Sebby's signal"])[0],
            "mood": values.get("mood", ["aurora"])[0],
            "density": values.get("density", [132])[0],
            "turbulence": values.get("turbulence", [0.72])[0],
            "gravity": values.get("gravity", [0.54])[0],
            "layers": values.get("layers", [2])[0],
            "symmetry": values.get("symmetry", [0])[0],
        }
        generations = int(values.get("generations", [5])[0])
        return evolve_seed(
            mapping["seed"],
            generations=generations,
            mood=str(mapping["mood"]),
            density=mapping["density"],
            turbulence=mapping["turbulence"],
            gravity=mapping["gravity"],
            layers=mapping["layers"],
            symmetry=mapping["symmetry"],
        )

    def _search_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        needle = values.get("q", [""])[0]
        return {
            "query": needle,
            "results": search_constellations(needle, gallery=_load_gallery(), presets=list_presets()),
        }

    def _mood_suggest_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        hour_raw = values.get("hour", [None])[0]
        hour = int(hour_raw) if hour_raw is not None and str(hour_raw).strip() != "" else None
        return suggest_mood_for_hour(hour)

    def _handle_field_post(self, send_body: bool = True) -> None:
        try:
            payload = self._read_json_body()
            field = _field_from_mapping(payload)
            self._send_json(field, send_body=send_body)
        except ValueError as exc:
            self._send_json({"error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _handle_remix_post(self, send_body: bool = True) -> None:
        try:
            payload = self._read_json_body()
            payload_a = payload.get("a")
            payload_b = payload.get("b")
            if not isinstance(payload_a, dict) or not isinstance(payload_b, dict):
                raise ValueError("Provide 'a' and 'b' seed payloads")
            field = remix_fields(payload_a, payload_b, mix=payload.get("mix", 0.5))
            self._send_json(field, send_body=send_body)
        except ValueError as exc:
            self._send_json({"error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _handle_batch_post(self, send_body: bool = True) -> None:
        try:
            payload = self._read_json_body()
            seeds = payload.get("seeds")
            if not isinstance(seeds, list) or not seeds:
                raise ValueError("Provide a non-empty 'seeds' array")
            mood = str(payload.get("mood", "aurora"))
            common = {
                "density": payload.get("density", 132),
                "turbulence": payload.get("turbulence", 0.72),
                "gravity": payload.get("gravity", 0.54),
                "layers": payload.get("layers", 2),
                "symmetry": payload.get("symmetry", 0),
            }
            fields = batch_fields([str(seed) for seed in seeds], mood=mood, **common)
            self._send_json({"fields": fields, "count": len(fields)}, send_body=send_body)
        except ValueError as exc:
            self._send_json({"error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _handle_gallery_save(self, send_body: bool = True) -> None:
        try:
            payload = self._read_json_body()
            if "seed" in payload:
                field = _field_from_mapping(payload)
            elif "field" in payload and isinstance(payload["field"], dict):
                field = payload["field"]
            else:
                raise ValueError("Provide field params or a field object")
            entry = _save_gallery_entry(_gallery_entry_from_field(field))
            self._send_json({"saved": entry, "items": _load_gallery()}, send_body=send_body)
        except ValueError as exc:
            self._send_json({"error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _apply_security_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Permissions-Policy",
            "camera=(), microphone=(self), geolocation=(), accelerometer=(self), gyroscope=(self)",
        )
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
            "script-src 'self'; connect-src 'self'; font-src 'self' data:; frame-ancestors 'none'",
        )

    def _send_json(
        self,
        payload: dict[str, object],
        send_body: bool = True,
        status: HTTPStatus = HTTPStatus.OK,
    ) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self._apply_security_headers()
        self.end_headers()
        if send_body:
            self.wfile.write(raw)

    def _send_static(self, request_path: str, send_body: bool = True) -> None:
        clean_path = request_path.strip("/") or "index.html"
        target = (STATIC / clean_path).resolve()

        if STATIC not in target.parents and target != STATIC:
            self.send_error(HTTPStatus.FORBIDDEN)
            return

        if not target.is_file():
            target = STATIC / "index.html"

        content = target.read_bytes()
        mime = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self._apply_security_headers()
        self.end_headers()
        if send_body:
            self.wfile.write(content)


def _port_available(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.settimeout(0.2)
        return probe.connect_ex((host, port)) != 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Aether Atlas Studio.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    _ensure_gallery_file()

    port = args.port
    while not _port_available(args.host, port):
        port += 1

    server = ThreadingHTTPServer((args.host, port), AtlasHandler)
    print(f"Aether Atlas Studio running at http://{args.host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Aether Atlas Studio")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()