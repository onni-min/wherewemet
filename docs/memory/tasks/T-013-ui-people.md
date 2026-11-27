---
id: T-013
title: UI: People list, search, person detail
status: ready
lane: b
depends_on: [T-005, T-010]
needs_human: false
blocked_on: ""
spec: "§3.9, §3.4-b"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-013 · UI: People list, search, person detail

## Goal
Find anyone and see the full history with them.

## Spec
§3.9, §3.4-b

## Likely files
app/(tabs)/people/**

## Acceptance criteria
- [ ] `app/(tabs)/people/index.tsx`: search box (live, diacritics-insensitive, via `searchPeople`), filter chips (Unfiled, No note, Not connected yet, tags), sorted by last encounter
- [ ] `app/(tabs)/people/[id].tsx`: name, company/position, connected-on, status, Open in LinkedIn (disabled if no slug), person notes, tags editor, encounter timeline (event, place, time, note; each editable; move to another event), delete with confirm
- [ ] Attach a LinkedIn URL to a person without a slug; if the slug exists elsewhere → merge dialog (3.4-b)
- [ ] Performance check: seed 2,000 people (T-019's seed script, or a temporary local one) and confirm search ≤ 100 ms (3.9-a); record the result in your log
- [ ] Empty states per §6.4; `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
