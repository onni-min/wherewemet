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
- Expo SDK: _fill in_
- React Native: _fill in_
- Node: _fill in_
