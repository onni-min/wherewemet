# Architecture Decision Records

Short records of decisions that are expensive to reverse. One file per decision: `NNNN-kebab-title.md`.

- **Status:** `proposed` (needs Onni) → `accepted` → `superseded by NNNN`.
- Agents may write `proposed` ADRs. Only Onni moves one to `accepted`. The exception is ADRs that just *record facts discovered* (versions, spike results); those can be `accepted` right away.
- Never edit the decision of an accepted ADR. Write a new one that supersedes it.

Template:

```md
# NNNN. Title
- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Spec: §x.y

## Context
## Decision
## Consequences
```

| # | Title | Status |
|---|---|---|
| 0001 | Expo + React Native + TypeScript | proposed |
| 0002 | Local-first, no backend in v1 | proposed |
| 0003 | Capture first, then redirect to LinkedIn | proposed |
| 0004 | DMA personal token + CSV fallback for LinkedIn data | proposed |
| 0005 | No scraping or unofficial LinkedIn APIs | proposed |
| 0006 | Agent workflow: per-task files, claim on main, merge when green | proposed |
