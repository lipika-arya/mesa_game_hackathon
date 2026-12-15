# Outguess: The Gala Heist

Mesa AI Hackathon, Term 3. A mobile-friendly 3D stealth heist game with three levels. It runs in the browser from one file: `heist/index.html`. The same file can be installed from the browser as a home-screen web app, and is packaged as an Android app and an iOS app in `heist-app/` (see section 15).

---

## 1. The game in one line

You are a thief dressed as a guest. Pull off three heists (a museum gala, a bank and a royal ball) while guards watch the crowd and remember how you played last time.

---

## 2. Story and setting

- **Level 1, Museum Gala:** a charity gala at the city museum. Three famous gems and the Crown are on show.
- **Level 2, Bank Lobby:** Meridian National Bank on a late opening night. The vault documents prove the owner is a crook.
- **Level 3, Palace Ball:** a royal ball. The Royal Sceptre sits in a locked treasury, watched by the best guards in the country.

Each place is full of life: guests admire exhibits or queue at the counter, staff work, dancers circle the ballroom. You blend in. The moment you act strangely where someone can see you, people start to notice.

---

### The story thread
Each level hides one **secret** in a piece of furniture (Museum: the staff cupboard; Bank: the filing cabinet; Palace: the study drawer). Searching it opens a card and files the secret in the notebook. Together they reveal that Victor Halden, owner of Meridian National Bank, insured the Crown, staged the thefts for the payout, and planned to sell the Sceptre. Every level ends with an epilogue on the win screen; finishing the Palace with all three secrets adds the true ending (Halden arrested at the airport). Each briefing says whether that level's secret has been found. Finding all three earns the **Snoop** achievement.

## 3. How a level flows

1. **Welcome screen:** rules, level select (locked levels greyed out, best score and stars on each card), Play button.
2. **Mission briefing:**
   - the story and numbered objectives
   - a tip on the new mechanic
   - "Guard intel" if the guards have learned something about you
   - how many guards and cameras there are, and the time limit
3. **The heist:** steal every treasure, solve the level's puzzle (clues and a keypad, or a lever sequence), then walk out of the exit.
4. **Result screen:** score, stars, bonuses, what the guards learned, and next level / replay / menu.

Finishing a level unlocks the next one.

---

## 4. Controls (touch, mouse and keyboard)

There are two ways to move, and you can mix them freely.

| Action | Touch / mouse | Keyboard |
|---|---|---|
| Move (joystick) | On touch screens a joystick sits at the bottom left (bottom right in left-handed mode): put your thumb on its pad and push. You can also press anywhere else and drag: a joystick appears under your finger and follows it past its edge. Lift your finger to stop. Settings can switch the fixed joystick off. | WASD or arrow keys |
| Walk to a spot | Quick tap on the floor. The thief finds a path around obstacles. A tap within about 48 px of something usable counts as tapping it. Tapping a spot inside a staff-only area (from outside it) only warns the first time ("Staff only: tap again to go in"); tap again within 2.5 s to go. | - |
| Sneak | The round SNEAK button toggles a crouch that stays on (also when walking to a tapped spot) until you press it again or switch on RUN. Or push the joystick less than about halfway (the knob turns blue). Slow (45% of walking speed) but silent: guards build no suspicion from it. | Hold C while moving |
| Run | Push the joystick all the way out (the knob turns pink), double-tap a spot, or switch on the round RUN button. Uses stamina. | Hold Shift |
| Jump | The round JUMP button: a quick hop with a squat before and after. A guard or camera that sees it treats it like running. | J |
| Hide | Next to a potted plant the ACTION button says HIDE. Any move, tap or action leaves the spot (or press LEAVE). | - |
| Sit | Next to a free bench seat the ACTION button says SIT. Seated, you count as a guest in a crowd. Any move, tap or STAND UP gets you up. | - |
| Throw a coin | The round THROW button at the top of the button column (it shows how many coins you hold, and only appears when you have some). | Q |
| Use something | Tap it, or press the large ACTION button that appears when you are next to it. Works from any side of the object. | E or Space |
| Type on a keypad | Tap the digits on the keypad panel (CLEAR, EXIT). Walking away closes it. | Number keys, Backspace clears, Esc closes |
| Close a clue card | Got it | E, Space, Enter or Esc |
| Cancel an action | Start moving, or tap anywhere else. | Start moving |
| Pause | Pause button at the top left. The game also pauses itself if you switch apps. | Esc or P |
| Discovered codes | The notebook button next to Pause (also in the pause menu and on the welcome screen). Pauses the game. | N |
| Zoom the camera | Pinch with two fingers. | Mouse wheel, or + and - |

- **Joystick speed:** a light push (under 45% of the stick's reach) sneaks, a bigger push walks at full speed, and the last 8% of the reach runs.
- **Feel:** the thief speeds up and slows down over about a tenth of a second instead of starting and stopping dead, and glides to a stop when you let go. Tap-to-walk eases in the same way.
- **Stamina:** the bar along the bottom of the RUN button. Running drains it in 5 s; it refills in 4 s when you are not running. When it empties the thief is out of breath ("Out of breath. I need a moment.") and can only walk until it is back to 35%. The button dims meanwhile.
- **Coin throw:** costs one collected coin and has a 3 s cooldown. The coin flies up to 5 m in the direction you face (shorter if a wall is in the way). The nearest guard within 9 m who is not chasing walks over to check it.
- **Walls:** with the joystick or keys the thief slides along walls and furniture instead of stopping dead.
- **Haptics:** the phone vibrates when you are spotted, when you are caught and when an action finishes. This works on Android (browser and app). iPhones do not support web vibration, so there is none on iOS.
- **Layout:** joystick bottom left; a column of round buttons bottom right (RUN at the bottom, then SNEAK, JUMP and THROW above it); the ACTION pill between them; NEXT STEP above the joystick, or low between joystick and buttons on a phone held sideways. Everything keeps clear of notches and home bars (safe areas).
- **Buttons by situation:** THROW only shows with coins in hand; JUMP and SNEAK hide while you are hiding, seated, busy with an action or caught.
- **Settings, Controls:** joystick fixed or floating, button size (small, normal, large) and a left-handed layout that mirrors the sides. Saved on the device.
- **No accidental scrolling or page zoom:** the game area ignores browser gestures; a pinch zooms the game camera instead (from 50% to 130% of the normal distance, saved on the device).

The ACTION button shows the verb and the object, for example "STEAL Emerald", "PICK UP Access card", "SIT Bench seat", "SEARCH Staff cupboard", "CHECK Visitor kiosk", "UNLOCK Security door", "CUT POWER Fuse box", "KICK Vending machine", "READ Painting plaque", "ENTER CODE Vault keypad", "PULL B Breaker". On a computer it also shows an E key chip. A ring over the thief shows progress.

- **Any side:** every object has several stand points around it. Pressing ACTION or E within reach of any of them starts the action on the spot, facing the object; from further away the thief walks to the nearest one first.

| Action | Time |
|---|---|
| Steal a treasure | 2.2 s |
| Steal a vault treasure | 2.5 s |
| Steal a key item (card, keys) | 1.5 s |
| Cut the power | 1.6 s |
| Unlock a door | 1.2 s |
| Make a distraction | 0.8 s |
| Hide behind a plant | 0.5 s |
| Read a clue | 0.8 s |
| Pull a lever | 0.7 s |
| Open a keypad | 0.4 s |

If you tap something you cannot reach yet (for example the console behind a locked door), you get "No way through" instead.

---

### Things to use besides treasures and puzzles

| Object | Where | ACTION | What it does |
|---|---|---|---|
| Bench seats | Every bench (3 seats each) | SIT / STAND UP | Seated you blend in like a guest in a crowd (35% suspicion rate) and build none while still. Guests cannot take your seat. |
| Staff cupboard | Museum, west wall | SEARCH | The left door swings open: 3 coins. |
| Visitor kiosk | Museum, front left | CHECK | Draws every guard's patrol round on the floor as a coloured dashed line for 20 s. Usable again after 30 s. Looks innocent. |
| Desk drawer | Bank, manager desk | SEARCH | The top drawer slides out: 3 coins. |
| Filing cabinet | Bank, left wall | SEARCH | The top drawer slides out: a patrol rota (routes shown for 25 s). |
| Study drawer | Palace, King's study | SEARCH | A patrol rota (routes shown for 25 s). |
| Sideboard | Palace, east wall | SEARCH | 3 coins. |

Searching takes 1.3 s and looks like stealing to anyone watching (rate 55). Each can be searched once.

### Discovered codes (the notebook)
- Opened with the notebook button next to Pause (or N, or from the pause menu or welcome screen). It pauses the game.
- **This heist:** every puzzle on the level, with how many of its clues you have read, the words of each clue and where it was, what you know so far ("4 _ 7", or the full lever order once read) and SOLVED when done.
- **Earlier heists:** the same for your last heists, newest first, with the date and how the heist ended. Codes change every heist, so these are a record, not answers.
- Saved on the device after every clue and every solved puzzle, so closing the game keeps it. Nothing you have not found is stored or shown.

## 5. Rules

- **Lives:** 3 per level.
  - **When caught:** a message says who saw you and what you were doing, for example "Officer Kim saw you stealing".
  - **Hands up:** the thief freezes with both hands raised for 1.1 s.
  - **Respawn:** then back at the entrance, blinking for about 2.5 s while nobody can catch you.
- **Timer:** 5:30 (Museum), 5:30 (Bank), 6:30 (Palace). It turns red under 30 seconds.
- **Win:** every treasure taken, then walk out of the exit.
- **Lose:**
  - no lives left
  - the timer runs out
  - in the Bank, the 40 s lockdown closes before you are out

### Ways to get caught
- Suspicion reaches 100% while the guard watching you is within 4 m. From further away, or when only a camera sees you, a full bar raises the alarm instead: "All units, intruder spotted!" and every guard within 14 m runs to your spot.
- The first time suspicion passes 60% a warning pops up: "They are onto you! Break line of sight: hide behind a plant, slip into a crowd, or get out of their cone."
- A chasing guard reaches you.
- You cross a laser while it is on. Power cuts turn lasers off in the Museum and the Bank; the Palace treasury lasers have a backup battery and only the seal levers turn them off.

---

## 6. The suspicion system

The bar at the top shows how suspicious you look. **It only rises while a guard or a camera can see you, and only after they have watched you for a moment:** 0.7 s for a guard, 1 s for a camera on its own. The guard's "?" and an orange cone show that they have started to notice you, so a glance as you pass costs nothing and stepping out of view in time is free.

| You are | Suspicion per second |
|---|---|
| Stealing or using an object (levers and keypads too) | 50 |
| Searching a cupboard, drawer or cabinet | 38 |
| Reading a clue, checking the visitor kiosk, sitting down | 0 (it looks like what guests do) |
| Hiding behind a plant, when a guard is within 1.6 m | 40 |
| In a staff-only area (red diagonal stripes on the floor) | 32 (12 while sneaking) |
| Running or jumping | 30 |
| Walking | 2 |
| Sneaking | 0 |
| Standing still, or seated on a bench | 0 |

- **Distance:** the closer the guard, the faster it fills: x1.5 right next to them, down to x0.6 at the edge of their sight (cameras x1).
- **Level multiplier:** the rate is multiplied by 1.0 (Museum), 1.0 (Bank), 1.1 (Palace).
- **Crowd cover:**

  | Situation | Rate |
  |---|---|
  | 2 or more people within 2.2 m, or seated on a bench | 35% |
  | 1 person within 2.2 m | 70% |
  | Inside a dancing group (Palace), not running or stealing | 10% |

  Guards and bank tellers do not count as cover.
- **Out of sight:** suspicion drops by 18 per second (30 while hidden).
- **Hiding:** behind a plant, guards only see you from 1.6 m or closer (2.6 m once they have learned you hide there) and cameras do not see you. You cannot start hiding while a guard is chasing you or watching you with suspicion over 15.

| Level | Label | Colour |
|---|---|---|
| 0 to 24 | Calm / Hidden / Sneaking / In crowd / Dancing | Green |
| 25 to 49 | Noticed | Yellow |
| 50 to 79 | Suspicious | Orange |
| 80 to 100 | ALERT | Red |

---

## 7. The levels

### Level 1: Museum Gala (Easy)
- **Goal:**
  1. Steal the Emerald, Sapphire and Ruby from glass cases.
  2. Read the 3 painting plaques. Each has one pencilled digit of the vault code.
  3. Type the code on the keypad beside the vault gate. The gate slides open.
  4. Cut the power at the fuse box and take the Crown.
  5. Escape.
- **Security:**
  - Officer Kim and Officer Vega
  - 1 camera sweeping the Sapphire
  - a locked vault gate, then 5 lasers inside the vault
  - a "STAFF ONLY" rope in front of the vault
- **New mechanic: clues and a combination lock.** The 3-digit code is new every run. A wrong code sounds a buzzer, adds 20 suspicion and sends the nearest guard within 16 m to check the keypad.
- **Power cut:** fuse box on the left wall. Lasers and camera are off for 12 s, with a 20 s cooldown. Unlimited uses.
- **Crowd:** 7 wandering visitors, 3 seated visitors, a tour guide with a guidebook and 4 followers, a running child, a cleaner with a mop and wet-floor sign, a waiter with a tray of champagne.
- **What it teaches:** walking, guard vision, hiding in crowds, power cuts.

### Level 2: Bank Lobby (Medium)
- **Goal:**
  1. Grab the 2 cash bags behind the teller counter.
  2. Steal the access card from the manager desk.
  3. Read the sticky note beside the card: it gives the reset order for the breakers.
  4. Unlock the security room and pull breakers A, B and C in that order. This engages the override.
  5. Shut the system down at the console, take the vault documents.
  6. Get out within 40 seconds.
- **Security:**
  - Officers Kim, Vega and Diaz (Vega patrols only the right half behind the counter)
  - 2 cameras watching the teller area
  - lasers on the vault
  - staff-only areas: everything behind the counter, and the security room
- **Power cut:** security console inside the locked security room. 14 s off, 25 s cooldown. It stays locked until the override is engaged.
- **Breakers:** the order is new every run. A wrong lever buzzes, resets all three and sends a guard.
- **New mechanic: distractions.**
  - **What they do:** kicking the vending machine or jamming the ATM sends up to 2 guards within 16 m to check it for about 9 seconds.
  - **Cooldown:** 25 seconds per object.
  - **Visual cue:** a gold ring spreads out from the object.
- **Lockdown:** taking the vault documents starts a 40 s countdown, shown as "LOCK" in red where the timer was.
- **Crowd:** 6 wandering customers, 3 seated customers, 2 tellers behind the counter, a cleaner.

### Level 3: Palace Ball (Hard)
- **Goal:**
  1. Steal the Tiara and the Necklace.
  2. Take the royal keys and read the royal letter in the King's study (back left).
  3. Unlock the treasury door.
  4. Pull the 4 laser seals (I to IV) in the order the letter gives. Two are on the side walls of the ballroom, two beside the treasury door.
  5. Cut the power at the breaker (back right) to blind the cameras, take the Royal Sceptre.
  6. Escape.
- **Security:**
  - Officers Kim, Vega, Diaz and Novak
  - 2 cameras: one on the treasury approach, one on the Necklace
  - lasers inside the treasury, on a backup battery
  - staff-only areas: the study, the breaker room, and the treasury approach
- **Power cut:** the breaker only works twice (12 s each, 25 s cooldown). It turns off the lights and cameras but not the treasury lasers.
- **Laser seals:** the order is new every run. A wrong seal buzzes, resets all four and sends a guard. Solving a puzzle also makes the control room send a guard to look 6 s later.
- **New mechanic: dancers.**
  - **The groups:** three groups of 4 dancers drift around the ballroom, each as two waltzing couples turning around each other.
  - **Joining one:** walk inside a group and suspicion barely rises. Dancers make way for you, so you can step right in among them.
- **Distraction:** topple the champagne tower.
- **Crowd:** 4 wandering guests, 3 seated guests, 12 dancers, 2 waiters.

---

## 8. The guards (AI)

### What they do
- **Patrol:** each guard walks a route, pausing at each stop and turning their head to scan.
- **Investigate:** a guard who sees you with suspicion over 25 walks to where you are. A yellow "?" appears over their head and the torch comes up.
- **Search:** if you are gone when they get there, they sweep 2 or 3 points around the spot, scanning, before going back to patrol.
- **Never stuck:** a guard who barely moves for over a second (wedged in a crowd or a corner) plans a new path, and gives up on that target if still stuck. Guards push through crowds; guests step aside for them.
- **Hot spots:** places where you were seen in the last 45 s. A guard finishing a pause has a 30% chance to go back and check one within 12 m.
- **Chase:** a guard who sees you with suspicion over 65 shouts on the radio and runs after you at 2.3 m/s. A red "!" appears. They follow you while you stay in sight; once they lose you for 4 s they say so on the radio, go to the last place they saw you and search there. They do not know where you are when they cannot see you.
- **Backup:** when a chase starts, the nearest free guard within 15 m radios that they are covering the exit and moves between you and it (at most every 8 s).
- **Personalities:**

  | Guard | Trait | Effect |
  |---|---|---|
  | Officer Kim | Sharp-eyed | Sees 15% further, walks 8% slower |
  | Officer Vega | Quick | 15% faster, shorter pauses, sees 5% less far |
  | Officer Diaz | Easy-going | Pauses 70% longer, sees 8% less far |
  | Officer Novak | Veteran | 20% wider view, searches 3 points instead of 2 |

  The briefing lists the guards on duty and their traits.
- **React to events:**
  - **Power cut:** the nearest guard goes to check the power source.
  - **Distraction:** up to 2 nearby guards go to check it.
  - **Thrown coin:** the nearest guard within 9 m goes to check it.
  - **Theft:** 7 seconds after each treasure is stolen, a guard radios it in, and all guards then see 10% further.

### How they see
- **Vision cone:** 6.5 m (Museum), 6.8 m (Bank), 7.2 m (Palace), about 70 degrees wide, drawn on the floor.
- **Blocked by:** walls, pillars, statues and closed doors.
- **Power cut:** guards see only 60% as far.
- **Cones:** a tinted fill that fades towards its far end plus a crisp outline, drawn with normal blending so it reads on the bright floors. Guards: warm yellow (calm), orange (noticed you), red (alarmed). Cameras: red, orange while tracking you, deep red once suspicion passes 45.

### Security cameras
- High on the walls, sweeping back and forth, 8 m range in a narrow red cone.
- **Lock-on:** a camera that sees you do anything odd (or sees you while suspicion is over 25) stops sweeping and turns to follow you for 3 s, as far as its mount allows (about 55 degrees either side). Its tally light stays on and its cone turns amber, then red once suspicion passes 45.
- **Camera alarm:** a camera locked on to you while suspicion is 85 or more rings the alarm (bell, strobes, shake), counts as an alarm for stars and sends the nearest guard to your spot. Once every 15 s at most.
- **Lasers:** walking through a live beam trips them: the beams flicker, the alarm strobes flash, and you are caught. Moves that teleport you (respawn, sitting, hiding) never count as crossing a beam.
- **Alarm bells:** the strobes flash while any alarm or lockdown is on.
- Switch off during a power cut.

### Guard memory (the learning part)
After every game the guards remember, per level:
- which treasure you took first
- whether you cut the power before stealing anything
- which distractions you used
- which plants you hid behind
- where you were caught
- how many seconds you spent in each zone of the map (a heatmap)
- the last 60 "moments": each theft, power cut, distraction, hide, coin throw and catch, with the zone, how many targets were left and whether the power was on

Every level is split into 8 named zones (for example "west hall", "fuse box", "vault" in the Museum).

Next time you play that level, the game finds your strongest habit and one guard (the "hunter") counters it:

| Your habit | What the guards do |
|---|---|
| You always take the same treasure first | The hunter patrols around that treasure |
| You cut the power first | The hunter is posted near the power source |
| You keep using the same distraction | Only one guard checks each noise from then on |
| You keep getting caught in the same area | The hunter patrols that spot |
| You keep hiding behind the same plant | The hunter checks that plant on every patrol, and all guards spot hidden thieves from 2.6 m |
| You spend most of your time (30%+) in one zone, over 2+ heists | The hunter patrols that zone |

- **Always beatable:** only one guard changes, so there is always another way through.
- **Where you see it:**
  - "Guard intel" on the briefing screen
  - a radio line at the start
  - "Next time: ..." on the result screen
- **Reset:** the welcome screen has "Reset guard memory" and "Reset progress" links, so each tester can start fresh.

### Claude guard planner with RAG
- **Schedule:** every 20 s, and 1.5 s after each theft, power cut, distraction, hide or catch.
- **What the game sends to `/api/guard`:** level, time left, alert level, power state, the zone you are in, treasures left, what the guards saw recently ("running in the east hall"), your habits in plain sentences, the 3 past moments most like now (the RAG step), matching counter-tactics, and the guard and zone names.
- **Retrieval:** moments score +2 for the same zone, +1 for the same number of targets left and +1 for the same power state; the 3 best are sent, newest first on ties.
- **What comes back:** a zone for each guard and one radio line in character. Each guard then patrols a ring around its zone (unreachable points are dropped; chasing guards are left alone), and the line plays on the radio.
- **Fallback:** the game never waits. Calls are cut off after 2.5 s, and after 2 failures in a row the game stops asking and the local rules run alone. Opened from a file or in the Android/iOS apps there is no server, so local rules run from the start.
- **Shown to the player:** the result screen says how many times Claude re-planned the patrols, or that local rules ran the heist.

---

## 9. Scoring

| Part | Points |
|---|---|
| Gem, cash bag, Tiara, Necklace | 300 each |
| Access card, royal keys | 100 each |
| Crown, vault documents | 1000 |
| Royal Sceptre | 1500 |
| Each coin you still hold (14 per level; thrown coins do not count) | 25 |
| Each second left on the timer | 5 |
| No life lost | +500 |
| No alarm raised | +500 |
| Escaped with over 60 s left | +300 |
| Every coin collected | +250 |

**Stars (out of 3):** 1 for escaping, 1 for losing no lives, 1 for never raising an alarm.

**Disguises:** stars across all levels unlock outfits on the welcome screen: Black tie (start), Evening gown (3 stars), Ivory jacket (6), Golden mask (9). Picking one dresses the thief straight away.

**Achievements (9):** Ghost (no alarm), Untouchable (no life lost), Magpie (every coin), Quick hands (over 60 s left), Wallflower (hide 3 times in one heist), Sleight of hand (lure a guard with a coin), Outsmarted (win after the guards changed plans), Grand finale (beat the Palace Ball), Snoop (find all 3 secrets). New ones appear on the result screen; all 9 show on the welcome screen.

The result screen shows the score breakdown, times spotted, lives left and your previous best. Best score and stars are saved per level.

---

## 10. The maps

All three levels share the same hall shape: about 24 m wide and 18 m deep, with a vault alcove at the back and the exit in the middle of the front wall. You always start just inside the exit. The furniture, rooms and security change per level.

### Museum Gala
```
                 +-----------+
                 |   CROWN   |
                 |  ~~~~~~~  |   <- lasers
+--------[pad]---+=VAULT GATE=+----plaque-----+
|  [Fuse]   PILLAR  STAFF ONLY PILLAR    (cam)|
|  EMERALD                    plaque SAPPHIRE |
|plaque                                       |
|  bench              RUBY             bench  |
|           STATUE   bench   STATUE           |
|           PILLAR  [carpet] PILLAR           |
+--------------------[ EXIT ]-----------------+
```

### Bank Lobby
```
                 +-----------+
                 | DOCUMENTS |
                 |  ~~~~~~~  |   <- lasers
+(cam)-----------+           +-----------(cam)+
|        cash bag   tellers   cash bag        |
|  ====== TELLER COUNTER (staff behind) ===== |
|[Vending] PILLAR                PILLAR  [ATM]|
|                                 +---------+ |
|                                 |A  B  C  | |
|  [Manager desk   bench  bench   |SECURITY | |
|  + card, note]                  door CONSOLE| |
|           PILLAR  [carpet] PILLAR+---------+ |
+--------------------[ EXIT ]-----------------+
```

### Palace Ball
```
                 +-----------+
                 |  SCEPTRE  |
                 |  ~~~~~~~  |   <- lasers
+--------+-------+=TREASURY==+-------+--------+
| KING'S |III(cam) locked door  IV   |BREAKER |
| STUDY  door    ROYAL STAFF rope    door ROOM|
|[keys,  |                           |[Breaker]
| letter]|                           |        |
+--------+ PILLAR    dancers   PILLAR+--------+
|  TIARA      dancers     dancers    NECKLACE |
|seal I                               seal II |
|  bench                               bench  |
| [Champagne] PILLAR [carpet] PILLAR    (cam) |
+--------------------[ EXIT ]-----------------+
```

---

## 11. The people

| Who | Where | What they do |
|---|---|---|
| Visitors / customers / guests | All levels | Arrive through the front door, visit 2 to 5 things, then walk back out; a new guest arrives a few seconds later, so the room stays about as full. At each stop they look around with hands behind their back, check their phone, take a photo with the phone (flash), or chat with a guest standing nearby (facing each other, talking with their hands). They also sit on benches, feet on the floor and hands on their lap or holding a phone |
| Tour guide and 4 followers | Museum | Guide in a maroon staff blazer with a badge, guidebook in one hand, leads 6 stops and gestures to the group while explaining each (speech bubbles); followers cluster around |
| Child | Museum | Smaller, runs between exhibits |
| Conversations | All levels | Guests who stop near each other chat in turns: a speech bubble with a line from the level's pool (art and gossip at the Museum, mortgages and queues at the Bank, royalty and waltzing at the Palace), then a reply, while the listener nods. Pools are shuffled so no line repeats until all are used; at most 4 bubbles show at once. |
| Reactions | All levels | Power cut: guests look around and some say so. Theft: guests near the case turn to look. Alarm: nearby guests ask what is going on. A thrown coin: the nearest guest looks. Running past a guest gets a "Watch it!". |
| Cleaner | Museum, Bank | Grey uniform and cap, mops slowly along the front with a wet-floor sign |
| Waiter | Museum (1), Palace (2) | White jacket and black bow tie, a silver tray of 4 champagne flutes balanced level on the right palm; offers a guest a drink, who thanks them |
| Tellers | Bank | Stand behind the counter typing, glancing up now and then. They do not hide you. |
| Dancers | Palace | Three groups of 4: two couples in a waltz hold (one hand out to the partner's, the other on their shoulder), turning while the group drifts around the ballroom |
| Guards | All levels | Uniform jacket over a shirt, badge, cap, torch in hand, earpiece. Kim and Diaz stand at ease with hands behind their back when they pause. Each guard looks different: Kim navy with glasses, Vega charcoal with a red tie and a bun, Diaz olive and broad, Novak black with epaulettes, a cap band and a white beard |
| You | All levels | Your chosen disguise (black tie and a black eye mask to start), teal ring under your feet, glowing arrow above |

People push gently apart so they never overlap. Dancers and tellers hold their place and push others aside, except that dancers let the thief slip in among them.

---

## 12. Screens and interface

- **Loading screen:** "Setting up the heist...". If something fails, it shows the error message.
- **Welcome screen:**
  - title and short story
  - 4 rules
  - 3 level cards (number, name, difficulty or "Locked", best score, stars)
  - disguise picker (4 outfits, locked ones show the stars needed)
  - Play button
  - 8 achievement chips (gold when earned)
  - memory note ("The guards remember N past heists")
  - Settings, reset guard memory and reset progress links
- **Briefing screen:**
  - level and difficulty
  - story and numbered mission steps
  - blue tip box for the new mechanic
  - red "Guard intel" box when memory applies
  - the guards on duty and their traits
  - Start mission / Back to menu
- **In-game HUD (top panel):**
  - pause button
  - one icon per treasure (gem, crown, cash bag, documents, card, keys, tiara, necklace, sceptre), one per puzzle (keypad or lever) and an exit icon, which tick off when done
  - coin counter
  - timer (red under 30 s; "LOCK 32" during the bank lockdown)
  - 3 hearts
  - suspicion bar with an eye icon and a label (Calm, Hidden, Sneaking, In crowd, Dancing, Noticed, Suspicious, ALERT)
- **Radio bubble:**
  - **Who talks:** guards, the control room, or you.
  - **Timing:** each message shows for about 3.6 s, queued in order.
- **Clue card:** reading a clue pauses the game and opens a card in the centre: CLUE FOUND, the clue's name, its text in large type, what to do next, and a Got it button. Nothing moves until you close it.
- **Hint panel (bottom left):** a NEXT STEP label over the next step in larger text. Under it, a gold Notes line keeps everything you have learned for unsolved puzzles ("Notes: Vault keypad: 4 _ 7", "Breaker order: B, C, A") so it never disappears. It always shows the next step, including how many power cuts are left. For puzzles it says which clue to read next ("Read the painting plaques (1/3) under the paintings"), then what you learned ("Type the vault code on the vault keypad: 4 _ 7" or "Pull the breakers in order: B, C, A").
- **Keypad panel:** a light keypad in the centre with a dark display, white keys for digits 0 to 9, and gold CLEAR and EXIT. It closes when you walk away, are caught or pause.
- **ACTION button (bottom right, above RUN):** appears when you are next to something usable (including HIDE / LEAVE at plants).
- **RUN button:** toggles running; a stamina bar runs along its bottom (green, orange when out of breath).
- **THROW button (left of RUN):** shows coins held; dims while empty or cooling down.
- **Joystick:** appears only while you drag. A 120 px translucent circle with a gold knob; the knob turns blue when sneaking and pink when running.
- **Pop-up text in the centre:** big word plus a line of detail, shown for 2 to 5.5 s depending on its length, for example:
  - "Emerald! +300"
  - "Lights out! 12 seconds. Move!"
  - "Bang! Officer Kim heard it"
  - "Caught! Officer Vega saw you running. 2 lives left"
  - "Locked. You need the Access card"
  - "Wrong code! Officer Kim heard the buzzer"
  - "Lasers down! +150"
- **Red screen flash** when you are caught, with a short camera shake (a lighter one when a guard raises the alarm). The shake is off if the device asks for reduced motion.
- **Pause screen:** Resume, Restart level, Main menu, Settings.
- **Settings screen:** music volume, sound effects volume, mute, vibration on/off, graphics (Auto, High, Low). Saved on the device, along with the camera zoom.
- **Loading screen:** the gold OUTGUESS wordmark, a status line ("Setting up the heist...", then "Dressing the guests..." while the characters load) and a thin moving gold bar on ivory.
- **Transitions:** screens fade in over a softly blurred ivory veil and the card rises slightly; result stars pop in one after another.
- **Result screen:**
  - **Win:** stars, total score, best score line, breakdown table with bonuses in green, times spotted, lives left, new achievements, what the guards learned, the Claude planner status, Next level / Replay / Menu.
  - **Lose:** "Busted!", how many treasures you took, times spotted, new achievements, what the guards learned, the Claude planner status, Try again / Replay / Menu.

---

## 13. Graphics details

### Engine and look
- **Engine:** three.js 0.187.0, loaded from the jsDelivr CDN on the web and bundled inside the Android and iOS apps. One HTML file, no build step. Everything in the game is drawn in code; the only image files are the app icons.
- **Style:** stylised, toy-like low-poly 3D in a bright daytime luxury setting: cream and white walls, tall windows, sunlight on polished floors, glowing treasures, viewed from a raised camera behind the player.

### Lighting
- **Sun:** from above and to the side, intensity 1.5, with soft shadows from a 2048 x 2048 shadow map.
- **Camera fill light:** a soft warm light from the camera (0.45, no shadows) so people's fronts and faces read from the high view.
- **Hemisphere fill light:** intensity 0.95, sky and ground colours per level (warm for Museum and Palace, cool white for the Bank).
- **Reflections:** a built-in studio-style environment gives gold, steel, glass and floors soft reflections (strength 0.5).
- **Sunlight through windows:** each window throws a soft warm patch on the floor inside.
- **Light pools:** faint round glows on the floor under treasures and chandeliers.
- **Power cut:**
  - the hall dims to about 40% in about a second (daylight still comes through the windows)
  - a red emergency light flashes
  - chandeliers go out
  - the power LED turns red

### Colour and image processing
- **Tone mapping:** ACES filmic, exposure 0.92.
- **Bloom:** strength 0.4, radius 0.35, threshold 1.6, so sunlit white surfaces never bloom. Only emissive items glow: gems and treasures, lasers, exit sign, player arrow, LEDs, screens, chandelier bulbs, camera flashes.
- **Fog:** from 34 m to 80 m in each level's sky colour, so the grounds fade softly into the distance.

### Level themes
| | Museum Gala | Bank Lobby | Palace Ball |
|---|---|---|---|
| Floor | Pale cream marble with soft veins | Light grey-blue slate tiles | Black-cherry and cream checkerboard |
| Walls | Warm cream, sand wainscoting | Cool white, blue-grey wainscoting | Ivory, gold-sand wainscoting |
| Trim | Gold | Brushed steel | Gold |
| Carpet | Red runner | Navy runner | Purple runner by the exit |
| Sky | Pale blue | Pale steel blue | Pale lavender |
| Special props | Marble statues of robed figures with raised torches, landscapes, seascapes, portraits and still lifes, rope barrier | Teller counter with panelled front, brass foot rail, glass screens on steel posts and a monitor per window; manager desk with drawers, monitor, keyboard and banker's lamp; vending machine; ATM; security room with 3 glowing monitors; deposit-box walls in the vault; city-view and modern paintings | 5 two-tier gold chandeliers with candle bulbs and crystal drops, gold rings on pillars, study desk with lamp, crates in the breaker room, champagne tower, wooden treasury door, royal portraits |

### Materials and objects
- **Gold:** fully metallic with a faint warm glow. Used for frames, rails, trims, the Crown, keys, rope posts, trays, chandeliers and coins.
- **Glass cases:** a glass hood with slim trim-coloured corner posts and top rails over a velvet cushion, on a stone plinth with base and top mouldings and a name card on the front.
- **Pedestals:** stepped base, a drum with trim rings, a gilded capital and a velvet cushion.
- **Benches:** upholstered seat and padded backrest on a wood (Museum), steel (Bank) or gold-legged velvet (Palace) frame, with armrests.
- **Plants:** glazed pot with a rim and soil, a woody stem and a full crown of leaves.
- **Paintings:** drawn when the level loads (landscapes, seascapes with sailing boats, portraits, still lifes; city views and modern work in the Bank; royal portraits in the Palace) with brush texture, varnish and a vignette, in a moulded frame with corner rosettes and a linen slip, lit by a brass picture light. All paintings and case name cards share one texture sheet.
- **Treasures:**
  - **Display pieces:** each has a coloured halo and a light pool. Pieces in cases and on pedestals spin and bob gently.
  - **Gems:** faceted octahedrons in green, blue and red.
  - **Crown:** jewelled gold band with 8 points, two crossed arches over a velvet cap, an orb and a cross.
  - **Cash bags:** green sacks tied with a gold band, on metal tables.
  - **Vault documents:** a folder with a red ribbon.
  - **Access card:** a glowing blue card with a black stripe.
  - **Royal keys:** two gold keys.
  - **Tiara:** a silver arch with 5 lilac gems.
  - **Necklace:** a gold chain with a blue pendant.
  - **Royal Sceptre:** a tilted gold rod with a red orb.
- **Doors:**
  - **Security door (Bank):** steel, with a push handle and a card reader.
  - **Treasury door (Palace):** wood, with gilded ring pulls.
  - **Vault gate (Museum):** brushed steel with a spoked locking wheel and rows of studs.
  - **All:** raised panels on both faces, a trim band and a red lock light that turns green when unlocked. The door then slides away into the wall.
- **Lasers:** 5 thin red beams with a soft halo between two dark emitter columns with a glowing lens per beam.
- **Security cameras:** a wall bracket, a pan joint and a tilted white housing with a sun hood, lens and blinking red tally light.
- **Alarm bells:** a red bell with a strobe dome on each side of the vault; the strobes flash red and white while an alarm or lockdown is on. PIR motion sensors sit high in the back corners.
- **Power sources:**
  - **Fuse box / breaker:** grey electrical cabinet with a door, hinges, louvres, a handle, a yellow warning label and a conduit up to the cornice.
  - **Security console:** dark desk with 3 blue screens.
  - **Both:** an LED that is green normally and red during a power cut.
- **Distractions:**
  - **Vending machine:** red, with a "SNACKS" band, a lit window of labelled snack rows, a selection keypad with a display and a pick-up flap.
  - **ATM:** steel with a hood over a recessed screen, keypad, card slot, cash slot and an "ATM" sign.
  - **Champagne tower:** a round table under a floor-length cloth with a gold hem, and a 4-tier pyramid of 20 filled coupes.
  - **When used:** they shake.
- **Outer walls and windows:** the side and back walls have tall white-framed windows with mullions, sills and a cornice along the top. Windows skip spots where a painting or an inner wall meets the wall.
- **Grounds outside:** a lawn all round, a stone terrace, clipped hedges, 13 trees with rounded leafy crowns, lamp posts, a fountain in front and a red carpet with gold posts and ropes leading to the entrance. There is no black void beyond the walls.
- **Puzzle props:**
  - **Painting plaques (Museum):** brass plates under paintings.
  - **Sticky note (Bank), royal letter with a red wax seal (Palace):** lying on the desks.
  - **Markers:** a gold "?" bobs over every unread clue and a green "!" over a keypad or lever set once you know its code or order. They keep the same size on screen and show through walls, so clues can be found by looking.
- **Staff-only floors:** red diagonal stripes mark every staff-only area.
- **Power cut countdown:** the NEXT STEP panel counts the seconds down; 3 s before the power returns a warning flashes ("Power back in 3") with a beep each second.
  - **Keypad:** dark wall box with a green screen, brass keys and a red light that turns green.
  - **Levers:** grey wall plates with a brass handle and red knob, a gold label (A to C, I to IV) above, and a light that turns amber when pulled in the right order and green when the sequence is done.
- **Walls:** plaster above a panelled dado (raised panel frames every ~1.3 m), a chair rail and a dark skirting board.
- **Interior walls:** 1.6 m high so the camera can see over them, but they still block the guards' view. They have a skirting board and a rail.
- **Signs:** "THE CROWN", "VAULT" or "ROYAL TREASURY" on the back of each vault, and labels on the rope barriers.
- **Vault gate (Museum):** brushed steel with a locking wheel, opened by the keypad.

### Characters
- **Bodies:** rigged, skinned toy-style people from Kenney's Animated Characters Protagonists pack (CC0): big heads with painted faces. Four bodies: medium (most men), large (heavy and broad men), feminine (all women) and small (children). Credits are in `heist/assets/LICENSE.txt`.
  - **Faces and hair:** three painted heads from the pack's skins: short hair, short hair with a moustache (Officer Novak), and long hair with a fringe (women). Hair takes the person's hair colour; bald people get skin-coloured hair.
  - **Clothes:** painted on through a recolour map (`assets/skins.dat`, built by `tools/build-chars.mjs`): each texel names a colour slot (skin, top, sleeves, trousers, shoes, hair, shirt front, tie) and a shading amount. Dinner jackets get a white shirt-front V with a long tie or a bow tie in the tie colour; the waistline is straight.
  - **Extras on top:** skirts and gowns (which tilt over the lap when seated), eye masks (black or gold), glasses, caps with visors and badges, epaulettes, earpieces, berets and hair buns are small shapes fixed to the chest, hips and head bones, sized to each body and placed by its painted eyes. Torches, trays, flags and the mop are held in the hands.
  - **One draw call each:** one skinned mesh of about 1,600 to 1,800 triangles per person. Each person has their own colour palette, but all share one shader.
  - **Fallback:** if the model files can't load (opening `index.html` straight from disk, or offline before the first visit), people are built from rounded shapes instead: capsule torso, legs and arms, sphere head and hands. Everything else plays the same.
- **Variety:**
  - 6 skin tones, 12 shirt colours, 6 trouser colours, 6 hair colours
  - hairstyles: short, long, bun, bald, cap (long and bun use the female body)
  - body types: men are slim, average, heavy or broad-shouldered, women slim, average, curvy or heavy (average twice as likely), and guests vary in height by up to 8% either way. Heavy and broad men use the large body; each type also sets the width. You and the guards keep a fixed build: Kim average, Vega slim, Diaz heavy, Novak broad.
  - about 30% wear dresses (half of the dancers); 55% of the other guests wear dark suits
- **Animation (Kenney's idle, walk and run clips, cross-faded over 0.25 s and sped up or slowed to match the real speed):**
  - crouching is the pack's crouch clip layered on top of idle or walk at 70%, eased in and out, when sneaking or hiding
  - sitting on benches: thighs forward and shins down, set on the bones after the clip
  - dancers sway with both arms raised; the cleaner swings the mop while mopping in place
  - held arm poses on top of the clips: phone raised for a photo with a white flash, the guide's flag, the waiter's tray, both arms reaching forward while stealing, hands up when caught, guards raising the torch while investigating or searching
  - guards turn their heads while scanning
  - crowds start their clips at random points, so they don't move in step
- **Markers:**
  - **Player:** teal ring and glowing teal arrow; blinks after respawning.
  - **Guards:** "?" or "!" above their heads and vision cones on the floor.

### Effects
- **White ring:** where you tapped.
- **Gold sparkle:** when you pick up a coin.
- **Teal burst:** when you respawn.
- **Gold ring:** spreads out across the floor when a distraction goes off or a thrown coin lands.
- **Thrown coin:** spins along an arc to where it lands.
- **Exit pad:** pulses green once you have every treasure.

### Camera
- Follows the player from above and behind, smoothly, and looks slightly ahead.
- Wider angle and higher view in portrait (phones), narrower in landscape.
- **Zoom:** pinch, mouse wheel or + and - set the distance from 50% to 130%; it eases into place and is saved. Closer in, the camera lowers and looks more forward, and it may move further toward the edges of the hall.
- **Close-up:** while you steal, type on a keypad or stand caught with hands up, the camera eases in to 78% of your zoom, then back out.

### Fonts and UI style
- **Fonts:** Cormorant Garamond (an elegant serif) for titles, scores and the logo; Manrope (a clean sans) for everything else. Both from Google Fonts.
- **Panels:** light ivory glass: a white-to-cream gradient with blur behind, a thin gold border, rounded corners, a soft shadow and a small gold ornament line at the top of each card. Text is dark plum (#221c2e), headings in serif.
- **Buttons:** gold gradient with dark text and a deeper gold edge underneath; secondary buttons are white with a gold border. The RUN and THROW buttons and the joystick are white and translucent.
- **Accent colours:**

  | Colour | Use |
  |---|---|
  | Deep gold #9a7428 / light gold #e2c374 | Main accent (UI text and buttons); the brighter #ffd166 stays on in-world signs and icons |
  | Green #0fa77a | Safe, exit, bonuses |
  | Pink-red #ef476f | Hearts |
  | Red #ff3b5c | Alert |
  | Blue #4cc9f0 | Tips |

- **Icons:** all drawn as SVG inside the page.

### Sound
- **No sound files:** everything is made live with Web Audio, so nothing extra downloads.
- **Music:** one loop in A minor (chords A minor, F, C, G at 92 bpm) in layers: a soft pad and a piano line always; a bass line while you play; a hi-hat tick that rises with suspicion; a driving square-wave arpeggio and kick drum while a guard is chasing. Quieter on menus and pause, short stingers on win and loss.
- **Effects:** footsteps that sound different on checker, marble and slate floors (louder when running, quiet when sneaking), nearby guard footsteps, coin pickup, treasure chime (bigger for the vault), doors, power down and back up, bangs and crashes for distractions, rustle when hiding, throw and clink, alarm, camera beep, laser zap, caught buzzer, radio blips, button clicks, paper rustle when reading a clue, lever clunk, a two-tone buzzer for a wrong code or lever, and a rising chime when a puzzle is solved.
- **Ambience:** a soft crowd murmur and room tone under everything (smoothed noise with slow, shallow swells, so it never flutters), louder when guests are near you and quiet on menus. Each level adds its own small events every few seconds: clinking glasses at the Museum and the Palace, keyboard clicks at the Bank.
- **Mix:** a limiter on the master output stops stacked sounds from clipping. Volume sliders are squared so they feel even across their range (the defaults sound as before). One-off effects vary in pitch by up to a semitone so repeats don't sound robotic.
- **Rules:** sound starts on the first touch or key (browsers require this), pauses when the app is hidden, and each effect has a minimum gap so it never spams.

### Performance (for phones)
- **Pixel ratio:** capped at 1.75 (1 on Low quality).
- **Shadows:** one shadow-casting light. Each person casts one skinned shadow (none on Low quality).
- **Merged scenery:** at load, every static mesh sharing a material is merged into one, leaving 114 to 148 scenery meshes per level (the test fails above 150). Invisible tap targets are not drawn.
- **Quality setting:** Auto, High or Low. Low turns off bloom, renders at pixel ratio 1, and redraws the shadow map only when scenery changes (doors, thefts), with people casting none. Auto switches to Low after 4 s of frames slower than 24 ms.
- **Fixed-step simulation:** the game logic runs in steps of at most 34 ms, so slow phones play at the same speed (the clock and movement match at 10 and 60 fps). Character poses are worked out once per drawn frame, not once per step, which saves the most on slow phones.
- **Characters:** one skinned mesh per person plus a few small extras; all share one shader program. Level 3 has 26 people, about 45k triangles in total. The character files are about 0.45 MB and load once at start.
- **Pathfinding:** about 0.2 ms per path.
- **Animation level of detail:** people off screen are posed every 6th frame and people more than 18 m from the camera every 2nd, with the skipped time added on, so nobody falls behind. The player is always posed every frame.
- **People's shadows:** on High, only people within 12 m of the thief cast shadows.
- **Phones:** the pixel ratio is capped at 1.5 on touch screens under 500 px on their short side (1.75 elsewhere).
- **Menus and pause:** the scene is drawn at half the frame rate, to save battery.
- **Draw calls:** moving props made of many parts (crown, vault wheel, camera heads, trays, drawers) are baked into one mesh per material; all paintings and name cards share one texture sheet.

---

## 14. Saved data (in the browser)

| Key | What it holds |
|---|---|
| `heist.prog` | Highest unlocked level, best score and stars per level |
| `heist.mem2` | Guard memory per level: runs, first treasure, power-first count, distractions used, plants hidden behind, last 20 catch spots, seconds per zone, last 60 moments |
| `heist.settings` | Music and effects volume, mute, vibration, graphics quality, camera zoom, joystick mode, button size, left-handed layout |
| `heist.codes` | Discovered codes: the last 25 heists in which you found anything. Per heist: level, start time, result, and per puzzle its name, the clues read (with their words), what they reveal so far ("4 _ 7") and whether it was solved. Unsolved answers are never stored. |
| `heist.outfit` | Chosen disguise |
| `heist.achv` | Achievements earned |
| `heist.tut` | Set once the Museum tutorial is finished or skipped |

The address can open a level directly: `index.html?lvl=2` (menu), `?lvl=2&brief=1` (briefing), `?lvl=2&go=1` (straight into play). Locked levels cannot be opened this way.

---

## 15. Platforms

The game is one codebase (`heist/index.html`) shipped three ways.

| Platform | How players get it | Notes |
|---|---|---|
| Web (any phone or computer) | Open the Vercel link | Needs a connection on first load. |
| Installed web app | On the Vercel link, "Add to Home screen" (Android Chrome) or Share > "Add to Home Screen" (iPhone Safari) | Opens full screen with the Outguess icon. A service worker caches the game, three.js and the font, so it works offline after the first visit. Files: `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`. |
| Android app | APK built automatically by GitHub Actions on every push to main (download the `outguess-android` artifact), or from `heist-app/android` in Android Studio | Android 8.0 or newer. Everything is bundled (three.js, models, fonts), so it runs offline. Permissions: internet, vibration. Each build is installed and launched on an Android 14 emulator in CI (boot, background and back, Back button). |
| iOS app | Built from `heist-app/ios` in Xcode on a Mac. CI builds it for the iPhone simulator and launches it there. | iOS 16.4 or newer (needed for the way the game loads three.js). Everything is bundled. Haptics through the native plugin. |

- **App id (both stores):** `com.mesa.outguess`, name "Outguess".
- **Icon:** a gold gem under a teal watching eye on dark purple (#120d1c). The same colour fills the app splash screens and the status bar.
- **Native plugins:** App (pause when backgrounded; Android Back closes the open panel, pauses, or goes back a menu, and on the main menu sends the app to the background), Haptics (vibration on Android and iPhone), Preferences (every save is mirrored to native storage and restored if the web view's storage is cleared).
- **Screen:** stays on while playing where the platform allows it (Screen Wake Lock), released on pause and at the end of a level.
- **Wrapper:** Capacitor 9.2.0 shows the game in the phone's own web view. There is no separate app code; editing `heist/index.html` and syncing updates both apps. Build steps are in `heist-app/README.md`.

---

## 16. Status

| Part | Status |
|---|---|
| Levels 1 to 3 with unlocks, briefings, result screens | Built and tested headless (full playthrough of each level) |
| Visual check of all 3 levels in a browser | Done in headless Chrome (daylight look, windows, grounds, puzzle props, keypad panel) |
| Interaction from any side, E key | Built and tested headless (8 directions round every treasure) |
| Puzzles: clues, keypad, lever sequences | Built and tested headless (wrong attempt sends a guard, right one solves; each level won by the test bot) |
| Adaptive guard memory | Built and tested for all habits |
| Touch controls: fixed joystick, SNEAK, JUMP, contextual ACTION, layout settings | Built; tested headless and in a phone-sized browser (portrait 375 x 812, landscape 812 x 375, left-handed, large buttons). Not yet tried on a real phone. |
| Sitting, searching, kiosk, notebook, camera lock-on and alarm, jump detection | Built and tested headless on all 3 levels (`phase2` scenario) |
| Guest conversations and reactions | Built; checked in a browser |
| Android app | Built in CI (debug APK). Installed and launched on an Android 14 emulator: reaches the ready line and draws frames with no script errors, shows the welcome screen with bundled fonts, comes back after going to the home screen, stays running after Back. The emulator has no GPU (software rendering), so its frame rate says nothing about phones. Not yet tried on a real phone. |
| iOS app | Built in CI for the iPhone simulator (unsigned). Installed and launched on a simulated iPhone: reaches the ready line with no script errors and shows the welcome screen. Not yet signed or tried on a real iPhone (needs Xcode and an Apple ID). |
| Edge cases from the code review (two thumbs, joystick after a clue, shadows on Low) | Fixed and tested headless on all 3 levels (`edge` scenario) |
| Sneak, stamina, hiding, coin throw, caught pose | Built and tested headless |
| Guard personalities, search, backup, hot spots | Built |
| Settings, disguises, achievements, new visual style | Built; settings and disguise tested headless |
| Merged scenery and quality modes | Built and tested headless |
| Joystick, tap to walk, keyboard, haptics | Built and tested headless (walk, run, stop, wall slide, tap, keys) |
| Pause, ACTION button, no page scroll | Built |
| Light UI, loading screen, camera zoom and close-up, ambience | Built; screens, zoom and close-up checked in headless Chrome |
| Installable web app (offline) | Built, not yet tried on a phone |
| Android project | Built and synced; APK built by GitHub Actions (`.github/workflows/android.yml`) |
| iOS project | Built and synced; app not built yet (needs a Mac with Xcode) |
| Claude guard planner and RAG | Wired in and tested headless with a fake server (success, failures, timeouts). Live call needs the deployed key. The apps call the Vercel function once `APP_API` holds its address; the function accepts the apps' origins (CORS). |
| Interactive tutorial | Built: first Museum run, 6 steps in the hint panel (move, stay unseen, hide, steal, find the clue, use your notes), then the NEXT STEP panel takes over; Skip button; played through by hand |
| Sound and music | Built (procedural); code paths tested headless, not yet heard on a device |
| Tested on a real phone | Not yet |
| Deployed on Vercel | Not yet |
