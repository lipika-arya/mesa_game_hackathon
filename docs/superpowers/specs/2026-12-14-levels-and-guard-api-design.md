# Levels 2-3 and /api/guard - design (M4, due Tue 15 Dec 8 PM)

## Intent
Meet plan rows 4 (3+ levels, harder each time) and 11 (AI that matters: LLM patrol planning + RAG) for M4, without breaking the built Museum Gala level.

## Decisions (from the user)
- Each level gets its **own layout** (not a re-skin).
- LLM provider: **Anthropic Claude**, Claude Haiku 5.5 (`claude-haiku-5-5`), key in `ANTHROPIC_API_KEY` on Vercel.

## Approaches considered (levels)
1. **Level data table + one builder (chosen).** `LEVELS[i]` holds walls, cases, vault position, fuse, cameras, guards, crowd, zones, timer. The existing build code reads from it. One level per page load, so no teardown or GPU disposal.
2. Three copies of `index.html`: fastest to start, triples every future fix. Rejected.
3. Runtime level switching with full scene teardown: needs disposal of geometry/materials, more risk for no player benefit. Rejected.

## Levels
| | L1 Museum Gala | L2 Bank Lobby | L3 Palace Ball |
|---|---|---|---|
| Layout | as built | vault back-left; low teller counter (staff-only behind it); tall partition splitting the vault wing; pillar rows | vault back-right; two long tall walls making a central ballroom and side galleries |
| Guards | 2 | 3 | 4 |
| Cameras | 1 | 2 | 3 |
| Crowd | full | smaller, no tour | smallest, tour |
| Timer / power cut | 4:00 / 12 s | 3:20 / 10 s | 3:00 / 8 s |

Hall size, entrance and exit stay the same in every level (camera and nav grid unchanged).

## Flow
- Win -> "Next level" (lives and score carry over, kept in sessionStorage, page reloads into the next level). Last level -> final total.
- Lose -> "Try again" restarts the same level with 3 lives.
- Welcome screen: buttons for unlocked levels (saved in localStorage) so testers and the demo can jump to L2/L3.

## Guard memory and RAG (client)
- Memory is level-independent so it carries across levels: first target by **slot** (left / right / centre), power-first count, catch zones, steals done in a crowd.
- Event log `mem.moments` (last 60): level, event, zone, targets left, alert, power.
- Retrieval: score past moments by same zone / same number left / same power state, take top 3. Habits -> counters from a small tactics table.
- Pure logic lives in `heist/guard-brain.js` so it can be tested with Node.

## /api/guard (server, `heist/api/guard.mjs`)
- Request and response as in `outguess-plan.md` section 3, plus `guards` (names) and `memories` / `tactics` (retrieved text).
- Validates input (size, types, lengths), calls Claude with a JSON schema whose enums are the allowed guards and zones, then checks the output again: unknown zones dropped, line cut to 100 chars.
- 2.3 s server timeout, no retries, small max_tokens, simple per-instance rate limit.
- Client: every 20 s and after each theft or catch, 2.5 s abort, local rules carry on if it fails. Stops calling after 2 failures in a row (e.g. no API when run from a static server).

## Left to the builder
Exact coordinates, colours, names, prompt wording.
