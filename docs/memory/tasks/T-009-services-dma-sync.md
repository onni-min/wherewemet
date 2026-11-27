---
id: T-009
title: Services: DMA client and sync orchestrator
status: ready
lane: a
depends_on: [T-005, T-006, T-007, T-008]
needs_human: false
blocked_on: ""
spec: "§3.7, §4.4"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-009 · Services: DMA client and sync orchestrator

## Goal
One `syncLinkedIn()` that fetches (DMA) or accepts (CSV), stores and reconciles, with every error mapped per §4.4.4.

## Spec
§3.7, §4.4

## Likely files
src/services/linkedin/dma.ts, src/services/sync.ts

## Acceptance criteria
- [ ] `src/services/linkedin/dma.ts`: `fetchConnectionsSnapshot({token, fetch})` with paging, header `LinkedIn-Version: 202312`, 500 ms spacing, 15 s timeout per page, and typed errors for each row of §4.4.4
- [ ] `src/services/sync.ts`: `syncFromDma()`, `importCsv(text)`, both → `upsertImported` → `reconcile` → apply auto-matches (fill empty fields, `connected_on`, status) → return `{imported, updated, skipped, autoMatched, suggestions}`; single-flight lock; stores `last_sync_at`/`last_sync_result`
- [ ] `getOpenSuggestions()` and `confirmSuggestion(s)`/`dismissSuggestion(s)` implement the effects in §3.7 (confirming an event suggestion creates the person + an encounter with `source: 'suggestion'`, met_at = event start, location = event location)
- [ ] `shouldAutoSync(now)` per §3.7 (DMA configured and last sync > 6 h ago)
- [ ] Tests with a fake fetch for every error row, paging until 404, idempotent double sync (§3.7-a), and a test that the token never appears in thrown error messages
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
The token comes from `src/services/secrets.ts` only. The error class carries a `kind`, not the raw response body.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
