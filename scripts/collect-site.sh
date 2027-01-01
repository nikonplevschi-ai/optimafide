#!/usr/bin/env bash
# Copies the committed files that belong on the public site into an empty directory.
set -euo pipefail
target="${1:?usage: collect-site.sh <empty target directory>}"
mkdir -p "$target"
if [ -n "$(ls -A "$target")" ]; then
  echo "Target directory is not empty: $target" >&2
  exit 1
fi
git -C "$(dirname "$0")/.." archive HEAD -- . \
  ':(exclude).github' ':(exclude).gitattributes' ':(exclude).gitignore' \
  ':(exclude)cloudflare-worker' ':(exclude)docs' ':(exclude)scripts' ':(exclude)templates' \
  ':(exclude)optimafide-obnovlenie (1)' \
  ':(exclude)README.md' ':(exclude)PHOTO_SOURCES.md' \
  ':(exclude)package.json' ':(exclude)pnpm-lock.yaml' ':(exclude)lighthouserc.json' \
  | tar -x -C "$target"
test -f "$target/index.html" && test -f "$target/_worker.js" && test -f "$target/_headers"
