---
id: T-006
title: Core: CSV and DMA connection parsers
status: done
lane: a
depends_on: [T-001, T-004]
needs_human: false
blocked_on: ""
spec: "§4.4.5, §4.5"
owner: claude-a
claimed_at: "2026-11-29T12:37:04Z"
branch: t/T-006-import-parsers
done_at: "2026-11-29T12:39:43Z"
merged_commit: aeb4f1b
---
# T-006 · Core: CSV and DMA connection parsers

## Goal
Turn LinkedIn exports into normalized `ImportedConnectionInput[]`.

## Spec
§4.4.5, §4.5

## Likely files
src/core/import/**

## Acceptance criteria
- [x] `src/core/import/types.ts`: `ImportedConnectionInput { source, dedupeKey, slug?, firstName, lastName, company?, position?, connectedOn? }`
- [x] `src/core/import/csv.ts`: `parseConnectionsCsv(text)` → `{ rows, skipped }`; skips the preamble; header mapping by name; ignores email; handles BOM, quotes, embedded commas/newlines (papaparse)
- [x] `src/core/import/dma.ts`: `parseDmaConnections(json)` → rows; case-insensitive key mapping; tolerant of unknown keys and missing fields
- [x] `dedupeKey` = slug if a URL is present (via T-003's parser if merged, otherwise a local `normalizeSlug` copy, deduplicated later), else `name:` + normalized first|last|connectedOn
- [x] Tests on the fixtures in `fixtures/` if present, otherwise on hand-written samples matching §4.1, including day-first and month-first files (fixture tests written, skip until T-002 lands; **verify against fixture**)
- [x] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
`papaparse` is pure JS; add it with `npx expo install papaparse` and `@types/papaparse` as a dev dependency.

## Progress
Done 2026-11-29 (claude-a). `src/core/import` 100 % coverage.
Next step: none. When T-002 commits `fixtures/connections.sample.csv` / `fixtures/dma-connections.sample.json`, the skipped fixture tests run; if the DMA shape differs from the assumption, change `snapshotRows`/`FIELD_FOR_KEY` in `dma.ts`/`common.ts`.

## Notes
- (claude-a, T-005) `src/core/import/types.ts` already exists with `ImportSource` and `ImportedConnectionInput` per the first AC; `src/data/imports.repo.ts` uses it. Tick that AC after checking it. (Checked and ticked by claude-a.)
- `parseConnectionsCsv` also returns `headerFound` so the UI can say "this isn't a Connections.csv".
- CSV rows need first name, last name **and** URL (§4.5); DMA rows need only the names (a missing URL there is plausible, so dedupe falls back to `name:first|last|date`).
- A URL that isn't a profile (e.g. `/company/`) keeps the row with a name-based dedupe key.
- An unparseable `Connected On` keeps the row without `connectedOn`.
- DMA key matching ignores case and non-alphanumerics (`First Name`, `first_name`, `firstName`); `profileUrl` is accepted as an alias for `URL`. Numbers are stringified; other value types are ignored.
- DMA input may be a full response (`elements[].snapshotData[]`), one element, or a bare row array.
- Whitespace inside fields is collapsed (an embedded newline in a position becomes a space).
- Log: docs/memory/log/2026-11-29-claude-a-T-006.md
