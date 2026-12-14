# Outguess: The Heist - Mobile App Concept

A phone app version of the 3D game: a thief vs an AI guard who learns how you think.

---

## 1. Why an app, and how it still meets the brief

The brief asks for a live, mobile-friendly **Vercel link**. The app does not replace that. One codebase ships two ways:

```
            outguess (one web codebase: three.js game + UI)
                 |                              |
        deploy to Vercel                 wrap with Capacitor
                 |                              |
     live link (submission)          Android app (APK / Play Store)
                                     iOS app (needs a Mac with Xcode)
```

- The game logic, 3D scene and AI stay exactly the same.
- The app adds things a browser tab cannot do well: a home-screen icon, full screen, vibration, daily notifications, saved data that survives clearing the browser.
- On Windows we can build **Android**. iOS needs a Mac, so it is a later step.

---

## 2. Screens

| # | Screen | What is on it |
|---|---|---|
| 1 | Splash | Logo, loading bar while the 3D assets load |
| 2 | Onboarding (3 cards) | "The guard learns you", "Bank or keep going", "Stop being predictable". Skippable. |
| 3 | Home | Continue button, Daily Heist card, "How well the guard knows you" card, tab bar |
| 4 | Level map | Museum, Bank, Palace with stars; locked levels; "coming soon" locations |
| 5 | Gameplay | The 3D game (the real build), full screen, portrait |
| 6 | Result | Win / busted, score, thief profile, share card |
| 7 | Thief profile | Habit bars, guard accuracy over your runs, what the guard has learned |
| 8 | Settings | Sound, vibration, AI guard voice, reset guard memory, privacy note |
| 9 | Notification | "Daily Heist is ready" on the lock screen |

---

## 3. Native features (and the plugin for each)

| Feature | What the player gets | Capacitor plugin |
|---|---|---|
| Vibration | Buzz when caught, light tap on a clean grab | `@capacitor/haptics` |
| Daily reminder | "Today's Daily Heist is ready. The guard remembers you." | `@capacitor/local-notifications` |
| Saved memory | Guard memory, best score and profile saved on the phone | `@capacitor/preferences` |
| Full screen + icon | Opens like a real game, portrait locked | Capacitor app shell |

Versions checked on npm (14 Dec 2026): core, cli, android, ios 9.2.0; haptics and local-notifications 9.0.0; preferences 9.0.2.

---

## 4. Where the AI shows up in the app

- **Gameplay:** the pattern predictor and the guard strategy run on the phone, so the game works offline.
- **Guard voice (online):** every few rounds the app calls `/api/guard` on Vercel. The LLM picks the guard's strategy and writes a taunt. If the phone is offline, the built-in lines and strategy are used.
- **Thief profile:** built from your saved history (the same data the guard retrieves before each LLM call, which is the RAG part).
- **Daily Heist:** the same level for everyone each day, with the guard starting from your own memory.

**Privacy:** play history stays on the phone. Only a short habit summary (for example "switches after a loss") is sent to the AI.

---

## 5. Build steps (when we build it)

1. Finish the web game and deploy it to Vercel (submission link).
2. Add Capacitor to the same project and generate the Android project.
3. Add the three plugins above. Guard each call so the web version still runs without them.
4. Build a debug APK in Android Studio and install it on a phone for play-testing.
5. Later: Play Store listing, iOS build on a Mac.

---

## 6. Scope for the hackathon

| Now | Later |
|---|---|
| Web game on Vercel (required) | Play Store release |
| Android APK for testers | iOS app |
| Haptics, saved memory | Online leaderboard for the Daily Heist |
| Daily Heist on a fixed seed | Friends, challenges, new locations |
