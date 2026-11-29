---
id: T-003
title: Core: LinkedIn payload parser and name guess
status: done
lane: a
depends_on: [T-001]
needs_human: false
blocked_on: ""
spec: "§4.2"
owner: claude-a
claimed_at: "2026-11-29T12:20:34Z"
branch: t/T-003-linkedin-parser
done_at: "2026-11-29T12:24:54Z"
merged_commit: 661d19e
---
# T-003 · Core: LinkedIn payload parser and name guess

## Goal
`parseLinkedInPayload` and `guessNameFromSlug`, implemented exactly per §4.2 with hostile-input tests.

## Spec
§4.2

## Likely files
src/core/linkedin/**

## Acceptance criteria
- [x] `src/core/linkedin/parse.ts` exports `parseLinkedInPayload(input): ParseResult` and the `ParseResult` type per §4.2
- [x] `src/core/linkedin/canonical.ts` exports `canonicalProfileUrl(slug)` and `normalizeSlug(raw)`
- [x] `src/core/linkedin/nameGuess.ts` exports `guessNameFromSlug(slug)` per §4.2.3
- [x] Every case listed in §4.2.2 is a row in a table-driven test, plus ≥ 8 name-guess cases (including `järvinen`, a single long token, an ID-only slug)
- [x] No dependency on React/Expo; ~~uses the WHATWG `URL`~~ uses its own strict splitter `strictUrl.ts`, because RN's global `URL` is not WHATWG (see Notes)
- [x] If `fixtures/qr-payload.txt` exists, a test parses it into the expected slug (test is written and skips until the fixture lands; **verify against fixture**)
- [x] Coverage of `src/core/linkedin` ≥ 95 %
- [x] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Hermes supports `URL` since RN 0.7x; if `URL` behaves differently in Hermes (e.g. `host` edge cases), note it in gotchas and avoid the edge.

## Progress
Done 2026-11-29 (claude-a). 70+ table rows, `src/core/linkedin` line coverage 100 %.
Next step: none. When T-002 commits `fixtures/qr-payload.txt`, run `npm test -- src/core/linkedin`; the skipped fixture test then runs.

## Notes
- **Deviation from the AC: no `new URL()`.** React Native's global `URL` is a regex polyfill (`react-native/Libraries/Blob/URL.js`), not WHATWG. It never throws, doesn't lowercase hosts, and reads `https://evil.io\@www.linkedin.com/` as host `www.linkedin.com` where Node says `evil.io`. Tests in Node would not match the phone. `src/core/linkedin/strictUrl.ts` splits http(s) URLs itself and rejects userinfo (`@`), backslashes, control characters, non-ASCII hosts and IPv6. Rejection is always the safe direction because we only open URLs we build from a slug.
- Bare single tokens without a scheme (`www.linkedin.com/in/x`, `evil.io/?u=…`) are parsed as `https://…`. This is needed for the §4.2.2 case `evil.io/?u=linkedin.com/in/x → not-linkedin`. Text with spaces still needs an explicit `http(s)://`.
- `javascript:`, `data:`, `linkedin://` and other non-http schemes → `invalid / not-linkedin`.
- Trailing punctuation (`.,;:!?)]}'"»”’>`) is stripped from an extracted URL.
- Slugs must match `[\p{L}\p{N}\p{M}_-]{1,100}` after decoding. Anything else (e.g. `%2F`) → `other-linkedin`.
- Legacy `/pub/` canonical URL is rebuilt from the normalized (lowercased) parts, not kept byte-for-byte "as given". LinkedIn paths are case-insensitive.
- Non-profile LinkedIn subdomains (`developer.linkedin.com`) → `other-linkedin`. Its `url` is always rebuilt on `https://www.linkedin.com`.
- Name guess extension: a trailing **all-digit** token of any length is dropped too (`aino-virtanen-2` → `Aino Virtanen`). The spec's rule only covers ≥ 5/6 characters. Capitalization uses `toUpperCase`, not `toLocaleUpperCase`, so a Turkish-locale phone doesn't produce `İ`.
- `hermesc` compiles the `\p{…}` regexes (checked). `String.prototype.normalize` on Hermes is not checked at runtime; T-022's device test should scan/paste a `%C3%A4` slug.
- Log: docs/memory/log/2026-11-29-claude-a-T-003.md
