---
id: T-012
title: UI: scan, quick capture, paste/manual add
status: ready
lane: b
depends_on: [T-003, T-005, T-008, T-010]
needs_human: false
blocked_on: ""
spec: "§3.3, §3.4"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-012 · UI: scan, quick capture, paste/manual add

## Goal
The core loop: scan → sheet → one-tap save → LinkedIn opens.

## Spec
§3.3, §3.4

## Likely files
app/scan.tsx, app/capture.tsx

## Acceptance criteria
- [ ] `app/scan.tsx`: CameraView, QR only, torch toggle, Paste link button, debounce (only the first detection counts), inline error for non-LinkedIn codes; permission-denied state explains how to enable it
- [ ] `app/capture.tsx` Quick capture sheet: name pre-filled via `guessNameFromSlug`, note, tags with recent suggestions, event picker (active/unfiled/any past event), met-before banner (3.3 edge case)
- [ ] Save writes the person + encounter **before** opening LinkedIn; location is fetched in parallel and filled late if it arrives within 10 s (3.3-e)
- [ ] Same person scanned again in the same event → opens the existing encounter instead of a duplicate (3.3 edge case)
- [ ] 'Save & open LinkedIn' honours the `auto_open_linkedin` setting (D7); 'Save' never opens anything
- [ ] Short link: saved with `pending_url`; the person shows 'Link pending'
- [ ] Manual add from Tonight/event: paste URL or share text, or just a name (3.4-a); a slug can be attached later with a merge offer (3.4-b; the UI part lives in T-013's person detail, the repo part already exists)
- [ ] Component tests: pre-fill, save without network, met-before banner, non-LinkedIn QR does nothing
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Measure scan → sheet open with a quick `performance.now()` log in dev builds only; note the number in your log for 3.3-a.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
