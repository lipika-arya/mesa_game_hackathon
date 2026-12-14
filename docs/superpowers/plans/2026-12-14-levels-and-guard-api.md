# Levels 2-3 and /api/guard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Bank Lobby and Palace Ball levels with their own layouts, plus a Claude-backed guard planner with RAG and a local fallback.

**Architecture:** `heist/index.html` keeps all 3D and game code; a `LEVELS` table drives the world builder, one level per page load. Pure memory/RAG logic moves to `heist/guard-brain.js` (ES module, Node-testable). `heist/api/guard.mjs` is a Vercel Function (web `POST(request)` export) calling Claude Haiku 5.5 with a JSON schema.

**Tech Stack:** three.js 0.187.0 (CDN), plain ES modules, `@anthropic-ai/sdk` ^1.20.0, Node 18+ for tests, Vercel Functions.

**Spec:** `docs/superpowers/specs/2026-12-14-levels-and-guard-api-design.md`

## Global Constraints
- Model `claude-haiku-5-5`; key only in `ANTHROPIC_API_KEY` on the server.
- Client gives up on `/api/guard` after 2500 ms; server after 2300 ms, `maxRetries: 0`.
- Radio line max 100 chars; zones and guards accepted only from the request's lists.
- Planner calls: every 20 s and after each theft or catch; stop after 2 consecutive failures.
- L1 must play exactly as before. Hall bounds, entrance (0, 7.5) and exit stay fixed in all levels.
- No build step; the page still runs from any static server.

## Review Focus
- Opening `heist/index.html` from a static server with no `/api` (404): game plays normally, no error screen, at most 2 requests. Test: Task 5 browser check.
- Old `heist.mem` in localStorage (keys `first.emerald` etc., no `moments`): loads without throwing. Test: `loadMem` normalise test in Task 1.
- LLM returns a zone not in the list or a 300-char line: zone dropped, line cut. Test: `sanitizeOutput` in Task 2.
- Oversized or malformed POST body: 400, no Claude call. Test: `sanitizeInput` in Task 2.
- Last level won: no "Next level" button, run total shown, session run cleared. Test: Task 3 browser check.

---

### Task 1: guard-brain.js (memory, habits, retrieval)

**Files:**
- Create: `heist/guard-brain.js`
- Test: `heist/test-brain.mjs`

**Interfaces (produces):**
- `normalizeMem(raw) -> { runs, first: {left,right,centre}, powerFirst, crowdSteals, caught: [[x,z]], moments: [] }`
- `slotOf(x) -> 'left'|'right'|'centre'` (x < -2 left, x > 2 right)
- `zoneOf(zones, x, z) -> string` (nearest zone name)
- `logMoment(mem, m)` pushes `{lvl, ev, zone, left, alert, power}` and keeps the last 60
- `detectHabits(mem) -> string[]` (plain sentences)
- `TACTICS: {habit: RegExp-or-key, counter: string}[]`, `matchTactics(habits) -> string[]`
- `retrieveMoments(mem, now, k=3) -> string[]`, score = same zone +2, same `left` count +1, same power +1; ties newest first

- [ ] Step 1: write `test-brain.mjs` with `node:assert`: `slotOf(-8)==='left'`, `slotOf(0)==='centre'`; `normalizeMem({runs:2, first:{emerald:1}})` has `moments` array and `first.left===0`; `normalizeMem(null).runs===0`; after 70 `logMoment` calls length is 60; `retrieveMoments` ranks a moment with same zone and same left above others; `detectHabits` with `powerFirst:2, runs:3` includes a power sentence and `matchTactics` returns a fuse-box counter.
- [ ] Step 2: `node heist/test-brain.mjs` fails (module missing).
- [ ] Step 3: implement.
- [ ] Step 4: `node heist/test-brain.mjs` prints `ok`.

### Task 2: /api/guard

**Files:**
- Create: `heist/api/guard.mjs`, `heist/package.json` (`"type": "module"`, dep `@anthropic-ai/sdk` `^1.20.0`)
- Test: `heist/test-api.mjs`

**Interfaces (produces):**
- `sanitizeInput(body) -> {ok:true, req} | {ok:false, error}`: body object, JSON < 4000 chars, `zones` 1-12 strings <= 24 chars, `guards` 1-4 strings <= 24 chars, other strings cut to 120, arrays cut to 6.
- `sanitizeOutput(out, req) -> {patrol: {[guard]: zone}, line: string}`
- `POST(request) -> Response` (405 handled by Vercel per-method export; 429 over 30 req/min per IP per instance; 400 bad input; 502 on Claude error/timeout; 200 `{patrol, line}`)
- Claude call: `messages.create({model:'claude-haiku-5-5', max_tokens: 400, thinking:{type:'disabled'}, output_config:{effort:'low', format:{type:'json_schema', schema}}, system, messages}, {timeout: 2300, maxRetries: 0})`; schema `{patrol: [{guard: enum guards, zone: enum zones}], line: string}`, `additionalProperties:false`.

- [ ] Step 1: tests: `sanitizeInput('x').ok===false`; huge `left` array is cut to 6; `sanitizeOutput({patrol:[{guard:'Officer Kim',zone:'moon'}], line:'a'.repeat(300)}, req)` gives `patrol:{}` and line length 100; unknown guard dropped.
- [ ] Step 2: run, fails.
- [ ] Step 3: implement; `npm install` in `heist/`.
- [ ] Step 4: `node heist/test-api.mjs` prints `ok`. If credentials exist, one live call via a `--live` flag prints a valid `{patrol, line}`.

### Task 3: LEVELS table, builder and level flow (L1 only)

**Files:** Modify `heist/index.html` (world section lines 263-391, game state 546-601, end screens 699-728, boot 865-881)

- Move every L1 position (walls, pillars, plants, statues, benches, paintings, cases, vault x, rope, lasers, fuse, cameras, routes, tour, cleaner path, restricted rect, crowd counts, timer, power cut, zones) into `LEVELS[0]`.
- `cams` becomes an array; detection, cone and LED loops iterate it.
- Run state in sessionStorage `heist.run` = `{lvl, score, lives}`; `?` none = L1. Unlocked levels in localStorage `heist.unlocked`.
- Win: "Next level" if `lvl < 2` (stores run, reloads); otherwise final total + clears run. Lose: "Try again" (same level, 3 lives, score from level start).
- Welcome screen: one button per unlocked level.
- [ ] Browser check: L1 looks and plays as before (cases, lasers, fuse, camera, guard routes); win and lose screens work.

### Task 4: L2 Bank Lobby and L3 Palace Ball data

**Files:** Modify `heist/index.html` (`LEVELS[1]`, `LEVELS[2]`; theme colours; prize mesh `bars` for L2)
- Values from the spec table (guards 3/4, cameras 2/3, timer 200/180, power cut 10/8). Vault x = -7 (L2), +7 (L3).
- [ ] Browser check per level: every case, fuse and prize reachable (tap each); guards patrol without getting stuck; cameras sweep; win reachable.

### Task 5: Memory by slot, moments log and LLM planner (client)

**Files:** Modify `heist/index.html` (import from `./guard-brain.js`; `caught`, `finishAction`, `endRun`, main loop)
- Vega covers the case in your most frequent first slot; `logMoment` on steal, fuse and catch.
- `planGuards(reason)` builds the plan-section-3 request plus `guards`, `memories`, `tactics`; `AbortController` 2500 ms; on success re-routes each named guard to a ring around its zone and radios the line as "Guard radio".
- [ ] Browser check with no `/api`: game runs, exactly 2 failed requests in the network log, then none.

### Task 6: Docs
- Update `heist/GAME-INFO.md` section 14 status and add the levels; update `outguess-plan.md` rows 4 and 11 and section 5 file list; deployment note (Vercel root = `heist/`, set `ANTHROPIC_API_KEY`).
