# Task queue (lead → worker)

Status marks: `[ ]` todo · `[~]` in progress · `[x]` done · `[?]` blocked (question in UPDATES.md).
Take the first `[ ]` task. Stop at a **STOP** line and wait for the lead. **Read `handoff/BRIEF.md` first.**

## History (done — don't redo)
- T1 [x] mechanic options (`docs/design/mechanic-proposal.md`) → owner rejected "cut/counter a force".
- T2 [x] job weapon attacks (`docs/design/job-attacks.md`) → owner rejected 2-step weapon mini-games.
- Direction [x] `docs/design/game-direction.md` — **the plan below builds this. Read it before T3.**

## Ground rules for this plan
- Core round = `main`'s fast FBD-only round (≈ 20–30 s). No action buttons, no aiming mini-games.
- **Retired:** the `?lab` battle beats (`js/core/beats.js`, `js/data/beats-stage1.js`, `js/ui/screens/outcome.js`,
  the `g.lab` branches in `js/core/game.js` / `js/ui/screens/question.js`). Don't extend them and don't delete them
  (a cleanup task comes later). `js/stage/` + puppets stay: they are reused for short clips in a later milestone.
- Classroom room settings today: `mode: "sync"` (whole class, teacher drives) or `"self"` (self-paced) —
  `server/rooms.js`; scoring `server/game.js` (`scoreAnswer`, `buildBattle`); hearts/cards/class shield
  `server/tactics.js` (setting `cards`). Every existing setting must keep working exactly as now.
- Mistake codes (`MISS_N`, `N_VERTICAL`, …) from `js/data/mistakes.js` / `js/core/adaptive.js` are the
  "concepts" for mastery. Bank topics: `flat, rope, incline, multi, decompose`.
- Commits: the owner is committing a clean baseline first. If `git status` is clean when you start a task,
  commit it locally when done (`T<n>: <title>`); otherwise don't, and say so.

---

## Milestone A — Story & in-world questions

## T3 [ ] Storyboard + question pass (doc only, size M)
Write `docs/design/storyboard.md` (Thai for player text, English for notes):
1. Per stage 1–5: opener (2–4 Thai lines), then one row per bank question of that stage
   (`js/data/questions.js` — read-only in this task): `id` · what the monster does · FBD subject ·
   **win line** (right FBD: dodge/counter, ≤ 1 Thai line) · **lose line** (wrong FBD: funny named hit,
   ≤ 1 Thai line) · new `t` text **only if** the current one doesn't show the monster causing the situation.
   Keep the physics exactly: same numbers, angles, surface, answer key. If a question can't fit the story,
   propose a replacement with the same `topic`/`k`, and mark it `REPLACE`.
2. Stage end lines (monster beaten / monster escapes with the shard) and the finale (3 endings in `js/data/story.js`).
3. Changes you propose to `js/data/story.js` (quote old → new).
4. Transfer table: each mistake code that a stage teaches → the later question ids that test it in a different
   scene (e.g. slick ground: s1 goo → s2 oil → s3 ice). Flag codes with fewer than 2 later questions.
- No code changes. The owner/advisor review this doc while you do T4–T6.

---

## Milestone B — Classroom Party mode + 🐺 Lone Wolf

## T4 [ ] Party rules on the server (size M)
- New room setting `team: "solo" | "party"` (only used when `mode === "sync"`). Default `"solo"` = today, unchanged.
- New `server/party.js`, pure functions, all numbers as constants at the top:
  - **Parties:** 2–5 players, formed in the lobby (create with a name / join / 🐺 Lone Wolf). Anyone not in a party
    at game start = Lone Wolf. Teacher can move a player. Joining mid-game = Lone Wolf.
  - **Party HP:** `PARTY_HP_PER_MEMBER = 3` (Lone Wolf: own pool of 3). Each wrong member costs 1 HP after the
    battle. At 0 the party is "downed": its damage ×0.5 until the next stage, then HP refills. Nobody is eliminated.
  - **Job effects** (only inside a party, only when that member's FBD passed):
    🛡️ Knight blocks the HP loss + streak break of 1 wrong teammate (one per knight);
    ✨ Priest heals party HP +1 (cap = max);
    🔮 Mage on a 2+ right streak → whole party damage ×1.15 next question;
    ⚔️ Warrior / 🏹 Archer keep their current personal bonuses (no new rule).
  - **Fairness:** Lone Wolf damage ×1.2 + 1 free miss-shield per stage (works like a knight on themselves)
    + ultimate charge ×1.25 when `cards` is on. Party of 2 → damage ×1.10, party of 3 → ×1.05.
  - **Rankings:** the individual leaderboard stays 1v1 (everyone, Lone Wolves included). New party board =
    **average** score per member. Lone Wolves are not on the party board.
- Hook into `server/game.js` with small calls (e.g. `party.apply(room, results)`); the `"solo"` path is untouched.
- Tests (`server/test.js`): create/join/leave/Lone Wolf, each job effect, downed state, refill per stage, average
  ranking, bots can be put in parties, all existing tests still pass.
- **Balance test:** simulate ≥ 200 questions with bots of equal skill (2 full parties of mixed jobs, 2 parties of 2,
  4 Lone Wolves). Mean score of Lone Wolves vs party members must be within ±10 %. Put the numbers in the update.

## T5 [ ] Party lobby UI (size M)
- Teacher setup (`classroom/js/setup.js`): when "whole class" is chosen, a toggle `⚔️ แข่งเดี่ยว` / `🛡️ ปาร์ตี้`.
- Phone lobby (`classroom/js/lobby.js` / `play.html`), after the character/job screen: `สร้างปาร์ตี้` (name),
  list of parties to join (members + jobs, "ยังขาด 🛡️✨" hint), `🐺 ฉายเดี่ยว`. Can leave/switch until start.
- Projector lobby (`classroom/host.html`): one column per party + a 🐺 column; tap a player → move to a party.
- Check: `npm start`, host + 2 phone tabs + bots (⚙️ → 🤖), phones at 390 px with no horizontal scroll.

## T6 [ ] Party mode during the game (size M)
- Projector: party HP bars; one callout per effect each question (`🛡️ <knight> กันให้ <name>`, `✨ ฮีล +1`,
  `🔮 คอมโบ ×1.15`, `🐺` badge on Lone Wolves); at rank time the party board next to the individual Top 10.
- Phone: own party HP, and "who saved you" in the reveal.
- End screen + CSV (`server/game.js` `csv`): party name column, Lone Wolf flag.
- Check: a full game with bots in 2 parties + 2 Lone Wolves to the end screen; a `"solo"` game looks exactly as before.

**STOP** — the owner tries party mode and reviews `docs/design/storyboard.md`.

---

## Milestone C — Apply the storyboard

## T7 [ ] Apply the approved storyboard (size M) — copy the approved text exactly
- `js/data/questions.js` (allowed in this task): replace `t` where the doc says; add `win` and `lose` (Thai, 1 line)
  to every question; apply approved `REPLACE` rows. Never change ids, numbers or answer keys of kept questions.
- `js/data/story.js`: the approved changes.
- Show `win`/`lose` after answers lock: single-player reveal (`js/ui/screens/reveal.js`), classroom projector reveal
  and phone reveal. Send them to phones only at reveal time (not in `publicQuestion`).
- Tests: a check that every question has non-empty `win`/`lose`; everything else still passes.

---

## Milestone D — Proof of real skill (advisor point 5)

## T8 [ ] Answer telemetry (size S)
- `js/ui/fbd-board.js`: count edits (arrow placed / moved / removed) and the time to the first touch; include both in
  the submitted state.
- Single-player: push one entry per answer to `g.log`:
  `{ n, qid, stage, topic, codes:[mistake codes], acc, ok, ms, edits }` (`ok` = passed by `js/core/grading.js`).
  Saved with the run like the rest of `g`.
- Classroom: the phone sends `edits` + `firstMs` with the answer; the server keeps the same log per player (`p.log`)
  in both `sync` and `self` modes.

## T9 [ ] Mastery rules + transfer (size M)
- New `js/core/mastery.js` (`DH.Mastery`), pure. Load it in the browser pages and in `server/shared.js` the same way
  the other `DH` files are loaded.
- `DH.Mastery.levels(log)` → per topic and per mistake code: `"mastered" | "improving" | "unstable" | "unseen"`.
  - 🟢 mastered: the latest **2** attempts on it are right **and** come from 2 different questions
    (latest **3** if it was attempted ≥ 5 times).
  - 🟡 improving: it was wrong before, and the latest attempt is right on a **different** question than the miss.
  - 🔴 unstable: everything else (incl. 1 right in 10, or right once then the same mistake again).
  - Code-level "attempt" = a question where that code was possible (use `adaptive.js`'s relevance rules).
- Transfer: after a miss with code X, `js/core/adaptive.js` prefers a later question where X is possible and the
  question id differs (never repeat the same question in a run). Applies in single-player and classroom `self` mode;
  classroom `sync` keeps the teacher's order.
- Tests (`tests/mastery.test.js`, add it to `npm test`): hand-written logs for every tier, incl. "1 right of 10 = 🔴"
  and "right twice on the same question ≠ 🟢".

## T10 [ ] Learning curve on the end screens (size M)
- Single-player summary (`js/ui/screens/summary.js`): add above the mistakes block (remove nothing — the advisor
  likes this screen):
  - Inline SVG line chart `กราฟพัฒนาการ`: x = answer #, y = rolling accuracy (window 3), a green/red dot per answer.
  - Topic row with tier badges: `พื้นราบ · แรงตึงเชือก · พื้นเอียง · วัตถุซ้อน · แตกแรง` (🔴🟡🟢, grey = unseen).
  - Cross-run trend: keep the last 10 finished runs (per-topic accuracy + tier) in `localStorage` `dh_history`;
    show "ครั้งก่อน → ครั้งนี้" per topic.
- Classroom: projector summary (`classroom/js/host/summary.js`) = class grid (students × topics, tier colours) +
  class curve; phone summary = the student's own chart + tiers; CSV adds one tier column per topic + avg `ms`, avg `edits`.
- Check: phone 390 px, projector 1280×720, single-player from `file://`.

**STOP** — the owner and the advisor review the end screens. The lead then writes Milestone E
(2–3 s battle clips from `js/stage/` after each answer: right FBD → dodge/counter with the job's VFX, wrong → the
monster's trap hits).
