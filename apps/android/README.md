# Syncday for Android

The native Android app: Kotlin, Jetpack Compose and Material 3, on the same
API and sync protocol as the SwiftUI app in `apps/ios`, screen for screen.
What is still missing, and what only the account owner can set up, is in
[RELEASE.md](RELEASE.md).

## Modules

| Module | What it holds | iOS counterpart |
|---|---|---|
| `core` | Plain Kotlin/JVM: models, recurrence, timeline, groups, habits, focus, planning, notification planning. No Android. | `SyncdayCore` |
| `data` | Room store (every synced row as JSON in one table), API client, sync engine, repositories, queries. | `SyncdayData` |
| `app` | Compose UI, notifications, widgets, phone calendar. | `Syncday` |

`core` is ported from SyncdayCore function by function and its tests are the
iOS tests ported case by case (`core/src/test`), so both apps compute the same
day, the same reminders and the same colours.

## Running it

Needs JDK 17 and the Android SDK (`local.properties` with `sdk.dir`, not committed).

```bash
cd apps/android
./gradlew :core:test                          # the ported SyncdayCore tests
./gradlew :app:connectedDebugAndroidTest      # the day swipe, on a running emulator or phone
./gradlew :app:installDebug                   # debug build against the production API
./gradlew :app:installDebug -Papi=local       # debug build against wrangler dev on this Mac
./gradlew :app:assembleRelease -Psigned=debug # minified release, signed with the debug key, to measure
```

`-Papi=local` points the debug build at `http://10.0.2.2:8787`, which is the
Mac seen from the emulator. Start the API first: Postgres on port 55432
(`pg_ctl -D .pgdata start`), then `pnpm dev --port 8787 --ip 0.0.0.0` in
`apps/api`. Cleartext HTTP is allowed only in the debug build and only to
that address and localhost.

A release build run against production with an account that exists only in
the local database gets a 401, signs out and wipes its local copy. That is
expected.

## Strings

`app/strings.txt` is the source. `python3 scripts/strings.py` writes
`values`, `values-cs` and `values-pl` from it. Czech and Polish come from the
iPhone app's `Localizable.xcstrings`, matched on the English text, so both
apps say the same thing. A line can carry its own translations
(`name = English || cs=… || pl=…`) where Android needs different words, such
as "this phone" for "this iPhone". Plurals are `name[] = …`. The script stops
on a duplicate name.

## Where Android differs from iOS on purpose

- **Reminders.** The server pushes only to APNs, so the phone plans its own
  notifications with the same planner as iOS (`core/notifications`). Events,
  habit nudges, the morning and evening recap, focus steps and the morning
  nudge on an empty day share a budget of 50. They are set as exact alarms (`USE_EXACT_ALARM`) and planned again
  after every data change, a reboot, a clock or time zone change, each alarm
  that fires, and every 6 hours through WorkManager.
- **Live Activities.** The now card's "Pin" (Pro) and a running focus timer
  are ongoing notifications that count down by themselves. On Android 16 they
  ask to be promoted to live updates in the status bar.
- **Widgets.** Glance: "Current activity" (small, tall, medium and large) and
  "Habits" (Pro). Each redraw reloads its data. An alarm wakes them at the
  next block edge, and every 10 minutes while a block runs.
- **Pro.** It cannot be bought on Android yet. A plan bought on iPhone works,
  and locked features explain that in a dialog instead of a paywall.
- **Sign-in.** Email and password only. An account that only ever used
  Sign in with Apple has to set a password on the iPhone first.
- **Links.** `syncday://invite/<token>` works now. The
  `https://syncday-api.joz-maz-work.workers.dev/l/<kind>#<token>` links
  (invite, reset, verify, email change) are declared with `autoVerify`, but
  they open in the app only once the API serves `/.well-known/assetlinks.json`.
- **Phone calendar.** `CalendarContract` instead of EventKit. It is read
  only, needs `READ_CALENDAR` only when turned on, and is never uploaded.

## What is in the app

- **Account and onboarding.** Sign in, register, forgot password, profile
  with photo or emoji avatar, account type, change email, verify email,
  delete account.
- **Today.**
  - Swipe the day sideways for the next or previous one; TalkBack steps it
    from the week strip.
  - Week strip, scope chips, announcements, now card (Done, Focus, Pin).
  - Rollover banner (Pro).
  - Habits strip and shared goals.
  - All-day calendar chips.
  - Timeline with plans, calendar events and free time ("Fill", Pro).
  - Day templates (Pro).
- **Events.** Editor (repeat, reminders, checklist, notes, shared with or
  for whom) and detail (hold to complete, RSVP, history, checklist, focus).
- **Activities**, **Insights**, **Focus** (rhythms, running ring, records).
- **Groups.**
  - Hero, actions, today in the group, members and roles, invitations with
    seats, announcements.
  - Name, who can add, working hours, share busy, leave or delete.
  - Team availability with "Find a time" (Pro groups).
- **Settings.** Appearance (themes and accents for Pro), notifications
  (recap and quiet hours, with a warning when the system blocks
  notifications), phone calendar, feedback, about.
- **Notifications.**
  - Channels: events, habits, recap, focus, morning nudge, "now and focus".
  - The morning nudge on an empty day, free and on by default, with the days,
    time and messages set in the admin (`GET /v1/config`).
  - Actions: "+250 ml" or "Done" on a habit, "Move unfinished to tomorrow"
    on the evening review.
- **Widgets** and **links** as above.

## Not done yet

See [RELEASE.md](RELEASE.md), part 3.
