#!/usr/bin/env bash
# Single-Repl build: serve the marketing site at /, the dashboard at /app, and
# the API at /api — all from the one Express server (saas/public).
#
#   website loads first  →  Sign in / Start free trial  →  /login /signup
#   →  hands off to the dashboard at /app
#
# Run from the project root: bash build-single-repl.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "→ building marketing site (web, static export, same-origin API)…"
cd "$ROOT/web"
npm install
# Same-origin: "/" resolves to relative /auth, /billing (empty string would be
# falsy and fall back to a localhost default). Handoff target is the /app mount.
NEXT_PUBLIC_API_BASE="/" NEXT_PUBLIC_APP_URL="/app/" npm run build   # → web/out

echo "→ building dashboard (app, mounted at /app, same-origin API)…"
cd "$ROOT/app"
npm install
BASE=/app/ VITE_API_BASE=/api npm run build                        # → app/dist

echo "→ assembling saas/public…"
PUB="$ROOT/saas/public"
rm -rf "$PUB"
mkdir -p "$PUB/app"
cp -r "$ROOT/web/out/." "$PUB/"        # marketing site at /
cp -r "$ROOT/app/dist/." "$PUB/app/"   # dashboard at /app

echo "✓ done. Start the server:  cd saas && npm start"
echo "  /        marketing site (Sign in → /login → /app)"
echo "  /app/    dashboard"
echo "  /api ... backend"
