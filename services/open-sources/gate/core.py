"""open-sources core: search, fetch, score and rank openly licensed resources.

Used by http_server.py (HTTP, for ActivePieces or remote clients) and
hpc/curate_batch.py (headless UNCC Slurm / HPC batch jobs).

Functions:
  open_search(query, source, limit)   search license-aware catalogs
  web_search(query, limit)            search open web via Firecrawl (if enabled)
  open_fetch(url)                     fetch a URL that search returned (Gate 1 + Gate 2)
  record_evaluation(...)              save rubric scores for a fetched resource
  ranked_resources(min_total, limit)  list evaluated resources, best first

Environment (see hpc/.env.example for HPC deployment defaults):
  GATE_FETCH_BACKEND  "firecrawl" (default, uses Firecrawl /v2/scrape) or "direct"
                      (pure-Python HTTPS fetch; useful on HPC nodes without Docker/Firecrawl,
                      while still enforcing Gate 1 pre-fetch and Gate 2 license checks)
  FIRECRAWL_API_URL   self-hosted or remote Firecrawl, default http://localhost:3002
  FIRECRAWL_API_KEY   only if your Firecrawl instance has auth enabled
  OPENALEX_API_KEY    OpenAlex key (free account; raises rate limits)
  CONTACT_EMAIL       put in the User-Agent, as Wikipedia's API etiquette asks
  OPEN_SOURCES_DIR    where policy.json, registry.json, audit.jsonl and evaluations.jsonl live
                      (on HPC, point this to shared project/scratch storage so jobs share state)
"""
from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

from gate import (Policy, Registry, audit, classify_web_page, decide_fetch, decide_store,
                  detect_linked_licenses, detect_page_dates, detect_page_licenses,
                  license_score, mentions_open_license, normalize_license, normalize_url)

HERE = Path(__file__).parent
BASE = Path(os.environ.get("OPEN_SOURCES_DIR", HERE))
POLICY = Policy(BASE / "policy.json")
REGISTRY = Registry(BASE / "registry.json")
AUDIT = BASE / "audit.jsonl"
EVALS = BASE / "evaluations.jsonl"
RUBRIC = (HERE / "rubric.md").read_text(encoding="utf-8")
FIRECRAWL = os.environ.get("FIRECRAWL_API_URL", "http://localhost:3002").rstrip("/")
UA = f"open-sources-gate/0.4 ({os.environ.get('CONTACT_EMAIL', 'no-contact-set')})"
MAX_CHARS = 40_000
MIN_EVIDENCE = 20

INSTRUCTIONS = f"""You find learning resources about AI and may only use these tools to reach the web.

Workflow:
1. open_search to find candidates in the license-aware catalogs. For teaching
   material, search wikiversity, wikibooks and mit_ocw, not only openalex
   (papers) and wikipedia.
2. web_search, if it is enabled, to find candidates on the open web.
3. open_fetch each candidate you want to judge. For a course, also fetch its
   syllabus or lecture pages before scoring; the home page alone is not enough.
4. record_evaluation for every resource you fetched, scoring it with the rubric below.
5. ranked_resources to report the best ones.

Two tracks. open_fetch tells you which one a resource is on:
- "reusable": openly licensed. Its text may be stored, quoted with credit and
  adapted into activities.
- "link_only": no usable license. You may read it to score it, link to it and
  describe it in your own words. Never copy its text, examples or structure
  into anything you produce, and never pass its text on for adaptation. When
  you record it, give a description written entirely in your own words.

Scoring rules:
- Score only from the text open_fetch returned. Never score a resource you have not fetched.
- Each score needs evidence: point to what in the resource supports it.
- If the page does not show who wrote it or their background, say so and score Authority low.
- Use the dates open_fetch returns for Currency. If there are none, say so.
- You cannot verify facts beyond the page. Treat Accuracy as a first-pass judgment.
- License is scored by the gate. Do not score it.

{RUBRIC}"""


TRANSIENT_HTTP = {429, 502, 503, 504}


def _http_json(url: str, body: dict | None = None, headers: dict | None = None,
               timeout: int = 90, retries: int = 2) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, **(headers or {})})
        if data is not None:
            req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as exc:
            if exc.code in TRANSIENT_HTTP and attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            raise
    raise RuntimeError("unreachable")


class _TextExtractor(HTMLParser):
    """Lightweight stdlib HTML-to-text extractor for GATE_FETCH_BACKEND=direct (HPC/no-Docker)."""

    SKIP_TAGS = {"script", "style", "noscript", "svg", "nav", "footer"}
    BLOCK_TAGS = {"p", "div", "section", "article", "li", "tr", "br", "h1", "h2", "h3", "h4", "h5", "h6"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._skip_depth = 0
        self._in_title = False
        self.title_parts: list[str] = []
        self.parts: list[str] = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t in self.SKIP_TAGS:
            self._skip_depth += 1
        elif t == "title":
            self._in_title = True
        elif self._skip_depth == 0 and t in self.BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in self.SKIP_TAGS and self._skip_depth > 0:
            self._skip_depth -= 1
        elif t == "title":
            self._in_title = False
        elif self._skip_depth == 0 and t in self.BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data):
        if self._in_title:
            self.title_parts.append(data)
        if self._skip_depth == 0:
            self.parts.append(data)


def html_to_text(html: str) -> tuple[str, str]:
    """Return (title, cleaned_text) from raw HTML without external dependencies."""
    parser = _TextExtractor()
    try:
        parser.feed(html or "")
    except Exception:
        return "", ""
    title = re.sub(r"\s+", " ", "".join(parser.title_parts)).strip()
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in "".join(parser.parts).splitlines()]
    text = "\n".join(line for line in lines if line)
    return title, text


def _fetch_via_firecrawl(url: str) -> tuple[bool, dict | str]:
    headers = {}
    if os.environ.get("FIRECRAWL_API_KEY"):
        headers["Authorization"] = "Bearer " + os.environ["FIRECRAWL_API_KEY"]
    try:
        resp = _http_json(f"{FIRECRAWL}/v2/scrape",
                          {"url": url, "formats": ["markdown", "rawHtml"], "timeout": 60000}, headers)
    except (urllib.error.URLError, ValueError, TimeoutError) as exc:
        return False, f"Firecrawl request failed: {exc}"
    if not resp.get("success"):
        return False, str(resp.get("error", "scrape failed"))
    return True, resp.get("data", {})


def _is_text_content_type(content_type: str) -> bool:
    ctype = (content_type or "").split(";", 1)[0].strip().lower()
    if not ctype:
        return True
    return ctype.startswith("text/") or ctype in ("application/xhtml+xml", "application/xml")


def _fetch_direct(url: str, timeout: int = 60, retries: int = 1) -> tuple[bool, dict | str]:
    """Pure-Python HTTPS fetch (for HPC nodes without Firecrawl). Gate 1 & Gate 2 still run."""
    last_err = ""
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                ctype = resp.headers.get("Content-Type", "")
                if not _is_text_content_type(ctype):
                    return False, f"direct backend cannot parse non-HTML content ({ctype}); use Firecrawl or an HTML landing page"
                final_url = resp.geturl()
                raw = resp.read(2_000_000).decode("utf-8", "replace")
            title, text = html_to_text(raw)
            return True, {"rawHtml": raw, "markdown": text, "metadata": {"url": final_url, "title": title}}
        except urllib.error.HTTPError as exc:
            last_err = f"direct fetch failed: {exc}"
            if exc.code in TRANSIENT_HTTP and attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            return False, last_err
        except (urllib.error.URLError, ValueError, TimeoutError) as exc:
            last_err = f"direct fetch failed: {exc}"
            if attempt < retries:
                time.sleep(2 * (attempt + 1))
                continue
            return False, last_err
    return False, last_err


def _search_openalex(query: str, limit: int) -> list[dict]:
    licenses = "|".join(sorted(POLICY.accepted))
    params = {
        "search": query,
        "filter": f"best_oa_location.license:{licenses}",
        "per_page": str(limit),
        "select": "id,display_name,publication_year,doi,best_oa_location",
    }
    if os.environ.get("OPENALEX_API_KEY"):
        params["api_key"] = os.environ["OPENALEX_API_KEY"]
    data = _http_json("https://api.openalex.org/works?" + urllib.parse.urlencode(params))
    out = []
    for work in data.get("results", []):
        loc = work.get("best_oa_location") or {}
        lic = normalize_license(loc.get("license"))
        url = loc.get("landing_page_url") or loc.get("pdf_url") or ""
        if url.startswith("http://"):  # OpenAlex lists arXiv pages as http://
            url = "https://" + url[len("http://"):]
        # Default deny: re-check the license locally instead of trusting the filter.
        if not url or not url.startswith("https://") or not POLICY.accepts(lic):
            continue
        out.append({"title": work.get("display_name") or "", "url": url, "license": lic,
                    "year": work.get("publication_year"), "catalog": "openalex"})
    return out


def _search_mediawiki(name: str, query: str, limit: int) -> list[dict]:
    """Wikipedia, Wikiversity, Wikibooks: every page carries the site license."""
    cfg = POLICY.catalogs[name]
    if not POLICY.accepts(cfg["license"]):
        return []
    params = {"action": "query", "list": "search", "srsearch": query,
              "srlimit": str(limit), "format": "json"}
    data = _http_json(f"https://{cfg['host']}/w/api.php?" + urllib.parse.urlencode(params))
    out = []
    for hit in data.get("query", {}).get("search", []):
        title = hit["title"]
        url = f"https://{cfg['host']}/wiki/" + urllib.parse.quote(title.replace(" ", "_"))
        out.append({"title": title, "url": url, "license": normalize_license(cfg["license"]),
                    "year": None, "last_edited": hit.get("timestamp"), "catalog": name})
    return out


def _search_mit_ocw(name: str, query: str, limit: int) -> list[dict]:
    """MIT OpenCourseWare courses, through the MIT Learn search API."""
    cfg = POLICY.catalogs[name]
    if not POLICY.accepts(cfg["license"]):
        return []
    params = {"q": query, "offered_by": "ocw", "limit": str(limit)}
    data = _http_json("https://api.learn.mit.edu/api/v1/learning_resources_search/?"
                      + urllib.parse.urlencode(params), headers={"Accept": "application/json"})
    out = []
    for res in data.get("results", []):
        url = res.get("url") or ""
        # Default deny: keep only items the API marks as CC-licensed, on the OCW site.
        if res.get("license_cc") is not True or not url.startswith(f"https://{cfg['host']}/"):
            continue
        runs = res.get("runs") or []
        year = runs[0].get("year") if runs else None
        people = [i.get("full_name") for r in runs for i in (r.get("instructors") or []) if i.get("full_name")]
        out.append({"title": res.get("title") or "", "url": url,
                    "license": normalize_license(cfg["license"]), "year": year,
                    "last_edited": res.get("last_modified"), "instructors": people[:5],
                    "catalog": name})
    return out


def _run_search(name: str, query: str, limit: int) -> list[dict]:
    kind = POLICY.catalogs[name].get("kind", name)
    if kind == "openalex":
        return _search_openalex(query, limit)
    if kind == "mediawiki":
        return _search_mediawiki(name, query, limit)
    if kind == "mit_ocw":
        return _search_mit_ocw(name, query, limit)
    raise ValueError(f"unknown catalog kind '{kind}'")




def open_search(query: str, source: str = "all", limit: int = 5) -> str:
    """Search openly licensed catalogs.

    source: 'openalex' (research papers), 'wikipedia' (encyclopedia),
    'wikiversity' (lessons), 'wikibooks' (textbooks), 'mit_ocw' (university
    courses), or 'all'. For teaching material prefer wikiversity, wikibooks and
    mit_ocw. Returns JSON results with title, url, license and license_score.
    """
    limit = max(1, min(int(limit), 25))
    # kind "site" entries are confirmed single-license sites with no search of their own
    enabled = [n for n, cfg in POLICY.catalogs.items()
               if cfg.get("enabled") and cfg.get("kind") != "site"]
    names = enabled if source == "all" else [source]
    results, errors = [], []
    for name in names:
        if name not in enabled:
            errors.append(f"{name}: not an enabled catalog")
            continue
        try:
            hits = _run_search(name, query, limit)
        except (urllib.error.URLError, ValueError, KeyError, TimeoutError) as exc:
            errors.append(f"{name}: {exc}")
            continue
        for hit in hits:
            hit["license_score"] = license_score(hit["license"])
            REGISTRY.admit(hit["url"], hit["license"], hit["catalog"], hit["title"], save=False)
            extra = {k: hit[k] for k in ("year", "last_edited", "instructors") if hit.get(k)}
            if extra:
                REGISTRY.update(hit["url"], save=False, **extra)
        results.extend(hits)
    if results:
        REGISTRY.save()
    audit(AUDIT, action="search", query=query, source=source, returned=len(results), errors=errors)
    return json.dumps({"results": results, "errors": errors}, indent=1)


def web_search(query: str, limit: int = 5) -> str:
    """Search the open web through Firecrawl. Results are unverified.

    Each result can be passed to open_fetch, which then reports whether the
    page is "reusable" (openly licensed) or "link_only". Prefer open_search;
    use this for good material the catalogs miss.
    """
    if not POLICY.open_web:
        return json.dumps({"ok": False, "denied": "open web is switched off in the policy"})
    limit = max(1, min(int(limit), 10))
    headers = {}
    if os.environ.get("FIRECRAWL_API_KEY"):
        headers["Authorization"] = "Bearer " + os.environ["FIRECRAWL_API_KEY"]
    try:
        resp = _http_json(f"{FIRECRAWL}/v2/search", {"query": query, "limit": limit}, headers)
    except (urllib.error.URLError, ValueError, TimeoutError) as exc:
        audit(AUDIT, action="web_search", query=query, decision="error", reason=str(exc))
        return json.dumps({"ok": False, "error": f"Firecrawl search failed: {exc}"})
    data = resp.get("data") or {}
    hits = data.get("web", []) if isinstance(data, dict) else data
    results = []
    for hit in hits or []:
        url = (hit or {}).get("url") or ""
        if not url.startswith("https://"):
            continue
        title = hit.get("title") or ""
        site = POLICY.site_catalog(url)
        if site and REGISTRY.lookup(url) is None:   # a page on a single-license catalog site
            REGISTRY.admit(url, site[1]["license"], site[0], title, save=False)
        else:
            REGISTRY.admit_web(url, title, save=False)
        record = REGISTRY.lookup(url)
        results.append({"title": title, "url": url, "snippet": (hit.get("description") or "")[:300],
                        "track": "reusable" if record["catalog"] != "web" else "unverified until fetched"})
    if results:
        REGISTRY.save()
    audit(AUDIT, action="web_search", query=query, returned=len(results))
    return json.dumps({"ok": True, "results": results}, indent=1)


def open_fetch(url: str) -> str:
    """Fetch one page as markdown.

    Works for URLs returned by open_search or web_search, and for other pages
    on the single-license sites (the wikis under /wiki/, MIT OCW under
    /courses/). The result's "track" says how the resource may be used:
    "reusable" or "link_only".
    """
    allowed, reason, record = decide_fetch(url, POLICY, REGISTRY)
    if not allowed:
        audit(AUDIT, action="fetch", url=url, decision="deny", gate="pre-fetch", reason=reason)
        return json.dumps({"ok": False, "denied": reason})

    backend = os.environ.get("GATE_FETCH_BACKEND", "firecrawl").strip().lower()
    if backend == "direct":
        fetched_ok, data_or_err = _fetch_direct(url)
    else:
        fetched_ok, data_or_err = _fetch_via_firecrawl(url)
    if not fetched_ok:
        audit(AUDIT, action="fetch", url=url, decision="error", backend=backend, reason=str(data_or_err))
        return json.dumps({"ok": False, "error": str(data_or_err)})

    data = data_or_err
    html = data.get("rawHtml", "")
    page_licenses = detect_page_licenses(html)
    if record["catalog"] == "web":
        return _finish_web_fetch(url, record, data, html, page_licenses)
    ok, why = decide_store(page_licenses, record["license"], POLICY)
    final_url = (data.get("metadata") or {}).get("url", url)
    audit(AUDIT, action="fetch", url=url, final_url=final_url, decision="allow" if ok else "deny",
          gate="post-fetch", catalog=record["catalog"], catalog_license=record["license"],
          page_licenses=page_licenses, reason=why)
    if not ok:
        return json.dumps({"ok": False, "denied": why})

    # The License score uses the most restrictive license seen, catalog or page.
    seen = [record["license"]] + [lic for lic in page_licenses if lic.startswith("cc")]
    lic_score = min(license_score(lic) for lic in seen)
    dates = detect_page_dates(html)
    if record.get("year"):
        dates["catalog_year"] = record["year"]
    if record.get("last_edited"):
        dates["catalog_last_edited"] = record["last_edited"]
    title = record["title"] or (data.get("metadata") or {}).get("title") or url
    REGISTRY.update(url, fetched=True, license_score=lic_score, dates=dates, title=title,
                    track="reusable")
    return json.dumps({
        "ok": True, "track": "reusable", "url": url, "final_url": final_url, "title": title,
        "instructors": record.get("instructors", []),
        "license": record["license"], "license_score": lic_score, "catalog": record["catalog"],
        "page_licenses": page_licenses, "dates": dates,
        "markdown": (data.get("markdown") or "")[:MAX_CHARS],
    }, indent=1)


def _finish_web_fetch(url: str, record: dict, data: dict, html: str, declared: list[str]) -> str:
    """Open-web page: sort it into a track from what the page itself declares."""
    verdict = classify_web_page(declared, detect_linked_licenses(html), POLICY,
                                mentions_open_license(html))
    final_url = (data.get("metadata") or {}).get("url", url)
    dates = detect_page_dates(html)
    title = record["title"] or (data.get("metadata") or {}).get("title") or url
    audit(AUDIT, action="fetch", url=url, final_url=final_url, decision="allow", gate="post-fetch",
          catalog="web", track=verdict["track"], page_licenses=declared, reason=verdict["basis"])
    REGISTRY.update(url, fetched=True, title=title, dates=dates, track=verdict["track"],
                    license=verdict["license"], license_score=verdict["license_score"],
                    license_basis=verdict["basis"], needs_human_check=verdict["needs_human_check"])
    out = {"ok": True, "track": verdict["track"], "url": url, "final_url": final_url, "title": title,
           "license": verdict["license"], "license_score": verdict["license_score"],
           "license_basis": verdict["basis"], "needs_human_check": verdict["needs_human_check"],
           "catalog": "web", "page_licenses": declared, "dates": dates,
           "markdown": (data.get("markdown") or "")[:MAX_CHARS]}
    if verdict["track"] == "link_only":
        out["rule"] = ("Read this only to score it. Do not copy or adapt its text. "
                       "Record a description in your own words.")
    return json.dumps(out, indent=1)


CONTENT_KEYS = ("accuracy", "pedagogical_framing", "currency", "authority")


def content_total_of(row: dict) -> int:
    """Rubric content-quality subtotal out of 20 (excludes License so CC pages don't get a +4 boost)."""
    if "content_total" in row and row["content_total"] is not None:
        return int(row["content_total"])
    scores = row.get("scores") or {}
    return sum(int(scores.get(k, 0)) for k in CONTENT_KEYS)


def _load_evals() -> dict[str, dict]:
    latest: dict[str, dict] = {}
    if EVALS.exists():
        for line in EVALS.read_text(encoding="utf-8").splitlines():
            if line.strip():
                row = json.loads(line)
                latest[row["url"]] = row
    return latest


def record_evaluation(url: str,
                      accuracy: int, accuracy_evidence: str,
                      pedagogical_framing: int, pedagogical_framing_evidence: str,
                      currency: int, currency_evidence: str,
                      authority: int, authority_evidence: str,
                      description: str = "") -> str:
    """Save rubric scores (1-5) for a resource you fetched with open_fetch.

    Give evidence from the fetched text for each score. License is added by the
    gate. Also stores content_total (out of 20, excluding License) so resources
    can be compared purely on content quality without a +4 license skew.
    """
    record = REGISTRY.lookup(url)
    if not record or not record.get("fetched"):
        return json.dumps({"ok": False, "error": "fetch this URL with open_fetch before scoring it"})
    scores = {"accuracy": accuracy, "pedagogical_framing": pedagogical_framing,
              "currency": currency, "authority": authority}
    evidence = {"accuracy": accuracy_evidence, "pedagogical_framing": pedagogical_framing_evidence,
                "currency": currency_evidence, "authority": authority_evidence}
    problems = []
    for name, value in scores.items():
        if not isinstance(value, int) or isinstance(value, bool) or not 1 <= value <= 5:
            problems.append(f"{name} must be a whole number from 1 to 5")
        if len((evidence[name] or "").strip()) < MIN_EVIDENCE:
            problems.append(f"{name}_evidence is missing or too short")
    track = record.get("track", "reusable")
    description = (description or "").strip()
    if track == "link_only" and len(description) < 40:
        problems.append("description is required for a link_only resource: "
                        "two or three sentences in your own words")
    if problems:
        return json.dumps({"ok": False, "error": problems})

    content_total = sum(scores[k] for k in CONTENT_KEYS)
    scores["license"] = record["license_score"]
    uses = ({"link": True, "store_copy": True, "adapt": True} if track == "reusable"
            else {"link": True, "store_copy": False, "adapt": False})
    row = {"url": normalize_url(url), "title": record["title"], "catalog": record["catalog"],
           "track": track, "allowed_uses": uses, "description": description,
           "license": record["license"], "license_basis": record.get("license_basis", "catalog"),
           "needs_human_check": record.get("needs_human_check", False),
           "credit": {"title": record["title"], "source": normalize_url(url),
                      "license": record["license"], "authors": record.get("instructors", [])},
           "dates": record.get("dates", {}),
           "scores": scores, "content_total": content_total, "max_content_total": 20,
           "total": sum(scores.values()), "max_total": 25,
           "lowest": min(scores, key=scores.get), "evidence": evidence}
    audit(EVALS, **row)
    return json.dumps({"ok": True, "track": track, "content_total": content_total,
                       "total": row["total"], "scores": scores})


def ranked_resources(min_total: int = 0, limit: int = 20, track: str = "all",
                     min_content_total: int = 0, sort_by: str = "content") -> str:
    """List evaluated resources, ranked by content quality or full 25-point total.

    track: 'reusable' (may be stored and adapted; use this when the list feeds
    activity generation), 'link_only' (link and describe only), or 'all'.
    min_content_total: minimum content-quality subtotal out of 20 (excludes License).
    sort_by: 'content' (default — ranks by content_total/20 first so CC license
    doesn't outrank stronger content) or 'total' (ranks by full 25-point total).
    """
    if track not in ("all", "reusable", "link_only"):
        return json.dumps({"ok": False, "error": "track must be all, reusable or link_only"})
    if sort_by not in ("content", "total"):
        return json.dumps({"ok": False, "error": "sort_by must be content or total"})
    rows = [r for r in _load_evals().values()
            if r["total"] >= int(min_total)
            and content_total_of(r) >= int(min_content_total)
            and (track == "all" or r.get("track", "reusable") == track)]
    if sort_by == "content":
        rows.sort(key=lambda r: (-content_total_of(r), -r["total"], -min(r["scores"].values())))
    else:
        rows.sort(key=lambda r: (-r["total"], -content_total_of(r), -min(r["scores"].values())))
    out = [{"title": r["title"], "url": r["url"], "track": r.get("track", "reusable"),
            "allowed_uses": r.get("allowed_uses"),
            "content_total": content_total_of(r), "max_content_total": 20,
            "total": r["total"], "max_total": 25, "scores": r["scores"],
            "lowest": r["lowest"], "license": r["license"],
            "needs_human_check": r.get("needs_human_check", False),
            "description": r.get("description", ""), "credit": r.get("credit")}
           for r in rows[:max(1, int(limit))]]
    return json.dumps({"count": len(rows), "sort_by": sort_by, "resources": out}, indent=1)
