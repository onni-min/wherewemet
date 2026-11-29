# 0001. Expo + React Native + TypeScript
- Status: proposed
- Date: 2026-11-27
- Spec: §5.1

## Context
The app needs a camera QR scanner, foreground GPS, local SQLite, secure storage and local notifications on iOS and Android. It should be testable on Onni's phone immediately, and implementable by Claude sessions that can't run a device.

## Decision
Expo (latest stable SDK at T-001; record the exact version below), React Native, TypeScript strict, expo-router. Pure logic is kept in `src/core` so it runs in Node/Jest.

## Consequences
- + One codebase for both platforms; Expo Go allows testing without builds; large library ecosystem.
- + Most logic is testable headlessly.
- − Share-sheet intake needs an EAS dev build (§5.6).
- − Slightly heavier than a native Swift app.

## Recorded at scaffold (T-001)
- Expo SDK: 58 (`expo` ~58.1.0, `expo-router` ~58.0.33), scaffolded 2026-11-29 with `create-expo-app@latest --template default`
- React Native: 0.88.1 (React 19.3.0, TypeScript ~6.0.3)
- Node: 22 LTS (`.nvmrc`; v22.22.2 locally), npm 9
- Routes live in root `app/` per SPEC §5.5. The SDK 58 template defaults to `src/app/`; we moved them because `src/` holds the layers (§5.2).
- Template demo screens, components and demo-only packages (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-image`, `expo-device`, `expo-font`) were dropped. Feature tasks add their own packages.
