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

if [[ -f "$ROOT/.env.production.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env.production.local"
  set +a
elif [[ -z "${DATABASE_URL:-}" || -z "${BETTER_AUTH_SECRET:-}" ]]; then
  echo "Missing $ROOT/.env.production.local and build env vars (DATABASE_URL, BETTER_AUTH_SECRET)" >&2
  exit 1
fi

export NODE_ENV=production
export NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL_PROD:-https://tokrie.in}"
export BETTER_AUTH_URL="${BETTER_AUTH_URL_PROD:-https://tokrie.in}"
export NEXT_PUBLIC_APP_NAME="${NEXT_PUBLIC_APP_NAME:-Ramgarh की Tokrie}"

echo "==> worktree of $(git -C "$ROOT" rev-parse --short HEAD) at $WORK"
git -C "$ROOT" worktree add --detach "$WORK" HEAD >/dev/null
if [[ -f "$ROOT/.env.production.local" ]]; then
  cp "$ROOT/.env.production.local" "$WORK/.env.production.local"
fi
# Always install non-symlinked dependencies inside $WORK so @opennextjs/aws copyTracedFiles
# copies real package files and applies server patches (such as patchNextServer).
(cd "$WORK" && pnpm install --frozen-lockfile)

cd "$WORK"
node scripts/cf-strip-cache-components.mjs "$WORK"
node ./node_modules/@opennextjs/cloudflare/dist/cli/index.js build
rm -f "$WORK/.env.production.local"
if [[ "${CF_BUILD_ONLY:-0}" != "1" ]]; then
  node ./node_modules/@opennextjs/cloudflare/dist/cli/index.js deploy
fi
