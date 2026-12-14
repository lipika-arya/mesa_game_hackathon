# Outguess: The Gala Heist (3D) - Build Plan

Real-time 3D stealth heist across three levels. You walk through a crowd of guests and staff, steal the targets and get out. Guards patrol, notice suspicious behaviour and chase. The guards remember how you played before and change their plans to counter you.

- **Main game:** `heist/index.html`.
- **Full description of the game:** `heist/GAME-INFO.md`.
- **Earlier version:** the turn-based one (pick one vault per round, the guard predicts) is kept in `outguess-3d/` as a prototype.

---

## 1. Requirements -> how each one is implemented

| # | Requirement | Implementation | Status |
|---|---|---|---|
| 1 | Concept and theme | Heists at a museum gala, a bank and a royal ball. Guests, staff, dancers and guards move around while you work. | Built |
| 2 | Clear objective | Mission briefing before each level lists the steps. Objective icons in the HUD tick off as you go. Hint panel always shows the next step. | Built |
| 3 | Player mode | Single player vs AI guards, cameras and a living crowd. | Built |
| 4 | 3+ levels, harder each time | L1 Museum Gala (Easy), L2 Bank Lobby (Medium), L3 Palace Ball (Hard). Each adds a new mechanic. Guards gain range and react faster level by level (see section 4). | Built |
| 5 | Lives | 3 lives per level. Being caught explains who saw you and what you were doing, then freezes you with hands up for 1.1 s and respawns you at the entrance with a short protection window (you blink). | Built |
| 6 | Scoring | Loot + coins still held x 25 + seconds left x 5 + bonuses (no life lost +500, no alarm +500, over 60 s left +300, every coin +250). | Built |
| 7 | Win / lose | Win: every treasure taken, then out of the exit. Lose: no lives left, time runs out, or the bank lockdown closes. | Built |
| 8 | Replay | Replay level, next level and main menu buttons. Levels unlock in order. Best score and stars saved per level. | Built |
| 9 | Mobile-friendly | Floating joystick (drag anywhere; light push sneaks, full push runs), tap to walk, double-tap or RUN to run (stamina bar on the button), THROW button, HIDE at plants, WASD/arrows + Shift / C / Q on a keyboard, large ACTION button near usable objects, vibration on Android, pause button, auto-pause when the app is hidden, no page scroll, pinch / wheel / +- camera zoom (saved), portrait camera. Installable as a home-screen web app, plus Android and iOS apps (section 6). | Built, not phone-tested |
| 10 | Welcome screen + instructions | Title screen with 4 rules, level select, disguise picker, achievements, memory note, settings and reset links. Briefing screen per level with mission steps, new-mechanic tip, guard intel and the guards' traits. | Built |
| 11 | AI that matters | Guard perception and suspicion, personalities, search and backup, adaptive guard memory per level, and the Claude patrol planner with RAG. See section 2. | Built; live Claude call needs the deployed key |
| Optional | Rewards | 14 coins per level, 3 stars, bonuses, 4 disguises unlocked by stars, 8 achievements, "What the guards learned" panel. | Built |
| Optional | Sound | Procedural music in layers that follow suspicion and chases, about 20 sound effects, settings for volume, mute, vibration and graphics quality. | Built |

---

## 2. AI design

### 2.1 Guard perception (built, every frame)
- **Vision cones:** each guard's cone is drawn on the floor.
  - Range: 6.5 m (L1), 6.8 m (L2), 7.2 m (L3).
  - Half-angle: 0.62 rad.
  - Walls, pillars, statues and closed doors block sight.
- **Security cameras:** they sweep back and forth (8 m, narrow cone) and switch off during a power cut.
- **Suspicion:** it only rises while a guard or camera sees you.

  | Action | Rate per second |
  |---|---|
  | Stealing or using an object | 75 |
  | Hiding behind a plant, when a guard is within 1.6 m | 60 |
  | Being in a staff-only area | 55 (28 while sneaking) |
  | Running | 45 |
  | Walking | 3 |
  | Sneaking | 0 |

  - The rate is multiplied by 1.0 / 1.1 / 1.2 per level.
  - Suspicion falls 14 per second when you're unseen (30 while hidden).
  - A hidden player is only seen within 1.6 m (2.6 m once the guards have learned the habit); cameras never see them.
- **Crowd cover:** reduces the rate.
  - 2 or more people within 2.2 m: 35% of the rate.
  - 1 person nearby: 70%.
  - Inside a dancing group (L3): 10%.
- **Guard states:**
  - patrol
  - pause and scan
  - investigate ("?" at 20+)
  - search (2 or 3 points around the spot when you are gone)
  - chase ("!" at 45+, 2.3 m/s)
  - You're caught at 100, or when a chasing guard reaches you.
- **Reactions to events:**
  - After each theft the guards radio it in, and their range grows 10% per alert.
  - A power cut sends the nearest guard to check the power source.
  - A distraction sends up to 2 guards within 16 m to check it; a thrown coin sends the nearest guard within 9 m.
  - A chase calls backup: the nearest free guard within 15 m cuts off the exit.
  - Guards sometimes revisit hot spots where you were seen in the last 45 s.
- **Personalities:** Kim sharp-eyed, Vega quick, Diaz easy-going, Novak veteran (wider view, longer searches). Shown on the briefing.

### 2.2 Adaptive guard memory (built, across games)
- **What's stored:** per level, in localStorage (`heist.mem2`):
  - first treasure taken
  - whether the power was cut before any theft
  - distractions used
  - plants hidden behind
  - where you were caught
  - seconds spent in each of 8 named zones (heatmap)
  - the last 60 moments, for retrieval (2.4)
- **At level start:** the game finds your strongest habit and one "hunter" guard counters it:

  | Habit | Counter |
  |---|---|
  | Same first treasure | The hunter patrols a ring around that treasure |
  | Power cut first | The hunter is posted near the power source |
  | Same distraction used 2+ times | Only one guard checks each noise from then on |
  | Caught in the same area 2+ times | The hunter patrols that spot |
  | Hid behind the same plant 2+ times | The hunter checks that plant on every patrol; hidden players are spotted from 2.6 m |
  | 30%+ of the time in one zone over 2+ runs | The hunter patrols that zone |

- **Always beatable:** only one guard changes, and patrol points the guard can't reach are dropped.
- **Shown to the player:**
  - as "Guard intel" on the briefing screen
  - on the radio at the start of the level
  - as "Next time: ..." on the result screen

### 2.3 LLM guard planner (built)
- **What it asks for:** every 20 s, and 1.5 s after each theft, power cut, distraction, hide or catch, the game asks the LLM for:
  - the next patrol zone for each guard
  - one short radio line in character
- **What the game does with it:** each named guard patrols a ring around its zone (points it cannot reach are dropped; chasing guards are left alone) and the line goes on the radio. The result screen says how many plans Claude made.
- **Fallback:** if the call fails or takes over 2.5 s, the local rules in 2.1 and 2.2 carry on; after 2 failures in a row the game stops asking. The game never waits on the LLM. With no server (opened from a file, or inside the Android/iOS apps) the local rules run alone.

### 2.4 Where RAG is used (built)
Before each LLM call the game retrieves (pure functions inside `index.html`, between the `<brain>` markers):
1. **Your past runs:** from a log of the last 60 moments (thefts, power cuts, distractions, hides, coin throws, catches), the 3 most like now. Same zone scores +2, same number of targets left +1, same power state +1; ties go to the newest. Each becomes a sentence such as "The thief cut the power in the fuse box with 3 targets left".
2. **A tactics library:** a small file of habit -> counter entries, matched to the habits detected for this player. Examples:
   - "cuts the power first" -> post a guard at the power source early
   - "hides behind the potted plant" -> check the potted plant on every patrol
   - "spends most of the heist in the east hall" -> patrol the east hall more often
3. **Detected habits** in plain sentences, and what the guards saw in the last few seconds.

Both go into the prompt, so the guards plan from real evidence about this player. Retrieval is simple matching; no vector database is needed at this size.

### 2.5 Fair play
Guards only know what they can see, what the cameras see and what is in memory. They never read your tap target. Say this in the viva.

---

## 3. The LLM call

`POST /api/guard` (Vercel serverless function, the API key stays on the server)

Request:
```json
{ "level": "Bank Lobby", "time": 142, "alert": 2,
  "left": ["Cash bag", "Vault documents"], "power": true,
  "playerZone": "teller area", "seenRecently": ["running near the counter"],
  "habits": ["Cuts the power before stealing anything (2 of 3 heists)", "Relies on the vending machine as a distraction"],
  "memories": ["The thief cut the power in the security room with 3 targets left"],
  "tactics": ["Post a guard at the power source early, and cover the vault when the lights go out."],
  "guards": ["Officer Kim", "Officer Vega", "Officer Diaz"],
  "zones": ["lobby", "teller area", "manager desk", "security room", "vault", "exit"] }
```
Response:
```json
{ "patrol": { "Officer Diaz": "security room", "Officer Vega": "vault" },
  "line": "Diaz here. Our friend likes the lights off. Watching the console." }
```
- The client accepts only names from `guards` and zones from `zones`, and cuts lines to 100 characters.
- Provider: Anthropic Claude Haiku 5.5, key in `ANTHROPIC_API_KEY` on Vercel. Built in `heist/api/guard.mjs`; retrieval and the client are in `heist/index.html`. Unit-tested, and the game side is tested with a fake server (`npm test` in `heist/`).

---

## 4. Levels (built)

| | L1 Museum Gala | L2 Bank Lobby | L3 Palace Ball |
|---|---|---|---|
| Difficulty | Easy | Medium | Hard |
| Timer | 4:00 | 4:00 | 4:00 |
| Guards / cameras | 2 / 1 | 3 / 2 | 4 / 2 |
| Treasures | Emerald, Sapphire, Ruby, Crown | 2 cash bags, access card, vault documents | Tiara, Necklace, royal keys, Royal Sceptre |
| Security | Keypad vault gate, lasers inside | Lasers, locked security room, staff-only area behind the counter | Locked treasury, battery-backed lasers inside it, 3 staff-only rooms |
| Puzzle | 3 plaques hold one digit each of the vault code | Sticky note gives the order for breakers A to C, which unlock the console | Royal letter gives the order for 4 laser seals |
| New mechanic | Crowd cover, fuse-box power cut (12 s) | Keycard door, security console (14 s), distractions (vending machine, ATM), 40 s lockdown after the vault | Dancing groups to hide in, royal keys, breaker with only 2 uses, champagne-tower distraction |
| Crowd | 10 visitors, tour group, child, cleaner, waiter | 9 customers, 2 tellers, cleaner | 7 guests, 12 dancers, 2 waiters |

---

## 5. 3D implementation (built)

- **Engine:** three.js 0.187.0 from the jsDelivr CDN, one HTML file, no build step, no image files.
- **Level data:** each level is a data entry listing its theme, props, walls, doors, treasures, puzzles, power source, distractions, lasers, cameras, guards, staff-only zones and crowd.
- **Puzzles:** `LEVELS[i].puzzle` lists `clue`, `keypad` and `switch` objects. A keypad or a switch group grants an item; doors with `needs` of that item open, `lasers.off` turns lasers off, `power.needs` unlocks the power source. Codes and orders are drawn per run and only the clues reveal them. Wrong attempts buzz, add suspicion and send the nearest guard; a solve makes the control room send a guard 6 s later.
- **Interaction from any side:** each object gets up to 16 extra stand points on rings around it; ACTION or E within 0.9 m of any of them starts the action in place. One shared engine builds whichever level the URL asks for (`?lvl=2`).
- **Look:**
  - bright daytime palette: cream walls, windowed outer walls with sunlight patches, lawn, hedges, trees and a terrace outside
  - ACES tone mapping and room-environment reflections
  - soft shadows
  - bloom (threshold 1.6) only on emissive items: gems, lasers, exit, chandelier bulbs, screens
  - floors drawn in code: marble, slate tiles or a checker pattern
- **People:** rigged toy-style Kenney bodies (CC0) with painted faces and outfits recoloured per person through a recolour map; Kenney clips for idle, walk and run, crouch layered on top, seated legs and held poses for photos, trays, flags, stealing, torches, dancing and hands up. Built from capsules and spheres when the model files can't load.
- **Movement:** 0.5 m grid with A* pathfinding and path smoothing. Doors unblock the grid when opened.
- **Mobile:** pixel ratio capped at 1.75, one shadow-casting light, shared geometry and materials.
- **Controls:**
  - A drag of more than 14 px turns into a joystick that follows the finger. A shorter touch counts as a tap.
  - Joystick and keyboard movement slide along walls using the same grid the pathfinding uses.
  - A tap uses A* as before.

---

## 6. Platforms (web, Android, iOS)

One game file, three ways to ship it:

| Platform | Built from | Status |
|---|---|---|
| Web + installable web app | `heist/` on Vercel; `manifest.webmanifest` + `sw.js` (offline cache) + icons | Built |
| Android | `heist-app/android` (Capacitor 9.2.0), Android 8.0+, APK from Android Studio | Project ready, APK not built (needs Android Studio) |
| iOS | `heist-app/ios` (Capacitor 9.2.0), iOS 16.4+, built in Xcode | Project ready, not built (needs a Mac with Xcode) |

- **What the apps contain:** both apps show `heist/index.html` in the phone's web view, with three.js bundled so they run offline.
- **Updating them:** `npm run sync` (Android) and `npm run sync:ios` copy the latest game in.
- **App details:** app id `com.mesa.outguess`, Outguess gem icon and splash screen on #120d1c.
- **For the hackathon:** the Vercel link is the official submission, and the installed web app already behaves like an app on both platforms. The native apps are a bonus for the demo and the viva.

---

## 7. Files

```
heist/
  index.html            the game (3 levels, logic + 3D + UI + controls)
  GAME-INFO.md          full description of the game and graphics
  manifest.webmanifest  install-as-app details
  sw.js                 offline cache
  icon-192.png, icon-512.png
  api/guard.mjs         serverless Claude patrol planner
  test/                 brain.test.mjs (memory + RAG), game.mjs (headless harness), all.mjs (every scenario)
  test-api.mjs          API checks
heist-app/
  README.md             how to build the Android and iOS apps
  copy-web.mjs          copies the game into www/ and bundles three.js
  android/, ios/        native projects (Capacitor)
outguess-3d/            earlier turn-based vault prototype
outguess-app/           older app concept for the vault game
```

---

## 8. Timeline against milestones

| Date | Milestone | Work |
|---|---|---|
| Mon 14 Dec, 8 PM | M3 | Check all 3 levels and the joystick in a browser and on a phone, push to GitHub, 5 peers play, screenshots |
| Tue 15 Dec, 8 PM | M4 | `/api/guard` + RAG retrieval, log runs, 10 new users + 5 Mesa team, fix issues, Loom walkthrough, build the Android APK |
| Thu 17 Dec, 8 PM | M5 | Deploy to Vercel, AI logic doc (2 pages), reflection doc, iOS build on a Mac if one is available |
| Fri 18 Dec, 11:59 PM | Final | Sound, tutorial, polish, submit |

---

## 9. Testing

### Done
`npm test` in `heist/` runs unit tests for the memory and RAG functions, the API checks, and 48 headless game runs (14 scenarios, all levels). The harness runs the real game file with three.js in Node, with only the browser, WebGL, fetch and Web Audio faked. It checks, on every level:
- a full playthrough to a win, reading every clue, entering a wrong code and a wrong lever (a guard must come) and then solving each puzzle
- the locked door refuses until you have the key
- the bank console can't be used through the locked door
- distractions send guards
- the power cut switches off the lasers
- the bank lockdown starts
- walking into the lasers costs a life (the Palace lasers stay on in a power cut)
- every treasure can be used from 8 directions, and E from the far side steals in place
- 3 minutes of guards and crowd running on their own without errors
- guards notice and catch the player
- all four memory habits change the hunter guard's patrol, and the patrol stays walkable
- joystick: half push walks, full push runs, release stops, the player slides along furniture, a tap still walks, and the keys move the player
- sneaking speed; stamina running out and refilling; hiding (unseen at 3.5 m, seen at 1.1 m, moving leaves); coin throw, cooldown and a guard going to check; the hands-up freeze and respawn
- the same distance and clock at 10 and 60 fps; legs still while stealing
- Claude planner: a fake answer moves a guard on a walkable route and carries habits, memories and tactics; 2 failures stop the calls and play continues
- merged scenery stays under 150 meshes; Auto quality drops to Low on slow frames
- settings save and apply; changing disguise swaps the model; achievements and planner status on the result

### To do
- play test on a phone in portrait (joystick feel, ACTION button reach)
- install the web app on Android and iPhone and play offline
- build and run the Android APK and the iOS app
- a live Claude call from the deployed game, and the fallback on a slow network
- listen to the music and sound on a phone; check the new fonts and panels on a small screen
- first-time players finishing level 1 within 3 tries
