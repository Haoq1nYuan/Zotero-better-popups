#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SRC_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SRC_NAME="$(basename "$SRC_DIR")"
OUTPUT_DIR="$SRC_DIR/outputs"
XPI_PATH="$OUTPUT_DIR/zotero-better-popups.xpi"
SOURCE_ZIP_PATH="$OUTPUT_DIR/zotero-better-popups-source.zip"

mkdir -p "$OUTPUT_DIR"
rm -f "$XPI_PATH" "$SOURCE_ZIP_PATH"

cd "$SRC_DIR"
zip -X -q -r "$XPI_PATH" manifest.json bootstrap.js prefs.js preferences.xhtml README.md

"$SCRIPT_DIR/generate_updates_json.sh"

cd "$(dirname "$SRC_DIR")"
zip -X -q -r "$SOURCE_ZIP_PATH" "$SRC_NAME" \
  -x "$SRC_NAME/outputs/*" \
  -x "$SRC_NAME/.git/*" \
  -x "$SRC_NAME/.DS_Store"

echo "$XPI_PATH"
echo "$SOURCE_ZIP_PATH"
