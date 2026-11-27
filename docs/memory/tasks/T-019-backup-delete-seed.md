---
id: T-019
title: Backup export/import, delete all, seed script
status: ready
lane: a
depends_on: [T-005]
needs_human: false
blocked_on: ""
spec: "§3.10, §7.2, §8"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-019 · Backup export/import, delete all, seed script

## Goal
Users can save and restore their data, or wipe it; devs get a seed for performance testing.

## Spec
§3.10, §7.2, §8

## Likely files
src/data/backup.ts, app/(tabs)/settings/data.tsx, scripts/seed.ts

## Acceptance criteria
- [ ] `src/data/backup.ts`: `exportAll()` → versioned JSON `{format:'wherewemet-backup', version:1, exportedAt, tables:{...}}` (no secrets); `importAll(json)` merges by id, idempotent, validates format/version
- [ ] Test: the export contains no `dma_token` or other secure-store values (§7.2); round trip export → wipe → import gives identical rows
- [ ] `deleteAllData()`: drops and recreates the DB and clears secure storage
- [ ] `app/(tabs)/settings/data.tsx`: export (expo-file-system + expo-sharing, with an 'unencrypted' warning), import (document picker, with a summary), delete all (type 'delete' to confirm)
- [ ] `scripts/seed.ts` (dev only): N people, M encounters, K events with realistic names, including Finnish diacritics, for performance checks
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
—

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
