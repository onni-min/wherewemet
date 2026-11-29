---
id: T-004
title: Core: normalization, dates and event rules
status: in_progress
lane: a
depends_on: [T-001]
needs_human: false
blocked_on: ""
spec: "§3.2, §3.5, §3.9, §4.7"
owner: claude-a
claimed_at: "2026-11-29T12:25:09Z"
branch: t/T-004-dates-text-events
done_at: ""
merged_commit: ""
---
# T-004 · Core: normalization, dates and event rules

## Goal
Small pure helpers used everywhere: search normalization, local-date handling, event lifecycle rules.

## Spec
§3.2, §3.5, §3.9, §4.7

## Likely files
src/core/text.ts, src/core/dates.ts, src/core/events.ts

## Acceptance criteria
- [ ] `src/core/text.ts`: `normalizeForSearch(s)` (NFD, strip combining marks, lowercase, collapse whitespace), `matchesQuery(text, query)` (every query token is a substring)
- [ ] `src/core/dates.ts`: `toLocalDate(epochMs, tz?)` → `YYYY-MM-DD`; `addDays(localDate, n)`; `parseConnectedOn(raw, dayFirst?)` accepting `25 Nov 2026`, `11/25/2026`, `2026-11-25`; `detectDayFirst(rawDates[])` per §4.5
- [ ] `src/core/events.ts`: `computeAutoEnd(startedAt, hours)`; `isExpired(event, now)`; `effectiveEndedAt(event, now)`; `eventLocalDateWindow(event)` → `[startDate, endDate + 1]`; `nextMorningReminder(endedAt, 'HH:MM', now)` → epoch ms or null if under 2 h away (§3.5)
- [ ] Timezone-safe: tests run with `TZ=Europe/Helsinki` and `TZ=UTC` and cover an event crossing midnight and a DST change (last Sunday of March/October)
- [ ] 100 % line coverage for these three files
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Use `Intl`/`Date` only; no date library unless tests show one is needed (if added, record it in an ADR). For timezone-parametrized tests, set `process.env.TZ` per Jest project or run the test file twice via config.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
