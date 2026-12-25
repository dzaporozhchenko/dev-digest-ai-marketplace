#!/usr/bin/env bash
# Runs Claude Code's strict validation on the marketplace and every plugin.
# Strict mode rejects plugins[].owner, which this repository requires, so the
# marketplace is validated as a copy without it. build-index.mjs checks the owner.
set -euo pipefail
cd "$(dirname "$0")/.."

copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
cp -R plugins "$copy/"
mkdir "$copy/.claude-plugin"
jq 'del(.plugins[].owner)' .claude-plugin/marketplace.json >"$copy/.claude-plugin/marketplace.json"

claude plugin validate "$copy" --strict
for dir in plugins/*/; do
  claude plugin validate "$dir" --strict
done
