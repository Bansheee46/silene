#!/usr/bin/env bash
# Full verification pass. Run from the workspace root with test_site dev server up.
set -euo pipefail

node engine/test.mjs
node bench/micro.mjs
node bench/load.mjs
node bench/soak.mjs
node bench/serve.mjs > /tmp/opencode/silene-serve.log 2>&1 &
SERVE_PID=$!
trap 'kill "$SERVE_PID" 2>/dev/null || true' EXIT
sleep 1
node bench/spike-run.mjs
node bench/nokia.mjs
node bench/portability-run.mjs
node bench/verify.mjs
echo "reports written to bench/reports/"
