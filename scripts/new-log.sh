#!/usr/bin/env bash
# Create this session's log file. Usage: scripts/new-log.sh T-xxx [agent-id]
set -euo pipefail
cd "$(dirname "$0")/.."
task=${1:?usage: new-log.sh T-xxx [agent-id]}
agent=${2:-${AGENT_ID:-claude}}
f=$(ls docs/memory/tasks/"$task"-*.md 2>/dev/null | head -1) || true
title=$( [[ -n ${f:-} ]] && sed -n 's/^title: //p' "$f" || echo "")
out="docs/memory/log/$(date +%F)-$agent-$task.md"
n=2; base=${out%.md}; while [[ -e $out ]]; do out="$base-$n.md"; n=$((n+1)); done
sha=$(git rev-parse --short HEAD 2>/dev/null || echo none)
cat > "$out" <<LOG
# $(date +%F) · $agent · $task $title

- Started from: $sha
- Ended at: _fill at handoff_  · Task state at end: _in_progress | done | blocked | released_

## Done this session
-

## Decisions / assumptions (and where recorded)
-

## Dead ends & surprises
-

## Next step for whoever continues
-
LOG
echo "$out"
