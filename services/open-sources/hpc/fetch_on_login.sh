#!/usr/bin/env bash
# =============================================================================
# Stage 1 (UNCC login / data-transfer node with internet):
#   Searches openly licensed catalogs and fetches candidates through the gate,
#   saving a self-contained bundle to shared storage (/scratch/$USER) so the
#   air-gapped GPU compute node can score it with ZERO internet access.
#
# Usage (on hpc.charlotte.edu):
#   chmod +x hpc/fetch_on_login.sh
#   ./hpc/fetch_on_login.sh "prompt injection" "first-year undergraduates"
# =============================================================================
set -euo pipefail

QUERY="${1:-prompt injection}"
AUDIENCE="${2:-first-year undergraduates}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [[ -f "${SCRIPT_DIR}/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${SCRIPT_DIR}/.env"
  set +a
fi

# TODO(HPC): Adjust storage paths if your lab uses /projects/<lab> instead of /scratch/$USER.
SCRATCH_ROOT="${SCRATCH_ROOT:-/scratch/${USER}/open-sources}"
export OPEN_SOURCES_DIR="${OPEN_SOURCES_DIR:-${SCRATCH_ROOT}/gate-data}"
export GATE_FETCH_BACKEND="${GATE_FETCH_BACKEND:-direct}"
export PYTHONIOENCODING="utf-8"

mkdir -p "${SCRATCH_ROOT}/bundles" "${OPEN_SOURCES_DIR}" "${ROOT_DIR}/logs"
if [[ ! -f "${OPEN_SOURCES_DIR}/policy.json" ]]; then
  cp "${ROOT_DIR}/gate/policy.json" "${OPEN_SOURCES_DIR}/policy.json"
  echo "[login] Copied gate/policy.json -> ${OPEN_SOURCES_DIR}/policy.json"
fi

SLUG="$(echo "${QUERY}" | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-' | sed 's/^-//;s/-$//')"
STAMP="$(date +%Y%m%d-%H%M%S)"
BUNDLE="${SCRATCH_ROOT}/bundles/${SLUG:-topic}-${STAMP}.json"

echo "[login] Fetching license-gated candidates for '${QUERY}' (backend=${GATE_FETCH_BACKEND})..."
python3 -u "${ROOT_DIR}/hpc/curate_batch.py" \
  --query "${QUERY}" \
  --audience "${AUDIENCE}" \
  --max-items "${MAX_ITEMS:-10}" \
  --max-per-catalog "${MAX_PER_CATALOG:-3}" \
  --fetch-only \
  --bundle "${BUNDLE}"
