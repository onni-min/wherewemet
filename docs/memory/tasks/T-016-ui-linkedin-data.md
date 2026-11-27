---
id: T-016
title: UI: LinkedIn data (DMA token setup, sync, CSV import)
status: ready
lane: b
depends_on: [T-009, T-015]
needs_human: false
blocked_on: ""
spec: "§3.7 setup, §4.4.2, §4.4.4"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-016 · UI: LinkedIn data (DMA token setup, sync, CSV import)

## Goal
Let Onni connect DMA or import a CSV without reading docs.

## Spec
§3.7 setup, §4.4.2, §4.4.4

## Likely files
app/(tabs)/settings/linkedin.tsx

## Acceptance criteria
- [ ] `app/(tabs)/settings/linkedin.tsx`: a step-by-step DMA guide (copy from T-002 notes, with links opened in the browser), a token paste field (secure text entry), an expiry picker (default +60 days), a 'Test & save' button (one snapshot call; plain-language errors from §4.4.4), status (expires in N days; warning ≤ 7 days)
- [ ] Sync now button with progress and a result summary; last sync time and result
- [ ] CSV import via expo-document-picker → `importCsv` → result summary
- [ ] Remove token (clears secure store)
- [ ] Auto-sync on foreground when `shouldAutoSync` is true (hooked in the root layout), silent on success, a small banner on failure
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
