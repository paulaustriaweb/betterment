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
six-day plan on Sept 21, and that plan was finished the same day — see §10. All five tabs are
built, so the remaining days are slack. Spend them on §12 and §13, not on new features.

---

## 3. Design system

**Direction: Soft Blush — locked 2026-09-21.** Light, warm, pink. Earlier dark explorations are dead; don't revive them.

Full reference: **canvas — "Betterment — UI Direction"**, artifact `9j87CxXNxa9iK6aAWXZqTw`. Under the *"Final system — Soft Blush"* heading you'll find Overview, Agenda, Log, Money, Goals, plus three spec boards: **Design tokens — final**, **States & feedback**, and **Motion & microinteractions**. The screens are clickable prototypes, not pictures — match them, don't reinterpret them.

`src/lib/colors.ts` is the code mirror of the tokens board. If they ever disagree, the board wins and the file gets fixed.

### Palette
```
ground     #FBEDF1   app background (warm blush — NOT white; cards float on it)
surface    #FFFFFF   cards, tab bar
ink        #2B1F24   primary text, dark "Logged" cards
inkSoft    #6B5A61   secondary text — AA-safe on ground, don't go lighter for text
inkFaint   #9E8B92   inactive icons only, never body text
line       #F5DFE6   hairlines, dividers
rose       #C43C6E   primary action, hero card fill
roseDeep   #9E2A55   pressed state, text on tinted backgrounds
rosePop    #F84E88   highlight — today's bar, "Longest gap" card, accents
roseTint   #FFE3EC   chip fills, soft banners
gap        #F2E4E8   unlogged time on bars — this color IS the product's core idea
danger     #A63232   destructive actions, errors (deliberately not pink)
```
Category colors — each is a triple (`dot` for bars/markers, `fill`+`text` for agenda blocks and category cards). Every fill/text pair clears 4.5:1:
```
Work / Freelance  dot #5271C4  fill #DCE4F7  text #2E4488
Study / School    dot #8663C4  fill #E8DEF7  text #5B3A9E
Reading           dot #4E9B77  fill #D9EFE3  text #256247
Sleep             dot #5E6BA8  fill #DFE2F2  text #3A4680
Gaming            dot #CE9440  fill #FBEBD2  text #7E5312
Scrolling         dot #4C9A96  fill #D7EDEB  text #2A6B68
Watching          dot #C97361  fill #FADFD9  text #8F3C2A
Other             dot #93858A  fill #EDE7E9  text #5C4F54
```
Type: **Instrument Sans** via `@expo-google-fonts/instrument-sans`. Scale, radii, spacing and elevation live in `src/lib/colors.ts` and on the tokens board. All numerals use `tabular-nums` so times don't jitter while steppers run.

No gradients, no glassmorphism, no emoji-as-icons, no Inter/Roboto. Plain 2px-stroke line icons via `react-native-svg`.

### Layout language
Bento: one wide hero card, then split half-cards, then a grid or list. Cards sit on the tinted ground with generous radii (24) and very tight shadows — depth comes from *value contrast* between cards (rose / ink / pop / white), never from heavy blur.

### Density & disclosure (see the "Density & disclosure" board)
Whitespace is a component, not leftover room — it's what makes the one display number readable.
- **Five blocks per screen, maximum:** header · hero · one supporting group · one entry point · one action. A sixth block means something belongs behind disclosure.
- **One question per screen.** Overview answers "how much is missing?". "Missing from what?" is a *different* question — it opens a sheet.
- **Nothing below the fold** on the five primary screens. If it doesn't fit, it moves into a sheet — never shrink type or gaps to make room.
- **Summary + one insight.** Show the total and the single most useful line ("Sleep leads at 29%"); the full breakdown is one tap away.
- **Sheets, not screens,** for anything you'd immediately back out of: category breakdown, add expense, add goal, quick-log from an agenda gap, settings/export.
- **Optional input starts collapsed.** Note and preview on Log are one-line rows until tapped, so nothing competes with duration → time → category → save.
- **Slack collects in one place:** the primary action uses `marginTop: 'auto'` so empty space pools above it instead of leaking between rows.
- Spacing scale: 26 top inset · 18 side rail · 11 between sibling cards · 15–18 between groups · 16–20 card padding.

### Hierarchy law (see the "Hierarchy law" board — treat these as review criteria, not vibes)
Six text levels exist. No screen invents a seventh.

| | Level | Rule |
|---|---|---|
| L1 | Display 42/700 | **Exactly one per screen** — that screen's whole thesis (unaccounted hours, net, days left). Never two. |
| L2 | Stat 25/700 | Inside cards only. Two or three per screen, never more. |
| L3 | Title 23/700 | Screen name. Always top-left, same position on every page. |
| L4 | Body 13/500 | Content rows — the only level allowed to repeat many times. |
| L5 | Label 11.5/600 | Card labels, always paired with an icon chip so it reads as a header. |
| L6 | Caption 10.5/400 | Support only. Never the sole home of information the user needs. |

- **Weight before size.** 700 numbers/titles · 600 labels/actions · 500 body · 400 captions. Two levels never share both a size and a weight.
- **Color reinforces rank**, never replaces it: `ink → inkSoft → inkFaint` follows the same ladder.
- **One 18px rail.** Every title, label and row starts on the same left edge. Nothing is centered except empty states.
- **Hero → split → detail** on every screen, so scanning habits carry across tabs.
- **One rose surface above the fold.** Two rose cards means neither is emphasis.
- **Numbers right, names left**, figures in `tabular-nums` so values form a readable column.
- **Size only decreases going down a screen.** A bigger thing below a smaller thing means the hierarchy broke — treat it as a bug.

### Interaction patterns (prototyped in the canvas — port these, don't reinvent)
- **Range pills** (Overview, Money): tap switches every stat, the sparkline and the grid at once. Numbers count to their new value rather than snapping.
- **Agenda gaps:** unlogged stretches render as **dashed, tappable blocks** labelled "2h 30m unaccounted — tap to log" that route to Log pre-filled. This is the single most important interaction in the app — the product's premise as a button.
- **Log steppers:** duration is the primary control (−/+ 15m), start has its own steppers, end is derived. "End now" snaps to the current time. The preview bar and overlap banner update live as you adjust.
- **Category chips:** horizontal snap-scroll (`ScrollView horizontal` + `snapToInterval` + `decelerationRate="fast"`), selected = ink fill + pop dot, with `Haptics.selectionAsync()`.
- **Goals check:** circle fills, check draws, row strikes and animates down to Completed (`LayoutAnimation` or Reanimated — never teleport).
- **Undo over confirm:** destructive-looking actions complete immediately and offer **Undo in a toast** (6s). Only genuinely destructive deletes get a confirm sheet. See the States board.
- **Day bar / agenda / sparkline:** plain `<View>` flex-proportioned segments and inline `react-native-svg` polylines. No chart library — still a hard requirement.

### Motion
Four durations only: **90 / 160 / 240 / 320ms**. Standard easing `cubic-bezier(.2,.8,.2,1)` in, `(.4,0,1,1)` out; springs for sheets and toasts. Honor **Reduce Motion** by collapsing everything to a 120ms opacity cross-fade — the now-line pulse stops entirely, and no layout ever depends on an animation finishing. Per-element specs are on the Motion board.

---

## 4. Architecture

### Stack
| Layer | Choice | Why |
|---|---|---|
| Framework | React Native via Expo, **TypeScript strict mode** | catches the date-math bugs this app lives or dies on |
| Navigation | expo-router (bottom tabs) | file-based, matches the 4-tab structure exactly |
| Database | expo-sqlite | local, on-device, no server |
| State | React state + small custom hooks per domain — **no Redux, no Zustand, no react-query** | app is 4 tabs and a handful of tables; a library here is weight with no payoff |
| Notifications | expo-notifications (local only) | |
| Dates | date-fns | |
| Charts | Custom `<View>`-based bars — confirmed by the mockup, no library needed | |
| Haptics | expo-haptics | free tactile polish, Expo Go compatible |
| Testing | Jest, logic only (no component tests at this scope) | |
| Lint/format | ESLint + Prettier | |

**Explicitly NOT using:** Node/Express (no server — the app talks to SQLite directly), Firebase/Supabase/any cloud DB, Redux/Zustand/react-query (state needs don't justify them here).

### Folder structure
```
src/app/                    expo-router routes (thin — screens compose components + hooks)
  (tabs)/index.tsx           Overview
  (tabs)/agenda.tsx          Agenda (vertical timeline + tappable gaps)
  (tabs)/log.tsx             Log
  (tabs)/money.tsx           Money
  (tabs)/goals.tsx           Goals
src/
  db/
    client.ts                expo-sqlite connection, single instance
    migrations.ts             ordered migration list, PRAGMA user_version runner
    timeBlocks.ts             typed queries: insert/update/delete/listByDay/listByRange
    transactions.ts           typed queries
    goals.ts                  typed queries
    settings.ts               get/set typed key-value (currency, reminder time, etc.)
  hooks/
    useTimeBlocks.ts           reads + exposes mutate fns; re-fetches after writes
    useTransactions.ts
    useGoals.ts
    useSettings.ts
  lib/
    time.ts                   pure: unaccountedHours(), detectOverlap(), formatDuration()
    currency.ts                pure: formatCurrency(amount, code) — no hardcoded ₱ in components
    colors.ts                  design tokens from Section 3, one source of truth
  components/
    DayBar.tsx, WeekBars.tsx, CategoryChip.tsx, StatCard.tsx, GoalCard.tsx, TabBarIcon.tsx
  constants/
    categories.ts              seed data for first run (id, name, color, is_active)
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
-- seeded on first run: currency='PHP', reminder_time='23:30'
```
Timestamps: ISO 8601 strings, local time. Amounts: plain `REAL`, no currency symbol stored — `settings.currency` drives display formatting via `lib/currency.ts`. This is what makes the app portable without adding real multi-user complexity: someone else clones it, changes one setting, done.

### Error handling
Every SQLite write wrapped in try/catch. On failure: don't fail silently — surface a small inline banner ("Couldn't save — try again"), log the error. This directly targets the failure mode the original notes already flagged as the most common silent bug in Expo+SQLite apps.

### Testing
Jest, logic-only, no component/UI test harness (not worth the setup cost at this scope/timeline):
- `lib/time.ts` — `unaccountedHours()`, `detectOverlap()` (these are the two functions where an off-by-one ruins the entire premise of the app)
- `lib/currency.ts` — `formatCurrency()`

---

## 5. Features (v1)

Five tabs: **Overview · Agenda · Log · Money · Goals.**

### Tab 1 — Overview
- Range pills (Today / This week / This month) driving every number on the screen
- Hero card: "Xh unaccounted" as the single most prominent number, with a 7-point sparkline
- Split cards: "Logged" (ink) and "Longest gap" (pop)
- "Where it went" 2×2 category grid, with Unaccounted as the fourth, rose card

### Tab 2 — Agenda
- Month header, week date strip, vertical hour-gridded timeline with a live now-line
- Logged blocks in category fill+text colors
- **Gaps render as dashed, tappable "Nh unaccounted — tap to log" blocks** that route to Log pre-filled

### Tab 2 — Log
- Add a time block: start, end, category (swipeable chip picker), optional note
- Start defaults to the end of the last logged block
- Edit/delete existing blocks
- Overlap warning, non-blocking
- Today's blocks list below the form

### Tab 3 — Money *(cuttable if Section 10's 6 days run out)*
- Add expense/income: amount, category or source, date, note
- Monthly totals: spent / earned / net
- Expenses/Income segmented list, most recent first

### Tab 4 — Goals *(cuttable if Section 10's 6 days run out)*
- Add goal + deadline, countdown in days, sorted nearest-first
- Tap to mark complete (animates to Completed section)

### Nightly reminder
- Local notification, default 11:30 PM, configurable in settings
- Tapping it opens directly to the Log tab
- **Known limitation:** iOS won't let this override silent mode or force interaction. It's a nudge, not an alarm — the day bar's gray gap is what actually creates pressure.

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

`tsc`, `expo lint`, 138 Jest tests and `expo export --platform web` are all clean.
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
  never sync state in an effect — adjust during render against a signature (see Log's route
  params, and AddTransactionSheet loading the row being edited). `react-hooks/immutability`:
  no reassigning a variable inside `.map` during render (why `cumulative()` lives in
  `lib/money.ts`). `react-hooks/refs` is disabled *locally* in `DayTrack` with the reasoning
  inline — PanResponder callbacks never run during render, and recreating the responder
  mid-drag would strand the baseline `gestureState.dx` is measured against.
- **Swipe rows use core `Animated` + `PanResponder`, not gesture-handler.** They render
  inside a `Modal`, where gesture-handler needs its own root view and silently stops
  responding without one.
- **Wording is deliberately plain** (see §3 and the copy commit): "not logged" not
  "unaccounted", "entry" not "block", "left over" not "net", "Day" not "Agenda".

### Deliberate deviations from the mockups
- The Log mockup has a close button; the real Log is a tab, so there is nothing to close.
- Edit/delete live in sheets rather than permanent lists, keeping screens inside the
  five-block density rule while preserving the CRUD the spec requires.

---

## 12. Open items — read this before touching anything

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
- **The toast is not a Modal.** A Modal on web is a full-screen layer and swallowed every
  tap while a toast was up. `ToastLayer` is a pass-through strip at the top.
- **Log's from/to are `null` until touched** and follow the defaults until then (chain
  from the last entry, else end at now); data arrives after the first render, so a value
  captured at mount is wrong.
- **`scripts/patch-expo-sqlite.js`** — see §11. Each fix is applied independently
  because CI restores a cached `node_modules` that may be half patched.
- **Entries are edited as absolute moments** (Log's from/to are Dates). Offsets from
  the day on screen once rewrote a midnight-crossing entry; don't reintroduce them.
- **`appliedSignature` starts `null`** in Log. Tabs mount lazily, so the first tap on
  a gap after launch is that screen's first render; seeding it with the incoming
  params drops them and logs to today.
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
