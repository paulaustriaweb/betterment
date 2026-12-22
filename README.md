# Betterment

An offline-first iOS time and money tracker built around one idea: **the gap is the point.**

Most trackers reward you for showing up — streaks, checkmarks, a cheerful "well done!". Those are easy to rationalize away, and they say nothing about the hours you actually lost. Betterment inverts it. Your day is a list from midnight to now, and everything you haven't logged sits in it, right where it happened: *"2h 30m not logged. Fill in."*

No streaks. No badges. Just an honest answer to "where did today go?"

---

## What it does

**Today** — the day as one 24-hour ribbon with gray where nothing was logged, and under it every entry and every gap in order. **Tap a gap and it asks one question: until when, doing what?** Tapping the activity saves it and moves to the next gap, so a whole day fills in with one tap per activity. Entries you repeat are offered whole. The strip of days at the top makes a forgotten day work the same way.

**Trends** — a week or a month: how much you logged a day, each activity with its change since last time, whether you hit your own daily targets, and what kept you up after 11 PM.

**Money** — what's left this month, and every transaction that got it there, grouped by day. Adding one uses an in-sheet keypad rather than the OS keyboard, which would otherwise cover half the sheet.

**Goals** — nearest date first, with the days left. Tap the circle to finish one.

**Settings** — currency, activities, when your day ends, and a JSON backup you can restore from. Nothing personal is hardcoded; clone it, set your currency, rename the activities you don't want, and it's yours.

**Nightly question** — at midnight, or a time you pick, the app rings and asks what you did that day, then opens straight into filling it in. Pick a ringtone; a day you missed entirely is offered again the next time you look. It rings only while the app is open, see the tradeoffs below.

---

## Running it

Requires Node. Development runs in Expo Go on a phone:

```bash
npm install
npx expo start
```

Scan the QR code with the iPhone Camera app, which hands off to Expo Go. Phone and computer need to be on the same Wi-Fi (`npx expo start --tunnel` if not).

```bash
npm test        # Jest — the date and money logic
npx expo lint   # ESLint
npx tsc --noEmit
```

## Installing it on a phone

Expo Go needs a dev server on the same network, so it can't be the thing you actually use each night — and with no Apple Developer account there's no App Store build either. So the real app is the **web build, added to the home screen**:

```bash
npx expo export --platform web   # → dist/
```

Deploy `dist/` to any static host and open it in Safari → Share → *Add to Home Screen*. It gets an icon, launches without browser chrome, and works offline.

**The host must send two headers**, or you get a blank screen:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

`expo-sqlite` compiles to WebAssembly and stores the database in OPFS, which needs `SharedArrayBuffer`, which needs cross-origin isolation. (`require-corp` rather than `credentialless` — Safari only supports the former.) The build is also a single-page app, so unknown paths have to be rewritten to `/`.

`netlify.toml` and `vercel.json` both set all of this up, so either host works with no configuration. On anything else, configure the equivalent — and note that a host which can't set response headers at all, such as GitHub Pages, can't run this.

---

## Stack

React Native via **Expo (SDK 57)** · **expo-router** file-based tabs · **expo-sqlite** for local storage · TypeScript in strict mode · date-fns · react-native-svg.

No backend, no cloud database, no accounts, no analytics. The app talks to SQLite on the device and nothing leaves the phone.

### A few decisions worth explaining

**No state management library.** Domain hooks read SQLite through one small hook that re-reads when a write touches its table. Saving a time entry doesn't re-render Money. Roughly a hundred lines where Redux or React Query would have been a dependency.

**Every query is async.** `expo-sqlite`'s synchronous API blocks the browser's main thread waiting on a worker, which showed up on a real phone as frozen tabs and saves that landed twice. Nothing calls it any more, and inserts check for duplicates in the same statement.

**Colours are computed, not picked.** The activity palette came from a search that keeps every pair apart under simulated colour blindness. The hand-picked set it replaced had Sleep and Work all but identical.

**Migrations from day one.** `PRAGMA user_version` plus an append-only list of migration functions. The app is meant to hold years of nightly data; the schema will change, and "delete the app and start over" isn't an acceptable upgrade path.

**Spans are merged before summing.** Overlapping blocks are permitted by design, which means naively adding durations double-counts minutes — and could report *negative* unaccounted time. `lib/time.ts` merges intervals first. This is the bug the test suite exists to prevent.

**No chart library.** The bars, ribbon and balance line are flex-proportioned `View`s and inline SVG. A charting dependency would have outweighed everything it drew.

---

## An honest tradeoff

This was built in six days against a fixed deadline, and the schedule shaped it.

The biggest compromise: **there are no component tests.** The test suite covers `lib/` — the date arithmetic, gap detection, money sums — because that's where a silent off-by-one destroys the app's entire premise. The UI was verified by using it on a real device instead. At this scope that's the right trade, but it's a trade, not a principle.

The second: the **nightly question is the weakest part of the design and always was.** iOS won't let a local notification override silent mode or demand a response. It's a nudge. The actual pressure comes from opening Today and seeing three gray hours where your evening went — which is why that interaction got the engineering attention and the notification got a checkbox.

Shipping as a web app makes that worse rather than better: **iOS gives a home-screen web app no scheduled notifications at all**, so the app can ring only while it's open. Opened later that night, it asks then. For a closed app, Settings offers a repeating calendar alert, and says plainly why it's needed. (Haptics survive — `expo-haptics` fakes them on iOS Safari with a hidden switch toggle.) That's the price of the only free route to an installable app, and the gaps on Today were always the part carrying the weight.

## Not built (deliberately)

Sync between devices, deleting activities (they can be hidden), dark mode, and a book tracker. Scoped out to protect the parts that make the app worth opening every night.

## License

MIT
