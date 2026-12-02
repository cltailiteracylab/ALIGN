#!/usr/bin/env python3
"""Headless batch curation & model comparison runner for HPC / Slurm (zero pip deps).

Runs the exact same pipeline as the ActivePieces flow ("Segment 1 - Curate open resources (gate)"):
  1. Search openly licensed catalogs through the gate
  2. Deduplicate, prioritize teaching catalogs, and enforce per-catalog diversity
  3. Fetch each candidate through the gate (Gate 1 pre-fetch + Gate 2 license check)
  4. AI relevance check (skip off-topic hits before rubric scoring)
  5. AI rubric scoring (leaves the team rubric untouched; gate adds License score)
  6. Record evaluations in the gate (skipped with --dry-run or --compare-models)
  7. Print ranked reusable resources (or side-by-side model comparison table)

HPC CONNECTION MODES:
  - LLM endpoint (--ai-url / AI_URL):
      * OpenAI-compatible HPC server (vLLM, SGLang, llama-server, LiteLLM):
          AI_URL=http://127.0.0.1:8000/v1/chat/completions
          AI_MODEL=Qwen/Qwen2.5-72B-Instruct
          AI_API_KEY=<optional_key>
      * Native Ollama (local or HPC compute node):
          AI_URL=http://127.0.0.1:11434/api/chat
          AI_MODEL=qwen3.5:9b
  - Gate mode:
      * --in-process (default for Slurm jobs): imports gate/core.py directly in Python.
        Set GATE_FETCH_BACKEND=direct on HPC nodes without Docker/Firecrawl, or set
        FIRECRAWL_API_URL=http://<firecrawl-host>:3002 if Firecrawl is reachable.
      * --gate-url http://127.0.0.1:8088: calls a running gate/http_server.py over HTTP
        (set GATE_API_TOKEN when authenticating to a non-loopback or token-protected gate).

Examples:
  # Run one curation batch against an HPC vLLM endpoint (in-process gate, no Docker):
  GATE_FETCH_BACKEND=direct python3 hpc/curate_batch.py \\
      --query "prompt injection" \\
      --audience "first-year undergraduates" \\
      --ai-url http://127.0.0.1:8000/v1/chat/completions \\
      --ai-model Qwen/Qwen2.5-72B-Instruct

  # UNCC / Air-gapped GPU two-step workflow (when GPU compute nodes have no internet):
  #   Step 1 (on login/DTN node with internet): fetch & license-gate pages to shared scratch
  GATE_FETCH_BACKEND=direct python3 hpc/curate_batch.py \\
      --query "prompt injection" \\
      --audience "first-year undergraduates" \\
      --fetch-only --bundle /scratch/$USER/open-sources/bundle.json

  #   Step 2 (inside Slurm GPU job — ZERO internet required): score bundle on GPU
  python3 hpc/curate_batch.py \\
      --score-bundle /scratch/$USER/open-sources/bundle.json \\
      --ai-url http://127.0.0.1:8000/v1/chat/completions \\
      --ai-model Qwen/Qwen2.5-32B-Instruct

  # Compare two models side-by-side without modifying evaluations.jsonl:
  GATE_FETCH_BACKEND=direct python3 hpc/curate_batch.py \\
      --query "prompt injection" \\
      --ai-url http://127.0.0.1:11434/api/chat \\
      --compare-models qwen3.5:4b,qwen3.5:9b \\
      --max-items 6 --max-per-catalog 2
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GATE_DIR = ROOT / "gate"

# Teaching material first: lessons & courses > textbooks > encyclopedia > research papers.
CATALOG_PRIORITY = {
    "wikiversity": 4,
    "mit_ocw": 4,
    "wikibooks": 3,
    "wikipedia": 2,
    "openalex": 1,
}


def load_dotenv(path: Path) -> None:
    """Load simple KEY=VALUE lines from an .env file without overriding existing env vars."""
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


def filter_candidates(results: list[dict], max_items: int, max_per_catalog: int) -> dict:
    """Deduplicate, rank teaching catalogs first, and cap hits per catalog before backfilling."""
    seen: set[str] = set()
    kept: list[dict] = []
    skipped: list[dict] = []
    for r in results or []:
        if not r or not r.get("url"):
            continue
        url = r["url"]
        if url in seen:
            skipped.append({"url": url, "reason": "duplicate"})
            continue
        seen.add(url)
        kept.append({
            "url": url,
            "title": r.get("title") or "",
            "license": r.get("license"),
            "catalog": r.get("catalog") or "unknown",
            "license_score": int(r.get("license_score") or 0),
            "priority": CATALOG_PRIORITY.get(r.get("catalog") or "", 0),
        })
    kept.sort(key=lambda item: (-item["priority"], -item["license_score"]))

    # Round 1: pick up to max_per_catalog per catalog so one noisy catalog cannot crowd out others.
    to_fetch: list[dict] = []
    overflow: list[dict] = []
    taken: dict[str, int] = {}
    for item in kept:
        cat = item["catalog"]
        if len(to_fetch) < max_items and taken.get(cat, 0) < max_per_catalog:
            to_fetch.append(item)
            taken[cat] = taken.get(cat, 0) + 1
        else:
            overflow.append(item)

    # Round 2: backfill remaining budget in priority order.
    for item in overflow:
        if len(to_fetch) >= max_items:
            break
        to_fetch.append(item)

    found_by_cat: dict[str, int] = {}
    for item in kept:
        found_by_cat[item["catalog"]] = found_by_cat.get(item["catalog"], 0) + 1
    selected_by_cat: dict[str, int] = {}
    for item in to_fetch:
        selected_by_cat[item["catalog"]] = selected_by_cat.get(item["catalog"], 0) + 1

    return {
        "to_fetch": to_fetch,
        "skipped": skipped,
        "found_by_catalog": found_by_cat,
        "selected_by_catalog": selected_by_cat,
    }


class GateClient:
    """Thin wrapper supporting either HTTP (http_server.py) or direct in-process gate/core.py."""

    def __init__(self, gate_url: str | None, gate_token: str | None):
        self.gate_url = gate_url.rstrip("/") if gate_url else None
        self.gate_token = gate_token or ""
        self._core = None
        if not self.gate_url:
            if str(GATE_DIR) not in sys.path:
                sys.path.insert(0, str(GATE_DIR))
            import core  # type: ignore
            self._core = core

    def _http(self, method: str, path: str, body: dict | None = None, timeout: int = 120) -> dict:
        headers = {"Content-Type": "application/json"}
        if self.gate_token:
            headers["Authorization"] = f"Bearer {self.gate_token}"
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(f"{self.gate_url}{path}", data=data, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8", "replace"))

    def search(self, query: str, source: str, limit: int = 10) -> dict:
        if self.gate_url:
            return self._http("POST", "/search", {"query": query, "source": source, "limit": limit})
        return json.loads(self._core.open_search(query=query, source=source, limit=limit))

    def rubric(self) -> str:
        if self.gate_url:
            return self._http("GET", "/rubric").get("instructions", "")
        return self._core.INSTRUCTIONS

    def fetch(self, url: str) -> dict:
        if self.gate_url:
            return self._http("POST", "/fetch", {"url": url})
        return json.loads(self._core.open_fetch(url))

    def evaluate(self, payload: dict) -> dict:
        if self.gate_url:
            return self._http("POST", "/evaluate", payload)
        return json.loads(self._core.record_evaluation(**payload))

    def evaluated_urls(self) -> set[str]:
        """Return set of normalized URLs already recorded in evaluations.jsonl."""
        def _norm(u: str) -> str:
            p = urllib.parse.urlsplit((u or "").strip())
            return urllib.parse.urlunsplit((p.scheme.lower(), p.netloc.lower(), p.path.rstrip("/") or "/", p.query, ""))
        if self.gate_url:
            res = self.ranked(min_total=0, limit=10000, track="all")
            return {_norm(r["url"]) for r in res.get("resources", []) if r.get("url")}
        return {_norm(u) for u in self._core._load_evals().keys()}

    def ranked(self, min_total: int, limit: int = 20, track: str = "reusable",
               min_content_total: int = 0, sort_by: str = "content") -> dict:
        if self.gate_url:
            qs = urllib.parse.urlencode({
                "min_total": min_total, "min_content_total": min_content_total,
                "limit": limit, "track": track, "sort_by": sort_by,
            })
            return self._http("GET", f"/ranked?{qs}")
        return json.loads(self._core.ranked_resources(
            min_total=min_total, limit=limit, track=track,
            min_content_total=min_content_total, sort_by=sort_by,
        ))


def build_llm_request_body(ai_url: str, ai_model: str, prompt: str,
                           num_ctx: int = 16384, max_tokens: int = 1024,
                           disable_thinking: bool = False) -> tuple[dict, bool]:
    """Build request body for native Ollama (/api/chat) or OpenAI-compatible vLLM/HPC endpoints."""
    native = bool(re.search(r"/api/chat/?$", ai_url))
    if native:
        body: dict = {
            "model": ai_model,
            "stream": False,
            "format": "json",
            "think": False,
            "options": {"temperature": 0, "num_ctx": num_ctx, "num_predict": max_tokens},
            "messages": [{"role": "user", "content": prompt}],
        }
    else:
        body = {
            "model": ai_model,
            "temperature": 0,
            "max_tokens": max_tokens,
            "messages": [{"role": "user", "content": prompt}],
        }
        if disable_thinking:
            # Supported by vLLM / SGLang for Qwen3.5 & Qwen3 thinking models.
            body["chat_template_kwargs"] = {"enable_thinking": False}
    return body, native


TRANSIENT_HTTP = {429, 500, 502, 503, 504}


def extract_json_object(content: str) -> dict:
    """Extract the first valid JSON object from model output, ignoring <think> blocks and trailing prose."""
    cleaned = re.sub(r"<think>[\s\S]*?</think>", "", content or "").strip()
    decoder = json.JSONDecoder()
    idx = 0
    while True:
        pos = cleaned.find("{", idx)
        if pos == -1:
            raise RuntimeError(f"Model did not return JSON: {cleaned[:300]}")
        try:
            obj, _ = decoder.raw_decode(cleaned, pos)
            if isinstance(obj, dict):
                return obj
        except ValueError:
            pass
        idx = pos + 1


def call_llm_json(ai_url: str, ai_model: str, prompt: str, ai_key: str = "",
                  num_ctx: int = 16384, max_tokens: int = 1024,
                  disable_thinking: bool = False, timeout: int = 300,
                  retries: int = 1) -> tuple[dict, float]:
    """Call native Ollama (/api/chat) or an OpenAI-compatible HPC endpoint (/v1/chat/completions)."""
    headers = {"Content-Type": "application/json"}
    if ai_key:
        headers["Authorization"] = f"Bearer {ai_key}"
    body, native = build_llm_request_body(
        ai_url, ai_model, prompt,
        num_ctx=num_ctx, max_tokens=max_tokens, disable_thinking=disable_thinking,
    )
    raw_body = json.dumps(body).encode("utf-8")
    t0 = time.perf_counter()
    text = ""
    for attempt in range(retries + 1):
        req = urllib.request.Request(ai_url, data=raw_body, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                text = resp.read().decode("utf-8", "replace")
            break
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", "replace")[:300]
            if exc.code in TRANSIENT_HTTP and attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            raise RuntimeError(f"AI endpoint returned {exc.code}: {err_body}") from exc
        except (urllib.error.URLError, TimeoutError):
            if attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            raise
    elapsed = time.perf_counter() - t0

    data = json.loads(text)
    if native:
        content = (data.get("message") or {}).get("content") or ""
    else:
        choices = data.get("choices") or [{}]
        content = (choices[0].get("message") or {}).get("content") or ""
    return extract_json_object(content), elapsed


def check_relevance(ai_url: str, ai_model: str, ai_key: str, topic: str, audience: str,
                    fetched: dict, timeout: int, max_tokens: int = 512,
                    disable_thinking: bool = False) -> dict:
    page = str(fetched.get("markdown") or "")[:6000]
    prompt = (
        f"TOPIC: {topic}\n"
        f"AUDIENCE: {audience}\n\n"
        f"PAGE\nTitle: {fetched.get('title', '')}\nURL: {fetched.get('url', '')}\n\n"
        f"{page}\n\n---\n"
        "Is the MAIN subject of this page the TOPIC above, in a way that could help teach it to the AUDIENCE?\n"
        'A page that only mentions a word from the topic, or uses it in another sense (for example medical\n'
        '"injection" for "prompt injection"), is NOT relevant.\n'
        'Reply with JSON only: {"relevant": true or false, "reason": "one short sentence"}'
    )
    parsed, elapsed = call_llm_json(
        ai_url, ai_model, prompt, ai_key=ai_key, num_ctx=8192,
        max_tokens=min(max_tokens, 512), disable_thinking=disable_thinking, timeout=timeout,
    )
    raw_rel = parsed.get("relevant")
    relevant = raw_rel is True or str(raw_rel).strip().lower() == "true"
    return {
        "relevant": relevant,
        "reason": str(parsed.get("reason") or "").strip(),
        "seconds": round(elapsed, 2),
    }


def score_page(ai_url: str, ai_model: str, ai_key: str, rubric: str, fetched: dict,
               timeout: int, max_tokens: int = 1024, disable_thinking: bool = False) -> dict:
    page = str(fetched.get("markdown") or "")[:24000]
    dates_str = json.dumps(fetched.get("dates") or {})
    instructors = ", ".join(fetched.get("instructors") or []) or "none listed"
    prompt = (
        f"PAGE TO SCORE\nURL: {fetched.get('url', '')}\n"
        f"Title: {fetched.get('title', '')}\n"
        f"License track: {fetched.get('track', 'reusable')}\n"
        f"Dates extracted by gate: {dates_str}\n"
        f"Instructors/authors from catalog: {instructors}\n\n"
        f"{page}\n\n---\nRUBRIC AND RULES\n{rubric}\n\n---\n"
        "Score the page above with the rubric. Reply with JSON only, with these keys:\n"
        "accuracy, accuracy_evidence, pedagogical_framing, pedagogical_framing_evidence,\n"
        "currency, currency_evidence, authority, authority_evidence, description.\n"
        "Scores are whole numbers from 1 to 5. Each evidence is a short quote or reason taken from the page (at least 25 characters).\n"
        "description is two sentences on what the resource teaches."
    )
    parsed, elapsed = call_llm_json(
        ai_url, ai_model, prompt, ai_key=ai_key, num_ctx=16384,
        max_tokens=max_tokens, disable_thinking=disable_thinking, timeout=timeout,
    )
    payload: dict = {
        "url": fetched["url"],
        "description": str(parsed.get("description") or "").strip(),
    }
    for key in ("accuracy", "pedagogical_framing", "currency", "authority"):
        try:
            val = int(round(float(parsed.get(key, 1))))
        except (TypeError, ValueError):
            val = 1
        payload[key] = max(1, min(5, val))
        payload[f"{key}_evidence"] = str(parsed.get(f"{key}_evidence") or "").strip()
    lic_score = int(fetched.get("license_score") or 1)
    content_total = sum(payload[k] for k in ("accuracy", "pedagogical_framing", "currency", "authority"))
    total = content_total + lic_score
    return {"payload": payload, "license": lic_score, "content_total": content_total,
            "total": total, "seconds": round(elapsed, 2)}


def main() -> int:
    load_dotenv(ROOT / "hpc" / ".env")

    ap = argparse.ArgumentParser(description="HPC/headless open-sources curation & model comparison runner")
    ap.add_argument("--query", default="prompt injection", help="Search topic")
    ap.add_argument("--audience", default="first-year undergraduates", help="Target learner audience")
    ap.add_argument("--source", default="all", help="Catalog name or 'all'")
    ap.add_argument("--max-items", type=int, default=10, help="Max candidate pages to fetch")
    ap.add_argument("--max-per-catalog", type=int, default=3, help="Per-catalog diversity cap in round 1")
    ap.add_argument("--min-total", type=int, default=16, help="Minimum rubric total (out of 25) for ranked output")
    ap.add_argument("--min-content-total", type=int, default=12,
                    help="Minimum content-quality subtotal out of 20 (excludes License; default: 12)")
    ap.add_argument("--gate-url", default=os.environ.get("GATE_URL", ""), help="HTTP gate URL (omit for in-process)")
    ap.add_argument("--gate-token", default=os.environ.get("GATE_API_TOKEN", ""), help="Bearer token for HTTP gate")
    ap.add_argument("--ai-url", default=os.environ.get("AI_URL", "http://127.0.0.1:11434/api/chat"),
                    help="LLM endpoint (/api/chat for Ollama or /v1/chat/completions for vLLM/HPC)")
    ap.add_argument("--ai-model", default=os.environ.get("AI_MODEL", "qwen3.5:9b"), help="Model name")
    ap.add_argument("--ai-key", default=os.environ.get("AI_API_KEY", ""), help="Optional Bearer API key")
    ap.add_argument("--workers", type=int, default=int(os.environ.get("CURATE_WORKERS", "1")),
                    help="Concurrent LLM requests per model (1 for local Ollama; 4-8 for vLLM on HPC)")
    ap.add_argument("--max-tokens", type=int, default=1024,
                    help="Max output tokens for LLM scoring responses (default: 1024)")
    ap.add_argument("--disable-thinking", action="store_true",
                    help="Send chat_template_kwargs.enable_thinking=false on OpenAI-compatible vLLM (for Qwen3.5/Qwen3)")
    ap.add_argument("--compare-models", default="",
                    help="Comma-separated model list to benchmark side-by-side (implies --dry-run)")
    ap.add_argument("--dry-run", action="store_true", help="Do not write scores to evaluations.jsonl")
    ap.add_argument("--skip-evaluated", action="store_true",
                    help="Skip URLs already recorded in evaluations.jsonl (saves GPU time on repeat/expanded runs)")
    ap.add_argument("--fetch-only", action="store_true",
                    help="Stage 1 (login/DTN node with internet): search & fetch via gate, save --bundle, skip AI")
    ap.add_argument("--bundle", default="",
                    help="Output JSON bundle path for --fetch-only (e.g. /scratch/$USER/open-sources/bundle.json)")
    ap.add_argument("--score-bundle", default="",
                    help="Stage 2 (air-gapped GPU node): load a pre-fetched bundle and run AI scoring with zero internet")
    ap.add_argument("--timeout", type=int, default=300, help="LLM HTTP timeout in seconds")
    ap.add_argument("--out-json", default="", help="Optional path to save structured run/comparison JSON")
    args = ap.parse_args()

    if args.fetch_only and args.score_bundle:
        ap.error("Use either --fetch-only or --score-bundle, not both.")
    if args.fetch_only and not args.bundle:
        ap.error("--fetch-only requires --bundle <path> to save fetched pages.")

    models = [m.strip() for m in args.compare_models.split(",") if m.strip()] if args.compare_models else [args.ai_model]
    comparing = len(models) > 1 or bool(args.compare_models)
    dry_run = args.dry_run or comparing

    gate = GateClient(args.gate_url or None, args.gate_token)

    def _norm_url(u: str) -> str:
        p = urllib.parse.urlsplit((u or "").strip())
        return urllib.parse.urlunsplit((p.scheme.lower(), p.netloc.lower(), p.path.rstrip("/") or "/", p.query, ""))

    if args.score_bundle:
        bundle_path = Path(args.score_bundle)
        bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
        query = bundle.get("query") or args.query
        audience = bundle.get("audience") or args.audience
        rubric = bundle.get("rubric") or gate.rubric()
        fetched_pages = bundle.get("fetched_pages") or []
        if args.skip_evaluated:
            already = gate.evaluated_urls()
            before = len(fetched_pages)
            fetched_pages = [p for p in fetched_pages if _norm_url(p.get("url", "")) not in already]
            if before != len(fetched_pages):
                print(f"Skipped {before - len(fetched_pages)} already-evaluated page(s) in bundle", flush=True)
        print(f"Loaded air-gapped bundle: {bundle_path} ({len(fetched_pages)} fetched pages)", flush=True)
        print(f"Query: {query!r} | Audience: {audience!r} | Models: {models} | AI: {args.ai_url} | Workers: {args.workers}", flush=True)
        # Fail fast before spending GPU time if OPEN_SOURCES_DIR doesn't match Stage 1's registry.
        if not dry_run and not args.gate_url and fetched_pages:
            missing_reg = [
                p["url"] for p in fetched_pages
                if not (gate._core.REGISTRY.lookup(p["url"]) or {}).get("fetched")
            ]
            if len(missing_reg) == len(fetched_pages):
                print(
                    f"ERROR: None of the {len(fetched_pages)} bundle URLs are marked fetched in "
                    f"{gate._core.REGISTRY.path}. Set OPEN_SOURCES_DIR to the same shared directory "
                    f"Stage 1 used (or pass --dry-run).",
                    file=sys.stderr,
                )
                return 2
    else:
        query = args.query
        audience = args.audience
        print(f"Query: {query!r} | Audience: {audience!r} | Models: {models}", flush=True)
        print(f"Gate: {args.gate_url or 'in-process (' + os.environ.get('GATE_FETCH_BACKEND', 'firecrawl') + ')'}"
              f"{'' if args.fetch_only else ' | AI: ' + args.ai_url}", flush=True)

        search_res = gate.search(query, args.source, limit=10)
        raw_results = search_res.get("results", [])
        if args.skip_evaluated:
            already = gate.evaluated_urls()
            before = len(raw_results)
            raw_results = [r for r in raw_results if _norm_url(r.get("url", "")) not in already]
            if before != len(raw_results):
                print(f"Skipped {before - len(raw_results)} already-evaluated candidate(s)", flush=True)
        filtered = filter_candidates(raw_results, args.max_items, args.max_per_catalog)
        print(f"Found per catalog: {filtered['found_by_catalog']}", flush=True)
        print(f"Selected ({len(filtered['to_fetch'])}): {filtered['selected_by_catalog']}", flush=True)
        if search_res.get("errors"):
            print(f"Catalog errors: {search_res['errors']}", flush=True)

        rubric = gate.rubric()
        fetched_pages = []
        for item in filtered["to_fetch"]:
            print(f"\nFetching [{item['catalog']}] {item['title']} -> {item['url']}", flush=True)
            res = gate.fetch(item["url"])
            if not res.get("ok"):
                print(f"  Refused/error by gate: {res}", flush=True)
                continue
            fetched_pages.append(res)
            print(f"  Fetched ok (track={res['track']}, license={res.get('license')}, chars={len(res.get('markdown', ''))})", flush=True)

        if args.fetch_only:
            out_path = Path(args.bundle)
            out_path.parent.mkdir(parents=True, exist_ok=True)
            bundle_payload = {
                "query": query,
                "audience": audience,
                "source": args.source,
                "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "rubric": rubric,
                "fetched_pages": fetched_pages,
            }
            out_path.write_text(json.dumps(bundle_payload, indent=2), encoding="utf-8")
            print(f"\nSaved {len(fetched_pages)} license-gated pages to {out_path}", flush=True)
            print(f"Next (on UNCC GPU partition): sbatch hpc/slurm_curate.sh {out_path}", flush=True)
            return 0

    report: list[dict] = [
        {
            "title": page.get("title"),
            "url": page.get("url"),
            "catalog": page.get("catalog"),
            "license": page.get("license"),
            "license_score": page.get("license_score"),
            "models": {},
        }
        for page in fetched_pages
    ]

    # Loop outer-by-model, inner-by-page so Ollama/vLLM loads each model once instead of thrashing.
    io_lock = threading.Lock()
    workers = max(1, int(args.workers))

    def _evaluate_one(model: str, page: dict, entry: dict) -> None:
        title = page.get("title")
        cat = page.get("catalog")
        try:
            rel = check_relevance(
                args.ai_url, model, args.ai_key, query, audience, page,
                args.timeout, max_tokens=args.max_tokens, disable_thinking=args.disable_thinking,
            )
            if not rel["relevant"]:
                with io_lock:
                    print(f"  -> {title} [{cat}]\n     OFF-TOPIC ({rel['seconds']}s): {rel['reason']}", flush=True)
                    entry["models"][model] = {"relevant": False, "reason": rel["reason"], "rel_seconds": rel["seconds"]}
                return
            sc = score_page(
                args.ai_url, model, args.ai_key, rubric, page,
                args.timeout, max_tokens=args.max_tokens, disable_thinking=args.disable_thinking,
            )
            p = sc["payload"]
            with io_lock:
                print(
                    f"  -> {title} [{cat}]\n"
                    f"     ON-TOPIC ({rel['seconds']}s + {sc['seconds']}s) | "
                    f"content={sc['content_total']}/20 total={sc['total']}/25 (acc={p['accuracy']} ped={p['pedagogical_framing']} "
                    f"cur={p['currency']} auth={p['authority']} lic={sc['license']})",
                    flush=True,
                )
                saved = None
                if not dry_run:
                    saved = gate.evaluate(p)
                    if not saved.get("ok"):
                        print(f"     Gate rejected score: {saved}", flush=True)
                entry["models"][model] = {
                    "relevant": True,
                    "reason": rel["reason"],
                    "rel_seconds": rel["seconds"],
                    "score_seconds": sc["seconds"],
                    "content_total": sc["content_total"],
                    "total": sc["total"],
                    "scores": {
                        "accuracy": p["accuracy"],
                        "pedagogical_framing": p["pedagogical_framing"],
                        "currency": p["currency"],
                        "authority": p["authority"],
                        "license": sc["license"],
                    },
                    "description": p["description"],
                    "saved": saved,
                }
        except Exception as exc:
            with io_lock:
                print(f"  -> {title} [{cat}]\n     ERROR: {exc}", flush=True)
                entry["models"][model] = {"error": str(exc)}

    for model in models:
        print(f"\n================ MODEL: {model} (workers={workers}) ================", flush=True)
        if workers == 1:
            for page, entry in zip(fetched_pages, report):
                _evaluate_one(model, page, entry)
        else:
            with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
                futs = [pool.submit(_evaluate_one, model, page, entry) for page, entry in zip(fetched_pages, report)]
                for fut in concurrent.futures.as_completed(futs):
                    fut.result()

    if comparing:
        print("\n================ MODEL COMPARISON SUMMARY ================")
        for entry in report:
            print(f"\n* {entry['title']} [{entry['catalog']}] ({entry['url']})")
            for model in models:
                m = entry["models"].get(model, {})
                if "error" in m:
                    print(f"    {model:16s} ERROR: {m['error']}")
                elif not m.get("relevant"):
                    print(f"    {model:16s} SKIP  ({m.get('rel_seconds', 0):5.1f}s) - {m.get('reason', '')}")
                else:
                    s = m["scores"]
                    t = m.get("rel_seconds", 0) + m.get("score_seconds", 0)
                    print(
                        f"    {model:16s} {m['total']:2d}/25 ({t:5.1f}s) "
                        f"acc={s['accuracy']} ped={s['pedagogical_framing']} "
                        f"cur={s['currency']} auth={s['authority']} lic={s['license']}"
                    )
    elif not dry_run:
        ranked = gate.ranked(args.min_total, limit=20, track="reusable",
                             min_content_total=args.min_content_total, sort_by="content")
        print(f"\nRanked reusable resources (content>={args.min_content_total}/20, total>={args.min_total}/25): {ranked.get('count', 0)}")
        for r in ranked.get("resources", []):
            print(f"  content={r['content_total']:2d}/20  total={r['total']:2d}/25  {r['title']}  ({r['url']})")

    if args.out_json:
        Path(args.out_json).write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(f"\nSaved JSON report to {args.out_json}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
