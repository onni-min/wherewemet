---
id: T-020
title: Short-link resolution
status: ready
lane: a
depends_on: [T-003, T-005]
needs_human: false
blocked_on: ""
spec: "§4.2.4"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-020 · Short-link resolution

## Goal
`lnkd.in` captures become real profiles when online.

## Spec
§4.2.4

## Likely files
src/services/linkedin/resolveShortLinks.ts

## Acceptance criteria
- [ ] `src/services/linkedin/resolveShortLinks.ts`: finds people with `pending_url`, resolves them per §4.2.4 (5 s timeout, ≤ 3 attempts tracked in settings or a column added by a new migration), parses the final URL, sets the slug or merges into the existing person, clears `pending_url`
- [ ] Runs on app foreground when online (no more than once per 10 min)
- [ ] Tests with a fake fetch: success, a redirect to a non-profile, timeout, the attempt cap, merge into an existing slug
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
If an attempt counter needs a column, add migration `000N_shortlink_attempts.ts` (PROTOCOL §6).

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
