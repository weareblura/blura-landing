#!/usr/bin/env bash
# Publish the static site. No secrets. Python 3 is enough.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
python3 "$ROOT/scripts/build.py"
