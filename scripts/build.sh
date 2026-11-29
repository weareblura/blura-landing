#!/usr/bin/env bash
# Copy the static site to dist/. No dependencies and no secrets.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$ROOT/dist"
mkdir -p "$ROOT/dist"
cp -R "$ROOT/site/." "$ROOT/dist/"

if [[ -n "${SITE_ORIGIN:-}" ]]; then
  # Optional. Set SITE_ORIGIN in the Netlify UI when the production domain is known.
  find "$ROOT/dist" -type f \( -name '*.html' -o -name 'robots.txt' -o -name 'sitemap.xml' \) -print0 |
    xargs -0 sed -i "s|https://blura.example|${SITE_ORIGIN%/}|g"
fi

echo "Built $ROOT/dist"
