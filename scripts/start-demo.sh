#!/usr/bin/env bash
# LEELA one-command demo startup for a clean machine (HWA26-5K4U).
# Installs dependencies if missing, then starts the Vite dev server.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -d node_modules ]; then
  echo "[leela] Installing dependencies (first run only)..."
  npm install
fi

if [ ! -f .env ]; then
  echo "[leela] No .env found — copying .env.example."
  echo "[leela] The app runs fully in Offline Demo Mode without real keys."
  cp .env.example .env 2>/dev/null || true
fi

echo "[leela] Starting dev server on http://localhost:5173 ..."
exec npm run dev
