---
id: T-004
title: Core: normalization, dates and event rules
status: done
lane: a
depends_on: [T-001]
needs_human: false
blocked_on: ""
spec: "§3.2, §3.5, §3.9, §4.7"
owner: claude-a
claimed_at: "2026-11-29T12:25:09Z"
branch: t/T-004-dates-text-events
done_at: "2026-11-29T12:28:59Z"
merged_commit: 5f2ce82
---
# T-004 · Core: normalization, dates and event rules

## Goal
Small pure helpers used everywhere: search normalization, local-date handling, event lifecycle rules.

## Spec
§3.2, §3.5, §3.9, §4.7

## Likely files
src/core/text.ts, src/core/dates.ts, src/core/events.ts

## Acceptance criteria
- [x] `src/core/text.ts`: `normalizeForSearch(s)` (NFD, strip combining marks, lowercase, collapse whitespace), `matchesQuery(text, query)` (every query token is a substring)
- [x] `src/core/dates.ts`: `toLocalDate(epochMs, tz?)` → `YYYY-MM-DD`; `addDays(localDate, n)`; `parseConnectedOn(raw, dayFirst?)` accepting `25 Nov 2026`, `11/25/2026`, `2026-11-25`; `detectDayFirst(rawDates[])` per §4.5
- [x] `src/core/events.ts`: `computeAutoEnd(startedAt, hours)`; `isExpired(event, now)`; `effectiveEndedAt(event, now)`; `eventLocalDateWindow(event)` → `[startDate, endDate + 1]`; `nextMorningReminder(endedAt, 'HH:MM', now)` → epoch ms or null if under 2 h away (§3.5)
- [x] Timezone-safe: tests run with `TZ=Europe/Helsinki` and `TZ=UTC` and cover an event crossing midnight and a DST change (last Sunday of March/October)
- [x] 100 % line coverage for these three files
- [x] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Use `Intl`/`Date` only; no date library unless tests show one is needed (if added, record it in an ADR). For timezone-parametrized tests, set `process.env.TZ` per Jest project or run the test file twice via config.

## Progress
Done 2026-11-29 (claude-a). 100 % line and branch coverage on text.ts, dates.ts, events.ts.
Next step: none.

## Notes
- **Two-zone test run:** `npm test` = `TZ=UTC jest --coverage && TZ=Europe/Helsinki jest --selectProjects node`. Setting `process.env.TZ` inside a Jest test does not change the zone (checked). Zone-specific blocks use `describeInZone()` from `src/core/__tests__/tz.ts`.
- Extra exports beyond the AC: `queryTokens` + `matchesTokens` (tokenize the query once per keystroke for the 100 ms search budget, §3.9-a), `daysBetween` and `localDateTimeToEpoch` (for the reconciler and reminders), `LocalDate` and `EventTimes` types, constants `DEFAULT_AUTO_END_HOURS`, `DEFAULT_REMINDER_TIME`.
- `eventLocalDateWindow` of a still-active event uses `autoEndAt` as its end (the latest it can end). It takes an optional `tz`.
- `nextMorningReminder(endedAt, time, now)`: the first `time` strictly after `endedAt`, in the device zone; null if under 2 h after `now` (past included). Exactly 2 h counts. An invalid `time` setting falls back to 10:00. A time in the spring-forward gap moves forward (JS behaviour).
- `computeAutoEnd` adds real hours, so 12 h after 20:00 on the spring-forward night is 09:00 local.
- `parseConnectedOn` also accepts `Nov 25, 2026`, `25-Nov-2026`, full month names and ISO with a time part. Years outside 1900–2999 → null. **Verify against fixture** (V3) when T-002 lands.
- `toLocalDate(ms, tz)` uses `Intl.DateTimeFormat#formatToParts` only when `tz` is given. The default path uses plain `Date` getters, so the app doesn't depend on Hermes' Intl time-zone support.
- Removed the T-001 placeholder `src/core/index.ts`.
- Log: docs/memory/log/2026-11-29-claude-a-T-004.md
