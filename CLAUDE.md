# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Outguess: The Gala Heist": a 3D stealth heist game for the Mesa School of Business AI Hackathon (Term 3). Brief requirements:
- 3+ levels that get harder, lives, scoring, win/lose, replay, a welcome screen with instructions
- tap/drag controls, "AI that matters" and RAG
- live on a mobile-friendly Vercel link

`README.md` is the overview. `heist/GAME-INFO.md` describes every mechanic and visual detail, and `outguess-plan.md` is the build plan, AI design and milestone timeline. Keep these three docs in sync when behaviour changes.

Not a git repository yet. Active code is in `heist/` and `heist-app/` only. These folders are earlier prototypes, so leave them alone unless asked: `outguess-3d/`, `outguess-app/`, `prototype/`.

## Commands

```
# heist/ (Node, ESM)
npm install                 # @anthropic-ai/sdk (api/guard.mjs) + dev three@0.187.0 (test harness)
npm test                    # test/brain.test.mjs, test-api.mjs, then test/all.mjs (57 headless game runs, ~9 min, no key)
node test/game.mjs 2 play   # one scenario on one level; MEM='{"heist.mem2":"..."}' seeds localStorage
node test/all.mjs abilities # chosen scenarios on all 3 levels
node test-api.mjs --live    # adds one real Claude call (needs ANTHROPIC_API_KEY)

node tools/build-chars.mjs  # rebuild heist/assets/ (glb + skins.dat) from the Kenney pack in ../kenney (only needed to change clips, heads or outfit regions)
NOCHARS=1 node test/game.mjs 1 play   # same run with the procedural people fallback

# heist-app/ (Capacitor 9.2.0)
npm run web                 # rebuild www/ from ../heist, bundling three.js locally
npm run sync                # web + npx cap sync android
npm run android             # sync + open Android Studio (SDK not installed on this machine)
npm run sync:ios / ios      # same for iOS; needs a Mac. On Windows the sync fails at a symlink step (EPERM), which is expected
```

There is no build step and no linter. The game runs by opening `heist/index.html`. URL params: `?lvl=N` picks a level (clamped to the highest unlocked), `&brief=1` opens the briefing, `&go=1` starts play.

## Architecture

### The game is one file: `heist/index.html`
- **Libraries:** three.js 0.187.0 loads through an import map from jsDelivr (no bundler). The version is pinned in two places: the import map and `heist-app/copy-web.mjs`, which fails if `node_modules/three` differs. `copy-web.mjs` also rewrites the CDN prefix to `./vendor/three/` for the native apps.
- **Order of the inline module:** `LEVELS` data -> `<brain>` pure functions -> progress/memory/settings load -> renderer -> nav grid -> prop builders (`PROP`) -> people/agents -> guards and AI -> `G` state -> `mergeStatic()` -> `setupWorld()` -> UI -> input -> Claude planner -> audio (`AU`) -> actions/detection -> `win`/`lose` -> `frame()` loop -> boot.
- **Levels are pure data:** `LEVELS[i]` lists theme, props, walls, doors, loot, puzzle, power source, distractions, lasers, cameras, guards, restricted rects, crowd and zones. `setupWorld()` builds the scene from that one entry.
  - Only one level exists per page load. Switching levels reloads the page with a new `?lvl=`, so there is no scene teardown code. Keep it that way.
  - New mechanics belong in `LEVELS` data plus a generic handler. Do not add level-specific branches.
- **Navigation:** a 0.5 m grid (`X0=-12, Z0=-13, COLS=48, ROWS=44`, obstacles inflated by `INF=0.32`), with A* (`findPath`) plus string-pulling.
  - There are separate walk and sight grids. Thin walls are widened in the sight grid so they block guard vision.
  - Opening a door unmarks its cells.
  - Joystick/keyboard movement (`directMove`) slides along the same grid via `ok()`. Taps use `findPath` through `stepAgent`.
- **Interactables:** everything usable is in `interact[]`. Each gets `spots` (stand points around it); `reach(it)` is the distance to the nearest, `pressAction()` / E starts the action in place within 0.9 m, `walkTo(it)` paths to the best spot otherwise.
- **Puzzles:** `LEVELS[i].puzzle` holds `clue` / `keypad` / `switch` entries. A keypad or switch group grants `item` (`G.items`), which opens doors that `need` it, turns off lasers via `lasers.off`, or unlocks `power.needs`. `codeFor` / `orderFor` are random per run; clues reveal them. `lasers.backup` keeps lasers on in a power cut; always check `lasersOn()`.
- **Time:** `frame()` splits each frame into fixed substeps of at most 34 ms and calls `simulate(dt)`. Every timer and movement must use that `dt`, never wall-clock time, or game speed depends on frame rate (the `fps` scenario checks this). Delayed events use `after(sec, fn)`, not `setTimeout`, so pausing holds them.
- **Guard AI (local, every frame):**
  - **Sight:** `sees()` checks the vision cone against the sight grid. A hidden player (`player.hidden`, behind a plant) is only seen within 1.6 m (2.6 m with `G.sharpEyes`).
  - **Suspicion:** rises by action type (`RATE`; sneaking is 0), is reduced by crowd cover, and is scaled by `L.susMul`.
  - **States:** `guardThink` moves each guard through patrol / pause / investigate / search / chase. `TRAITS` + `TRAIT_OF` give each named guard a personality. `callBackup` and `markHot` add teamwork.
  - **Being caught:** `caught(reason, by)` freezes the player with hands up for `G.respawnT` (1.1 s), then `respawn()` moves them to the entrance.
- **Adaptive memory:**
  - **Storage:** per level in localStorage `heist.mem2` (shape from `newMem()`: runs, first, powerFirst, caught, distract, hides, heat, moments). `normalizeMem` repairs old or broken saves. Progress is in `heist.prog`; also `heist.settings`, `heist.outfit`, `heist.achv`.
  - **At level start:** `analyse()` picks the strongest habit, and `planFor()` reroutes one "hunter" guard or sets `G.wise`.
  - **Walkable routes:** `ringRoute` drops points `findPath` can't reach. Every counter-route must stay walkable so the level stays beatable.
- **Dev camera:** set `window.__cam = [x, y, z, targetX, targetY, targetZ]` in the console to pin the camera for close inspection; `null` gives control back.
- **Test hook:** `window.__heist` exposes `G`, `L`, `LEVELS`, the player, guards, actions, `win`/`lose`, `analyse`, `findPath`, the planner, `AU` and others for automated play-throughs.
  - `test/game.mjs` extracts the inline module, swaps in a fake renderer, composer, DOM, localStorage, fetch and AudioContext, and runs one scenario. It fails loudly if the strings it replaces (`new THREE.WebGLRenderer(`, `new EffectComposer(renderer)`, `window.__heist = { `) change.
- **Characters:** `loadChars()` (top-level await before `setupWorld()`) fetches the Kenney bodies `heist/assets/body_{m,f,l,s}.glb`, `anims.glb` (Idle, Walk, Run, Crouch) and `skins.dat` (gzipped, unpacked with `DecompressionStream`); on any failure `CHAR` stays null and `human()` builds procedural people.
  - `skins.dat` holds one 512x512 RG recolour map per head (short hair, moustache, long hair): R is shading (x2), G the palette slot. `palMat(pal, skin)` reads the slot with `texelFetch` and multiplies `uPal[10]`, one shared program. Outfit regions (shirt-front V, ties, waistline) are drawn in 3D space by `tools/build-chars.mjs`, so change them there.
  - `charTemplate(model)` measures each body once (head, torso and hips boxes, the eyes found through the face texture's UV). `skinnedBody()` picks the body (children `body_s`, women `body_f`, heavy/broad men `body_l`, else `body_m`), scales it to `MODEL_H` and maps procedural-coordinate accessories onto it with scaled frames. `human()` picks a random body type and height unless the look sets `body` (player and named guards do).
  - The rig's rest pose is not its bind pose: anything fixed to a bone must be placed through `boneInverses`/`bindMatrix` (see `anchor()` in `skinnedBody`), not `bone.attach()`.
  - `human()` returns frames shared by both rigs: `chest`, `hips`, `head` (procedural coordinates) and `grip[0|1]` (right/left hand) for props. `animate()` picks idle, walk or run (`animSkinned`) with the additive `CrouchAdd` clip weighted by `a.crouch`; there are no sit, talk or dance clips, so seated legs and held poses (`armPose()`) are applied by aiming bones after the mixer. Guards set `headYaw`, not the head rotation.
  - The harness serves `/assets/` from disk, so tests run the skinned path; `perf` fails if anyone is not skinned.
- **Static merge:** `mergeStatic()` runs once before people exist and merges every static mesh by material. Anything that moves, hides or changes per object must be listed in its `keep` set (interactable parts, `lasers`, camera parts), or it gets frozen into a merged mesh.
- **Quality:** `settings.quality` auto/high/low; `setQuality('low')` drops bloom and pixel ratio and makes the shadow map static. Call `shadowDirty()` when scenery changes (doors, thefts).
- **Audio:** `AU` is procedural Web Audio (no files). `AU.play(name)` for effects (rate-limited per name), `AU.setMode` and `AU.mood` for the music layers, `AU.tick()` schedules music from `frame()`. It starts on the first pointer or key event. `AU.amb(near)` sets the crowd ambience each frame; per-level ambient events come from `theme.amb` ('glass' or 'typing').
- **Clues and tutorial:** reading a clue sets `G.state = 'read'` (`openNote`), which freezes `frame()` like pause until `closeNote()`; the harness closes it automatically. `notes()` builds the always-visible Notes line. Levels with `tutorial: true` run `TUT` steps (built lazily by `tutSteps()`, since the world is set up after the UI code) once, until `heist.tut` is saved.
- **Animation cost:** `animate()` runs once per drawn frame in `frame()`, not per simulation substep.
- **Camera:** `follow()` eases `camZoom` toward `camZoomT` (0.5 to 1.3, saved as `settings.zoom` via `setZoom`) and multiplies by 0.78 during actions, keypads and hands-up. Pinch, wheel and +/- keys call `setZoom`.

### LLM planner + RAG (wired in)
- **Brain:** pure functions in `index.html` between `// <brain>` and `// </brain>`: `normalizeMem`, `zoneOf`, `logMoment`, `favouriteZone`, `detectHabits`, `matchTactics`, `retrieveMoments` (the RAG step). They live in the page because browsers block module imports from file://. `test/brain.test.mjs` extracts and tests them.
- **Client:** `askPlanner()` posts `plannerRequest()` every 20 s and 1.5 s after each event; `applyPlan()` gives each guard a walkable ring around its zone and queues the radio line. `API` is null from file://; inside Capacitor it is `APP_API` (the deployed Vercel URL); localStorage `heist.api` overrides it.
- **`heist/api/guard.mjs`:** a Vercel function, `POST /api/guard`.
  - It calls `claude-haiku-5-5` with a JSON-schema output whose enums are the request's guard and zone names.
  - It sanitises input and output, uses a 2.3 s timeout with no retries, and has a per-instance rate limit.
  - The key comes from `ANTHROPIC_API_KEY`.
- **Contract:** abort after 2.5 s, stop after 2 failures in a row. The local rules must keep the game fully playable without the API (the `apifail` scenario checks this).

### Distribution
- **PWA:** `heist/manifest.webmanifest`, `heist/sw.js` (cache name `outguess-v9`; bump it when shipped files change) and icons. The service worker registers only over http(s) and not inside Capacitor.
- **Native apps:** `heist-app/` wraps the same `index.html`. Never edit these, because `npm run sync` overwrites them: `www/`, `android/app/src/main/assets/public/`, `ios/App/App/public/`.
  - Android min SDK 26 with the VIBRATE permission.
  - iOS deployment target raised to 16.4, the minimum for import maps.
  - `copy-web.mjs` copies `heist/assets/` and only the three.js files the game imports (postprocessing, shaders, environments, utils, `loaders/GLTFLoader.js`). Add a folder there when adding an import from a new one.
  - Native plugins (`@capacitor/app`, `haptics`, `preferences`) are reached through `NATIVE` (`window.Capacitor.Plugins`, null in a browser): Back button and background pause, haptics on both platforms, saves mirrored to native storage. Every native call must have a browser fallback.
  - `copy-web.mjs` swaps the Google Fonts links for bundled `@fontsource` files; it fails if those links change.
  - The Capacitor CLI needs Node 24+.
  - CI: `.github/workflows/android.yml` builds the APK and smoke-tests it on an emulator; `ios.yml` builds for the iPhone simulator and launches it. Both wait for the `OUTGUESS_READY` console line and fail on `OUTGUESS_ERROR`.
  - **APK build:** `.github/workflows/android.yml` builds a debug APK on GitHub Actions on every push to `main` (artifact `outguess-android`); this PC has no Android SDK.
  - **Claude in the apps:** the apps call the deployed Vercel function at `APP_API` in `index.html` (empty until deployed, so local rules run). `api/guard.mjs` allows CORS only from the Capacitor origins `https://localhost` (Android) and `capacitor://localhost` (iOS).
