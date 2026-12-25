#!/usr/bin/env bash
# Runs a plugin's evals. They call a model, so they cost money or quota.
#
# Usage: scripts/eval.sh <plugin> [options for `claude plugin eval`]
#
# `claude plugin eval` loads one plugin, and Claude Code disables a plugin whose
# dependencies are missing. The evals therefore run on a copy that declares none.
# shortcut: skills from dependencies are missing in evals. Load the plugins together
# once `claude plugin eval` supports it.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d "plugins/${1:-}/evals" ] || { echo "Usage: scripts/eval.sh <plugin> [options]" >&2; exit 64; }
plugin=$1
shift

copy=$(mktemp -d)
trap 'rm -rf "$copy"' EXIT
cp -R "plugins/$plugin" "$copy/"
jq 'del(.dependencies)' "plugins/$plugin/.claude-plugin/plugin.json" >"$copy/$plugin/.claude-plugin/plugin.json"

claude plugin eval "$copy/$plugin" --trust-plugin --ablation none --output-dir "plugins/$plugin/evals/results" "$@"
