#!/usr/bin/env bash
# NFR performance timing check — measures real timings and logs them.
# It reports numbers only; it does NOT fake a pass/fail verdict.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "[perf] Build timing..."
BUILD_START=$(date +%s%3N)
npm run build --silent > /dev/null
BUILD_END=$(date +%s%3N)
BUILD_MS=$((BUILD_END - BUILD_START))
echo "[perf] production build: ${BUILD_MS} ms"

echo "[perf] Lazy route chunk sizes (gzipped):"
ls -l dist/assets/*.js 2>/dev/null | awk '{printf "  %8d B  %s\n", $5, $9}' | sort -rn | head -8

MAIN=$(ls -S dist/assets/index-*.js 2>/dev/null | head -1)
if [ -n "$MAIN" ]; then
  MAIN_GZ=$(gzip -c "$MAIN" | wc -c)
  echo "[perf] main bundle: $(wc -c < "$MAIN") B raw, ${MAIN_GZ} B gzipped"
  echo "[perf] note: <3s mobile load target depends on network; compare gzipped size against your target bandwidth (e.g. ~750 kB/s on a slow 3G profile)."
fi

echo "[perf] Unit test suite timing (vitest reports its own ms):"
npm test 2>&1 | grep -E "Duration|Tests" || true

echo "[perf] Done — numbers above are measured, not thresholds."
