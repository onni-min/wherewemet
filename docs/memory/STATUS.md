# STATUS

> Snapshot of the project. Update at every handoff (PROTOCOL §5). Keep it short; details belong in task files and logs.

**Last updated:** 2026-11-27 by claude (spec author)
**Phase:** 0 — spec written, awaiting Onni's review. **No code yet.**

## Needs Onni
- [ ] Work through [`docs/SETUP.md`](../SETUP.md): LinkedIn DMA app + export (start first, LinkedIn is slow), repo owner + push, Expo Go, app identifier.
- [ ] Review `SPEC.md` §0 decisions D1–D11; accept or change them (and set the ADRs to `accepted`).
- [ ] Answer Q1 (main test phone) and Q2 (min spec conventions) in SPEC §0.
- [ ] Create the GitHub repo `onni-min/wherewemet` (private) and push this repo (see README "Push this repo").
- [ ] Give each implementing session an agent id (`claude-a`, `claude-b`) in its first message.
- [ ] T-002 spike: ~20 min with your phone and LinkedIn account (SPEC §9.2). Can happen in parallel with T-001…T-007.

## In flight
_(none)_

## Done
_(none)_

## Assumptions in effect
- SPEC §0 defaults D1–D11 apply until Onni changes them.
- Until T-002 fixtures exist: the QR payload is a plain `linkedin.com/in/<slug>` URL (maybe with a query string); DMA CONNECTIONS rows use CSV column names (SPEC §4.4.5).

## Known issues
_(none)_
