# Session logs

One file per session per task: `YYYY-MM-DD-<agent-id>-T-xxx.md`. Create it with `scripts/new-log.sh T-xxx`. Never edit another session's log. Write a new one instead.

The purpose is the **"why"** and the **"what I learned"** that don't fit in commits: dead ends, surprising behaviour, decisions made under ambiguity. The next Claude reads the latest log for a task before resuming it.

## Template

```md
# <date> · <agent-id> · T-xxx <task title>

- Started from: <commit sha on branch or main>
- Ended at: <commit sha>  · Task state at end: in_progress | done | blocked | released

## Done this session
- …

## Decisions / assumptions (and where recorded)
- …

## Dead ends & surprises
- … (if it's a reusable trap, also add it to ../gotchas.md)

## Next step for whoever continues
- … (same as the task file's `Next step:`)
```
