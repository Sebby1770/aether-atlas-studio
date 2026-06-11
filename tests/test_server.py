import json
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer

from app import AtlasHandler


class ServerTests(unittest.TestCase):
    def test_api_handles_malformed_controls_and_sets_security_headers(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), AtlasHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            conn = HTTPConnection("127.0.0.1", server.server_address[1], timeout=2)
            conn.request("GET", "/api/field?density=huge&turbulence=nan&gravity=oops")
            response = conn.getresponse()
            body = response.read()
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

        self.assertEqual(response.status, 200)
        self.assertEqual(response.getheader("X-Content-Type-Options"), "nosniff")
        self.assertEqual(response.getheader("Referrer-Policy"), "no-referrer")
        self.assertIn("default-src 'self'", response.getheader("Content-Security-Policy"))

        payload = json.loads(body)
        self.assertEqual(payload["metrics"]["glyphs"], 132)
        self.assertEqual(payload["metrics"]["turbulence"], 0.72)
        self.assertEqual(payload["metrics"]["gravity"], 0.54)


if __name__ == "__main__":
    unittest.main()
