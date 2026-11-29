# HPC Integration & Handoff Guide (UNC Charlotte URC Ready)

This guide is for running **open-sources** on **UNC Charlotte's University Research Computing (URC) HPC** (`hpc.charlotte.edu` / `ondemand.charlotte.edu`) or any Slurm + Apptainer cluster.

---

## Architecture: Where Everything Goes

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ UNCC URC Two-Step Air-Gapped Workflow (NO Docker needed)                   │
│                                                                             │
│  [1] Login / DTN Node (hpc.charlotte.edu — HAS internet)                   │
│      ./hpc/fetch_on_login.sh "prompt injection"                            │
│        └─▶ gate/core.py (Gate 1 + Gate 2 license checks, direct HTTPS)     │
│              └─▶ writes /scratch/$USER/open-sources/bundles/<bundle>.json  │
│              └─▶ updates /scratch/$USER/open-sources/gate-data/registry    │
│                                     │                                       │
│                         shared /scratch/$USER storage                       │
│                                     ▼                                       │
│  [2] Slurm GPU Compute Node (partition=GPU — AIR-GAPPED, zero internet)    │
│      sbatch hpc/slurm_curate.sh <bundle>.json                              │
│        ├─▶ Apptainer (--nv): vLLM (:8000) or Ollama (:11434)               │
│        └─▶ hpc/curate_batch.py --score-bundle                              │
│              ├─▶ AI relevance check (skip off-topic hits)                  │
│              ├─▶ AI rubric scoring (25-point team rubric)                  │
│              └─▶ appends scores -> gate-data/evaluations.jsonl             │
│                                     │                                       │
│                         shared /scratch/$USER storage                       │
│                                     ▼                                       │
│  [3] Login / Backend Node (hpc.charlotte.edu — HAS internet, server-side)  │
│      python3 hpc/export_supabase.py --bundle <bundle>.json                 │
│        ├─▶ uploads ONLY `reusable` markdown -> private `materials` bucket  │
│        └─▶ inserts `status="under_review"` + rubric JSON -> `materials`    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Repository Map

| Path | What goes here | Who edits it |
|---|---|---|
| `gate/policy.json` | Accepted Creative Commons licenses (`min_license_score`), enabled catalogs, `open_web` toggle | Team / policy owners |
| `gate/rubric.md` | The 25-point AI Resource Evaluation Rubric text sent to the model | Team / educators |
| `gate/gate.py` | Pure-Python license normalizer, HTML license/date detector, Gate 1 & Gate 2 rules (no network) | Developers |
| `gate/core.py` | Catalog searchers, Firecrawl or `direct` HTTPS fetcher, evaluation recording, ranked output | Developers |
| `gate/http_server.py` | Zero-dependency HTTP server (`:8088`) with Bearer token auth for non-loopback binds | HPC / ops |
| `activepieces/curate-flow.template.json` | Exported ActivePieces flow (`__GATE_TOKEN__` placeholder; safe for Git) | ActivePieces admins |
| `activepieces/render-flow.ps1` | Injects `GATE_API_TOKEN` (+ optional HPC `aiUrl`/`aiModel`/`aiKey`) into gitignored importable JSON | Windows/ActivePieces users |
| `activepieces/docker-compose.yml` | Local Docker stack for ActivePieces + Postgres + Redis + Gate container | Local / VM ops |
| `hpc/.env.example` | Annotated template of **all** environment variables (copy to gitignored `hpc/.env`) | **HPC team** |
| `hpc/fetch_on_login.sh` | **Stage 1** (login node): fetches & license-gates pages to `/scratch/$USER` | **HPC team** |
| `hpc/slurm_curate.sh` | **Stage 2** (`--partition=GPU` air-gapped job): starts Apptainer vLLM/Ollama & scores bundle | **HPC team** |
| `hpc/export_supabase.py` | **Stage 3** (login/backend node): exports passing `reusable` items to ALIGN's private `materials` bucket & table | **HPC / ALIGN team** |
| `hpc/curate_batch.py` | Zero-dependency CLI runner (single-step, `--fetch-only`, `--score-bundle`, `--compare-models`) | **HPC team** |
| `hpc/run_gate_hpc.sh` | Starts `gate/http_server.py` on Linux/HPC without Docker | **HPC team** |

---

## Option A — UNC Charlotte URC Two-Step Workflow (Air-Gapped GPU Partition)

`gate/` and `hpc/curate_batch.py` use **Python 3.10+ standard library only** (zero `pip install`, zero Docker).

### One-Time Setup on `hpc.charlotte.edu`
Connect via **UNCC VPN or eduroam + Duo 2FA** (`ssh <niner>@hpc.charlotte.edu`, or open a shell in `ondemand.charlotte.edu`):

1. **Clone the repo and create `hpc/.env`**:
   ```bash
   git clone <REPO_URL> open-sources
   cd open-sources
   cp hpc/.env.example hpc/.env
   # Edit every "# TODO(HPC)" line (CONTACT_EMAIL, AI_MODEL, LLM_RUNTIME)
   ```
2. **Verify unit tests**:
   ```bash
   python3 -m unittest discover -s gate -p "test_*.py" -v
   ```
3. **Pull your Apptainer image and pre-cache model weights on `/scratch/$USER`** *(do this on the login node because GPU compute nodes are air-gapped; keeps your home directory under `urcquota`)*:
   ```bash
   export APPTAINER_CACHEDIR=/scratch/$USER/.apptainer-cache
   export HF_HOME=/scratch/$USER/hf-cache
   mkdir -p "$APPTAINER_CACHEDIR" "$HF_HOME"

   module load Apptainer
   # Option 1 (recommended): vLLM OpenAI-compatible server
   apptainer pull /scratch/$USER/vllm-openai_latest.sif docker://vllm/vllm-openai:latest
   # Pre-download the model weights into $HF_HOME (requires huggingface-cli or Python huggingface_hub)
   # huggingface-cli download Qwen/Qwen2.5-32B-Instruct

   # Option 2: Ollama via Apptainer
   # apptainer pull /scratch/$USER/ollama.sif docker://ollama/ollama:latest
   ```

### Running a Curation Job (2 Commands)

1. **Stage 1 — Fetch & license-gate pages on the login node (lightweight, needs internet)**:
   ```bash
   chmod +x hpc/fetch_on_login.sh hpc/slurm_curate.sh
   ./hpc/fetch_on_login.sh "prompt injection" "first-year undergraduates"
   ```
   This saves a license-verified bundle under `/scratch/$USER/open-sources/bundles/<topic>-<timestamp>.json` and prints the exact `sbatch` command to run next.

2. **Stage 2 — Score on an air-gapped UNCC `GPU` compute node**:
   ```bash
   sbatch hpc/slurm_curate.sh /scratch/$USER/open-sources/bundles/<bundle>.json
   ```
   Check progress with `squeue -u $USER` and logs in `logs/curate-<jobid>.out`. Verified scores are written to `/scratch/$USER/open-sources/gate-data/evaluations.jsonl`.

3. **Stage 3 — Export passing `reusable` resources to ALIGN's shared Supabase (login node / server-side only)**:
   - Verified 1-to-1 against `ALIGN/supabase/migrations/20261108023735_remote_schema.sql` (`public.materials` + private `materials` bucket RLS; never modifies the shared schema).
   - Preview exact Storage paths and `materials` table rows with zero network calls:
     ```bash
     python3 hpc/export_supabase.py \
       --bundle /scratch/$USER/open-sources/bundles/<bundle>.json \
       --dry-run
     ```
   - When ready (with `SUPABASE_URL` and server-side `SUPABASE_SERVICE_ROLE_KEY` set in gitignored `hpc/.env`):
     ```bash
     python3 hpc/export_supabase.py \
       --bundle /scratch/$USER/open-sources/bundles/<bundle>.json
     ```
   - **Guardrails enforced automatically**:
     - Uploads markdown copies (with CC credit frontmatter) **only** for `reusable` resources (`allowed_uses.store_copy == true`) into the existing **private** `materials` Storage bucket.
     - `link_only` items are skipped by default and **never** uploaded to Storage.
     - Inserts rows with `status="under_review"` (protected by RLS alongside `draft` and `archived`) so a human can review them before changing status to `published` for Sub-Project 1a.
     - Stores full rubric scores, evidence, license track, and attribution inside ALIGN's `metadata` JSON column (no schema migration required).

*(Note: UNCC research clusters use `--partition=GPU` for GPUs and `--partition=Orion` for CPU jobs; student coursework uses `hpc-student.uncc.edu` / `Centaurus`. Update `--partition` or uncomment `--account` in `hpc/slurm_curate.sh` if your lab uses a dedicated partition.)*

---

## Option B — Keep ActivePieces on Your Laptop/VM, Tunnel to a UNCC GPU Node

Use this if your team prefers the visual ActivePieces UI while using a UNCC `GPU` node for model inference:

1. Start an interactive or batch vLLM/Ollama job on UNCC's `GPU` partition (noting its compute node hostname, e.g. `gpu-node-01`, and port `8000`).
2. From your laptop (on UNCC VPN / eduroam), open an SSH tunnel through `hpc.charlotte.edu`:
   ```bash
   ssh -N -L 8000:<gpu-compute-node>:8000 <niner>@hpc.charlotte.edu
   ```
3. Generate an importable ActivePieces flow pointed at the tunnel:
   ```powershell
   .\activepieces\render-flow.ps1 `
     -AiUrl "http://host.docker.internal:8000/v1/chat/completions" `
     -AiModel "Qwen/Qwen2.5-32B-Instruct"
   ```
   Or update `aiUrl` and `aiModel` in ActivePieces **Step 1 (`Settings`)** — every downstream step reads from Step 1 automatically.

---

## Port & Network Reference

| Service | Default Port | Default Bind | Auth | Notes |
|---|---|---|---|---|
| ActivePieces UI | `8080` | `127.0.0.1` | ActivePieces login | Laptop / VM only |
| Open-Sources Gate HTTP | `8088` | `127.0.0.1` | `Authorization: Bearer <GATE_API_TOKEN>` | Refuses non-loopback without token |
| Self-hosted Firecrawl | `3002` | `127.0.0.1` | Optional `FIRECRAWL_API_KEY` | Not needed when `GATE_FETCH_BACKEND=direct` |
| Ollama | `11434` | `127.0.0.1` | None | Native endpoint `/api/chat` |
| vLLM / SGLang | `8000` | `127.0.0.1` | Optional `AI_API_KEY` | OpenAI-compatible `/v1/chat/completions` |

---

## Checklist of `# TODO(HPC)` Markers

Search the repo for `TODO(HPC)` to find every cluster-specific customization point:
- `hpc/.env.example` — `LLM_RUNTIME`, `AI_MODEL`, `AI_URL`, `SCRATCH_ROOT`, `OPEN_SOURCES_DIR`, `CONTACT_EMAIL`
- `hpc/fetch_on_login.sh` — `SCRATCH_ROOT` / `OPEN_SOURCES_DIR` path
- `hpc/slurm_curate.sh` — `--partition=GPU`, `--account`, `--gres=gpu:1`, `VLLM_SIF` / `OLLAMA_SIF`, `LLM_RUNTIME`
- `hpc/run_gate_hpc.sh` — `PYTHON` binary override if using a module/conda environment
- `activepieces/curate-flow.template.json` (Step 1 `Settings`) — `aiUrl`, `aiModel`, `aiKey`, `gateUrl`, `gateToken`

---

## Benchmarking Models Before Picking a Production Default

Use `--compare-models` (works with `--score-bundle` on an air-gapped GPU node too!) to score the exact same fetched pages across multiple models without touching `evaluations.jsonl`:

```bash
python3 hpc/curate_batch.py \
  --score-bundle /scratch/$USER/open-sources/bundles/<bundle>.json \
  --ai-url http://127.0.0.1:8000/v1/chat/completions \
  --compare-models "model-a,model-b" \
  --out-json logs/comparison.json
```

### Local Baseline (`qwen3.5:4b` vs `qwen3.5:9b` on `"prompt injection"`)

Tested on 6 balanced candidates (2 Wikiversity, 2 Wikibooks, 2 Wikipedia):
- **Relevance check**: Both models agreed **6/6** — keeping the 2 on-topic pages and skipping all 4 off-topic hits (medical "injection" articles, general writing, and a tangential prompt-engineering article).
- **Rubric calibration**: `qwen3.5:9b` ranked the Wikiversity lesson (`24/25`) above the Wikipedia overview (`20/25`, matching the reference `20/25` baseline), whereas `qwen3.5:4b` over-scored Wikipedia's Pedagogical Framing (`5/5`) and Authority (`4/5`), inverting the order (`21/25` vs `23/25`).
- **Recommendation for UNCC `GPU` partition**: Use a 32B–72B instruction-tuned model via vLLM (`Qwen/Qwen2.5-32B-Instruct` or `Qwen/Qwen2.5-72B-Instruct`) for final rubric scoring; 4B–9B models are already reliable for the fast relevance gate.
