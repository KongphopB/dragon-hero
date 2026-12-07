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

## T63 [x] (dev, owner asked 2026-12-07) Hero faces and hairstyles as separate pieces (size L) — do this before T61
The owner wants players to pick a face (ชาย / หญิง) first and then a hairstyle on top, so new hairstyles and
clothes can be mixed. This is dev work the owner chose to give you as a try-out.
- **Design (why, what):** `docs/superpowers/specs/2026-12-07-hero-face-hair-design.md`.
- **Plan (do exactly this, Tasks 1–4 in order, tests first):** `docs/superpowers/plans/2026-12-07-hero-face-hair.md`.
  Its "Review Focus" lists the cases the lead will check first; each has a named test in the plan.
- Files: `tools/heroes/build_heroes.py` + `test_build_heroes.py`, `art/heroes/heroes.json`,
  `js/data/avatar-catalog.js`, `js/ui/avatar.js`, `js/ui/creator.js`, `server/rooms.js`, `tests/lab.test.js`,
  `server/test.js`, `docs/art/hero-requests.md`, `ARCHITECTURE.md`.
- Regenerate sprites with `python tools/heroes/build_heroes.py --preview`. **Never open** `js/data/hero-sprites.js`
  (generated) or anything under `assets/` / `art/` pictures.
- Verify: `python -m unittest tools/heroes/test_build_heroes.py` (OK), then once at the end `npm test`
  (`all passed` ×3) and `python tools/stamp.py`. Skip the plan's browser-check step: the lead does it.
- One local commit for the whole task (`T63: Hero faces and hairstyles`) under the usual rule (only if `git status`
  was clean when you started). In the update, list every place you did something different from the plan and why.
- **STOP** after this task: the lead checks it in the browser and the owner plays it.

## T62 [x] (design) Game profile picture / icon (size S) — do this before T61
The owner wants a profile picture for the game: one square image that stands for *Dragon Hero: FBD Quest*
(used as the site icon, the phone home-screen icon and the link preview when a teacher shares the URL).
1. **Art:** pixel art in the game's own style (same palette and chunky pixels as the heroes and monsters in the
   game). Subject: a young hero facing a dragon, with a hint of physics (e.g. a glowing force arrow, like the FBD
   arrows players draw). It must still read at 32×32: one clear silhouette, high contrast, no small text.
   Optional wide version with the title "Dragon Hero" for the link preview.
2. **Files** (new folder `assets/brand/`): `icon-1024.png` (master), `icon-512.png`, `icon-180.png`
   (apple-touch-icon), `icon-32.png` (favicon), and if you made it, `share-1200x630.png`.
3. **Wire it** in the `<head>` of `index.html`, `classroom/index.html`, `classroom/host.html`,
   `classroom/play.html`: `<link rel="icon" type="image/png" href="…icon-32.png">`,
   `<link rel="apple-touch-icon" href="…icon-180.png">`, and `og:title` / `og:image` (the share image, else
   `icon-512.png`). Use relative paths (single-player runs from `file://`). Head tags only, no other changes.
- Don't change logic, server files or `js/data/questions.js`.
- Test: a string check in `tests/lab.test.js` that those 4 pages link `assets/brand/icon-32.png`.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the owner looks at the picture first; the lead pushes with the owner's OK.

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

## T59 [x] (design) Ultimates for warrior, archer, knight and priest that read as ultimates (size M)
Lead check of the T55 ultimates on the live site (2026-12-05, teacher screen at 1280×720, one hero of each job,
frames frozen at the times below; the cut-in banner is good for every job, keep it as is):
- **Warrior** (fine, polish only): ghosts + X slash work. At ~0.45 s the `war-x-flash` (260 px, screen blend) plus
  the hit flash turn the whole monster into one orange blob, and the two X blades are thin next to it.
- **Archer** (weakest): only 2–7 thin pale-green arrows are on screen at any moment (each lives 0.27 s), the hit
  rings are small and pale, and the hero never draws a bow. It doesn't feel like an ultimate.
- **Knight**: (a) the hex dome is placed from `partyFx()` at the party's start spot, but the knight dashes to the
  monster at the same moment, so the dome shields empty ground. It also sticks out past the world's left edge
  (left −21 px) and covers the name tag. (b) The slam `kni-pillar` (92×290 px, white-blue gradient) reads as a pale
  flat rectangle, like a glass, and hides most of the monster.
- **Priest**: the gold `pri-pillar` covers the hero completely (hero invisible) and sticks out past the left edge
  (−18 px). At ~0.55 s the pillar + `pri-beam` + `pri-beam-flash` wash the whole scene yellow; the monster nearly
  disappears and the beam on it is a flat wide column. The hearts are tiny (20 px / 14 px).

Fix in `classroom/js/host/battle.js` `playUltFx()` and the T55 block in `classroom/css/host-game.css`
(keep the timing: impact at ~0.42 s after the fx starts, cleanup at 1.18 s, `clearFx()` removes everything):
1. **Readability rule for all four:** the hero and the monster stay visible the whole time. A bright flash may
   cover the monster for at most ~0.12 s; no full-scene wash. Everything stays inside the 640×480 world
   (nothing past an edge), and name tags are not covered.
2. **Warrior:** make the X blades thicker and sharper (bright white core, orange edge), shrink the flash so the
   monster's outline still shows through it, and add a short white "slash line" afterglow that fades by 0.8 s.
3. **Archer:** a real volley: the hero does a bow-draw pose (a short pull-back + recoil on the hero, use
   `translate`/`scale`, never `transform` on `#hgWorld` / `.scene-stage`), then 2–3 waves of ~10 arrows each
   (≈ 24–30 total) falling on the monster, thicker shafts with a glowing green-gold trail, so 8+ arrows are visible
   at once at the peak. Finish with one bigger green-gold burst on the monster at the impact time.
4. **Knight:** the shield must cover the knight. Either the dome follows the hero (position it from the hero's box
   each moment, or put it inside the hero element so it moves with the dash), or the knight raises the dome first
   (~0.35 s, standing still) and then dashes with a smaller shield on the arm. Your choice; it must never be left
   behind on empty ground. Replace the slam pillar with a heavy downward strike (a shield/hammer-shaped blue-white
   smash from above, or a shockwave cracking the ground) that leaves the monster readable; keep the rings and
   debris.
5. **Priest:** move the gold light so it frames the hero instead of covering them (light from above behind the
   hero, or a halo ring + rising sparkles around them), and keep it inside the world. Bigger hearts (~32 px) that
   float up from each hero. The beam on the monster: a narrower, brighter holy beam with a soft edge plus a few
   falling feathers or light motes; no screen-wide yellow.
6. Reduced motion (`prefers-reduced-motion`): keep the current rule that hides the big flashes; no new flashing.
- Test: string checks in `tests/lab.test.js` that `playUltFx` still has the four jobs, that the knight dome is
  tied to the hero (not only `partyFx()`), and that the archer makes ≥ 24 arrows.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks all four on the live site.

## T60 [x] (design) Priest (and mage) normal hit that doesn't hide the monster (size S)
Lead check on the live site (2026-12-05, teacher screen at 1280×720, a priest hit + ultimate, frames frozen):
the ultimate itself is fine now, but the priest's **normal hit** effect (`impact("on-mon fx-magic fx-holy")`,
CSS in `css/anim-fx.css` "Magic" block) hides the monster. At ~0.5–0.75 s after the hit starts, the spinning
`.magic-circle` (184 px, grows to ×1.42, opacity ~0.95, bright filled centre), the `.magic-burst` (220 px,
screen blend) and the `.flash` together make one solid yellow disc over the whole monster (on screen it measured
about 640 px wide, the whole world height). With the ultimate's holy beam at the same time, the scene reads as a
yellow wash. The mage's normal hit (`fx-magic`) uses the same circle and burst sizes, so it has the same problem
in purple.

`css/anim-fx.css` is shared with single-player (`index.html`) and the phone (`play.html`): **do not change it**.
Override for the teacher screen only, in `classroom/css/host-game.css` (rules starting with `#hgRoot .impact-fx`):
1. The monster's outline must stay readable through the whole hit; anything bright that covers it may last at most
   ~0.12 s (same rule as T59).
2. Make the magic circle a **ring**, not a filled disc: keep the border, the rune ticks and the dashed inner ring,
   drop or strongly fade the filled centre, and cap its size so it frames the monster instead of covering it.
3. Shrink `.magic-burst` and `.flash` (smaller and/or shorter) so they are a quick pop, not a wash.
4. Holy (priest) stays gold-white, magic (mage) stays purple-blue; keep the timing (circle ~0.36 s, burst ~0.54 s)
   so it still lines up with the damage number.
5. Reduced motion: hide the burst/flash under `prefers-reduced-motion: reduce` like the other teacher flashes.
- Test: a string check in `tests/lab.test.js` that `host-game.css` has a `#hgRoot .impact-fx` override for
  `.magic-circle` and `.magic-burst`.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks the priest and mage hits on the live site.

## T61 [ ] (design) Quest days look: day cards, work crew poses, planner polish (size M)
Quest days (classroom, "📅 เควสรายวัน" in room setup) now work end to end; this task is only how they look and move.
Read first: `docs/superpowers/specs/2026-12-06-quest-days-design.md` (what a quest day is).

1. **Teacher day cards** (`classroom/js/host/days.js`, phases `DAY_START` / `SCENE_DONE` / `DAY_END`). Today they use
   the shared caption card. Make the morning card (☀️ day number, quest icon + title, the giver's portrait and line)
   and the evening card (🌙, win/fail line) big and readable from the back of a classroom. Style in
   `classroom/css/host-game.css`. Never animate `transform` on `#hgWorld` / `.scene-stage`: use `translate` / `scale`.
2. **Work crew poses** (the owner's idea: the best 1–2 answerers do the job together, e.g. one pulls the cart from
   the front, one pushes from behind). The logic is done: `K.workCrewHtml(crew)` in `js/ui/screens/common.js` puts
   each crew hero in the prop's `.work-slot` as `.work-crew.side-L|side-R.pose-pull|push|lift|rope|check`
   (`.is-flip` = faces left, `.is-outer` = the 2nd hero on the same side, `.is-working` = the moment they work).
   Placeholder CSS is the "Classroom work crew" block in `css/scenes.css`. Make the poses read:
   - `pull`: leaning away from the prop, holding the `.crew-rope` (draw a proper rope from hands to the prop).
   - `push`: leaning into the prop, hands on it.
   - `lift`: both heroes under the prop, arms up; the prop rises a little while `.is-working`.
   - `rope`: (hanging/raising jobs) hero hauling a rope that goes up to the prop.
   - `check`: standing next to the prop, a small 🔍/✔ gesture (no effort motion).
   While `.work-slot.work-done` the prop should slide a little in the pull direction (not bounce like a hit).
   No slash, sparks or impact on a prop, ever. Teacher screen is `classroom/js/host/battle.js` `workRound()`;
   the phone (`classroom/js/play/scene.js`) shows the student's own hero at their crew spot with the same classes.
3. **Setup planner polish** (`classroom/js/setup.js` `#suDays` and the quest sheet `#qSheet`, CSS in
   `classroom/css/`): day rows, quest chips, ✓ on played quests, the sheet as a tidy card grid.
4. **Phone day cards** (`classroom/js/play/game.js` day screens): same feel as the teacher cards, phone sized.
- Don't change logic, server files, `js/data/questions.js` or class names the tests check.
- Test: a string check in `tests/lab.test.js` that `css/scenes.css` styles `.work-crew.pose-push` and
  `.work-crew.pose-lift`, and `host-game.css` has a rule for the day cards.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks a quest-day room on the live site.
