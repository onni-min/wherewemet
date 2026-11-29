---
id: T-006
title: Core: CSV and DMA connection parsers
status: in_progress
lane: a
depends_on: [T-001, T-004]
needs_human: false
blocked_on: ""
spec: "§4.4.5, §4.5"
owner: claude-a
claimed_at: "2026-11-29T12:37:04Z"
branch: t/T-006-import-parsers
done_at: ""
merged_commit: ""
---
# T-006 · Core: CSV and DMA connection parsers

## Goal
Turn LinkedIn exports into normalized `ImportedConnectionInput[]`.

## Spec
§4.4.5, §4.5

## Likely files
src/core/import/**

## Acceptance criteria
- [ ] `src/core/import/types.ts`: `ImportedConnectionInput { source, dedupeKey, slug?, firstName, lastName, company?, position?, connectedOn? }`
- [ ] `src/core/import/csv.ts`: `parseConnectionsCsv(text)` → `{ rows, skipped }`; skips the preamble; header mapping by name; ignores email; handles BOM, quotes, embedded commas/newlines (papaparse)
- [ ] `src/core/import/dma.ts`: `parseDmaConnections(json)` → rows; case-insensitive key mapping; tolerant of unknown keys and missing fields
- [ ] `dedupeKey` = slug if a URL is present (via T-003's parser if merged, otherwise a local `normalizeSlug` copy, deduplicated later), else `name:` + normalized first|last|connectedOn
- [ ] Tests on the fixtures in `fixtures/` if present, otherwise on hand-written samples matching §4.1, including day-first and month-first files
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
`papaparse` is pure JS; add it with `npx expo install papaparse` and `@types/papaparse` as a dev dependency.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
- (claude-a, T-005) `src/core/import/types.ts` already exists with `ImportSource` and `ImportedConnectionInput` per the first AC; `src/data/imports.repo.ts` uses it. Tick that AC after checking it.
