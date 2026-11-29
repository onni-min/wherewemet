---
id: T-005
title: Data: DB adapter, migrations, repositories
status: in_progress
lane: a
depends_on: [T-001, T-004]
needs_human: false
blocked_on: ""
spec: "§5.3, §5.4, §3.3-d, §3.2-c"
owner: claude-a
claimed_at: "2026-11-29T12:29:48Z"
branch: t/T-005-data-layer
done_at: ""
merged_commit: ""
---
# T-005 · Data: DB adapter, migrations, repositories

## Goal
A persistence layer that every UI task can build on, tested on better-sqlite3 with the same SQL as production.

## Spec
§5.3, §5.4, §3.3-d, §3.2-c

## Likely files
src/data/**

## Acceptance criteria
- [ ] `src/data/db.ts` defines the `Db` interface (§5.4); `db.expo.ts` (expo-sqlite async API, `PRAGMA foreign_keys=ON`, WAL) and `db.node.ts` (better-sqlite3) implement it
- [ ] `src/data/migrations/0001_init.ts` contains exactly the §5.3 schema; the runner applies pending migrations in one transaction and records `schema_migrations`
- [ ] `src/data/events.repo.ts`: `startEvent`, `endEvent`, `getActiveEvent` (applies auto-end via `effectiveEndedAt` and persists it), `listEvents`, `getEvent`, `updateEvent`, `deleteEvent`, `recentEventNames(5)`
- [ ] `src/data/people.repo.ts`: `findBySlug`, `upsertFromCapture({slug?, pendingUrl?, displayName, ...})` (no duplicates per §3.3-d), `getPerson`, `updatePerson`, `setTags`, `deletePerson`, `mergePeople(keepId, dropId)`, `searchPeople(query, filters)` using `search_text`
- [ ] `src/data/encounters.repo.ts`: `addEncounter`, `updateEncounter` (incl. late location fill, §3.3-e), `moveToEvent`, `listForEvent`, `listForPerson`, `findInEvent(personId, eventId)`
- [ ] `src/data/imports.repo.ts`: `upsertImported(rows)` → `{imported, updated, skipped}`, idempotent via `dedupe_key`; `listImported`, `linkImportedToPerson`
- [ ] `src/data/settings.repo.ts`: typed get/set with defaults per §5.3; `dismissSuggestion(key)`, `listDismissed()`
- [ ] `search_text` is maintained on every relevant write (§5.3 rules), with tests proving that searching an encounter note or an event name finds the person
- [ ] `src/data/events-bus.ts`: `dbEvents` emitter; every mutation emits `{tables}`
- [ ] Tests: one active event enforced at DB level, cascades, idempotent import, merge moves encounters and tags, search across diacritics, migration runner idempotent
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Keep SQL in repositories only. All params are bound (`?`); no string-built SQL. Export a `createRepos(db)` factory so the UI and tests share one wiring.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
