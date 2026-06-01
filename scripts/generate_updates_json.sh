#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SRC_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
OUTPUT_DIR="$SRC_DIR/outputs"
XPI_PATH="$OUTPUT_DIR/zotero-better-popups.xpi"
UPDATES_PATH="$OUTPUT_DIR/updates.json"

REPO_OWNER="Haoq1nYuan"
REPO_NAME="zotero-better-popups"
ADDON_ID="zotero-better-popups"
MIN_VERSION="8.999"
MAX_VERSION="9.*"

if [[ ! -f "$XPI_PATH" ]]; then
  echo "Missing $XPI_PATH. Run scripts/build_xpi.sh first." >&2
  exit 1
fi

VERSION="$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' "$SRC_DIR/manifest.json" | head -1)"
if [[ -z "$VERSION" ]]; then
  echo "Could not read version from manifest.json" >&2
  exit 1
fi

HASH="$(shasum -a 256 "$XPI_PATH" | awk '{print $1}')"
UPDATE_LINK="https://github.com/$REPO_OWNER/$REPO_NAME/releases/download/v$VERSION/zotero-better-popups.xpi"

cat > "$UPDATES_PATH" <<JSON
{
  "addons": {
    "$ADDON_ID": {
      "updates": [
        {
          "version": "$VERSION",
          "update_link": "$UPDATE_LINK",
          "update_hash": "sha256:$HASH",
          "applications": {
            "zotero": {
              "strict_min_version": "$MIN_VERSION",
              "strict_max_version": "$MAX_VERSION"
            }
          }
        }
      ]
    }
  }
}
JSON

echo "$UPDATES_PATH"
