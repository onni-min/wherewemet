---
id: T-018
title: Morning-after reminder deep link
status: ready
lane: any
depends_on: [T-008, T-011, T-014]
needs_human: false
blocked_on: ""
spec: "§3.5"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-018 · Morning-after reminder deep link

## Goal
Tapping the reminder opens that event's recap.

## Spec
§3.5

## Likely files
src/services/notifications.ts, app/_layout.tsx

## Acceptance criteria
- [ ] Notification payload carries `eventId`; tapping it (cold or warm start) navigates to `/events/[id]`
- [ ] The reminder is rescheduled or cancelled if the event is edited, deleted or reopened; the setting turns all reminders off (3.5-b)
- [ ] No reminder when there are 0 people in the event
- [ ] Tests for the scheduling decisions (pure logic in T-004's `nextMorningReminder` plus the service-level calls with mocks)
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
