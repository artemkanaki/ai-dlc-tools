#!/usr/bin/env bash
# Claude Code Stop hook: the agent cannot finish while the gate fails.
#
# Register it in .claude/settings.json with the gate command as its argument:
#   "command": "bash \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/check-on-stop.sh 'make check'"
#
# - Skips when the working tree has no changes: a question-and-answer turn has nothing to check.
# - On failure, exits 2: Claude Code keeps the agent working and feeds it the tail of the output.
# - Gives up after MAX_BLOCKS failed stops in a row, so an agent that cannot fix the gate stops and
#   reports instead of looping; the user sees a warning.

set -uo pipefail

GATE="${1:-}"
MAX_BLOCKS=3
OUTPUT_LINES=80

if [ -z "$GATE" ]; then
  echo '{"systemMessage": "check-on-stop.sh has no gate command; pass it as the hook argument in .claude/settings.json."}'
  exit 0
fi

input="$(cat)"
session_id="$(printf '%s' "$input" | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
counter_file="${TMPDIR:-/tmp}/claude-check-on-stop-${session_id:-unknown}"

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

if [ -z "$(git status --porcelain 2>/dev/null)" ]; then
  rm -f "$counter_file"
  exit 0
fi

if output="$(bash -c "$GATE" 2>&1)"; then
  rm -f "$counter_file"
  exit 0
fi

blocks=$(( $(cat "$counter_file" 2>/dev/null || echo 0) + 1 ))

if [ "$blocks" -gt "$MAX_BLOCKS" ]; then
  rm -f "$counter_file"
  gate_json="${GATE//\\/\\\\}"
  gate_json="${gate_json//\"/\\\"}"
  printf '{"systemMessage": "%s still fails after %s attempts; the agent stopped without a green gate."}\n' "$gate_json" "$MAX_BLOCKS"
  exit 0
fi

echo "$blocks" > "$counter_file"
{
  echo "${GATE} failed (attempt ${blocks} of ${MAX_BLOCKS}). Fix the cause; never disable a rule, loosen a config or skip a test to pass."
  echo "If the failure is outside your change or you cannot fix it, say so in your reply."
  echo
  echo "$output" | tail -n "$OUTPUT_LINES"
} >&2
exit 2
