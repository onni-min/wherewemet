---
id: T-008
title: Services: platform wrappers
status: ready
lane: a
depends_on: [T-001]
needs_human: false
blocked_on: ""
spec: "§3.2, §3.3-e, §3.5, §4.3, §4.4.2"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-008 · Services: platform wrappers

## Goal
Thin, mockable wrappers around Expo modules, so the UI never calls Expo APIs directly for these.

## Spec
§3.2, §3.3-e, §3.5, §4.3, §4.4.2

## Likely files
src/services/**

## Acceptance criteria
- [ ] `src/services/location.ts`: `getPositionQuick({timeoutMs})` → `{lat,lng,accuracyM} | null` (permission request inside, never throws); `reverseGeocodePlaceName(pos)` → string | null
- [ ] `src/services/linkedin/openProfile.ts` per §4.3 (only builds URLs from a slug)
- [ ] `src/services/openInMaps.ts` (iOS `maps://?ll=` / Android `geo:` with a fallback to an https maps link)
- [ ] `src/services/secrets.ts`: `getDmaToken`, `setDmaToken`, `clearDmaToken` via expo-secure-store; nothing else may import secure-store
- [ ] `src/services/notifications.ts`: `ensurePermission`, `scheduleMorningReminder(event, atMs)`, `cancelForEvent(eventId)`, and a tap handler that returns the eventId (local notifications only)
- [ ] `src/services/haptics.ts`: `success()`, `warning()`
- [ ] Unit tests with jest mocks of the Expo modules, for the permission-denied and timeout paths
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Install each module with `npx expo install` in one deps commit. These wrappers are the only places allowed to import those Expo modules (add to the ESLint restricted list).

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
