---
id: T-003
title: Core: LinkedIn payload parser and name guess
status: in_progress
lane: a
depends_on: [T-001]
needs_human: false
blocked_on: ""
spec: "§4.2"
owner: claude-a
claimed_at: "2026-11-29T12:20:34Z"
branch: t/T-003-linkedin-parser
done_at: ""
merged_commit: ""
---
# T-003 · Core: LinkedIn payload parser and name guess

## Goal
`parseLinkedInPayload` and `guessNameFromSlug`, implemented exactly per §4.2 with hostile-input tests.

## Spec
§4.2

## Likely files
src/core/linkedin/**

## Acceptance criteria
- [ ] `src/core/linkedin/parse.ts` exports `parseLinkedInPayload(input): ParseResult` and the `ParseResult` type per §4.2
- [ ] `src/core/linkedin/canonical.ts` exports `canonicalProfileUrl(slug)` and `normalizeSlug(raw)`
- [ ] `src/core/linkedin/nameGuess.ts` exports `guessNameFromSlug(slug)` per §4.2.3
- [ ] Every case listed in §4.2.2 is a row in a table-driven test, plus ≥ 8 name-guess cases (including `järvinen`, a single long token, an ID-only slug)
- [ ] No dependency on React/Expo; uses the WHATWG `URL` (available in Node and Hermes)
- [ ] If `fixtures/qr-payload.txt` exists, a test parses it into the expected slug
- [ ] Coverage of `src/core/linkedin` ≥ 95 %
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Hermes supports `URL` since RN 0.7x; if `URL` behaves differently in Hermes (e.g. `host` edge cases), note it in gotchas and avoid the edge.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
