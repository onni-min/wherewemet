# Gotchas

Append-only. One bullet per trap: **what bites**, then **what to do**. Add yours at the bottom with the date and task id.

- (2026-11-27, spec) The DMA endpoints accept only `LinkedIn-Version: 202312`; any other version returns 426. Don't "upgrade" it.
- (2026-11-27, spec) DMA `paging.total` is unreliable. Page until there are no elements or a 404.
- (2026-11-27, spec) LinkedIn's Connections.csv starts with "Notes" lines before the header. Find the header row by name, not by line number.
- (2026-11-27, spec) `expo-share-intent` doesn't work in Expo Go. Guard the import so the app still runs there (SPEC §5.6).
- (2026-11-27, spec) Host checks: parse the URL and compare host suffixes. `includes('linkedin.com')` lets `linkedin.com.evil.io` through.
- (2026-11-29, T-001) The node Jest project transforms TS with `babel-preset-expo`. It must be a top-level devDependency (`npx expo install babel-preset-expo -- --save-dev`); the copy nested under `expo/` isn't found.
- (2026-11-29, T-001) `react-dom` and `react-native-web` must stay in dependencies even though we don't ship web: expo-router's web parts peer-depend on them and `npm install` fails with ERESOLVE without them. Pin `react-dom` to the same version as `react`.
- (2026-11-29, T-001) Never put `*.test.tsx` (or any non-route file) under `app/`. expo-router turns every file there into a route. Component tests go in `src/ui`.
- (2026-11-29, T-001) `@testing-library/react-native` v14: `render()` is async. Write `await render(...)`.
- (2026-11-29, T-003) React Native's global `URL` is **not** WHATWG: it's a regex polyfill that never throws, keeps host case and parses `https://evil.io\@linkedin.com/` differently from Node. Don't use `new URL()` for security decisions in `src/core`; use `src/core/linkedin/strictUrl.ts` (`splitHttpUrl`).
- (2026-11-29, T-003) To check that a regex compiles under Hermes, run `node_modules/hermes-compiler/hermesc/linux64-bin/hermesc -emit-binary -out x.hbc file.js`. There is no Hermes VM in node_modules, so runtime behaviour can't be tested locally.
- (2026-11-29, T-004) Setting `process.env.TZ` inside a Jest test does nothing: the worker keeps its start-up zone. `npm test` runs the node project twice (UTC, Europe/Helsinki). Use `describeInZone()` from `src/core/__tests__/tz.ts` for zone-specific expectations, and keep everything else zone-independent.
- (2026-11-29, T-005) Inside `db.tx(async (t) => …)` use only `t`. The outer `db` serializes calls, so calling it from inside a transaction waits forever (deadlock, shows up as a Jest timeout). Repo helpers take a `q: Db` parameter for this reason.
- (2026-11-29, T-005) Never import `src/data/db.node.ts` (or `better-sqlite3`) from app code. It's a devDependency for Jest only; the app uses `db.expo.ts`.
