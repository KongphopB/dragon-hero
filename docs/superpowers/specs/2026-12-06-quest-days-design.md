# Quest days for the classroom — design (2026-12-06)

Owner-approved direction: "B + C" from the 2026-12-06 planning chat. Owner writes Thai; players see Thai;
this doc, code and comments are English.

## Intent and why
A teacher opens the class game **at the end of a lesson** and wants the game to match **what was just taught**.
Today the classroom always walks all five monsters (slime → goblin → fenrir → orc → dragon) whatever pack is
chosen, and the server picks questions adaptively, so the teacher can't say "today is inclined planes".

New model, in the owner's words:
- **One in-game day = one quest.** The teacher chooses **how many days** this lesson plays, and **which quest
  each day is**, in order.
- **A quest is a short journey of several scenes** that follow each other ("push the cart, meet things on the
  way, until you reach the destination"). Each scene is a real situation with its own question(s).
- **A day may have no monster at all.** Fighting is just one kind of scene. Bosses are not required; a teacher
  never has to reach the dragon.
- The story frame is simply "the guild party takes quests, day after day", so **we can keep adding quests
  forever**, and with them, questions. The question bank must be big enough that teachers rarely write their own.

Success: at the end of a lesson the teacher picks e.g. "2 days: the cart delivery, then the shop sign", the class
plays ~8–10 minutes of story scenes whose questions are exactly the forces just taught, and next lesson the
board shows "Day 3" with those two quests ticked.

## Goals
1. Room setup gets a **day planner**: number of days (1–N) and one quest per day, picked from a quest library
   grouped by topic, in the teacher's order, with a time estimate.
2. A **quest** = ordered **scenes**. Scene kinds: **work** (no monster: push / pull / hang / lift an object,
   progress bar instead of HP) and **fight** (a monster or minion, HP as today). A boss fight is a fight scene.
3. **Day flow on the teacher screen and phones:** morning at the guild (quest giver's line) → scenes in order →
   arrival / outcome line → "🌙 end of day N" → next day or the lesson summary.
4. **Class progress per class name** in the teacher's browser: current day number and quests already done
   (✓ on the board). No login.
5. **First content batch:** ~12 quests (2–3 per topic × 5 topics), 3–4 scenes each, ≈ 50–70 new story-bound
   questions. Claude drafts story + questions; **the owner checks the physics of every question**; Gemini makes
   scene/object art.
6. The old flow (pick a pack, walk all 5 monsters) **keeps working unchanged** when no quest day is chosen.

## Non-goals (this round)
- A teacher **quest editor** (write your own quest, order scenes, pick backgrounds). Next round, after we learn
  which quests play well. Teacher question packs (the existing editor) stay as they are.
- Self-paced mode (`server/selfpaced.js`) and single-player (`index.html`) do not get quest days yet.
- Server-side storage, accounts, or sharing progress between teachers' devices.
- New monsters, new jobs or card rules.

## Anti-goals (a failure even if it "works")
- Breaking the current classroom flow before the advisor demo (~2026-12-07): no change ships that alters the
  default room.
- Hinting right/wrong before submit; an object pushing or pulling itself; a scene whose drawn object isn't the
  thing the story acts on.
- A day longer than the end of a lesson allows (target 3–5 min per day).
- Teachers forced to write questions to get a usable lesson.

## Constraints (from the project)
- Single-player must still run from `file://`: data files are classic scripts on `window.DH`, no `import`/`fetch`.
- `js/data/questions.js` is shared with `server/` (`server/shared.js` FILES list). The owner asked for a bigger
  bank, so adding questions is in scope; a **new data file** must be added to that FILES list to reach the server.
- Teacher-screen effects: animate `translate`/`scale`, never `transform` on `#hgWorld` / `.scene-stage`.
- Run `python tools/stamp.py` after js/css changes; `npm test` prints `all passed` ×3.
- Roles: Claude does dev (data model, server, setup logic, tests, question drafts); Gemini does design tasks
  (`(design)` in `handoff/TASKS.md`): scene look, object/prop art, day transition visuals, board/planner polish.

## Approaches considered
| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | Teacher picks 1–3 zones (monsters) for today | Quick, but only monster fights, no story; doesn't match "a day may have no monster" | rejected |
| B | Pick a zone, then quests from its board, then the zone boss (single-player style) | Story-rich, but the boss is forced and the zone fixes the topic | merged |
| C | The teacher's own pack decides order and monsters | Full control, but teachers must author every day | merged |
| **B+C** | **Library of multi-scene quests; teacher picks days and the quest for each day, in order** | Story + control without authoring; needs a content pipeline and a new quest-day flow | **chosen by the owner** |

## Design (what the owner decided, and my calls)

### Data: `js/data/quest-days.js` (new, classic script, `window.DH.QUEST_DAYS`)  *(my call: name/shape)*
```js
DH.QUEST_DAYS = {
  topics: [ { id: "flat", label: "พื้นราบ & แรงเสียดทาน" }, { id: "rope", ... }, { id: "multi", ... },
            { id: "incline", ... }, { id: "resolve", label: "แตกแรง cos/sin" } ],   // same 5 topics as packs
  quests: [
    { id: "d_veg_cart", topic: "flat", icon: "🥬", title: "ส่งเกวียนผักเข้าเมือง", who: "uncle_goat",
      bg: "slime",                       // which zone background family
      open: "…giver's morning line…", win: "…arrival line…", fail: "…if the class falls short…",
      scenes: [
        { kind: "work",  ob: "veg_cart", line: "เข็นเกวียนออกจากฟาร์ม", q: ["dq_cart_push_flat"] },
        { kind: "work",  ob: "veg_cart", line: "ล้อติดแอ่งเมือก ต้องลากด้วยเชือก", q: ["dq_cart_rope_pull"] },
        { kind: "fight", mon: "slime", mini: true, line: "สไลม์โผล่มาขวางทาง", q: ["dq_slime_block_1", "dq_slime_block_2"] },
        { kind: "work",  ob: "veg_cart", line: "เข็นขึ้นเนินหน้าประตูเมือง", q: ["dq_cart_up_ramp"] }
      ] },
    …
  ]
};
```
- `q` lists question ids asked **in order** (teacher-controlled order lives at the day level; inside a quest the
  author's order is the story order). A scene may list spares; the server asks `ask` of them (default all).
- A boss is a fight scene with `boss: true` (uses the existing boss monster/HP rules).
- Questions live in the bank with new ids (prefix `dq_`), each tagged with its `topic` and `stage` so packs,
  mastery and the old flow still see them. *(my call: keep one bank so `grading`, `mastery`, CSV export, and the
  phone board work unchanged.)*

### Room setup (`classroom/js/setup.js`)
- A new first choice: **"เล่นแบบเควสรายวัน"** vs the current **"ไล่ครบทุกเขต"** (default stays the current one
  until the owner switches it after testing).
- Day planner: number of days stepper (1–5, *my call*), one slot per day; tapping a slot opens the quest library
  filtered by topic; quests already done by this class show ✓ (still pickable). Time estimate per day and total.
- The planner sends `settings.days = [questId, …]` to the server; packs/length are hidden in this mode
  (*my call*: the quest defines the questions; pace and card options still apply).

### Server (`server/game.js`, new helper `server/days.js`)  *(my call: structure)*
- Generalise the stage walk: today `g.stageIdx` indexes `DH.STAGES`. Build instead a flat **step list** for the
  game: classic mode = the 5 stages as today; quest mode = for each day, its scenes. Each step carries
  `{ day, questId, sceneIdx, kind, monster-or-object, questionIds }`.
- `initStage` becomes `initStep`: a **work** step builds a target with `work: true` and a progress bar
  (same maths as single-player `buildQuest`: hp = count × baseDmg × factor; "damage" = work points); a fight step
  builds the monster as today.
- `startQuestion` in quest mode takes the **next id from the scene's list** instead of `Adaptive.pick`.
- New phases: `DAY_START` (morning card + giver line) and `DAY_END` (arrival/outcome + "end of day N");
  `MON_DEFEAT`/`MON_ESCAPE` become generic "scene done" between scenes. A work scene that isn't finished in its
  questions is **"partly done"** (story continues, smaller reward line), never a game over. *(my call)*
- Quest mode never ends in `DEFEAT`; after the last day → `FINAL` → `SUMMARY` as today.
- `hostView` / `playerView` expose `day`, `dayTotal`, `quest` (title, icon, giver), `scene` (idx, total, kind,
  line), and for work steps the object id instead of a monster.

### Teacher screen and phones
- Work scene: the object (prop sprite) on stage, a progress bar labelled "แต้มงาน", hits push the object
  forward instead of slashing; ultimates play **only in fight scenes** *(my call; owner agreed)*.
- Day transitions: a morning card and a night card (design task for Gemini).
- Phones: the same own-hero-vs-target view; a work scene shows the object instead of a monster.

### Class progress  *(owner agreed: browser per class name)*
- `localStorage` key per class name (the setup "ชื่อห้อง" field): `{ day: 7, done: ["d_veg_cart", …] }`.
  Updated when the game reaches `SUMMARY`. Empty class name → no progress kept (day starts at 1).
- The teacher can reset a class's progress in setup.

### Content pipeline (first batch)
1. Claude drafts quests (story beats + scenes) and their questions into `quest-days.js` / the bank, marked
   `draft: true`.
2. The owner checks each question's physics on a preview page (*my call*: reuse the setup "ดูตัวอย่างโจทย์"
   peek, filtered to drafts) and clears `draft`. Draft questions never reach a real room.
3. Gemini gets `(design)` tasks for missing object art (props) and scene polish.

### Rewards  *(my call)*
- Single-player quest rewards (card / heart / draft) are not used in quest days. Classroom keeps its own rule:
  tactic-card drafts after a won fight scene, as after a monster today.

### Work-scene retries and hints  *(owner decided 2026-12-06; replaces "partly done" for single answers)*
In a **work** scene a student must keep trying until the answer is right:
| Wrong try | Phone shows (after submit only) | Pay for this question |
|---|---|---|
| 1st | "ยังไม่ถูก ลองเช็คดูเองอีกที" (no hint: check it yourself first) | 75% |
| 2nd | a hint: the `tip` of the first mistake code (`DH.MISTAKE_META`) | 50% |
| 3rd | a clearer hint: that mistake's `label` | 25% |
| 4th | let go: "ไปดูเฉลยพร้อมเพื่อนนะ" | 0 |
- Hints come from what the grader found in **this submitted answer**, and never give the answer: no angle, no
  direction value, no full force list.
- Time up = let go as well. The class never waits for one student.
- The scene can still end "partly done" (work points not full); the story goes on.
- Mastery and the CSV export use the **first** try, plus the number of tries. *(my call: keeps "mastery vs fluke"
  honest.)*

### Fight scenes  *(owner: "same as now")*
One answer per question, exactly today's classroom tactic rules (`server/tactics.js`):
- A slow or wrong answer deals less damage, so the monster may survive the scene.
- A student below half right is hit and loses heart(s), unless a shield, fortress or knight guards them.
- Hearts never heal by themselves, only by a heal card or the priest's ultimate.
- At 0 hearts a student is exhausted (half damage). There is no game over.
- *(my calls)* Hearts carry across every day of one lesson. A new lesson starts with full hearts, because students may
  change devices and an exhausted start feels bad. The owner may later want injuries to carry across lessons with
  a "hospital" item in the shop.

## Phase 2: quest pay, hint cards and the shop  *(owner decided 2026-12-06; after quest days ship)*
- **Pay.** Each quest pays coins per question (*my call*: 10 coins a question, so a 3-question quest pays 30 at most).
  - A work question pays 100 / 75 / 50 / 25 / 0% by the number of wrong tries (table above).
  - A fight question pays 100% when fully right, 75% when half right or more, and 0 below half. *(my call)*
  - Pay is shown at the reveal and summed on the `DAY_END` card ("ค่าจ้างวันนี้"), never before a submit.
- **Wallet.** Kept on the student's own device (localStorage, like the character). It is credited once per room
  and day, so a reconnect can't pay twice. Losing a device loses the coins; that's accepted, because coins only
  buy cosmetics and hints.
- **Hint cards.** Bought in the shop and usable **any time during a question, before submitting**. A hint card
  costs no pay.
  - Its hints come from the **question itself, never from the student's arrows**, so it can't tell right from
    wrong before a submit.
  - The hints get clearer with each card: 1st card "วัตถุนี้มีแรงทั้งหมด N แรง", 2nd card the force names
    ("มีแรง W, N และ T"), 3rd card the topic's principle tip. A card never gives directions or angles.
  - Hint cards work in work scenes and fight scenes alike. *(my call)*
  - Price: below the pay a hint saves, but not so cheap that every question gets one; tune in play tests.
- **Shop.** On the phone, before a game and on the summary: cosmetics (the avatar catalog with prices) and hint
  cards. Achievement unlocks (`js/core/unlocks.js`) stay as they are. The look is a design task.
- Phase 2 gets its own plan once quest days are live.

## Left to the builder (implementation plan decides)
- Exact phase names and the view fields' shapes; how the step list is stored on `g`.
- How party mode and tactic cards behave per scene (keep current rules per question; cards still drafted after
  a fight scene only, unless tests show otherwise).
- Time estimates per scene type; the max number of days (start at 5).
- Tests: server tests for a 2-day quest game (order of questions, work scene progress, DAY_START/DAY_END,
  never DEFEAT), a data check that every `dq_` id exists and every scene has ≥ 1 question, and that classic mode
  is unchanged.

## Order of work (proposed)
1. Data model + 2 sample quests (one with no monster) + server step list + tests (dev, Claude).
2. Setup day planner + class progress (dev, Claude).
3. Teacher/phone views for work scenes and day cards (dev wiring by Claude, look by Gemini).
4. First content batch (~12 quests) with the owner's physics check.
5. Live test on Render; then switch the default to quest days if the owner likes it.
