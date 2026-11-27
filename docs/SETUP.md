# Setup before implementation starts

**v1 needs no servers, no UpCloud, no domain and no DNS.** The app is local-first (ADR-0002). The only outside services are GitHub, LinkedIn's developer portal, Expo, and (only for the share-sheet feature) an Apple Developer account. Everything below is account setup on those, plus your laptop and phone.

Do the steps in the order of the sections. Section 1 has waiting time built in, so start it first.

| # | What | Blocks | Cost | Time |
|---|---|---|---|---|
| 1 | LinkedIn DMA app, token, data export | T-002 (parsers build on assumptions until then) | free | 20 min + up to 2 days waiting |
| 2 | GitHub repo and access | session 1 | free | 10 min |
| 3 | Laptop and phone tooling | testing anything on a phone | free | 15 min |
| 4 | Decisions in SPEC §0 | nothing hard; agents use defaults | — | 15 min |
| 5 | Expo account | T-021 builds | free | 5 min |
| 6 | Android dev build (share sheet); Apple Developer deferred to v2 | T-021 on-device check only | free in v1 | 15 min |
| 7 | Things you do **not** need | — | — | — |

---

## 1. LinkedIn: start today, because LinkedIn is slow

The DMA snapshot can take from ~20 minutes to 2 days to become available after you first consent. The data export also takes time. Start both now so T-002 can run whenever you want it.

### 1a. DMA personal app and token
Your LinkedIn profile location must be in the EU/EEA/CH. Finland is fine.

1. Go to https://developer.linkedin.com → **My apps** → **Create app**.
2. **LinkedIn Page:** pick **"Member Data Portability (Member) Default Company"**. Do not create a company page for this.
3. The form asks for an app name and a logo. Use `wherewemet-dev` and any square image. Do not put "LinkedIn" in the name. I am not sure whether the privacy-policy URL field is required. If it is, leave the app private and use any page you control. Do **not** add a new directory to the hellomin.app site repo for it: that repo publishes every file.
4. **Products** tab → request **Member Data Portability API (Member)**. It should be granted instantly.
5. **Auth** tab → **OAuth 2.0 tools** → create a token with the portability scope. Write down the expiry date it shows. The app asks for it later (SPEC §4.4.2).
6. Test it once:
   ```bash
   read -rs TOKEN   # paste the token, press Enter; keeps it out of shell history
   curl -s 'https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=CONNECTIONS&start=0' \
     -H "Authorization: Bearer $TOKEN" -H 'LinkedIn-Version: 202312' | head -c 3000
   ```
   A `404` with "No data found" is normal at first. Retry a few hours later. A `403` means the product was not granted or your profile is not in the EU.

**Keep the token in your password manager.** Never paste it into a Claude session, a commit, or a task file. For T-002 you anonymize the JSON output and hand over only that.

### 1b. Connections export (the CSV fallback)
LinkedIn → **Settings & Privacy** → **Data privacy** → **Get a copy of your data** → pick **Connections** only → **Request archive**. LinkedIn emails you when it is ready (usually minutes, sometimes up to a day).

### 1c. QR payload and link-opening test
These take 5 minutes and need no waiting. Do them whenever.
- `sudo apt install zbar-tools`, screenshot your QR (LinkedIn app → search bar QR icon → **My code**), then `zbarimg screenshot.png`.
- On the phone, tap `https://www.linkedin.com/in/<you>/` in Notes. Does the LinkedIn app open? Then try `linkedin://in/<you>`.

The full T-002 checklist is in [`tasks/T-002-spike-linkedin-realities.md`](memory/tasks/T-002-spike-linkedin-realities.md). When you have the outputs, open a session and say "do T-002, here is the data". The agent anonymizes and commits.

---

## 2. GitHub repo and access

The repo lives under the `onni-min` account. This laptop's `gh` CLI is logged in as `onni-kin`, so **create the repo in the browser while logged in as `onni-min`**, not with `gh repo create`.

Pushing uses the same recipe as `~/sixbegone`, which already pushes to `onni-min/SixBeGone`: a per-repo `core.sshCommand` that forces `~/.ssh/id_ed25519`. Without it, plain `git@github.com:` uses the `Host github.com` key from `~/.ssh/config` (`~/anan_nettisivut/git_avain`), which is not `onni-min`'s.

```bash
# on github.com, logged in as onni-min: create private repo wherewemet, no README, no .gitignore, no license
cd ~/wherewemet
git config core.sshCommand "ssh -F /dev/null -i $HOME/.ssh/id_ed25519 -o IdentitiesOnly=yes"
git remote add origin git@github.com:onni-min/wherewemet.git
git push -u origin main
```

If the push is refused, check which account the key is: `ssh -F /dev/null -i ~/.ssh/id_ed25519 -T git@github.com`.

**Do not add branch protection on `main`.** The agent protocol (PROTOCOL §2, D9) has agents push claims and merges straight to `main`. A protected `main` breaks claiming. If you want PR review instead, change D9 first.

**Claude Code on the web sessions** (if you run the two agents in the cloud rather than on this laptop): install the Claude GitHub app on the owner account and give it access to `wherewemet`. Without that, the session cannot clone or push. Local sessions on this laptop just use your SSH key.

**GitHub Actions:** T-001 adds `.github/workflows/ci.yml`. A private repo on a free personal account gets 2,000 Actions minutes per month. Check **Settings → Billing** on the owner account before relying on it. The Kin billing block was on the `the-kin-app` org, so a personal account is probably unaffected, but I have not checked. If CI cannot run, nothing breaks: agents already run `npm run verify` locally before every merge.

---

## 3. Laptop and phone

**Laptop (this Kali box):**
- Node: you have v22.22.2. That works. T-001 writes `.nvmrc` with the current LTS; if it picks 24, install it with `nvm install`.
- `better-sqlite3` (used only by tests) compiles a native module if no prebuilt binary matches. Make sure the build tools are present: `sudo apt install build-essential python3`.
- No global `expo` or `eas` install is needed. Everything runs through `npx`.

**Phone:**
- Install **Expo Go** from the App Store or Play Store.
- Expo Go from the store only runs the newest Expo SDK. T-001 scaffolds on the latest stable SDK, so they should match. If Expo Go says "incompatible SDK", update Expo Go first.
- The phone must reach the dev server on port 8081. Same Wi-Fi as the laptop works. If the network isolates clients, or you are out, use `npx expo start --tunnel`.

---

## 4. Decisions in SPEC §0

Agents use the defaults if you do nothing, so this blocks nothing. Two of them are cheaper to settle **before** session 1:

- **D9 merge policy.** It changes how agents work from the first task.
- **App identifier.** The SPEC does not set one. iOS `bundleIdentifier` and Android `package` are fixed once a build is installed or a store listing exists, so choose before T-021's first build. It is reverse-DNS, but you do **not** need to own the domain. Example: `fi.onni.wherewemet`. Tell the T-001 agent the value, or add it to SPEC §5.7.

Also answer Q1 (main test phone) and Q2 (min conventions), and set the ADRs you accept to `accepted`.

---

## 5. Expo account (needed only for T-021)

Free. Sign up at https://expo.dev. Then on the laptop:
```bash
npx eas-cli login
```
That is enough until T-021 is merged. Expo Go testing (everything except the share sheet) needs no account.

---

## 6. Dev builds for the share sheet (T-021, optional for v1)

Only the "share a profile from the LinkedIn app into wherewemet" feature needs a dev build (SPEC §5.6). Every other feature works in Expo Go. You can skip this section and still finish v1.

**Android: no paid account needed.**
```bash
npx eas-cli build --profile development --platform android
```
EAS gives you an APK link. Open it on the phone and allow installing from unknown sources. A Google Play Console account ($25) is only needed for a store listing, which is v2.

**iOS: needs an Apple Developer Program membership ($99/year).**
- **Decided (2026-11-27): no Apple Developer membership for v1.** Test the share sheet on Android (free APK above). Everything else is tested on iPhone through Expo Go. Pay only when shipping to the App Store (v2).
- **When that happens, it goes under Onni's own personal Apple account, not min's Apple team.** Enrol as an **Individual** at https://developer.apple.com/programs/enroll/ with your own Apple ID. That needs no D-U-N-S number and usually takes 24–48 hours.
- When EAS asks you to log in to Apple during the first iOS build, use this personal account and pick its personal team, not min's. Picking the wrong team puts the identifier and certificates under min.
- Then:
  ```bash
  npx eas-cli device:create      # registers your iPhone's UDID (open the link on the phone)
  npx eas-cli build --profile development --platform ios
  ```
- On the iPhone: **Settings → Privacy & Security → Developer Mode → On** (iOS 16+), then reboot.

EAS free tier build credits are enough for a handful of dev builds per month.

---

## 7. What you do not need for v1

| Thing | Why not | When it comes back |
|---|---|---|
| UpCloud server / any backend | No backend in v1 (ADR-0002) | v2: OAuth code exchange for the DMA 3rd-Party product, or sync |
| Domain + DNS | Nothing is hosted. The app identifier does not need a real domain | v2: privacy-policy URL for store listing, OAuth redirect URL, universal links |
| Database hosting | SQLite on the phone | v2 sync |
| Sentry / analytics | Banned in v1 (SPEC §7.1) | v2, with a privacy review |
| Email sending | Nothing sends email | — |
| Map / geocoding API keys | `expo-location` reverse-geocodes with the OS; places open in the phone's maps app | — |
| LinkedIn business verification | Only for the 3rd-Party DMA product | v2 |

If an agent proposes adding any of these, it is going against the spec. It should write a `proposed` ADR, not build it.

---

## Ready-to-start checklist
- [ ] DMA app created, token generated and stored in password manager (1a)
- [ ] Connections export requested (1b)
- [ ] Repo created as `onni-min`, `core.sshCommand` set, `main` pushed, no branch protection (2)
- [ ] Claude GitHub app has access, if using cloud sessions (2)
- [ ] Expo Go on the phone (3)
- [ ] D9 and the app identifier decided (4)
- [ ] Optional: Expo account, Android dev build for the share sheet (5, 6). No Apple membership in v1.
