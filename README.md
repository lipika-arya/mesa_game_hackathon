# Outguess: The Gala Heist

A 3D stealth heist game where the guards learn how you play. Mesa School of Business, AI Hackathon (Term 3).

You are a thief dressed as a guest. Blend into the crowd, steal every treasure and walk out of the exit. Guards watch for anything suspicious, and after every run they remember your habits and change their plan to stop you next time.

- **Play:** `heist/index.html` (the Vercel link goes here once deployed)
- **Platforms:** any browser, installable as a home-screen app, Android app, iOS app

---

## 1. How to play

**Goal:** steal every treasure in the level, solve its puzzle, then reach the green exit before time runs out.

| Action | Touch / mouse | Keyboard |
|---|---|---|
| Move | Drag anywhere: a joystick appears under your finger | WASD or arrows |
| Walk to a spot | Tap the floor | - |
| Sneak (silent, slow) | Push the joystick only a little (the knob turns blue) | Hold C while moving |
| Run (uses stamina) | Push the joystick all the way, double-tap, or turn on RUN | Hold Shift |
| Steal / use (from any side) | Tap the object, or press the ACTION button next to it | E or Space |
| Keypad | Tap the digits | Number keys, Backspace, Esc |
| Hide | Walk to a potted plant and press HIDE; any move leaves | - |
| Throw a coin | THROW button (shows how many coins you hold) | Q |
| Pause | Pause button (top left) | Esc or P |

**Rules**
- Guards and cameras only notice you while you are in their view cone. Walking is fine and sneaking is silent. Running, stealing and entering staff-only areas build suspicion fast.
- Running drains the stamina bar on the RUN button. When it empties you are out of breath and can only walk until it refills to 35%.
- Behind a potted plant, guards only spot you from 1.6 m or closer, cameras not at all, and suspicion drains twice as fast. You cannot hide while a guard is watching or chasing you.
- A thrown coin lands about 5 m ahead and the nearest guard within 9 m goes to check it. It costs one collected coin (25 points).
- Standing near other people hides you. Dancing groups (level 3) hide you almost completely.
- At full suspicion you are caught. You have 3 lives per level.
- Each level has a puzzle. Clues (painting plaques, a sticky note, a royal letter) give a code or a lever order that is new every run. Reading a clue is innocent; a wrong code or lever sounds a buzzer that brings a guard.
- You lose a level when you run out of lives or time, or when the bank lockdown closes (level 2).

**Score:** treasure values, plus 25 per coin you still hold and 5 per second left. Bonuses:

| Bonus | Points |
|---|---|
| No life lost | +500 |
| No alarm | +500 |
| More than 60 s left | +300 |
| Every coin collected | +250 |

Levels unlock in order. Each level saves your best score and stars. Stars unlock new disguises on the welcome screen (gown at 3, ivory jacket at 6, golden mask at 9), and 8 achievements are tracked. Settings (music, sound, mute, vibration, graphics quality) are on the welcome screen and the pause menu.

---

## 2. Levels

Each level is harder and adds a new mechanic.

| | 1. Museum Gala | 2. Bank Lobby | 3. Palace Ball |
|---|---|---|---|
| Difficulty | Easy | Medium | Hard |
| Time | 4:00 | 4:00 | 4:00 |
| Guards / cameras | 2 / 1 | 3 / 2 | 4 / 2 |
| Steal | Emerald, Sapphire, Ruby, Crown | 2 cash bags, access card, vault documents | Tiara, Necklace, royal keys, Royal Sceptre |
| New mechanic | Crowd cover, fuse box power cut (12 s, lasers and cameras off) | Keycard door, security console, distractions (vending machine, ATM), 40 s lockdown after the vault | Dancers to hide in, royal keys for the treasury, breaker with only 2 uses, champagne-tower distraction |
| Puzzle | 3 painting plaques give the vault code; type it on the keypad to open the vault gate | Sticky note gives the order for breakers A to C; they unlock the console | Royal letter gives the order for 4 laser seals around the ballroom; the treasury lasers ignore power cuts |
| Guard sight range | 6.5 m | 6.8 m | 7.2 m |

---

## 3. The AI

The AI has three layers, all in the game. The first two run on the device; the third calls Claude when the game is on the web.

### 3.1 Guard perception (in the game)
- **Vision and states:** each guard has a vision cone that walls block. Guards patrol, investigate ("?") and chase ("!").
- **Suspicion rate depends on what they see:**

  | What the guard sees | Rate |
  |---|---|
  | Stealing | 75 /s |
  | In a staff-only area | 55 /s |
  | Running | 45 /s |
  | Hiding, when a guard gets within 1.6 m | 60 /s |
  | Walking | 3 /s |
  | Sneaking | 0 /s (half rate in staff-only areas) |

  Crowd cover cuts the rate to 70%, 35% or 10% (one person nearby, two or more, or inside a dancing group).
- **Personalities:** Kim is sharp-eyed (sees 15% further, walks slower), Vega is quick, Diaz is easy-going (long breaks, shorter sight), Novak is a veteran (wider view, longer searches).
- **Searching:** a guard who reaches a suspicious spot and finds nothing sweeps 2 or 3 nearby points (3 for Novak), then returns to patrol. Guards sometimes revisit "hot spots" where you were seen in the last 45 s.
- **Backup:** when a guard starts a chase, the nearest free guard within 15 m moves to cut off the exit.
- **Reactions:**
  - Thefts are radioed in, and every guard's sight range grows.
  - Distractions pull guards away.
  - A power cut sends the nearest guard to the power source.

### 3.2 Adaptive guard memory (in the game)
After every run the game stores, per level, how you played:
- your first target
- whether you cut the power first
- which distractions you used
- which plants you hid behind
- where you were caught
- how long you spent in each zone (a heatmap, one tick per second)
- a log of the last 60 moments (thefts, power cuts, distractions, hides, coin throws, catches), each with zone, targets left and power state

At the start of the next run it finds your strongest habit and one "hunter" guard counters it:

| Your habit | What the guards do |
|---|---|
| Same first treasure | The hunter guard patrols a ring around it |
| Power cut first | The hunter is posted at the power source |
| Same distraction twice | Only one guard answers each noise from then on |
| Caught in the same area twice | The hunter patrols that spot |
| Hid behind the same plant twice | The hunter checks that plant on every patrol and spots hidden players from 2.6 m |
| Spent 30%+ of past heists in one zone | The hunter patrols that zone |

The player sees this as "Guard intel" on the briefing screen, on the radio, and as "Next time: ..." on the result screen. Only one guard changes, and every new route is checked to be walkable, so the level always stays beatable.

### 3.3 LLM guard planner with RAG (in the game, web version)
- **When:** every 20 s, and 1.5 s after each theft, power cut, distraction, hide or catch.
- **Server:** `heist/api/guard.mjs` is a Vercel function that asks Claude (Haiku 5.5) for each guard's next patrol zone and one radio line in character.
- **Effect:** each named guard patrols a ring around its new zone (points it cannot reach are dropped, chasing guards are left alone) and the line plays on the radio. The result screen says how many plans Claude made.
- **RAG:** before each call the game retrieves context from the memory in 3.2 (pure functions inside `index.html`, between the `<brain>` markers):
  - the 3 past moments most like the current one (same zone, same number of targets left, same power state)
  - the habits detected so far, in plain sentences
  - matching counters from a small tactics library ("cuts power first" -> "post a guard at the power source early")
  - what the guards saw in the last few seconds ("running in the east hall")
- **Safety:**
  - Input is size-checked.
  - The model can only answer with the guard and zone names it was given (JSON schema enums).
  - The output is checked again and radio lines are capped at 100 characters.
  - The API key stays on the server, and there is a simple rate limit.
- **Fallback:** the game gives up on a call after 2.5 s and stops asking after 2 failures in a row; the rules in 3.1 and 3.2 keep playing. The game never waits on the LLM. Opened from a file or inside the Android/iOS apps there is no server, so the local rules run alone.
- **Fair play:** guards only know what they saw and what they remember, never where you tapped.

---

## 4. Hackathon requirements

| Requirement | How it is met | Status |
|---|---|---|
| 3+ levels, harder each time | 3 levels, new mechanic and sharper guards each time | Done |
| Lives | 3 per level; when caught you freeze with hands up, then respawn with a short protection window | Done |
| Scoring | Loot, coins, time and bonuses; best score and stars saved | Done |
| Win / lose | Win by escaping with every treasure; lose on lives, time or lockdown | Done |
| Replay | Replay, next level, menu; levels unlock in order | Done |
| Welcome screen + instructions | Rules, level select, briefing per level | Done |
| Mobile controls (tap / swipe / drag) | Joystick drag (light push sneaks), tap to walk, ACTION, RUN and THROW buttons, haptics | Done, needs a phone test |
| AI that matters | Perception, personalities, search and backup, adaptive memory, Claude planner | Done; live Claude call from the game needs the deployed key |
| RAG | Past-moment retrieval + habits + tactics library in every planner request | Done |
| Live on Vercel, mobile-friendly | Static game + one serverless function | To deploy (M5) |

---

## 5. Platforms

| Platform | How | Status |
|---|---|---|
| Web | Vercel link, any modern browser | Works locally; deploy pending |
| Installable web app | "Add to Home screen" on Android or iPhone; opens full screen and works offline after the first visit | Built |
| Android | `heist-app/android` (Capacitor 9.2.0), Android 8.0+ | Project ready; APK needs Android Studio |
| iOS | `heist-app/ios` (Capacitor 9.2.0), iOS 16.4+ | Project ready; build needs a Mac with Xcode |

All four run the same `heist/index.html`. Build steps: [heist-app/README.md](heist-app/README.md).

---

## 6. Tech

- **3D:** three.js 0.187.0.
  - The game is one HTML file with no build step. Scenery is drawn in code; people are rigged, skinned Quaternius models (CC0) with Quaternius animation clips, loaded from `heist/assets/` (about 2.3 MB). Opened straight from disk, the game falls back to people drawn in code.
  - Rendering uses ACES tone mapping, soft shadows and selective bloom.
  - Static scenery is merged by material at load (114 to 148 scenery meshes per level afterwards, about 30 of them casting shadows), and the invisible tap targets are not drawn. People are the largest cost: one skinned mesh of 14k to 18k triangles each, all sharing one shader.
  - Graphics quality: Auto, High or Low. Low renders at pixel ratio 1 without bloom and redraws shadows only when the scenery changes. Auto switches to Low after 4 s of frames slower than 24 ms.
- **Sound:** procedural Web Audio, no sound files. Music is an A-minor loop in layers (pad, piano, bass, a ticking layer that rises with suspicion, a driving layer during chases) plus about 20 effects (footsteps per floor type, guard steps, doors, thefts, power, alarms, camera beeps, radio, coins) and a crowd-murmur ambience with clinking glasses or keyboard clicks per level.
- **UI and camera:** light ivory and gold panels; the camera zooms with pinch, mouse wheel or + and - (saved), and eases in during steals, keypads and catches.
- **Movement:** a 0.5 m navigation grid.
  - Taps use A* pathfinding with path smoothing.
  - The joystick and keys slide along walls.
- **Levels:** each level is a data entry (props, walls, doors, loot, guards, crowd, zones). One engine builds whichever level is loaded.
- **Saved data:** browser localStorage.
  - `heist.prog`: unlocks, best scores and stars.
  - `heist.mem2`: guard memory.
  - `heist.settings`, `heist.outfit`, `heist.achv`: settings, chosen disguise, achievements.
- **Server:** one Vercel function (`/api/guard`) using `@anthropic-ai/sdk`. The key goes in the `ANTHROPIC_API_KEY` environment variable.
- **Apps:** Capacitor 9.2.0 wraps the game in the phone's web view, with three.js bundled for offline play.

---

## 7. Project structure

```
heist/                    the game
  index.html              3 levels: logic, 3D, UI, controls
  api/guard.mjs           /api/guard: Claude patrol planner
  test/brain.test.mjs     unit tests for the memory and RAG functions in index.html
  test/game.mjs           headless game harness: real three.js, fake renderer and DOM
  test/all.mjs            runs every harness scenario on all 3 levels
  test-api.mjs            tests for the API (add --live for one real call)
  manifest.webmanifest    install-as-app details
  sw.js                   offline cache
  icon-192.png, icon-512.png
  GAME-INFO.md            full game and graphics description
heist-app/                Android and iOS apps (Capacitor)
  README.md               build steps
  copy-web.mjs            copies the game in and bundles three.js
  android/, ios/
outguess-plan.md          build plan: AI design, LLM contract, timeline, testing
scalability.md            how the game scales (content, players, features)
docs/superpowers/         design spec and plan for levels 2-3 and /api/guard
outguess-3d/              earlier turn-based vault prototype
outguess-app/             earlier app concept (vault version)
prototype/                early 2D prototypes
```

---

## 8. Running and testing

**Play locally:** open `heist/index.html` in Chrome, or serve the folder with any static server.

**Jump to a level:** `index.html?lvl=2`, or `?lvl=2&go=1` to start playing straight away. This only works for levels already unlocked.

**Tests** (run in `heist/`, after `npm install`):
```
npm test                   unit tests, API checks and all game scenarios (no API key needed)
node test/game.mjs 2 play  one scenario on one level
node test/all.mjs abilities perf   chosen scenarios on all levels
node test-api.mjs --live   one real Claude call (needs ANTHROPIC_API_KEY)
```

The harness runs the real game in Node with real three.js and a fake renderer, DOM and audio. 14 scenarios, 48 runs in all:
- a full win on all 3 levels, with achievements and the planner status on the result
- lasers, locked doors, the bank console, distractions and the lockdown
- puzzles: every clue read, a wrong code and a wrong lever (each must bring a guard), then the right ones
- every treasure usable from 8 directions, and E steals in place from the far side
- guards catching the player, and the hands-up freeze before respawn
- every memory habit, with walkable counter routes
- joystick, tap and keyboard movement
- sneak speed, stamina running out and refilling, hiding (unseen at 3.5 m, seen at 1.1 m), coin throw and cooldown
- the same distance and clock at 10 and 60 fps
- legs standing still while stealing
- the Claude planner: a fake answer moves a guard on a walkable route; 2 failures stop the calls and the game plays on
- scenery merged into few meshes, and Auto quality dropping to Low on slow frames
- settings saving and applying, and changing disguise
- 3 minutes of idle simulation without errors

**Deploy:** import `heist/` into Vercel and set `ANTHROPIC_API_KEY`. The game is served as static files and `api/guard.mjs` becomes `/api/guard`.

---

## 9. Status and milestones

| Due | Milestone | Work |
|---|---|---|
| Mon 14 Dec, 8 PM | M3 | Phone check of all 3 levels and the joystick, push to GitHub, 5 peers play, screenshots |
| Tue 15 Dec, 8 PM | M4 | Connect `/api/guard` + RAG to the game, 10 users + 5 Mesa team, Loom walkthrough, Android APK |
| Thu 17 Dec, 8 PM | M5 | Deploy to Vercel, AI logic doc, reflection, iOS build if a Mac is available |
| Fri 18 Dec, 11:59 PM | Final | Sound, tutorial, polish, submit |
| 21 / 22 Dec | Viva | |

**Done on 14 Dec:** the audit in [docs/audit-2026-12-14.md](docs/audit-2026-12-14.md) and its whole roadmap: the Claude planner and RAG are wired into the game; frame-rate-independent timers; sneak, stamina, hiding and coin throws; guard personalities, searches and backup; procedural music and sound; settings; disguises; achievements; new visual style; draw-call merging and quality modes.

**Not done yet:**
- no live Claude call from the game (needs the deployed key)
- no phone play test; sound and the new look not yet checked on a device
- not deployed
- no APK or iOS build
- the 3 levels still share one room shape

---

## 10. More detail

- [heist/GAME-INFO.md](heist/GAME-INFO.md): everything about the game: rules, maps, people, screens, graphics.
- [outguess-plan.md](outguess-plan.md): the build plan, AI design and LLM request/response format.
- [heist-app/README.md](heist-app/README.md): building the Android and iOS apps.
- [scalability.md](scalability.md): how the game grows.
