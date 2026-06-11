"""Tiny standard-library web server for Aether Atlas Studio."""

from __future__ import annotations

import argparse
import json
import mimetypes
import socket
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from aether_atlas import build_field

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"


class AtlasHandler(BaseHTTPRequestHandler):
    server_version = "AetherAtlas/1.0"

    def do_GET(self) -> None:
        self._route(send_body=True)

    def do_HEAD(self) -> None:
        self._route(send_body=False)

    def _route(self, send_body: bool) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/field":
            self._send_json(self._field_payload(parsed.query), send_body=send_body)
            return

        self._send_static(parsed.path, send_body=send_body)

    def log_message(self, fmt: str, *args: object) -> None:
        print(f"[aether] {self.address_string()} - {fmt % args}")

    def _field_payload(self, query: str) -> dict[str, object]:
        values = parse_qs(query)
        return build_field(
            values.get("seed", ["Sebby's signal"])[0],
            mood=values.get("mood", ["aurora"])[0],
            density=values.get("density", [132])[0],
            turbulence=values.get("turbulence", [0.72])[0],
            gravity=values.get("gravity", [0.54])[0],
        )

    def _send_json(self, payload: dict[str, object], send_body: bool = True) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self._send_security_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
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
        self._send_security_headers()
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        if send_body:
            self.wfile.write(content)

    def _send_security_headers(self) -> None:
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; base-uri 'none'; form-action 'self'; "
            "img-src 'self' data: blob:; script-src 'self'; style-src 'self'; connect-src 'self'",
        )


def _port_available(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.settimeout(0.2)
        return probe.connect_ex((host, port)) != 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Aether Atlas Studio.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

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
