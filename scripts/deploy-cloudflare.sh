#!/usr/bin/env bash
# Deploy the committed HEAD to Cloudflare Workers (tokrie.in & ramgarh.tokrie.in).
#
# Builds from a clean git worktree so uncommitted work never ships, applies the
# Workers-only Cache Components transform, then builds with OpenNext and
# deploys with Wrangler.
#
# Reads Cloudflare credentials from repo-local .env when present (overriding
# ambient shell vars), plus .env.production.local (Neon URLs etc.).
# Runtime secrets live in the Worker (wrangler secret put / secret bulk).
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/tokrie-cf-XXXXXX")"
cleanup() { git -C "$ROOT" worktree remove --force "$WORK" >/dev/null 2>&1 || rm -rf "$WORK"; }
trap cleanup EXIT

if [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
  # If repo .env uses Global API Key auth, do not inherit a stale ambient API token.
  if [[ -n "${CLOUDFLARE_API_KEY:-}" && -z "${CLOUDFLARE_API_TOKEN_OVERRIDE:-}" ]]; then
    unset CLOUDFLARE_API_TOKEN
  fi
fi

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
