# Task queue (lead → design worker)

Status marks: `[ ]` todo · `[~]` in progress · `[x]` done · `[?]` blocked (question in UPDATES.md).
Take the first `[ ]` task. Stop at a **STOP** line and wait for the lead. **Read `handoff/BRIEF.md` first.**

## History (done — don't redo)
- T1–T55 are done. Old queues: `handoff/archive/TASKS-2026-11.md` (T1–T36.1) and
  `handoff/archive/TASKS-2026-12.md` (T36.2–T55). Read them only if a task points you there.
  T18 (clips in the game) is parked there until the owner asks for it.
- Owner's idea picks and rules: `docs/ideas/picks-2026-11-30.md`. New story: `docs/story/guild-story-draft.md`.
- Rejected designs and old mocks live in `docs/archive/` — don't build from them.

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
- Commits: if `git status` is clean when you start a task, commit it locally when done (`T<n>: <title>`);
  otherwise don't, and say so.
- Who does what (owner rule 2026-12-05): tasks here are **design** work for Antigravity (look and motion).
  Dev work (logic, server, bugs) is done by the lead and does not appear in this queue.

---

# Open tasks

(none yet — the lead adds the next `(design)` task here, with a **STOP** line after it)
