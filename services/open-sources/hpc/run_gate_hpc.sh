#!/usr/bin/env bash
# =============================================================================
# Starts the open-sources gate HTTP server on Linux / HPC (NO Docker required).
#
# Usage:
#   cp hpc/.env.example hpc/.env    # edit HPC settings first
#   chmod +x hpc/run_gate_hpc.sh
#   ./hpc/run_gate_hpc.sh
#
# Exposing to ActivePieces on another machine safely via SSH tunnel:
#   ssh -L 8088:127.0.0.1:8088 <user>@<hpc-host>
# Then set gateUrl = "http://host.docker.internal:8088" in ActivePieces Step 1.
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${SCRIPT_DIR}/.env"

# Load hpc/.env if present (without overriding already-exported env vars).
if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

# TODO(HPC): Override PYTHON if your cluster requires a conda/module Python 3.10+.
PYTHON="${PYTHON:-python3}"

export GATE_HOST="${GATE_HOST:-127.0.0.1}"
export GATE_PORT="${GATE_PORT:-8088}"
export GATE_FETCH_BACKEND="${GATE_FETCH_BACKEND:-direct}"
export PYTHONIOENCODING="utf-8"

# If OPEN_SOURCES_DIR is set to shared cluster storage, ensure policy.json exists there.
if [[ -n "${OPEN_SOURCES_DIR:-}" ]]; then
  mkdir -p "${OPEN_SOURCES_DIR}"
  if [[ ! -f "${OPEN_SOURCES_DIR}/policy.json" ]]; then
    cp "${ROOT_DIR}/gate/policy.json" "${OPEN_SOURCES_DIR}/policy.json"
    echo "[hpc] Copied default policy.json into ${OPEN_SOURCES_DIR}/policy.json"
  fi
fi

# Require a bearer token when listening beyond loopback.
if [[ "${GATE_HOST}" != "127.0.0.1" && "${GATE_HOST}" != "localhost" && "${GATE_HOST}" != "::1" ]]; then
  if [[ -z "${GATE_API_TOKEN:-}" ]]; then
    echo "ERROR: GATE_HOST=${GATE_HOST} is non-loopback, so GATE_API_TOKEN must be set in hpc/.env." >&2
    echo "Generate one with: python3 -c \"import secrets; print(secrets.token_urlsafe(32))\"" >&2
    exit 1
  fi
fi

echo "[hpc] Starting open-sources gate on http://${GATE_HOST}:${GATE_PORT} (backend=${GATE_FETCH_BACKEND})"
exec "${PYTHON}" -u "${ROOT_DIR}/gate/http_server.py"
