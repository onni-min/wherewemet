# CLAUDE.md: start here, every session

You are implementing **wherewemet**, a local-first phone app that remembers who you met, where and when, and hands off to LinkedIn to connect. The product and technical source of truth is [`SPEC.md`](SPEC.md).

This repo is built by Claude sessions that **will** run out of context or usage mid-task, and sometimes **two sessions work at once**. Everything you know must therefore be written to the repo, not kept in your head.

## Boot sequence (do this before anything else)
1. `git fetch --all --prune && git checkout main && git pull --rebase`
2. Read [`docs/memory/STATUS.md`](docs/memory/STATUS.md): current state, what's in flight, what needs Onni.
3. Run `scripts/tasks.sh`: the task board, and which tasks are claimable.
4. Read [`docs/memory/PROTOCOL.md`](docs/memory/PROTOCOL.md) if you haven't this session. It is short and the rules matter.
5. Pick your task:
   - If one is `in_progress` with **your** agent id, or a stale claim you may take over (PROTOCOL §4): resume it. Read its file's `## Progress` and `Next step`, check out its branch, read the last session log for it.
   - Otherwise claim the top claimable task in your lane (PROTOCOL §2).
6. Read the SPEC sections the task lists. Skim [`docs/memory/gotchas.md`](docs/memory/gotchas.md).
7. Start a session log: `scripts/new-log.sh T-xxx`.

## Your agent id
Use the id Onni gave you (`claude-a`, `claude-b`). If none was given: `claude-` followed by the last 6 characters of your session id or URL. Put it in every claim, log and handoff.

## Working rules
- **Commit early, push often**, on your task branch `t/T-xxx-short-name`. Unpushed work is lost when your session dies.
- **Keep the task file's `## Progress` current.** Tick acceptance criteria as they pass and keep a one-line `Next step:` that a fresh Claude could act on cold.
- **Spec is binding.** If it's wrong or ambiguous: choose the most reasonable reading, write it in the task's `## Notes` and your log, and for anything bigger add a `proposed` ADR and list it in STATUS "Needs Onni". Don't silently diverge.
- **Respect the layers** (SPEC §5.2). `src/core` never imports React or Expo.
- **Never** scrape LinkedIn or call undocumented endpoints (ADR-0005). Never log or store the DMA token outside secure storage.
- **Migrations are append-only.** Never edit a merged migration.
- `npm run verify` must be green before merging. For UI tasks, `npm run smoke` too.
- Ask Onni nothing that blocks you. Put questions in STATUS "Needs Onni", proceed on a stated assumption, and keep going.

## Before your session ends (context getting long, usage limit near, or task done)
Follow PROTOCOL §5 "Handoff". Minimum: commit + push the branch, update the task's Progress and `Next step:`, finish your session log, and update STATUS.md if anything changed. Do this **early**: start your handoff while you still have room.

## Useful commands (after T-001)
```
npm run verify        # typecheck + lint + test (must be green to merge)
npm run smoke         # expo export for ios+android (bundling check)
npm test -- src/core  # fast logic tests
npx expo start        # dev server (Onni tests on phone with Expo Go)
scripts/tasks.sh      # task board
scripts/new-log.sh T-xxx
```
