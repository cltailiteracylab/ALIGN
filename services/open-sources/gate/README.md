# open-sources gate

A zero-dependency Python license gate that ensures AI curation pipelines read
only openly licensed material (using Firecrawl or pure-Python `direct` HTTPS),
and score what they read against the AI Resource Evaluation Rubric.

## The rules it enforces

Every resource ends up on one of two tracks, which decide what other groups may
do with it.

| Track | How a resource gets there | Link | Store a copy | Adapt into activities |
|---|---|---|---|---|
| `reusable` | From a license-aware catalog, or an open-web page that declares a license scoring 4 or 5 | Yes | Yes | Yes |
| `link_only` | Any other open-web page | Yes | No | No |

1. The agent can search the catalogs below, and the open web if `open_web` is
   enabled in `policy.json`.
2. A URL can be fetched only if a catalog search or a web search returned it, or
   it sits on a single-license catalog site. Any other URL is refused before a
   request is made.
3. After the fetch, the page's own declared license decides the track. Only a
   machine-readable declaration (a `rel="license"` link, license metadata)
   counts. A bare link or a sentence mentioning Creative Commons keeps the page
   on `link_only` and flags it `needs_human_check`.
4. A `link_only` resource cannot be recorded without a description written in
   the agent's own words, and its record says `"adapt": false`.
5. Every search and fetch decision is appended to `audit.jsonl`.

Setting `"open_web": {"enabled": false}` returns the gate to catalog-only: web
search is refused and earlier web results can no longer be fetched.

### Handing resources to other groups

- Anything that copies or adapts content (a stored corpus, activity generation)
  should read `ranked_resources(track="reusable")`, or `GET /ranked?track=reusable`.
- Each record carries `allowed_uses` and a `credit` block (title, source,
  license, authors). Pass both along; every license here except CC0 requires credit.
- Share-alike sources (the wikis, MIT OpenCourseWare) require adapted material
  to be released under the same license. Non-commercial sources cannot be used
  in anything sold.
- `link_only` records give a link, scores and a description. Reading such a page
  to learn the ideas is fine; reusing its wording, examples or structure is not.

### Promoting a site after a person checks it

When someone confirms that a flagged site really is openly licensed, add it to
`catalogs` in `policy.json`. Its pages then land on the `reusable` track:

```json
"owasp_genai": {"enabled": true, "kind": "site", "host": "genai.owasp.org",
                "license": "cc-by-sa", "whole_site": true, "path_prefix": "/"}
```

## Catalogs

| Name | Content | License | License score |
|---|---|---|---|
| `openalex` | Research papers | Per item, from OpenAlex metadata | 4 or 5 |
| `wikipedia` | Encyclopedia articles | CC BY-SA, whole site | 5 |
| `wikiversity` | Lessons and learning projects | CC BY-SA, whole site | 5 |
| `wikibooks` | Open textbooks | CC BY-SA, whole site | 5 |
| `mit_ocw` | MIT OpenCourseWare courses | CC BY-NC-SA, whole site | 4 |

Each can be switched off in `policy.json` with `"enabled": false`. For the
whole-site catalogs, the license in `policy.json` is the site's stated license;
if a site changes its terms, change it there.

Not included: OER Commons (its API needs an access token you would have to
request) and the Open Textbook Library (its API lists books but has no keyword
search).

## How the rubric is applied

The rubric text in `rubric.md` is sent to the agent as the server's instructions.
For each resource it fetches, the agent calls `record_evaluation` with a 1-5 score
and written evidence for Accuracy, Pedagogical Framing, Currency and Authority.

- **License** is scored by the gate from the declared license, not by the model:
  5 for CC0, public domain, CC BY, CC BY-SA; 4 for NC licenses; 3 for ND licenses.
- **Currency** is scored by the model, using the dates the gate extracts from the page.
- A resource cannot be scored before it has been fetched, and a score without
  evidence is rejected.
- Scores are saved to `evaluations.jsonl`. `ranked_resources` lists them best
  first, out of 25, with each resource's weakest category.

The rubric does not say what total counts as "good". Pass your own cut-off to
`ranked_resources(min_total=...)`.

## Files

| File | Purpose |
|---|---|
| `policy.json` | Accepted licenses and enabled catalogs. The only thing a person decides. |
| `gate.py` | License normalization, page license detection, the two gates. No network. |
| `core.py` | The five functions: `open_search`, `web_search`, `open_fetch`, `record_evaluation`, `ranked_resources`. |
| `http_server.py` | HTTP front end, for ActivePieces, HPC, or any HTTP client. |
| `rubric.md` | The rubric text given to the scoring model. Edit here if the rubric changes. |
| `test_gate.py` | Unit tests for the gate logic. |

`registry.json`, `audit.jsonl` and `evaluations.jsonl` are created at runtime.

## Setup

```bash
python3 -m unittest discover -s . -p "test_*.py" -v  # should print OK (zero pip deps)
export OPENALEX_API_KEY=...                          # free OpenAlex account (optional)
export CONTACT_EMAIL=you@example.edu                 # sent in User-Agent to catalogs
```

Start self-hosted Firecrawl on `http://localhost:3002`, or set `GATE_FETCH_BACKEND=direct` on HPC/headless nodes without Docker.

## HTTP interface

For ActivePieces or any HTTP client. Shares `registry.json`, `audit.jsonl`, and `evaluations.jsonl` with `hpc/curate_batch.py`.

```bash
python3 http_server.py          # http://127.0.0.1:8088, no token, this machine only
```

| Call | Body or query | Does |
|---|---|---|
| `GET /health` | | Liveness check, no token needed |
| `GET /rubric` | | Rubric text and scoring rules, to paste into an AI step |
| `POST /search` | `{"query": "...", "source": "all", "limit": 5}` | Search the catalogs |
| `POST /web_search` | `{"query": "...", "limit": 5}` | Search the open web, if enabled |
| `POST /fetch` | `{"url": "..."}` | Fetch a URL that a search returned; the reply gives its track |
| `POST /evaluate` | `url`, four scores, four `_evidence` strings | Save rubric scores |
| `GET /ranked` | `?min_total=0&limit=20&track=reusable` | Evaluated resources, best first; `track` is `all`, `reusable` or `link_only` |

A refused fetch or a rejected score returns HTTP 200 with `"ok": false` and the
reason, so check the `ok` field, not just the status code.

To reach the gate from another machine or from inside a Docker container (which
is how ActivePieces usually runs), it must listen beyond loopback, and then a
token is mandatory:

```bash
export GATE_API_TOKEN=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
GATE_HOST=0.0.0.0 python3 http_server.py
```

Callers send `Authorization: Bearer <token>`. From a container on the same
machine the address is usually `http://host.docker.internal:8088`. The server
speaks plain HTTP, so keep it on a private network or put TLS in front of it.

A flow that scores resources needs its own AI step: fetch the text with
`/fetch`, give the model that text plus `/rubric`, then post its scores to
`/evaluate`.

## Policy choices

- `min_license_score`: the lowest rubric License score a resource may have to be
  read at all. Currently `4`: CC0, public domain, CC BY, CC BY-SA, plus the
  non-commercial licenses CC BY-NC and CC BY-NC-SA. `5` would drop the non-commercial ones. `3` also admits no-derivatives
  licenses. Unlicensed material is never admitted, whatever the setting.
- `require_page_license`: `false` trusts the catalog's license when the page
  declares nothing. `true` also requires the page itself to declare an accepted
  license. Stricter, but it will reject many legitimately open papers.

## Limits you should know

- **Open-web pages are opened before their license is known.** That is how the
  track gets decided. If your rule is that non-open pages must never be opened,
  switch `open_web` off.
- **The link-only rule depends on the model following it.** The gate labels the
  text and refuses a record without an own-words description, but it cannot
  verify that a description or a generated activity avoids the source's wording.
- **Web search depends on your Firecrawl.** Self-hosted Firecrawl has a search
  route, but which search engine backs it, and how good the results are, has
  not been checked.
- **License detection is conservative.** Many openly licensed pages state their
  license only in a footer sentence. Those land on `link_only` with
  `needs_human_check` until a person promotes the site.
- **This server is not a network block.** It controls what callers can do
  through the gate endpoints, but a shell can reach the network in many ways.
  For a hard guarantee, run your workers where outbound traffic is limited to
  the catalog hosts and admitted URLs (an egress proxy or air-gapped HPC compute
  nodes).
- **Model scores are a first pass.** The model cannot verify facts beyond the
  page, and Authority often needs information the page does not show. Have a
  person spot-check scores, especially Accuracy, before relying on a ranking.
- **Whole-site licenses have exceptions.** MIT OpenCourseWare marks some
  third-party material inside its courses as excluded from the CC license, and
  the gate cannot see those marks. Check before reusing figures or readings.
- **MIT course search is literal.** The MIT Learn API matches keywords, so narrow
  queries can return few or off-topic courses. Try broader terms.
- **Wikiversity and Wikibooks vary in quality.** Many pages are stubs or years
  old. The rubric scores should catch this; expect low Authority scores, since
  editors are anonymous.
- **Catalog metadata can be wrong.** OpenAlex's license field is harvested, not
  guaranteed. Gate 2 catches some mismatches, not all.
- **Redirects.** A DOI or landing URL may redirect to a publisher host. The final
  URL is logged in `audit.jsonl` so you can review it.
- **A page license covers the page, not everything on it.** Embedded figures or
  quoted material can carry other terms.
- **Adding a catalog** means writing one `_search_*` function in `core.py` that
  returns `title`, `url`, `license`, and adding it to `SEARCHERS` and `policy.json`.
