#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
export PORT

run() {
  /usr/bin/time -p "$@"
}

run test -f package.json
if [[ -f package-lock.json ]]; then
  run npm ci
else
  run npm install
fi
run npm run build
run mkdir -p "$OPENCODE_WEB_DIR"
run node -e 'const fs=require("node:fs"); const p=process.argv[1]; const d=process.argv[2]; fs.writeFileSync(p, JSON.stringify({project:d, directory:`${d}/dist`})+"\n")' "$OPENCODE_WEB_DIR/deployment-output.json" "$PROJECT_DIR"

# Keep the preview server attached to this process so the controller can own it.
run npm run preview -- --host 0.0.0.0 --port "$PORT" --strictPort
