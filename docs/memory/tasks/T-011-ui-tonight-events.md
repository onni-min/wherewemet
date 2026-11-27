---
id: T-011
title: UI: Tonight screen and event start/end
status: ready
lane: b
depends_on: [T-004, T-005, T-008, T-010]
needs_human: false
blocked_on: ""
spec: "§3.2, §3.5, §6.2"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-011 · UI: Tonight screen and event start/end

## Goal
Start an event in ≤ 3 taps and see the active-event card; events end manually or automatically.

## Spec
§3.2, §3.5, §6.2

## Likely files
app/(tabs)/index.tsx, app/event-start.tsx

## Acceptance criteria
- [ ] `app/event-start.tsx` per §3.2: name autofocus, recent-name chips, place pre-filled by reverse geocoding (non-blocking), editable start time (≤ 12 h back)
- [ ] Starting while another event is active offers 'End X and start new' (3.2 edge case)
- [ ] Tonight shows both states per §6.2, with tonight's people list (live via `useDbQuery`)
- [ ] End button; auto-end applied on launch, on foreground (`AppState`) and every 60 s while open (3.5-a)
- [ ] On end: schedule the morning reminder if enabled (via T-008 notifications; T-018 handles the tap)
- [ ] Component tests: no-event ↔ active switch; start with location denied still works (3.2 edge)
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
