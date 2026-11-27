# wherewemet

Remember **who** you met, **where**, **when** and **why**. Start an event when you head out, scan people's LinkedIn QR codes through the app, and the next day see everyone you met that night.

Local-first phone app (Expo / React Native). Not affiliated with LinkedIn.

- **What we're building:** [`SPEC.md`](SPEC.md). Start with §0, the decisions to review.
- **How agents work here:** [`CLAUDE.md`](CLAUDE.md) → [`docs/memory/PROTOCOL.md`](docs/memory/PROTOCOL.md)
- **Where things stand:** [`docs/memory/STATUS.md`](docs/memory/STATUS.md) and `scripts/tasks.sh`
- **Decisions:** [`docs/decisions/`](docs/decisions/)
- **Accounts & setup before starting (Onni):** [`docs/SETUP.md`](docs/SETUP.md). No servers or domain needed for v1.

## Push this repo (one-time, Onni)
```bash
# on github.com, logged in as onni-min: create a private repo wherewemet with no README
# use the onni-min key (same recipe as ~/sixbegone; see docs/SETUP.md §2)
git config core.sshCommand "ssh -F /dev/null -i $HOME/.ssh/id_ed25519 -o IdentitiesOnly=yes"
git remote add origin git@github.com:onni-min/wherewemet.git
git push -u origin main
```
Then attach `onni-min/wherewemet` to the Claude sessions that will implement it.

## Kick off implementation
Paste this as the first message of each Claude session (change the id for the second one):

> You are **claude-a** working on onni-min/wherewemet. Clone it, follow CLAUDE.md's boot sequence and keep going through claimable tasks until you're out of room. Do a proper handoff before stopping.

- With **one** agent: it will just follow the dependency order.
- With **two**: start `claude-a` first. Once T-001 is merged, start `claude-b`; it will pick up lane B (UI) while claude-a does lane A (logic/data).
- When a session dies, open a new one with the same first message. It resumes from the task file and the log.

## Run it (after T-001)
```bash
npm install
npx expo start      # scan the QR with Expo Go on your phone
npm run verify      # typecheck + lint + tests
```
