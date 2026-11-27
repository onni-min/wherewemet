# 0006. Agent workflow: per-task files, claim on main, merge when green
- Status: proposed
- Date: 2026-11-27
- Spec: —

## Context
Implementation is done by Claude sessions that hit context and usage limits, and possibly two at once. Memory must live in the repo, and two agents must not do the same work or clobber each other.

## Decision
See `docs/memory/PROTOCOL.md`. In short: one file per task with YAML frontmatter (`status`, `owner`); claim by committing to `main` and pushing (a push rejection means someone else moved first); work on `t/T-xxx-*` branches pushed often; per-session log files; merge to `main` when `npm run verify` is green.

## Consequences
- + Resumable from any session; merge conflicts are rare, because each task and each log has its own file.
- − Onni reviews after merge rather than before (switch to PRs by changing D9 in SPEC §0).
