#!/usr/bin/env bash
set -euo pipefail
PORT=3001
# Kill existing process on 3001
if lsof -nP -iTCP:${PORT} -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Killing process on port ${PORT}..."
  lsof -nP -iTCP:${PORT} -sTCP:LISTEN | awk "NR>1{print $2}" | xargs -r kill -9 || true
fi
# Start dev server on 3001
export PORT=${PORT}
npm run dev
