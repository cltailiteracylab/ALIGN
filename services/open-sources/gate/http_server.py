"""HTTP front end for the open-sources gate (for ActivePieces or any HTTP client).

Endpoints (JSON in, JSON out):
  GET  /health
  GET  /rubric                      rubric text and scoring rules, for an AI step
  POST /search    {"query": "...", "source": "all", "limit": 5}
  POST /web_search {"query": "...", "limit": 5}     open web, if enabled in the policy
  POST /fetch     {"url": "..."}
  POST /evaluate  {"url": "...", "accuracy": 4, "accuracy_evidence": "...", ...}
  GET  /ranked?min_total=0&min_content_total=0&limit=20&track=all|reusable|link_only&sort_by=content|total

Environment (in addition to the ones core.py reads — see hpc/.env.example):
  GATE_HOST          default 127.0.0.1 (set 0.0.0.0 on HPC/VM to accept cross-node traffic)
  GATE_PORT          default 8088
  GATE_API_TOKEN     if set, every request needs "Authorization: Bearer <token>".
                     REQUIRED when GATE_HOST is not a loopback address.
  GATE_FETCH_BACKEND "firecrawl" (default) or "direct" (no Docker/Firecrawl needed on HPC)
  OPEN_SOURCES_DIR   optional shared directory for policy.json, registry, audit & evaluations
"""
from __future__ import annotations

import hmac
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

import core

HOST = os.environ.get("GATE_HOST", "127.0.0.1")
PORT = int(os.environ.get("GATE_PORT", "8088"))
TOKEN = os.environ.get("GATE_API_TOKEN", "")
MAX_BODY = 64 * 1024
LOCK = threading.Lock()  # the registry and logs are plain files; one request at a time

POST_ROUTES = {
    "/search": (core.open_search, {"query"}, {"source", "limit"}),
    "/web_search": (core.web_search, {"query"}, {"limit"}),
    "/fetch": (core.open_fetch, {"url"}, set()),
    "/evaluate": (core.record_evaluation,
                  {"url", "accuracy", "accuracy_evidence", "pedagogical_framing",
                   "pedagogical_framing_evidence", "currency", "currency_evidence",
                   "authority", "authority_evidence"}, {"description"}),
}


class Handler(BaseHTTPRequestHandler):
    server_version = "open-sources-gate/0.4"

    def _send(self, status: int, payload) -> None:
        body = (payload if isinstance(payload, str) else json.dumps(payload)).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _authorized(self) -> bool:
        if not TOKEN:
            return True
        given = self.headers.get("Authorization", "")
        return hmac.compare_digest(given.encode(), f"Bearer {TOKEN}".encode())

    def do_GET(self):
        parts = urlsplit(self.path)
        if parts.path == "/health":
            return self._send(200, {"ok": True})
        if not self._authorized():
            return self._send(401, {"ok": False, "error": "missing or wrong bearer token"})
        if parts.path == "/rubric":
            return self._send(200, {"ok": True, "instructions": core.INSTRUCTIONS,
                                    "min_license_score": core.POLICY.min_license_score})
        if parts.path == "/ranked":
            q = parse_qs(parts.query)
            try:
                min_total = int(q.get("min_total", ["0"])[0])
                min_content_total = int(q.get("min_content_total", ["0"])[0])
                limit = int(q.get("limit", ["20"])[0])
            except ValueError:
                return self._send(400, {"ok": False, "error": "min_total, min_content_total and limit must be whole numbers"})
            with LOCK:
                return self._send(200, core.ranked_resources(
                    min_total, limit, q.get("track", ["all"])[0],
                    min_content_total=min_content_total,
                    sort_by=q.get("sort_by", ["content"])[0],
                ))
        self._send(404, {"ok": False, "error": "unknown path"})

    def do_POST(self):
        if not self._authorized():
            return self._send(401, {"ok": False, "error": "missing or wrong bearer token"})
        route = POST_ROUTES.get(urlsplit(self.path).path)
        if route is None:
            return self._send(404, {"ok": False, "error": "unknown path"})
        func, required, optional = route
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if not 0 < length <= MAX_BODY:
            return self._send(400, {"ok": False, "error": "send a JSON body under 64 KB"})
        try:
            args = json.loads(self.rfile.read(length))
        except ValueError:
            return self._send(400, {"ok": False, "error": "body is not valid JSON"})
        if not isinstance(args, dict):
            return self._send(400, {"ok": False, "error": "body must be a JSON object"})
        missing = sorted(required - args.keys())
        unknown = sorted(args.keys() - required - optional)
        if missing or unknown:
            return self._send(400, {"ok": False, "missing": missing, "unknown": unknown})
        try:
            with LOCK:
                result = func(**args)
        except (TypeError, ValueError) as exc:
            return self._send(400, {"ok": False, "error": f"bad argument: {exc}"})
        self._send(200, result)

    def log_message(self, fmt, *args):  # decisions are in audit.jsonl; keep stderr quiet
        pass


def main() -> None:
    loopback = HOST in ("127.0.0.1", "localhost", "::1")
    if not loopback and not TOKEN:
        sys.exit("Refusing to listen on a non-loopback address without GATE_API_TOKEN.")
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"open-sources gate listening on http://{HOST}:{PORT}"
          f" ({'token required' if TOKEN else 'no token, loopback only'})", file=sys.stderr)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
