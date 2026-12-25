# Sourced by gates.sh and review-diff.sh.
# Stages the whole working tree, including new files, into a temporary index,
# so that the user's own index and files stay untouched.
ROOT=$(git rev-parse --show-toplevel) || exit 64
cd "$ROOT" || exit 64
GIT_DIR_ABS=$(git rev-parse --absolute-git-dir)
SNAPSHOT_DIR=$(mktemp -d) || exit 64
trap 'rm -rf "$SNAPSHOT_DIR"' EXIT

snapshot() { # snapshot [excluded-path ...]: prints the tree id of the working tree
  local index="$SNAPSHOT_DIR/index" path
  rm -f "$index"
  # -p keeps the time of the index. Git compares it with file times to notice
  # a file that changed right after it was staged without changing its size.
  [ ! -f "$GIT_DIR_ABS/index" ] || cp -p "$GIT_DIR_ABS/index" "$index"
  GIT_INDEX_FILE="$index" git add --all -- . ':(exclude).claude/worktrees' || return 1
  for path in "$@"; do
    GIT_INDEX_FILE="$index" git rm -r --cached --quiet --ignore-unmatch -- "$path" || return 1
  done
  GIT_INDEX_FILE="$index" git write-tree
}
