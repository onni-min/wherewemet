# STATUS

> Snapshot of the project. Update at every handoff (PROTOCOL §5). Keep it short; details belong in task files and logs.

**Last updated:** 2026-11-29 by claude-a (end of first session)
**Phase:** 1 — core + data foundations merged (T-001, T-003–T-006). UI lane (T-010) and the reconciler (T-007) are next. Repo pushed to `onni-min/wherewemet` (private).

## Needs Onni
- [ ] Choose the app identifier (reverse-DNS, e.g. `fi.onni.wherewemet`) before T-021's first build. Until then `ios.bundleIdentifier` and `android.package` stay out of `app.json` (Expo Go doesn't need them). If T-021 comes up first, the agent stops at that step and does not invent one.
- [ ] Accept the ADRs yourself (agents leave them `proposed`).
- [ ] Answer Q1 (main test phone) and Q2 (min spec conventions) in SPEC §0. Agents use the stated assumptions meanwhile.
- [ ] T-002 spike, in progress on your side (see T-002 `blocked_on`): retry the DMA snapshot call, wait for the Connections export email, do the QR decode and the link-opening test. The DMA token is never pasted into a session; agents write curl commands for you to run.

## In flight
_(none: every task claude-a claimed is done and merged)_

Next claimable: **T-007** reconciler, **T-008** platform wrappers, **T-019**, **T-020** (lane a); **T-010** app shell (lane b). If a second session starts, it can take T-010 now.

## Done
- **T-006** CSV + DMA connection parsers (aeb4f1b). DMA shape is the §4.4.5 assumption.
- **T-005** data layer (0d0af36): Db adapter (better-sqlite3 + expo-sqlite), migration 0001, repositories, change bus. `db.expo.ts` only runs on a phone, so it is untested until T-010 wires the app.
- **T-004** text/dates/events helpers (5f2ce82). `npm test` runs the node tests twice, under UTC and Europe/Helsinki.
- **T-003** LinkedIn payload parser (661d19e). Uses its own strict URL splitter instead of `new URL()`, because RN's `URL` is not WHATWG (see T-003 Notes). This differs from the task's AC wording; the behaviour matches SPEC §4.2.
- **T-001** scaffold (a58f685): Expo SDK 58, RN 0.88.1, Node 22. `npm run verify` / `npm run smoke` work. Run it: `npm install && npx expo start`, scan with Expo Go.
- Repo created and pushed (`onni-min/wherewemet`, private).
- `docs/SETUP.md`: account and tooling setup. v1 needs no servers, no domain and no Apple Developer membership. The share sheet (T-021) is tested on Android with an APK only. Don't add infrastructure the spec doesn't ask for.

## Verify against fixture (SPEC §9.2)
T-002 fixtures don't exist yet. These tasks are built against the SPEC §4 assumptions and must be re-checked when `fixtures/` lands:
- **T-003** LinkedIn payload parser (QR payload format, V1). A fixture test already exists and skips until `fixtures/qr-payload.txt` lands.
- **T-006** CSV and DMA connection parsers (CSV date format, DMA field names, V2/V3). Fixture tests exist and skip until the files land. DMA mapping lives in `src/core/import/dma.ts` + `common.ts`.
- **T-004** `parseConnectedOn` date formats (V3).
- **T-009** DMA client and sync (response shape, paging, V2).

## Assumptions in effect
- SPEC §0 defaults D1–D11 apply (confirmed by Onni 2026-11-29), including D9: merge straight to main once `npm run verify` is green. ADRs stay `proposed` until Onni accepts them.
- Q1/Q2 open: both platforms must work, iOS tested first; this repo's layout is the convention.
- Until T-002 fixtures exist: the QR payload is a plain `linkedin.com/in/<slug>` URL (maybe with a query string); DMA CONNECTIONS rows use CSV column names (SPEC §4.4.5).
- Push with plain git over SSH (`git@github.com:onni-min/wherewemet.git`). The `gh` CLI on Onni's laptop is logged in as a different account, so don't use it for pushes.

## Known issues
- _(none)_. CI on GitHub Actions works (first green run 2026-11-29, about 1.5 min). If it ever fails for billing reasons, don't debug it: note it here and rely on local `npm run verify`.
