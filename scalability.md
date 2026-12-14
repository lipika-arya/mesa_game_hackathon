# Act Natural: How the Game Scales

Scalable means the game can grow (more levels, more players, more features) without a rewrite and without costs blowing up. There are three parts to that: content, players and features.

---

## 1. Content: new levels without new code

- **A level is a data file, not code.** Each level is a small description: location, prop positions, hazard, rivals and how smart they are, goal, time limit. One engine reads any of them. Adding Level 13 means adding one more entry.
- **Locations are themes.** Park, Market, Station and Gala are each a set of ground colours, props and one hazard. A new location (for example a beach) needs new art, but no engine changes.
- **Hazards plug in.** Every hazard (pigeons, carts, trains, searchlights) answers the same three questions:
  - `update`: how does it move each frame?
  - `draw`: how is it drawn?
  - `danger`: how dangerous is this spot?

  Rivals read `danger` automatically, so a new hazard works with the existing AI.
- **The AI makes levels.** In endless mode the LLM writes a level in the same format. Code checks it before it is played (stars reachable, values in sensible ranges, nothing unfair), so a bad AI output never reaches the player.

### Example level file

```json
{
  "id": "market-2",
  "location": "night-market",
  "time": 80,
  "goal": { "stars": 7, "rank": 1 },
  "lives": 3,
  "starsOnField": 7,
  "bigStarChance": 0.15,
  "hazard": "fruit-carts",
  "watcher": { "drones": 1, "speed": 0.05, "catchAt": 18 },
  "rivals": [
    { "name": "Rex", "speed": 0.62, "smart": 0.65 },
    { "name": "Pip", "speed": 0.74, "smart": 0.40 }
  ],
  "powerUps": ["shield", "ghost", "dash"]
}
```

---

## 2. Players: thousands of players at almost no cost

```
Phone browser (all gameplay runs here)
  |-- crowd, rivals, Watcher, physics    -> no server cost while playing
  |-- player's run history (RAG memory)  -> stored on the device
  '-- calls the server at only 2 moments:
        |-- end of round   -> /api/debrief    (the Watcher explains how it caught you)
        '-- endless level  -> /api/new-level  (the AI generates the next level)

Vercel: page served from its global network + 2 small server functions holding the API key
```

- **The LLM is called once or twice per round, never per frame.** Cost and delay stay low.
- **There is always a backup.** If the AI is slow or down, the game uses ready-made lines and a ready-made level, so it never breaks during a demo.
- **Limits and caching.** Each device can only call the AI so many times. Repeated requests return a saved answer instead of a new AI call.
- **Shared seeds.** A "Daily Heist" gives every player the same level on the same day, so scores can be compared without extra server work.

---

## 3. Component map: trigger to output

```
 TRIGGER                 GAME ENGINE (browser)                         OUTPUT
 -------                 ---------------------                         ------
 Player taps  ---->  Input handler (tap / swipe / drag)
                            |
                            v
                     Player movement  ---->  Suspicion model  ----+
                                             (odd moves, loitering,|
                                              pickups, decay)      |
                                                                   v
 Level file  ---->  Level loader  ---->  Crowd NPCs          Watcher AI  ----> Catch / miss
 (JSON)             (validator)          Rivals (utility AI)  (picks most        |
                                         Hazards (plug-ins)    suspicious)       v
                                         Stars, power-ups                   Lives, score,
                                                                            stars, rank
                                                                                 |
                                                                                 v
                                                                          Round end
                                                                                 |
                          +------------------------------------------------------+
                          |                                                      |
                          v                                                      v
               Run history (device)  ---- retrieve similar past runs ---->  /api/debrief (LLM)
               (RAG memory)                                                      |
                          |                                                      v
                          '---- player habits ----> Watcher tuning        Watcher's explanation
                                                   (adaptive difficulty)  shown on results screen

 Endless mode:  /api/new-level (LLM) ----> validator ----> Level loader  (fallback: built-in level)
```

---

## 4. Features: an order to grow in

| When | Feature | What it needs |
|---|---|---|
| Hackathon | Levels as data files, gameplay in the browser, 1 or 2 AI calls with backups, memory on the device | Nothing beyond Vercel |
| Later | Leaderboards, Daily Heist, cloud saves | A small hosted database |
| Later still | Race other players' recorded runs ("ghosts") | Storage for run recordings |
| Last | Live multiplayer | Real-time servers; a big jump, so leave it to the end |

**Bonus:** anonymous round summaries (who won, where people got caught) let the balance be tuned from real data, and the same data makes the AI's memory smarter.

---

## One-line summary for the viva

Gameplay runs in the browser, so it scales for free. The AI is only called at key moments, with backups. New levels are just data, and the AI can generate them.
