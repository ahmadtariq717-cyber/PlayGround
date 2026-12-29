#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?CAPTURE_URL is required}"
CAPTURE_DIR="${CAPTURE_DIR:?CAPTURE_DIR is required}"
SESSION="omgithub-capture-$$"
OPENED=0

run() { /usr/bin/time -p "$@"; }
cleanup() {
  if [[ "$OPENED" == 1 ]]; then
    run playwright-cli -s="$SESSION" close >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

run mkdir -p "$CAPTURE_DIR"
if run playwright-cli -s="$SESSION" open "$CAPTURE_URL"; then
  OPENED=1
else
  echo "Browser could not open capture URL: $CAPTURE_URL" >&2
  exit 75
fi

# Wait for application startup and the first rendered animation frames.
run sleep 2
if ! run playwright-cli -s="$SESSION" eval '() => ({ready: document.readyState, title: document.title, canvas: !!document.querySelector("canvas"), painted: (() => { const c=document.querySelector("canvas"); if(!c||!c.width||!c.height)return false; try { const x=c.getContext("2d"); const p=x.getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data; return p[3] > 0; } catch(e) { return false; } })()})' >"$CAPTURE_DIR/render-check.json" 2>"$CAPTURE_DIR/render-check.log"; then
  echo 'Browser evaluation failed while checking rendered content.' >&2
  cat "$CAPTURE_DIR/render-check.log" >&2 || true
  exit 75
fi
if ! grep -Eq '"ready"[[:space:]]*:[[:space:]]*"complete"' "$CAPTURE_DIR/render-check.json" || ! grep -Eq '"painted"[[:space:]]*:[[:space:]]*true' "$CAPTURE_DIR/render-check.json"; then
  echo 'The page loaded but did not render its canvas content.' >&2
  cat "$CAPTURE_DIR/render-check.json" >&2 || true
  exit 1
fi

if ! run playwright-cli -s="$SESSION" screenshot --filename="$CAPTURE_DIR/final-desktop.png"; then
  echo 'Desktop screenshot capture failed.' >&2
  exit 75
fi
if ! run playwright-cli -s="$SESSION" resize 390 844; then
  echo 'Browser viewport resize failed.' >&2
  exit 75
fi
run sleep 1
if ! run playwright-cli -s="$SESSION" screenshot --filename="$CAPTURE_DIR/final-mobile.png"; then
  echo 'Mobile screenshot capture failed.' >&2
  exit 75
fi
[[ -s "$CAPTURE_DIR/final-desktop.png" && -s "$CAPTURE_DIR/final-mobile.png" ]] || { echo 'Screenshot output is empty.' >&2; exit 1; }
echo "Captured desktop and mobile views from $CAPTURE_URL into $CAPTURE_DIR"
