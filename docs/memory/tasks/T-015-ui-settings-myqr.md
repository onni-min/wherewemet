---
id: T-015
title: UI: Settings and My QR
status: ready
lane: b
depends_on: [T-005, T-010]
needs_human: false
blocked_on: ""
spec: "§3.8, §5.3 settings keys, §6.2"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-015 · UI: Settings and My QR

## Goal
All preferences in one place, plus the My QR screen.

## Spec
§3.8, §5.3 settings keys, §6.2

## Likely files
app/(tabs)/settings/index.tsx, app/my-qr.tsx

## Acceptance criteria
- [ ] `app/(tabs)/settings/index.tsx`: own LinkedIn URL (validated with `parseLinkedInPayload`, stored canonical), My QR entry, LinkedIn data entry (→ T-016 screen; placeholder until then), auto-open LinkedIn toggle, auto-end hours (4–24), morning reminder toggle + time, Data entry (→ T-019 screen; placeholder until then), About (version, privacy summary from §7.1, 'Not affiliated with LinkedIn')
- [ ] `app/my-qr.tsx`: full-screen QR (react-native-qrcode-svg) at max brightness while open (expo-brightness, restored on close); a prompt if no URL is set
- [ ] Settings persist and are read through `settings.repo`
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
T-015 depends on T-003 for URL validation; if it isn't merged yet, accept any https linkedin.com/in URL with a simple check and leave a TODO tied to T-003.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
