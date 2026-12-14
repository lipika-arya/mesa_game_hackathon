# Outguess: Visual, Gameplay and Experience Overhaul - Audit and Roadmap (14 Dec 2026)

Response to the "Visual, Gameplay & Experience Overhaul" brief. It audits the current build against each section of the brief, then proposes phases. The decisions marked **[yours]** need an answer before the work that depends on them starts.

**Verified by measurement** (headless harness, real three.js): the interaction bug (A1) and the scene counts. **From reading code:** everything else. The screenshot from 14 Dec shows A2 and A3.

---

## 1. Audit

### A. Problems found

| # | Problem | Evidence | Cause |
|---|---|---|---|
| A1 | **Stealing only works from the front.** | New `sides` test: from 8 directions around every treasure, 51 walkable approaches show no ACTION button (L1: 19, L2: 17, L3: 15). Only approaches from the "front" work. | Each interactable has one stand point (`sx, sz`, usually 1.15 m in front of it). The button appears only within 1.4 m of that point, and the action always walks the player to it. |
| A2 | **Black void outside the room.** | Screenshot: the right half of the screen is black past the wall. | The room is a box on a dark `scene.background`; the camera follows the player up to x = +/-7, so near the side walls it looks past them into nothing. No windows, no exterior. |
| A3 | **Dark, low-contrast look.** | Screenshot; every theme uses a dark background colour, the player wears black. | Theme colours chosen for a night gala; low hemisphere light; dark wall bands. |
| A4 | **Characters are primitive.** | 15 capsules/spheres/boxes per person, no faces beyond two dots, limbs swing from the shoulder and hip only (no knees, elbows). | Procedural `human()` builder. No skeleton, no skinning. |
| A5 | **No keyboard interact key.** | Keyboard players must tap/click the ACTION button. | Only WASD/arrows, Shift, C, Q, Esc/P are bound. |
| A6 | **Mesa branding in the game UI.** | Welcome screen kicker: "MESA AI HACKATHON". | Placeholder text. |
| A7 | **All 3 levels share one room shape.** | Same outer walls and vault alcove in all 3 `LEVELS` entries. | Levels differ by props, theme and mechanics only. |
| A8 | **Puzzles are shallow.** | Existing: keycard door (L2), royal keys (L3), power cuts with limited uses. No switch sequences, clues or codes. | Not designed yet. |

### B. What already works and should be kept
- Data-driven levels, one level per page load, generic handlers per mechanic (the right base for puzzles).
- Guard AI: perception, suspicion, personalities, search, backup, adaptive memory, Claude planner + RAG with a working offline fallback.
- Sneak, stamina, hiding, coin throw; fixed-step simulation; settings; procedural audio; disguises; achievements.
- 45 passing headless runs, PWA and Capacitor builds.

### C. Brief sections vs current state

| Brief section | Current state | Gap |
|---|---|---|
| 1 Visual direction | Dark rooms, no windows | Large: light palette, windows, exterior, lighting rework |
| 2 Realistic characters | Procedural primitives | Large: needs rigged models + skeletal animation (decision D1) |
| 3 Interaction from any side | Front only (A1) | Medium: reusable interaction zones |
| 4 Puzzles | Keys and keycard only | Medium: reusable switch / clue / keypad system |
| 5 More interesting levels | 3 levels, one room shape | Medium to large: new layouts, possibly a 4th level (D3) |
| 6 Speed and smoothness | Fixed-step sim, merged scenery, quality modes | Characters are the main cost; skinned models make it bigger |
| 7 Camera and controls | Fixed high camera, screen-relative controls, no zoom | Small to medium (see roadmap note) |
| 8 UI | Dark glass + gold, Mesa kicker | Medium: light premium theme, inventory, puzzle UI, notifications |
| 9 Audio | Procedural music and about 20 effects | Small: key, lock, puzzle sounds; museum ambience |
| 10 Guard AI | Strong already | Small: react to puzzle activity (switches, open doors) |
| 11 Research | Done below | |
| 12 Testing | 45 headless runs | Add sides, puzzles, 4th level |

---

## 2. Asset and technology research

| Option | Licence | What it gives | Fit |
|---|---|---|---|
| [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) | CC0 | Rigged humanoid bodies, glTF, about 13k triangles each. Standard zip 122 MB on [itch.io](https://quaternius.itch.io/universal-base-characters) (only a few MB would ship). | Good rig and licence. **No formal clothing**: outfits exist only as a [fantasy pack](https://quaternius.com/packs/modularcharacteroutfitsfantasy.html). Suits would have to be made by recolouring or added geometry. |
| [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) (and [library 2](https://quaternius.com/packs/universalanimationlibrary2.html)) | CC0 | 120+ animations (walk, jog, sprint, crouch, idle, interact...) on the same rig, glTF. | Strong fit for animations. |
| [Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) | Free with an Adobe ID; may be used in games, but raw files may not be redistributed | Many characters, some in formal clothes; large animation library. | Best for realistic suits. **Needs your Adobe login**, so you would download the files yourself. Shipping raw GLB files inside a public repo is a grey area under its terms. |
| Sketchfab | Per-model licences (many CC-BY, some paid) | Individual realistic models. | Licence checked per model; file sizes are often large; needs an account to download. |
| [Poly Haven](https://polyhaven.com) | CC0 | Textures and HDRIs; no account needed. | Good for floors, walls and a sky/exterior HDRI. I found no dedicated marble-floor texture in the first search; a granite tile or a procedural marble would do. |
| Kenney | CC0 | Stylised low-poly kits. | Too cartoony for a "realistic" look. Not recommended. |
| Ready Player Me | Account and API | Avatars. | Adds an online dependency. Not recommended. |
| Howler.js | MIT | Audio file playback. | Not needed: the game has no audio files, and Web Audio already covers it. |
| three.js `GLTFLoader`, `SkeletonUtils`, `AnimationMixer` | MIT (in three 0.187.0, already installed) | Loading and animating rigged models. | Required for any rigged-model option. |

### Important consequence of real model files
The game currently runs by double-clicking `index.html` (file://). Chrome **blocks loading .glb and texture files from file://**, so with real models:
- local play needs a small local web server (one command, for example `npx serve heist`), or the deployed Vercel link;
- the offline cache (`sw.js`) and the native apps must include the model files;
- download size grows by a few MB.

### Performance consequence
Level 3 has 26 people. At about 13k triangles each, skinned, that is about 340k animated triangles, more than the whole scene today. Plan: full models for the player and guards, a lighter crowd (fewer guests, or simplified guests at a distance), and an animation update budget for off-screen people.

---

## 3. Roadmap

Ordered so that every phase ships a playable, tested game. Phases 1 to 3 need no decisions.

| Phase | Work | Depends on |
|---|---|---|
| 1 | **Interaction system.** Interaction zones around each object's footprint instead of one point; the player uses it from the nearest walkable side and turns to face it; E / Space key; a "[E] STEAL EMERALD" prompt (touch: the existing button). `sides` test joins `npm test`. Remove the Mesa kicker. | - |
| 2 | **Light luxury environment.** Cream, white and marble palette; large windows along the walls with an exterior (sky, garden, city) instead of the black void; warmer daylight and stronger fill light; gold trims; better display cases; camera framing that never shows the void. All procedural, so file:// still works. | - |
| 3 | **Puzzle system.** Reusable `switch` (sequences), `clue` (readable notes, numbers on paintings) and `keypad` (code entry UI) interactables in `LEVELS` data; codes chosen per run but always shown by in-world clues; hint panel guidance; guards react to switch noise. Inventory strip in the HUD; key and code notifications; sounds. | - |
| 4 | **Levels.** Distinct layouts per level; puzzles placed into missions (for example L2 hidden key, L3 laser switch sequence, final level combination vault). | D3 |
| 5 | **Characters.** Rigged models with skeletal animation (idle, walk, run, sneak, steal, turn, investigate, chase, radio, hands up) for the player and guards; lighter crowd. | D1, D2 |
| 6 | **UI redesign** (light premium theme, mission cards, puzzle screens, victory/defeat), **audio additions**, **camera** zoom and smoother framing. | - |
| 7 | **Performance pass on a phone, docs, cache bump, app sync.** | - |

### Progress

| Phase | Status |
|---|---|
| 1 Interaction | Done. Up to 16 stand points round each object, E / Space, kbd chip on the ACTION button, Mesa kicker removed, bank renamed Meridian. `sides` test in `npm test`. |
| 2 Environment | Done. Daylight palette, windowed outer walls with sun patches, lawn, terrace, hedges, trees, carpet, fountain, lamp posts. Checked in headless Chrome on all 3 levels; floor darkened, exposure 0.92, bloom threshold 1.6 and chandelier glow reduced after the first look. |
| 3 Puzzles | Done. Clues, keypad (with an on-screen and keyboard keypad), lever sequences; L1 plaques + vault keypad gate, L2 sticky note + breakers unlock the console, L3 royal letter + 4 laser seals with battery-backed lasers. Wrong attempts buzz and send a guard; solves trigger a control-room check. HUD icons, hint steps, 4 new sounds. Bank timer raised to 4:00. `npm test`: 48/48. |
| 4 Levels | Kept the shared hall (decision: keep 3 levels, add puzzles). Each level's new mission comes from its Phase 3 puzzles. |
| 5 Characters | Done. Quaternius Universal Base Characters + Universal Animation Library (CC0), pruned by `heist/tools/build-chars.mjs` into 8 files, 2.3 MB. Body, eyes, brows and hair merged into one skinned mesh per person; clothes painted by bone region with muscle detail smoothed; 16 clips matched to walking speed; held arm poses and head turns on top; accessories on bind-space bone anchors; random body types (slim, average, heavy, broad / curvy) and heights. Procedural people remain as the fallback. Harness serves the models, `perf` checks everyone is skinned. `npm test`: 48/48. |
| 6 UI, audio, camera | Done. Light ivory and gold theme on every screen (welcome, briefing, HUD, pause, settings, keypad, result, loading); pinch, wheel and +/- zoom from 50% to 130%, saved, with a close-up during steals, keypads and catches; crowd murmur and room tone that swell near guests, plus clinking glasses (Museum, Palace) or keyboard clicks (Bank). Fixed camera kept, as recommended below. |
| 7 | Not started. |

**Camera note:** the brief mentions a rotating third-person camera with collision. On a phone, a rotating camera needs a second finger or stick and makes tap-to-move harder. I recommend keeping the fixed high angle with pinch/scroll zoom, smarter framing near walls, and smooth moves into interactions. A rotating camera can be added later for desktop if wanted.

**Time check:** the final deadline is Fri 18 Dec. Phases 1 to 3 fit comfortably; phase 5 is the largest risk (asset preparation and animation retargeting).

---

## 4. Decisions needed

- **D1 Characters [yours]:** (a) Quaternius CC0 bodies and animations, downloaded by me after you approve (realistic proportions, no real suits); (b) Mixamo characters in formal clothes, downloaded by you with your Adobe ID; (c) keep procedural characters but rebuild them with knees, elbows, faces and better animation (no downloads, file:// keeps working).
- **D2 Local play [yours, only if D1 is a or b]:** accept that local play needs a one-command local server or the Vercel link.
- **D3 Levels [yours]:** keep 3 levels and add puzzles to them, or restructure into the 4 levels from the brief.
