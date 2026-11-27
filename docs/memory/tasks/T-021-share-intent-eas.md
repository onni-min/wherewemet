---
id: T-021
title: Share-sheet intake and EAS dev build config
status: ready
lane: any
depends_on: [T-012]
needs_human: false
blocked_on: ""
spec: "§5.6"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-021 · Share-sheet intake and EAS dev build config

## Goal
Share a profile from the LinkedIn app straight into Quick capture (dev build only).

## Spec
§5.6

## Likely files
app.json, eas.json, app/capture.tsx, README.md

## Acceptance criteria
- [ ] `expo-share-intent` configured for iOS and Android (text/URL), with the config plugin in `app.json`
- [ ] Shared text routes to `/capture?text=…` and is parsed per §4.2
- [ ] The app still runs in Expo Go: the module is loaded through a guarded dynamic import, and the feature is hidden if unavailable
- [ ] `eas.json` with `development`, `preview` and `production` profiles; README section 'Build a dev client' (the commands Onni runs with his Expo account)
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Building needs Onni's Expo/Apple/Google accounts; the agent only prepares the config and docs. Mark the remaining on-device verification in STATUS 'Needs Onni'.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
