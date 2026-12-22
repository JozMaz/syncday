<p align="center">
  <img src="../apps/web/public/icon-512.png" width="96" alt="Syncday icon" />
</p>

<h1 align="center">Syncday</h1>

<p align="center">
  <b>A day planner for iPhone, for you and the people in your day.</b><br>
  📅 Plans &nbsp;·&nbsp; 👨‍👩‍👧 Shared groups &nbsp;·&nbsp; ✅ Habits &nbsp;·&nbsp; ⏱️ Focus timer &nbsp;·&nbsp; 🧩 Widgets
</p>

<p align="center">
  <a href="https://apps.apple.com/app/syncday/id6819170599"><img src="https://img.shields.io/badge/App_Store-Download-0D96F6?logo=apple&logoColor=white" alt="Download on the App Store" /></a>
  <a href="https://getsyncday.com"><img src="https://img.shields.io/badge/Website-getsyncday.com-7C6CF2" alt="getsyncday.com" /></a>
</p>

<p align="center">
  <img src="../apps/web/public/img/today.webp" width="190" alt="The Today screen" />
  <img src="../apps/web/public/img/group.webp" width="190" alt="A shared group" />
  <img src="../apps/web/public/img/habits.webp" width="190" alt="Habits" />
  <img src="../apps/web/public/img/focus.webp" width="190" alt="Focus timer" />
</p>

## ✨ What it does

- 🗓️ **Today on one screen**: your plans, announcements and habits together
- 👨‍👩‍👧 **Groups** for family, friends or a team, with a say in who can do what
- 🙋 **Who's coming**: Going, Maybe or Not going on any event
- ✅ **Habits** like water and daily goals, always in sight
- ⏱️ **Focus timer** that lives on the Lock Screen
- 🧩 **Home and Lock Screen widgets** with what's on now and what comes next
- 💎 **Pro**: one person pays, everyone in the group gets it

## 🛠️ How it's built

| Part | Tech |
|---|---|
| 📱 iOS app · `apps/ios` | Swift, SwiftUI, widgets, local-first SQLite (GRDB) |
| 🤖 Android app · `apps/android` | Kotlin, Jetpack Compose, Material 3 *(in progress)* |
| ☁️ API · `apps/api` | Hono on Cloudflare Workers, Drizzle ORM, Neon Postgres, Durable Objects, R2 |
| 🌐 Website · `apps/web` | Next.js on Cloudflare |
| 🧰 Admin · `apps/admin` | Next.js, Tailwind CSS |
| 📦 Shared logic · `packages/core` | TypeScript |
| 💳 Payments | RevenueCat |

The app works offline first and syncs with the API when it can, so the plan for the day is there even without a signal.

## 👨‍💻 Development

Setup, scripts and how to run each part are in the [developer README](../README.md).

## 📄 License

© 2026 Jozue Mazur. All rights reserved. The code is public to read, not licensed for reuse.

<p align="center"><sub>Designed and built by <a href="https://github.com/JozMaz">Jozue Mazur</a></sub></p>
