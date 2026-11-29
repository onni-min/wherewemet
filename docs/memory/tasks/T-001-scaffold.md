---
id: T-001
title: Scaffold Expo app, tooling and CI
status: in_progress
lane: any
depends_on: []
needs_human: false
blocked_on: ""
spec: "§5.1, §5.2, §5.5, §5.7, §9.1"
owner: claude-a
claimed_at: "2026-11-29T12:13:21Z"
branch: t/T-001-scaffold
done_at: ""
merged_commit: ""
---
# T-001 · Scaffold Expo app, tooling and CI

## Goal
A runnable empty Expo app with strict TS, expo-router, lint/format/test, the layer rule and CI, so every later task has a green baseline.

## Spec
§5.1, §5.2, §5.5, §5.7, §9.1

## Likely files
package.json, app.json, tsconfig.json, .eslintrc*, jest.config.*, .github/workflows/ci.yml, app/**

## Acceptance criteria
- [ ] `npx create-expo-app` (TypeScript template, latest stable SDK) at repo root; app name `wherewemet`; existing docs untouched
- [ ] expo-router configured, with the route skeleton from §5.5 as placeholder screens that render the route name
- [ ] `tsconfig` strict + path alias `@/` → `src/`
- [ ] ESLint (expo config) + Prettier; `no-restricted-imports` enforcing §5.2 (core imports nothing from react/expo/src/{data,services,ui}; data/services don't import ui/app)
- [ ] Jest (`jest-expo` preset for RN tests; a node-environment project for `src/core` and `src/data`), with one sample test per project passing
- [ ] `better-sqlite3` dev dependency installed and loading in the node Jest project
- [ ] npm scripts: `typecheck`, `lint`, `format`, `test`, `verify` (= typecheck+lint+test), `smoke` (= `expo export --platform ios --platform android --output-dir /tmp/smoke`)
- [ ] `app.json`: name, slug, scheme `wherewemet`, permission strings + Android permissions per §5.7, `userInterfaceStyle: automatic`
- [ ] `.github/workflows/ci.yml`: Node LTS, `npm ci`, `npm run verify`, `npm run smoke`, plus `npm audit --audit-level=high || true`
- [ ] `.nvmrc`; `.gitignore` covers `node_modules`, `.expo`, `dist`, `/tmp`
- [ ] ADR-0001 'Recorded at scaffold' section filled in (SDK, RN, Node versions)
- [ ] `npm run verify` and `npm run smoke` green locally
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
Don't add feature libraries here except the ones needed for tooling; feature tasks add their own deps (PROTOCOL §6). If create-expo-app adds demo screens/components, delete them.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
