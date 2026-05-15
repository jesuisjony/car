#!/usr/bin/env sh
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

TARGETS="
$ROOT_DIR/web/assets/libertador.png
$ROOT_DIR/web/20260512_184729_1.mp4
"

echo "Cleaning legacy waitlist media artifacts..."

for target in $TARGETS; do
  if [ -f "$target" ]; then
    rm -f "$target"
    echo "removed: $target"
  else
    echo "already-missing: $target"
  fi
done

echo "Done."
