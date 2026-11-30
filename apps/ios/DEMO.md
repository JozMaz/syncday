# Demo mode (Debug builds only)

Runs the app signed in as a fake account ("Alex Morgan", family account type) on an
in-memory database filled with the sample fortnight: the sample week, three groups
(Morgan family, Product team, Riverside runners) with other members, notes, RSVPs,
shared goals, marks, habits and focus time. Sync is off and nothing reaches the
network: the few server reads the screens make (team availability, team progress,
sent invites) are answered on the device by `DemoServer`; anything else fails as offline.
Every launch starts fresh.

## Settings

All are environment variables (or `-KEY value` launch arguments, except `SYNCDAY_FORCE_PRO`).

| Variable | Values |
| --- | --- |
| `SYNCDAY_DEMO` | `1` turns demo mode on |
| `SYNCDAY_FORCE_PRO` | `1` makes the account and its groups Pro |
| `SYNCDAY_DEMO_SCHEME` | `light`, `dark` or `system` (the in-app theme setting) |
| `SYNCDAY_DEMO_ACCENT` | an accent colour key (`blue`, `indigo`, `purple`, `pink`, `red`, `orange`, `green`), for light and dark |
| `SYNCDAY_DEMO_THEME` | `default`, `midnight`, `paper`, `forest` or `rose`; pair it with the theme's accent, as picking it in Settings would |
| `SYNCDAY_DEMO_TAB` | `today`, `activities`, `insights`, `settings` |
| `SYNCDAY_DEMO_GROUP` | `family`, `team`, `club`: pushes that group's screen (use with `SYNCDAY_DEMO_TAB=settings`) |
| `SYNCDAY_DEMO_SHEET` | a sheet to open on launch, below |
| `SYNCDAY_DEMO_DAY` | days from today for the Today tab to open on, e.g. `-1`, `2`, `-60` (empty); event sheets look for their event from that day, and the team sheet opens on it |
| `SYNCDAY_DEMO_MINUTE` | pins the clock of Today and the event detail to this minute past midnight, e.g. `1350` (nothing on now) |
| `SYNCDAY_DEMO_EMPTY` | `activities`, `habits`, `events`, `answers` (the viewer's own going / maybe answers), comma-separated: removes them from the sample, for their empty states |
| `SYNCDAY_DEMO_SCROLL` | `end` starts the Today list scrolled to the bottom and the Activities list at its last group, `habits` scrolls it to the habits strip; `middle` or `end` scrolls the event editor and event detail to the rows tagged with that id; on Settings `middle` scrolls to Appearance and `end` to About, on the profile page `end` to the account actions, on a group `middle` to its people and `end` to its settings, on the new group form `middle` to who can add events and `end` to the invitations, and on the paywall `end` scrolls to the plans |
| `SYNCDAY_DEMO_OFFSET` | points: scrolls the open list or form (Today, Settings, a group, an event…) that far down, as a finger would, so a scroll can be filmed screenshot by screenshot |
| `SYNCDAY_DEMO_STATUSBAR` | `hidden`: no clock or battery, so a mockup can draw its own over the real top of the screen |
| `SYNCDAY_DEMO_ICON` | the Home Screen icon as `<background>-<blocks>`, e.g. `pink-match` or `green-amber`; the sign-in and profile screens take its colour |
| `SYNCDAY_DEMO_ROUTE` | starts short of the app: `auth` (signed out), `profileSetup`, `accountType`, `groupSetup:<type>`, `calendar:<type>`, `notifications:<type>` or `pro:<type>` (`personal`, `family`, `business`, `group`) |
| `SYNCDAY_DEMO_PUSH` | `profile` pushes the profile page, `changeEmail` the change of email, `feedback` the feedback form, `newGroup` or `newGroup:family\|business\|group` the new group form (use with `SYNCDAY_DEMO_TAB=settings`) |
| `SYNCDAY_DEMO_INVITES` | `1` puts an invitation to "Book club" in Settings, answered as if the server took it |
| `SYNCDAY_DEMO_UNVERIFIED` | `1` leaves the demo account's address unconfirmed |
| `SYNCDAY_DEMO_PERIOD` | `day`, `week` or `month`: the period Insights opens on |
| `SYNCDAY_DEMO_FOCUS` | with `SYNCDAY_DEMO_SHEET=focus…`: `running`, `paused`, `break` or `noBreaks` starts a session first, `pickNoBreaks` opens the start screen on "No breaks"; without it any stored session is cleared |
| `SYNCDAY_DEMO_CALENDAR` | `on` stands in sample iPhone calendars (Work, Personal, Birthdays) with today's events; `offer` shows the one-time calendar offer in Today; without it the offer counts as answered |
| `SYNCDAY_DEMO_PLANS` | the paywall always shows Pro at 799 Kč a year and 99 Kč a month, Team at 1 990 Kč and 249 Kč, in demo mode; `trial` gives the yearly plan a 7-day free trial |

Sheets: `newEvent`, `event:first` (next event today), `event:<title or activity>`
(e.g. `event:Long run`), `editEvent:first`, `editEvent:<title>`, `activity:new`,
`activity:first`, `activity:<name>`, `activity:family|team|club` (that group's first activity), `habit:new`, `habit:first`, `habit:<name>`,
`paywall`, `paywall:<PremiumFeature>`, `focus`, `focus:event` (the first activity, as if from an event ending in 75 minutes), `focus:now` (what the Now card's Focus pill opens at `SYNCDAY_DEMO_MINUTE`), `team:family|team|club`, `fillGap`,
`accountType`, `invite:<token>` (an invite link: `invite:demo` asks to join Book club and joins on Join, any other token fails).

## From the command line

```sh
cd apps/ios
xcodebuild -project Syncday.xcodeproj -scheme Syncday -destination 'platform=iOS Simulator,name=iPhone 17' \
  -derivedDataPath /tmp/dd-demo -quiet build
xcrun simctl install booted /tmp/dd-demo/Build/Products/Debug-iphonesimulator/Syncday.app

SIMCTL_CHILD_SYNCDAY_DEMO=1 SIMCTL_CHILD_SYNCDAY_FORCE_PRO=1 SIMCTL_CHILD_SYNCDAY_DEMO_SCHEME=dark \
SIMCTL_CHILD_SYNCDAY_DEMO_TAB=settings SIMCTL_CHILD_SYNCDAY_DEMO_GROUP=team \
  xcrun simctl launch --terminate-running-process booted com.josh.Syncday

SIMCTL_CHILD_SYNCDAY_DEMO=1 SIMCTL_CHILD_SYNCDAY_DEMO_SHEET='event:Quarterly review' \
  xcrun simctl launch --terminate-running-process booted com.josh.Syncday

sleep 4; xcrun simctl io booted screenshot today.png
```

`simctl launch` passes `SIMCTL_CHILD_`-prefixed variables to the app without the prefix.
Give the app a few seconds before a screenshot; a sheet opens about half a second
after the tabs appear.

## In Xcode

Edit Scheme → Run → Arguments → Environment Variables, add `SYNCDAY_DEMO = 1` and any of the above.

## On a real account

Settings → Developer → Load sample data does the same seeding against the signed-in
account: the three groups are created on the server (a group limit skips that group),
everything else is written locally and synced. Remove sample data takes it back out.

## App Store screenshots

`scripts/store-screenshots` turns demo screens into the store's slides: a coloured top with a headline and a phone
rising from the bottom, 1320 × 2868 (iPhone 6.9"), in English, Czech and Polish. The sample data follows the app's
language (`SampleTranslations.swift`), so each set shows a local family.

1. Install a Debug build on the connected iPhone (see the build and install commands above), unlocked, with Do Not
   Disturb on so no notification lands in a shot.
2. `scripts/store-screenshots/capture.sh` saves every screen to `captures/` (`LANGS=cs` for one language).
3. `scripts/store-screenshots/render.sh` writes `out/<lang>/<1–7>.png` (`SLIDES="1 4"` for some).

Headlines, colours and which screen each slide shows live in `slides.js`. The phone's own status bar is covered by
`statusbar.png`, Apple's clock font and SF Symbols at 9:41 with full signal and battery; `swift statusbar.swift
statusbar.png` draws it again. `captures/` and `out/` stay out of git.
