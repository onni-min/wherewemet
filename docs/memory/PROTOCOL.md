# Multi-agent protocol

How Claude sessions coordinate through git so that (a) work survives any session dying, and (b) two agents never do the same task or overwrite each other.

**`origin/main` is the single source of truth** for task state. Your local view is only as fresh as your last pull.

## 1. Where memory lives
| File | What | Who writes | Conflict risk |
|---|---|---|---|
| `SPEC.md` | What to build | Onni (agents: small clarifications only, noted in the log) | low |
| `docs/memory/STATUS.md` | Snapshot: done, in flight, needs Onni, known issues | every agent, at handoff | medium: keep edits small, pull first |
| `docs/memory/tasks/T-xxx-*.md` | One task: frontmatter state + acceptance criteria + progress | the owner of that task | **none** (one owner at a time) |
| `docs/memory/log/YYYY-MM-DD-<agent>-T-xxx.md` | One file per session per task: what happened, what was learned | that session | **none** |
| `docs/memory/gotchas.md` | Append-only bullet list of traps | anyone | low (append at the end) |
| `docs/decisions/NNNN-*.md` | ADRs | anyone (`proposed`), Onni accepts | low |

## 2. Claiming a task
A task is **claimable** when `status: ready`, every id in `depends_on` is `done`, and `needs_human` is false (or the human part is already done). `scripts/tasks.sh` lists claimable tasks.

1. `git checkout main && git pull --rebase`
2. Prefer tasks in your lane (`lane: a` logic/data, `lane: b` UI, `lane: any`). If your lane has none, take any claimable task.
3. Edit the task's frontmatter: `status: in_progress`, `owner: <agent-id>`, `claimed_at: <ISO time>`, `branch: t/T-xxx-short-name`.
4. `git commit -m "claim(T-xxx): <agent-id>"` touching **only that file**, then `git push origin main`.
5. **If the push is rejected:** `git pull --rebase`. If the task now shows another owner, you lost the race: `git reset --hard origin/main` and go back to step 2. Otherwise push again.
6. Create your branch from the updated main: `git checkout -b t/T-xxx-short-name && git push -u origin HEAD`.

You may hold **one** task at a time. Release a task you're abandoning (status back to `ready`, owner cleared, Progress kept) instead of leaving it claimed.

## 3. Working a task
- Commit in small, green-ish steps. Push the branch after every commit that took real work (at least every ~30 minutes of work).
- Commit message format: `T-xxx: <what>` (`wip(T-xxx): <what>` for a deliberately broken checkpoint).
- Keep `## Progress` in the task file current, **on your branch**: tick ACs, and update the single `Next step:` line.
- Rebase on main regularly (`git pull --rebase origin main`), especially before touching shared files (§6).
- If you discover new work: add a new task file (next free id, `status: ready` or `blocked`) in a separate commit to main. Don't widen your current task.

## 4. Stale claims & takeover
A claim is **stale** if the task has been `in_progress` for over **6 hours** with no new commits on its branch (`git log -1 --format=%cr origin/<branch>`), **or** Onni says the session died.

To take over: claim as in §2, but set `owner: <you>` and add `previous_owner: <them>`. Then check out the **existing** branch, read Progress, Next step and the last log, and continue. Write "Took over from X at <commit>" in your log.

## 5. Handoff (session ending, or task done)
Start this while you still have room. Plan to leave at least ~15% of your context for it.

**Mid-task handoff:**
1. Commit everything (a `wip(T-xxx):` commit is fine) and push the branch.
2. In the task file: tick finished ACs, set `Next step:` to the exact next action ("Implement `nameScore` diacritics case; test file already has failing cases at line 40"), list any half-done things under `## Notes`. Commit and push.
3. Finish your session log (template in `log/README.md`).
4. Keep the task `in_progress` with your owner: it's resumable by you or (after 6 h) takeover.

**Task done:**
1. Every AC ticked. `npm run verify` green (and `npm run smoke` for UI tasks).
2. `git pull --rebase origin main`, re-run verify, then merge: `git checkout main && git merge --ff-only t/T-xxx-...`. If fast-forward fails, rebase the branch again.
3. In the task file set `status: done`, `done_at: <ISO>`, `merged_commit: <sha>`.
4. Update `STATUS.md`: move the task to Done, note anything Onni must know (new setting, manual step, assumption).
5. Push main. Finish your session log. Delete the remote branch (`git push origin --delete t/T-xxx-...`).
6. Look for the next task, if you have room.

## 6. Shared files (pull first, keep edits small, commit separately)
`package.json`, `package-lock.json`, `app.json`, `src/data/migrations/*`, `src/ui/theme.ts`, `src/ui/strings.ts`, `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `STATUS.md`.
- **Dependencies:** add with `npx expo install <pkg>` (it picks SDK-compatible versions). Commit `package.json` and the lockfile together, alone, with message `deps: add <pkg> for T-xxx`. On a lockfile conflict: take main's lockfile, then re-run the install.
- **Migrations:** the next number is `max(existing) + 1` on **main at the time you merge**. If someone merged the same number first, renumber yours before merging. Never edit a merged migration.
- **strings.ts / theme.ts:** add keys; don't reorder or rename existing ones.

## 7. Lanes (parallel work)
- **Lane A: logic & data** (`src/core`, `src/data`, `src/services`). Testable headlessly.
- **Lane B: UI** (`app/`, `src/ui`). Depends on Lane A's interfaces. If an interface you need isn't merged yet, code against the type signature in the SPEC and the task file. Don't implement Lane A's internals yourself.
- With one agent: ignore lanes and follow the dependency order.

## 8. When stuck
- Spec ambiguous → reasonable assumption, recorded in task Notes + log; if it's big, a `proposed` ADR + STATUS "Needs Onni".
- External blocker (needs Onni's phone or account) → set the task to `status: blocked` with `blocked_on:` text, release it, take another.
- The same failure 3 times → stop, write what you tried in the log and in gotchas.md, release or hand off.
