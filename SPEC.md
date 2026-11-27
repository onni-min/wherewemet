# wherewemet — Product & Technical Spec

> **Status:** Draft v0.1 for Onni's review (2026-11-27)
> **Owner:** Onni
> **Implementers:** Claude sessions (one or two in parallel). See [`CLAUDE.md`](CLAUDE.md) and [`docs/memory/PROTOCOL.md`](docs/memory/PROTOCOL.md).
>
> Section numbers (§) are stable. Tasks, ADRs and commits refer to them, so don't renumber sections — add new ones at the end of their parent section.

---

## 0. Review first: decisions that need Onni's call

Everything below is written as if these defaults were accepted. Change the default by editing this table (and the linked ADR). Agents treat the **Default** column as binding until it changes.

| # | Decision | Default | Alternatives | ADR |
|---|---|---|---|---|
| D1 | App name | **wherewemet** (lowercase, working name; can't contain "LinkedIn") | metlog, nightcap, … | — |
| D2 | Stack | **Expo + React Native + TypeScript**: iOS and Android from one codebase, testable in Expo Go on day 1 | Native Swift (iOS only), PWA (no iOS share-sheet target) | [0001](docs/decisions/0001-expo-react-native.md) |
| D3 | Backend | **None in v1.** Everything stays local on the phone. | Small backend for sync/accounts (v2) | [0002](docs/decisions/0002-local-first-no-backend.md) |
| D4 | How people get captured | **Capture first, then redirect.** Scan in *our* app → log who/when/where → open LinkedIn to connect | Rely on LinkedIn data only (not possible in real time) | [0003](docs/decisions/0003-capture-first-redirector.md) |
| D5 | LinkedIn data source | **DMA Member Data Portability (Member)** with a personal token pasted into Settings, plus a **CSV import** fallback | DMA 3rd-Party product (needs business verification and a backend, v2) | [0004](docs/decisions/0004-dma-personal-token.md) |
| D6 | Scraping / unofficial APIs | **Never** | — | [0005](docs/decisions/0005-no-scraping.md) |
| D7 | After a scan | **Open LinkedIn automatically** (setting, default ON) | Show a button only | — |
| D8 | Event auto-end | **12 h after start** (setting) | Fixed time such as 06:00 | — |
| D9 | Merge policy for agents | **Merge to `main` directly once `npm run verify` is green.** Onni reviews commits after the fact. | A PR per task for Onni to review | [0006](docs/decisions/0006-agent-workflow.md) |
| D10 | Repo visibility | **Private** | Public | — |
| D11 | Test device | **Onni's phone via Expo Go**, then a dev build for share-sheet (§5.6) | — | — |

Open questions for Onni (agents: don't block on these; use the stated assumption):
- **Q1** iPhone or Android as the main test phone? *Assumption: both must work, iOS tested first.*
- **Q2** Does min have spec conventions this repo should copy (file layout, frontmatter, task format)? *Assumption: the layout in this repo. Restructure later if needed.*

---

## 1. Problem & vision

### 1.1 Problem
You meet people at events, scan their LinkedIn QR codes and connect. Three months later your network list is a wall of names, and you can't remember **who** someone is, **why** you connected, **when** it was, or **where** you met.

LinkedIn records only the date of a connection. It doesn't record the event, the place, or what you talked about.

### 1.2 Vision
A slim phone app you open at the start of a night out:

1. **Start an event** — "Slush afterparty", location taken automatically.
2. **Scan people's LinkedIn QR codes through the app.** The app logs the moment and the place, then sends you on to LinkedIn to hit *Connect*.
3. **Add a few words per person** if you want ("works on robotics, wants intro to Nao").
4. **The next day**, open the event and see everyone you met that night. If you connected with someone without scanning, the app's LinkedIn sync shows you that you connected with them that night and asks whether they were from this event.

### 1.3 Goals (v1)
- G1 Capturing a person takes **≤ 5 seconds and ≤ 2 taps** after the camera opens.
- G2 You can find anyone by **event, place, date, name, company or note**.
- G3 Works **fully offline**; nothing leaves the phone except calls you start yourself to LinkedIn.
- G4 The recap of a past event answers "who did I meet at X?" in one screen.
- G5 Sync gets connections you made without scanning back into the right event.

### 1.4 Non-goals (v1)
- Sending connection requests, messages or anything else to LinkedIn on the user's behalf. The LinkedIn app does that.
- Fetching other people's profiles, photos or headlines from LinkedIn (no API allows it; scraping is banned, §4.6).
- Accounts, cloud sync, multiple devices, sharing between users.
- Calendar integration, CRM features, follow-up sequences.
- Background location tracking.

### 1.5 Success criteria
Onni uses it at 3 real events and can answer "who did I meet at <event>?" for each one, a week later, without opening LinkedIn.

---

## 2. Concepts & glossary

| Term | Meaning |
|---|---|
| **Event** | A named time window with an optional place, e.g. "Slush 2026 afterparty". At most one is **active** at a time. |
| **Person** | Someone you met. Usually tied to one LinkedIn profile, identified by its **slug** (`linkedin.com/in/<slug>`). |
| **Encounter** | One meeting with a person: a time, an optional place, an optional event, an optional note. One person can have several. |
| **Capture** | The act of creating an encounter: scanning a QR, pasting a link, manual entry, or confirming a sync suggestion. |
| **Unfiled** | Encounters with no event. |
| **Imported connection** | A row from LinkedIn data (CSV or DMA): name, company, position, connection date, and the profile URL if present. |
| **Reconcile** | Matching imported connections to people and events, so the app can make suggestions. |
| **Suggestion** | Something the reconciler proposes and the user confirms or dismisses, e.g. "You connected with Aino Virtanen on 26 Nov — were they from *Slush afterparty*?" |

---

## 3. User flows

Each flow lists its steps, edge cases and acceptance criteria (AC). Tasks link to these AC.

### 3.1 First launch / onboarding
1. Three short slides: what the app does; that everything stays on the phone; which permissions it needs and why (camera, location, notifications).
2. Optional: "Your LinkedIn profile URL" (used for My QR, §3.8). Can be skipped.
3. Lands on **Tonight**.

AC:
- 3.1-a Onboarding is shown once. A flag is stored in settings.
- 3.1-b The app asks for no permission until the feature that needs it is first used. Camera is asked on first scan, location on first event start or capture, notifications on first event end.

### 3.2 Start an event
1. Tonight → **Start event**.
2. Sheet: **Name** (required, autofocus, placeholder "Where are you tonight?"), **Place** (pre-filled from reverse geocoding of the current position, editable), and the start time (defaults to now, editable down to 12 h in the past for "I forgot to start it").
3. **Start** → the event becomes active. Tonight shows the active-event card.

Edge cases:
- Location permission denied or no fix within 5 s: start without coordinates. Place stays an empty editable text field. Never block.
- An event is already active: offer "End *X* and start new".
- Name suggestions: the last 5 event names as chips, for recurring meetups.

AC:
- 3.2-a An event can be started in ≤ 3 taps plus typing the name.
- 3.2-b Coordinates are stored if available, along with their accuracy.
- 3.2-c Only one active event can exist (enforced in the data layer, not just the UI).

### 3.3 Capture by scanning (the main flow)
1. Big **Scan** button on Tonight. It also works with no active event.
2. Camera opens, set to QR codes only. There's a torch toggle (events are dark) and a **Paste link** fallback.
3. A QR code is detected → payload parsed (§4.2):
   - **LinkedIn profile** → go to step 4.
   - **Other content** → inline error "Not a LinkedIn profile code". Scanning continues; nothing gets opened.
4. Light haptic. The **Quick capture** sheet opens:
   - Name, pre-filled from the slug (§4.2.3), editable
   - Note (optional, one line, expands)
   - Tags (optional chips; recent tags offered)
   - Event: the active event, or "Unfiled" (tap to change)
   - Buttons: **Save & open LinkedIn** (primary) and **Save**
5. Save → the encounter is stored with `met_at = now` and the current location, fetched in parallel while the sheet is open. If "auto-open LinkedIn" is ON (D7), the profile opens in the LinkedIn app (§4.3).
6. Coming back to the app shows Tonight with the new person at the top of the list.

Edge cases:
- **Already met this person** (same slug): the sheet shows "Met before: *Slush 2025*, 14 Nov 2025" and saving adds a new encounter to the same person. A second scan of the same person within the same event doesn't create a duplicate. It opens their existing encounter for editing.
- **Short link** (`lnkd.in/...`): save with `slug = null` and `pending_url` set. Resolve when online (§4.2.4).
- **No network**: everything works. Opening LinkedIn just opens the LinkedIn app, which handles being offline itself.
- The QR is scanned several times in one second: debounce, only the first detection counts.

AC:
- 3.3-a From the camera spotting a valid code to the sheet being open: ≤ 500 ms on a mid-range phone.
- 3.3-b Save & open LinkedIn takes exactly 1 tap after the sheet opens, with name pre-filled. Goal G1.
- 3.3-c A QR code that isn't LinkedIn never causes a URL to open.
- 3.3-d No duplicate person is created for the same slug.
- 3.3-e Capture never waits on location. A fix that arrives late is written to the encounter afterwards, if it comes within 10 s.

### 3.4 Capture manually
From Tonight or an event → **Add person** → paste a LinkedIn URL or share text, or type just a name. Same Quick capture sheet. A person with no slug is allowed (someone without LinkedIn, or "I'll find them later").

AC:
- 3.4-a Pasting arbitrary share text such as "Check out Aino Virtanen's profile on LinkedIn https://www.linkedin.com/in/aino-v" extracts the URL.
- 3.4-b The person can be linked to a LinkedIn URL later from their detail screen. If that slug already belongs to another person, offer to merge the two.

### 3.5 End an event
- Manually from the active-event card (**End**), or
- automatically at `auto_end_at` (default start + 12 h, D8). The app applies this on launch or foreground and on a timer while open. `ended_at = auto_end_at`, not the time the app was opened.
- On end, a local notification is scheduled for the next morning (default 10:00; skipped if that's less than 2 h away): "You met 6 people at *Slush afterparty*. Add notes or sync with LinkedIn." Tapping it opens the event recap.

AC:
- 3.5-a An event that was auto-ended shows the correct end time.
- 3.5-b The morning notification can be turned off in Settings.

### 3.6 Recap: "who did I meet that night?"
Events tab → event → **Event detail**:
- Header: name, place (tap → open in the phone's maps app with the coordinates), date and time range, people count.
- Its people, in capture order: name, company or headline if known, the note's first line, the time ("23:41").
- **Suggestions for this event** (from §3.7), if there are any, shown at the top.
- Actions: edit the event, add a person, open each person's LinkedIn.

AC:
- 3.6-a The recap needs no network.
- 3.6-b It's reachable in ≤ 2 taps from launch: Events → event.

### 3.7 LinkedIn sync & reconcile
**Setup** (Settings → LinkedIn data):
- **Option A, DMA (EU/EEA/CH only):** a step-by-step guide (in-app text and a link) to create the personal DMA app, generate a token in LinkedIn's developer portal and paste it. The app stores it in secure storage, makes one test call and shows when the token expires.
- **Option B, CSV import (any region):** pick `Connections.csv`, or the export ZIP if that's easy; otherwise the CSV only. Parse it (§4.5).

**Running a sync**: manually ("Sync now"), and automatically on app foreground if DMA is set up and the last sync was over 6 h ago. Imports are idempotent.

**Reconcile** (§4.7) produces:
1. **Auto-matches**: the imported connection's slug equals a person's slug. The person gets name, company and position if those are empty, and `connected_on`; status becomes *connected*. No question asked.
2. **Name suggestions**: no slug is available, but the name is similar and the dates line up. "Is *Aino Virtanen (Reaktor)* the *Aino* you met at Slush?" → Confirm / Not them.
3. **Event suggestions**: a connection dated within an event's window that matches no person. "You connected with *Mikko K.* on the night of *Slush afterparty*. Did you meet them there?" → Yes, add to event / No / Not from any event.

**Review inbox**: one list of all open suggestions. A badge on the Events tab shows the count. Event detail also shows that event's own suggestions.

AC:
- 3.7-a Running the same import twice creates no new rows and no new suggestions.
- 3.7-b Nothing merges without the user's confirmation, except an exact slug match.
- 3.7-c Old connections (connected more than 1 day before the app's first launch) are stored and searchable but **never** turned into suggestions.
- 3.7-d A dismissed suggestion never comes back.
- 3.7-e Every DMA failure (§4.4.4) shows a plain-language message and leaves existing data untouched.

### 3.8 My QR
Settings or Tonight → **My QR**: a full-screen QR code of your own LinkedIn URL at maximum brightness. Other people can scan it with their camera or the LinkedIn app. Hidden if no URL is set; tapping then prompts you to set one.

### 3.9 Find people
People tab: a search box that matches name, company, position, note text, tags, event name and place name. The match is diacritics-insensitive ("aino" finds "Äino"; "jarvinen" finds "Järvinen"). Sorted by last encounter, newest first. Filter chips: *Unfiled*, *No note*, *Not connected yet*, plus one per tag.

Person detail: name, company/headline, connected-on date, status, **Open in LinkedIn**, person-level notes, tags, and an encounter timeline (event, place, date, note), all editable. Delete person (with confirmation).

AC:
- 3.9-a Search results update as you type; ≤ 100 ms for 2,000 people.

### 3.10 Backup, restore, delete
- **Export**: a JSON file with every table except secrets, shared through the OS share sheet. A warning says it's unencrypted.
- **Import**: pick a JSON export. It merges by id and is idempotent.
- **Delete all data**: wipes the database and secure storage. Requires typing "delete".

---

## 4. LinkedIn integration (the hard part)

### 4.1 What LinkedIn allows (researched 2026-11-25)
- The official Connections API (`r_1st_connections`) is limited to approved partners. **Not available.**
- Sign In with LinkedIn (OIDC) only returns the *signed-in user's own* name, photo and email. **Not useful.**
- **DMA Member Data Portability (Member)** is self-serve for members whose profile location is in the EU/EEA or Switzerland. It returns the member's own data, including a `CONNECTIONS` snapshot. **This is v1's sync source.**
- **"Get a copy of your data"** export: `Connections.csv` with columns `First Name, Last Name, URL, Email Address, Company, Position, Connected On`, preceded by a few "Notes" lines. Works in every region. **This is v1's fallback.**
- LinkedIn's own QR codes encode the profile URL. **This is v1's capture source.**

Things to verify against real data: these are the T-002 spike (§9.2).
- V1 The exact payload of a QR code generated by the LinkedIn app (tracking parameters? short link?).
- V2 The field names in a DMA `CONNECTIONS` snapshot, and whether a profile URL is included.
- V3 The date format of `Connected On` in the CSV and in the DMA snapshot. Sources disagree (`MM/DD/YYYY` vs `25 Nov 2026`), so the parser accepts both, plus ISO.
- V4 Which URL form opens the LinkedIn app most reliably on iOS and on Android (§4.3).

### 4.2 Parsing captured payloads (`src/core/linkedin/parse.ts`)
`parseLinkedInPayload(input: string): ParseResult`

```ts
type ParseResult =
  | { kind: 'profile'; slug: string; canonicalUrl: string }
  | { kind: 'shortlink'; url: string }          // lnkd.in, needs resolving
  | { kind: 'other-linkedin'; url: string }     // company page, post, event… (not a person)
  | { kind: 'invalid'; reason: 'empty' | 'too-long' | 'not-linkedin' | 'no-url' };
```

#### 4.2.1 Rules
1. Trim the input. Reject if it's empty or longer than 2,048 characters.
2. If the input isn't a bare URL, take the **first** `https?://` URL out of the text (share text, §3.4-a).
3. Hosts accepted for profiles: `linkedin.com`, `www.linkedin.com`, any `<cc>.linkedin.com` (such as `fi.`), and `m.linkedin.com`. Any other host gives `not-linkedin`. Matching is exact host-suffix matching on the parsed URL, never a substring check (`linkedin.com.evil.io` must be rejected).
4. `lnkd.in` → `shortlink`.
5. Profile paths: `/in/<slug>`, `/in/<slug>/`, `/in/<slug>/<anything>`, `/mwlite/in/<slug>`, `/pub/<name>/<a>/<b>/<c>` (legacy; treat `pub/...` as the slug and keep the canonical URL as given).
6. The slug is percent-decoded, Unicode NFC-normalized and lowercased. Query string and fragment are dropped.
7. Canonical URL: `https://www.linkedin.com/in/<encodeURIComponent(slug)>/`.
8. Any other LinkedIn path (`/company/`, `/posts/`, `/events/`, `/feed/`, …) → `other-linkedin`. The UI says it's not a person's profile.

#### 4.2.2 Required tests (table-driven, at least these)
Plain URL; trailing slash; query `?utm_source=share&utm_medium=member_ios`; `fi.linkedin.com`; `m.linkedin.com`; `http://`; percent-encoded unicode slug (`/in/j%C3%A4rvinen-123`); uppercase slug; share text with a sentence before and after; `/mwlite/in/x`; `/in/x/details/experience/`; company URL → other-linkedin; `lnkd.in/abc`; `linkedin.com.evil.io/in/x` → not-linkedin; `evil.io/?u=linkedin.com/in/x` → not-linkedin; `javascript:` → invalid; empty; 3,000-character string; text with no URL → `no-url`.

#### 4.2.3 Name guess from slug
`guessNameFromSlug('aino-virtanen-3b2a1b14') → 'Aino Virtanen'`
- Split on `-`. Drop a trailing token if it looks like a generated ID: ≥ 6 characters with a digit in it, or entirely hex/digits of length ≥ 5.
- Capitalize each remaining token, keeping Finnish and other non-ASCII letters intact.
- If nothing is left, or the slug has a single token longer than 20 characters, return `''`. The user types the name.
- This is a **pre-fill** only; the user can always edit it.

#### 4.2.4 Short-link resolution
Short links are resolved while the app is in the foreground and online: `fetch(url, { method: 'GET', redirect: 'follow' })`, then read `response.url` and parse it. Timeout 5 s, at most 3 attempts per encounter across app sessions. On success, the slug is filled in, the person is merged if the slug already exists, and `pending_url` is cleared. The response body is never read or stored.

### 4.3 Opening LinkedIn (`src/services/linkedin/openProfile.ts`)
`openProfile(slug)`:
1. Try `Linking.openURL(canonicalUrl)`. With the LinkedIn app installed, iOS universal links and Android app links open the app.
2. On failure, fall back to the browser via the same URL in `WebBrowser.openBrowserAsync`.
3. The T-002 spike checks whether a native scheme (`linkedin://in/<slug>`) is more reliable on either platform. If it is, add it as step 0, behind `canOpenURL`. That needs `LSApplicationQueriesSchemes: ["linkedin"]` in `app.json`. The result goes in ADR-0007.

Security: only ever open URLs built from a parsed slug, never raw scanned strings.

### 4.4 DMA client (`src/services/linkedin/dma.ts`)
#### 4.4.1 Calls
- `GET https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=CONNECTIONS&start={n}`
- Headers: `Authorization: Bearer <token>`, `LinkedIn-Version: 202312` (the only version these endpoints accept; any other returns 426).
- Paging: increment `start` from 0 until the response has no elements or returns `404 No data found`. `paging.total` is not trustworthy, so don't use it.
- Optional, behind a flag, off in v1: `POST /rest/memberAuthorizations` to switch on changelog archiving. v1 doesn't use the changelog.

#### 4.4.2 Token
- Pasted by the user. Stored with `expo-secure-store` under the key `dma_token`. Never written to SQLite, logs, exports or error reports.
- The user also enters the expiry, defaulting to "60 days from now". The real lifetime may be up to 1 year and there is no refresh token. Settings shows "Token expires in N days". A warning appears 7 days before expiry.

#### 4.4.3 Rate and politeness
- At most 1 page request per 500 ms, and at most one sync in progress at a time.
- Auto-sync runs at most every 6 h (§3.7).

#### 4.4.4 Error mapping (shown to the user in plain language)
| Response | Meaning | Message |
|---|---|---|
| 401 | Token expired or invalid | "Your LinkedIn token has expired. Generate a new one (guide)." |
| 403 | Not eligible: profile not in the EU/EEA/CH, or the product wasn't granted | "LinkedIn says this account can't use data export (EU/EEA/CH only)." |
| 404 on page 0 | Snapshot not ready yet (can take ~20 min to 2 days after consent) | "LinkedIn is still preparing your data. Try again later." |
| 426 | Wrong API version (a bug on our side) | "Sync failed (version). Please report." |
| 429 | Rate limited | "LinkedIn asked us to slow down. Will retry later." |
| network / timeout | — | "Couldn't reach LinkedIn." |

#### 4.4.5 Parsing
`parseDmaConnections(json): ImportedConnectionInput[]` lives in `src/core`. Until T-002 provides a real fixture, assume each `snapshotData` row is a flat object with the same column names as the CSV (`First Name`, `Last Name`, `URL`, `Company`, `Position`, `Connected On`). Map keys case-insensitively and ignore unknown keys. **Once T-002 provides a fixture, it is the source of truth.**

### 4.5 CSV import (`src/core/import/csv.ts`)
- The file is UTF-8, possibly with a BOM. Skip lines until the header row containing `First Name` and `Last Name` (case-insensitive).
- Use RFC 4180 parsing (quoted fields, embedded commas and newlines). Use a small, well-tested parser (`papaparse`), not a hand-written split.
- Columns are mapped by header name, not position. `Email Address` is **ignored and never stored** (data minimisation).
- `Connected On` is parsed into a local date `YYYY-MM-DD` and accepts `25 Nov 2026`, `11/25/2026`, `2026-11-25`. An ambiguous `dd/mm` vs `mm/dd` is resolved per file: if any row has a first number above 12, the whole file is day-first; otherwise month-first, which is what LinkedIn's export uses.
- Rows without a first name, last name or URL are skipped and counted. The import result reports `{ imported, updated, skipped }`.

### 4.6 What we never do
- Scrape linkedin.com pages, use unofficial or "Voyager" APIs, automate the LinkedIn app or web, or read the LinkedIn app's data. (ADR-0005)
- Use "LinkedIn", its logo or its blue as our branding. Describing it as "Works with your LinkedIn connections" is fine.
- Send anything to LinkedIn other than the DMA GET calls above.

### 4.7 Reconciler (`src/core/reconcile.ts`)
A pure function. Takes `people`, `encounters`, `events`, `importedConnections`, `dismissedSuggestionKeys` and `firstLaunchDate`, and returns `{ autoMatches, suggestions }`.

1. **Slug auto-match**: `imported.slug === person.slug` → auto-match.
2. **Name suggestion** (only for imported rows without a slug and people without a slug or without `connected_on`): `nameScore(imported, person) ≥ 0.85` **and** `connected_on` within [first encounter date − 1 day, first encounter date + 14 days].
   - `nameScore`: normalize both names (NFD, strip combining marks, lowercase, collapse whitespace). 1.0 for an exact full-name match. 0.9 if the first name matches and the last-name initial matches. 0.85 if the first names match and the person has only a first name. Otherwise 0.
3. **Event suggestion**: an imported row that matches no person (by slug or by a pending name suggestion), with `connected_on ≥ firstLaunchDate − 1 day`, where `connected_on` falls in an event's local-date window: [start date, end date + 1 day] (accepting a request often happens the next day). If several events qualify, suggest the one that ended most recently before the connection date.
4. Each suggestion has a stable `key` (e.g. `event:<importedId>:<eventId>`, `name:<importedId>:<personId>`). Suggestions whose key is in the dismissed set are dropped.
5. Deterministic output order, for test stability: by `connected_on` descending, then key.

Required tests: every rule's positive case, its negative boundary (day −2, day +15, score 0.84), Finnish diacritics, the cut-off from `firstLaunchDate`, dismissed keys, multiple candidate events, and idempotency (feeding the output back in produces nothing new).

---

## 5. Architecture

### 5.1 Stack
- **Expo** (latest stable SDK when T-001 runs; record the version in ADR-0001), **React Native**, **TypeScript `strict`**, **expo-router** (file-based routes in `app/`).
- npm and Node LTS. No monorepo.
- Libraries (verify each is compatible with the SDK at scaffold time):
  - `expo-camera` (`CameraView`, `barcodeScannerSettings: { barcodeTypes: ['qr'] }`)
  - `expo-location` (foreground position and `reverseGeocodeAsync`, no API key needed)
  - `expo-sqlite` (async API)
  - `expo-secure-store`
  - `expo-notifications` (local only)
  - `expo-haptics`
  - `expo-crypto` (`randomUUID`)
  - `expo-document-picker`, `expo-file-system`, `expo-sharing` (import/export)
  - `expo-web-browser`
  - `react-native-qrcode-svg` and `react-native-svg` (My QR)
  - `papaparse` (CSV)
  - `expo-share-intent` (§5.6, dev build only)
- No map SDK in v1 (it would need API keys). Places open in the phone's own maps app via a geo URL.
- No state library. Data lives in SQLite; screens read it through `useDbQuery` hooks that re-run when the db emits a change event.

### 5.2 Layers & dependency rule
```
app/            routes/screens (expo-router)            → may import everything below
src/ui/         components, theme tokens                → core, data (types), services
src/services/   platform: location, camera perms,       → core
                notifications, secure store, linking,
                DMA HTTP client (fetch injected)
src/data/       db adapter, migrations, repositories    → core
src/core/       PURE TS: parsing, reconcile, event       → nothing (no react, no expo)
                rules, csv/dma parsing, search normalize
```
Enforced by ESLint `no-restricted-imports`. **`src/core` must run in plain Node**, which is what makes most of the app testable without a device.

### 5.3 Data model (SQLite)
All ids are `TEXT` UUIDs. All timestamps are `INTEGER` epoch ms in UTC. Local dates are `TEXT 'YYYY-MM-DD'`. Every table has `created_at` and `updated_at`.

```sql
CREATE TABLE events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  place_name TEXT,
  lat REAL, lng REAL, accuracy_m REAL,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,                -- NULL = active
  auto_end_at INTEGER NOT NULL,
  notes TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX one_active_event ON events((1)) WHERE ended_at IS NULL;

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE,                -- normalized LinkedIn slug, NULL if unknown
  pending_url TEXT,                -- unresolved lnkd.in link
  display_name TEXT NOT NULL DEFAULT '',
  company TEXT, position TEXT,
  notes TEXT,
  connection_status TEXT NOT NULL DEFAULT 'unknown'  -- 'unknown' | 'connected'
    CHECK (connection_status IN ('unknown','connected')),
  connected_on TEXT,               -- YYYY-MM-DD from import
  search_text TEXT NOT NULL DEFAULT '',  -- normalized blob for search, maintained by repo
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE encounters (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  event_id TEXT REFERENCES events(id) ON DELETE SET NULL,
  met_at INTEGER NOT NULL,
  lat REAL, lng REAL, accuracy_m REAL,
  source TEXT NOT NULL CHECK (source IN ('qr','paste','manual','share','suggestion')),
  note TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX encounters_event ON encounters(event_id);
CREATE INDEX encounters_person ON encounters(person_id, met_at DESC);

CREATE TABLE person_tags (
  person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  PRIMARY KEY (person_id, tag)
);

CREATE TABLE imported_connections (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL CHECK (source IN ('csv','dma')),
  dedupe_key TEXT NOT NULL UNIQUE,  -- slug if present, else hash(first|last|connected_on)
  slug TEXT,
  first_name TEXT NOT NULL, last_name TEXT NOT NULL,
  company TEXT, position TEXT,
  connected_on TEXT,
  person_id TEXT REFERENCES people(id) ON DELETE SET NULL,
  imported_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);

CREATE TABLE dismissed_suggestions (key TEXT PRIMARY KEY, dismissed_at INTEGER NOT NULL);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);  -- JSON values
CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL);
```

Settings keys: `onboarded`, `own_linkedin_url`, `auto_end_hours` (12), `auto_open_linkedin` (true), `morning_reminder` (`{enabled:true,time:"10:00"}`), `first_launch_date`, `dma_token_expires_at`, `last_sync_at`, `last_sync_result`.

Rules:
- `PRAGMA foreign_keys = ON` on every connection. WAL mode.
- Migrations live in `src/data/migrations/NNNN_name.ts`: numbered, **append-only, never edited after merge**. The runner applies them in a transaction.
- Repositories are the only code that writes SQL. Each mutation emits `dbEvents.emit('change', { tables })`.
- `search_text` is rebuilt by the repository on every write to the person or their tags, and on encounter or event changes that affect them. It contains: name, company, position, notes, tags, encounter notes, event names, place names, all normalized (§3.9).

### 5.4 DB adapter (for testability)
```ts
interface Db {
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  get<T>(sql: string, params?: unknown[]): Promise<T | undefined>;
  all<T>(sql: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}
```
- `src/data/db.expo.ts` wraps `expo-sqlite` (used by the app).
- `src/data/db.node.ts` wraps `better-sqlite3` (dev dependency, used only by Jest).
- The same migrations and SQL run on both. This is how repositories get tested in CI.

### 5.5 Folder layout
```
app/
  _layout.tsx                  root: db init, migrations, onboarding gate
  (tabs)/_layout.tsx           Tonight | People | Events | Settings
  (tabs)/index.tsx             Tonight
  (tabs)/people/index.tsx, people/[id].tsx
  (tabs)/events/index.tsx, events/[id].tsx, events/review.tsx
  (tabs)/settings/index.tsx, settings/linkedin.tsx, settings/data.tsx
  scan.tsx                     modal
  capture.tsx                  modal (Quick capture sheet)
  event-start.tsx              modal
  my-qr.tsx                    modal
  onboarding.tsx
src/core/  src/data/  src/services/  src/ui/
fixtures/                      anonymized real samples (T-002)
docs/                          decisions/, memory/
```

### 5.6 Share-sheet intake (dev build)
With `expo-share-intent`, the app appears in the OS share sheet. Sharing a profile from the LinkedIn app opens the Quick capture sheet with the shared text, which is then parsed per §4.2. Requires an EAS dev build; Expo Go can't do this. The rest of the app must keep working in Expo Go. If the module isn't installed, the feature is simply absent.

### 5.7 Platform config (`app.json`)
- iOS `NSCameraUsageDescription`: "Scan LinkedIn QR codes of people you meet."
- iOS `NSLocationWhenInUseUsageDescription`: "Remember where you met people. Only used when you start an event or add a person."
- Android permissions: `CAMERA`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `POST_NOTIFICATIONS`. **No background location.**
- Dark UI by default (`userInterfaceStyle: "automatic"`, with a dark-first design).

---

## 6. UX & screens

### 6.1 Principles
- **One-handed, dark-room friendly:** big targets (≥ 48 pt), primary actions in the bottom third, high contrast, haptics on success.
- **Never block on permissions, network or GPS.** Degrade quietly and let the user fill things in later.
- **Fast over complete:** the name pre-fill and one-tap save are the core of the product.
- Plain English copy, sentence case, no jargon ("sync", not "reconcile").

### 6.2 Screen list
| Screen | Route | Content | Primary action |
|---|---|---|---|
| Onboarding | `/onboarding` | 3 slides, optional LinkedIn URL | Get started |
| Tonight (no event) | `/` | "Start an event" card, Scan button, last 3 events | Start event |
| Tonight (active) | `/` | Event card (name, place, "started 2 h ago", count, End), big Scan button, Add person, tonight's people | Scan |
| Scan | `/scan` | Camera, torch toggle, Paste link, status text | — |
| Quick capture | `/capture` | Name, note, tags, event picker, met-before banner | Save & open LinkedIn |
| Start event | `/event-start` | Name, place, start time, recent-name chips | Start |
| People | `/people` | Search, filter chips, list | — |
| Person | `/people/[id]` | Details, Open in LinkedIn, encounter timeline, notes, tags | Open in LinkedIn |
| Events | `/events` | Review-inbox banner (count), Unfiled row, events grouped by month | — |
| Event | `/events/[id]` | Header, suggestions, people | — |
| Review inbox | `/events/review` | All suggestions, Confirm / Dismiss | Confirm |
| Settings | `/settings` | My LinkedIn URL, My QR, LinkedIn data, preferences, data, about | — |
| LinkedIn data | `/settings/linkedin` | DMA token setup guide, token status, Sync now, CSV import, last result | Sync now |
| Data | `/settings/data` | Export, import, delete all | — |
| My QR | `/my-qr` | Full-screen QR | — |

### 6.3 Theme
Tokens in `src/ui/theme.ts`: colors (dark and light), spacing scale (4/8/12/16/24/32), radii, type scale. Accent colour: a non-LinkedIn hue (amber, `#F5A524`, placeholder). System fonts.

### 6.4 Empty & error states
Every list has an empty state with one sentence and one action. Examples: "No one yet tonight. Scan someone's LinkedIn QR."; "No events yet. Start one when you head out."

---

## 7. Privacy & security

The app holds a personal log of **other people** and of **where you've been**. Treat it as sensitive.

### 7.1 Principles
- **Local-only.** No servers, no analytics, no crash reporting in v1. The only network calls are: DMA GETs to `api.linkedin.com` (user-configured), short-link resolution (`lnkd.in`), and opening LinkedIn/maps links (handed to other apps).
- **Data minimisation:** no emails, no photos, no contact-book access. Location only at event start and at capture, foreground only.
- **Secrets** (the DMA token) live in secure storage only.
- **User control:** edit or delete anything; export; delete everything.

### 7.2 Threat model (v1)
| Threat | Mitigation |
|---|---|
| Malicious QR codes (phishing URLs, huge payloads, `javascript:`) | Strict parser (§4.2). Only URLs we build from a slug are ever opened. 2 KB cap. Unit tests with hostile inputs. |
| Lost or stolen phone | Relies on OS lock and OS file encryption (iOS Data Protection, Android FBE). v2: optional app lock with biometrics. |
| Token leak through logs or exports | The token never touches SQLite, logs or exports. Error messages are redacted. A test asserts that the export contains no `dma_token`. |
| Backup file leak | The export is clearly labelled unencrypted. v2: passphrase encryption. |
| Device backups (iCloud/Google) including the DB | Accepted for v1 and documented on the About screen. |
| CSV/formula injection if we ever export CSV | v1 exports JSON only. If CSV is added, prefix `= + - @` cells with `'`. |
| SQL injection | Parameterized queries only. Lint rule or review check: no string-built SQL with user values. |
| Supply chain | Minimal dependencies, lockfile committed, `npm audit` in CI (warn only). |

### 7.3 Legal notes (not legal advice)
- Personal use on your own device is generally covered by GDPR's household exemption. If this becomes a distributed product with a backend, min company Oy (or whoever ships it) becomes a controller or processor. Revisit in v2.
- DMA API use is bound by LinkedIn's Additional Terms for the DMA Portability API Programs: it's your own data, for personal use.
- App store listing: no "LinkedIn" in the name or icon.

---

## 8. Non-functional requirements
- **Performance:** cold start to Tonight ≤ 1.5 s on a mid-range phone; scan-to-sheet ≤ 500 ms; search ≤ 100 ms with 2,000 people and 5,000 encounters (seed script in T-019).
- **Reliability:** no data loss if the app is killed mid-capture. Encounters are written before LinkedIn opens.
- **Accessibility:** labels on every control, dynamic type up to XL without clipped primary actions, colour contrast ≥ 4.5:1.
- **Offline:** every feature except sync and short-link resolution works with no network.
- **Locales:** English UI in v1. Every string sits in one `src/ui/strings.ts` so Finnish can be added later. Dates are formatted with the device locale.

---

## 9. Testing & acceptance

### 9.1 Automated (must pass in CI and locally: `npm run verify`)
- `tsc --noEmit`, ESLint (including the layer rule from §5.2), Prettier check.
- Jest:
  - `src/core/**`: table-driven unit tests, **≥ 90 % line coverage** for `src/core`.
  - `src/data/**`: repository tests on the better-sqlite3 adapter with real migrations (one active event, cascades, search text, idempotent import).
  - `src/services/linkedin/dma.ts`: tested with an injected fake `fetch` for every row of §4.4.4.
  - A few component tests (`@testing-library/react-native`) for Quick capture (pre-fill, save, met-before banner) and the Tonight state switch.
- `npm run smoke`: `npx expo export --platform ios --platform android` must succeed. This catches bundling errors without needing a device. Run it before marking any UI task done.

### 9.2 Spike T-002: verify LinkedIn realities (needs Onni, ~20 min)
Produces anonymized fixtures in `fixtures/`, plus ADR-0007:
1. Screenshot your LinkedIn app QR code and decode it (any decoder). Commit the payload with the slug replaced by `test-person-1a2b3c4d`, keeping any query string as-is → `fixtures/qr-payload.txt`.
2. Export Connections.csv. Commit the first 3 data rows, **anonymized**, together with the full preamble and header → `fixtures/connections.sample.csv`.
3. Create the DMA personal app, generate a token, call the CONNECTIONS snapshot once (curl in the task file), anonymize 2 rows and commit them → `fixtures/dma-connections.sample.json`.
4. On your phone: does `https://www.linkedin.com/in/<you>/` open the LinkedIn app (iOS and Android)? Does `linkedin://in/<you>`?

If the spike hasn't happened yet, agents build against the assumptions in §4 and mark the affected tasks *"verify against fixture"* in STATUS.

### 9.3 Manual device test script (Onni, after T-022)
`docs/memory/DEVICE-TEST.md` (written in T-022): a numbered checklist that covers every AC in §3, phrased as "do X, expect Y", with a box to tick. Agents can't run it; Onni reports failures as new tasks.

### 9.4 Definition of done (whole app v1)
- Every AC in §3 is implemented and covered by an automated test or a step in DEVICE-TEST.md.
- `npm run verify` and `npm run smoke` are green on `main`.
- Onni has completed DEVICE-TEST.md on at least one phone with no blocker failures.
- STATUS.md shows every v1 task as `done`.

---

## 10. Roadmap
- **v1 (this spec):** tasks T-001 … T-022 (see `docs/memory/tasks/`).
- **v1.1:** iOS lock-screen / Action-button "Scan" shortcut (App Intents) and Android quick-settings tile; a photo per person ("what they looked like"); voice note → text per encounter; Finnish UI; app lock with biometrics.
- **v2 (product):** DMA 3rd-Party product with a tiny backend for the OAuth code exchange (requires business verification and a legal entity); optional end-to-end encrypted sync across devices; encrypted backups; store release.

---

## 11. Changelog
- 2026-11-27 v0.1: initial draft (Claude), based on the feasibility research in the claude.ai project doc `claude/feasibility-linkedin-api.md`.
