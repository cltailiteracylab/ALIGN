"""Policy logic for the open-sources gate. No network access in this file.

Rule: a URL may be fetched only if a catalog search returned it together with
an accepted license. Everything else is denied.
"""
from __future__ import annotations

import json
import os
import re
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

CC_PATH = re.compile(r"creativecommons\.org/(licenses|publicdomain)/([a-z\-]+)", re.I)
VERSION_TAIL = re.compile(r"[-\s]+v?\d+(\.\d+)*([-\s]*(international|unported|generic|intl))?$", re.I)


# Rubric "License" row, mapped to licenses a machine can recognise.
# Score 2 (narrow custom terms) cannot be detected automatically, so anything
# unrecognised scores 1.
LICENSE_SCORES = {
    "cc0": 5, "public-domain": 5, "cc-by": 5, "cc-by-sa": 5,
    "cc-by-nc": 4, "cc-by-nc-sa": 4,
    "cc-by-nd": 3, "cc-by-nc-nd": 3,
}


def license_score(value: str | None) -> int:
    return LICENSE_SCORES.get(normalize_license(value) or "", 1)


def normalize_license(value: str | None) -> str | None:
    """Map a license string or URL to a short id such as 'cc-by-sa'.

    Unknown text is returned cleaned up, so it never matches an accepted id.
    """
    if not value:
        return None
    text = value.strip().lower()
    if not text:
        return None
    match = CC_PATH.search(text)
    if match:
        kind, code = match.group(1).lower(), match.group(2).lower()
        if kind == "publicdomain":
            return "cc0" if code == "zero" else "public-domain"
        return "cc-" + code
    text = VERSION_TAIL.sub("", text)
    text = re.sub(r"[\s_]+", "-", text).strip("-")
    if text in ("cc0", "cc-zero", "cc-0"):
        return "cc0"
    if text in ("public-domain", "publicdomain", "pd", "pdm"):
        return "public-domain"
    if text.startswith("ccby"):
        text = "cc-by" + text[4:]
    return text or None


class _LicenseParser(HTMLParser):
    """Collects licenses a page declares in machine-readable form."""

    META_NAMES = {"dc.rights", "dcterms.license", "dcterms.rights", "citation_license", "license"}
    PUBLISHED = {"article:published_time", "citation_publication_date", "citation_online_date",
                 "dc.date", "dcterms.issued", "date"}
    MODIFIED = {"article:modified_time", "dcterms.modified", "last-modified", "og:updated_time"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.found: list[str] = []
        self.linked: list[str] = []
        self.dates: dict[str, str] = {}
        self._in_jsonld = False
        self._jsonld: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag in ("a", "link") and "license" in a.get("rel", "").lower().split():
            self.found.append(a.get("href", ""))
        elif tag == "a" and CC_PATH.search(a.get("href", "")):
            self.linked.append(a.get("href", ""))
        elif tag == "meta":
            name = (a.get("name") or a.get("property") or "").lower()
            if name in self.META_NAMES:
                self.found.append(a.get("content", ""))
            elif name in self.PUBLISHED and a.get("content"):
                self.dates.setdefault("published", a["content"])
            elif name in self.MODIFIED and a.get("content"):
                self.dates.setdefault("modified", a["content"])
        elif tag == "script" and a.get("type", "").lower() == "application/ld+json":
            self._in_jsonld = True
            self._jsonld = []

    def handle_data(self, data):
        if self._in_jsonld:
            self._jsonld.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self._in_jsonld:
            self._in_jsonld = False
            try:
                self._walk(json.loads("".join(self._jsonld)))
            except ValueError:
                pass

    def _walk(self, node):
        if isinstance(node, dict):
            for key, val in node.items():
                if key == "license":
                    if isinstance(val, str):
                        self.found.append(val)
                    elif isinstance(val, dict):
                        self.found.append(str(val.get("url") or val.get("@id") or ""))
                elif key == "datePublished" and isinstance(val, str):
                    self.dates.setdefault("published", val)
                elif key == "dateModified" and isinstance(val, str):
                    self.dates.setdefault("modified", val)
                else:
                    self._walk(val)
        elif isinstance(node, list):
            for item in node:
                self._walk(item)


def detect_page_licenses(html: str) -> list[str]:
    """Return normalized license ids the page declares, in order, de-duplicated."""
    parser = _LicenseParser()
    try:
        parser.feed(html or "")
    except Exception:
        return []
    out: list[str] = []
    for raw in parser.found:
        lic = normalize_license(raw)
        if lic and lic not in out:
            out.append(lic)
    return out


def detect_linked_licenses(html: str) -> list[str]:
    """Creative Commons licenses the page merely links to, without declaring one.

    A plain link is weak evidence: it may describe the page, one image, or
    someone else's work. It is reported for a person to check and never grants
    reuse on its own.
    """
    parser = _LicenseParser()
    try:
        parser.feed(html or "")
    except Exception:
        return []
    out: list[str] = []
    for raw in parser.linked:
        lic = normalize_license(raw)
        if lic and lic not in out:
            out.append(lic)
    return out


LICENSE_MENTION = re.compile(r"creative\s+commons|\bCC[ -]BY\b|\bCC0\b|public\s+domain", re.I)


def mentions_open_license(html: str) -> bool:
    """True when the page text talks about an open license without declaring one."""
    text = re.sub(r"<(script|style)\b.*?</\1>", " ", html or "", flags=re.S | re.I)
    return bool(LICENSE_MENTION.search(re.sub(r"<[^>]+>", " ", text)))


def detect_page_dates(html: str) -> dict[str, str]:
    """Return {'published': ..., 'modified': ...} when the page declares them."""
    parser = _LicenseParser()
    try:
        parser.feed(html or "")
    except Exception:
        return {}
    return dict(parser.dates)


def normalize_url(url: str) -> str:
    parts = urlsplit(url.strip())
    path = parts.path.rstrip("/") or "/"
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), path, parts.query, ""))


class Policy:
    def __init__(self, path: str | Path):
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        self.min_license_score = int(data.get("min_license_score", 5))
        self.accepted = {k for k, v in LICENSE_SCORES.items() if v >= self.min_license_score}
        self.require_page_license = bool(data.get("require_page_license", False))
        self.catalogs = data.get("catalogs", {})
        self.open_web = bool(data.get("open_web", {}).get("enabled", False))

    def site_catalog(self, url: str) -> tuple[str, dict] | None:
        """The enabled whole-site catalog this URL belongs to, if any.

        A whole-site catalog is a site that publishes everything under one
        license (a wiki, MIT OpenCourseWare), so any page under its path prefix
        may be fetched, not only pages a search returned.
        """
        parts = urlsplit(url)
        for name, cfg in self.catalogs.items():
            if (cfg.get("enabled") and cfg.get("whole_site") and cfg.get("host")
                    and parts.netloc.lower() == cfg["host"].lower()
                    and parts.path.startswith(cfg.get("path_prefix", "/"))
                    and self.accepts(cfg.get("license"))):
                return name, cfg
        return None

    def accepts(self, license_id: str | None) -> bool:
        return license_score(license_id) >= max(self.min_license_score, 2)


class Registry:
    """URLs a catalog returned with an accepted license. Persisted as JSON."""

    def __init__(self, path: str | Path):
        self.path = Path(path)
        self.items: dict[str, dict] = {}
        if self.path.exists():
            self.items = json.loads(self.path.read_text(encoding="utf-8"))

    def admit(self, url: str, license_id: str, catalog: str, title: str = "", save: bool = True) -> None:
        record = self.items.setdefault(normalize_url(url), {"admitted_at": int(time.time())})
        record.update({"license": normalize_license(license_id), "catalog": catalog, "title": title})
        if save:
            self.save()

    def admit_web(self, url: str, title: str = "", save: bool = True) -> None:
        """Record an open-web search result. Never downgrades a catalog record."""
        key = normalize_url(url)
        if key in self.items and self.items[key].get("catalog") != "web":
            return
        record = self.items.setdefault(key, {"admitted_at": int(time.time())})
        record.update({"license": None, "catalog": "web", "title": title})
        if save:
            self.save()

    def update(self, url: str, save: bool = True, **fields) -> None:
        self.items[normalize_url(url)].update(fields)
        if save:
            self.save()

    def save(self) -> None:
        """Atomically persist registry.json (safe on HPC Lustre/GPFS and against SIGKILL)."""
        tmp = self.path.with_name(f".{self.path.name}.{os.getpid()}.tmp")
        tmp.write_text(json.dumps(self.items, indent=1), encoding="utf-8")
        os.replace(tmp, self.path)

    _save = save

    def lookup(self, url: str) -> dict | None:
        return self.items.get(normalize_url(url))


def decide_fetch(url: str, policy: Policy, registry: Registry) -> tuple[bool, str, dict | None]:
    """Gate 1, before any request leaves: is this URL allowed to be fetched?"""
    parts = urlsplit(url)
    if parts.scheme != "https":
        return False, "only https URLs are allowed", None
    record = registry.lookup(url)
    if record is None:
        site = policy.site_catalog(url)
        if site is None:
            return False, "URL was not returned by a catalog search or a web search", None
        registry.admit(url, site[1]["license"], site[0], "")
        record = registry.lookup(url)
    if record.get("catalog") == "web":
        if not policy.open_web:
            return False, "open web is switched off in the policy", record
        return True, "open web result; its license is checked after the fetch", record
    if not policy.accepts(record["license"]):
        return False, f"catalog license '{record['license']}' is not accepted by the policy", record
    return True, "admitted by catalog", record


def classify_web_page(declared: list[str], linked: list[str], policy: Policy,
                      mentioned: bool = False) -> dict:
    """Sort an open-web page into a reuse track from the license it declares.

    reusable   a machine-readable declaration, and every declared CC license
               meets the policy threshold: may be stored and adapted.
    link_only  anything else: may be linked to and described in your own
               words, never copied or adapted.
    """
    cc = [lic for lic in declared if lic in LICENSE_SCORES]
    if cc:
        score = min(LICENSE_SCORES[lic] for lic in cc)
        strictest = min(cc, key=lambda lic: LICENSE_SCORES[lic])
        if score >= max(policy.min_license_score, 2):
            return {"track": "reusable", "license": strictest, "license_score": score,
                    "basis": "declared on the page", "needs_human_check": False}
        return {"track": "link_only", "license": strictest, "license_score": score,
                "basis": "declared on the page, below the policy threshold", "needs_human_check": False}
    if linked:
        return {"track": "link_only", "license": None, "license_score": 1,
                "basis": "page links to " + ", ".join(linked) + " but does not declare it",
                "needs_human_check": True}
    if mentioned:
        return {"track": "link_only", "license": None, "license_score": 1,
                "basis": "page text mentions an open license but does not declare one",
                "needs_human_check": True}
    return {"track": "link_only", "license": None, "license_score": 1,
            "basis": "no license found on the page", "needs_human_check": False}


def decide_store(page_licenses: list[str], catalog_license: str, policy: Policy) -> tuple[bool, str]:
    """Gate 2, after the fetch: may the content be handed to the agent?"""
    rejected = [lic for lic in page_licenses if lic.startswith("cc-") and not policy.accepts(lic)]
    if rejected:
        return False, f"page declares a license outside the policy: {', '.join(rejected)}"
    if policy.require_page_license and not any(policy.accepts(lic) for lic in page_licenses):
        return False, "page declares no accepted license and require_page_license is on"
    return True, f"catalog license {catalog_license}; page declares {page_licenses or 'nothing'}"


def audit(path: str | Path, **fields) -> None:
    fields["ts"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    with open(path, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(fields) + "\n")
