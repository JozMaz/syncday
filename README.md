# Scheduler

Day planner for iOS and Android. Local-first SQLite, Hono API on Cloudflare Workers, Neon Postgres.

## Running the app

From the repo root:

```bash
pnpm install
pnpm ios      # native build + install on a simulator (first run, ~5-10 min)
pnpm start    # dev server for subsequent runs
```

`pnpm ios` is only needed after a fresh clone or when native dependencies change.
Day to day, `pnpm start` and pressing `i` is enough.

### Android

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
pnpm android  # native build + install on a running emulator
adb reverse tcp:8081 tcp:8081 && adb reverse tcp:8787 tcp:8787
```

The emulator reaches Metro and a local API only through `adb reverse`, and the
mapping can drop when the emulator restarts; `fetch failed … 127.0.0.1:8787`
means run it again. A physical phone needs `EXPO_PUBLIC_API_URL` pointing at
the Mac's LAN address or the deployed Worker.

Android follows the classic Telegram for Android look rather than copying iOS:
full-width list bands with the section title inside, ripples, a start-aligned
action bar, a floating action button, and Material bottom sheets in place of
action sheets. Screens are shared; only the primitives in `src/ui` (and a few
navigation helpers) have `*.android.tsx` variants, with their props in a shared
`*.types.ts` so the two cannot drift.

**Port 8081 must be free.** If a stale Metro is holding it:

```bash
pkill -f "expo start"
```

**Do not set `CI=1`** when starting the dev server — it disables watch mode, so
edits silently never reach the device.

## Backend

Deployed at `https://scheduler-api.joz-maz-work.workers.dev` on Cloudflare
Workers. `wrangler deploy` from `apps/api` ships it.

Secrets live on the Worker, never in the repo. `apps/api/.dev.vars.example`
lists what a local run needs.

`GET /v1/health` reports whether the database answers — `ok`, `unreachable` or
`unconfigured` — so a deploy can be checked without credentials. It deliberately
says nothing about why, since the endpoint is public.

Attaching a database is one command. It asks for the connection string after
it starts, so copying the command itself cannot clobber the clipboard:

```bash
cd apps/api && pnpm db:connect
```

It checks the shape of the string, runs the migrations, and only then stores it
on the Worker and in GitHub Actions — so a bad paste never gets saved anywhere.
CI re-runs `drizzle-kit migrate` before every deploy, which is safe to repeat:
the `drizzle.__drizzle_migrations` journal means an applied migration is never
applied twice.

```bash
pnpm api      # wrangler dev on :8787
curl localhost:8787/v1/health
```

Local secrets live in `apps/api/.dev.vars` (git-ignored).

### Local database

The API picks its driver from the URL: Neon's HTTP driver for `*.neon.tech`
(the only one that works on Workers), a normal connection for anything else. So
local development and tests run against plain Postgres:

```bash
cd apps/api
pnpm db:setup      # once: initdb + create scheduler_dev and scheduler_test
pnpm db:start      # afterwards
pnpm db:generate   # after changing the schema
psql -h /tmp -p 55432 -U postgres -d scheduler_dev -f drizzle/0000_*.sql
```

Point the app at it with `EXPO_PUBLIC_API_URL=http://localhost:8787`.

## Checks

```bash
pnpm test        # core domain, API sync protocol, symbol catalogue
pnpm typecheck   # all three packages
```

The API tests hit a real Postgres (`scheduler_test`) through Hono's
`app.request`, so they exercise the sync protocol end to end without a server.
Start the database first with `pnpm --filter @scheduler/api db:start`.

## Layout

| Path | What |
|---|---|
| `packages/core` | Domain: recurrence engine, timeline, notification planning. No Expo imports. |
| `apps/mobile` | Expo SDK 57 app, SQLite source of truth, widgets |
| `apps/api` | Hono on Workers, Neon Postgres, sync + auth |

## Icons

Icons are **SF Symbols**, rendered natively by `expo-symbols`. Nothing is
bundled — the glyphs ship with iOS, so they inherit weight, colour and Dynamic
Type automatically. `apps/mobile/src/features/activity-editor/symbols.ts` holds
the curated picker catalogue, typed as `SFSymbol` so a mistyped name fails the
build.

`Icon` itself accepts a plain string, because a symbol read back from the
database is arbitrary user data. SF Symbol names stay the stored key on both
platforms; Android draws the nearest Material Community icon from
`src/ui/icons/sfToMaterial.ts`, and a test fails if the catalogue or a preset
in `core` has no mapping.

## Things that will bite you

- **Metro misses a new `*.android.tsx` for a module it has already resolved.**
  Restart it with `--clear` after adding a platform variant. It also tries
  `.android.ts` → `.ts` → `.android.tsx`, so keep both variants on the same
  extension or the iOS file wins on Android.
- **Android widgets and the running-timer notification are native.** expo-widgets
  only renders on iOS; `apps/mobile/modules/scheduler-android` holds the Glance
  widgets, the ongoing countdown that stands in for the Live Activity, and the
  exact-alarm check. The app feeds both platforms the same timeline.

- **Native builds are required** for widgets, glass effects and calendar access.
  Expo Go cannot run this app.
- **iOS allows 64 pending local notifications.** The scheduler keeps a rolling
  window of the nearest ~50 and reschedules; never schedule per occurrence.
- **Apple's Sleep Schedule is not readable** by any public API, so sleep is set
  up manually in onboarding rather than detected.
- **There is no public API for the display corner radius** either. Leave
  `sheetCornerRadius` unset so UIKit matches the device; any hardcoded value is
  wrong on most iPhones.
- **Sync is push-then-pull, last-write-wins per row.** Deletes are tombstones,
  and a row edited while its push was in flight stays pending on purpose.
- **A screen that opens right after a write reads the mirror, not the server.**
  Creating a group writes it and its membership locally from the response, since
  the sync round that would otherwise bring it may already be in flight and will
  not include it. `syncNow` waits for a running round before starting its own,
  so "sync now" means now.
- **Groups are server-owned.** `groups`, `group_members` and `group_invites` come
  down through pull and are never pushed back; every change goes through
  `/v1/groups/*`. A device that could push them could write itself into a group.
- **`canEditShared()` is the only permission rule**, and both the app and the
  server call it. If the interface offers a control the server would refuse, the
  two have drifted — fix the shared function, not one side.
- **Invitations are delivered by share link.** Cloudflare Workers have no mail
  transport (MailChannels' free tier ended in 2024). Set `RESEND_API_KEY` and
  `INVITE_FROM_EMAIL` on the Worker and email starts working with no code change;
  until then the app hands the link to the system share sheet.
- **Apple and Google have no registration step.** The first sign-in creates the
  account, which is why there is one button rather than two. Only the
  address-and-password path needs a form, and `validateRegistration` in `core`
  runs in that form and again in the route, so the field the interface
  highlights is the field the server rejected.
- **Signing up is two steps.** Creating the account asks only for an address and
  a password; the name and picture come next, in a step Apple and Google fill in
  on the person's behalf. `users.onboarded_at` is what the gate reads, so an
  account that exists without a name never reaches the app — a shared event has
  to have someone's name next to it.
- **Being offline is not a reason to sign somebody out.** The access token
  lasts fifteen minutes, so a refresh that fails is usually a refresh that never
  arrived. Only a 401 ends the session; anything else leaves it alone and the
  next attempt tries again. `sessionIsGone` is the whole rule.
- **The device belongs to one account, and the database says which.** The owner
  is recorded in `local_state`, not in app storage: the two can be cleared
  separately, and a schedule whose owner is unknown must not be handed to
  whoever signs in next. Signing in as somebody else wipes and reseeds.
- **Signing in holds the sync loop still.** Clearing the database is itself a
  change the loop reacts to, and until the new tokens are stored that round runs
  as the outgoing account — pulling their schedule straight back onto the device
  that just erased it. `duringAccountSwitch` is what stops it.
- **A refused push is reported, not swallowed.** The server names the rows it
  would not accept; the client stops resending them and says how many there
  were, since the next pull silently replaces them and the edit would otherwise
  look like it simply never took.
- **Everything reached from Settings is pushed, not presented.** A settings
  tree is walked into and back out of, so profile, groups and creating a group
  all live in `app/(tabs)/(settings)/` rather than as root modals. The large
  title belongs to the tab's root screen alone; anything pushed onto it carries
  an inline one and gets the back button as its only way out.
- **Everyone has a colour from the moment they exist.** `defaultProfileColour`
  derives it from the account id, so it is the same on every device and no
  migration was needed to give it to accounts that already existed. The stored
  column holds only a deliberate choice; `profileColour` is what to paint.
- **`Text` rescales the line box when a caller overrides only `fontSize`.**
  A variant carries its own `lineHeight`, so setting a larger size alone clips
  the glyphs — inside a circular avatar that looks like the initials failed to
  draw rather than like a typography bug.
- **An image travels as base64 inside the body, not as raw bytes.** React
  Native rewrites `Content-Type` from the blob it is handed, and a blob read off
  a `file://` URI carries no type — so the server was told the format was
  something it did not support. The picker knows the real type; it is sent
  where nothing can overwrite it.
- **Avatars are keyed randomly in R2, never by user id**, and served without
  authentication: the key is the capability, the way a provider's own photo URL
  is. Anything else breaks `<Image>` as soon as the access token rotates.
- **An address typed into a form is only a claim.** Invitations are matched by
  address, so honouring an unverified one would let anyone who signed up with
  somebody else's address walk into their groups. `users.email_verified` is true
  for Apple and Google without asking, and for an address confirmed by email.
  A share link works either way — there the token is the proof.
- **Emailed links are one-shot and stored hashed**, like refresh tokens: a leak
  of the database must not let anyone confirm an address or take an account
  over. A confirmation link cannot reset a password and a reset link cannot
  confirm an address; resetting also ends every session the account had.
- **Forgetting a password answers the same way for any address.** Saying whether
  one has an account would turn the endpoint into a way of finding out who is
  registered. Nothing is sent for an account that only signs in through Apple or
  Google, since there is no password to change.
- **Without `RESEND_API_KEY` nothing is delivered** and the calls still succeed,
  so the app says so rather than leaving someone waiting for a link that was
  never sent.
- **Never hold a postgres-js client between requests on Workers.** It owns a
  socket, and a Worker may not touch an I/O object another request created, so
  every second request fails with "Cannot perform I/O on behalf of a different
  request". `createDb` therefore reuses a client only outside a Worker, or when
  the URL is Neon's — that driver is stateless `fetch`. Local `wrangler dev`
  runs on workerd too, so this bites there long before production.
- **Never exchange the Google authorization code yourself.**
  `Google.useAuthRequest` redeems it internally and fills the result's
  `id_token` and `authentication`. Exchanging it again spends a code Google has
  already redeemed, and the sign-in ends in `invalid_grant` after appearing to
  succeed. The iOS OAuth client's redirect is the bundle id —
  `com.josh.scheduler:/oauthredirect` — which Expo already registers as a URL
  scheme at prebuild, so no native config is needed.
- **Apple gives a name exactly once**, on the first authorization, and only to
  the client. `signInWithApple` forwards it to `/v1/auth/apple`; drop that and
  the account has no name for good.
- **A checklist line stores `doneOn`, not a `done` flag.** A line shared by a
  repeating event has to share its text without sharing its ticks, so it counts
  as done only on the day it was ticked. `ScheduleRule.detailScope` decides
  whether the note and the list are shared by the series or kept per day, and
  `detailsScopeOf()` is the only place that decision is read.
