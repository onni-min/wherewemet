---
id: T-007
title: Core: reconciler
status: ready
lane: a
depends_on: [T-004, T-006]
needs_human: false
blocked_on: ""
spec: "§4.7, §3.7"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-007 · Core: reconciler

## Goal
`reconcile()` per §4.7: auto-matches plus suggestions, deterministic and idempotent.

## Spec
§4.7, §3.7

## Likely files
src/core/reconcile.ts

## Acceptance criteria
- [ ] `src/core/reconcile.ts` exports `reconcile(input): { autoMatches, suggestions }` and the types `Suggestion = NameSuggestion | EventSuggestion`, each with a stable `key`
- [ ] `nameScore(a, b)` exported and unit-tested per §4.7 rule 2
- [ ] All the required tests listed at the end of §4.7
- [ ] A property-style test: running reconcile, applying the auto-matches, then running again yields no new auto-matches
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Input types are plain records (not DB rows) so this stays in `src/core`. T-009 maps DB rows ↔ these types.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
