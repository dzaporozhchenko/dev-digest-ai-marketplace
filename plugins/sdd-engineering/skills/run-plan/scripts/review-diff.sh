#!/usr/bin/env bash
# Writes one review bundle: changed files, an index of line numbers and the full diff,
# including uncommitted and new files. Reviewers read it instead of running git.
#
# Usage: review-diff.sh [base] [path ...]
#   base   compare with the merge base of this ref and HEAD.
#          Default: HEAD if there are uncommitted changes, otherwise the main branch.
#   path   include only these paths
#
# Prints the path of the bundle, which is inside the git directory and never committed.
set -euo pipefail

# shellcheck source=snapshot.sh
. "$(dirname "${BASH_SOURCE[0]}")/snapshot.sh"

main_branch() {
  local ref
  for ref in "$(git symbolic-ref --quiet --short refs/remotes/origin/HEAD || true)" main master; do
    if [ -n "$ref" ] && git rev-parse --verify --quiet "$ref^{commit}" >/dev/null; then echo "$ref"; return; fi
  done
  echo "review-diff: no main branch found, pass a base" >&2
  return 1
}

if [ $# -gt 0 ]; then ref=$1; shift
elif [ -n "$(git status --porcelain -- . ':(exclude).claude/worktrees')" ]; then ref=HEAD
else ref=$(main_branch); fi
base=$(git merge-base "$ref" HEAD)
tree=$(snapshot)

[ $# -gt 0 ] || set -- .
# Generated files are listed but their content is left out.
generated=(':(exclude,glob)**/package-lock.json' ':(exclude,glob)**/pnpm-lock.yaml'
  ':(exclude,glob)**/yarn.lock' ':(exclude,glob)**/bun.lock' ':(exclude,glob)**/Cargo.lock'
  ':(exclude,glob)**/poetry.lock' ':(exclude,glob)**/uv.lock' ':(exclude,glob)**/composer.lock'
  ':(exclude,glob)**/go.sum' ':(exclude,glob)**/*.min.js' ':(exclude,glob)**/*.map')

body="$SNAPSHOT_DIR/body" bundle="$GIT_DIR_ABS/sdd-review.diff"
git diff --no-ext-diff --no-color -U5 "$base" "$tree" -- "$@" "${generated[@]}" >"$body"
files=$(git diff --name-only "$base" "$tree" -- "$@" | wc -l | tr -d ' ')
[ "$files" -gt 0 ] || { echo "review-diff: no changes since $ref" >&2; exit 1; }

{
  echo "# Review bundle"
  echo "Base: $ref ($(git rev-parse --short "$base")). Includes uncommitted and new files."
  echo "Read the index first, then only the parts you need. Line numbers count from \"## Diff\"."
  echo
  echo "## Changed files"
  git diff --no-ext-diff --no-color --stat=160 --summary "$base" "$tree" -- "$@"
  echo
  echo "## Index"
  grep -n '^diff --git ' "$body" | sed -E 's/^([0-9]+):diff --git (.*)$/- +\1  \2/' || true
  echo
  echo "## Diff"
  cat "$body"
} >"$bundle"

diff_line=$(grep -n -m1 '^## Diff$' "$bundle" | cut -d: -f1)
printf '%s\nfiles: %s, lines: %s, the diff starts after line %s\n' \
  "$bundle" "$files" "$(wc -l <"$bundle" | tr -d ' ')" "$diff_line"
