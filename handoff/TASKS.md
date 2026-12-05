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

## T56 [x] (design) Meteor: let the fall be seen (size XS)
Lead check of T55 on the live site (2026-12-05): every ultimate works and is removed when done. The meteor rock,
trail and impact look great, but the fall starts far outside the 640×480 world (`hgMeteorDrop` 0%:
`translate(-430px, -340px)`, times `--mon-fx-s` ≈ 1.4 → ~600px left and ~470px up), and `#hgWorld` clips it.
With the ease-in curve the rock is inside the picture only from ~0.33s to 0.46s: students see a flash, not a fall.
Fix in `classroom/css/host-game.css` (`.hg-fx .meteor-mover`, `@keyframes hgMeteorDrop`, shadow timing):
1. Start the rock inside the world, top-left: about `translate(-230px, -200px)` before scale, so its start point is
   on screen for a monster at the usual place (x ≈ 450, y ≈ 270 world px).
2. Fall in ~0.65s with a gentler curve (e.g. `cubic-bezier(0.45, 0, 0.9, 0.6)`), so the rock is visible ≥ 0.45s.
   Fade-in in the first 6%.
3. Shift the impact (flash, rings, chunks, shake, pop) to match the new landing time: in `battle.js`
   `playMeteor()` the `later(450, …)` and the CSS delays `0.44s / 0.50s` move to the new landing (~0.62s); the
   remove timer moves by the same amount. Shadow grows over the same 0.65s.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.

## T57 [x] (design) A real fireball for the meteor (size M)
Owner (2026-12-05) after T56: "the fireball still isn't pretty, it should look like these". References (open them):
`docs/art/refs/fireball-1-trail.png`, `fireball-2-sphere.png`, `fireball-3-comet.png`.
What they have and ours lacks (ours = one flat radial-gradient circle + a smooth cone trail):
- a **white-yellow hot core** inside a **sphere wrapped in moving flame tongues** (orange → yellow, ragged edges);
- a **comet tail of many flame wisps** streaming back, getting thinner and redder, ending in **dark smoke**;
- **embers/sparks** flying off the tail; a soft **orange glow** lighting the air around it;
- everything flickers (never a static shape).
Build it as a **particle fireball on a `<canvas>`** inside the meteor element (2D canvas, `globalCompositeOperation =
"lighter"` for fire, normal blend for smoke), driven by `requestAnimationFrame` for the meteor's life only:
1. Core: 2–3 stacked radial gradients (white → yellow → orange) with a slight pulse; a ring of 20–30 short-lived flame
   particles hugging the sphere edge (they drift backward along the fall direction and shrink).
2. Tail: ~120–200 particles spawned at the core each frame-ish, moving opposite to the fall direction with spread,
   colour by age (white/yellow → orange → deep red → grey smoke, alpha fading), size shrinking; smoke particles
   larger and darker at the end of the tail (normal blend, alpha ≤ 0.35).
3. Embers: 10–20 tiny bright dots that fly off the tail with a little gravity.
4. Keep the existing path and timing from T56 (on-screen start, 0.68s fall, landing at ~0.62s, impact flash/rings/
   chunks unchanged), the canvas just replaces `.meteor-rock` + `.meteor-trail`. Size from `--mon-fx-s`.
5. Impact: when it lands, burst 40–60 fire particles outward from the impact point on the same canvas
   (in addition to the current rings/chunks), fading in ~0.5s.
6. Stop the rAF loop and remove the canvas with the element (≤ 1.72s as now); `leave()` / `clearFx()` must also stop it.
   With `prefers-reduced-motion`, draw a single still frame instead of particles.
- Performance: one canvas, ≤ 300 live particles, no per-frame DOM changes; must run smoothly on a school laptop.
- Teacher screen only (`classroom/js/host/battle.js` `playMeteor()`, CSS in `classroom/css/host-game.css`).
- Test: a string check that `playMeteor` creates a `canvas` and that the loop is cancelled (`cancelAnimationFrame`).
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.

## T58 [x] (design) Meteor from the owner's fireball picture (size S) — WAIT until `assets/fx/meteor_head.png` exists
Lead check of T57 on the live site (2026-12-05): the canvas runs and cleans up, and the impact looks good, but in
flight the fireball reads as a **pale-yellow laser beam**: the additive tail saturates to white, there is no
orange/red, and no round fireball is visible at the head. The owner chose to make the fireball as a picture with
Gemini (`docs/art/fx-requests.md`): `assets/fx/meteor_head.png` (round fireball, required) and maybe
`assets/fx/meteor_comet.png` (head + tail). **Both are on a pure black background, not transparent.**
(You may open these two pictures; the "never open assets/" rule is for the huge generated sprite files.)
Fix in `classroom/js/host/battle.js` `playMeteor()` (keep T56/T57 path, timing, impact, cleanup):
1. Preload the picture(s) once when `battle.js` loads (`new Image()`); if a picture is missing or not loaded yet,
   fall back to the T57 canvas fireball, so nothing breaks.
2. Draw the head picture on the meteor canvas at the fireball position with `globalCompositeOperation = "lighter"`
   (black disappears), size about 2.2 × the current core radius, slowly rotating (≈ 1 turn/s) and flickering
   (scale ±6%, alpha 0.9–1 each frame). With `meteor_comet.png`, draw it instead, rotated to the fall direction
   (its tail points upper-left at ~40°), head anchored on the fireball position.
3. Keep particles only as **extras**, much fewer and darker, so they never wash out to white: tail wisps ≤ 60 live,
   alpha ≤ 0.35, colours orange→red only (no white); smoke and embers as in T57. The picture is the star.
4. Impact unchanged (burst, rings, chunks, flash, pop).
5. Add the picture path(s) to whatever list `tools/stamp.py` / tests check for missing files, if there is one.
- Test: a string check that `playMeteor` uses `meteor_head` and keeps the fallback.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.
