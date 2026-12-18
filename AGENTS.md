# AGENTS.md — read this first (worker agents: Antigravity, etc.)

You are the **design worker** on *Dragon Hero: FBD Quest*, a pixel-art physics (free-body diagram) game for Thai
high-school classes. Owner rule 2026-12-05: **you do design work** (how things look and move: effects, animation,
art, layout polish); the lead (Claude) does dev work (logic, server, bugs) itself, plans, and reviews your reports.
The human owner decides commits/pushes. Work only from the task queue. Tasks for you are marked `(design)`.

## Your loop
1. `python tools/status.py --no-tests` → see open tasks and the last update. First time: read `handoff/BRIEF.md` (game, story, advisor feedback).
2. Open `handoff/TASKS.md`, take the **first task marked `[ ]`**, change it to `[~]`.
3. Do only that task. Read only the files it names (plus `ARCHITECTURE.md` sections you need).
4. Verify **once, at the end of the task**: `npm test` (run it one time; it prints `all passed` per suite) and
   `python tools/stamp.py`. **No browser checks, no screenshots, no visual re-checks** (owner rule 2026-12-04: too
   slow and too many tokens), even if an older task text asks for them. The owner plays the result at STOP.
5. Mark the task `[x]` (or `[?]` if blocked) and add an entry at the **top** of `handoff/UPDATES.md`
   using the template there (≤ 12 lines). Then take the next task, or stop if the next one says **STOP**.

## Hard rules
- **Never push.** Commit locally once per finished task: `git commit -m "T<n>: <title>"` (only if `git status`
  was clean when you started the task; otherwise don't commit and say so in the update). Uncommitted changes
  only under `handoff/` (lead edits) don't count: include them in your commit. Stage only the files of your task
  plus `handoff/` (`git add <files>`, never `git add -A`): other new files belong to the lead or the owner.
- Right before `git commit`, run `python tools/stamp.py --staged`. `MISMATCH` means a staged page (`index.html`,
  `classroom/*.html`, ...) carries a `?v=` stamp for a file you did not stage, and the live site would serve an old
  file under a new stamp for a day. Then stage only your own stamp lines in that page (or don't stage the page),
  and run it again until it prints `staged stamps match the staged files`.
- Single-player must run from `file://`: no `import`/`export`, no `fetch` of local files; data lives in `.js`
  files on `window.DH`. Classic `<script>` tags only.
- New/changed `js/` or `css/` file → run `python tools/stamp.py` (updates `?v=` hashes; fix any WARNING).
- `index.html` without `?lab` must behave exactly as before. The live site deploys from `main`.
- **Never open these generated files** (huge, waste tokens): `js/data/avatar-sprites.js`,
  `js/data/prop-sprites.js`, `js/data/monster-parts.js`, anything under `assets/`. Regenerate them with
  `python tools/avatar/build_parts.py`, `python tools/props/build_props.py`, `python tools/monsters/build_monsters.py`.
- `js/data/questions.js` is the classroom question bank shared with `server/`: don't change it unless the task says so.
- Game text shown to players is **Thai**; code, comments and reports are English.
- Don't refactor or "improve" outside the task. If the task is unclear or wrong, mark `[?]`, ask in the
  update, and move on to the next task that doesn't depend on it.

## Where things are (details: ARCHITECTURE.md "Where do I edit…?")
| Area | Files |
| --- | --- |
| Battle-beat lab (`index.html?lab=1`) | rules `js/core/beats.js`, beats `js/data/beats-stage1.js`, flow `js/core/game.js` (`g.lab`) |
| Battle stage (canvas 320×180) | `js/stage/` engine, physics, puppet, hero, fx, kit; one scene per file in `js/stage/templates/` |
| Monster puppets | parts `tools/monsters/build_monsters.py` → `js/data/monster-parts.js`; poses `js/data/monsters/*.js` |
| Screens | `js/ui/screens/*.js` (question, outcome, reveal, journey, stage-end), styles `css/scenes.css` |
| FBD board (drag arrows) | `js/ui/fbd-board.js` |
| Tune/preview scenes | `stage-lab.html` (serve the folder: `python -m http.server 8090`, open `http://localhost:8090/stage-lab.html`) |
| Tests | `tests/lab.test.js` (lab), `server/test.js` (classroom) — both run by `npm test` |
| Design of the battle beats | `docs/superpowers/specs/2026-11-27-battle-beats-design.md` |

## Physics rule for scenes
A scene's motion must follow the question's own numbers (angles, slick or rough ground): a cut rope leaves
the object swinging around the *other* anchor, slick ground = no friction, falling = straight down, etc.
Every beat: exactly 3 actions, exactly 1 right, decided by physics (never guessable from the story).
**An object never pushes or pulls itself.** Every F on the FBD subject comes from another body (the hero, a monster,
a rope, a cart). If the story says "the goblin pushes the cart", the FBD subject is the cart, not the goblin.
**Never hint right/wrong before submit** (owner rule): no sound, colour, snap or class view may differ for a right vs a
wrong arrow while drawing; class-wide arrow views appear only after everyone has answered.
