#!/usr/bin/env bash
# =============================================================================
# Stage 2 (UNCC URC Slurm GPU compute node — runs AIR-GAPPED with zero internet)
#
# Tailored for UNC Charlotte University Research Computing (URC):
#   - Partition: GPU (uppercase; Orion is CPU-only, Centaurus is student cluster)
#   - Container runtime: Apptainer (Docker is not available on URC compute nodes)
#   - Model caches & bundles: /scratch/$USER (keeps home directory under urcquota)
#
# Usage:
#   1) First, on hpc.charlotte.edu (login node with internet):
#        ./hpc/fetch_on_login.sh "prompt injection" "first-year undergraduates"
#   2) Then submit the saved bundle to the GPU partition:
#        sbatch hpc/slurm_curate.sh /scratch/$USER/open-sources/bundles/<bundle>.json
#
# Everything you may need to customize for your allocation is marked: # TODO(HPC)
# =============================================================================

# TODO(HPC): Adjust Slurm directives to match your UNCC URC allocation & GPU needs.
#SBATCH --job-name=open-sources-curate
#SBATCH --partition=GPU
#SBATCH --gres=gpu:1
#SBATCH --nodes=1
#SBATCH --ntasks=1
#SBATCH --cpus-per-task=8
#SBATCH --mem=32G
#SBATCH --time=01:00:00
#SBATCH --output=logs/curate-%j.out
#SBATCH --error=logs/curate-%j.err
# #SBATCH --account=your-urc-account   # TODO(HPC): uncomment if your lab requires --account

set -euo pipefail

BUNDLE_PATH="${1:-}"
if [[ -z "${BUNDLE_PATH}" ]]; then
  echo "Usage: sbatch hpc/slurm_curate.sh /scratch/\$USER/open-sources/bundles/<bundle>.json" >&2
  echo "Run ./hpc/fetch_on_login.sh first on hpc.charlotte.edu to create a bundle." >&2
  exit 1
fi
if [[ ! -f "${BUNDLE_PATH}" ]]; then
  echo "ERROR: Bundle not found: ${BUNDLE_PATH}" >&2
  exit 1
fi

# Works whether submitted from ALIGN repo root (`sbatch services/open-sources/hpc/slurm_curate.sh ...`)
# or from inside services/open-sources (`sbatch hpc/slurm_curate.sh ...`).
SUBMIT_DIR="${SLURM_SUBMIT_DIR:-$(pwd)}"
if [[ -d "${SUBMIT_DIR}/services/open-sources/hpc" ]]; then
  REPO_DIR="${SUBMIT_DIR}/services/open-sources"
else
  REPO_DIR="${SUBMIT_DIR}"
fi
mkdir -p "${REPO_DIR}/logs"

# Load hpc/.env (AI_MODEL, OPEN_SOURCES_DIR, LLM_RUNTIME, VLLM_SIF, OLLAMA_SIF, etc.)
if [[ -f "${REPO_DIR}/hpc/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${REPO_DIR}/hpc/.env"
  set +a
fi

# Shared storage on UNCC /scratch/$USER so login-node fetches and GPU-node scores
# share one registry.json and evaluations.jsonl without filling home quota.
SCRATCH_ROOT="${SCRATCH_ROOT:-/scratch/${USER}/open-sources}"
export OPEN_SOURCES_DIR="${OPEN_SOURCES_DIR:-${SCRATCH_ROOT}/gate-data}"
export APPTAINER_CACHEDIR="${APPTAINER_CACHEDIR:-/scratch/${USER}/.apptainer-cache}"
export HF_HOME="${HF_HOME:-/scratch/${USER}/hf-cache}"
export OLLAMA_MODELS="${OLLAMA_MODELS:-/scratch/${USER}/ollama-models}"
export PYTHONIOENCODING="utf-8"

# Force Hugging Face / transformers offline mode on air-gapped GPU compute nodes.
export HF_HUB_OFFLINE=1
export TRANSFORMERS_OFFLINE=1

# TODO(HPC): Choose which LLM runtime to start inside this GPU job:
#   "vllm"     -> launches Apptainer vllm/vllm-openai on 127.0.0.1:8000 (recommended)
#   "ollama"   -> launches Apptainer ollama/ollama on 127.0.0.1:11434
#   "external" -> skips container startup and uses AI_URL from hpc/.env as-is
LLM_RUNTIME="${LLM_RUNTIME:-vllm}"

SERVER_PID=""
APPTAINER_INSTANCE=""
cleanup() {
  if [[ -n "${SERVER_PID}" ]] && kill -0 "${SERVER_PID}" 2>/dev/null; then
    echo "[slurm] Stopping LLM server (PID ${SERVER_PID})..."
    kill "${SERVER_PID}" || true
  fi
  if [[ -n "${APPTAINER_INSTANCE}" ]]; then
    echo "[slurm] Stopping Apptainer instance ${APPTAINER_INSTANCE}..."
    apptainer instance stop "${APPTAINER_INSTANCE}" || true
  fi
}
trap cleanup EXIT

# Derive a per-job localhost port so concurrent jobs on a shared multi-GPU node never collide.
JOB_OFFSET=$(( ${SLURM_JOB_ID:-$$} % 1000 ))

if [[ "${LLM_RUNTIME}" == "vllm" ]]; then
  module load Apptainer
  # TODO(HPC): Pull once on login node:
  #   module load Apptainer
  #   apptainer pull /scratch/$USER/vllm-openai_latest.sif docker://vllm/vllm-openai:latest
  VLLM_SIF="${VLLM_SIF:-/scratch/${USER}/vllm-openai_latest.sif}"
  if [[ ! -f "${VLLM_SIF}" ]]; then
    echo "ERROR: Missing vLLM Apptainer image: ${VLLM_SIF}" >&2
    echo "Pull it once on hpc.charlotte.edu: module load Apptainer && apptainer pull ${VLLM_SIF} docker://vllm/vllm-openai:latest" >&2
    exit 1
  fi
  LLM_PORT="${LLM_PORT:-$((8000 + JOB_OFFSET))}"
  AI_MODEL="${AI_MODEL:-Qwen/Qwen2.5-32B-Instruct}"
  AI_URL="http://127.0.0.1:${LLM_PORT}/v1/chat/completions"
  VLLM_LOG="${REPO_DIR}/logs/vllm-${SLURM_JOB_ID:-local}.log"

  echo "[slurm] Starting vLLM via Apptainer (${VLLM_SIF}, model=${AI_MODEL}, port=${LLM_PORT})..."
  apptainer run --nv \
    --bind "${HF_HOME}:/root/.cache/huggingface" \
    "${VLLM_SIF}" \
    --host 127.0.0.1 --port "${LLM_PORT}" \
    --model "${AI_MODEL}" \
    --max-model-len 16384 \
    > "${VLLM_LOG}" 2>&1 &
  SERVER_PID=$!

  echo "[slurm] Waiting for vLLM readiness on 127.0.0.1:${LLM_PORT}..."
  READY=0
  for _ in $(seq 1 90); do
    if curl -sf "http://127.0.0.1:${LLM_PORT}/v1/models" >/dev/null 2>&1; then READY=1; break; fi
    if ! kill -0 "${SERVER_PID}" 2>/dev/null; then
      echo "ERROR: vLLM exited early during startup. See ${VLLM_LOG}" >&2
      exit 1
    fi
    sleep 5
  done
  if [[ "${READY}" -ne 1 ]]; then
    echo "ERROR: vLLM did not become ready in time. See ${VLLM_LOG}" >&2
    exit 1
  fi

elif [[ "${LLM_RUNTIME}" == "ollama" ]]; then
  module load Apptainer
  # TODO(HPC): Pull once on login node:
  #   module load Apptainer
  #   apptainer pull /scratch/$USER/ollama.sif docker://ollama/ollama:latest
  OLLAMA_SIF="${OLLAMA_SIF:-/scratch/${USER}/ollama.sif}"
  if [[ ! -f "${OLLAMA_SIF}" ]]; then
    echo "ERROR: Missing Ollama Apptainer image: ${OLLAMA_SIF}" >&2
    echo "Pull it once on hpc.charlotte.edu: module load Apptainer && apptainer pull ${OLLAMA_SIF} docker://ollama/ollama:latest" >&2
    exit 1
  fi
  LLM_PORT="${LLM_PORT:-$((11434 + JOB_OFFSET))}"
  AI_MODEL="${AI_MODEL:-qwen3.5:9b}"
  AI_URL="http://127.0.0.1:${LLM_PORT}/api/chat"
  APPTAINER_INSTANCE="ollama-${SLURM_JOB_ID:-$$}"
  OLLAMA_LOG="${REPO_DIR}/logs/ollama-${SLURM_JOB_ID:-local}.log"

  mkdir -p "${OLLAMA_MODELS}"
  echo "[slurm] Starting Ollama via Apptainer (${OLLAMA_SIF}, model=${AI_MODEL}, port=${LLM_PORT})..."
  apptainer instance start --nv --writable-tmpfs \
    --bind "${OLLAMA_MODELS}:${OLLAMA_MODELS}" \
    "${OLLAMA_SIF}" "${APPTAINER_INSTANCE}"
  apptainer exec "instance://${APPTAINER_INSTANCE}" \
    env OLLAMA_MODELS="${OLLAMA_MODELS}" OLLAMA_HOST="127.0.0.1:${LLM_PORT}" ollama serve \
    > "${OLLAMA_LOG}" 2>&1 &
  SERVER_PID=$!

  echo "[slurm] Waiting for Ollama readiness on 127.0.0.1:${LLM_PORT}..."
  READY=0
  for _ in $(seq 1 40); do
    if curl -sf "http://127.0.0.1:${LLM_PORT}/api/tags" >/dev/null 2>&1; then READY=1; break; fi
    if ! kill -0 "${SERVER_PID}" 2>/dev/null; then
      echo "ERROR: Ollama exited early during startup. See ${OLLAMA_LOG}" >&2
      exit 1
    fi
    sleep 3
  done
  if [[ "${READY}" -ne 1 ]]; then
    echo "ERROR: Ollama did not become ready in time. See ${OLLAMA_LOG}" >&2
    exit 1
  fi

elif [[ "${LLM_RUNTIME}" == "external" ]]; then
  : "${AI_URL:?ERROR: AI_URL must be set in hpc/.env when LLM_RUNTIME=external}"
  : "${AI_MODEL:?ERROR: AI_MODEL must be set in hpc/.env when LLM_RUNTIME=external}"
else
  echo "ERROR: Unknown LLM_RUNTIME='${LLM_RUNTIME}' (expected vllm, ollama, or external)" >&2
  exit 1
fi

# Use parallel requests on vLLM continuous batching (default 4); keep 1 for Ollama.
DEFAULT_WORKERS=1
EXTRA_ARGS=()
if [[ "${LLM_RUNTIME}" == "vllm" ]]; then
  DEFAULT_WORKERS=4
  # Disable reasoning tokens on Qwen3.5 / Qwen3 thinking models when serving via vLLM:
  if [[ "${DISABLE_THINKING:-0}" == "1" ]]; then
    EXTRA_ARGS+=(--disable-thinking)
  fi
fi
WORKERS="${CURATE_WORKERS:-${DEFAULT_WORKERS}}"

echo "[slurm] Scoring air-gapped bundle: ${BUNDLE_PATH}"
echo "[slurm] Shared gate data: ${OPEN_SOURCES_DIR} | Model: ${AI_MODEL} | Endpoint: ${AI_URL} | Workers: ${WORKERS}"
python3 -u "${REPO_DIR}/hpc/curate_batch.py" \
  --score-bundle "${BUNDLE_PATH}" \
  --ai-url "${AI_URL}" \
  --ai-model "${AI_MODEL}" \
  --workers "${WORKERS}" \
  --min-total "${MIN_TOTAL:-16}" \
  --min-content-total "${MIN_CONTENT_TOTAL:-12}" \
  ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"} \
  --out-json "${REPO_DIR}/logs/run-${SLURM_JOB_ID:-local}.json"
