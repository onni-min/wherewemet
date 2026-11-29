---
id: T-001
title: Scaffold Expo app, tooling and CI
status: done
lane: any
depends_on: []
needs_human: false
blocked_on: ""
spec: "§5.1, §5.2, §5.5, §5.7, §9.1"
owner: claude-a
claimed_at: "2026-11-29T12:13:21Z"
branch: t/T-001-scaffold
done_at: "2026-11-29T12:20:10Z"
merged_commit: a58f685
---
# T-001 · Scaffold Expo app, tooling and CI

## Goal
A runnable empty Expo app with strict TS, expo-router, lint/format/test, the layer rule and CI, so every later task has a green baseline.

## Spec
§5.1, §5.2, §5.5, §5.7, §9.1

## Likely files
package.json, app.json, tsconfig.json, .eslintrc*, jest.config.*, .github/workflows/ci.yml, app/**

## Acceptance criteria
- [x] `npx create-expo-app` (TypeScript template, latest stable SDK) at repo root; app name `wherewemet`; existing docs untouched
- [x] expo-router configured, with the route skeleton from §5.5 as placeholder screens that render the route name
- [x] `tsconfig` strict + path alias `@/` → `src/`
- [x] ESLint (expo config) + Prettier; `no-restricted-imports` enforcing §5.2 (core imports nothing from react/expo/src/{data,services,ui}; data/services don't import ui/app)
- [x] Jest (`jest-expo` preset for RN tests; a node-environment project for `src/core` and `src/data`), with one sample test per project passing
- [x] `better-sqlite3` dev dependency installed and loading in the node Jest project
- [x] npm scripts: `typecheck`, `lint`, `format`, `test`, `verify` (= typecheck+lint+test), `smoke` (= `expo export --platform ios --platform android --output-dir /tmp/smoke`)
- [x] `app.json`: name, slug, scheme `wherewemet`, permission strings + Android permissions per §5.7, `userInterfaceStyle: automatic`
- [x] `.github/workflows/ci.yml`: Node LTS, `npm ci`, `npm run verify`, `npm run smoke`, plus `npm audit --audit-level=high || true`
- [x] `.nvmrc`; `.gitignore` covers `node_modules`, `.expo`, `dist`, `/tmp`
- [x] ADR-0001 'Recorded at scaffold' section filled in (SDK, RN, Node versions)
- [x] `npm run verify` and `npm run smoke` green locally
- [x] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Don't add feature libraries here except the ones needed for tooling; feature tasks add their own deps (PROTOCOL §6). If create-expo-app adds demo screens/components, delete them.

## Progress
All ACs pass (2026-11-29, claude-a): `npm run verify` green (3 suites, 5 tests, src/core coverage 100%), `npm run smoke` exports ios+android, `expo-doctor` 20/20.
Next step: none, task done.

## Notes
- Routes are in root `app/` (SPEC §5.5), not the SDK 58 template's `src/app/`.
- Added a `_layout.tsx` Stack in each of `(tabs)/people`, `(tabs)/events`, `(tabs)/settings` so each tab has its own stack. SPEC §5.5 doesn't list them, but nested routes need them.
- `ios.bundleIdentifier` and `android.package` are deliberately absent (Onni, 2026-11-29). T-021 must stop until Onni chooses one.
- Android `ACCESS_BACKGROUND_LOCATION` is in `blockedPermissions` so no library can add it (§5.7).
- `npm test` runs `jest --coverage` so the §9.1 90 % line threshold for `src/core` is enforced.
- Layer rule (eslint.config.js): core imports no react/expo/data/services/ui/app; data imports no services/ui/app; services import no ui/app. Services may import data (T-009's sync orchestrator needs repositories).
- Don't put test files under `app/`: expo-router treats every file there as a route. The rn Jest project only matches `src/ui` and `src/services`.
- Log: docs/memory/log/2026-11-29-claude-a-T-001.md
