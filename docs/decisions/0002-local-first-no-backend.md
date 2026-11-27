# 0002. Local-first, no backend in v1
- Status: proposed
- Date: 2026-11-27
- Spec: §1.4, §7

## Context
The data is a personal log of other people and locations. A backend adds hosting, auth, GDPR controller duties and attack surface, and v1 doesn't need it: DMA personal tokens can be pasted by the user (ADR-0004).

## Decision
All data lives in on-device SQLite. No accounts, no servers, no analytics. Backups go through JSON export/import.

## Consequences
- + Simple, private, offline.
- − No multi-device. Losing the phone without a backup loses the data, unless OS backups include it.
- Revisit for v2 if the DMA 3rd-Party product (OAuth code exchange needs a server-side secret) or sync is wanted.
