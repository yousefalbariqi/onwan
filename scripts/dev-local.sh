#!/bin/sh
# Local Cloudflare mode (file uploads work): points the Hyperdrive binding at
# DATABASE_URL from .env.local, then builds and runs `wrangler dev`.
cd "$(dirname "$0")/.." || exit 1
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="$(grep '^DATABASE_URL=' .env.local | cut -d= -f2- | tr -d '"')"
export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE
# Pictures stored online are read from the live site when the local bucket lacks them.
exec npm run dev:worker -- --var MEDIA_FALLBACK_ORIGIN:https://onwan.link "$@"
