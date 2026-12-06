#!/usr/bin/env bash
# Deploy the committed HEAD to Cloudflare Workers (tokarie.campusloop.space).
#
# Builds from a clean git worktree so uncommitted work never ships, applies the
# Workers-only Cache Components transform, then builds with OpenNext and
# deploys with Wrangler.
#
# Needs: CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID in the environment, and
# .env.production.local (Neon URLs etc.) in the repo root for the build.
# Runtime secrets live in the Worker (wrangler secret put / secret bulk).
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/tokrie-cf-XXXXXX")"
cleanup() { git -C "$ROOT" worktree remove --force "$WORK" >/dev/null 2>&1 || rm -rf "$WORK"; }
trap cleanup EXIT

if [[ ! -f "$ROOT/.env.production.local" ]]; then
  echo "Missing $ROOT/.env.production.local (needs DATABASE_URL etc. for the build)" >&2
  exit 1
fi

echo "==> worktree of $(git -C "$ROOT" rev-parse --short HEAD) at $WORK"
git -C "$ROOT" worktree add --detach "$WORK" HEAD >/dev/null
cp "$ROOT/.env.production.local" "$WORK/.env.production.local"

cd "$WORK"
pnpm install --frozen-lockfile
node scripts/cf-strip-cache-components.mjs "$WORK"
pnpm exec opennextjs-cloudflare build
pnpm exec opennextjs-cloudflare deploy
