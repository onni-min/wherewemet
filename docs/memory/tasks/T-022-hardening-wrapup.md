---
id: T-022
title: Hardening, device test script, v1 wrap-up
status: ready
lane: any
depends_on: [T-011, T-012, T-013, T-014, T-015, T-016, T-017, T-018, T-019, T-020]
needs_human: false
blocked_on: ""
spec: "§8, §9.3, §9.4"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-022 · Hardening, device test script, v1 wrap-up

## Goal
Close v1: quality pass and a checklist for Onni.

## Spec
§8, §9.3, §9.4

## Likely files
docs/memory/DEVICE-TEST.md, README.md, assets/*

## Acceptance criteria
- [ ] Accessibility pass: labels, dynamic type XL, contrast (§8); fixes applied
- [ ] Performance pass with the seed script: cold start, search, recap (§8); numbers recorded in the log
- [ ] Every AC in SPEC §3 mapped to a test or a step: `docs/memory/DEVICE-TEST.md` written as a numbered 'do X → expect Y' checklist with boxes
- [ ] Placeholder app icon and splash (simple amber glyph; no LinkedIn branding)
- [ ] README updated: what it is, how to run it, how to test on a phone, privacy summary
- [ ] STATUS: every v1 task done; 'Needs Onni' = run DEVICE-TEST.md
- [ ] `npm run verify` and `npm run smoke` green on main
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
T-002 and T-021 aren't hard dependencies: if they're still open, list them in STATUS as remaining.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
