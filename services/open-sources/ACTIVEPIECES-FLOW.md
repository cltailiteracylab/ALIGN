# ActivePieces Flow: "Segment 1 - Curate open resources (gate)"

Runs beside Flow 2; Flow 2 is untouched. Open `http://localhost:8080` after running `run-activepieces.bat`.

The sanitized, version-controlled flow lives in `activepieces/curate-flow.template.json` (with `__GATE_TOKEN__` as a placeholder). Generate an importable local copy with your secret token from `activepieces/.env`:

```powershell
# Local Ollama defaults:
.\activepieces\render-flow.ps1

# Or pre-configured for an HPC OpenAI-compatible endpoint (vLLM / SGLang / gateway):
.\activepieces\render-flow.ps1 `
  -AiUrl "http://host.docker.internal:8000/v1/chat/completions" `
  -AiModel "Qwen/Qwen2.5-72B-Instruct" `
  -AiKey "<OPTIONAL_API_KEY>"
```

Then in ActivePieces: **Flows -> Import Flow -> select `activepieces/Segment_1_-_Curate_open_resources_gate.json`** (which is gitignored so your token is never committed).

---

## Flow Steps

1. **`step_1` — Settings (Code).** Single place to configure everything; all downstream steps read from here:
   - `query`: search topic (default `"prompt injection"`)
   - `audience`: target learners for relevance check (default `"first-year undergraduates"`)
   - `source`: `"all"` or a single catalog (`wikiversity`, `wikibooks`, `mit_ocw`, `wikipedia`, `openalex`)
   - `maxItems`: total candidates to fetch per run (default `10`)
   - `maxPerCatalog`: Round-1 cap per catalog so one noisy catalog cannot crowd out others (default `3`)
   - `minTotal`: rubric threshold out of 25 for final ranked list (default `16`)
   - `gateUrl`: `http://gate:8088` inside Docker Compose (change here if pointing at an external/HPC gate)
   - `gateToken`: `GATE_API_TOKEN` from `activepieces/.env`
   - `aiUrl`:
     - Local Ollama native API: `http://host.docker.internal:11434/api/chat` (auto-enables JSON mode, `think: false`, larger `num_ctx`)
     - HPC vLLM / SGLang via SSH tunnel: `http://host.docker.internal:8000/v1/chat/completions`
     - Campus / HPC HTTPS gateway: `https://llm.hpc.example.edu/v1/chat/completions`
   - `aiModel`: model ID (e.g. `qwen3.5:9b`, `qwen3.5:4b`, or HPC model ID like `Qwen/Qwen2.5-72B-Instruct`)
   - `aiKey`: optional Bearer token (blank for local Ollama)
2. **`step_2` — Search open catalogs (HTTP).** `POST {{gateUrl}}/search` with `limit: 10` per catalog.
3. **`step_3` — Code (filter).** Deduplicates hits, prioritizes teaching catalogs (`wikiversity`/`mit_ocw` > `wikibooks` > `wikipedia` > `openalex`), picks up to `maxPerCatalog` per catalog in Round 1, then backfills remaining slots up to `maxItems`.
4. **`step_4` — Get the rubric (HTTP).** `GET {{gateUrl}}/rubric` so scoring always uses the current `gate/rubric.md`.
5. **`step_5` — Loop on Items.** Iterates over `step_3.toFetch`:
   - **`step_6` — Fetch through the gate (HTTP).** `POST {{gateUrl}}/fetch`. Refuses un-admitted URLs and anything below `min_license_score`.
   - **`step_7` — Did the gate allow it? (Router).** Continues only when `step_6.body.ok` is `true`.
   - **`step_11` — Check relevance (AI).** Sends the first 6,000 characters to `aiUrl` and asks whether the page's main subject is `query` for `audience` (`{"relevant": true/false, "reason": "..."}`). Catches loose keyword matches (such as medical "injection" pages) without changing the team rubric.
   - **`step_12` — On topic? (Router).** Scores only when `step_11.relevant` is `true`; skips off-topic pages (reason stays in the run log).
   - **`step_8` — Score with AI (rubric).** Sends up to 24,000 characters + rubric to `aiUrl`, strips any `<think>...</think>` blocks, parses JSON, and clamps scores 1–5.
   - **`step_9` — Record score in the gate (HTTP).** `POST {{gateUrl}}/evaluate`. The gate validates evidence and adds the automatic `license` score.
6. **`step_10` — Ranked list (HTTP).** `GET {{gateUrl}}/ranked?min_total={{minTotal}}&track=reusable&limit=20`.

- `track=reusable` keeps only openly licensed items so downstream activity generation can safely adapt them.
- `track=link_only` lists open-web items that may only be linked and described in your own words.

---

## Connecting ActivePieces to HPC

See **[hpc/README.md](hpc/README.md)** for full HPC networking and Slurm instructions. In short:
1. Either open an SSH tunnel (`ssh -N -L 8000:<compute-node>:8000 user@hpc`) or obtain your campus LLM gateway URL.
2. Update `aiUrl`, `aiModel`, and `aiKey` in **Step 1 (`Settings`)** — no other step needs to change.

---

## Shared Data Files

Scores, registry, and audit logs are shared across ActivePieces and `hpc/curate_batch.py`:
- `gate/evaluations.jsonl`
- `gate/registry.json`
- `gate/audit.jsonl`
