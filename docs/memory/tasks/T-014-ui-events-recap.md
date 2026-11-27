---
id: T-014
title: UI: Events list and event recap
status: ready
lane: b
depends_on: [T-005, T-010]
needs_human: false
blocked_on: ""
spec: "§3.6, §6.2"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-014 · UI: Events list and event recap

## Goal
"Who did I meet that night?" in one screen.

## Spec
§3.6, §6.2

## Likely files
app/(tabs)/events/index.tsx, app/(tabs)/events/[id].tsx

## Acceptance criteria
- [ ] `app/(tabs)/events/index.tsx`: events grouped by month (name, place, date, people count), an 'Unfiled' row if any exist, a review banner slot (count from T-009 if merged, else hidden)
- [ ] `app/(tabs)/events/[id].tsx`: header (name, place → open in maps, date/time range, count), people in capture order with time and note first line, a suggestions section slot (filled in T-017), edit event (name, place, times), add person (→ capture with this event preselected), delete event (encounters become unfiled)
- [ ] Unfiled view: the same layout, listing encounters with no event, with 'Move to event'
- [ ] Works offline (3.6-a); ≤ 2 taps from launch (3.6-b)
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
