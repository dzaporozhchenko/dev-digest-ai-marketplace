#!/usr/bin/env bash
# Runs the commands in a plan's ```checks block, one "name: command" per line,
# and caches the result until the code or the commands change.
#
# Usage: gates.sh [--check] [--skip <name>]... <plan.md>
#   --check        print the cached result if nothing changed; otherwise run the checks
#   --skip <name>  don't run this check, for example because it needs Docker
#
# Logs and cache are in <git-dir>/sdd-gates/ and are never committed.
# Exit: 0 passed, 1 a check failed, 2 passed but something was skipped, 64 can't run
set -uo pipefail
usage() { sed -n '2,11p' "$0" >&2; exit 64; }

use_cache=0 plan='' skip=$'\n'
while [ $# -gt 0 ]; do
  case "$1" in
    --check) use_cache=1 ;;
    --skip) [ $# -gt 1 ] || usage; skip="$skip$2"$'\n'; shift ;;
    -*) usage ;;
    *) [ -z "$plan" ] || usage; plan=$1 ;;
  esac
  shift
done
[ -f "$plan" ] || { echo "gates: plan not found: ${plan:-none given}" >&2; usage; }
plan="$(cd "$(dirname "$plan")" && pwd -P)/$(basename "$plan")"

# shellcheck source=snapshot.sh
. "$(dirname "${BASH_SOURCE[0]}")/snapshot.sh"
ROOT=$(pwd -P)

checks=$(awk '/^```checks[ \t\r]*$/ { on = 1; next } /^```/ { on = 0 } on && NF && !/^#/' "$plan" | tr -d '\r')
[ -n "$checks" ] || { echo "gates: no \`\`\`checks block in $plan" >&2; exit 64; }
while IFS= read -r line; do
  [[ "$line" =~ ^[A-Za-z0-9_.-]+:\ +[^\ ] ]] || { echo "gates: expected 'name: command', got: $line" >&2; exit 64; }
done <<<"$checks"

# Editing the plan's status or notes must not invalidate the result.
state() { snapshot "${plan#"$ROOT"/}" "$(dirname "${plan#"$ROOT"/}")/$(basename "$plan" .md).notes.md"; }
case "$plan" in "$ROOT"/*) ;; *) state() { snapshot; } ;; esac

tree=$(state) || { echo "gates: can't read the working tree" >&2; exit 64; }
key=$(printf '%s\n%s\n%s' "$tree" "$checks" "$skip" | git hash-object --stdin)
out="$GIT_DIR_ABS/sdd-gates"
mkdir -p "$out"

if [ "$use_cache" = 1 ] && [ "$(sed -n 1p "$out/last" 2>/dev/null)" = "$key" ]; then
  echo "gates: cached, the code hasn't changed"
  sed '1,2d' "$out/last"
  exit "$(sed -n 2p "$out/last")"
fi

results='' status=0
report() { echo "$1"; results="$results$1"$'\n'; }
while IFS= read -r line; do
  name=${line%%:*} command=${line#*: }
  log="$out/$name.log"
  if [[ "$skip" == *$'\n'"$name"$'\n'* ]]; then
    report "SKIP $name"
    [ "$status" = 1 ] || status=2
    continue
  fi
  start=$SECONDS
  # stdin is closed so that a command can't consume the list of checks.
  if CI=1 bash -c "$command" >"$log" 2>&1 </dev/null; then
    report "PASS $name ($((SECONDS - start))s)"
  else
    status=1
    report "FAIL $name ($((SECONDS - start))s), log: $log"
    tail -n 40 "$log" | sed 's/^/    /'
  fi
done <<<"$checks"

if [ "$(state)" = "$tree" ]; then
  printf '%s\n%s\n%s' "$key" "$status" "$results" >"$out/last"
else
  rm -f "$out/last"
  echo "gates: the checks changed files, so the result isn't cached"
fi
exit "$status"
