# Betterment — Project Context (final basis)

> This file is the single source of truth for this project. If a session runs out of context, read this file first — it contains everything needed to pick up where the last session left off. Supersedes any earlier prototype notes.

---

## 0. Rules for the AI agent — read this section every session

These are standing behavioral rules, not suggestions.

1. **Stay in the code.** Your job is implementation. Don't write planning documents, alternative-approach surveys, or "here's what I did" essays unless explicitly asked. Don't add scope beyond what's requested. If you think something's missing, say one line and ask — don't build it speculatively.
2. **Explain code caveman-style.** When explaining what code does, be short and blunt. Optimize for token cost, not politeness or completeness.
   - Bad: "This function is responsible for calculating the number of unaccounted hours by iterating through the day's time blocks and subtracting..."
   - Good: "Loop sums logged minutes. 1440 minus that = gap."
   - No preamble, no restating the question, no "Let me explain..." No trailing summary after a code change — the diff speaks for itself.
3. **One tab fully working before starting the next.** No half-finished screens. Don't scaffold all four tabs' UI shells before any of them actually reads/writes SQLite.
4. **Verify persistence.** After any schema or write-path change, confirm data survives an app reload before moving on. This is the single most common silent failure mode in Expo + SQLite apps.
5. **Expo Go only.** Every package must run in Expo Go — no custom dev client, no native module linking, no `expo prebuild` requirement. If a library needs that, reject it and find another.
6. **Plain code over clever code.** Future sessions (possibly a fresh AI with no memory of this one) have to read and debug this. No cleverness tax.
7. **Files stay short.** Split before a file becomes unwieldy. Small, single-purpose modules.

---

## 1. What this is

A personal iOS time and money tracker, built by one person for their own nightly use, designed cleanly enough that anyone could clone it and run it for themselves.

**Scope resolution (decided 2026-09-21):** stays single-user and fully offline exactly as originally scoped — no accounts, no multi-profile switching, no login. "Usable by anyone" is satisfied through *portability*, not multi-tenancy: no hardcoded personal data, currency and categories are configurable rather than baked in, and the repo ships with a real README so a stranger could `expo start` this on their own phone. This is also explicitly a **portfolio piece** — code quality, structure, and presentation matter, not just working nightly for one person.

**The core problem:** hours disappear without a trace. Days blur, late nights happen, and there's no honest record of where time actually went. Money causes background anxiety because spending isn't tracked either.

**The bet:** making unaccounted time *visually* uncomfortable — a gray gap on a bar, not a broken streak — creates more pressure than gamification. No checkboxes, no streaks, no "well done!" screens. Just an honest bar.

---

## 2. Hard constraints (real, not stylistic — do not relitigate these)

- **Target platform: the web build, installed to the iPhone home screen.** Decided 2026-09-22.
  Expo Go was the original target and is still the **development** environment (`npx expo start`),
  but it can't be the shipping one: it needs a dev server on the same network, so the app can't be
  used away from the computer and can't be installed by anyone else. The shipping path is
  `npx expo export --platform web` → free static host → Safari → Add to Home Screen. See §13 for
  the reasoning, the tradeoffs accepted, and the one question that still has to be answered.
- No Mac, no Apple Developer account, no standalone iOS build, no App Store. Unchanged.
- **Free.** No paid services, no hosting, no subscriptions, no cloud DB.
- **Offline-first.** Works with zero network access. No accounts, no login, no sync.
- **Deadline: September 27, 2026.**

### Timeline
The original 18-day plan assumed a Sept 9 start that never happened. It was replaced with a
six-day plan on Sept 21, and that plan was finished the same day — see §10. That deadline has passed.

---

## 3. Design system

**Redesigned 2026-12-22** at the owner's request: the first design (Soft Blush — pink heroes,
bento cards, five tabs) looked finished but wasn't usable. Every tab was the same number-in-a-
pink-card with the real content hidden behind "tap to see", logging had eight entry points
on one form, and Sleep and Work were nearly the same blue. The old canvas and its boards are
history; `src/lib/colors.ts` and `src/components/ui.tsx` are the design system now.

### Principles
- **Content first.** Open a tab and the thing itself is there: the day's entries, the
  transactions, the goals. Never a summary card that hides a list behind a tap.
- **One place per job.** A day is looked at and changed on Today. No second route to it.
- **Rose means "you can act on this"** — the primary button, the selected tab or option, text
  actions. It never decorates and never fills a card.
- **Every other colour is an activity**, always beside its icon and name, never alone.
- **Plain statements, no guilt.** "2h not logged", not a warning. No streaks or praise.
- **Standard parts.** Large title, grouped cards with rows, segmented control, bottom sheet,
  one pinned primary button. Nothing that needs explaining.

### Tokens (`src/lib/colors.ts`)
Neutral ground `#F6F3F4`, white cards, `well` for fields on a card, ink / inkSoft for text
(inkFaint is icons only), `gap` gray for unlogged time. Type is the phone's own typeface,
rounded for titles and figures: no font files, and it has the ₱ sign the old font lacked.
Six styles: display 34 · title 28 · heading 19 · body 16.5 · sub 14 · caption 12.5 — nothing
smaller except tab labels. Touch targets are 44pt. `tabular-nums` on figures.

Activity colours were picked by search so every pair stays apart for colour-blind eyes too
(worst ΔE 9.6, was 1.7). If one changes, re-check all pairs. Phones and backups still hold
the old hexes; `currentColor()` maps them when categories are read, so there is no migration.

Logo (2026-12-23): a 3D B whose lower half is an empty mould, the gap. The launch screen fills it
(`constants/launchMark.ts`, inlined so it paints first); the favicon is a flat version. The logo is
the one place with shading.

Light only. No gradients, glass, emoji icons or shadows. Icons are 2px-stroke `react-native-svg`;
`ActivityIcon` picks a drawing from the activity's *name* and falls back to its initial.

### Interaction
- **Gaps are rows in the day**, where they happened, and tapping one opens `FillInSheet` on it.
- **The toast** (`ToastView`) drops in as a dot with its icon and opens into a pill. The line under
  it is the timer itself; holding it pauses, a flick dismisses. Pass `icon` to say what it's about.
- **Undo over confirm:** deletes happen at once with Undo in a 6s toast. Only restore and erase
  ask first.
- Rows: tap to edit, swipe left to delete. Edit sheets also carry a Delete button, because a
  swipe can't be discovered.
- `Sheet` takes a `footer` that stays put while its content scrolls: the save button is never
  below the fold.
- Motion 160 / 240 / 320ms, for state changes only.

---

## 4. Architecture

### Stack
| Layer | Choice | Why |
|---|---|---|
| Framework | React Native via Expo, **TypeScript strict mode** | catches the date-math bugs this app lives or dies on |
| Navigation | expo-router (bottom tabs) | file-based, matches the four tabs exactly |
| Database | expo-sqlite | local, on-device, no server |
| State | React state + small custom hooks per domain — **no Redux, no Zustand, no react-query** | app is four tabs and a handful of tables; a library here is weight with no payoff |
| Notifications | expo-notifications (local only) | |
| Dates | date-fns | |
| Charts | Custom `<View>`-based bars — confirmed by the mockup, no library needed | |
| Haptics | expo-haptics | free tactile polish, Expo Go compatible |
| Testing | Jest, logic only (no component tests at this scope) | |
| Lint/format | ESLint + Prettier | |

**Explicitly NOT using:** Node/Express (no server — the app talks to SQLite directly), Firebase/Supabase/any cloud DB, Redux/Zustand/react-query (state needs don't justify them here).

### Folder structure
```
src/app/                    expo-router routes
  (tabs)/index.tsx           Today — one day: ribbon, entries, gaps, fill in
  (tabs)/trends.tsx          Trends — week or month
  (tabs)/money.tsx           Money
  (tabs)/goals.tsx           Goals
  +not-found.tsx             sends old /log and /agenda addresses home
src/
  db/                        typed async queries per table, migrations, backup
  hooks/                     one per domain; useDbQuery + useWrite underneath
  lib/                       pure logic, all of it tested
    day.ts                    a day's rows, the stretches to fill in, which day it is
    time.ts                   merging, openStretches (gaps), overlap, formatting
    colors.ts                 design tokens
  components/
    ui.tsx                    Screen, Card, Row, Segmented, PeriodBar, Sheet, buttons
    FillInSheet, EntrySheet   the two ways to log
    DayRibbon, DayStrip, DayList, ActivityGrid, ActivityIcon, ActivityBars, …
  constants/                 seed categories, money quick-picks
```

### State pattern (no library, and here's exactly how that stays sane)
Each domain hook (`useTimeBlocks`, etc.) reads through `useDbQuery(key, tables, read, fallback)` and exposes mutation functions (`add`, `update`, `remove`) wrapped in `useWrite(tables)`. A write bumps a per-table version (`hooks/tableVersions.ts`, a tiny store read with `useSyncExternalStore`), and only queries that depend on that table re-read — saving a time entry no longer re-renders Money or Goals, or re-reads settings and categories. If this ever gets genuinely painful, revisit with `@tanstack/react-query` (Expo Go compatible, not banned — just unnecessary at this size).

### Schema migrations (new — not in the original prototype notes)
This app is meant to hold a year+ of nightly data. The schema **will** change (Phase 2 features are already planned). Use SQLite's `PRAGMA user_version` plus an ordered array of migration functions run at startup:
```ts
const migrations: ((db: SQLiteDatabase) => void)[] = [
  (db) => db.execSync(`CREATE TABLE categories (...)`),
  (db) => db.execSync(`CREATE TABLE time_blocks (...)`),
  // ...
];
// on startup: read PRAGMA user_version, run every migration after it in order, bump the pragma
```
Never edit a migration that's already shipped — append a new one. This is the actual defense against losing a year of logs to a schema change; JSON export (Section 8) is a second, independent layer of protection, not a replacement for this.

### Data model
```sql
categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  is_active INTEGER DEFAULT 1
);

time_blocks (
  id INTEGER PRIMARY KEY,
  start_time TEXT NOT NULL,   -- ISO 8601, local time
  end_time TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);
CREATE INDEX idx_time_blocks_start ON time_blocks(start_time);

transactions (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL,         -- 'expense' | 'income'
  amount REAL NOT NULL,
  category TEXT,
  source TEXT,
  note TEXT,
  date TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_transactions_date ON transactions(date);

goals (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  deadline TEXT NOT NULL,
  is_complete INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- seeded on first run: currency='PHP'. Everything else falls back in useSetting.
```
Timestamps: ISO 8601 strings, local time. Amounts: plain `REAL`, no currency symbol stored — `settings.currency` drives display formatting via `lib/currency.ts`. This is what makes the app portable without adding real multi-user complexity: someone else clones it, changes one setting, done.

### Error handling
Every SQLite write wrapped in try/catch. On failure: don't fail silently — surface a small inline banner ("Couldn't save — try again"), log the error. This directly targets the failure mode the original notes already flagged as the most common silent bug in Expo+SQLite apps.

### Testing
Jest, logic-only, no component/UI test harness (not worth the setup cost at this scope/timeline):
- `lib/time.ts` — `unaccountedHours()`, `detectOverlap()` (these are the two functions where an off-by-one ruins the entire premise of the app)
- `lib/currency.ts` — `formatCurrency()`

---

## 5. Features

Four tabs: **Today · Trends · Money · Goals.** Settings is the gear on Today.

### Today
- Seven-day strip (tap the date for a calendar); the bar under each day is how much is logged
- A midnight-to-midnight ribbon, then the day as a list: entries and unlogged stretches in order
- **Fill in what's missing** (`FillInSheet`): from here until when, doing what? Tapping the
  activity saves and moves to the next open stretch. "Your usual" offers repeated entries whole
- **+** adds one entry by hand; tapping an entry edits it (both `EntrySheet`)
- An empty day offers to copy the day before
- Before the night ends (5 AM by default) the day is still yesterday's, titled "Tonight"

### Trends
- Week or month, stepping back through time: average logged a day, a bar per day out of 24h,
  every activity with its change since last time, daily targets, time awake after 11 PM

### Money
- What's left this month or year, in and out, running balance, every transaction by day

### Goals
- Nearest date first with days left; done ones listed below

### Nightly question (`NightRing`, "Nightly question" in Settings)
- At 12 AM by default (9 PM – 1 AM) it rings and asks what the day was; **Fill in the day** opens
  Today on the day that just ended. Once a night, and only if 30m+ is unlogged. Waits for any
  open sheet to close (`lib/openSheets.ts`).
- **It can only ring while the app is open.** Opened within three hours after, it asks then.
  Ringtones are synthesised (`lib/ringtone.web.ts`), and silent until the page has been tapped.
- For a closed app: a repeating calendar alert from `public/alarms/*.ics`, one static file per
  time in `RING_TIMES`. Static on purpose: iOS home-screen apps can't open a generated file.
- Native uses a local notification instead (`lib/notifications.ts`), off until switched on.

### Missed days (`MissedDays`)
- Finished days in the past week where no entry begins, offered at the top of Today: fill in or skip.

### "Other"
- Logging it asks what it was, offering past notes (`lib/otherNotes.ts`). Never required.

---

## 6. Categories

Fixed seed list, integer IDs (never raw strings — renaming stays painless), editable via the `categories` table (settings UI for this is Phase 2, but the schema already supports it — no future migration needed just to make categories editable):

1. Work / Freelance
2. Study / School
3. Reading
4. Sleep
5. Gaming
6. Scrolling
7. Watching (videos, entertainment, tournaments)
8. Other → free-text note

Rule: a recurring "Other" note over a month gets promoted to a real category. Scrolling and Watching stay separate on purpose — different behaviors, want to see the split.

---

## 7. Good-to-haves (only after v1's non-cuttable core is solid)

Ranked by value, highest first:
1. **JSON export** — dump all tables to a file. Independent of the migration system in Section 4 — protects against a corrupted DB or lost device, not a schema change. Cheap to build (a handful of `SELECT *` calls + `expo-file-system` write). Worth doing even under time pressure.
2. **Category totals per week** — "Gaming: 14h this week."
3. **Before/after 11pm split** — surfaces the late-night pattern directly.

---

## 8. Phase 2 (after Sept 27 — not now, don't build early)

- Settings screen: edit currency, categories, reminder time (schema already supports all three)
- Book tracker: title, pages read, notes in own words
- Freelance income projections
- Weekly review screen
- "Other" → real category promotion, automated from frequency
- *If a Mac/Apple Developer account is ever available:* EAS Build + TestFlight/App Store. Not a current goal — noted so a future session doesn't waste time re-deciding this.

---

## 9. Portfolio packaging (new — this app is a showcase piece)

- **README:** problem statement (the "gray gap" idea, in one paragraph), a short screen recording or GIF of the day bar filling in, tech stack, what shipped vs. what's Phase 2, one honest paragraph on a real tradeoff made under the 6-day crunch.
- **License:** MIT.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `chore:`), one clean commit per working tab — this falls out naturally from Rule 3 in Section 0 (one tab fully working before the next).
- **`.gitignore`:** standard Expo/RN — `node_modules`, `.expo`, `*.orig.*`, local SQLite artifacts if any land on disk during dev.
- No CI needed for a solo Expo Go project — skip it, don't gold-plate.

---

## 10. Build status

The original six-day plan (§ timeline check above) was completed in a single session on
2026-09-21. All five tabs are built against real SQLite. The deadline is Sept 27, so there
is slack — spend it on the open items in §12, not on new features.

| Day | Goal | Status |
|---|---|---|
| 1 | Scaffold, SQLite schema + migrations, seeded categories, design tokens, shared primitives, **Log** | ✅ |
| 2 | **Overview** — unaccounted hero, 7-day sparkline, stat cards, breakdown sheet | ✅ |
| 3 | **Day** (agenda) — 24h timeline, now-line, tappable gaps routing to Log | ✅ |
| 4 | Nightly local notification + Reminder sheet | ✅ code, ❌ never fired on device |
| 5 | **Money** — net hero, running balance, history sheet, add/edit with in-sheet keypad | ✅ |
| 6 | **Goals** — countdown hero, progress, completed sheet, add sheet. README + MIT licence | ✅ |
| — | Web build works, past-day logging, backup, error boundary, Settings, a11y (2026-09-22) | ✅ |

Repo: https://github.com/paulaustriaweb/betterment (branch `main`, all work pushed).

---

## 11. Where things stand

**Verified on a real iPhone:** a logged time block survives a full force-quit and reopen.
Overview reported 19h30 not logged + 4h30 Reading = 24h exactly, which also confirms the
span-merge maths against real data.

**Verified in the web build (2026-09-22, desktop browser):** the app boots, SQLite opens,
categories seed, an entry saves, and it survives a full page reload. See §13 — this is what
settles the distribution question.

**Never verified on device:** the nightly notification firing, Money and Goals persistence
(different tables from time blocks), and the transaction *update* path. Nor has the web
build been opened on an actual iPhone yet — that is the one remaining check that matters,
because iOS Safari is the shipping platform and it is the browser least like the one it was
tested in.

`tsc`, `expo lint`, 146 Jest tests and `expo export --platform web` are all clean.
Tests cover `lib/` only — the date arithmetic, gap detection, money sums, goal countdowns,
currency validation, backup-file validation. There are no component tests; the UI was checked by using it.

### Conventions a new session must not undo
- **Every database call is async** (2026-09-24). expo-sqlite's sync API on web busy-spins
  the main thread on an `Atomics` lock while a worker answers; that one design caused the
  save timeouts, the dead buttons, the duplicates and the all-tabs freeze. Never add a
  `*Sync` call back. Reads go through `useDbQuery` (effect-loaded, cached per key, re-read on
  every `bump()`); settings and categories are primed before the first render in `_layout`.
- **`scripts/patch-expo-sqlite.js` stays, with its `postinstall` hook.** It now carries one
  fix: the sync bridge's length header was written as a *single byte*, truncating any result
  of 256+ bytes. Nothing calls the sync API any more, so this only guards against one
  creeping back. The second fix (the sync wait's timeout budget) was removed with the async
  migration. It is a string replacement rather than a `.patch` on purpose: patch-package
  matched context, which failed on Netlify's Linux runner and broke every deploy for hours.
  If upstream fixes the header, delete the script rather than carry it.
- **Check what is actually deployed before trusting a fix.** Fingerprint the served bundle
  for a string unique to the commit — `fetch('/')`, pull the `entry-*.js` URL out of the HTML,
  fetch it and grep. Pushed is not deployed.
- **Spans are merged before summing** in `lib/time.ts`. Overlapping blocks are allowed by
  design, so naive summing double-counts minutes and can report negative unaccounted time.
- **Two React Compiler lint rules bite repeatedly.** `react-hooks/set-state-in-effect`:
  never sync state in an effect — adjust during render against a signature (see how EntrySheet
  and AddTransactionSheet load the row being edited). `react-hooks/immutability`:
  no reassigning a variable inside `.map` during render (why `cumulative()` lives in
  `lib/money.ts`).
- **Swipe rows use core `Animated` + `PanResponder`, not gesture-handler.** They render
  inside a `Modal`, where gesture-handler needs its own root view and silently stops
  responding without one.
- **Wording is deliberately plain** (see §3 and the copy commit): "not logged" not
  "unaccounted", "entry" not "block", "left" not "net", "activity" not "category" on screen.

---

## 12. Open items — read this before touching anything

**The 2026-12-22 redesign (§3, §5) replaced Overview, Day and Log.** The notes below from
September describe screens that no longer exist wherever they mention those, `ActivityChart`'s
hourly bars, `StatCard`, `DayTrack` or `WalkthroughSheet`; the maths in `lib/` and the reasons
still hold. Checked in the exported web build at 390×775 and 375×659, including an upgrade from
the previous build's data and a restore. **Not yet seen on an iPhone.**

Done on 2026-09-24, and verified in the exported web build (Edge headless + the desktop
browser pane): the async migration, duplicate clean-up and restore-from-backup in
Settings, a service worker (launches with the server down, still cross-origin isolated),
"not logged" stopping at now instead of counting the future, week navigation on Day,
date + note on transactions, a top-anchored toast that no longer blocks taps. An upgrade
from the previous build was tested on the same origin: existing entries and transactions
survived.

**Redesign on 2026-09-25, from real use** (the owner logs the whole day once, at night):
- **Overview is a report**, not a nag: the hero is time *logged* with a category bar;
  split cards are top activity + "logged until" (today) or daily average + unlogged on
  finished days (week/month). Between midnight and 5 AM the first pill is **"Tonight"**
  and covers yesterday-until-now, because that's the day being logged. Math in
  `lib/report.ts`.
- **Tracking starts at the first entry ever** (`useTrackingStart`). Nothing before it is
  "not logged" — Overview and Day's gaps both respect it.
- **Log takes typed times.** From/To are `TimeField`s (number pad; `lib/timeInput.ts`
  resolves "7" to AM/PM and day from context; a tap flips AM/PM). Start and end are
  absolute moments, not offsets from a day. Each entry starts where the last one ended,
  across midnight. "Your usual" (`lib/routines.ts`) offers repeated entries as one tap.
  The drag bar stays as a preview and optional control.
- **Walk me through my day** (`WalkthroughSheet`): from where the last entry ended,
  "until when, doing what?" — tapping the activity saves and advances. Opened from
  Log's card or Overview's "Log your day" (`/log?walk=1`). **Copy yesterday**
  (`lib/copyDay.ts`) offers yesterday's entries onto an empty day, minus anything in
  the future or clashing. **Daily targets** (`lib/targets.ts`, stored as JSON in the
  `targets` setting) are judged per day and shown on Overview.
- Settings grouped (Your day · App · Your data): targets, night-ends hour (drives
  "Tonight"), vibration toggle (`lib/haptics.ts` — all feedback goes through it), add
  a category, erase everything logged.
- **Compared with last time** (`lib/insights.ts`): "Where it went" shows each activity
  against the same stretch yesterday / last week / last month, up to the same point,
  and Overview's row carries the biggest swing. Only compared when the previous stretch
  was tracked from its start. **Awake after 11 PM** counts non-sleep time from 11 PM to
  the night-ends hour.
- **Charts** (2026-09-27): Overview's hero is a Screen Time–style `ActivityChart` —
  24 hourly bars for Today/Tonight, one bar per day for week/month, each out of its
  full length so the empty part is unlogged time; dashed daily average; touch-and-drag
  to read a bar (the hero number and caption follow). Money's hero is a Stocks-style
  `TrendChart` — monotone curve (`lib/curve.ts`, never overshoots its data), drawn up
  to today only, dashed zero line, scrub to read any day. Data in `lib/chartData.ts`.
  Both are plain Views/SVG — still no chart library, still no gradients.
- **A locked database at startup reloads the page, never retries in place.** A reload
  or quick relaunch can start before the old page releases OPFS. Once an open fails,
  expo-sqlite's worker keeps a half-initialised engine and every later open in that
  page throws "Invalid VFS state" — so `retryWithFreshPage` (`lib/webShell.web.ts`)
  reloads quietly up to 3× in 20s behind the launch screen, then shows "Open
  somewhere else"; its Try again is a fresh page with a fresh budget. Verified in
  headless Edge: rapid reloads recover, a real second tab gets the message, and Try
  again gets in once the first tab closes.
- **Overview layout** (2026-09-27, from a device screenshot): five blocks — the
  Targets row became the tappable pink card (StatCard `onPress`); cards never repeat
  the hero's number; hero caption is one line; header spends the safe-area inset
  once, not twice. Checked to fit above the tab bar at 390×775, 414×826 and 375×659
  (iPhone 13 / XR / SE minus notch and home bar) on Overview, Money and Goals.
- 2026-09-27 optimisation: web bundle 1,717 → ~1,510 KB (date-fns per-function imports,
  `notifications.web.ts` stub instead of expo-notifications).
- **Friction pass (2026-12-14):** the launch sequence plays once a day (inline script in
  `+html.tsx` marks the day in localStorage; later opens hide it as soon as the app is
  ready). Overview's button opens the walkthrough whenever 30m+ is unlogged since the
  last entry (`lib/walk.ts`, shared with Log). The walkthrough offers "your usual" entries
  that start near where it is, as one tap to their usual end (`usualFrom`, `lib/routines.ts`).
  iPhone Shortcuts can't open a home-screen web app (it opens Safari, whose storage is
  separate) — don't suggest it as the nightly nudge.
- Launch screen in `+html.tsx` (removed by `hideLaunchScreen` once ready), persistent
  storage requested on web, backup-due dot on Settings (`lib/backupDue.ts`), header
  respects the top safe-area inset.

### 1. Test on the iPhone. Nothing above has been run in iOS Safari yet.
Specifically: the freeze should be gone (the whole point of the async move), the share
sheet should still open from "Back up my data" (the backup is built as Settings opens so
the tap stays inside Safari's gesture window), the file picker for restore, and offline
launch from the home screen.

### 2. Categories can only be renamed or hidden, not added. Dynamic Type unverified.

### 3. Service worker cache
Old app bundles are pruned once the page reports the one it runs (verified: a second
deploy leaves only the new `entry-*.js` cached). Other hashed assets still accumulate
slowly; bump `CACHE` in `public/sw.js` to reset everything.

---

### Invariants — do not regress these while doing the above

Each of these fixed a bug found on a real device. A new session that "simplifies" any
of them will reintroduce a failure that took a long time to find.

- **Reads never throw into render.** `useDbQuery` loads in an effect; a failed read
  logs and keeps the last value.
- **Tables are bumped in `finally`** (`useWrite` in `hooks/tableVersions.ts`). A failed
  write may well have landed; the UI has to show what is actually stored. A write that
  touches everything (restore, erase) passes `ALL_TABLES`.
- **Import date-fns per function** (`import { format } from 'date-fns/format'`). Metro
  doesn't tree-shake; the barrel import shipped all of date-fns (~125 KB extra).
- **Every write path has try/catch and says something** — inline where the action
  happened, plus a toast. `Alert.alert` is a **no-op** on react-native-web; never use
  it. That is why Save silently did nothing for a whole session.
- **Inserts are idempotent** (`src/db/*.ts`) — the duplicate check and the insert are one
  `INSERT … SELECT … WHERE NOT EXISTS` statement, so two async saves can't both pass it.
  Submits go through `useSubmitGuard`, which ignores a tap while a save is in flight.
- **No `tabBarItemStyle` padding.** It adds to the tab's own and squeezes the label: half of it was
  cut off on phones. Measure `scrollHeight` against the box, don't trust its bottom edge.
- **The toast is not a Modal.** A Modal on web is a full-screen layer and swallowed every
  tap while a toast was up. `ToastLayer` is a pass-through strip at the top.
- **Today waits for its data before opening the fill-in sheet**, and the sheet works from a
  snapshot of the open stretches: saving an entry must not move them underneath it.
- **A night is one entry.** `stretchesToFill` reaches back to last evening, and past midnight
  on a finished day. Splitting at midnight would cut every sleep in two.
- **`scripts/patch-expo-sqlite.js`** — see §11. Each fix is applied independently
  because CI restores a cached `node_modules` that may be half patched.
- **Entries are edited as absolute moments** (from/to are Dates). Offsets from
  the day on screen once rewrote a midnight-crossing entry; don't reintroduce them.
- **`useNow`, not `new Date()` at mount.** Tabs never unmount; a frozen clock meant
  logging after midnight landed on yesterday.
- **`web.output` stays `static`** — see §13.

### How to verify anything is actually fixed

1. `npx tsc --noEmit`, `npx eslint .`, `npx jest` — all must be clean.
2. `npx expo export --platform web` and exercise it in a browser. Test with **real
   data**; an empty database hid a whole bug class.
3. **Confirm what is deployed.** Pushed is not deployed — a broken `postinstall` kept
   Netlify serving an old build for hours while fixes sat in `main` looking shipped.
   Fetch `/`, pull the `entry-*.js` URL out of the HTML, fetch it, and grep for a
   string unique to the commit.
4. The device is the only real test. Desktop Chromium did not reproduce the timeout,
   the OPFS lock, or the install behaviour.

### Still never verified
The nightly notification firing. Dynamic Type at larger sizes. Whether the async
migration fixes the freeze — that is the whole point of task 1.

## 13. Distribution — decided: ship the web build

**Expo Go cannot run this app without a dev server.** `expo-updates` does not work in Expo
Go, so there is no publish-and-open path. Every use requires `npx expo start` running on a
machine reachable by the phone. That means the app cannot be used away from the computer,
and cannot be installed by anyone else at all.

Escaping it needs a development or production build, and on iOS that needs a $99 Apple
Developer account — ruled out by §2. The free Apple ID + 7-day sideload route is real but
needs a signed IPA, which needs a Mac or paid EAS credentials.

**Decision (2026-09-22): ship the web build.** `npx expo export --platform web` → a free
static host (Netlify or Vercel — both are configured in the repo) → Safari → Add to Home
Screen. It gets
an icon, launches fullscreen, needs no laptop, costs nothing, and is the only free route
that makes this a real daily app. Note for the user's benefit: nothing is *downloaded* —
there is no installable file and no App Store, just a URL saved to the home screen.

Tradeoffs knowingly accepted:
- **Notifications don't work on iOS web.** The nightly reminder effectively dies. That is
  tolerable — §5 already calls it the weaker half of the design, and the empty hours on Day
  are what actually create the pressure. The Reminder sheet says so outright rather than
  pretending. **Haptics do survive**, contrary to the original assumption: expo-haptics 57
  ships an iOS Safari implementation that fakes feedback with a hidden switch toggle.
- **Existing phone data does not migrate.** Browser storage is a different store from the
  SQLite file inside Expo Go's sandbox. Whatever is currently logged on the phone starts
  over. This makes the JSON export (and restore, in Settings) more valuable, not less.

**The open question is answered (2026-09-22): `expo-sqlite` does work in the browser.**
Tested by exporting the web build, serving it, logging an entry and reloading — the entry
survived. Three things were required to get
there, and all three are load-bearing:

1. **`metro.config.js` must add `wasm` to `resolver.assetExts`.** Without it the web export
   fails outright — Metro can't resolve `expo-sqlite`'s `wa-sqlite.wasm`.
2. **The database must be opened *asynchronously*.** `openDatabaseSync` can never work on
   web: it blocks the main thread spinning on `Atomics` while waiting for a worker that
   hasn't compiled its wasm yet, and throws `Sync operation timeout` every time. `initDb()`
   now awaits `openDatabaseAsync` and the root layout waits on it before rendering. Every
   query after that is async too (§11) — the sync API was the source of the freezes.
3. **The host must send `Cross-Origin-Opener-Policy: same-origin` and
   `Cross-Origin-Embedder-Policy: require-corp`.** OPFS and the sync bridge need
   `SharedArrayBuffer`, which needs cross-origin isolation. Without these headers the app
   is a blank screen. `netlify.toml` and `vercel.json` both set them, so either host works
   unconfigured; anything else needs the equivalent, which rules out hosts that can't set
   headers at all (GitHub Pages). `require-corp`, not `credentialless` — Safari only
   supports the former.

`src/app/+html.tsx` supplies the home-screen metadata (apple-mobile-web-app tags, touch
icon, theme colour) that Expo's default shell leaves out.

**`web.output` must stay `static`.** It was briefly switched to `single`, because static
rendering used to bake the build date into the HTML — every screen answers "what time is it
now" against a database that does not exist at build time, and that stale markup survived
hydration. Gating the root layout on the database fixed that at the source: effects never
run during static rendering, so the root renders `null` and every route's HTML is a 191-byte
shell with no app content in it. Verified.

`single` cannot be used, because **`+html.tsx` only applies to static rendering**. In SPA
mode Expo emits its own default template and silently drops the shell — no manifest, no
`apple-mobile-web-app-capable`, no theme colour. The symptom is subtle and device-only: iOS
treats the home-screen entry as a plain bookmark and opens it in the default browser instead
of launching standalone. If a future session is tempted by `single`, this is the trap.

The host still needs unknown paths rewritten to `/` (`netlify.toml`, `vercel.json`);
harmless with static output, since the filesystem is checked first.

Expo Go remains the development environment; this only changes what ships.
