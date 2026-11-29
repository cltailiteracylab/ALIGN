# open-sources (`ALIGN/services/open-sources`)

License-gated curation service for the **ALIGN AI Literacy Platform** (`cltailiteracylab/ALIGN`). Finds, license-verifies, relevance-checks, and scores openly licensed AI educational resources against the **AI Resource Evaluation Rubric** (25-point scale), then exports verified `reusable` resources to ALIGN's shared Supabase (`materials` private Storage bucket + `public.materials` table).

Every resource passes through two mandatory license gates before an AI model reads or scores it, separating material into:
- **`reusable`** — verified open license (CC0, Public Domain, CC BY, CC BY-SA, or CC BY-NC / CC BY-NC-SA depending on `policy.json`): safe to store, quote with credit, and adapt into course activities.
- **`link_only`** — open-web pages without a machine-readable open license: may be linked and described in your own words, never copied or adapted.

---

## Where Everything Goes (Repository Layout)

```text
open-sources/
├── gate/                        # Core Python license gate (100% Python stdlib; zero pip installs)
│   ├── policy.json              #   Accepted licenses, enabled catalogs, open_web toggle (team policy)
│   ├── rubric.md                #   AI Resource Evaluation Rubric text (25-point scale)
│   ├── gate.py                  #   License normalization, HTML license/date parsing, Gate 1 & Gate 2
│   ├── core.py                  #   Catalog search, Firecrawl or direct HTTPS fetch, scoring & ranking
│   ├── http_server.py           #   HTTP API (:8088) for ActivePieces, HPC nodes, or custom clients
│   ├── test_gate.py             #   Unit tests (`python3 -m unittest discover -s gate`)
│   └── README.md                #   Detailed gate rules, HTTP endpoints, and policy documentation
│
├── hpc/                         # UNC Charlotte (URC) & generic Slurm/Apptainer toolkit (NO Docker)
│   ├── README.md                #   START HERE for UNCC HPC (air-gapped GPU workflow, Apptainer, ALIGN Supabase)
│   ├── .env.example             #   All environment variables (`# TODO(HPC)` & `# TODO(ALIGN)`) -> copy to hpc/.env
│   ├── fetch_on_login.sh        #   Stage 1 (login node with internet): fetch & license-gate bundle to /scratch
│   ├── slurm_curate.sh          #   Stage 2 (air-gapped GPU partition): Apptainer vLLM/Ollama + rubric scoring
│   ├── export_supabase.py       #   Stage 3 (login/backend node): export passing reusable items to ALIGN Supabase
│   ├── curate_batch.py          #   Headless CLI runner (`--fetch-only`, `--score-bundle`, `--compare-models`)
│   └── run_gate_hpc.sh          #   Starts gate/http_server.py on Linux / HPC without Docker
│
├── activepieces/                # Visual workflow stack (self-hosted ActivePieces + Gate container)
│   ├── docker-compose.yml       #   ActivePieces + Postgres + Redis + Gate (:8080, :8088)
│   ├── curate-flow.template.json#   Sanitized flow export (`__GATE_TOKEN__` placeholder; safe to share)
│   └── render-flow.ps1          #   Fills GATE_API_TOKEN (and optional HPC LLM URL/model) for import
│
├── ACTIVEPIECES-FLOW.md         # Step-by-step guide to the ActivePieces curation flow
├── setup-firecrawl.ps1          # Windows helper: build & start self-hosted Firecrawl (Docker)
├── setup-activepieces.ps1       # Windows helper: generate .env secrets & start ActivePieces + Gate
├── run-setup.bat                # Double-click launcher for setup-firecrawl.ps1
├── run-activepieces.bat         # Double-click launcher for setup-activepieces.ps1
├── stop-activepieces.bat        # Stop ActivePieces + Gate (preserves Postgres flows)
├── stop-firecrawl.bat           # Stop self-hosted Firecrawl
└── run-live-test.bat            # End-to-end live check against catalogs + Firecrawl
```

Runtime files (`gate/registry.json`, `gate/audit.jsonl`, `gate/evaluations.jsonl`, `activepieces/.env`, `hpc/.env`, and `logs/`) are intentionally gitignored so local secrets and scratch runs are never committed.

---

## Quickstarts

### 1. Connecting to HPC (Recommended for Production / Large Models)
See **[hpc/README.md](hpc/README.md)** for full instructions covering:
- **Option A**: Pointing ActivePieces Step 1 (`Settings`) at an HPC OpenAI-compatible LLM (`vLLM`, `SGLang`, `Ollama`, or a campus gateway via HTTPS or SSH tunnel).
- **Option B**: Running the entire pipeline headlessly on Slurm with **`GATE_FETCH_BACKEND=direct`** (pure Python stdlib, zero Docker containers) via `hpc/slurm_curate.sh` and `hpc/curate_batch.py`.

Every cluster-specific line across the repo is tagged with `# TODO(HPC)` so you can grep for it immediately.

### 2. Local ActivePieces + Docker Stack (Windows)
1. Clone Firecrawl into `firecrawl-src/` (if not already present) and run `run-setup.bat` to start local Firecrawl on `http://127.0.0.1:3002`.
2. Run `run-activepieces.bat` — generates `activepieces/.env` (with a random `GATE_API_TOKEN`) and starts ActivePieces (`http://localhost:8080`) + Gate (`http://127.0.0.1:8088`).
3. Generate the importable flow JSON with your local token:
   ```powershell
   .\activepieces\render-flow.ps1
   ```
   *(Pass `-AiUrl`, `-AiModel`, and `-AiKey` to pre-configure an HPC endpoint.)*
4. Import `activepieces/Segment_1_-_Curate_open_resources_gate.json` in ActivePieces, then edit **Step 1 (`Settings`)** to change `query`, `audience`, or the AI endpoint.

See **[ACTIVEPIECES-FLOW.md](ACTIVEPIECES-FLOW.md)** for the full step breakdown.

### 3. Run Unit Tests
```bash
python3 -m unittest discover -s gate -p "test_*.py" -v
```

---

## Important Note on Relevance vs. Rubric
The team rubric (`gate/rubric.md`) evaluates **Accuracy, Pedagogical Framing, Currency, Authority, and License** — it does **not** score topic relevance. Because loose catalog searches (especially Wikiversity and Wikibooks) can return well-written off-topic pages (e.g. medical "injection" articles for `"prompt injection"`), both the ActivePieces flow (`step_11` / `step_12`) and `hpc/curate_batch.py` run a lightweight **AI relevance check** before rubric scoring and skip off-topic hits while leaving the 25-point team rubric untouched.
