"""First live run of the gate against the real catalogs and the local Firecrawl."""
import json, sys, traceback
import core

results = []
def check(name, ok, detail=""):
    results.append(ok)
    print(("PASS  " if ok else "FAIL  ") + name + ("  | " + str(detail)[:230] if detail else ""), flush=True)

first = {}
for source in ["wikiversity", "wikibooks", "wikipedia", "mit_ocw", "openalex"]:
    try:
        r = json.loads(core.open_search("artificial intelligence", source=source, limit=3))
        hits = r["results"]
        if hits:
            first[source] = hits[0]["url"]
        check(f"search {source}", bool(hits) and not r["errors"],
              f"{len(hits)} results; first: {hits[0]['title'] if hits else None}; errors: {r['errors']}")
    except Exception as exc:
        check(f"search {source}", False, repr(exc))

for source in ["wikiversity", "mit_ocw", "openalex"]:
    url = first.get(source)
    if not url:
        check(f"fetch {source}", False, "no search result to fetch")
        continue
    try:
        f = json.loads(core.open_fetch(url))
        if f.get("ok"):
            md = f["markdown"]
            check(f"fetch {source}", len(md) > 200,
                  f"track={f['track']} license={f['license']} score={f['license_score']} "
                  f"dates={f['dates']} chars={len(md)} url={url}")
        else:
            check(f"fetch {source}", False, f"{f} url={url}")
    except Exception as exc:
        check(f"fetch {source}", False, repr(exc))

try:
    w = json.loads(core.web_search("prompt injection explained for beginners", limit=3))
    hits = w.get("results", [])
    check("web_search", bool(w.get("ok")) and bool(hits), w if not hits else [h["url"] for h in hits])
    if hits:
        f = json.loads(core.open_fetch(hits[0]["url"]))
        check("fetch web result", bool(f.get("ok")),
              f"track={f.get('track')} license={f.get('license')} basis={f.get('license_basis')} "
              f"check={f.get('needs_human_check')} chars={len(f.get('markdown', ''))}" if f.get("ok") else f)
except Exception as exc:
    check("web_search", False, repr(exc))

d = json.loads(core.open_fetch("https://www.nytimes.com/"))
check("refuses a URL no search returned", d.get("ok") is False and "denied" in d, d)

print(f"\nSUMMARY: {sum(results)} of {len(results)} checks passed")
