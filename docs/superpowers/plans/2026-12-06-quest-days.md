# Quest Days Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the classroom (sync mode), the teacher plans a lesson as N in-game days, one multi-scene quest per day; the server plays those scenes in order (work scenes with no monster, fight scenes), with a morning and an end-of-day card per day, and the teacher's browser remembers each class's day count.

**Architecture:** Quest data lives in a new classic-script data file; pure helpers (flatten days into steps, progress, time estimate) in a new `js/core` file loaded by pages, tests and the server. The server's stage walk (`g.stageIdx` over `DH.STAGES`) becomes a walk over `g.steps`; classic mode builds its steps from `DH.STAGES` so it behaves exactly as today. Two new phases (`DAY_START`, `DAY_END`) plus `SCENE_DONE` carry the day frame to the teacher screen and phones.

**Tech Stack:** Vanilla JS on `window.DH` (classic `<script>`), Node server with hand-written WebSocket (`server/`), tests: `npm test` (`server/test.js`, `tests/lab.test.js`, `tests/mastery.test.js`).

**Spec:** `docs/superpowers/specs/2026-12-06-quest-days-design.md`

**Spec changes 2026-12-06:** work-scene retries with hints, fight-scene rules stay as they are today, and Phase 2
(pay / hint cards / shop) were added to the spec. Task 3 carries the retries.

**Out of this plan (follow-ups):** Phase 2 of the spec (quest pay, wallet, hint cards, shop: its own plan once quest days are live); more quests with **new** `dq_` questions and the owner's draft-review preview (its own plan, needs the owner's physics check); quests can be added to `js/data/quest-days.js` at any time; the teacher quest editor; self-paced mode and single-player.

## Global Constraints
- Single-player must still run from `file://`: data and helpers are classic scripts on `window.DH`; no `import`/`fetch` of local files.
- New shared files must be added to `FILES` in `server/shared.js` to reach the server.
- `js/data/questions.js` is shared with the server; this plan adds **no** questions (sample quests reuse existing ids).
- Classic mode ("ไล่ครบทุกเขต") stays the default and must behave exactly as today (existing `gameTest`, `tacticsTest`, `partyTest`, `packsTest` keep passing unchanged).
- Quest days are sync mode only; `settings.days` is ignored when `mode === "self"`.
- Never hint right/wrong before submit (`publicQuestion` stays the only question sent during `QUESTION`).
- Teacher screen: never animate `transform` on `#hgWorld` / `.scene-stage`.
- Ultimates and the meteor play only in fight scenes.
- Players see Thai; code, comments and test labels are English.
- After any js/css change: `python tools/stamp.py`; `npm test` must print `all passed` for each of the 3 suites.
- Topic ids are the bank's own: `flat`, `rope`, `multi`, `incline`, `decompose` (the spec's "resolve" = `decompose`).
- Ask the owner before every commit and push (project rule); each "Commit" step below means "commit after the owner's OK".

## Review Focus
1. A day list with an unknown, draft, or duplicated quest id, or more than 5 days → the server drops bad ids, caps at 5, and falls back to classic mode if nothing valid is left (Task 2 test).
2. A work scene the class doesn't finish within its questions → story goes on (`SCENE_DONE` partial), never `MON_ESCAPE`/`DEFEAT`, and no boss bonus HP (Task 3 test).
3. Teacher reconnects / students join mid-day → `hostView`/`playerView` still carry `day` and `scene` in every phase of quest mode (Task 3 test checks a view in each phase).
4. Empty class name → no progress is read or written; a class name with Thai text works as a key (Task 5 test).
5. A quest whose last scene is a won fight → tactic drafts still happen (`MON_DEFEAT`) and the next press goes to `DAY_END`, not the next quest's first scene (Task 3 test).

---

### Task 1: Quest data and pure helpers

**Files:**
- Create: `js/data/quest-days.js` (`DH.QUEST_DAYS`)
- Create: `js/core/quest-days.js` (`DH.QuestDays`)
- Modify: `server/shared.js` (`FILES`: add both after `js/data/questions.js`)
- Modify: `classroom/host.html`, `classroom/play.html` (script tags after `js/data/questions.js`)
- Test: `tests/lab.test.js` (new suite "Quest days data")

**Interfaces:**
- Produces:
  - `DH.QUEST_DAYS = { topics: [{ id, label }], quests: [Quest] }` where
    `Quest = { id, topic, icon, title, who, bg, open, win, fail, draft?, scenes: [Scene] }`,
    `Scene = { kind: "work"|"fight", line, q: [questionId], ob?: propId (work), mon?: monsterId (fight), mini?: bool, boss?: bool }`,
    `bg` = a monster id of `DH.STAGES` (`slime|goblin|fenrir|orc|dragon`) choosing the background and `baseDmg`.
  - `DH.QuestDays.quest(id) -> Quest|null`
  - `DH.QuestDays.cleanDays(ids, questions) -> string[]` — keeps ids of existing, non-draft quests whose every question exists in `questions` and is not `draft`; drops duplicates; max 5.
  - `DH.QuestDays.steps(dayIds) -> Step[]`, `Step = { day: 1-based index in this lesson, questId, sceneIdx, sceneTotal, kind, ob, mon, mini, boss, bg, line, qids }`
  - `DH.QuestDays.estimateSecs(dayIds, secsPerQuestion) -> number` = Σ questions × `secsPerQuestion` + 25 s per scene + 20 s per day.
  - `DH.QuestDays.recordProgress(prev, dayIds) -> { day, done }` — `prev` may be null (`{ day: 0, done: [] }`); `day += dayIds.length`; `done` = union keeping first-seen order.

- [ ] **Step 1: Write the failing tests** in `tests/lab.test.js`, suite `"Quest days data"` loading `js/data/questions.js`, `js/data/stages.js`, `js/data/quest-days.js`, `js/core/quest-days.js`:
  - every quest: `topic` in `topics`, `bg` is a `DH.STAGES` monster id, ≥ 1 scene, every scene has `q.length >= 1`, every id in `q` exists in `DH.QUESTIONS`; work scenes have `ob`, fight scenes have `mon`.
  - `quest("d_shop_sign").scenes.every(s => s.kind === "work")` (a day with no monster).
  - `cleanDays(["d_veg_cart","nope","d_veg_cart","d_shop_sign"], DH.QUESTIONS)` deep-equals `["d_veg_cart","d_shop_sign"]`; 7 valid ids → length 5; a quest marked `draft: true` (inject a copy into `DH.QUEST_DAYS.quests` inside the test, then remove it) is dropped.
  - `steps(["d_veg_cart","d_shop_sign"])`: length = 3 + 3, `[0].day === 1`, `[3].day === 2`, `[3].sceneIdx === 0`, `[2].kind === "fight"`, `[0].qids` deep-equals the quest's first scene `q`.
  - `recordProgress(null, ["a","b"])` → `{ day: 2, done: ["a","b"] }`; `recordProgress({ day: 2, done: ["a"] }, ["a","c"])` → `{ day: 4, done: ["a","c"] }`.
  - `estimateSecs(["d_shop_sign"], 30)` === 3×30 + 3×25 + 20.
- [ ] **Step 2: Run** `node tests/lab.test.js` — expected: the new suite crashes (file missing).
- [ ] **Step 3: Write `js/data/quest-days.js`** with the 5 topics (labels from `DH.TOPIC_LABELS`) and a full first library built **only from questions already in the bank** (all 56 are physics-checked, so no owner review is needed for this library):
  - the two hand-written samples (also the test fixtures):
    - `d_veg_cart` (topic `flat`, bg `slime`, who `uncle_goat`, icon 🥬, title "ส่งเกวียนผักเข้าเมือง"): work `veg_cart` "เข็นเกวียนออกจากฟาร์ม" `[s1_cart_dirt_push]` → work `veg_cart` "ล้อติดแอ่งเมือก ต้องลากออกมา" `[s1_cart_goo_pull]` → fight `slime` mini "ลูกสไลม์โผล่มาขวางทาง" `[s1_flat_rest, s1_flat_slide_stop]`.
    - `d_shop_sign` (topic `rope`, bg `slime`, who `mew`, icon 🪧, title "ป้ายร้านเบี้ยวหน้ากิลด์"): three work scenes on `shop_sign`: `[s1_sign_1rope]`, `[s1_sign_2rope_sym]`, `[s1_hang_2_sym]`.
  - every other quest in `js/data/zones.js` (13 more) becomes a quest day: same giver, icon, title, `open`/`win`/`fail`; one scene per question of its `pool` (work → `ob`, hunt → fight `mon` or the zone monster, `mini: true`), each scene with its own short Thai `line` that walks the story forward; `topic` = the most common topic of its questions; `bg` = its zone.
  - one boss day per zone (5): fight scenes with `boss: true` on the zone monster, questions from that zone's `boss.pool` in order, 2 per scene.
  - more quests that cover topics the zone quests miss, built from bank questions no quest uses yet, so every topic (`flat`, `rope`, `multi`, `incline`, `decompose`) has **at least 3** quests.
  - Thai lines in each giver's voice (reuse the tone of `js/data/zones.js`); no line hints at an answer.
  - Add to the Step 1 tests: at least 20 quests; every topic has ≥ 3 quests; no quest id repeats; at least 5 quests have no fight scene.
- [ ] **Step 4: Write `js/core/quest-days.js`** with the helpers above (classic IIFE on `window.DH`, like `js/core/adaptive.js`).
- [ ] **Step 5: Wire the files:** `server/shared.js` FILES, `classroom/host.html` and `classroom/play.html` script tags; run `python tools/stamp.py`.
- [ ] **Step 6: Run** `npm test` — expected: `all passed` ×3.
- [ ] **Step 7: Commit** "Quest days: data, helpers and the first quest library".

### Task 2: Room settings accept a day plan

**Files:**
- Modify: `server/rooms.js` (`cleanSettings`, and the `host:settings` merge keeps `days`/`dayStart`)
- Modify: `server/game.js` (`packQuestions` drops drafts; export it)
- Test: `server/test.js` (new `questDaysTest()` called from `main()` after `packsTest`)

**Interfaces:**
- Consumes: `DH.QuestDays.cleanDays` (Task 1).
- Produces: `room.settings.days: string[]` (possibly empty) and `room.settings.dayStart: integer 1..999` (default 1). Quest mode ⇔ `settings.mode === "sync" && settings.days.length > 0`.

- [ ] **Step 1: Write the failing test** `questDaysTest()` part 1: create a room with `{ mode: "sync", days: ["d_shop_sign", "bogus", "d_shop_sign"], dayStart: 7 }` → the `room` message has `settings.days` deep-equal `["d_shop_sign"]` and `settings.dayStart === 7`; a second room with `{ mode: "self", days: ["d_shop_sign"] }` has `settings.days.length === 0`; a third with `dayStart: -3` has `dayStart === 1`.
- [ ] **Step 2: Run** `node server/test.js` — expected FAIL on those checks.
- [ ] **Step 3: Implement** in `server/game.js`: `packQuestions(room)` drops questions with `draft: true` (export it; test with a fake room whose `customPack.questions` holds one draft and one normal question → length 1). In `cleanSettings`: `days = mode === "sync" ? DH.QuestDays.cleanDays(Array.isArray(s.days) ? s.days.map(String) : [], DH.QUESTIONS) : []`; `dayStart = clamp(round(Number(s.dayStart) || 1), 1, 999)`. `rooms.js` gets `DH` the same way `game.js` does (`require("./shared")`).
- [ ] **Step 4: Run** `npm test` — expected `all passed` ×3.
- [ ] **Step 5: Commit** "Quest days: room settings carry the day plan".

### Task 3: Server plays quest days

**Files:**
- Modify: `server/game.js` (`newGame`, `initStage` → `initStep`, `start`, `startQuestion`, `afterBattle`, `next`, `nextStage`, `buildBattle`, `monsterView`, `hostView`, `playerView`; export `HP_FACTOR` unchanged)
- Test: `server/test.js` (`questDaysTest()` part 2)

**Interfaces:**
- Consumes: `room.settings.days`, `dayStart` (Task 2); `DH.QuestDays.steps`, `quest` (Task 1).
- Produces (view fields the clients in Task 4 rely on):
  - `v.day = { n, of, no, quest: { id, icon, title, who, open, win, fail }, scene: { idx, total, kind, line }, result }` on every quest-mode view; `no = dayStart + n - 1`; `result` (`"win"` | `"partial"`) only in `DAY_END`.
  - `v.sceneResult` (`"done"` | `"partial"`) in `SCENE_DONE`.
  - `monsterView` adds `work`, `ob`, `mini` (and `look` when set). For work targets `id = "task"`, `sprite = ""` (clients resolve `DH.PROP_SPRITES[ob]`).
  - New phases: `DAY_START`, `DAY_END`, `SCENE_DONE`.
  - Work-scene retries: each answer entry gets `tries` (wrong submits before the final one) and `first` (the first
    try's `res`). The phone view during `QUESTION` carries `retry = { tries, text }` after a wrong submit in a work
    scene. Phase 2 reads `tries` to compute pay.

Behaviour (classic mode untouched — build `g.steps` from `DH.STAGES` there and keep every branch below behind `g.quest`):
- `newGame`: `g.quest = days.length > 0`; `g.steps = DH.QuestDays.steps(days)`; `perStage = steps.map(s => s.qids.length)`; `g.dayResults = []` (per day: scenes cleared / total).
- `initStep`: target HP = `count × baseDmg(bg stage) × HP_FACTOR × mult × paceAdj × n` (same formula as `initStage`); work → `{ id: "task", work: true, ob, name: quest.title, subtitle: icon + " " + line, bg: stage bg }`; fight → monster from `DH.STAGES` by `mon` when it is a stage monster, `mini: !boss`, `isBoss: !!boss`.
- `start`: quest mode → `DAY_START` (not `INTRO`). `next`: `DAY_START` → `encounter`.
- `startQuestion`: quest mode asks `step.qids[g.qInStage]` in order (no `Adaptive.pick`); `usedQids`, `qNum`, timers as today.
- `afterBattle` (quest mode): scene ends when `hp <= 0` or `qInStage >= count`. Won fight → `MON_DEFEAT` (drafts as today, `stageClearHeal` as today). Otherwise → `SCENE_DONE` with `sceneResult` = `"done"` if `hp <= 0` else `"partial"`; except when it is the day's last scene → `DAY_END`. Never `MON_ESCAPE`, `DEFEAT`, `VICTORY`; `bossBonusHp` stays 0.
- `next` from `MON_DEFEAT` / `SCENE_DONE` (quest mode): day's last scene → `DAY_END`, else next step + `encounter`. From `DAY_END`: more steps → next step + `DAY_START`, else `rank` + `FINAL`.
- `DAY_END.result` = `"win"` if every scene of that day ended with `hp <= 0`, else `"partial"`.
- `buildBattle`: when `g.monster.work`, `ults = []` and `meteor = 0`.
- **Work-scene retries** (spec "Work-scene retries and hints"), in `answer()` before the answer is stored, next to the
  existing `T.wantsRetry` branch. When `g.monster.work` and the answer is not fully right (`res.acc < 0.999`) and the
  student has fewer than 3 earlier wrong tries on this question:
  - count the try in `g.tries` (a per-question `Map` of player id to count) and keep the first `res`;
  - don't store the answer; send the phone its view with `retry`:
    - after the 1st wrong try: `"ยังไม่ถูก ลองเช็คดูเองอีกที"`;
    - after the 2nd: `DH.MISTAKE_META[res.codes[0]].tip`;
    - after the 3rd: `DH.MISTAKE_META[res.codes[0]].label`;
    - when there's no code, fall back to the 1st-try text.
  - The 4th wrong try is stored like any answer: the student is let go and waits for the reveal.
  - Time up works as today.
  - Fight scenes never retry (only the existing retry card).
  - The stored answer gets `tries` and `first`. Mastery, the CSV and the class stats use `first`; damage and work
    points use the final answer.

- [ ] **Step 1: Write the failing test** `questDaysTest()` part 2: room `{ mode: "sync", length: "short", days: ["d_shop_sign", "d_veg_cart"], dayStart: 3, opts: { autoNext: false } }`, 3 bots at speed 0.05 plus one real student answering with the key (reuse `keyPlace` pattern from `gameTest`). Drive `host:next` until `SUMMARY` and assert:
  - first game phase is `DAY_START` with `day.n === 1`, `day.of === 2`, `day.no === 3`, `day.quest.id === "d_shop_sign"`, `monster.work === true`, `monster.ob === "shop_sign"`;
  - the question ids seen in `QUESTION` equal, in order, `s1_sign_1rope, s1_sign_2rope_sym, s1_hang_2_sym, s1_cart_dirt_push, s1_cart_goo_pull, s1_flat_rest, s1_flat_slide_stop`;
  - phases never include `INTRO`, `MON_ESCAPE`, `DEFEAT`, `VICTORY`; `DAY_END` appears exactly twice; if `MON_DEFEAT` appears for the slime scene, the phase right after it is `DAY_END` (otherwise `DAY_END` follows that scene's `BATTLE` directly);
  - every `BATTLE` view during day 1 has `battle.ults.length === 0` and `!battle.meteor`;
  - every view from `DAY_START` to `FINAL` has `day` set and `day.scene.total === 3`;
  - a phone view in `DAY_START` also carries `day` and `monster.work`;
  - retries: in a work scene the real student first sends an empty answer → a phone view with
    `retry.text === "ยังไม่ถูก ลองเช็คดูเองอีกที"` and no `answered` message; a 2nd empty answer → `retry.text`
    is a `MISTAKE_META` tip; then the key → `answered`, and the reveal's entry for that student has `tries === 2`;
    in the fight scene a wrong answer is stored at once (no `retry`);
  - partial work scene: in a second short room with `days: ["d_shop_sign"]` where nobody answers, the phases after each `BATTLE` are `SCENE_DONE` (`sceneResult === "partial"`), then `DAY_END` with `day.result === "partial"`, then `FINAL`.
- [ ] **Step 2: Run** `node server/test.js` — expected FAIL (first phase is `INTRO`).
- [ ] **Step 3: Implement** the behaviour above in `server/game.js`.
- [ ] **Step 4: Run** `npm test` — expected `all passed` ×3, existing classic tests unchanged.
- [ ] **Step 5: Commit** "Quest days: the server plays days and scenes".

### Task 4: Teacher screen and phones show days and work scenes

**Files:**
- Create: `classroom/js/host/days.js` (scenes `DAY_START`, `DAY_END`, `SCENE_DONE`; script tag in `classroom/host.html` after `host/story.js`)
- Modify: `classroom/js/host/story.js` (`ENCOUNTER` caption: in quest mode show `day.scene.line` and "งาน" wording for work targets; `monsterHtml` resolves `DH.PROP_SPRITES[m.ob]` when `m.work`)
- Modify: `classroom/js/play/game.js` (`SCREENS.DAY_START`, `DAY_END`, `SCENE_DONE`; `ENCOUNTER` wording for work), `classroom/js/play/scene.js` (`monster()` resolves the prop sprite for work)
- Test: `tests/lab.test.js` (string checks, suite "Quest days screens")

**Interfaces:**
- Consumes: view fields from Task 3.
- Produces: nothing new for later tasks.

Copy (Thai, fixed by this plan):
- `DAY_START` teacher: big card "☀️ วันที่ {no}" + quest icon/title + giver line `"{open}"` (speaker from `DH.NPCS[who]`) + "ฉาก {idx+1}/{total}"; phone: "☀️ วันที่ {no} · {title}" + "ดูเรื่องบนจอหน้าห้อง".
- `SCENE_DONE`: done → "✅ ผ่านฉากนี้แล้ว!" ; partial → "😅 ทำได้บางส่วน ไปต่อกันเถอะ" + `day.scene.line` of the next scene is not shown (no spoilers).
- `DAY_END`: "🌙 จบวันที่ {no}" + `win` or `fail` line + (more days) "พรุ่งนี้มีเควสใหม่รออยู่" / (last day) "จบคาบนี้แล้ว".
- Work target HP label: "แต้มงาน" instead of "HP"; phone `rankCard` keeps "ดาเมจสะสม" (score is unchanged).
- Phone `QUESTION` with `retry`: keep the student's arrows on the board, show `retry.text` in a box above the
  send button ("💡" before a hint, none before the 1st-try text), and let them send again.

- [ ] **Step 1: Write the failing tests** (string checks on file text, like the T59 checks): `days.js` registers `DH.HostGame.scene("DAY_START"`, `"DAY_END"`, `"SCENE_DONE"`; `play/game.js` has `DAY_START:`, `DAY_END:`, `SCENE_DONE:`; both `story.js` and `play/scene.js` contain `PROP_SPRITES[`; `host.html` loads `host/days.js`.
- [ ] **Step 2: Run** `node tests/lab.test.js` — expected FAIL.
- [ ] **Step 3: Implement** the scenes and wording (layout uses existing caption/card classes; the polished look is Task 6's design task).
- [ ] **Step 4: Run** `python tools/stamp.py` and `npm test` — expected `all passed` ×3.
- [ ] **Step 5: Commit** "Quest days: teacher screen and phones show days and work scenes".

### Task 5: Setup day planner and class progress

**Files:**
- Modify: `classroom/js/setup.js` (play style choice, day planner, quest library sheet, sends `days`/`dayStart`)
- Modify: `classroom/js/host/summary.js` (write progress on `SUMMARY` enter)
- Create: `classroom/js/progress.js` (`DH.ClassProgress`; script tag in `classroom/host.html` before `setup.js`)
- Test: `tests/lab.test.js` (suite "Class progress")

**Interfaces:**
- Consumes: `DH.QUEST_DAYS`, `DH.QuestDays.estimateSecs`, `recordProgress` (Task 1).
- Produces: `DH.ClassProgress.get(cls) -> { day, done }|null`, `DH.ClassProgress.save(cls, days) -> { day, done }|null`, `DH.ClassProgress.reset(cls)`. Storage key `"dh_class_progress"`, value `{ [cls]: { day, done } }`. Empty/whitespace `cls` → `get` returns null and `save` does nothing.

Setup behaviour:
- New choice above the pack list: "📅 เควสรายวัน" / "🗺️ ไล่ครบทุกเขต" (default stays "ไล่ครบทุกเขต", saved in the setup's existing `localStorage` like `mode`).
- Quest-day view hides pack + length; shows a days stepper 1–5 and one slot per day ("วันที่ {dayStart+i}"); a slot opens a sheet listing quests grouped by `DH.QUEST_DAYS.topics`, each with icon, title, topic, scene count, "⚔️ มีมอน" / "🛠️ ไม่มีมอน", ✓ if in `ClassProgress.get(cls).done`. Time estimate = `estimateSecs(days, avgAnswerSecs)` with the same per-question time the classic `minutes()` uses.
- Create button disabled until every slot has a quest. Sends `settings.days` and `settings.dayStart = (progress ? progress.day : 0) + 1`.
- "เริ่มนับวันใหม่" link resets progress for the typed class name (confirm dialog).
- `summary.js`: on `SUMMARY` enter, if `settings.days.length` → `DH.ClassProgress.save(settings.cls, settings.days)` once per game.

- [ ] **Step 1: Write the failing tests** (suite "Class progress", a fake `localStorage` object in the vm context): `save("ม.4/2", ["d_veg_cart"])` then `get("ม.4/2")` → `{ day: 1, done: ["d_veg_cart"] }`; a second `save` with `["d_shop_sign"]` → `day: 2`; `get("  ")` null and `save("", […])` leaves storage untouched; `reset("ม.4/2")` → `get` null. String checks: `setup.js` contains `days:` in the settings it sends and `ClassProgress.get(`; `summary.js` contains `ClassProgress.save(`.
- [ ] **Step 2: Run** `node tests/lab.test.js` — expected FAIL.
- [ ] **Step 3: Implement** `progress.js`, the setup planner and the summary hook.
- [ ] **Step 4: Run** `python tools/stamp.py` and `npm test` — expected `all passed` ×3.
- [ ] **Step 5: Commit** "Quest days: day planner in room setup and class progress".

### Task 6: Design hand-off and live check

**Files:**
- Modify: `handoff/TASKS.md` (append T61 `(design)`)

- [ ] **Step 1: Write T61 (design)** "Quest days look": the morning / end-of-day cards on the teacher screen (big, readable from the back of a classroom, use `translate`/`scale` only), the work-scene hit (heroes push/pull the object, the object slides a little and a progress bar labelled "แต้มงาน" fills, no slash on an object), the setup day planner and quest sheet polish, and phone day cards. Verify = `npm test` once + `python tools/stamp.py`, no browser; STOP — the lead pushes with the owner's OK and checks on the live site.
- [ ] **Step 2: With the owner's OK, push** `wip/guild-update`, wait for the new `?v=` stamp on `classroom/host.html`, and on the live site: create a room in quest-day mode with 2 days (`d_shop_sign`, `d_veg_cart`) and class name "ทดสอบ", join one student, play through to `SUMMARY`; check the day cards, that day 1 has no monster and no ultimate, the fight scene on day 2, and that a new setup for "ทดสอบ" shows "วันที่ 3" and ✓ on both quests. Report with screenshots.
- [ ] **Step 3: Commit** the TASKS.md change (with the owner's OK).
