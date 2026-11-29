---
id: T-002
title: Spike: verify LinkedIn realities and commit fixtures
status: blocked
lane: any
depends_on: []
needs_human: true
blocked_on: "Waiting on LinkedIn: DMA snapshot 404 (first call 2026-11-29) and Connections export requested 2026-11-29. QR decode and link test not done yet."
spec: "§4.1, §4.3, §9.2"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-002 · Spike: verify LinkedIn realities and commit fixtures

## Goal
Replace the assumptions in §4 with real, anonymized samples, so the parsers are built against reality.

## Spec
§4.1, §4.3, §9.2

## Likely files
fixtures/*, docs/decisions/0007-*.md, SPEC.md (§4 only)

## Acceptance criteria
- [ ] `fixtures/qr-payload.txt`: the decoded payload of the LinkedIn app QR, slug anonymized to `test-person-1a2b3c4d`, query string kept
- [ ] `fixtures/connections.sample.csv`: full preamble + header + 3 anonymized rows
- [ ] `fixtures/dma-connections.sample.json`: one real snapshot page, ≤ 2 anonymized rows, structure untouched
- [ ] `docs/decisions/0007-linkedin-realities.md` (accepted) records: QR format, CSV date format, DMA field names and whether a URL is present, which open-URL form opens the LinkedIn app on iOS and on Android
- [ ] If reality differs from SPEC §4: SPEC updated (changelog entry) and the affected tasks noted in STATUS
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Onni's part (about 20 min):
1. LinkedIn app → search bar QR icon → My code → screenshot → decode with any QR decoder (e.g. `zbarimg` or an online decoder) → paste the text to the agent.
2. LinkedIn → Settings → Data privacy → Get a copy of your data → Connections only → download → give the agent the first ~5 lines (anonymize names and URLs, or let the agent do it locally and commit only anonymized data).
3. https://developer.linkedin.com → Create app → pick the company page **"Member Data Portability (Member) Default Company"** → Products → request "Member Data Portability API (Member)" → Auth/OAuth token tools → generate a token with the portability scope. Then:
   `curl -s 'https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=CONNECTIONS&start=0' -H "Authorization: Bearer $TOKEN" -H 'LinkedIn-Version: 202312' | head -c 3000`
   (A 404 'No data found' is normal at first; retry hours later.)
4. On your phone, tap `https://www.linkedin.com/in/<you>/` in Notes/Messages and see whether the LinkedIn app opens. Also try `linkedin://in/<you>`.

The agent's part: anonymize, commit the fixtures, write ADR-0007, adjust the SPEC. **Never commit the token or real third-party names.**

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
- 2026-11-29 (Onni, recorded by claude-a): DMA personal app and token created. First CONNECTIONS snapshot call returned `404 No data found` (normal for up to 2 days, SPEC §4.4.4); Onni will retry. Connections.csv export requested, waiting for LinkedIn's email. QR decode and link-opening test not done yet. Onni runs this spike; agents don't claim it. The token is never pasted into a session.
