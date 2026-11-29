#!/usr/bin/env python3
"""Stage 3 (server-side / UNCC login node): Export curated open-sources materials to ALIGN Supabase.

Matches the shared ALIGN Supabase architecture (https://github.com/cltailiteracylab/ALIGN)
WITHOUT modifying the database schema and WITHOUT ever making the Storage bucket public:
  1. Reads scored evaluations from OPEN_SOURCES_DIR/evaluations.jsonl (plus optional Stage-1
     bundle JSON so fetched markdown of `reusable` resources can be uploaded to Storage).
  2. Enforces the open-sources license gate:
       - Only `reusable` items (allowed_uses.store_copy == true) are uploaded to the private
         `materials` Storage bucket at `<prefix>/<resource-id>/<slug>.md` (matching ALIGN's
         `materials/<owner>/<resource-id>/<file>` convention, with CC credit frontmatter).
       - `link_only` items are skipped by default and NEVER uploaded to Storage.
  3. Inserts metadata rows into ALIGN's `public.materials` table populating all 18 columns:
       title, description, topic, resource_type, discipline, intended_audience,
       difficulty, author, source_name, source_url, license, tags,
       storage_path, mime_type, file_size, version, status, metadata (rubric scores/evidence).
     Defaults to `status="under_review"` (protected by RLS; only `published` is frontend-visible).

IMPORTANT ALIGN ACCESS & SECURITY RULES:
  - Run ONLY server-side (UNCC login node / backend admin job) — NEVER in frontend code.
  - Never commit hpc/.env, .env.local, service-role keys, or PostgreSQL passwords to GitHub.
  - Never make the `materials` Storage bucket public (frontend uses signed URLs).
  - Never alter the shared schema directly; verify exact SQL column names in `ALIGN/supabase/`
    migrations and test with `--dry-run` before your first live upload!

Zero third-party pip dependencies (Python 3.10+ stdlib only).

Usage:
  # 1) Preview exact Storage paths & `materials` table rows (NO network calls):
  python3 hpc/export_supabase.py --bundle /scratch/$USER/open-sources/bundles/<bundle>.json --dry-run

  # 2) Upload passing reusable resources (>= 16/25) as status="under_review":
  python3 hpc/export_supabase.py --bundle /scratch/$USER/open-sources/bundles/<bundle>.json
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GATE_DIR = ROOT / "gate"

VALID_STATUSES = ("draft", "under_review", "published", "archived")

CATALOG_RESOURCE_TYPE = {
    "wikiversity": "lesson",
    "mit_ocw": "course",
    "wikibooks": "textbook",
    "wikipedia": "reference",
    "openalex": "paper",
    "web": "article",
}

CATALOG_SOURCE_NAME = {
    "wikiversity": "Wikiversity",
    "mit_ocw": "MIT OpenCourseWare",
    "wikibooks": "Wikibooks",
    "wikipedia": "Wikipedia",
    "openalex": "OpenAlex",
    "web": "Open Web",
}


def load_dotenv(path: Path) -> None:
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


def slugify(text: str, max_len: int = 60) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return (slug[:max_len].strip("-")) or "resource"


def content_total_of(row: dict) -> int:
    if "content_total" in row and row["content_total"] is not None:
        return int(row["content_total"])
    scores = row.get("scores") or {}
    return sum(int(scores.get(k, 0)) for k in ("accuracy", "pedagogical_framing", "currency", "authority"))


def load_latest_evaluations(evals_path: Path) -> list[dict]:
    """Read evaluations.jsonl keeping the latest record per normalized URL (sorted by content_total/20 first)."""
    latest: dict[str, dict] = {}
    if not evals_path.exists():
        return []
    for line in evals_path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            row = json.loads(line)
            latest[row["url"]] = row
    rows = list(latest.values())
    rows.sort(key=lambda r: (-content_total_of(r), -int(r.get("total", 0)), r.get("title", "")))
    return rows


def build_storage_path(row: dict, prefix: str = "open-sources") -> str:
    """Deterministic path inside the private `materials` Storage bucket.

    Matches ALIGN's convention:
      Bucket:       materials
      Storage path: <prefix>/<resource-id>/<slug>.md
      Full object:  materials/<prefix>/<resource-id>/<slug>.md
    """
    resource_id = hashlib.sha256(row["url"].encode("utf-8")).hexdigest()[:12]
    title_slug = slugify(row.get("title", ""), 50)
    return f"{prefix.strip('/')}/{resource_id}/{title_slug}.md"


def build_storage_markdown(row: dict, raw_markdown: str, topic: str, audience: str) -> bytes:
    """Prepend machine-readable CC attribution + rubric provenance for RAG/1a consumers."""
    credit = row.get("credit") or {}
    authors = ", ".join(credit.get("authors") or []) or "Community / see source"
    scores = row.get("scores") or {}
    header = (
        "---\n"
        f"title: {json.dumps(row.get('title', ''))}\n"
        f"source_url: {json.dumps(row.get('url', ''))}\n"
        f"catalog: {json.dumps(row.get('catalog', ''))}\n"
        f"license: {json.dumps(row.get('license', ''))}\n"
        f"authors: {json.dumps(authors)}\n"
        f"topic: {json.dumps(topic)}\n"
        f"audience: {json.dumps(audience)}\n"
        f"rubric_total: {row.get('total', 0)}\n"
        f"rubric_scores: {json.dumps(scores)}\n"
        "---\n\n"
    )
    return (header + (raw_markdown or "")).encode("utf-8")


def build_material_row(
    row: dict,
    topic: str,
    audience: str,
    storage_path: str | None,
    file_size: int | None = None,
    mime_type: str | None = None,
    discipline: str = "AI Literacy",
    difficulty: str = "introductory",
    version: str = "1.0",
    status: str = "under_review",
) -> dict:
    """Map an open-sources evaluation record to ALIGN's `public.materials` table columns.

    Verified column-for-column against `cltailiteracylab/ALIGN`:
      supabase/migrations/20261108023735_remote_schema.sql
      supabase/migrations/20261108024117_create_materials_bucket.sql
    """
    if status not in VALID_STATUSES:
        raise ValueError(f"status must be one of {VALID_STATUSES}, got {status!r}")

    credit = row.get("credit") or {}
    authors = credit.get("authors") or []
    author_str = ", ".join(authors) if authors else None
    catalog = row.get("catalog") or "web"
    resource_type = CATALOG_RESOURCE_TYPE.get(catalog, "article")
    source_name = CATALOG_SOURCE_NAME.get(catalog, catalog)

    tags = sorted({
        t for t in [
            slugify(topic, 40),
            catalog,
            row.get("track") or "reusable",
            f"rubric-{row.get('total', 0)}-of-25",
        ] if t
    })

    # Hard license guardrail: link_only resources must NEVER store a file copy.
    allowed_uses = row.get("allowed_uses") or {}
    if not allowed_uses.get("store_copy", False):
        storage_path = None
        mime_type = None
        file_size = None

    # Rich provenance & rubric breakdown stored in ALIGN's `Additional JSON metadata` column.
    extra_metadata = {
        "pipeline": "open-sources-gate",
        "catalog": catalog,
        "track": row.get("track", "reusable"),
        "allowed_uses": allowed_uses,
        "license_basis": row.get("license_basis", "catalog"),
        "needs_human_check": bool(row.get("needs_human_check", False)),
        "credit": credit,
        "dates": row.get("dates") or {},
        "rubric": {
            "content_total": content_total_of(row),
            "max_content_total": 20,
            "total": row.get("total"),
            "max_total": row.get("max_total", 25),
            "lowest": row.get("lowest"),
            "scores": row.get("scores") or {},
            "evidence": row.get("evidence") or {},
        },
    }

    return {
        "title": row.get("title") or row["url"],
        "description": row.get("description") or "",
        "topic": topic,
        "resource_type": resource_type,
        "discipline": discipline,
        "intended_audience": audience,
        "difficulty": difficulty,
        "author": author_str,
        "source_name": source_name,
        "source_url": row["url"],
        "license": row.get("license") or "link-only",
        "tags": tags,
        "storage_path": storage_path,
        "mime_type": mime_type if storage_path else None,
        "file_size": file_size if storage_path else None,
        "version": version,
        "status": status,                # draft / under_review / published / archived
        "metadata": extra_metadata,      # Additional JSON metadata (rubric + attribution)
    }


def _supabase_headers(api_key: str, extra: dict[str, str] | None = None) -> dict[str, str]:
    """Build headers supporting both legacy JWT keys (eyJ...) and new sb_publishable_/sb_secret_ keys."""
    headers = {"apikey": api_key}
    if api_key.count(".") == 2:
        headers["Authorization"] = f"Bearer {api_key}"
    if extra:
        headers.update(extra)
    return headers


def upload_to_storage(supabase_url: str, service_key: str, bucket: str,
                      storage_path: str, content: bytes, mime_type: str = "text/markdown") -> None:
    """Upload markdown bytes to the existing PRIVATE Supabase Storage bucket (upsert)."""
    encoded_path = "/".join(urllib.parse.quote(part, safe="") for part in storage_path.split("/"))
    url = f"{supabase_url.rstrip('/')}/storage/v1/object/{urllib.parse.quote(bucket, safe='')}/{encoded_path}"
    req = urllib.request.Request(
        url,
        data=content,
        method="POST",
        headers=_supabase_headers(service_key, {
            "Content-Type": f"{mime_type}; charset=utf-8",
            "x-upsert": "true",
        }),
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            resp.read()
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")[:400]
        raise RuntimeError(f"Storage upload failed ({exc.code}) for {storage_path}: {body}") from exc


def find_existing_material(supabase_url: str, service_key: str, table: str, source_url: str) -> dict | None:
    """Return existing row {id, status} matching source_url, or None if not yet in `materials`."""
    qs = urllib.parse.urlencode({"source_url": f"eq.{source_url}", "select": "id,status", "limit": "1"})
    url = f"{supabase_url.rstrip('/')}/rest/v1/{urllib.parse.quote(table, safe='')}?{qs}"
    req = urllib.request.Request(url, headers=_supabase_headers(service_key))
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            rows = json.loads(resp.read().decode("utf-8", "replace"))
            return rows[0] if rows else None
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")[:400]
        raise RuntimeError(f"Lookup failed ({exc.code}) on {table}: {body}") from exc


def insert_material_row(supabase_url: str, service_key: str, table: str, payload: dict) -> dict:
    """Insert one metadata row into ALIGN's `materials` table via PostgREST."""
    url = f"{supabase_url.rstrip('/')}/rest/v1/{urllib.parse.quote(table, safe='')}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers=_supabase_headers(service_key, {
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }),
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            text = resp.read().decode("utf-8", "replace")
            return json.loads(text) if text.strip() else {}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")[:400]
        raise RuntimeError(f"Table insert failed ({exc.code}) on {table}: {body}") from exc


def update_material_row(supabase_url: str, service_key: str, table: str, row_id: str, payload: dict) -> dict:
    """Update an existing row in ALIGN's `materials` table by id (preserves current status)."""
    qs = urllib.parse.urlencode({"id": f"eq.{row_id}"})
    url = f"{supabase_url.rstrip('/')}/rest/v1/{urllib.parse.quote(table, safe='')}?{qs}"
    # Preserve status on update so a re-run never unpublishes an already-published item.
    patch_body = {k: v for k, v in payload.items() if k != "status"}
    req = urllib.request.Request(
        url,
        data=json.dumps(patch_body).encode("utf-8"),
        method="PATCH",
        headers=_supabase_headers(service_key, {
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }),
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            text = resp.read().decode("utf-8", "replace")
            return json.loads(text) if text.strip() else {}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")[:400]
        raise RuntimeError(f"Table update failed ({exc.code}) on {table} id={row_id}: {body}") from exc


def main() -> int:
    load_dotenv(ROOT / "hpc" / ".env")

    ap = argparse.ArgumentParser(description="Export verified open-sources evaluations to ALIGN Supabase")
    ap.add_argument("--evals", default="", help="Path to evaluations.jsonl (default: OPEN_SOURCES_DIR/evaluations.jsonl)")
    ap.add_argument("--bundle", default="",
                    help="Optional Stage-1 bundle JSON (provides fetched markdown to upload for reusable items)")
    ap.add_argument("--topic", default="", help="Topic label (defaults to bundle query or 'AI literacy')")
    ap.add_argument("--audience", default="", help="Intended audience (defaults to bundle audience or 'first-year undergraduates')")
    ap.add_argument("--discipline", default="AI Literacy", help="Discipline field (default: 'AI Literacy')")
    ap.add_argument("--difficulty", default="introductory", help="Difficulty/level field (default: 'introductory')")
    ap.add_argument("--version", default="1.0", help="Version string (default: '1.0')")
    ap.add_argument("--min-total", type=int, default=16, help="Minimum rubric total out of 25 (default: 16)")
    ap.add_argument("--min-content-total", type=int, default=12,
                    help="Minimum content-quality subtotal out of 20, excluding License (default: 12)")
    ap.add_argument("--include-link-only", action="store_true",
                    help="Also export link_only metadata rows (NEVER uploaded to Storage bucket)")
    ap.add_argument("--status", default=os.environ.get("SUPABASE_DEFAULT_STATUS", "under_review"),
                    choices=VALID_STATUSES,
                    help="Initial `materials.status` value (default: under_review; protected by RLS)")
    ap.add_argument("--bucket", default=os.environ.get("SUPABASE_STORAGE_BUCKET", "materials"),
                    help="Existing private Supabase Storage bucket name (default: materials)")
    ap.add_argument("--table", default=os.environ.get("SUPABASE_MATERIALS_TABLE", "materials"),
                    help="Existing Supabase metadata table name (default: materials)")
    ap.add_argument("--storage-prefix", default="open-sources",
                    help="Top folder inside private `materials` bucket (default: open-sources)")
    ap.add_argument("--supabase-url", default=os.environ.get("SUPABASE_URL", ""),
                    help="ALIGN Supabase project URL (or set SUPABASE_URL in hpc/.env)")
    ap.add_argument("--publishable-key", default=os.environ.get("SUPABASE_PUBLISHABLE_KEY", ""),
                    help="Read-only ALIGN Supabase publishable key (used only with --check)")
    ap.add_argument("--service-key", default=os.environ.get("SUPABASE_SERVICE_ROLE_KEY", ""),
                    help="Server-side Supabase service-role/secret key (NEVER use in frontend)")
    ap.add_argument("--update-existing", action="store_true",
                    help="If source_url already exists in `materials`, PATCH metadata instead of skipping (keeps status)")
    ap.add_argument("--check", action="store_true",
                    help="Read-only connectivity check: query up to 5 rows from `materials` and exit")
    ap.add_argument("--dry-run", action="store_true",
                    help="Preview storage paths and table rows without making any Supabase requests")
    args = ap.parse_args()

    if args.check:
        key = args.publishable_key or args.service_key
        if not args.supabase_url or not key:
            print("ERROR: Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_SERVICE_ROLE_KEY) in hpc/.env.",
                  file=sys.stderr)
            return 2
        url = f"{args.supabase_url.rstrip('/')}/rest/v1/{urllib.parse.quote(args.table, safe='')}?select=*&limit=5"
        req = urllib.request.Request(url, headers=_supabase_headers(key))
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                rows = json.loads(resp.read().decode("utf-8", "replace"))
                print(f"Supabase read-only check OK (HTTP {resp.status}, {len(rows)} row(s) visible):")
                print(json.dumps(rows, indent=2))
                return 0
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", "replace")[:400]
            print(f"Supabase check failed (HTTP {exc.code}): {body}", file=sys.stderr)
            return 1
        except urllib.error.URLError as exc:
            print(f"Supabase check failed (network/DNS error): {exc.reason}", file=sys.stderr)
            return 1

    base_dir = Path(os.environ.get("OPEN_SOURCES_DIR", GATE_DIR))
    evals_path = Path(args.evals) if args.evals else (base_dir / "evaluations.jsonl")

    bundle_pages: dict[str, dict] = {}
    bundle_topic = ""
    bundle_audience = ""
    if args.bundle:
        bundle = json.loads(Path(args.bundle).read_text(encoding="utf-8"))
        bundle_topic = bundle.get("query") or ""
        bundle_audience = bundle.get("audience") or ""
        for p in bundle.get("fetched_pages") or []:
            if p.get("url"):
                bundle_pages[p["url"]] = p

    topic = args.topic or bundle_topic or "AI literacy"
    audience = args.audience or bundle_audience or "first-year undergraduates"

    rows = load_latest_evaluations(evals_path)
    eligible = []
    for r in rows:
        if int(r.get("total", 0)) < args.min_total:
            continue
        if content_total_of(r) < args.min_content_total:
            continue
        track = r.get("track", "reusable")
        if track != "reusable" and not args.include_link_only:
            continue
        if bundle_pages and r.get("url") not in bundle_pages:
            continue
        eligible.append(r)

    print(f"Evaluations file: {evals_path} ({len(rows)} total, {len(eligible)} eligible >= {args.min_total}/25)")
    if not eligible:
        print("Nothing eligible to export.")
        return 0

    if not args.dry_run and (not args.supabase_url or not args.service_key):
        print(
            "ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in hpc/.env (or passed via CLI) "
            "for live uploads. Run with --dry-run to preview without credentials.",
            file=sys.stderr,
        )
        return 2

    exported = 0
    for r in eligible:
        can_store = bool((r.get("allowed_uses") or {}).get("store_copy", False)) and r.get("track") == "reusable"
        raw_md = (bundle_pages.get(r["url"]) or {}).get("markdown", "")
        md_bytes = build_storage_markdown(r, raw_md, topic=topic, audience=audience) if (can_store and raw_md) else None
        storage_path = build_storage_path(r, args.storage_prefix) if md_bytes else None
        mime_type = "text/markdown" if md_bytes else None
        file_size = len(md_bytes) if md_bytes else None

        payload = build_material_row(
            r,
            topic=topic,
            audience=audience,
            storage_path=storage_path,
            file_size=file_size,
            mime_type=mime_type,
            discipline=args.discipline,
            difficulty=args.difficulty,
            version=args.version,
            status=args.status,
        )

        if args.dry_run:
            print(f"\n[DRY-RUN] {r['total']}/25 [{r.get('track')}] {r.get('title')}")
            if storage_path and md_bytes is not None:
                print(f"  Storage upload -> {args.bucket}/{storage_path} ({file_size} bytes, {mime_type})")
            else:
                reason = "link_only (copy prohibited)" if not can_store else "no --bundle markdown supplied"
                print(f"  Storage upload -> SKIPPED ({reason})")
            print(f"  Table '{args.table}' row -> {json.dumps(payload, indent=2)}")
            exported += 1
            continue

        existing = find_existing_material(args.supabase_url, args.service_key, args.table, payload["source_url"])
        if existing and not args.update_existing:
            print(f"Skipping existing '{payload['title']}' (id={existing['id']}, status={existing['status']}); "
                  f"pass --update-existing to refresh")
            continue

        if storage_path and md_bytes is not None:
            upload_to_storage(args.supabase_url, args.service_key, args.bucket, storage_path, md_bytes, mime_type or "text/markdown")
            print(f"Uploaded to private bucket '{args.bucket}/{storage_path}' ({file_size} bytes)")

        if existing:
            update_material_row(args.supabase_url, args.service_key, args.table, existing["id"], payload)
            print(f"Updated '{payload['title']}' in '{args.table}' (id={existing['id']}, status preserved={existing['status']})")
        else:
            insert_material_row(args.supabase_url, args.service_key, args.table, payload)
            print(f"Inserted '{payload['title']}' into '{args.table}' (status={payload['status']})")
        exported += 1

    print(f"\nDone: {exported} resource(s) {'previewed' if args.dry_run else 'exported'}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
