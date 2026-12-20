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
## T81 [?] (design, owner asked 2026-12-20) Work objects drawn as richly as the backdrops (size L)
**Why:** the owner: the backdrops are detailed AI pixel art, while the objects (chest, rock, sled, anvil...) are
drawn by code from a few flat shapes (`tools/props/build_props.py`), so next to a backdrop they look flat and
one-coloured, like stickers. The pixel size is not the problem: on screen one object pixel is about one backdrop
pixel. The problem is the shading, texture and colour count.

**Make** one picture per object with your image tool, **in this order** (used in quest days first):
`chest, chest_gold, veg_cart, veg_crate, fruit_crate, sack, trunk, wooden_beam, cage_wood, sled, boulder,
stone_block, lantern, shop_sign, anvil, bell, iron_ball, spiked_ball, mine_cart, lift_cage, fort_gate, lava_rock,
crystal_shard, dragon_egg, egg_basket, shield_sled, cart_back, slime_swing`, then `slime` → `slime_awake` →
`slime_ko` (make `slime` first and pass it as a reference for the other two), then `cage, goo_ball, cart,
water_bucket, hay_bale, sandbag`.
- References: [0] the backdrop of the zone where it is used, for style (`assets/bg/` exception as in T79/T80):
  `bg_slime` (stage 1, slime farm), `bg_gob` (2, goblin forest), `bg_snow_peak` (3, Fenrir mountain),
  `bg_orc` (4, orc fortress), `bg_dragon` (5, dragon). Which zone each object belongs to:
  stage 1: shop_sign, veg_cart, veg_crate, slime*, slime_swing, goo_ball, trunk · 2: chest, fruit_crate, sack,
  cage_wood, wooden_beam, boulder, cart · 3: sled, lantern, stone_block · 4: anvil, bell, iron_ball, spiked_ball,
  mine_cart, lift_cage, fort_gate · 5: chest_gold, lava_rock, crystal_shard, dragon_egg, egg_basket, shield_sled,
  cart_back, cage · any: water_bucket, hay_bale, sandbag (use `bg_slime`).
  [1] today's object as the shape reference: `tools/props/out/<name>.png` (64×64; keep its kind, proportions and
  which way it faces, e.g. `cart_back` is a cart seen from behind, `shield_sled` a friend sitting on a shield).
- Prompt (one object per picture):
  ```
  One game object in exactly the same pixel-art style, light (from the top left), colours and level of detail as
  the first picture, so it looks like it belongs in that place. The second picture shows WHAT the object is and its
  shape: keep its kind, proportions and facing, but redraw it with real shading, texture and highlights.
  Side view, the object resting on the ground, centred, nothing else: no ground, no shadow, no background
  (transparent), no characters, no text. Object: <name in plain words, e.g. "a small wooden treasure chest">.
  ```
- Save as `art/props/<name>.png` (transparent PNG, any size, the bigger the better). The lead fits it into the game
  (`build_props.py`: same size and floor line as today) and checks it on the slopes and the FBD board.
- Throw a try away if it has a background or ground, a shadow, a second object, or a different facing.

**Write in `handoff/UPDATES.md`:** which objects are done, and any you could not make well. No code changes, no tests.
Don't commit. **STOP** after T81 (or when the quota runs out: mark `[?]` and say where you stopped).

## T82 [ ] (design, owner asked 2026-12-20) Hero trial: can the image tool redraw one hero layer richly? (size S)
**Why:** the owner wants the heroes as rich as the backdrops too. The heroes are layered sheets (body, arms,
sleeves, pants, shirt, hair: `art/heroes/sheets/modular/`, README there) that must line up pixel for pixel in
every walk and action frame, and recolour (skin, hair, clothes). Before redrawing all of them we need to know if the
image tool can keep the frames lined up.

**Try only this:** redraw `art/heroes/sheets/modular/sample_shirt_warrior.png` (4 directions) and
`boy_body_walk.png` (12 frames) with richer shading and texture, **same size, same grid, same outline and same
silhouette in every cell**; reference [0] `assets/bg/bg_slime.webp` for the style. Save as
`handoff/hero-try/shirt_warrior_rich.png` and `handoff/hero-try/body_walk_rich.png` (up to 2 tries each). Check by
overlaying on the original: the outline must not move by more than 1 px in any cell.

**Write in `handoff/UPDATES.md`:** whether the cells stay lined up, and your own look (richer? still readable at
small size?). Do not change the real sheets. **STOP** after T82: the owner decides from the trial.

## T80 [x] (design, owner asked 2026-12-20) The other 10 slope backdrops, made like T79 `_b` (size M)
**Lead 2026-12-20, after your partial report:** #13, #14 and #17 `_a` are in the game (measured, checked on both
screens). Once the quota is back, do **only #12, #15, #16, #19, #20, #21, #22**, with the prompt as it is now in
`docs/art/bg-requests.md`: it names the angle and where the slope edge ends (`<ANGLE>` / `<END>` table), your idea.
Name the new tries `_d`, `_e`, `_f` so they don't overwrite the first round.
**Owner 2026-12-20, zone 3 is a snowy mountain:** #14 `ice_30_a` was taken out: a deep night forest with an ice slope
does not fit. Do the snowy rows in this order: first **#6 `bg_snow_path`** (the table above the slopes; `bg_fen` for
pixel size and colours only, no forest), then #14, #15, #16 and #7 `bg_ice_lake` with `bg_snow_path` as the
reference. The rows now say "No forest". So the list after the quota is back: #6, #14, #15, #16, #7, then #12, #19, #20,
#21, #22.
**Owner 2026-12-20, later:** zone 3's own backdrop becomes a snowy mountain too. Make **#23 `bg_snow_peak` first**
(new section at the end of `docs/art/bg-requests.md`; a zone backdrop, flat ground, no slope, no guide; prompt = the
"Prompt to paste into Gemini" block with "73%" changed to "82%" and `Scene:` = the row's text), save its tries
as `handoff/bg-slopes/try/bg_snow_peak_a.png` etc., then use the chosen one as the reference for #6, #14, #15, #16
and #7 instead of `bg_snow_path`. Final order: **#23**, #6, #14, #15, #16, #7, #12, #19, #20, #21, #22.
**Why:** T79 `_b` worked: it is in the game now (`assets/bg/bg_slope_lava_30.webp`), and the chest and heroes stand on
its rock deck on both screens. The owner wants the remaining slope scenes done the same way.

**Make:** rows #12–17 and #19–22 of `docs/art/bg-requests.md` ("Slopes"; #18 is done). For each row:
- References, in this order: the row's zone picture `assets/bg/<Reference>.webp` (same exception as T79: you may pass
  the zone pictures to the image tool; don't open other files under `assets/`), then `handoff/bg-slopes/<Guide>.png`.
- Prompt: the block under "Prompt for a slope picture" in `docs/art/bg-requests.md`, with its "Strict 2D side-view"
  paragraph and `Scene:` = the row's "What must be in it" text without the part in brackets. Change only the Scene line.
- Up to 3 tries per row. Save them in `handoff/bg-slopes/try/` as `<file>_a.png`, `_b`, `_c` (e.g.
  `bg_slope_ice_30_a.png`). Keep native size. **Don't put them in `assets/bg/`**: the lead picks, measures and
  moves each one.
- Throw a try away yourself if the slope is not one straight edge, is more than ±3° off, sits behind a raised ledge,
  or has something standing on it. The surface must read as the row says (smooth shiny ice ≠ rough rock): the
  class uses it to guess friction.

**Write in `handoff/UPDATES.md`:** per row, which try you would pick and why (one line each), plus any row where no try
was usable. No code changes, no tests. Don't commit (the lead has uncommitted work). **STOP** after T80.

## T79 [x] (design, owner asked 2026-12-20) First slope backdrop with your image tool: `bg_slope_lava_30` (size S)
**Why:** a ramp drawn by the game never matched the backdrops (pixel size, landscape), so slope scenes now get
backdrops with the slope painted in (`docs/art/bg-requests.md`, section "Slopes", rows #12–22). The game already
puts the work object and its crew on a painted slope (lead, `slopeBgs` + `K.rampFit`). The owner wants to compare
your image tool (Nano Banana via your image-generation step) with the Gemini app on ONE picture first: row #18.

**Make:** row #18 `bg_slope_lava_30`, the dragon's nest, a 30° slope.
- References to pass to the image tool: `assets/bg/bg_dragon.webp` (style: same pixel size, colours, light) and
  `handoff/bg-slopes/guide_30.png` (layout only). Exception to the `assets/` rule for this task: you may give
  `bg_dragon.webp` to the image tool as a reference. Don't open other files under `assets/`.
- The prompt (keep its words; you may add detail, but say exactly what you sent):
  ```
  Make a new background in exactly the same pixel-art style, pixel size, colours and lighting as the first picture.
  Use the second picture only as the layout of the ground: the ground is flat along the white line, then rises in ONE
  straight slope along the red line up to the right edge, at exactly that angle. Under the slope is solid ground down
  to the bottom edge. Nothing stands on the slope or on the flat ground. Do not draw the lines or the flat colours of
  the second picture. 16:9, no characters, no animals, no text.
  Scene: Dragon's nest inside a volcano. The slope is rough, matte, porous volcanic rock. Lava glows in the far
  background on the left; the flat ground in front is solid dark rock.
  ```
- Make up to 3 tries. Save each as PNG, 16:9 (1376×768 or larger), in `handoff/bg-slopes/try/` as
  `anti_lava_30_a.png`, `_b.png`, `_c.png`. **Don't put them in `assets/bg/`**: the lead compares them with the
  owner's Gemini-app picture, measures the slope and moves the chosen one there.

**Write in `handoff/UPDATES.md`:** the image model the tool used (its name as shown), the exact prompt sent, how the
references were passed, each file's size, and your own look: is the slope one straight edge at about 30°, starting
about 60% from the left at the white line's height? Is the pixel size the same as `bg_dragon`?
No code changes, no tests needed. Don't commit (the lead has uncommitted work). **STOP** after T79.

## T78 [x] (design, lead found it 2026-12-19) Work objects on a slope stand on a drawn ramp (size S)
**Why:** 14 quest-day work scenes are on a slope in the question ("ลาดน้ำแข็ง 30° เอียงสูงขึ้นทางขวา", lava rock
pushed up 37°, the dragon's chest dragged up a 30° slope, ...), but the teacher screen draws them on flat ground.
The class reads the question, then sees a flat floor: the angle in the FBD has nothing to hang on. Since 12-19 the
puller's rope already rises at the question's angle (lead), so a ramp under the object finishes the picture.

**The data is ready (lead did it):** a work slot on a slope gets the classes `is-slope slope-up-R` and the inline
variable `--slope: <deg>deg` (`DH.slopeOf(q)` in `js/data/characters.js`; on `m.slope = {deg, up}` in single player and
on the teacher view's `monster`). Every slope in the bank rises to the right. Flat or hanging scenes: no class.
Try: `d_supply_sled` (30°), `d_open_path` (37°), `d_hoard` (30° / 53°), `d_egg_carrier`, `d_snow_wolves`,
`d_goblin_scout`, `d_fort_traps`, `d_silver_trail`, `d_stolen_goods` (scene 3).

**What to build** (`css/scenes.css`, and `K.monsterHtml`'s work branch in `js/ui/screens/common.js` only if you need
an extra element):
1. A ramp (a wedge of ground that matches the place: rock, ice, wood plank) under `.work-slot.is-slope`, rising to
   the right at `--slope`, wide enough that the object and its crew stand on it. Pixel-art look like the props.
2. The object sits on the ramp, tilted by `--slope` (use `rotate` on `.work-prop` and the shadow; not `transform` on
   `#hgWorld` / `.scene-stage`). Keep the `work-done` animations readable (the slide can follow the ramp line).
3. The crew: `K.snapCrew` places the crew's feet on the ground line it measures from the prop's drawn bottom. If the
   crew floats or sinks once the ramp is in, write in UPDATES.md what you see (lead fixes the numbers); don't change
   `snapCrew`'s maths yourself.
4. `is-slope` absent: exactly as today. Check the phone too (`classroom/play.html` battle view at 375 px).

**Rules:** don't touch `server/`, `js/data/questions.js`, `js/data/quest-days.js`, `js/core/` or `js/ui/fbd-board.js`.
Check: `npm test` (3 × `all passed`) and `python tools/stamp.py`; before committing, `python tools/stamp.py --staged`.
Write in `handoff/UPDATES.md` what changed. Branch is `main`. Commit locally only if `git status` is clean when you start.
**STOP** after T78: the owner plays it, the lead checks it on the live site.


## T77 [x] DONE BY THE LEAD 2026-12-18 (owner feedback: walk while pushing / hauling, ropes in the hands). Nothing to do. (design, owner asked 2026-12-18) Line the ropes and moves up with the heroes' real action poses (size S)
**Why:** the owner asked why the drawn action poses (art/heroes/sheets/modular, `preview_x5.png`) weren't used. The
lead has now wired them in (dev, done): `tools/heroes/build_heroes.py` builds all 9 poses into
`js/data/hero-sprites.js`; `DH.Avatar.render(look, job, { action, mirror })` draws one; `DH.Avatar.actionHand(look,
action)` gives the pose's fist on the 64×64 grid (pull_rope ≈ [42.2, 41.2], push_crate ≈ [44.4, 41.1], lift_up ≈
[42.1, 30.1], drawn facing right). The work crew uses them: pull → `pull_rope`, push → `push_crate`, lift → `lift_up`,
the pulley hauler → `pull_rope`, everyone facing the prop. Side poses get `.is-posed` on `.work-crew`; they turn
themselves (mirror on `.av-scale`), and `.work-crew.is-posed .avatar-stack { scale: none; }` stops is-flip mirroring
them again. Keep that rule, and never put a mirror (`scale: -1 …`) in a posed crew's keyframes.

**What's left (seen by the lead at 1366×768, with bots):**
1. Pulley (`ลิฟต์รอกของหมู่บ้านกระรอก`): at rest the free rope end (`hangSvgHtml`, now (100, 130)) is about 3 px
   left / 11 px below the hauler's fists. In `workPulleyPull` the body tilts 8→16° and the fists move about 12 px
   right, while `workPulleyRope` moves the rope end about 9 px left: they drift 24 px apart. Make the rope end sit in
   the fists and move with them (e.g. a small dip-and-lean that pivots near the feet, the rope following), including
   `workPulleyBigHaul` and the hoist.
2. The T76 lean angles (`rotate` on `.avatar-stack` for pull / push / rope) were set for the old standing sprite; the
   poses already lean. Tone them down so the poses don't over-tilt.
3. Cart (`ส่งเกวียนผักเข้าเมือง`): the pusher's hands stop short of the cart; move the pusher in so the hands touch
   it. The puller's `.crew-rope` should end in the pull_rope fists.
4. Lift (`lift_up`, both fists overhead): check it under a load (no quest starts with a lift job: render
   `K.workCrewHtml([{ pose: "lift", side: "L", ... }])` in `preview.html` or similar).
5. Phone crew view (`classroom/js/play/scene.js`) too.

**Rules:** don't touch `server/`, `js/core/`, `js/data/*`, `js/ui/avatar.js`, `tools/heroes/`, `art/heroes/`.
Never animate `transform` on `#hgWorld` / `.scene-stage`. Check: `npm test` (3 × `all passed`),
`python tools/stamp.py`, before committing `python tools/stamp.py --staged`. Write in `handoff/UPDATES.md`. Branch
`main`. Commit locally only if `git status` is clean when you start. **STOP** after T77: the lead checks it on screen.

## T76 [x] (design, owner rejected T75's hands 2026-12-18) The rope goes into the hero's own hand: no extra hands (size S)
**Why:** the owner saw T75 and said the floating hands look like a JoJo Stand: two coloured bars hover next to the
hero while the hero's body does nothing. Extra drawn hands that are not part of the sprite are out, in every scene.

**Already done by the lead (dev):** the work crew now renders with `noWeapon: true` (`K.workCrewHtml`), so the hand
that used to hold the sword is empty. That hand is the anchor: `DH.HEROES.hand` (about [43.5, 43] on the 64×64 grid,
front view; a sheet base has its own `face.hand`; see `heroGrip` / `gripShift` in `js/ui/avatar.js`). Mirror it when
the crew member `is-flip`.

**What to build** (`css/scenes.css` `.work-crew…`, `K.workCrewHtml` / `hangSvgHtml` in `js/ui/screens/common.js`):
1. Remove `.crew-hands` (markup, CSS, `workPulleyHands` / `workSteadyHands`) and its T75 test; replace that test
   with one for the new markup.
2. Pulley: the free rope end runs down **into the hero's hand** (end the rope line there, no knot floating in the
   air). Effort comes from the **whole sprite**: lean back away from the rope (`rotate` on `.avatar-stack`, as
   `pose-rope` already does), a small dip-and-rise in time with the rope moving down, feet planted. On `work-done`
   the load hoists (T74) while the hero gives one big haul.
3. Hanging scenes without a pulley (sign, egg basket, bell, spiked ball): no reaching up. If a rope can run to the
   hero's hand naturally (a side rope, a tag line), end it in the hand; otherwise the hero stands next to it braced
   and watching. Never a hand or arm that is not the sprite's own.
4. Push / pull / lift scenes (not hanging): check they still look right without the weapon; the pull rope
   (`.crew-rope`) should start at the hand anchor too.

**Check:** `d_pulley_lift`, `d_prison_gate`, `d_egg_basket`, `d_shop_sign`, `d_fort_traps`, `d_veg_cart`, on the
teacher screen at 1366×768 and the phone's crew view (`classroom/js/play/scene.js`).
**Rules:** don't touch `server/`, `js/core/`, `js/data/*`. Never animate `transform` on `#hgWorld` / `.scene-stage`.
Check: `npm test` (3 × `all passed`), `python tools/stamp.py`, before committing `python tools/stamp.py --staged`.
Write in `handoff/UPDATES.md` what changed. Branch `main`. Commit locally only if `git status` is clean when you start.
**STOP** after T76: the lead checks it on screen.

## T75 [x] (design, lead found it 2026-12-18) The work crew holds the ropes T74 draws (size S)
**Why:** the lead played "ลิฟต์รอกของหมู่บ้านกระรอก" with test bots. T74's ropes look good, but the student doing
the job doesn't touch them: before, they stood on the left with a short loose rope stub (`.crew-rope`) going nowhere.
The lead moved them (dev, done): a load hung on a pulley now puts one person on the **right**, pose `rope`, flipped
(`DH.QuestDays.crewFor` in `js/core/quest-days.js`), next to the free end T74 draws at x≈80 of the prop box. They
stand there with their hands down, and the rope ends at their feet.

**What to build** (`css/scenes.css` `.work-crew`, `K.workCrewHtml` / `hangSvgHtml` in `js/ui/screens/common.js`):
1. Pulley (`.work-slot.is-hanging.is-pulley`): the person on the right grips the free rope end with both hands up
   and hauls it down in a short loop while `is-working`; the free end should run down into their hands (shorten
   it or end it at the hands, not on the ground behind them). On `work-done` the load rises (T74's hoist) as they
   pull.
2. Other hanging scenes (`is-hanging`, no pulley): the crew (pose `rope`, one per rope, on that rope's side)
   steadies the load: a hand on the prop or on the side rope (the egg basket's left rope at 180°, the spiked
   ball's side rope). No loose `.crew-rope` stub in any hanging scene.
3. Non-hanging scenes: exactly as today.

**Check:** `d_pulley_lift`, `d_prison_gate` (pulley), `d_egg_basket`, `d_shop_sign`, `d_fort_traps` (no pulley), and
`d_veg_cart` (not hanging), on the teacher screen at 1366×768 and the phone's own crew view (`classroom/js/play/scene.js`).

**Rules:** don't touch `server/`, `js/core/quest-days.js` (crew spots are lead work: ask in UPDATES.md if a spot is
wrong), `js/data/*`. Never animate `transform` on `#hgWorld` / `.scene-stage`.
Check: `npm test` (3 × `all passed`), `python tools/stamp.py`, and before committing `python tools/stamp.py --staged`.
Write in `handoff/UPDATES.md` what changed. Branch is `main`. Commit locally only if `git status` is clean when you start.
**STOP** after T75: the lead checks it on the live site.

## T74 [x] (design, owner asked 2026-12-18) Hanging objects hang in the work scenes (size M)
**Why:** the lead played "ตะกร้าไข่เหนือลาวา" on the teacher screen. The story says the basket hangs over lava on two
ropes, but in the encounter and work scenes the basket stands on the cliff ground like a crate. The same happens in
about 14 quest days (shop sign, slime swing, sacks on vines, lanterns, bell, spiked ball, lift cage, prison gate,
pulley lifts, egg basket). On a projector this is the first thing the class sees, before the question.

**The data is ready (lead did it):** a work target now carries `m.hang` = `{ ropes: [angles], pulley: bool }` or
`null` (`DH.hangOf(q)` in `js/data/characters.js`, from the scene's first question; angles in degrees, 0 = right,
90 = straight up, 180 = left; the board's own drawing of the same question uses these angles). It is on
`g.monster` in single player (`js/core/game.js`, zone-board work quests) and on the teacher view's `monster` in
classroom quest days (`server/game.js`). Examples: egg basket `[53, 180]`, slime swing `[90]`, prison gate `[90]` +
pulley, spiked ball `[45, 180]`.

**What to build** (`DH.Screens.monsterHtml` work branch in `js/ui/screens/common.js`, `css/scenes.css` `.work-slot`,
and the same prop in `js/ui/screens/stage-end.js`; the teacher screen uses the same helper through
`classroom/js/host/game.js` `monsterHtml`):
1. When `m.hang` is set, lift the prop off the ground (about one prop-height) and draw each rope from the prop's top
   ring out along its angle to the edge of the scene or a short way past the prop (an upward rope looks tied to
   something above the frame; a sideways one to something off to the side). Use the quest's rope look where you
   can: vine for sacks on branches, chain for the lift cage and the gate, rope otherwise (the question's `q.rs`
   says which; put it on `m.hang` if you need it and tell the lead what you added).
2. `pulley: true`: a small pulley wheel at the top where the rope turns.
3. A slow, small sway (a few degrees) while idle, using `rotate` or `translate`, not `transform` on `#hgWorld` /
   `.scene-stage`. When the work is done, the existing `work-done` animations should still read: for a hanging prop,
   a short lift or settle instead of the slide.
4. A shadow or glow on the ground under it, so it is clearly in the air (over lava: a warm glow).
5. `m.hang` null: exactly as today.

**Check on screens:** teacher screen at 1366×768 and 1920×1080, the zone board on a 375 px phone. Try
`d_egg_basket`, `d_slime_swing`, `d_prison_gate`, `d_fort_traps`, and one non-hanging quest (`d_veg_cart`).

**Rules:** don't touch `server/`, `js/data/questions.js`, `js/data/quest-days.js` or `js/ui/fbd-board.js`.
Some places still have no own background picture (owner makes those), so don't draw scenery behind the prop.
Check: `npm test` (3 × `all passed`) and `python tools/stamp.py`; before committing, `python tools/stamp.py --staged`.
Write in `handoff/UPDATES.md` what changed. Branch is `main`. Commit locally only if `git status` is clean when you start.
**STOP** after T74: the lead checks it on the live site.

## T72 [x] (design, owner asked 2026-12-17) Game-style "are you sure?" boxes instead of the browser's grey ones (size S)
**Why:** the class show is in early January. Today 6 buttons on the teacher's pages open the browser's own grey
`confirm()` box, which looks broken on the projector. Make one in-game box and use it for all 6.

**Where (each is a `confirm(...)` today; keep the same Thai words):**
- `classroom/js/host/game.js`: 👥 panel "🚪 เชิญออก" (kick a student mid-game) and "⏹ จบเกม".
- `classroom/js/host/selfpaced.js`: "จบเกม" in self-paced mode.
- `classroom/js/host/summary.js`: "ปิดห้อง".
- `classroom/js/lobby.js`: kick in the lobby, and "ปิดห้อง".
- `classroom/js/setup.js`: "เริ่มนับวันของห้อง … ใหม่".

**The box:** a dark panel in the game's style over a dimmed screen; title line, the message, two buttons:
a red/orange action button with the action's own word (เชิญออก / จบเกม / ปิดห้อง / เริ่มใหม่) and a quiet "ยกเลิก".
Esc and a click on the dim area = ยกเลิก; Enter = the action. Readable from the back of the room (1366×768 and
1920×1080) and fine on a 375 px phone. Put it in one shared helper, for example `DH.Ask(message, okWord)` that
returns a Promise<boolean>, in a new `classroom/js/ask.js` loaded by the pages that need it.

**Rules:**
- Each button keeps its job exactly: the action runs only after the action button; ยกเลิก does nothing.
- Never animate `transform` on `#hgWorld` / `.scene-stage` (AGENTS.md teacher-screen rule).
- Don't touch the server. Add a small test in `tests/lab.test.js` that the 6 files no longer call `confirm(`.
- Check: `npm test` (3 × `all passed`) and `python tools/stamp.py`. Write in `handoff/UPDATES.md` what changed.
- Branch is `main` now (not `wip/guild-update`). Commit locally only if `git status` is clean when you start.
**STOP** after T72: the lead checks it on the live site.

## T73 [x] (design, owner OK'd the story 2026-12-17) Art and films for the 10 new quests (size M)
**Why:** the lead added 10 new quests (2 per zone, `js/data/zones.js`) with 30 new questions (`js/data/questions.js`,
the last 30 entries) from `docs/story/new-quests-draft.md`. They work and use existing props for now. Make them look
like the rest of the game.

**1. Props** with `tools/props/build_props.py` (same pixel style and size rules as the existing props; preview with
`--preview`; never open `js/data/prop-sprites.js` itself): `fruit_crate` (crate of fruit for the squirrel pulley),
`sandbag`, `slime_swing` (small slime on a rope seat), `lift_cage` (iron cage, chain ring on top), `fort_gate` (barred
prison gate, 2 chain rings on top), `egg_basket` (basket holding a red dragon egg), `cart_back` (cart seen from behind,
for the tilted road). Then write in `handoff/UPDATES.md` which question ids should switch to which prop; the lead
changes the questions (don't edit `js/data/questions.js`).

**2. Quest films:** `js/data/cutscenes.js`, the 10 entries under "New quests (2026-12-17)" use existing scenes, sets
and acts (one new act `push_pair`). Re-stage them like T47: the right set pieces, the object doing what the quest says
(crates pushed in a row, pulley lift, sack swinging on a vine, sled + crate over the cliff pulley, two sleds tied,
lift cage, prison gate, egg basket over lava, cart on a banked road).

**3. Quest board:** each zone board now shows 5 quests (3 + 2 cards, `js/ui/screens/zone-board.js`, pick 2). Make
5 cards read well on a laptop and on a 375 px phone.

**Rules:** don't touch `js/data/questions.js`, `js/data/zones.js` grading or the server.
The FBD board drawing for the new questions (`pulleySvg`, `neighbourSvg` in `js/ui/fbd-board.js`) is lead work.
Check: `npm test` (3 × `all passed`) and `python tools/stamp.py`. Write in `handoff/UPDATES.md` what changed.
Branch is `main`. Commit locally only if `git status` is clean when you start.
**STOP** after T73: the owner plays the new quests.

## T71 [x] (design, owner asked 2026-12-14) Look of the 3 new pages: solo mode picker, practice mode, question library (size M)
**Why:** the lead built three new pages (commits 47ca63a, e0c909d, 22c8b77). They work and are on the live site,
but they only reuse plain cards and buttons. Make them look like the rest of the game. **Only the look changes:**
every page must do exactly what it does now.

**1. Solo mode picker** (`index.html`, opens first after "🎮 เล่นคนเดียว"; screen code `js/ui/practice.js` `renderPick`).
Two big cards: 📖 โหมดเนื้อเรื่อง and 🎯 โหมดฝึกโจทย์. Today it is two flat cards on an empty dark page.
Make it a proper game screen: a scene background (for example `assets/bg/bg_plaza.webp`, as the LOBBY uses),
cards that read as two clear choices on a projector and on a phone (375 px wide), a hover/press feel.
The small green "⏸ มีเกมที่เล่นค้างไว้" note on the story card must stay visible when it shows.

**2. Practice mode** (same file: `renderSetup`, `nextQuestion`, `submit`, `renderSummary`). Setup (pick 10/20/30/
ไม่จำกัด), one question with the FBD board, the result after submit (rows ✓/✗, key on the board, explanation),
and the summary (right/asked bar per topic, "ควรฝึกเพิ่ม"). Polish: the top bar (question count, ⏹ stop), the count
buttons, the result box, the per-topic bars on the summary. A short, calm feel when a result appears is fine.

**3. Question library** (`classroom/editor.html`, `classroom/js/editor/editor.js`, styles `classroom/css/editor.css`,
section "question library"). Tabs "📚 โจทย์ทั้งหมด" / "📦 ชุดโจทย์ของฉัน", the filter bar, the question rows
(stage, level, topic, badge 📚 ของเกม / ✏️ แก้แล้ว / 🧑‍🏫 ครูแต่ง, ⏱ time, buttons 👁 ดู ✏️ แก้ ↺ คืนค่าเดิม 🗑),
the opened picture + explanation, and the light edit form ("แก้โจทย์ของเกม"). Teacher's laptop and projector first.

**Rules:**
- Styles: `css/systems.css` (section "Solo start: mode picker + random practice", classes `pr-*`) and
  `classroom/css/editor.css` (classes `lib-*`, `ed-*`). You may change the markup inside the html strings of
  `js/ui/practice.js` and `classroom/js/editor/editor.js`, but **keep every `id` and `data-*` attribute** and
  every button's job: the code finds them by those (`prStory`, `prPractice`, `prGo`, `data-count`, `prSubmit`,
  `prStop`, `prModes`, `prAgain`, `prBoard`, `prResult`, `data-tab`, `data-peek`, `data-edq`, `data-reset`,
  `data-delq`, `libList`, `fText`, `ltSave`, …). Don't touch `js/core/practice.js`, `classroom/js/editor/store.js`,
  grading or the server.
- Never hint right/wrong before the player submits (the board and the page look the same for every answer).
- Teacher screen rule (AGENTS.md) does not apply here, but don't animate `transform` on the FBD board.
- Check: `npm test` (3 × `all passed`) and `python tools/stamp.py`. Write in `handoff/UPDATES.md` what changed.
- Commit locally only if `git status` is clean when you start (it is not today), so most likely don't commit.
**STOP** after T71: the owner plays the pages.

## T70 [x] (design, owner asked 2026-12-10) System architecture diagram, updated to today (size S)
**Why:** the owner shows the system's structure in the advisor presentation. The old diagram (dark background,
purple "Classroom server" box, green "Shared game core" box, 4 client boxes on top) is out of date: it says the
server runs only on the teacher's laptop, "36 questions", and lists cloud hosting as missing. Redraw it in the
same look and layout (it reads well), with today's facts below. The lead checked these facts on 2026-12-10.

**Output (new files, nothing else changes):**
- `docs/architecture/system-architecture.svg`: hand-written SVG, 1920×1080, real `<text>` (no outlined text),
  so the owner can fix a word later. Font: a common sans (e.g. `Inter, "Segoe UI", Arial, sans-serif`).
- `docs/architecture/system-architecture.png`: the same at 1920×1080, if you can render it on your side;
  if not, say so in UPDATES.md (the lead will export it).

**Look:** like the old one. Dark background (#1e1e1e-ish), rounded boxes with a thin light border, white bold
title + grey subtitle in each small box, a purple group for the server, a green group for the shared core,
straight thin arrows top → down. Readable on a projector: titles ≥ 28 px, subtitles ≥ 20 px at 1920×1080.
English labels, as in the old one.

**Content (use exactly these facts; you may shorten wording to fit):**
1. Top row, 4 clients:
   - **Student phone**: Code/QR join · FBD board · end-game review
   - **Teacher screen**: Setup & quest days · live game · results CSV
   - **Pack editor**: Teacher's own questions
   - **Solo player**: Static site (GitHub Pages), works offline
2. Server group (purple): title **Classroom server (Render cloud, or teacher laptop on LAN)**, small boxes:
   - **HTTP + WebSocket**: Real-time sync, no npm packages
   - **Rooms**: Join, reconnect, kick (`server/rooms.js`)
   - **Game loop**: Quest days, battles, pt, timer (`server/game.js`)
   - **Self-paced mode**: Each student their own run
   - **Cards & hearts**: Tactics (`server/tactics.js`)
   - **Pack checker**: Cleans teacher input
   (6 boxes: 2 rows of 3, or 1 row if it fits. File names are optional, drop them if crowded.)
3. Shared core group (green): title **Shared game core (one copy for class and solo)**, small boxes:
   - **FBD grading**: Angle tolerance 12–15°
   - **Adaptive picker**: Weights the class's mistakes
   - **Question bank**: 56 questions · 5 topics
   - **Quest days**: 24 quests
   - **Mistake codes**: 17 types
4. Arrows: Student phone, Teacher screen, Pack editor → server group; server group → shared core;
   Solo player → shared core directly (it does not use the server).
5. Footer line (grey): **Not in the system yet: accounts, database, magnitude grading**
   (cloud hosting is no longer missing: remove it). Optional small second line:
   *Progress is kept in the browser (localStorage); live rooms live in server memory.*

**Rules:** don't change any game file; no stamp or tests needed (docs only). Commit locally only if `git status`
is clean when you start (it is not today: the lead's/hero work is uncommitted), so most likely don't commit.
Write in `handoff/UPDATES.md` what you made and where.
**STOP** after T70: the owner checks the picture.

## T68 [x] (owner asked 2026-12-09) Story check: every quest's question texts must make sense in that quest (size M)
**Why:** one question is reused by several quests, and its text still carries the story of the quest it was first
written for (e.g. "จัดโกดังกิลด์" asked about a chest "ที่ก๊อบลินขโมยมา" in a forest). The owner wants every quest to
read as one sensible story. The lead already fixed 5 quests (`d_veg_cart`, `d_shop_sign`, `d_slime_swarm`,
`d_guild_storehouse`, `d_mountain_lanterns`) and the egg lines of `d_boss_dragon` — check those too, then all the rest.

**How to read what the class sees:** `node tools/quest-story.js` (or `node tools/quest-story.js <quest id>`). It prints
each quest's open/win/fail, every scene line, and each question's text + win/lose line AFTER the quest's own
overrides — `(quest)` marks an overridden field.

**What to check, per quest:**
1. Who/where: the question names the right place, NPC, monster and objects for this quest (no goblin in the guild
   storehouse, no "ราชาสไลม์" when the enemy is a ลูกสไลม์, no ป้ามิว on Cheche's mountain shop…).
2. Order: scene lines and questions follow each other in time (nothing used/rescued before it appears, nothing
   that already happened happens again).
3. The win/lose line after the reveal fits this scene (work scene = the job, fight = the fight).
4. The object on the board (`ob=` in the dump: the picture students draw on) matches what the text talks about.
   If it can't match by wording, write `[?]` in UPDATES.md instead of changing `ob`.
5. Thai reads naturally for a ม.4 student; no English leftovers.

**How to fix (rules — read carefully):**
- Fix ONLY in `js/data/quest-days.js`, with the scene's `text` field:
  `text: { <questionId>: { t: "...", win: "...", lose: "..." } }` (any of the three; a plain string = `t` only).
  See the existing ones (e.g. `d_guild_storehouse`) for the format. Scene `line`, quest `open`/`win`/`fail` may be
  reworded too.
- **Never change physics.** Keep every number, angle (and how it is measured: "จากแนวราบ" vs "กับแนวดิ่ง"),
  direction (ขวา/ซ้าย/ขึ้น/ลง), surface (ลื่นสนิท / ฝืด / ไร้แรงเสียดทาน), motion state (นิ่ง / ความเร็วคงตัว /
  เร่ง / ชะลอ / กำลังจะไถล), mass, and who pushes/pulls, exactly as in the bank question. When in doubt, copy the
  physics part word for word and change only the names/places around it.
- Don't touch `js/data/questions.js` (single-player uses those texts as they are) and don't change any `q` list,
  `ob`, `mon` or scene order.
- Never hint the answer in a text or line (no "ไม่มีแรงเสียดทานจึง…", no listing forces).

**Done when:** every playable quest read and fixed where needed; `npm test` → `all passed` ×3 (a test checks that
every `text` key is a question of its own scene and only uses t/win/lose); `python tools/stamp.py`.
In `handoff/UPDATES.md` list per quest what you changed (old → new in short) and every `[?]`.
`git status` is NOT clean (the lead's uncommitted work, including `js/data/quest-days.js`) → **don't commit**.
**STOP** after T68: the lead checks it and the owner reads it.

## T69 [x] (owner asked 2026-12-09: Antigravity does ALL of it) Student-test feedback: damage sign, angle labels, phone screens (size L) — do T68 first
**Read the feedback first:** `handoff/feedback/2026-12-09-user-comment.pdf` (7 iPad screenshots of the **student phone**
on the live site, handwritten Thai notes in orange; the same pages as pictures `handoff/feedback/2026-12-09-user-comment-pNN.png`).
Some screenshots are from before T67 (e.g. the "✅ ส่งแล้ว" screen); apply each note to the screen as it is now.
When the picture and this list disagree, the picture wins; ask in UPDATES.md (`[?]`).
Never write or repeat the test player's name from the screenshots anywhere.

### A. Damage sign on hits (owner's own note)
"When each hero hits the boss it shows '+damage' — shouldn't it be '−damage'?"
- Teacher battle (`classroom/js/host/battle.js`, the hit pops ~line 1097–1105 and the meteor pop ~line 783): a number
  over the **monster** is HP it loses → show `−N` (red/white hit style). The student's own gain is pt → show
  `+N pt` over that **hero** (small, green/gold), not over the monster. The total pop `-N` (~line 1147) stays.
- No-HP mode (`v.noHp`) and work scenes: nothing loses HP, so no number over the monster/object; only `+N pt` over
  each hero.
- Single-player (`js/ui/screens/battle.js`, reveal) has the same pops: same rule (monster `−N`, your `+N pt` if pt
  is shown there; leave single-player text otherwise).

### B. Show the angle θ on the board (owner's own note)
"Every question with an angled force has no θ in the picture, so it's hard to see at what angle the rope/force acts."
- Board: `js/ui/fbd-board.js` (used by phone, teacher and single-player). Today only the incline shows `θ = ia°`
  (~line 592). Ropes (`q.rp`, angles measured counter-clockwise from +x, e.g. `[45, 135]`) and given forces
  (`q.fa`, e.g. `[37]`, drawn by `appliedArrows`) have no angle mark.
- Add, for every rope in `q.rp` and every given force in `q.fa`: a small arc from the reference line to the rope /
  force line, at the object's anchor, plus a label like `37°` (same label style as the incline's θ box). Draw a short
  dashed reference line (horizontal, vertical or along the slope) so the angle is readable.
- **The reference must match the question text** (`q.t`):
  - text says "กับแนวดิ่ง" / "'แนวดิ่ง'" → measure from the vertical (e.g. `s5_egg_cage_2chain_60`: rope at 60° from
    horizontal is "30° กับแนวดิ่ง" → show 30° from the vertical);
  - text says "กับผิวลาด" / "เหนือผิวลาด" / "กับผิวทางลาด" → measure from the slope surface (rope angle − `q.ia`);
  - otherwise from the horizontal (the acute angle to the x-axis).
  The number shown must equal the number written in the question text; add a test in `tests/lab.test.js` that, for
  every bank question with `rp` or `fa`, each label number appears in `q.t` (list any that don't as `[?]` instead of
  guessing).
- Rope/force lines only — never draw angles or arrows for forces the student must find (N, f, W, components).
- Keep it readable on a phone: labels must not cover the object, the rope name tags ("เชือก 1/2") or each other;
  with the faded free-body scenery (`opts.freeBody`) the arcs/labels stay at full strength (like `ropeLabelsSvg`).

### C. Student phone screens (PDF pages) — `classroom/js/play/game.js`, `play/scene.js`, `play/tactics.js`, `classroom/css/play-game.css`
1. **p1 top bar:** remove the "วันที่ n · ฉาก a/b" chip. The score `⚔️ 0` → plain `0 pt` (no emoji). Rank `#5/7` stays.
2. **p1/p5 banner over the picture (work scenes):** keep only the quest name; remove the work bar and
   "แต้มงาน x / y".
3. **p1/p2/p5 card under the picture:** remove every "ฉาก n/m" (title line and the day chip next to "วันที่ 1"), and
   the line under "งาน: …" ("1 ข้อ · ต้องช่วยกันทำให้เสร็จ" etc.). Note on p2: whatever scene it is, don't say which
   scene number.
4. **p3 work-scene question:** remove the work-bar row; make the countdown timer row much more prominent (bigger,
   clear seconds); in **work scenes** don't show the tactics block at all (ultimate bar "ท่าไม้ตาย" + "การ์ดของคุณ")
   — cards/ultimates only in fight scenes.
5. **p4 scene-done card ("ผ่านฉากนี้แล้ว!"):** remove "ฉาก n/m"; the line "⚔️ ดาเมจสะสม 120" → "คะแนนของคุณ 120 pt".
6. **p6 after sending:** the big ✅ on the waiting screen → an hourglass (⌛, a gently turning/flowing hourglass is
   nice; CSS only). Same on the T67 locked-board state "✅ ส่งแล้ว รอครูเฉลย".
7. **p7 end summary on the phone:**
   - "⚔️ 554 ดาเมจรวม" → "554 pt" with label "คะแนนรวม" (no ⚔️). Use "pt" for points everywhere on the phone; keep
     "ดาเมจ" only where it really means HP (hearts/tactics texts).
   - **New, below the mistakes box:** every question of the game in order ("ข้อ 1 … ข้อ N"), each with its question
     text, a small board with a toggle **เฉลย / คำตอบของฉัน** (same look as the phone reveal: `FBD.mount` readOnly,
     the student's own arrows vs the key), and what this student got wrong on it (mistake labels + tip, or
     "✅ ถูกครบ"). A question the student didn't answer says "ไม่ได้ส่งคำตอบ".
   - Server: keep each answer's arrows in the player's log (`p.log` entries in `server/game.js` — add `place` for the
     first try) and send the list only in the end view for that player (`playerView`, phase FINAL/summary): per
     question `{ n, qid, t (as shown, incl. T66/T68 quest wording), key, place, codes, ok }`. Never send other
     students' answers to a phone, and never send keys before a question's reveal.
   - Tests (`server/test.js`): the end view of a player lists every question once, in order, with their own place;
     a player who skipped one gets it with no place.

**Rules:** don't change `js/data/questions.js`; never hint right/wrong before submit; teacher-screen motion uses
`translate`/`scale`, never `transform` on `#hgWorld` / `.scene-stage`; keep `npm test` green (`all passed` ×3) and run
`python tools/stamp.py`; update tests that check removed UI, don't delete tests of rules that still hold.
`git status` is NOT clean (the lead's uncommitted work) → **don't commit**. Write in `handoff/UPDATES.md` what you
did per item (A, B, C1–C7) and anything skipped and why.
**STOP** after T69: the owner plays it.

## T67 [x] (owner asked 2026-12-09: Antigravity does ALL of it, dev parts too) Teacher screen round 2: no-HP mode, question on reveal, partial pt, answer once, streak on the leaderboard, single-player home button (size L)
Do the 6 items in order. Items 1–5 are in the **classroom** game (`server/` + `classroom/`); item 6 is the only
single-player (`js/ui/`) change. When this text and the code disagree, write `[?]` in UPDATES.md and do the safe thing.

**Where things are (read before you start):**
- Room settings list: `classroom/js/setup.js` (the `opts` list around line 35: `cards`, `hideWrong`, `showCounts`,
  `autoNext`, `sound`; `syncOnly: true` hides an option in self-paced mode). Saved into `room.settings.opts`.
- Class game server: `server/game.js` — `scoreAnswer()` (pt of one answer, ~line 350), `workPoints()` (~line 181,
  work scenes), answer intake (~line 296: `g.answers.has(p.id)` already ignores a 2nd answer to the same question),
  work-scene retries (~lines 300–345: `g.tries`, `p.workRetry`, `retryText()`), monster HP / scene end
  (~lines 640–680: `m.hp <= 0`, `g.sceneResults`), `leaderboard(room, n)` (~line 860), views sent to screens
  (~lines 880–1010). Cards on: `server/tactics.js` `damage()` (~line 255) and hearts.
- Teacher screen: `classroom/js/host/game.js` (top bar, HP bar `#hgHp` ~line 203), `question.js` (QUESTION scene
  ~line 70, REVEAL scene ~line 190, streak chips ~line 147), `battle.js` (hits, "💥 พลาด 💔🔥" ~line 1116),
  `board.js` (pt leaderboard), `days.js` / `story.js` (scene result text).
- Phone: `classroom/js/play/game.js` (streak badge lines ~23 and ~65, send button + `sendAnswer` ~line 299,
  result text ~line 226), `classroom/js/play/scene.js` (hit text ~line 113).

### 1. "โหมดไม่ใช้เลือด" (no-HP mode) — new room setting
- Add to the `opts` list in `setup.js`: `{ id: "noHp", name: "โหมดไม่ใช้เลือด", note: "ไม่มีหลอดเลือดมอนและหัวใจ แข่งกันเก็บ pt อย่างเดียว ทุกฉากเล่นครบทุกข้อ", syncOnly: true }`. Default **off**.
  Off = everything exactly as now.
- On (server, `server/game.js` + `server/tactics.js`):
  - Monsters take no HP damage (pt is still counted per student exactly as normal); a fight or work scene ends only
    when its questions are used up, never early by HP. Every scene counts as finished/won
    (`g.sceneResults[...] = "done"`, win story text, no defeat/escape/"partial" ending).
  - With cards on as well: no hearts lost, no "exhausted" state, the monster's hit-back does nothing to hearts.
    Cards that change pt (double, etc.) still change pt.
  - Boss phases: don't move by HP; keep phase 1 the whole fight.
- On (screens): no HP bar in the teacher top bar (`#hgHp` empty, like work scenes), no HP/heart UI on the phone,
  no "HP x / y" text anywhere. Hit animations still play (the monster still flinches), and the pt pops still show.
  At the end of a fight's questions play the normal win/defeat-of-monster clip.
- Tests (`server/test.js`): a room with `noHp` plays a quest day to the end: every scene result is `"done"`,
  monster `hp` never changes, players' pt still go up on right answers.

### 2. Show the question on the teacher's reveal screen
- In the REVEAL scene (`question.js` ~line 198) put the question text `v.q.t` at the top of `.hq-text`, above the
  story line and "ตอบถูก x / y คน" — same look as the QUESTION screen (`<p>` inside `.hq-text`), so the teacher can
  explain the answer with the question in view. Same for the monster-fight reveal.

### 3. Partial answers get partial pt
Today: `scoreAnswer()` and `tactics.damage()` give **0 pt** when fewer than half the forces are right
(`acc < 0.5`), and `workPoints()` gives **0 pt** unless the answer is fully right (`acc < 0.999`). Owner: a partly
right answer must get some pt.
- New rule for pt (all three functions): any answer with `acc > 0` gets `round(baseDmg × acc × speed × streak ×
  job/card mults)`; `acc = 0` → 0 pt. Speed bonus applies to partial answers too. Crit stays fully-right only.
  Streak still grows only on a fully right answer and resets on anything less.
- Work scenes: `workPoints = round(baseDmg × acc)` (item 4 removes the retry, so the 0.7 retry factor goes).
- Keep the hit-back / hearts / class-shield rules on their current `half` (acc ≥ 0.5) thresholds — only pt changes.
- Phone and teacher text for a partial answer: "🟡 ถูกบางส่วน (x%) +N pt" instead of "💥 พลาด" (phone result
  ~line 226 of `play/game.js`, `play/scene.js` ~113, teacher hit pop in `battle.js`). Never before the reveal.
- Mastery/class stats keep using "fully right" as now (don't touch `js/core/mastery.js`).
- Tests: an answer with 1 of 3 forces right gets pt > 0 and < a fully right answer's pt; 0 forces right → 0 pt;
  a partial answer in a work scene gets pt > 0.

### 4. Kahoot mode (sync, "ทั้งห้องโจทย์เดียวกัน"): press send = final answer
- Owner: in the whole-class mode a student answers once and that's it. Today a wrong answer in a work scene comes
  back with hints and "🔁 ส่งอีกครั้ง". Remove that in sync mode: the first answer is final, no `p.workRetry`, no
  retry text, no hints before the reveal.
- After pressing send, the phone board locks (no dragging, buttons disabled) and shows "✅ ส่งแล้ว รอครูเฉลย"
  until the reveal. Server already ignores a second answer; keep it that way.
- Self-paced mode keeps its own flow (don't change `server/selfpaced.js` behaviour).
- Tests: in a sync work scene a wrong answer gets no retry (`v.retry` absent) and a second `answer` message for the
  same question is ignored.

### 5. Streak: show it on the leaderboard, not as a "bonus" during the question
- Remove the streak hints during play: phone badge "🔥 ถูกติดกัน n ข้อ" (`play/game.js` ~23 and ~65), the teacher's
  streak chips with "(×multiplier)" on the question screen (`question.js` ~147), and the "💔🔥n" streak-break pop
  in `battle.js` ~1116. Don't say anywhere that a streak gives extra pt. (The streak multiplier itself stays in the
  pt formula, just not advertised. The job perk text on the join screen stays.)
- Show it on the pt leaderboard after each question / quest (`board.js`, data from `leaderboard()` in
  `server/game.js` — add `streak` to each row): next to the name "🔥 n" when the student's current streak ≥ 2, and a
  small "💔" when a streak of ≥ 3 just broke on this question. Also on the phone's own result line if there is room.

### 6. Single-player: a way back to the home page (owner 2026-12-09)
- Today single-player (`index.html`) has no exit: from the character creator (or the town lobby) a player can't get
  back to the home page. The home page is the classroom landing `classroom/index.html` (Render's `/` redirects
  there; it links to single-player with "🎮 ฝึกเล่นคนเดียว").
- Add a "🏠 หน้าแรก" button that goes to `classroom/index.html` (a plain relative link — must work from `file://`,
  GitHub Pages and Render; no `fetch`, no `import`):
  - character creator `js/ui/creator.js` (top of the card, next to the title; small `btn-sec`/`btn-link` style);
  - town lobby `js/ui/screens/lobby.js` (beside "✏️ แก้ไขตัวละคร");
  - during a run: in the HUD strip (`DH.Screens.kit.hudBar` in `js/ui/screens/common.js`) as a small 🏠 icon that
    asks first with `confirm("ออกไปหน้าแรก? ...")` — say in the text whether the run is kept (check how runs are
    saved in `js/core/game.js` and write the true answer).
- This is the one single-player change in T67; nothing else in `js/ui/` changes.
- Test (`tests/lab.test.js`): the creator and lobby markup contain a link/button to `classroom/index.html`.

**Rules:** don't change `js/data/questions.js`; keep `npm test` green (`all passed` ×3) and run `python tools/stamp.py`;
update tests that check removed UI, don't delete tests of rules that still hold; teacher-screen motion uses
`translate`/`scale`, never `transform` on `#hgWorld` / `.scene-stage`. At the start `git status` shows only `handoff/TASKS.md` (this task) → commit everything
locally when done as `T67: teacher screen round 2` (don't push). Write in `handoff/UPDATES.md` what you did per item
number and anything you skipped and why.
**STOP** after T67: the owner plays it.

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

## T65 [x] (design, owner chose the modular set 2026-12-07) Modular hero: two walk fixes (size S)
The owner picked `art/heroes/sheets/modular/` as the hero format (the white-shirt `boy_base.png` is retired).
The lead assembled the 12 walk frames in the README's layer order (arms_back → body → pants → shirt → hair →
arms_front, shirt/hair moved down 1 px in the front step frames) and found two things to fix:
1. **Side stand frames (row 2 col 1 and row 3 col 1):** the back shows a 2–3 px black stripe. The body's outline
   and the vest's outline sit side by side (e.g. row 2 col 1, columns 26–27, rows 37–46). Make the vest cover the
   body's back outline there (one 1-px outline in the assembled picture), and make the side stand torso as deep
   as in the side step frames (body layer rows 40–44: stand is columns 26–36, steps 27–35 / 28–36) so the side
   walk doesn't thin out on the middle frame.
2. **Front step frames (row 0 col 0 and col 2):** the shoulders and arms are narrower than the stand frame, so the
   front walk "breathes" in and out. Keep the same shoulder width as the stand frame; only the arms swing
   (forward/back = a little up/down and shorter/longer, not inward).
- Same rules as T64 (64×64 cells, feet on row 58, `#140e14` 1-px outline, no magenta/pink/purple, no blur).
  Keep the hair/shirt strips and the per-frame offsets in `README.md` working; update the README if an offset changes.
- Re-make `preview_x5.png`. Don't change code, `js/`, `css/` or server files.
- Verify = `npm test` once + `python tools/stamp.py`. No browser. Stage only `art/heroes/sheets/modular/` and `handoff/`.

**STOP** — the owner looks at `preview_x5.png`.

## T64 [x] (design, owner asked 2026-12-07) Boy base walking sheet as clean 64-px pixel art (size M) — do this before T61
Heroes are now drawn as **pixel art at game size** and walk with real frames (the Stardew way: only the bald base
walks, hair and clothes follow it). Read `docs/art/hero-requests.md` (Thai; the template part is what matters) and
look at `art/heroes/template/sheet_preview.png`. Gemini made a draft the owner can't get right:
`art/heroes/sheets/drafts/boy_base_gemini.webp` (896×1200, about 4.7 screen px per art pixel, blurry, not on one grid).
Your job: turn it into the finished base sheet **`art/heroes/sheets/boy_base.png`** (replace the old 3-row file).

1. **Size and layout:** 192×256 RGBA, transparent background, 3 columns × 4 rows of 64×64 frames.
   Columns: left step · stand · right step. Rows: facing front · facing back · facing right · facing left.
   Every pixel is a real art pixel (no blur, no anti-aliasing, no half-tone edges): flat colours, 1-px dark outline,
   1–2 shading steps, the same few colours in every frame.
2. **Same body in every frame** (measured on the old base; guide lines in `art/heroes/template/sheet_guide.png`,
   lay it under your work): figure 41 px tall, head top row 18, chin row 36, shirt from row 37, **feet on row 58**,
   head centred on columns 22–41 (centre line between columns 31 and 32). In the step frames the head may dip 1 px.
   Front stand: the right fist (viewer's right) at about (41, 47); weapons are held there.
3. **Walks that read as walking:**
   - Front and back rows walk **straight** toward / away from the viewer: body square to the camera, legs
     alternate (the stepping foot 1–2 px lower), arms swing opposite the legs, forward/back only.
   - Right row: in profile facing right, a clear stride in the step frames.
   - **Left row: every frame faces and walks left** (nose and eye on the left, ear on the right). In the draft
     row 4 is mixed up. For this bald base you may start from a mirror of the right row, then fix the shading so the
     light falls the same way as in the other rows.
4. **Keep:** bald smooth head, the face and eyes of the draft, a **plain white T-shirt with short sleeves** (the game
   recolours this white to the outfit colour, so keep it white / light grey only), dark plain trousers, brown shoes,
   empty hands. **No magenta, purple or pink pixels** (they are cut out with the background).
5. Also save `art/heroes/sheets/boy_base_x5.png` (the sheet ×5 with NEAREST on a light grey background) so the owner
   can look at it.
- Don't change code, `js/`, `css/`, server files or the template. The lead will make the builder read the sheet.
- Check (instead of a test): `python -I -c "from PIL import Image; im=Image.open('art/heroes/sheets/boy_base.png'); print(im.size, im.mode)"`
  prints `(192, 256) RGBA`, and in each of the 12 frames the lowest non-transparent row is 58.
- Verify = `npm test` once + `python tools/stamp.py`. No browser. Stage `art/heroes/sheets/` and `handoff/`.

**STOP** — the owner looks at `boy_base_x5.png` first.

## T61 [x] (design) Quest days look: day cards, work crew poses, planner polish (size M)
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

## T66 [x] (owner asked 2026-12-08: Antigravity does ALL of it, dev parts too) Teacher-screen feedback from the advisor review (size L)
**Read the feedback first:** `handoff/feedback/2026-12-08-teacher-view.pdf` (12 iPad screenshots with handwritten
Thai notes; the same pages as pictures: `handoff/feedback/2026-12-08-teacher-view-pNN.png`). The list below is the
lead's reading of each page — when the picture and this list disagree, the picture wins; ask in UPDATES.md (`[?]`).
Files: setup page `classroom/host.html` + `classroom/js/setup.js` + `classroom/css/classroom.css`; teacher game
`classroom/js/host/*.js` (`game.js` top bar, `days.js` day/story cards, `question.js` question + reveal,
`summary.js` end screen) + `classroom/css/host-game.css`; points/leaderboard rules in `server/game.js`.

1. **p1 Setup page title:** "🏰 สร้างห้องเรียน" bigger.
2. **p1 Lesson type:** swap the two buttons — "📅 เควสรายวัน" first (left, the default, it matters more), "🗺️ ไล่ครบทุกเขต"
   second; move the whole row to sit right under the heading of box 1.
3. **p2 Mode + length boxes:** OK as they are.
4. **p3 Delete the hint line** "💡 ใส่ชื่อห้องด้านบน เกมจะจำว่าห้องนี้เล่นถึงวันไหนแล้ว" (keep the room-name memory itself).
5. **p4 "⚙️ ตั้งค่าเพิ่มเติม":** don't hide it in a fold — show its options (cards & ultimates, hide wrong names) out in
   the open like the other settings.
6. **p5 Quest picker cards:** show only the scene count ("3 ฉาก") — remove the topic chip and the ⚔️ มีมอน / 🛠️ ไม่มีมอน
   chip on every card (the group heading already says the topic).
7. **p6 Lobby top bar:** the room code + QR + URL block much bigger (students read it from the back of the room).
8. **p7 Day story card / top bar:** don't show "ฉาก n/m" (top-left label and under the story card). Take the green
   slime out of the day-1 background art (`assets/bg/` day picture: make a version without it, keep the name).
9. **p8 Scene card:** remove "ฉาก n/m" and the line about work points/class progress ("แต้มงาน … ทั้งห้องช่วยกัน…") —
   points are only per student.
10. **p9 Question screen (teacher):** remove the "ส่งแล้ว 0/1" bar and the grey line under it. Instead a **big round
    countdown** filling the empty left area: red ring, white number counting down (untimed: show how many have sent).
    Still never show right/wrong before the reveal.
11. **p11 Monster question:** same — drop the sent bar/line; keep the two warning boxes but put the countdown first.
12. **p10 Reveal screen:**
    - top bar: remove the work-points bar ("แต้มงาน 60/60") — it isn't tied to students' points;
    - remove the topic chip ("ดึงบนเมือกลื่น") and the "83 % ความแม่นยำ" + "⚔️ 70" numbers; instead show only
      "ตอบถูก x / y คน";
    - remove the explanation text box (yellow circle "จำเป็นต้องมีมั้ย?") and the "แสดงลูกศรที่ทั้งห้องวาด" checkbox
      (don't show those class arrows);
    - **new:** the teacher can drag forces onto the board here, like the student board, and switch between the key
      and the class's wrong answers (reuse `FBD.mount` — not readOnly — with the reveal toggle);
    - **points:** one currency only, **pt**; after each finished quest show a leaderboard of students' pt.
13. **p12 End summary:** first a **podium** (1-2-3 with names/heroes, plus the full ranking list beside it), then
    scrolling down a **dashboard**: class overview first, then per question the answer picture and for each force
    how many students placed it right (e.g. "W ✓ 18/25 คน, N ✓ 12/25, F ✓ 20/25").

Rules: don't change `js/data/questions.js`; keep `npm test` green (update tests that check removed UI, don't
delete tests of rules that still hold); teacher-screen motion uses `translate`/`scale`, never `transform` on
`#hgWorld` / `.scene-stage`. Note: 3 lab tests about work rounds ("the crew stands at its spots…") need T61's
uncommitted files — they pass in the working tree. `git status` is not clean (T61 + lead's work), so **don't commit**.
Write in `handoff/UPDATES.md` what you did per item number, and anything you skipped and why.
**STOP** after T66: the owner plays it.
