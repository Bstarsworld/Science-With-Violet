"""Tiny file server on the rented GPU: PUT/GET under a secret path (TOK), so files go in and clips come home."""
import http.server, os
TOK = os.environ["TOK"]; ROOT = "/workspace/v"
assert len(TOK) >= 32
class H(http.server.BaseHTTPRequestHandler):
    def _p(self):
        a = self.path.lstrip("/").split("/", 1)
        if len(a) != 2 or a[0] != TOK or ".." in a[1] or not a[1]:
            self.send_error(404); return None
        return os.path.join(ROOT, a[1])
    def do_PUT(self):
        p = self._p()
        if not p: return
        n = int(self.headers.get("Content-Length", 0)); os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "wb") as f:
            while n > 0:
                b = self.rfile.read(min(n, 1 << 20))
                if not b: break
                f.write(b); n -= len(b)
        self.send_response(201); self.end_headers()
    def do_GET(self):
        p = self._p()
        if not p: return
        if not os.path.isfile(p): self.send_error(404); return
        self.send_response(200); self.send_header("Content-Length", str(os.path.getsize(p))); self.end_headers()
        with open(p, "rb") as f:
            while b := f.read(1 << 20): self.wfile.write(b)
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("0.0.0.0", 8000), H).serve_forever()
