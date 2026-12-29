"""Tiny standard-library web server for Aether Atlas Studio."""

from __future__ import annotations

import argparse
import json
import mimetypes
import socket
import tempfile
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from aether_atlas import (
    audio_map,
    batch_fields,
    build_field,
    evolve_seed,
    generate_share_code,
    identicon_svg,
    list_presets,
    lookup_lore,
    palettes_for_cvd,
    remix_fields,
    search_constellations,
    sky_catalog,
    suggest_mood_for_hour,
    validate_field,
)
from aether_atlas.concert import compile_concert
from aether_atlas.deepfield import compile_land
from aether_atlas.ocean import compile_reef
from aether_atlas.sky import compile_ports

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
DATA = ROOT / "data"
GALLERY_FILE = DATA / "gallery.json"
GALLERY_LIMIT = 24
RATE_LIMIT = 30
RATE_WINDOW = 60.0
SERVER_VERSION = "5.0"
_STARTED = time.monotonic()

_gallery_lock = threading.RLock()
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
    with _gallery_lock:
        DATA.mkdir(parents=True, exist_ok=True)
        if not GALLERY_FILE.exists():
            _write_gallery([])


def _write_gallery(items: list[dict[str, Any]]) -> None:
    # Write in the same directory so readers see either complete revision.
    with tempfile.NamedTemporaryFile(dir=DATA, delete=False, encoding="utf-8", mode="w") as handle:
        temp_path = Path(handle.name)
        try:
            json.dump(items, handle, indent=2, allow_nan=False)
            handle.close()
            temp_path.replace(GALLERY_FILE)
        finally:
            temp_path.unlink(missing_ok=True)


def _load_gallery() -> list[dict[str, Any]]:
    _ensure_gallery_file()
    payload = json.loads(GALLERY_FILE.read_text(encoding="utf-8"))
    if not isinstance(payload, list) or not all(isinstance(item, dict) for item in payload):
        raise ValueError("Invalid gallery file")
    return payload[:GALLERY_LIMIT]


def _save_gallery_entry(entry: dict[str, Any]) -> dict[str, Any]:
    with _gallery_lock:
        others = [item for item in _load_gallery() if item.get("checksum") != entry["checksum"]]
        _write_gallery([entry, *others][:GALLERY_LIMIT])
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
        physics=str(values.get("physics") or "drift"),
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
        "recipe": field.get("recipe"),
        "score": field.get("score"),
        "remix": field.get("remix"),
        "preview": [
            [[field["nodes"][i]["x"], field["nodes"][i]["y"]] for i in path]
            for path in field.get("paths", [])
        ],
    }


def _lookup_gallery_by_code(code: str) -> dict[str, Any] | None:
    normalized = (code or "").strip().upper()
    if not normalized:
        return None
    for item in _load_gallery():
        if str(item.get("share_code", "")).upper() == normalized:
            return item
    return None


def _delete_gallery_entry(code: str) -> dict[str, Any] | None:
    normalized = (code or "").strip().upper()
    if not normalized:
        return None
    with _gallery_lock:
        gallery = _load_gallery()
        for i, item in enumerate(gallery):
            if str(item.get("share_code", "")).upper() == normalized:
                removed = gallery.pop(i)
                _write_gallery(gallery)
                return removed
    return None


class AtlasServer(ThreadingHTTPServer):
    # Studio starts the scripts, stylesheet and icon together on a cold load.
    # A five-connection backlog can drop the sixth request on localhost.
    request_queue_size = 32


class AtlasHandler(BaseHTTPRequestHandler):
    server_version = "AetherAtlas/5.0"

    def do_GET(self) -> None:
        self._route(send_body=True)

    def do_HEAD(self) -> None:
        self._route(send_body=False)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path in {"/api/field", "/api/gallery/save", "/api/remix", "/api/batch", "/api/validate"}:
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
            if parsed.path == "/api/validate":
                self._handle_validate_post(send_body=True)
                return
        self.send_error(HTTPStatus.NOT_FOUND)

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/gallery/") and parsed.path not in {"/api/gallery/save", "/api/gallery/export"}:
            if self._reject_rate_limit():
                return
            code = parsed.path.rsplit("/", 1)[-1]
            removed = _delete_gallery_entry(code)
            if removed is None:
                self._send_json(
                    {"error": "not_found", "message": "Gallery entry not found"},
                    status=HTTPStatus.NOT_FOUND,
                )
                return
            self._send_json({"deleted": removed.get("share_code"), "item": removed, "items": _load_gallery()})
            return
        self.send_error(HTTPStatus.NOT_FOUND)

    def _route(self, send_body: bool) -> None:
        try:
            self._get_resource(send_body)
        except (ValueError, TypeError, OverflowError):
            self._send_json({"error": "bad_request", "message": "Invalid atlas data or parameters"},
                            status=HTTPStatus.BAD_REQUEST, send_body=send_body)

    def _get_resource(self, send_body: bool) -> None:
        parsed = urlparse(self.path)
        api_paths = {
            "/api/field",
            "/api/presets",
            "/api/gallery",
            "/api/gallery/save",
            "/api/gallery/export",
            "/api/lore",
            "/api/evolve",
            "/api/search",
            "/api/mood-suggest",
            "/api/health",
            "/api/identicon",
            "/api/audio-map",
            "/api/palettes",
            "/api/sky-catalog",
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
            if parsed.path == "/api/gallery/export":
                self._send_gallery_export(send_body=send_body)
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
            if parsed.path == "/api/health":
                self._send_json(self._health_payload(), send_body=send_body)
                return
            if parsed.path == "/api/identicon":
                self._send_json(self._identicon_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/audio-map":
                self._send_json(self._audio_map_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/palettes":
                self._send_json(self._palettes_payload(parsed.query), send_body=send_body)
                return
            if parsed.path == "/api/sky-catalog":
                self._send_json({"asterisms": sky_catalog()}, send_body=send_body)
                return
        if parsed.path.startswith("/api/gallery/") and parsed.path not in {"/api/gallery/save", "/api/gallery/export"}:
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
        if length > 2 * 1024 * 1024:
            raise ValueError("JSON body exceeds 2 MiB")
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
            "physics": values.get("physics", ["drift"])[0],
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
            "physics": values.get("physics", ["drift"])[0],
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
            physics=mapping["physics"],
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
        except (ValueError, TypeError, OverflowError) as exc:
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
        except (ValueError, TypeError, OverflowError) as exc:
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
        except (ValueError, TypeError, OverflowError) as exc:
            self._send_json({"error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _health_payload(self) -> dict[str, object]:
        return {
            "ok": True,
            "version": SERVER_VERSION,
            "uptime_s": round(time.monotonic() - _STARTED, 3),
        }

    def _identicon_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        seed = values.get("seed", ["Sebby's signal"])[0]
        mood = values.get("mood", ["aurora"])[0]
        return {"seed": seed, "mood": mood, "svg": identicon_svg(seed, mood)}

    def _audio_map_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        seed = values.get("seed", ["Sebby's signal"])[0]
        mood = values.get("mood", ["aurora"])[0]
        checksum = values.get("checksum", [""])[0]
        return audio_map({"seed": seed, "mood": mood, "checksum": checksum})

    def _palettes_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        cvd = values.get("cvd", ["none"])[0] or "none"
        return {"cvd": cvd if cvd in {"none", "deuteranopia", "protanopia", "tritanopia"} else "none", "palettes": palettes_for_cvd(cvd)}

    def _send_gallery_export(self, send_body: bool = True) -> None:
        gallery = _load_gallery()
        raw = json.dumps(gallery, indent=2).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Content-Disposition", 'attachment; filename="gallery.json"')
        self.send_header("Cache-Control", "no-store")
        self._apply_security_headers()
        self.end_headers()
        if send_body:
            self.wfile.write(raw)

    def _handle_validate_post(self, send_body: bool = True) -> None:
        try:
            payload = self._read_json_body()
            result = validate_field(payload)
            status = HTTPStatus.OK if result.get("valid") else HTTPStatus.BAD_REQUEST
            self._send_json(result, send_body=send_body, status=status)
        except (ValueError, TypeError, OverflowError) as exc:
            self._send_json({"valid": False, "error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _handle_gallery_save(self, send_body: bool = True) -> None:
        try:
            payload = self._read_json_body()
            if "seed" in payload:
                field = _field_from_mapping(payload)
            elif "field" in payload and isinstance(payload["field"], dict):
                field = payload["field"]
                result = validate_field(field)
                if not result["valid"] or "nodes" not in field:
                    raise ValueError(result.get("message", "Invalid field"))
            else:
                raise ValueError("Provide field params or a field object")
            entry = _save_gallery_entry(_gallery_entry_from_field(field))
            self._send_json({"saved": entry, "items": _load_gallery()}, send_body=send_body)
        except (ValueError, TypeError, OverflowError) as exc:
            self._send_json({"error": "bad_request", "message": str(exc)}, status=HTTPStatus.BAD_REQUEST)

    def _apply_security_headers(self, script_hash: str = "") -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Permissions-Policy",
            "camera=(), microphone=(self), geolocation=(), accelerometer=(self), gyroscope=(self)",
        )
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        scripts = f"'self' {script_hash}".rstrip()
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
            f"script-src {scripts}; connect-src 'self'; font-src 'self' data:; media-src 'self' blob:; "
            "worker-src 'self'; frame-ancestors 'none'",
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

        script_hash = ""
        instruments = {
            "/concert": compile_concert,
            "/deepfield": compile_land,
            "/sky": compile_ports,
            "/sky.html": compile_ports,
            "/ocean": compile_reef,
            "/ocean.html": compile_reef,
        }
        if request_path in instruments:
            content, script_hash = instruments[request_path]()
            mime = "text/html; charset=utf-8"
        else:
            if not target.is_file():
                target = STATIC / "index.html"
            content = target.read_bytes()
            mime = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self._apply_security_headers(script_hash)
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

    server = AtlasServer((args.host, port), AtlasHandler)
    print(f"Aether Atlas Studio running at http://{args.host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Aether Atlas Studio")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
