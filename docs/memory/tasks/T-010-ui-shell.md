---
id: T-010
title: UI: app shell, theme, onboarding
status: ready
lane: b
depends_on: [T-001]
needs_human: false
blocked_on: ""
spec: "§3.1, §6"
owner: ""
claimed_at: ""
branch: ""
done_at: ""
merged_commit: ""
---
# T-010 · UI: app shell, theme, onboarding

## Goal
The navigable skeleton with real styling, data hooks and onboarding, so feature screens just fill in content.

## Spec
§3.1, §6

## Likely files
app/_layout.tsx, app/(tabs)/_layout.tsx, app/onboarding.tsx, src/ui/**

## Acceptance criteria
- [ ] `src/ui/theme.ts` (tokens per §6.3) and `src/ui/strings.ts` (all copy for the shell)
- [ ] Base components in `src/ui/`: `Screen`, `Button` (primary/secondary/destructive, ≥ 48 pt), `TextField`, `ListRow`, `EmptyState`, `Sheet` (modal container), `Chip`, `Banner`
- [ ] `app/_layout.tsx`: opens the DB, runs migrations, provides repos via context (`useRepos()`), and shows a splash until ready; error screen if migrations fail
- [ ] `src/ui/useDbQuery.ts`: `useDbQuery(fn, deps, {tables})` re-runs on matching `dbEvents`
- [ ] Tabs: Tonight, People, Events, Settings with icons, dark-first
- [ ] Onboarding (§3.1) gated by the `onboarded` setting; requests **no** permissions (3.1-b)
- [ ] Accessibility labels on all base components; component test for onboarding → tabs
- [ ] `npm run smoke` green
- [ ] `npm run verify` green; task file, STATUS and session log updated (PROTOCOL §5)

## Implementation notes
If T-005 isn't merged yet: code against the `Db`/repo interfaces from SPEC §5.4 and the T-005 task file, and wire the real implementation once it lands. Don't write repositories here.

## Progress
Next step: Claim this task and read the spec sections above.

## Notes
<!-- assumptions, half-done things, links to logs -->
