#!/usr/bin/env bash
#
# Attaches a Postgres to every place that needs it, from a single paste.
#
# The value is asked for after the script starts, so copying the command that
# runs it cannot clobber the clipboard — which is exactly how the first two
# attempts went wrong. Nothing is stored until the migration proves the string
# actually works.
set -euo pipefail

cd "$(dirname "$0")/.."

REPO=JozMaz/scheduler

printf 'Paste the Neon connection string and press Enter.\n'
printf 'Use the direct string, not the one with -pooler in the host.\n\n> '
IFS= read -r raw

url=$(printf '%s' "$raw" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//')

if [ -z "$url" ]; then
  echo "Nothing was pasted. Stopping." >&2
  exit 1
fi

case "$url" in
  postgres://*|postgresql://*) ;;
  *)
    echo >&2
    echo "That is ${#url} characters and does not begin with postgres:// or postgresql://." >&2
    echo "Neon also shows a psql command and a parameters-only view; this needs the" >&2
    echo "plain connection string. Nothing was stored." >&2
    exit 1 ;;
esac

if printf '%s' "$url" | grep -q '[[:space:]]'; then
  echo >&2
  echo "There is a space or a line break inside it, so it was probably pasted wrapped." >&2
  echo "Nothing was stored." >&2
  exit 1
fi

case "$url" in
  *sslmode=*) ;;
  *) echo; echo "Note: no sslmode parameter. Neon normally wants sslmode=require." ;;
esac

echo
echo "Read ${#url} characters. Running the migrations first, so nothing is stored"
echo "unless the string actually works."
echo

DATABASE_URL="$url" npx drizzle-kit migrate

echo
echo "Migrations applied. Storing it where it is needed."

printf '%s' "$url" | npx wrangler secret put DATABASE_URL >/dev/null
echo "  ✓ Cloudflare Worker"

if command -v gh >/dev/null 2>&1; then
  printf '%s' "$url" | gh secret set DATABASE_URL --repo "$REPO"
  echo "  ✓ GitHub Actions"
else
  echo "  ! gh is not installed, so CI still has no DATABASE_URL."
fi

echo
echo "Done. Check it with:"
echo "  curl -s https://scheduler-api.joz-maz-work.workers.dev/v1/health"
