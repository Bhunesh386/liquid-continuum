#!/bin/sh
set -eu
npm ci
npm run assets
npm run build
if [ "${TOOLS:-}" = 1 ]; then
  uv tool install graphifyy==0.9.132
  npm install --prefix .cache/optional ctx7@0.13.8
fi
if [ "${BROWSERS:-}" = 1 ]; then npx playwright install chromium firefox webkit; fi
