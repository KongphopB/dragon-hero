# Battle Beats (stage 1 sample) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable stage-1 (King Slime) sample at `index.html?lab=1` where every question is a battle beat: a pixel scene plays, the player draws the FBD and picks 1 of 3 job-flavoured actions, and the outcome plays as a scene.

**Architecture:** Pure beat rules in `js/core/beats.js` and the 4 sample questions in `js/data/beats-stage1.js` (kept out of `DH.QUESTIONS`, so the normal game and the classroom server never see them). A small canvas "stage" (`js/stage/`) draws 320×180 pixel scenes: puppets (code-generated part sprites + joint keyframes), the player's hero, job effects, and one file per physics scene template. `js/core/game.js` gets a lab branch (only when `DH.LAB`) that alternates attack/defend turns, scores with `DH.Beats`, and adds an `OUTCOME` phase before `REVEAL`.

**Tech Stack:** Vanilla JS (`window.DH`, classic `<script>` tags, `file://`-safe), canvas 2D, Python + Pillow + NumPy (monster parts via `tools/avatar/hires.py`), Node `vm` for logic tests.

**Spec:** `docs/superpowers/specs/2026-11-27-battle-beats-design.md`

## Global Constraints

- No `import`/`export`/`fetch` of local files; every asset is a data URL inside a `.js` file (ARCHITECTURE rule 1).
- `index.html` without `?lab=1` must behave exactly as before; `DH.QUESTIONS` is not changed by this plan.
- The classroom server (`server/shared.js` file list) is not changed; `node server/test.js` must still print `all passed`.
- Stage logical size 320×180, integer upscale, `imageSmoothingEnabled = false`.
- Scoring constants: attack wrong action ×0.25 (`ATTACK_MISS`), defend counter ×0.5 (`COUNTER`), monster HP = `round(base × (attacks + 0.5 × defends) × hpFactor)`.
- Time per beat = `q.tm + 8` seconds; timing out without an action = wrong action.
- Every beat question: exactly 3 actions, exactly 1 with `ok: true`, every `kind` in `DH.Beats.KINDS`, every `scene` registered in `DH.StageTemplates`.
- Run `python tools/stamp.py` after adding/changing any `js/`/`css/` file; new files must be linked from `index.html` (stamp coverage).
- **No commits or pushes during execution.** The user commits on request ("Commit…") and pushes on "Push เลย". The working tree already holds uncommitted story/theme work; leave it in place.

## Review Focus

1. Time runs out with no action picked → counts as the wrong action (defend: heart lost unless protected; attack: ×0.25), FBD still graded. Test in Task 1 (`outcome` with `actionId: null`).
2. Opening `index.html` without `?lab` → lobby, questions, intents, BATTLE screen exactly as before; no stage canvas anywhere. Checked in Task 8 browser step.
3. A lab run must never be saved/offered for resume (it would resume into the normal game). Test in Task 6 (saveRun skips when `g.lab`).
4. Narrow phone (375 px): stage canvas, board and 3 action buttons fit without horizontal scroll. Checked in Task 7 browser step.
5. ✂️ "ตัดตัวลวง" in a lab beat hides exactly one wrong action (never the right one). Test in Task 1 (`hiddenAction`).

---

### Task 1: Beat rules and the 4 sample beats

**Files:**
- Create: `js/core/beats.js`, `js/data/beats-stage1.js`, `tests/lab.test.js`
- Modify: `package.json` (`"test": "node server/test.js && node tests/lab.test.js"`)

**Interfaces:**
- Produces `DH.Beats`:
  - `KINDS = ["cut", "push", "strike", "guard", "move"]`
  - `VERBS[kind][job] -> string` (table in spec §4; `move` has no entry and uses the action's own `label`)
  - `ATTACK_MISS = 0.25`, `COUNTER = 0.5`
  - `turnFor(qInStage: number) -> "attack"|"defend"` (1-based: odd = attack)
  - `outcome({ turn, acc, actionOk, card }) -> { dmgFactor: number, lost: 0|1 }`. Attack: `acc × (actionOk || card === "breaker" ? 1 : ATTACK_MISS)`, lost 0. Defend: ok → `COUNTER × acc`, lost 0; wrong → 0, lost `card === "shield" ? 0 : 1`.
  - `monsterHp(base, attacks, defends, hpFactor) -> number`
  - `actionLabel(action, job) -> string`: job icon (`DH.JOBS[job].icon`) + verb + " " + `action.target`; for `move` → `action.label`
  - `hiddenAction(q) -> actionId` (first action with `ok !== true`, in data order)
  - `validate(q) -> string[]` (problems; empty when fine)
- Produces `DH.BEAT_QUESTIONS` (array). Each item = a normal question (fields `id, stage:1, type:"A", lv, topic, tg, st, k, rp, bt, t, ex, why, tm, tol`, plus `ob`/`two`/`fa` as the source question) + `turn, scene, sceneOpts, subject, actions`. Ids `beat_s1_1` … `beat_s1_4`. Physics fields are copied from `s1_hang_2_sym`, `s1_flat_pull_smooth`, `s1_flat_push_left`, `s1_hang_1`; text and actions from spec §7 table.

- [ ] **Step 1: Write the failing tests** in `tests/lab.test.js` (loader: `vm` context with `window = ctx`, load `js/data/characters.js`, `js/data/beats-stage1.js`, `js/core/beats.js`; print `✓ name`/`✗ name`, exit 1 on any failure, print `all passed`):
  - `turnFor`: `[1,2,3,4].map(turnFor)` deep-equals `["attack","defend","attack","defend"]`
  - attack ok: `outcome({turn:"attack",acc:0.8,actionOk:true})` → `{dmgFactor:0.8,lost:0}`
  - attack wrong: acc 1, actionOk false → dmgFactor 0.25; with `card:"breaker"` → 1
  - defend ok: acc 0.6 → `{dmgFactor:0.3,lost:0}`; defend wrong → `{dmgFactor:0,lost:1}`; with `card:"shield"` → lost 0
  - timeout: `outcome({turn:"defend",acc:1,actionOk:false})` lost 1 (Review Focus 1)
  - `monsterHp(100,2,2,0.65) === 195`
  - every `DH.BEAT_QUESTIONS` item: `validate(q).length === 0`; turns in order attack, defend, attack, defend
  - `hiddenAction` of every beat is an action with `ok` falsy (Review Focus 5)
  - `actionLabel({kind:"cut",target:"เชือกเส้นซ้าย"}, "archer")` contains `"ยิงธนู"` and `"เชือกเส้นซ้าย"`
- [ ] **Step 2: Run** `node tests/lab.test.js` → fails (files missing).
- [ ] **Step 3: Implement** `js/core/beats.js` (IIFE on `window.DH`, no DOM) and `js/data/beats-stage1.js` with the 4 beats. `validate` checks: 3 actions, one `ok`, known kinds, `turn` in attack/defend, `scene` string present (template existence is checked in Task 5's test, not here).
- [ ] **Step 4: Run** `node tests/lab.test.js` → `all passed`; `node server/test.js` → `all passed`.

### Task 2: Stage engine, physics helpers, puppet

**Files:**
- Create: `js/stage/engine.js`, `js/stage/physics.js`, `js/stage/puppet.js`
- Modify: `tests/lab.test.js`

**Interfaces:**
- `DH.StagePhys` (pure):
  - `swing(anchor:[x,y], len, startDeg, endDeg, t, dur) -> [x,y]` — point on a circle around `anchor`, angle eased from start to end (angles in board convention: 0° right, 90° up; y grows downward on canvas)
  - `slide(origin:[x,y], dirDeg, dist, t, dur, ease) -> [x,y]`
  - `fall(origin:[x,y], dy, t, dur) -> [x,y]` (accelerating, `t²`)
  - `ease(name, u) -> number` for `"linear" | "in" | "out" | "inOut" | "back"`
- `DH.Puppet`:
  - `sample(track: [[t, rot, dx, dy, sx, sy], ...], t) -> {rot,dx,dy,sx,sy}` (inOut-eased between keys, clamped)
  - `load(def) -> Promise<puppet>`; `puppet.draw(ctx, poseName, t, x, y, {flip, scale})` (x,y = feet point)
  - def shape: `{ parts: { name: { src: key in DH.MONSTER_PARTS, pivot:[px,py], parent: name|null, at:[x,y], z } }, poses: { name: { dur, loop, keys: { partName: track } } } }`
- `DH.Stage`:
  - `mount(host: HTMLElement, scene, opts?) -> { destroy() }` — creates the canvas, scales to host width (integer factor ≥1, CSS width 100%), runs `requestAnimationFrame`, calls `scene.draw(ctx, t)` with the real elapsed `t` (never clamped, so idle loops keep breathing); `opts.onDone()` once when `t >= scene.dur`. Scenes hold their own action at the frozen moment by using `Math.min(t, dur)` for it.
  - `bg(ctx, monsterId)` — stage background in that biome's colours (reuse `BIOMES` colours from `js/ui/fbd-board.js` by exposing them as `FBD.BIOMES`)
- [ ] **Step 1: Add failing tests:** `ease("linear",0.5)===0.5`; `ease("inOut",0)===0 && ease("inOut",1)===1`; `swing([100,50],40,-45,-90,1,1)` ≈ `[100,90]` (±0.01, straight below anchor at −90°); `fall([0,0],100,1,1)` → `[0,100]`; `Puppet.sample([[0,0,0,0,1,1],[1,90,10,0,1,1]],0.5).rot === 45`; sample before first key returns first key, after last returns last.
- [ ] **Step 2: Run** `node tests/lab.test.js` → new tests fail.
- [ ] **Step 3: Implement** the three files (load-time code must not touch `document`, so the Node test can load them; canvas use only inside `mount`/`draw`).
- [ ] **Step 4: Run** `node tests/lab.test.js` → `all passed`.

### Task 3: King Slime art and puppet

**Files:**
- Create: `tools/monsters/build_monsters.py` (writes `js/data/monster-parts.js` and `tools/monsters/preview.png`), `js/data/monster-parts.js` (generated), `js/data/monsters/king-slime.js`
- Modify: `.gitignore` (`tools/monsters/out/`), `tests/lab.test.js`

**Interfaces:**
- `DH.MONSTER_PARTS = { "slime_body": dataURL, ... }` — parts drawn with `tools/avatar/hires.py` (`Part`, `to_image`) at 64×64, one part per moving piece: `slime_body`, `slime_crown`, `slime_eye_l`, `slime_eye_r`, `slime_mouth`, `slime_arm_l`, `slime_arm_r`, `slime_shine`, plus `mini_slime` (small slime used as a separate puppet in beat 4).
- `DH.MONSTERS.king_slime` puppet def (Task 2 shape) with poses `idle` (loop, squash/stretch), `shoot_thread`, `pull`, `throw`, `slam`, `hurt`, `fall`; `DH.MONSTERS.mini_slime` with `idle`, `hang`, `drop`.
- [ ] **Step 1: Add failing test:** every part `src` in both defs exists in `DH.MONSTER_PARTS`; every pose key names an existing part; every pose has `dur > 0`.
- [ ] **Step 2: Run** `node tests/lab.test.js` → fails.
- [ ] **Step 3: Write the generator** (`sys.path` insert of `tools/avatar` like `tools/props/build_props.py`; base64 PNG data URLs; contact sheet `--preview`) and the two puppet defs.
- [ ] **Step 4: Run** `python tools/monsters/build_monsters.py --preview` then `node tests/lab.test.js` → `all passed`.
- [ ] **Step 5: Send** `tools/monsters/preview.png` to the user with `SendUserFile` (art is judged from previews before integration).

### Task 4: Hero sprite and job effects on the stage

**Files:**
- Modify: `js/ui/avatar.js` (add `DH.Avatar.layers(look, job) -> [{ name, pal }]`, the front-view list `renderAvatar` already builds; make `renderAvatar` use it)
- Create: `js/stage/hero.js`, `js/stage/fx.js`

**Interfaces:**
- `DH.Stage.hero(look, job) -> Promise<{ img: HTMLCanvasElement (64×64), url: string }>` — composites `DH.Avatar.layers` via `DH.AvatarColor.url` after `DH.AvatarColor.ready`
- `DH.StageFx.act(ctx, kind, job, from:[x,y], to:[x,y], t)` — t in 0..1; per job: warrior slash arc, archer arrow, mage fireball, knight spinning shield, priest light beam (`cut`/`strike`); `push` = hero lunge dust; `guard` = shield/weapon raised glyph above hero
- `DH.StageFx.pop(ctx, text, x, y, t, colour)` — rising damage/heart numbers
- [ ] **Step 1: Browser check page** `stage-lab.html` (new dev page like `preview.html`; add to `PAGES` in `tools/stamp.py`) that mounts a scene drawing the hero at 4 positions and each job's `cut` effect looping. Open it on the `solo-static` server (`http://localhost:8090/stage-lab.html`) and screenshot.
- [ ] **Step 2: Implement** until the page shows all 5 jobs' effects and the hero sprite matches the creator's look; `index.html` still renders avatars as before (open `http://localhost:8090/` lobby and compare).
- [ ] **Step 3: Run** `python tools/stamp.py` and `node tests/lab.test.js` → `all passed`.

### Task 5: The four scene templates

**Files:**
- Create: `js/stage/templates/hang_two_cut.js`, `pulled_on_slick.js`, `push_block.js`, `drop_from_thread.js`, `arena.js`
- Modify: `tests/lab.test.js`, `stage-lab.html` (a picker: beat × intro/each action)

**Interfaces:**
- `DH.StageTemplates[name] = { build(q, env) -> scene }` where `env = { hero: {img}, job, puppets: { king_slime, mini_slime } }` and `scene = { intro: { dur, draw(ctx,t) }, outcome(actionId) -> { dur, draw(ctx,t), ok } }`. `intro` ends on the frozen moment; `outcome` starts from it.
- Physics in the drawings must match the question (spec §5, "ถือว่าล้มเหลว"): `hang_two_cut` swings around the anchor of the rope that remains (`q.rp`), both cut = straight drop; `pulled_on_slick` slides the hero toward the slime unless the thread is cut; `push_block` slides only when the ground is made slick; `drop_from_thread` falls straight down from the thread point.
- `outcome(null)` (time ran out, no action) plays the hero freezing and taking the worst result; `ok === false`.
- `arena` is the non-question scene: `build(null, env).intro` (`dur: 1.5`) = the King Slime slides in, then keeps idling; `outcome("defeat")` = `hurt` then `fall`; `outcome("escape")` = slime slides off-screen right.
- Idle loops in every scene use `t % pose.dur` on the real `t`; the scripted action uses `Math.min(t, dur)`.
- Each template's `build` must not touch `document` (the test calls it in Node with stub `env`).
- [ ] **Step 1: Add failing test:** for every beat question, `DH.StageTemplates[q.scene]` exists, `build(q, stubEnv).intro.dur > 0`, for every action `outcome(a.id).ok === !!a.ok` and `dur > 0`, and `outcome(null).ok === false` (Review Focus 1); `arena` builds and has `defeat`/`escape` outcomes.
- [ ] **Step 2: Run** `node tests/lab.test.js` → fails.
- [ ] **Step 3: Implement** the four templates using `DH.StagePhys`, `DH.Puppet`, `DH.StageFx`, `DH.Stage.bg`.
- [ ] **Step 4: Run** `node tests/lab.test.js` → `all passed`; open `stage-lab.html`, play every beat's intro and all 3 outcomes; screenshot each wrong-vs-right pair.

### Task 6: Lab mode in the game core

**Files:**
- Modify: `js/core/game.js`, `js/main.js`, `js/ui/screens/lobby.js`, `tests/lab.test.js`

**Interfaces:**
- `DH.LAB = /[?&]lab=1\b/.test(location.search)` set in `js/main.js` before `setCallbacks`.
- `newRun(0)` when `DH.LAB`: `g.lab = true`, stage 0 only, `g.monster.count = 4`, `g.monster.maxHp = DH.Beats.monsterHp(base, 2, 2, hpFactor)`, `g.monster.puppet = "king_slime"`, no prologue hold (`g.introHold = false`).
- `startQuestion` (lab): `g.turn = DH.Beats.turnFor(g.qInStage)`; question from `DH.BEAT_QUESTIONS` with that `turn` via `DH.Adaptive.pick`; `g.intent = null`; `g.timeTotal = q.tm + 8`; `g.action = null`; `g.actionOrder` = shuffled action ids.
- `DH.Game.chooseAction(actionId)` sets `g.action` (re-render).
- `submitAnswer(timedOut, place)` (lab): grade FBD as now; `actionOk = !!(g.action && action.ok)`; apply `DH.Beats.outcome`; damage multipliers as today minus intents (`open`/`guard`/`heavy`/`charge`/`regen`/`steal` not used); defend wrong → protections (shield card / fortress / knight) as today; `g.lastRes` gains `turn, actionId, actionOk`; `g.qLog` entries gain `turn, actionOk`; phase `"OUTCOME"` instead of `"REVEAL"`.
- `DH.Game.enterReveal()` — sets `REVEAL` and starts the reveal timer (the code currently at the end of `submitAnswer`).
- `DH.Game.afterReveal()` — lab: `afterBattle()`; normal: `enterBattle()`. Reveal timer end and the reveal button call `afterReveal`.
- `nextStage` (lab): straight to `"SUMMARY"`. `saveRun` returns early when `g.lab` (Review Focus 3).
- Lobby depart button label in lab: `⚗️ ทดลองฉากต่อสู้ใหม่ (ด่าน 1)`.
- [ ] **Step 1: Add failing test** (load `js/core/game.js` in the vm context with stubs `localStorage`, `location.search="?lab=1"`, `setInterval/clearInterval`, `DH.SFX` no-ops, `DH.STAGES`/`DH.JOBS`/`DH.CARDS` from data files): after `newRun(0)` and `releaseIntro()`/`enterEncounter()`, `startQuestion()` yields `g.turn === "attack"` and `g.curQ.id` starts with `beat_s1_`; `chooseAction(<ok id>)` + `submitAnswer(false, perfectPlace(q))` (test helper: `perfectPlace(q) = { all: Object.fromEntries(q.ex), A: {}, B: {} }`) → `g.phase === "OUTCOME"`, `lastRes.actionOk === true`, `lastRes.dmg > 0`; `saveRun(true)` leaves `localStorage` without `dh_solo_run`.
- [ ] **Step 2: Run** `node tests/lab.test.js` → fails.
- [ ] **Step 3: Implement** the branches (every new branch guarded by `g.lab`).
- [ ] **Step 4: Run** `node tests/lab.test.js` and `node server/test.js` → both `all passed`.

### Task 7: Screens

**Files:**
- Modify: `js/ui/screens/question.js`, `js/ui/screens/reveal.js`, `js/ui/screens/journey.js`, `js/ui/screens/stage-end.js`, `js/ui/screens/common.js`, `js/ui/fbd-board.js`, `css/scenes.css`, `index.html`
- Create: `js/ui/screens/outcome.js`

**Interfaces:**
- QUESTION (when `g.curQ.actions`): turn banner (`⚔️ ตาคุณบุก!` / `🛡️ มอนบุก!`), `<div id="beatStage">` mounting `DH.StageTemplates[q.scene].build(q, env).intro`, no intent bar, question text, FBD board (`subject: "ตัวเรา"` → `FBD.mount(..., { heroSrc })` draws the hero sprite), then 3 buttons `data-action` labelled with `DH.Beats.actionLabel`, in `g.actionOrder`; the one from `hiddenAction` hidden when ✂️ is armed; submit disabled until an action is picked.
- `FBD.mount` option `heroSrc` (data URL) used by `propObjSvg` when `q.ob === "hero"`; beat 2 sets `ob: "hero"`.
- ENCOUNTER, MON_DEFEAT, MON_ESCAPE (lab only, in `journey.js` / `stage-end.js`): replace the flat monster sprite scene with `#beatStage` mounting `arena` (`intro` / `outcome("defeat")` / `outcome("escape")`); captions, story lines and card draft stay as they are.
- OUTCOME (`js/ui/screens/outcome.js`): mounts `scene.outcome(lastRes.actionId)`; caption with damage / heart change; button `ดูเฉลย ▶` enabled when the scene finishes (`onDone`) → `DH.Game.enterReveal()`.
- REVEAL: when `lastRes.q.actions`, add `K.actionsReviewHtml(q, chosenId, job)` — the 3 actions with ✔/✘, chosen one highlighted, each with its `why` under `🦉 ฮูกี้:`.
- `index.html`: add `js/core/beats.js` (after `adaptive.js`), `js/data/beats-stage1.js`, `js/data/monster-parts.js`, `js/data/monsters/king-slime.js`, `js/stage/*.js`, `js/stage/templates/*.js`, `js/ui/screens/outcome.js`.
- [ ] **Step 1: Implement** and run `python tools/stamp.py` (no warnings).
- [ ] **Step 2: Browser:** `http://localhost:8090/?lab=1` → play all 4 beats choosing right actions; replay choosing wrong ones until hearts run out; check the reveal shows the Hooky lines; resize to 375×812 (Review Focus 4) and check no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] **Step 3: Browser:** arm ✂️ in a beat → exactly 2 action buttons visible and the right one among them.

### Task 8: Verify, document, hand over

**Files:**
- Modify: `ARCHITECTURE.md` (edit-map rows: beat questions, beat rules, stage engine, templates, monster puppets/art, `stage-lab.html`; directory tree; new rule "Battle beats (lab)" covering `DH.LAB`, `DH.BEAT_QUESTIONS`, turns, scoring constants, OUTCOME phase; `npm test` now runs both suites)
- [ ] **Step 1: Run** `python tools/stamp.py --check` → `all stamps up to date`; `npm test` → both suites `all passed`.
- [ ] **Step 2: Browser:** `http://localhost:8090/` (no lab) → lobby label normal, start a run, first question shows the intent bar and the old board, REVEAL → BATTLE as before (Review Focus 2).
- [ ] **Step 3: Send** screenshots (each beat's frozen moment + one right and one wrong outcome, phone width) and the `?lab=1` instructions to the user; ask them to try it and whether to commit.
