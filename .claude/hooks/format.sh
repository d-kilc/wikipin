#!/bin/sh
# Formats the file Claude just changed. Claude Code describes the change as JSON on standard input.
cd "$CLAUDE_PROJECT_DIR" || exit 0
file=$(jq -r '.tool_input.file_path // empty')

# Biome is called directly because going through pnpm takes ten times as long. Its errors are
# ignored because a file can be half finished here. The checks before each commit catch the rest.
case "$file" in
  "$CLAUDE_PROJECT_DIR"/*)
    node_modules/.bin/biome format --write --files-ignore-unknown=true "$file" >/dev/null 2>&1 || true
    ;;
esac
