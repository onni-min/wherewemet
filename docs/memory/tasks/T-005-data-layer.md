---
id: T-005
title: Data: DB adapter, migrations, repositories
status: done
lane: a
depends_on: [T-001, T-004]
needs_human: false
blocked_on: ""
spec: "§5.3, §5.4, §3.3-d, §3.2-c"
owner: claude-a
claimed_at: "2026-11-29T12:29:48Z"
branch: t/T-005-data-layer
done_at: "2026-11-29T12:36:46Z"
merged_commit: 0d0af36
---
# T-005 · Data: DB adapter, migrations, repositories

## Goal
A persistence layer that every UI task can build on, tested on better-sqlite3 with the same SQL as production.

## Spec
§5.3, §5.4, §3.3-d, §3.2-c

## Likely files
src/data/**

## Acceptance criteria
- [x] `src/data/db.ts` defines the `Db` interface (§5.4); `db.expo.ts` (expo-sqlite async API, `PRAGMA foreign_keys=ON`, WAL) and `db.node.ts` (better-sqlite3) implement it
- [x] `src/data/migrations/0001_init.ts` contains exactly the §5.3 schema; the runner applies pending migrations in one transaction and records `schema_migrations`
- [x] `src/data/events.repo.ts`: `startEvent`, `endEvent`, `getActiveEvent` (applies auto-end via `effectiveEndedAt` and persists it), `listEvents`, `getEvent`, `updateEvent`, `deleteEvent`, `recentEventNames(5)`
- [x] `src/data/people.repo.ts`: `findBySlug`, `upsertFromCapture({slug?, pendingUrl?, displayName, ...})` (no duplicates per §3.3-d), `getPerson`, `updatePerson`, `setTags`, `deletePerson`, `mergePeople(keepId, dropId)`, `searchPeople(query, filters)` using `search_text`
- [x] `src/data/encounters.repo.ts`: `addEncounter`, `updateEncounter` (incl. late location fill, §3.3-e), `moveToEvent`, `listForEvent`, `listForPerson`, `findInEvent(personId, eventId)`
- [x] `src/data/imports.repo.ts`: `upsertImported(rows)` → `{imported, updated, skipped}`, idempotent via `dedupe_key`; `listImported`, `linkImportedToPerson`
- [x] `src/data/settings.repo.ts`: typed get/set with defaults per §5.3; `dismissSuggestion(key)`, `listDismissed()`
- [x] `search_text` is maintained on every relevant write (§5.3 rules), with tests proving that searching an encounter note or an event name finds the person
- [x] `src/data/events-bus.ts`: `dbEvents` emitter; every mutation emits `{tables}`
- [x] Tests: one active event enforced at DB level, cascades, idempotent import, merge moves encounters and tags, search across diacritics, migration runner idempotent
- [x] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Keep SQL in repositories only. All params are bound (`?`); no string-built SQL. Export a `createRepos(db)` factory so the UI and tests share one wiring.

## Progress
Done 2026-11-29 (claude-a). 60+ data tests on better-sqlite3 with the real migration.
Next step: none. The app wiring (open db, migrate, createRepos with expo-crypto `randomUUID`) belongs to T-010's root layout.

## Notes
- **How to use it (for UI tasks):** `const db = await openExpoDb(); await migrate(db); const repos = createRepos(db, { newId: Crypto.randomUUID });` (`db.expo.ts` is imported directly; `@/data` index is driver-free). Subscribe with `dbEvents.on('change', ({tables}) => …)`.
- **Transactions:** `createDb()` in `db.ts` wraps both drivers. Top-level calls are serialized through one promise queue. `tx` is `BEGIN IMMEDIATE`; nested `tx` is a SAVEPOINT. **Inside `db.tx(async (t) => …)` use only `t`.** Calling the outer `db` there deadlocks.
- Not using expo-sqlite's `withExclusiveTransactionAsync`: it opens a second connection, which would have `foreign_keys` off (the pragma is per connection and can't be set inside a transaction).
- `0001_init.ts` is the §5.3 schema verbatim, except `schema_migrations` is `CREATE TABLE IF NOT EXISTS`, because the runner creates it first to record migrations.
- `newId` is injected into `createRepos` (data can't import services/expo-crypto). `now` is injectable for tests.
- `startEvent` applies auto-end first, then throws `ActiveEventExistsError` (has `.active`) if one is still active. The UI does "End X and start new" as `endEvent` + `startEvent`.
- Extra repo methods beyond the AC: `events.applyAutoEnd()` (returns the event it ended, for scheduling the morning reminder), `people.findByPendingUrl`, `people.getTags`, `people.listTags` (most used first), `encounters.getEncounter`, `encounters.deleteEncounter`, `encounters.listUnfiled`, `settings.getAll`, `settings.ensureFirstLaunchDate`.
- `upsertFromCapture` also dedupes by `pending_url`. It fills an existing person's empty display name but changes nothing else.
- `mergePeople(keep, drop)`: keep's empty fields are filled from drop, notes are joined with a blank line, `connected` wins, drop's tags/encounters/import links move to keep.
- `upsertImported`: a later import never erases a known field (`new ?? old`). `source` keeps its first value. Rows with an empty first/last name count as `skipped`.
- Search uses `LIKE ? ESCAPE '\'` per token on `search_text`. 2,000 people + 5,000 encounters: well under 100 ms in Node (test asserts < 100 ms).
- I created `src/core/import/types.ts` (`ImportedConnectionInput`) here, exactly per T-006's AC, because `imports.repo` needs it. T-006 should use it, not redefine it.
- Log: docs/memory/log/2026-11-29-claude-a-T-005.md
