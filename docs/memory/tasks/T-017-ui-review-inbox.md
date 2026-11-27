---
id: T-017
title: UI: review inbox and event suggestions
status: ready
lane: b
depends_on: [T-009, T-014]
needs_human: false
blocked_on: ""
spec: "§3.7, §3.6"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-017 · UI: review inbox and event suggestions

## Goal
Confirm or dismiss sync suggestions in a few taps.

## Spec
§3.7, §3.6

## Likely files
app/(tabs)/events/review.tsx

## Acceptance criteria
- [ ] `app/(tabs)/events/review.tsx`: every open suggestion, grouped by type; each shows the connection (name, company, connected-on) and the proposed person or event; Confirm / Not them / Not from any event
- [ ] Event detail shows that event's suggestions at the top (the slot from T-014)
- [ ] Events tab badge with the open-suggestion count
- [ ] Confirm and dismiss are instant (optimistic) and persist; dismissed suggestions never come back (3.7-d)
- [ ] Component test: confirming an event suggestion adds the person to the event list
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
