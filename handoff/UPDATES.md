# Worker updates (newest first)

Add one entry per task at the top, ≤ 12 lines, in this shape:

```
### T<n> — <title> — DONE | PARTIAL | BLOCKED — <YYYY-MM-DD>
- Changed: <files, short>
- Tests: npm test → <all passed | what failed>; stamp: <ok | warnings>
- Checked: <what you looked at in the browser, or "n/a">
- Decisions: <choices the task left open, 1 line each>
- Questions for lead: <or "none">
- Commit: <hash | not committed (why)>
```

---

### Lead fix: hanging loads hang from the painted beam — 2026-12-20
- Owner asked (after the lead's check of all 27 hanging scenes: every rope ran up into the empty sky). The street
  backdrop `bg_guild_side` has a bracket and chains painted in, but the sign hung off to its right.
- `hangBgs` in `js/data/quest-days.js` (like `slopeBgs`): `at` = where the ropes are tied (beam underside), `ring` =
  how high the load's hang point hangs, `span` = the beam's ends. `K.hangFit` (`js/ui/screens/common.js`, run by
  snapCrew) moves the slot under `at`, lifts the load to `ring` (higher if slanted ropes would end past the beam),
  ends every overhead rope on the beam's line, stops a pulley's post there and swings the load from it.
- Owner: a rope ending on the bare beam still looked stuck to the air; the angle need not be exact. Now `hooks`
  (the painted chain ends) take two slanted ropes, each to the hook on its side, the load hanging `drop` below them.
  A load on one rope (the swings, the straight-up sign): owner picked "hang straight down from a chain end" (a
  slanted rope from a chain end looked odd, one from the bare beam was off the chains). The scene then shows no
  rope angle; the FBD board does. Without hooks a single rope still pivots on `at` at its angle.
- Measured `bg_guild_side`. Checked the 6 street scenes (shop sign ×3, slime swing ×3) on the phone and a 1280×720
  teacher screen; a pulley scene without a painted beam and the 53° slope are unchanged. Test: hang points well formed.
- Still floating: 21 scenes wait for `bg_tree_village`, `bg_forest_branch`, `bg_fort_hall`, `bg_lava_nest`
  (docs/art/bg-requests.md #4, #5, #9, #10); the 4 snowy lantern scenes have no place set.

### Lead check: painted slopes on the teacher screen — 2026-12-20
- Rechecked the slope scenes with a crew on the teacher screen (the T80 round-2 pictures had only been checked on
  the phone): d_stolen_goods #2, d_supply_sled #1, d_open_path #0/#1, d_hoard #0, d_egg_carrier #1. All stand on
  the painted slope.
- Fixed d_open_path #0 (53°, a flat shield-sled): the puller's hands are higher than the sled, so a rope drawn
  exactly parallel to the slope passed over it and stopped in mid-air. Now, when the parallel rope misses, it is
  tied to the prop's uphill part at the angle nearest the slope (56–57° on both screens). Scenes whose rope already
  meets the prop are unchanged (checked: 37°, 30°, 37°, 50° exact).
- Note for testing: a crew hero needs a real `look`, or it can't take the pulling pose (no hands to measure).
- Owner: the hero still floated on the 53° slope. The painted picture and the hidden ramp match; the hero rested
  on its nearest pixel (the uphill toe), so on a steep slope the whole body hung out over the drop. Now
  `footRest` rests the middle of the feet on the surface (the uphill foot digs in a little), the same rule in the
  walk's `--trek-drop` (it had lifted the hero back up by 13px), and a painted slope keeps rising past the hidden
  ramp's top. Checked at phone size and on a 1200px stage: all six crew slope scenes stand on the slope.
- Testing note: freeze animations at time 0, then snapCrew, then jump to the end (the game places the crew before
  the walk; snapping at the end mixes the walk length into the placement).

---

### Lead fix: the barrel had no picture — 2026-12-20
- While waiting for the image quota I looked at all 69 work steps at phone size. `d_lift_cage` steps #0 and #2
  use `ob: "barrel"`, which `build_props.py` never drew, so both screens showed a broken image. Drew `barrel`
  (bulging staves, two iron hoops, lid) and added a test: every quest-day work object must have a prop picture.

---

### Lead review of T81 (first 2) — 2026-12-20
- `build_props.py` now takes `art/props/<name>.png` when it exists (`fit_drawn`: fitted into the coded sprite's
  box, same floor line, area-averaged to 64×64, crisp alpha). Rebuilt: `chest` and `fruit_crate` are drawn now.
- Checked at phone size: the chest in the goblin forest (`d_stolen_goods` #1) and the hanging fruit crate on the
  pulley (`d_pulley_lift` #0). The chest fits the backdrop far better; the fruit crate is close to the old one,
  which is fine. Keep going with the same prompt once the quota is back.

---

### T81 — Work objects drawn as richly as the backdrops — PARTIAL (BLOCKED: HTTP 429 quota) — 2026-12-20
- Changed: `art/props/chest.png`, `art/props/fruit_crate.png` (both `1024×1024` true RGBA transparent PNG, no background/ground/shadow), `handoff/{TASKS,UPDATES}.md`
- Tests: n/a (no code changes requested)
- Done (2/37): `chest` (great wood grain, riveted gold bands, keyhole clasp, top-left light, matching `bg_gob`), `fruit_crate` (vivid fruit highlights + nailed slat crate; crate grain simpler than `chest` — worth checking if rich enough).
- Blocked at (35/37 left): `chest_gold`, `veg_cart`, `veg_crate` hit `RESOURCE_EXHAUSTED (HTTP 429)`, quota resets in ~4h24m (~21:17+07:00). Resume order: `chest_gold, veg_cart, veg_crate, sack, trunk, wooden_beam, cage_wood, sled, boulder, stone_block, lantern, shop_sign, anvil, bell, iron_ball, spiked_ball, mine_cart, lift_cage, fort_gate, lava_rock, crystal_shard, dragon_egg, egg_basket, shield_sled, cart_back, slime_swing, slime → slime_awake/slime_ko (pass slime.png as ref), cage, goo_ball, cart, water_bucket, hay_bale, sandbag`.
- Good news for resuming: with `"transparent"` in the prompt, `generate_image` returns true `1024×1024` RGBA PNGs (`alpha=0` background) directly — no background removal needed!
- Commit: not committed (lead has uncommitted work, per T81 instruction)

---

### Lead review of T80 round 2 — 2026-12-20
- All 11 picks are in `assets/bg/` as `.webp`. Every slope is within 2° of its question, so all 11 painted slopes are in now.
- The snow set (#23, #6, #7, #14, #15, #16) came out painted, not pixel art. The lead pixelized it (6-px cells,
  48 colours) so its pixel size matches the other backdrops. The originals stay in `handoff/bg-slopes/try/`.
- Measured into `slopeBgs`: toe (0.600, 0.825) for ice 30/37, moss 37, goblin wood 37 and obsidian 53. On the thick
  decks the line runs mid-deck: lava 37 (0.600, 0.794), lava 53 (0.600, 0.804) and cliff 15 (0.600, 0.799).
- Zone 3 now uses `bg_snow_peak` instead of `bg_fen`: `js/data/stages.js` (fights, solo stage 3, zone-3 work scenes
  without their own picture) and `js/data/scenes.js` (`mountain`).
- Checked all 8 new slope scenes at phone size: every load and hero stands on the painted slope. Also checked a
  stage-3 fight on the snow backdrop.

---

### T80 (round 2: snow peak + remaining 7 slopes + #6/#7/#14) — DONE — 2026-12-20
- Changed: saved 11 PNGs (`1344×756`, native) in `handoff/bg-slopes/try/` (nothing placed in `assets/bg/`), `handoff/{TASKS,UPDATES}.md`
- Tests: n/a (no code changes requested)
- Picks (in T80 final order; angles checked on `1344×756` 5%-grid sheet + guide ±3° overlays; `<ANGLE>`/`<END>` prompt worked on 8/8 slope rows!):
  - #23 `bg_snow_peak_a.png`: flat snowy pass at `y≈82%`, moon rays & peak, rock crags at far edges, zero forest — used as ref `[0]` for #6/#14/#15/#16/#7.
  - #6 `bg_snow_path_a.png`: same peak style + cabin/campfire/single pine on right cliff (`x≈78–86%`), flat plain snow `y≈78–100%`, zero forest.
  - #14 `bg_slope_ice_30_d.png`: ~30.6° (+0.6°), smooth shiny blue ice, matches `bg_snow_peak_a`, zero forest.
  - #15 `bg_slope_ice_37_d.png`: ~37.5° (+0.5°), cracked frozen lake left + smooth shiny ice slope rising right, zero forest.
  - #16 `bg_slope_moss_37_d.png`: ~37.2° (+0.2°), **caveat:** top edge has a snow cap while rough grey rock + green moss show on the front/side face (`_e` asking for bare rock/moss on top hit HTTP 429, resets ~4h56m).
  - #7 `bg_ice_lake_a.png`: overhanging rock ledge tip at `x≈29%` (target ~30%), shiny cracked ice floor `y≈78–100%`, zero forest.
  - #12 `bg_slope_gob_wood_37_d.png`: ~36.7° (−0.3°), wooden plank ramp with dark oil sheen, solid dirt beneath, zero clutter.
  - #19 `bg_slope_lava_37_d.png`: ~36.7° (−0.3°), rough porous volcanic rock, clean sky, zero clutter.
  - #20 `bg_slope_lava_53_d.png`: ~51.3° (−1.7°), glowing lava pit far left, steep volcanic rock climbing to top edge `x≈96%`.
  - #21 `bg_slope_obsidian_53_d.png`: ~52.8° (−0.3°), smooth glassy black obsidian + crystal shards (original `bg_dragon` mid-ground ledge sits separated behind dark fog; front edge razor sharp).
  - #22 `bg_slope_cliff_15_e.png`: ~15.7° (+0.7°), parallel cliff road front/back edges from `x≈0.60` to right edge (`_d` rejected at ~20°).
- Commit: not committed (lead has uncommitted work, per T80 instruction)

---

### Lead review of T80 (first round) — 2026-12-20
- #13 `gob_hill_30_a`, #14 `ice_30_a`, #17 `fort_30_a` are in `assets/bg/` as `.webp` (128–164 KB) and measured into
  `slopeBgs`: toes (0.606, 0.831), (0.604, 0.841), (0.582, 0.799), all 30°. Checked `d_goblin_scout` #0,
  `d_supply_sled` #1 and `d_fort_traps` #2 on the teacher screen, and the fort on the phone: loads stand on the
  painted slope. The fort's thick 3/4 deck is fine: the line runs along the middle of the deck.
- Your end-point idea is in the prompt now (`<ANGLE>` / `<END>` table in `docs/art/bg-requests.md`). T80 is open
  again for the 7 rows left.
- Owner: #14 `ice_30_a` does not fit (deep forest + ice mountain), so it is out of `assets/bg/` again; zone 3 is
  a snowy mountain, and the snowy rows now start from a new `bg_snow_path` (see T80).
- `server/test.js`: the "quest with no place keeps its zone background" check moved to `d_boss_goblin`, since
  `d_goblin_scout` now has its painted slope.

---

### T80 — Remaining 10 slope backdrops — PARTIAL (BLOCKED: HTTP 429 quota) — 2026-12-20
- Changed: `handoff/bg-slopes/try/bg_slope_{gob_hill_30,ice_30,fort_30}_a.png` (all 1344×756; nothing placed in `assets/bg/`), `handoff/{TASKS,UPDATES}.md`
- Tests: n/a (no code changes requested)
- Model/prompts: `image-generator` (`generate_image`, 16:9), exact `[0] assets/bg/<Ref>.webp`, `[1] handoff/bg-slopes/<Guide>.png`, verbatim `docs/art/bg-requests.md` prompt with only `Scene:` changed (bracket notes stripped; #20 `#22` used text before first bracket). Hit `RESOURCE_EXHAUSTED (HTTP 429)` during `_b` batch (resets in ~4h36m); marked `[?]`.
- Picks / status (checked against scaled guide lines ±3°):
  - #12 `bg_slope_gob_wood_37`: NO usable try (`_a` rejected: ~25–26° too shallow, 3/4 plank bridge + drop/recess; `_b` 429).
  - #13 `bg_slope_gob_hill_30`: pick **`_a`** (~29.4°, straight grass/dirt hillside from `x≈0.60`, clean open sky, zero clutter).
  - #14 `bg_slope_ice_30`: pick **`_a`** (~29.5° top edge, unmistakably smooth shiny blue ice; slight 3/4 band width & minor dip near `x≈0.60`; `_b` 429).
  - #15 `bg_slope_ice_37`: NO usable try (`_a` rejected: ~25° too shallow, though ice reads great; `_b` 429).
  - #16 `bg_slope_moss_37`: NO usable try (`_a` rejected: ~26° + flat plateau/mushrooms; `_b` rejected: ~27° too shallow, though moss/rock looks great).
  - #17 `bg_slope_fort_30`: pick **`_a`** (~30.2–30.4°, parallel stone-block ramp up to tower door landing on right; slight 3/4 band; `_b` 429).
  - #19 `bg_slope_lava_37`: NO usable try (`_a` rejected: ~28° too shallow + loose rocks on slope/path; `_b` 429).
  - #20 `bg_slope_lava_53`: NO usable try (`_a` rejected: ~44° too shallow; `_b` 429).
  - #21 `bg_slope_obsidian_53`: NO usable try (`_a` rejected: ~32° too shallow + raised cliff/nest ledge behind; `_b` 429).
  - #22 `bg_slope_cliff_15`: NO usable try (`_a` rejected: curved 3/4 road deck rising above +3° + boulders on right; `_b` 429).
- Note for lead: all 3 `guide_30` rows hit ~30° on try `_a`, while 4/4 `guide_37` tries stuck to ~25–28° and both `guide_53` tries stayed ≤44° — consider adding explicit exit height/x coordinates (like T79 `_b` did for 30°: `near y=41%`) to the prompt for 37° (`y≈28%` right edge) and 53° (`x≈95%` top edge) once quota resets.
- Commit: not committed (lead has uncommitted work, per T80 instruction)

---

### Lead review of T79 — 2026-12-20
- `_b` won (the owner's Gemini-app try put the slope at ~25° and behind a big raised ledge). It is in the game as
  `assets/bg/bg_slope_lava_30.webp` (1344×756 kept; 138 KB). Measured on the picture: floor at 77.8% height, bend at
  58.8% width, 30° along the middle of the rock deck → `slopeBgs.bg_slope_lava_30 = { toe: [0.588, 0.778], deg: 30 }`.
  Checked `d_hoard` (chest dragged up 30°) on the teacher screen and the phone: chest and heroes stand on the deck.
- Native size is fine: no resize needed. Your `_b` extra lines (strict side view, one sharp edge, open air above)
  are what made it work; the next slope pictures should use the same prompt plus those lines.

---

### T79 — First slope backdrop with image tool: `bg_slope_lava_30` — DONE — 2026-12-20
- Changed: `handoff/bg-slopes/try/anti_lava_30_{a,b,c}.png` (converted losslessly from `generate_image` JPGs to PNG; nothing placed in `assets/bg/`), `handoff/{TASKS,UPDATES}.md`
- Tests: n/a (no code changes requested)
- Model & tool: `image-generator` subagent (`generate_image`, described only as "powered by Nano Banana"; no exact model version string exposed). Tool only accepts `AspectRatio` (`"16:9"` used), `ImageName`, `ImagePaths`, `Prompt` — no size/format parameter (outputs native `1344×756` JPG; kept native resolution when saving PNG without upscaling).
- References passed: `ImagePaths` array in exact order `[0] C:\Users\User\OneDrive\Documents\dragon hero\assets\bg\bg_dragon.webp`, `[1] C:\Users\User\OneDrive\Documents\dragon hero\handoff\bg-slopes\guide_30.png`.
- Exact prompts sent:
  - Base prompt (`_a` verbatim): `"Make a new background in exactly the same pixel-art style, pixel size, colours and lighting as the first picture.\nUse the second picture only as the layout of the ground: the ground is flat along the white line, then rises in ONE\nstraight slope along the red line up to the right edge, at exactly that angle. Under the slope is solid ground down\nto the bottom edge. Nothing stands on the slope or on the flat ground. Do not draw the lines or the flat colours of\nthe second picture. 16:9, no characters, no animals, no text.\nScene: Dragon's nest inside a volcano. The slope is rough, matte, porous volcanic rock. Lava glows in the far\nbackground on the left; the flat ground in front is solid dark rock."`
  - `_b` appended verbatim: `"\nStrict 2D side-view camera (no 3/4 oblique road perspective, no floating bridge, no second ledge behind the slope, no cave wall cut into the ramp). The top silhouette of the foreground ground is ONE sharp continuous edge: flat horizontally from x=0 to x=60% near y=82% from the top, then angling straight up-right at exactly 30 degrees to the right edge near y=41% from the top. Everything below that edge down to the bottom edge is solid dark rock with pixel-art strata and cracks. Everything immediately above the right slope is open smoky dark cavern air so the 30-degree slope edge is unmistakable."`
  - `_c` appended verbatim: `"\nCrisp chunky 16-bit pixel art matching the exact texel size and muted grey-brown palette with warm orange ember rim light of the first picture. Pure flat side-scroller elevation: a single flat dark-rock floor across the bottom-left ending at the bend at 60% width, meeting a single straight uninterrupted 30-degree volcanic rock ramp climbing to the right border. Solid volcanic cliff rock fills 100% of the triangle under the slope down to the bottom edge — no overhang, no black gap, no bridge, no upper cliff platform or rocks sitting on the slope. Far background shows smoky volcano haze, dark stalactites high overhead, and distant glowing lava river far on the left only."`
- File sizes (`bg_dragon.webp` = `1376×768`, `218,918 B`; `guide_30.png` = `1376×768`, white `x=0..825 y=632..636`, red `(824,632)→(1375,315)` `29.91°`, `59.88%` from left, `82.29%` from top):
  - `anti_lava_30_a.png`: `1344×756`, `1,190,895` bytes (`anti_lava_30_a_1797717345474.jpg`)
  - `anti_lava_30_b.png`: `1344×756`, `1,260,795` bytes (`bg_dragon_slope_30_1797717427088.jpg`)
  - `anti_lava_30_c.png`: `1344×756`, `1,251,599` bytes (`bg_dragon_slope_30_1797717428874.jpg`)
- Own look (checked overlaid with `guide_30` white/red lines):
  - `_a`: flat front rim matches white height (`~82%`), slope starts near `60%` and tracks `~30°`, **but** levels off at the cave mouth on the right, adds a dark void under the ramp, and places a second cliff ledge behind it. Pixel shading slightly softer than `bg_dragon`.
  - `_b` (**strongest**): flat lip matches white height (`~82%`), **one uninterrupted straight `~30°` slope** from `~60%` right up to the right edge (`~41%`), red line hugs the front lip closely, **100% solid rock beneath** down to bottom edge. Slight 3/4 path thickness remains (narrow rock deck like `bg_dragon`), dragon nest sits distant behind (clear of slope). Pixel grain/outline/palette match `bg_dragon` closest of all 3.
  - `_c`: clean empty ground/slope with solid rock underneath and good dark outlines, **but** bend starts slightly right (`~64%` front edge) and red line runs down the middle of the deck surface rather than the front lip; mid-ground shading slightly smoother than `bg_dragon`.
- Questions for lead: native `generate_image` cap is `1344×756` (32×12 px smaller than `bg_dragon`'s `1376×768`, exact 16:9); tell us if you want `_b` resized or left native before moving to `assets/bg/`.
- Commit: not committed (per T79 instruction; lead has uncommitted work).

---

### Lead review of T78 — 2026-12-19
- Ramp looks right on the teacher screen and the phone. Answered the snapCrew question: the lead now rests each hero on
  the ramp (nearest drawn pixel touches the surface) and measures `--slope-lift` so the tilted prop's own drawn
  bottom (wheels, runners) rests on it; your lift formula stays as the starting value.
- Angled ropes on a ramp: the puller stands a step up the slope and the rope meets the prop at the question's angle.
- A level push on a slope is one pusher now (`crewFor`); a horizontal rope from up the slope missed the load.
- Ramp look (`rampKindOf`): it follows the backdrop actually shown, and the zone's stage decides only when there is no
  backdrop name. `bg_fen` is a dark forest, so it gets wood; ice comes from snow/ice place names
  (`bg_snow_path`, `bg_ice_lake`) once those pictures exist. The hanging `is-lava` uses the same rule.
- Owner 2026-12-20: a drawn ramp never matched the backdrops (pixel size, landscape). Slope scenes now ask for
  backdrops with the slope painted in (`docs/art/bg-requests.md` #12–22, the owner makes them with Gemini from
  `handoff/bg-slopes/guide_<deg>.png`). With one of those as the scene's backdrop (`slopeBgs` in
  `js/data/quest-days.js`), the slot is `.is-painted`: the drawn ramp stays for measuring but is hidden, and
  `K.rampFit` moves the slot so its ramp line lies on the painted one. Without the picture, your ramp shows as before.

---

### T78 — Work objects on a slope stand on a drawn ramp — DONE — 2026-12-19
- Changed: `js/ui/screens/common.js`, `css/scenes.css`, `tests/lab.test.js`, stamped HTMLs, `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js` w/ T78 suite, `tests/mastery.test.js`); `python tools/stamp.py` → stamped `css/scenes.css?v=2e3821cd` and `js/ui/screens/common.js?v=a368bc07`
- Checked: n/a browser (`AGENTS.md` rule); verified `node --check`, all 17 slope quest-day scenes (`15°`, `30°`, `37°`, `53°`) and solo zone slopes, `prefers-reduced-motion`, and `<= 640px` phone scaling (`--slope-k: 0.75`).
- Decisions: Rendered biome-matched pixel-art SVG wedges (`ice`, `wood`, `stone`, `lava`) via `rampSvgHtml` inside `.work-slot.is-slope` from floor apron (`x=-64..xToe, y=92`) up-right to `x=148` at `--slope`; lifted & tilted `.work-prop` and `.monster-shadow` by `--slope-lift = round(12 + 38 * sin(deg))` with `rotate: calc(-1 * var(--slope))` so tilted bottoms meet `y_surface(x) = (85 - lift) - (x - 48) * tan(deg)` cleanly; updated `workSlopeSlideR/L` and `workSlopeTrekR/L` / `workSlopeCrewR/L` to follow `(--slope-cos, - --slope-sin)`.
- Questions for lead (snapCrew observation): Since `K.snapCrew` reads layout `inSlot(prop)` (ignoring CSS `translate`/`rotate`), `ground` stays at flat floor `y≈85`: `side-L` stands `~lift` px low at the left toe while `side-R` (`pull`) stands sunk behind the uphill wedge instead of at `y_surface(x)`; on uphill `is-slope`, placing `crew` feet on `Math.min(85, y_surface(x))` puts both pushers and pullers cleanly onto the ramp surface.
- Commit: not committed (`git status` had 28 pre-existing/lead uncommitted files when T78 started; kept clean per AGENTS.md rule).

---

### T76 — The rope goes into the hero's own hand: no extra hands — DONE — 2026-12-18
- Changed: `js/ui/screens/common.js`, `css/scenes.css`, `tests/lab.test.js`, stamped HTMLs, `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js` w/ T76 suite, `tests/mastery.test.js`); `python tools/stamp.py` → stamped `css/scenes.css?v=27226eaf` and `js/ui/screens/common.js?v=b31be510`
- Checked: n/a browser (`AGENTS.md` rule); verified `node --check` and hand-anchor geometry (`DH.HEROES.hand = [43.5, 43]`, `mboy = [41.5, 48]`) on desktop (`640×480`) and phone (`<= 640px`, `--hang-lift: 60px`).
- Decisions: Removed `.crew-hands`, `workPulleyHands`, and `workSteadyHands` completely (`K.workCrewHtml` keeps `noWeapon: true` only); ended pulley's free rope directly in the right crew's own flipped fist at `(100, 130)` inside `.hang-free-rope` (no floating knot), animating whole-sprite dip-and-lean pull (`workPulleyPull`) plus one big hoist haul (`workPulleyBigHaul`) synchronized with `.hang-free-rope` scaling from the pulley rim (`72.9% -45.8%`) so the rope stays in the hand as the load rises; non-pulley hanging crew stands braced and watching (`workWatchL`/`workWatchR`); moved non-hanging `.crew-rope` to start at the hand anchor (`right/left: 34%`, `bottom: 43px`, mobile `36px`).
- Questions for lead: none
- Commit: not committed (`git status` had 21 pre-existing/lead uncommitted files when T76 started; kept clean per AGENTS.md rule).

---

### T75 — The work crew holds the ropes T74 draws — DONE — 2026-12-18
- Changed: `js/ui/screens/common.js`, `css/scenes.css`, `tests/lab.test.js`, stamped HTMLs, `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js` w/ T75 suite, `tests/mastery.test.js`); `python tools/stamp.py` → stamped `css/scenes.css?v=358b5fd1` and `js/ui/screens/common.js?v=abbc554e`
- Checked: n/a browser (`AGENTS.md` rule); verified `node --check`, `crewFor` positions across all 27 hanging work questions, and alignment on `640×480` projector & `<=640px` phone (`classroom/js/play/scene.js`).
- Decisions: Ended pulley's right-side free rope at `(84, 106)` with a knot cap instead of extending behind the feet; emitted tinted `.crew-hands` (`--skin`/`--sleeve`) in `K.workCrewHtml` for `pose="rope"`, hidden outside `.work-slot.is-hanging` so non-hanging scenes stay identical; on `.is-pulley` the right crew grips up high and hauls downward (`workPulleyPull` + `workPulleyHands`) while the load hoists (`workHangHoist`); on non-pulley hanging scenes crew steadies the load or `180°` side rope (`y=66`), with loose `.crew-rope` / `.pose-rope::before` stubs hidden.
- Questions for lead: none (`d_vine_sack[2]` returns `push` + `pull` from `crewFor` due to horizontal `F`; `.crew-rope` is hidden inside `.is-hanging` so no loose rope stub appears).
- Commit: not committed (`git status` had 14 pre-existing/lead uncommitted files when T75 started; kept clean per AGENTS.md rule).

---

### T74 — Hanging objects hang in the work scenes — DONE — 2026-12-18
- Changed: `js/data/characters.js`, `js/ui/screens/common.js`, `js/ui/screens/stage-end.js`, `classroom/js/host/game.js`, `css/scenes.css`, `tests/lab.test.js`, stamped HTMLs, `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js` w/ T74 suite, `tests/mastery.test.js`); `python tools/stamp.py` → stamped all 5 changed files (`all stamps up to date` on verify)
- Checked: n/a browser (`AGENTS.md` rule); verified `node --check` across all edited JS and SVG/CSS behavior for `hang: null`, pulley, twin-ring (`shop_sign`/`fort_gate`), side-rope (`180°`), lava glow, and `<=640px` scaling.
- Decisions: Added `rs` (`q.rs` or `"vine"` for branch sacks, else `"rope"`) to `DH.hangOf(q)` on `m.hang` (`js/data/characters.js`) so teacher & solo screens share `rope`/`vine`/`chain`/`goo` styles; `worldKey(m)` in `classroom/js/host/game.js` now keys on `m.hang` & `m.bg` so multi-scene quest days swap ropes/pulley between scenes; `QUEST_DONE` (`stage-end.js`) reuses `K.monsterHtml`; lifted `.work-hang-unit` with `rotate`/`translate` sway/lift/settle (no stage `transform`) and warm lava ground glow when over lava.
- Questions for lead: none (added `rs` to `DH.hangOf(q)`'s `m.hang` return object; existing `.ropes`/`.pulley` assertions pass unchanged).
- Commit: not committed (`git status` had 28 pre-existing/lead uncommitted files when T74 started; kept clean per AGENTS.md rule).

---

### T73 — Art and films for the 10 new quests — DONE — 2026-12-17
- Changed: `tools/props/build_props.py`, `tools/props/preview.png`, `js/data/prop-sprites.js`, `js/data/scenes.js`, `js/data/cutscenes.js`, `js/ui/screens/zone-board.js`, `css/scenes.css`, `tests/lab.test.js`, stamped HTMLs, `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js` w/ T73 suite, `tests/mastery.test.js`); `python tools/stamp.py` → `all stamps up to date`
- Checked: n/a browser (`AGENTS.md` rule); inspected `tools/props/preview.png` (all 42 props).
- Prop switches for lead (`js/data/questions.js`): `s1_swing_low/30/top_37` → `slime_swing`; `s2_pulley_crate_rest/up/floor` → `fruit_crate` (`sandbag` built for counterweight); `s4_lift_cage_chain` → `lift_cage`; `s4_gate_pulley_up/2chain/2chain_dec` → `fort_gate`; `s5_egg_basket_held/swing/dec` → `egg_basket`; `s5_bank_cart_ideal/slow/fast` → `cart_back` (`s1_crates_*`, `s2_vine_sack_*`, `s3_cliff_*`, `s3_sled_train_*`, `s4_lift_barrel_*` keep existing props).
- Decisions: Added `"cliff_pulley"` (snow cliff edge + timber pulley post) and `"bank_road"` (15° volcanic banked cliff curve) in `DH.SCENES`; choreographed `introAct` + `questOutro` acts for all 10 new quests; wrapped `.zb-quests` into centered `3 + 2` flex cards on desktop and single column ≤ 640 px with corner `.zb-stamp` and inline `.zb-badges`.
- Questions for lead: none
- Commit: local commit on `main` (staged only T73 files + stamped HTMLs + `handoff/{TASKS,UPDATES}.md`; left unrelated WIP unstaged).

---

### T72 — Game-style "are you sure?" confirm boxes (DH.Ask) — DONE — 2026-12-17
- Changed: `classroom/js/ask.js`, `classroom/css/classroom.css`, `classroom/host.html`, `classroom/js/host/{game,selfpaced,summary}.js`, `classroom/js/{lobby,setup}.js`, `tests/lab.test.js`, `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3 (added `Teacher confirm box (T72)` suite in `tests/lab.test.js`); `python tools/stamp.py` → `stamped classroom/js/ask.js?v=019423fc` (+ `classroom.css` & updated teacher scripts)
- Checked: n/a browser (AGENTS.md rule); verified `node --check` on all 6 JS files and checked `confirm(` returns 0 hits across `host/game.js`, `host/selfpaced.js`, `host/summary.js`, `lobby.js`, `setup.js`, `ask.js`.
- Decisions: `DH.Ask(message, okWord, opts)` appends a `z-index: 800` dimmed RPG dialog (`opacity`-only fade, no transform on `#hgWorld`/`.scene-stage`), handles `Esc`/dim click/Cancel button → `false`, `Enter`/red-orange action button (`เชิญออก`/`จบเกม`/`ปิดห้อง`/`เริ่มใหม่`) → `true`, and stops click/key propagation so lobby/people panels stay undisturbed underneath.
- Questions for lead: none (`editor.js`/`qform.js` browser confirms on `editor.html` were outside T72's host list and left untouched).
- Commit: local commit on `main` (staged only T72 files + `handoff/{TASKS,UPDATES}.md`).

---

### T71 — Look of solo mode picker, practice mode, and question library — DONE — 2026-12-14
- Changed: `js/ui/practice.js`, `css/systems.css`, `classroom/js/editor/editor.js`, `classroom/css/editor.css`, stamped HTMLs (`index.html`, `classroom/editor.html`, etc.), `handoff/{TASKS,UPDATES}.md`
- Tests: `npm test` → `all passed` ×3; `python tools/stamp.py` → ok (`classroom/css/editor.css`, `classroom/js/editor/editor.js`, `css/systems.css`, `js/ui/practice.js`)
- Checked: n/a browser (AGENTS.md rule); verified `node --check` and preserved every ID/`data-*` hook (`prStory`, `prPractice`, `prGo`, `data-count`, `prSubmit`, `prStop`, `prModes`, `prAgain`, `prBoard`, `prResult`, `data-tab`, `data-peek`, `data-edq`, `data-reset`, `data-delq`, `libList`, `fText`, `ltSave`).
- Decisions: Added a `bg_plaza.webp` banner (`.pr-hero`), `.hud-strip` header, and 3D RPG gold/sky cards (`.pr-pick`, max-width 820px, 1-col at <=640px) with the green saved-run pill preserved; polished practice HUD/count grid/calm fade result/summary topic bars (no `transform` on `#prBoard` or hints before submit); upgraded library tabs, 40px dark filter bar, level/badge pills, open-row highlight, `.lib-peek` board+explanation framing, and light-edit form cards.
- Questions for lead: none (stopping at **STOP** for owner playtest).
- Commit: not committed (`git status` dirty with uncommitted files from earlier tasks).

---

### T70 — System architecture diagram, updated to today — DONE — 2026-12-10
- Changed: `docs/architecture/system-architecture.svg`, `docs/architecture/system-architecture.png`, `handoff/{TASKS,UPDATES}.md`
- Tests: n/a (docs-only task per T70; no game files changed)
- Checked: Rendered `system-architecture.png` (1920×1080 RGB) via headless Chrome (`Inter, "Segoe UI", Arial, sans-serif`) and inspected visually for alignment, typography sizes (box titles 28 px, group titles 30 px, subtitles/footer 20–22 px), and clean downward non-crossing arrows.
- Decisions: Placed `Solo player` on the right column with a straight downward `Direct (no server)` arrow bypassing the purple Server group directly into the full-width green `Shared game core` group; kept filenames in `server/rooms.js`, `server/game.js`, and `server/tactics.js` at 20 px; added a clean page title `Dragon Hero: FBD Quest — System Architecture`.
- Questions for lead: none (stopping at **STOP** for owner picture review).
- Commit: not committed (`git status` dirty with uncommitted hero & lead work).

---

### T69 — Student-test feedback: damage sign, board angle labels, phone screens — DONE — 2026-12-09
- Changed: `classroom/js/host/battle.js`, `classroom/css/host-game.css`, `js/ui/screens/battle.js`, `css/scenes.css`, `js/ui/fbd-board.js`, `classroom/js/play/{game,scene}.js`, `classroom/css/play-game.css`, `server/{game,selfpaced,tactics}.js`, `tests/lab.test.js`, `server/test.js`, HTML stamps (`python tools/stamp.py`), `handoff/{TASKS,UPDATES}.md`
- Per item:
  - **A (Damage sign on hits):** Teacher battle (`host/battle.js`, `host-game.css`) shows red/white `−N` over the monster (and `☄️ −N` for meteor) only when `!v.noHp`, keeping the total `-N` pop; each hero gets small green/gold `+N pt` (`.is-pt`, plus partial/crit note when applicable) on both normal and `noHp`/work rounds. Phone battle (`play/scene.js`) mirrors the same rule (no monster number in `noHp`, `−N` in normal HP mode, `+N pt` over hero). Single-player (`js/ui/screens/battle.js`, `css/scenes.css`) shows red/white `−N` over the monster and removes the old `+dmg ⚔️` pop over the hero.
  - **B (Board angle θ labels):** Added `angleMarksFor(q)` and `angleMarksSvg(q)` in `js/ui/fbd-board.js` drawing dashed reference lines, arcs, and θ boxes at full brightness (even under `opts.freeBody`) for angled `q.rp` ropes and `q.fa` given forces only (skipping straight 0°/90°/180°/270°, slope-parallel, and student-drawn forces). Reference axis follows `q.t` (vertical `กับแนวดิ่ง` → 90°, slope `กับผิวลาด/เหนือผิวลาด/กับผิวทางลาด` → slope line, else horizontal). All 22 angled bank questions + parked + quest overrides match `q.t` with 0 mismatches and 0 overlaps.
  - **C1 (p1 top bar):** Removed quest day/scene chip (`วันที่ n`) and emoji from `.pg-score` → plain `0 pt`; rank `#5/7` kept.
  - **C2 (p1/p5 work banner):** Confirmed `play/scene.js` already omits work bar & `แต้มงาน x / y` when `m.work`, keeping only the quest name.
  - **C3 (p1/p2/p5 cards):** Removed `ฉาก a/b` from `DAY_START` and `questHead`, and removed the `.pg-sub` question-count lines in `questEncounter` (both work and fight scenes).
  - **C4 (p3 work question):** Confirmed work-bar row hidden via `monsterMini()`; enlarged countdown timer row `.pg-matk` with prominent seconds pill `#pgTsec` and thicker track; hid tactics UI (`intentBar`, `ultBar`, `hand`, `boardOpts`, `revealLog`) in work scenes and blocked `T.useCard` on work scenes in `server/tactics.js`.
  - **C5 (p4 scene-done):** Removed `· ฉาก a/b` from `SCENE_DONE` and changed `rankCard()` to `คะแนนของคุณ <N> pt` (no emoji).
  - **C6 (p6 waiting after send):** Replaced `✅` on the waiting/locked-board card with CSS-animated turning hourglass `⌛` (`.pg-hourglass`, respects `prefers-reduced-motion`) and `ส่งแล้ว รอครูเฉลย`.
  - **C7 (p7 phone summary + server):** Plain `<N> pt` with label `คะแนนรวม` (no emoji) on `FINAL` and `DONE`. Stored `qNum`/`place`/`full` in `p.log` (`server/game.js` & `server/selfpaced.js`) and sent per-player `v.me.questions` (`{ n, qid, t, key, q, stage, place, codes, acc, ok, full }`) ONLY on `FINAL`/`SUMMARY` (never other students' answers, never before end). Added `phoneQuestionsHtml` below `.pg-mistakes` listing `ข้อ 1 … ข้อ N`, question text, compact readOnly `FBD.mount` with **เฉลย / คำตอบของฉัน** toggle, mistake labels + tips / `✅ ถูกครบ` / `ไม่ได้ส่งคำตอบ`.
- Tests: `python tools/stamp.py` → `all stamps up to date`; `npm test` → `all passed` ×3 (added T69 tests in `tests/lab.test.js` & `server/test.js`, updated T55 meteor sign & T67 hourglass checks).
- Checked: Node parity check across all 56 bank + parked + quest-override questions for Part B (0 mismatches, 0 overlaps); n/a browser (AGENTS.md rule).
- Decisions: drew `fa` angle arcs along the visible `(a + 180)°` ray where `appliedArrows()` draws the red `F` arrow so student arrows don't cover the angle mark; also kept `selfpaced.js` logging `place`/`q` so self-paced end screens work with C7 too.
- Questions for lead: none (stopping at **STOP** for owner playtest).
- Commit: not committed (`git status` dirty with lead's uncommitted work).

---

### T68 — Story check: quest question texts match quest narratives — DONE — 2026-12-09
- Changed: `js/data/quest-days.js`, HTML stamps (`python tools/stamp.py`), `handoff/{TASKS,UPDATES}.md`
- Per-quest changes (`old → new`):
  - `d_veg_cart`: `s1_cart_dirt_push.win` (`ถึงยุ้งฉางของลุงแพะ` → `พ้นถนนดินเข้าใกล้เขตเมือง` to match Scene 3 town entrance).
  - `d_shop_sign`, `d_slime_swarm`, `d_guild_storehouse`, `d_supply_sled`: checked lead edits & bank lines; coherent as-is.
  - `d_boss_slime`: Scene 3 `line` (+ `พ่นก้อนเมือกใส่ทุกคน`), `s1_hang_pull_left.t` (`มือ` → `ราชาสไลม์แขวน... แล้วดึงรั้ง...`).
  - `d_squirrel_lift`: `s2_crate_2rope_45.lose` (removed goblin laughing → `ชาวบ้านกระรอกยังลงมาไม่ได้`); `s2_cage_2rope_60_30.t` (`อยู่กลางป่า` → `อยู่ข้างลิฟต์ของหมู่บ้านกระรอก`).
  - `d_stolen_goods`: `s2_sack_branch` `win`/`lose` (removed goblin combat → work unhook); `s2_chest_push_const` `t`/`win`/`lose` (guild chest pulled by goblin → Cheche's chest behind bushes); Scene 3 `line` + `s2_cart_ramp_oil_rope.t` (`รถเข็นของชาวบ้าน` → `รถเข็นเสบียงของเชเช` on return trip).
  - `d_goblin_scout`: Scene 2 `line` (+ boulder trap setup); `s2_flat_angled_pull` `t`/`win`/`lose` & `s2_inc_30_smooth_rope` `t`/`win` (named `ก๊อบลินสอดแนม` + `หีบสมบัติที่ขโมยมา`).
  - `d_boss_goblin`: Scene 1 `line` (+ spiked ball); `s2_inc_45_rope_15` `t`/`win` (`ก๊อบลิน`/`ค่าย` → `ราชาก๊อบลิน`); Scene 2 `line` (`หน้ารัง` → `ด้านในรัง`); `s2_inc_30_smooth_rope` `t`/`win` (named `ราชาก๊อบลิน`).
  - `d_silver_trail`: `s3_trunk_rough_rest.win` (`รุ่นพี่` → `ปาร์ตี้ดาบเงิน`), `s3_lantern_hang.win` (`รุ่นหลัง` → `คนที่ตามมา`).
  - `d_snow_wolves`: `open` (added ice-lake supply sled); `s3_block_ice_slide_down.win` (`มองทะลุกลลวง` → `อ่านแรงขาด!`); `s3_sled_wolf_push_ice` `win`/`lose` (drove off alpha wolf, no `อย่างสนุก`).
  - `d_ice_balls`: `s3_ws_30_vert`, `s3_ws_30_perp`, `s3_ws_37_sw` `t`/`win`/`lose` (removed live Fenrir attacks → post-Fenrir path-clearing work with `นักเวทดาบเงิน`).
  - `d_boss_fenrir`: Scene 2 `line` (reordered teammate injury + Fenrir snow assault).
  - `d_mountain_lanterns`: `s3_lantern_hang.lose` (`ทางข้างหน้ามืดสนิท` → `จุดพักมืดสนิท`).
  - `d_mine_cart`: `s4_dec_cart_push_down_30` `win`/`lose` (no fort-gate crash → `ดันรถเหมืองขนอาวุธตกรางพังขวางทางได้สำเร็จ`); `s4_dec_beam_steel_pull_53` `t`/`win`/`lose` (`ในป้อมออร์ค`/`ประตู` → `ข้างรางรถเหมือง`).
  - `d_fort_traps`: `s4_dec_spiked_wall_45.win` (loud crash → quiet stealth release `ปลดสลักรั้งลูกตุ้มหนามลงวางนิ่งอย่างปลอดภัย ไม่ส่งเสียงดัง`).
  - `d_orc_guard`: `s4_dec_pull_37.t` (named `ทหารยามออร์ค`); `s4_dec_rope_60_30.win` (`หอคอยออร์ค` → `ทหารยามออร์ค`).
  - `d_siege_yard`: `s4_b2_spheres`, `s4_b3_cyl_rope`, `s4_b3_cyl_box` `t`/`win`/`lose` (removed `จอมทัพออร์ค`, bridge explosions, and live combat → stealth sabotage work).
  - `d_boss_orc`: Scene 1 `line` (+ ramming logs); `s4_b3_cyl_rope.win` (hit `จอมทัพออร์คเอง`); `s4_b3_cyl_box` `t`/`win` (bridge explosion → `เตรียมจุดระเบิดใส่คุณกลางลานศึก!` / `กระแทกใส่จอมทัพออร์คเต็มแรง`); `s4_dec_rope_60_30` `t`/`win` (named `จอมทัพออร์ค`).
  - `d_open_path`: `s5_boss_inc_pull_53_f.lose` (removed dragon roar); Scene 2 `line` + `s5_lava_rock_push_up.win` (`อุดปากปล่อง` → `พ้นทางลงรัง`).
  - `d_hoard`: `s5_dec_crystal_obsidian_53.win` (`เตรียมเอาไปหลอม` → `จึงดักเก็บไว้ทันก่อนร่วงลงลาวา`).
  - `d_egg_carrier`: fixed timeline before mother dragon wakes (`win`/`fail`, Scene 1 `line`, `s5_egg_cage_2chain_60` `win`/`lose`, `s5_boss_dec_rope_vert` `win`/`lose` using `ลูกน้องออร์ค` instead of `หางมังกร`, Scene 2 `line`, `s5_egg_obsidian_push_horiz.lose` removing `แม่มังกรพ่นไฟ`).
  - `d_boss_dragon`: Scene 1 `line` (+ `หินลาวายักษ์`); `s5_boss_eq_incline_push.t` (`หินออบซิเดียน` → `ผลึกหินออบซิเดียนก้อนใหญ่` to match `ob=crystal_shard`); `s5_boss_eq_pull_30.lose` (`ลวกขนหางไหม้เกรียม` → `โดนเปลวไฟมังกรเฉี่ยวเข้าเต็มๆ ร้อนแทบไหม้`).
- Tests: `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js`, `tests/mastery.test.js`); `stamp.py`: `stamped js/data/quest-days.js?v=ba5c39cf` (0 warnings).
- Checked: `node tools/quest-story.js` full dump + script verifying all 24 quests / 51 overrides preserve physics numbers, angles, directions, `crewFor` push/pull verbs, valid keys, and no English leftovers (`Issues found: 0`); n/a browser (AGENTS.md rule).
- Decisions: kept every board `[ob=...]` aligned with text without altering `ob`/`q`/scene order or bank `js/data/questions.js`; noted stage-level `ob` stand-ins (`boulder`/`iron_ball`/`wooden_beam`) stay untouched per rule.
- Questions for lead: none (stopping at **STOP** for lead check & owner review).
- Commit: not committed (`git status` dirty with lead's uncommitted work including `js/data/quest-days.js`).

---

### T67 — Teacher screen round 2 (no-HP mode, question on reveal, partial pt, answer once, streak on leaderboard, solo home button) — DONE — 2026-12-09
- Changed: `server/{rooms,game,tactics,test}.js`, `classroom/js/{setup,lobby}.js`, `classroom/js/host/{game,question,story,battle,board}.js`, `classroom/js/play/{game,scene}.js`, `classroom/css/{host-game,play-game}.css`, `js/ui/{creator,screens/lobby,screens/common}.js`, `tests/lab.test.js`, HTML stamps (`classroom/{host,play}.html`, `index.html`, `preview.html`), `handoff/{TASKS,UPDATES}.md`
- Items 1–6:
  1. `noHp` ("โหมดไม่ใช้เลือด", default off, `syncOnly: true`): added to `setup.js`, `lobby.js`, `server/rooms.js`, `server/game.js`, `server/tactics.js`. Monsters take no HP damage, stay phase 1, every scene plays all questions and ends `"done"`/win; no hearts lost or exhausted state with cards on (pt cards still apply, HP/heart intents skipped); teacher & phone hide HP/heart UI while keeping hit animations, flinch, pt pops, and monster defeat clip.
  2. Reveal screen (`question.js`): added `<p>` question text `v.q.t` at top of `.hq-text` on REVEAL (both work scenes and monster fights).
  3. Partial pt: `scoreAnswer`, `tactics.damage`, and `workPoints` award `round(baseDmg × acc × mults)` for any `acc > 0` (speed applies; crit/streak full-only; hearts/hit-back/shield keep `acc >= 0.5`); phone & teacher display `"🟡 ถูกบางส่วน (x%) +N pt"` instead of `"💥 พลาด"`.
  4. Kahoot sync mode (answer once): removed sync work-scene retry loop & `p.workRetry` in `server/game.js`; after sending, phone locks the FBD board (`readOnly: true`, `#pgLockedBoard`, no dragging/buttons) and shows `"✅ ส่งแล้ว รอครูเฉลย"`; self-paced untouched.
  5. Streak: removed during-play streak badges/chips (`play/game.js` HUD, `play/scene.js` tag/pop, `question.js` `hg-streaks` multiplier chips, `battle.js` `💔🔥` pop); added `streak` & `streakBroken` (≥3) to `leaderboard()` & `BOARD` rows (`🔥 n` / `💔` beside names) and phone post-question rank/result line.
  6. Single-player home button: added relative `classroom/index.html` `"🏠 หน้าแรก"` links to `js/ui/creator.js` (top of card, solo only), `js/ui/screens/lobby.js` (beside edit button), and `js/ui/screens/common.js` (`K.hudBar` 🏠 icon with `confirm()` truthfully stating progress is saved to `dh_solo_run` and resumable).
- Tests: `python tools/stamp.py` → `all stamps up to date`; `npm test` → `all passed` ×3 (added T67 tests for `noHp` full quest day, partial `pt` in plain/tactics/work, Kahoot no-retry + 2nd-answer ignored, `BOARD` streak/streakBroken, reveal question, and solo home links).
- Decisions: nudged `QUEST_FIGHT_HP.plain` from `{1.25, 1.15}` to `{1.20, 1.12}` because removing work-scene retries means bots no longer enter subsequent fights with free streak multipliers (keeps plain quest fight win rate squarely in the 60–90% target band).
- Questions for lead: none (at **STOP** for owner playtest).
- Commit: committed locally as `T67: teacher screen round 2` (not pushed)

### T66 — Teacher-screen feedback from advisor review (all 13 items, design + code) — DONE — 2026-12-08
- Changed: `classroom/js/setup.js`, `classroom/js/lobby.js`, `classroom/css/classroom.css`, `classroom/css/host-game.css`, `classroom/js/host/{game,days,story,question,battle,board,selfpaced,summary}.js`, `classroom/host.html` (stamps), `server/{game,selfpaced,test}.js`, `tests/lab.test.js`, `assets/bg/bg_farm_goo.webp`, `handoff/{TASKS,UPDATES}.md`
- Items 1–13:
  1. Setup title enlarged (`clamp(2rem, 3.2vw, 2.55rem)` in `classroom.css`).
  2. Lesson type swapped (`📅 เควสรายวัน` first & default, `🗺️ ไล่ครบทุกเขต` second), moved right under Box 1 heading with 2 buttons stacked below label (`setup.js`, `classroom.css`).
  3. Mode + length boxes kept unchanged (p02 "O.K.").
  4. Removed empty-class hint `"💡 ใส่ชื่อห้องด้านบน..."` in `setup.js`; class-name progress memory kept intact.
  5. Opened `"⚙️ ตั้งค่าเพิ่มเติม"` as a prominent always-visible section 4 card (`su-adv-open`, no `<details>` fold).
  6. Stripped topic & `⚔️ มีมอน` / `🛠️ ไม่มีมอน` chips on quest cards; following p05 handwriting (`"บอกแค่ว่ามีกี่ข้อพอ (แก้ทุกอัน)"`, picture wins over list text), cards now show question count (`N ข้อ`) + `✓ เล่นแล้ว` when played.
  7. Lobby code bar enlarged (`lb-bar` ≥78px, QR SVG `34→58`, room code `clamp(1.9rem, 2.7vw, 2.35rem)`, URL `clamp(1rem, 1.4vw, 1.2rem)`).
  8. Removed `ฉาก n/m` from top bar (`game.js`), `DAY_START`, and `SCENE_DONE` (`days.js`); removed green slime + droplets from `assets/bg/bg_farm_goo.webp` cleanly in-place (verified via `read_file`).
  9. Removed `· ฉาก n/m` and work-points/class-progress line from `questEncounter` (`story.js`) and `แต้มงาน` wording from `workRound` (`battle.js`).
  10. Question screen (`question.js`): removed `"ส่งแล้ว 0/1"` bar, grey hint line, topic chip, and old top bar; added big centered red circular countdown (`hq-clock`, smooth SVG ring + large white seconds; untimed shows `ส่งแล้ว x/y` inside ring with no right/wrong hint).
  11. Monster question (`question.js`): big red countdown ring placed first under question text, followed by `sweepHtml` & `intentHtml` warning boxes.
  12. Reveal + `pt` + leaderboard: hid top work-points bar on work scenes (`game.js`); removed topic chip, `% accuracy`, `ดาเมจรวม`, `.hr-why`, and `#hqShowClass` / class `overlayArrows`; showed `"ตอบถูก x / y คน"` + mistakes; added interactive teacher FBD board on Reveal (`✅ เฉลย` / `✏️ ครูวาดเอง` live drag / `❌ คำตอบที่ผิดของห้อง` stepping through anonymized `wrongSamples` + `"✏️ แก้บนกระดาน"`); unified score display to `pt` (`board.js`, `selfpaced.js`, `battle.js`, `summary.js`, CSV) and added quest-day `BOARD` leaderboard after finished work scenes & quests (`server/game.js`).
  13. End summary (`summary.js`, `server/game.js`, `server/selfpaced.js`): top = 1–2–3 podium + full `pt` ranking list (`อันดับรวม`) side-by-side; below = Dashboard with class overview first (`classCurve`, `studentGrid`, `mistakes`, `topics`), then per-question cards mounting each answer FBD diagram (`รูปเฉลย`) + per-force accuracy counts (`ok/total คน` + `%`).
- Tests: `python tools/stamp.py` → `all stamps up to date`; `npm test` → `all passed` ×3 (`server/test.js`, `tests/lab.test.js`, `tests/mastery.test.js`, including new T66 assertions for `wrongSamples`, per-force `forces`, FBD snapshot `q`, and quest-day `BOARD`).
- Checked: visually verified `assets/bg/bg_farm_goo.webp` via `read_file` (no browser checks per `AGENTS.md`).
- Decisions / Questions for lead:
  - Item 6 (p05): picture wrote `"บอกแค่ว่ามีกี่ข้อพอ (แก้ทุกอัน)"` while T66 text said `'3 ฉาก'` — followed picture (`N ข้อ`); easy 1-line switch if you prefer `N ฉาก`.
  - Item 12 (`BOARD` trigger): in quest days, `BOARD` now appears after every finished work scene/question and after `DAY_END` (between multi-day quests; last day goes to `FINAL` → `SUMMARY` which shows podium + full ranking). Confirm if you want `BOARD` skipped on intermediate 1-question scenes and shown only at end of each quest.
- Commit: not committed (per owner request & pre-existing dirty `git status`)

### T65-followup (owner asked 2026-12-07 at STOP) — Modular sleeves, 21-frame outline audit & steady walk eyes — DONE — 2026-12-08
- Changed: `art/heroes/sheets/modular/` (`sample_sleeves_{front,back}_{walk,actions}.png`, `boy_body_walk.png`, `boy_arms_{back,front}.png`, `boy_actions_{body,arms_front}.png`, `preview_x5.png`, `README.md`), rebuilt `js/data/hero-sprites.js` (+ `?v=` stamps), `handoff/UPDATES.md`
- Tests: PIL check (`unoutlined=[]`, `holes=[]` across all 21 bare & 21 clothed frames, `R-A/S/B` & `L-A/S/B` heads pixel-identical, zero `UNDER` pixels above waist, 0 magenta); `python -m unittest tools/heroes/test_build_heroes.py` → 57 OK; `python tools/stamp.py` → `stamped js/data/hero-sprites.js?v=eb4f2944`; `npm test` → all passed ×3
- Checked: extracted zoomed plaza walk frames from owner's clip + inspected `preview_x5.png` via `read_file` (no browser per AGENTS.md); fixed mutating step-0/2 side eyes (`Wbb`/broken brows/ear smears) by cloning steady `R-S`/`L-S` heads & dark-top iris shading across `R`/`L` steps, cleaned `lift_up` `(22,39)/(41,39)` cuffs & `(26,39)/(37,39)` armpit dots, `B-R` `(25,47)` pinhole, `R-B`/`L-B` neck nub, `atk_strike` `(30,37)` neck dot
- Decisions: kept bare mannequin bare skin and added separate `sleeves_back` + `sleeves_front` in 11-layer order (`{OUT, TUNIC_HI, TUNIC, TUNIC_SH}` matching `build_heroes.py` `sheet_levels`); kept side walk heads steady at `(0, 0)` matching `README.md` & `heroes.json` `step_dy`; rebuilt `js/data/hero-sprites.js` via `build_heroes.py` so plaza reload reflects fixes; no manual code edits
- Questions for lead: none (all sheet/sprite pieces built & verified for owner plaza test)
- Commit: not committed (pre-existing dirty `git status`)

### T65 — Modular hero: two walk fixes — DONE — 2026-12-07
- Changed: `art/heroes/sheets/modular/` (`boy_body_walk.png`, `boy_arms_front.png`, `boy_actions_body.png`, `sample_pants_walk.png`, `sample_pants_actions.png`, `sample_shirt_warrior.png`, `preview_x5.png`), `handoff/TASKS.md`, `handoff/UPDATES.md`
- Tests: PIL check on all 10 PNGs (dimensions, RGBA, 0 magenta/pink/purple, walk/action feet row `58`, `F-L`/`F-S`/`F-R` shoulder-elbow width aligned `25..38`→`20..43`); `npm test` → all passed ×3; `python tools/stamp.py` → `all stamps up to date`
- Checked: visually verified `art/heroes/sheets/modular/preview_x5.png` via `read_file` (no browser per AGENTS.md); `R-S`/`L-S` back shows clean 1-px `#140e14` outline (`col 26`/`37`) with full `26..36` torso width, and `F-L`/`F-R` keep `F-S` shoulder width with vertical arm swing
- Decisions: widened `sample_shirt_warrior.png` `dir=2/3` back edge (`y=39..46`) to `col 26`/`37` (matched `_r_torso` on `boy_actions_body.png`) so vest covers body back outline; centered `R-S`/`L-S` hanging arm (`29..32`/`31..34`) & cleaned `y=47` waist dot; locked `F-L`/`F-R` outer shoulder width to `F-S` (`dy=+1`) with up/down arm swing; `README.md` offsets unchanged; no code/`js/`/`css/`/`server/` edits
- Questions for lead: none (at **STOP** for owner check of `preview_x5.png`)
- Commit: not committed (pre-existing dirty `git status`)

### T61 — Quest days look: day cards, work crew poses, planner polish — DONE — 2026-12-07
- Changed: `classroom/js/host/days.js`, `classroom/css/host-game.css`, `classroom/js/play/game.js`, `classroom/css/play-game.css`, `css/scenes.css`, `classroom/js/setup.js`, `classroom/css/classroom.css`, `tests/lab.test.js`, HTML `?v=` stamps
- Tests: `npm test` → all passed ×3 (including T61 CSS assertions); `python tools/stamp.py` → 7 assets stamped cleanly, 0 warnings
- Checked: n/a (no browser checks per AGENTS.md rule; matched CSS selectors against `days.js`, `battle.js`, `game.js`, `scene.js`, `setup.js`, `common.js`, `quest-days.js`)
- Decisions: used CSS individual `translate`/`scale`/`rotate` (never `transform` on `.scene-stage`/`#hgWorld`); hid `.lyr-weapon` on `.work-crew`; replaced prop hit-bounce with pose-specific slide/lift/gleam; added `#suDays` progress banner, day cards, topic-grouped `#qSheet` grid
- Questions for lead: none (next line is **STOP**)
- Commit: not committed (pre-existing dirty `git status`)

### T64-followup (owner asked 2026-12-07 at STOP) — Bare-mannequin modular hero sheets & action showcase — DONE — 2026-12-07
- Changed: renamed `art/heroes/sheets/stardew/` → `art/heroes/sheets/modular/` (`boy_body_walk.png`, `boy_arms_front.png`, `boy_arms_back.png`, `boy_actions_body.png`, `boy_actions_arms_front.png`, `boy_actions_arms_back.png`, `sample_pants_walk.png`, `sample_pants_actions.png`, `sample_hair_spiky.png`, `sample_shirt_warrior.png`, `preview_x5.png`, `README.md`), `handoff/UPDATES.md`
- Tests: PIL check on all 10 sprite sheets (exact dimensions, 0 magenta/pink/purple, all walk/action body bottoms row `58`); `npm test` → all passed ×3; stamp: `all stamps up to date`
- Checked: visually verified `preview_x5.png` via `read_file`: fixed `atk_strike` & `push_crate` back-lunge legs (smooth 45° diagonal stride & push slope with zero butt-shelf), aligned `win`/`hurt`/`lift_up`/`brace`/`pull` lower-body silhouettes & boots to match Section 2; extracted `sample_hair_spiky.png` (`256×64`) directly from owner's clean 4-dir greyscale strip (`e27ba81c.jpg`) at `24 px` (`oy=15`, zero exposed skull, crisp `#140e14` 1-px outline, greyscale tones ready for in-game tinting); redesigned all 9 action arms (`atk_windup..win`) with sturdy 3–4 px limb weight, 5-tone shading, and sculpted fists/palms matching the walk set
- Decisions: kept T64 `boy_base.png` intact; converted modular base & split arms to pure bare skin + neutral boxer-briefs + bare legs/feet (`#140e14` 1-px outer outlines, zero shirt/sleeves/trousers/shoes on base) and moved dark trousers + brown boots into `sample_pants_walk.png` & `sample_pants_actions.png`; renamed folder to `art/heroes/sheets/modular/` per owner suggestion; no code/template edits
- Questions for lead: ready for lead to wire `build_heroes.py` / `avatar.js` / `make_template.py` to `art/heroes/sheets/modular/` (9-layer order including `pants` + offsets in `art/heroes/sheets/modular/README.md`)
- Commit: not committed (pre-existing dirty `git status` + waiting for lead / owner)

### T64 — Boy base walking sheet as clean 64-px pixel art — DONE — 2026-12-07
- Changed: `art/heroes/sheets/boy_base.png`, `art/heroes/sheets/boy_base_x5.png`, `handoff/{TASKS,UPDATES}.md`
- Tests: PIL check → `(192, 256) RGBA`, 14 flat colours (0 magenta/pink/purple), lowest row = `58` on all 12 frames; `npm test` → all passed ×3 (server + lab + mastery); stamp: 0 stamp changes (`all stamps up to date`)
- Checked: inspected `boy_base_x5.png` via `read_file` (level friendly brows, full 3×3 eyes with outer white sclera, level mouth, straight walk & left-facing row)
- Decisions: preserved the owner's draft & `3bfbdff` character proportions/curves directly on 64×64 (14 flat colours), made front brows flat/relaxed (`row 28`, clear skin `row 29`) and filled missing top-inner eye corner `(29, 30)`/`(34, 30)`, added outer white sclera (`#f0f5fa`), removed smirk pixel `(33, 34)`, and mirrored right → left row with matching side sclera
- Questions for lead: none (waiting for owner review of `boy_base_x5.png` at STOP)
- Commit: not committed (`git status` was dirty at task start: lead `handoff/TASKS.md` edit + untracked `art/heroes/sheets/drafts/`)

### T63 — Hero faces and hairstyles as separate pieces — DONE — 2026-12-07
- Changed: `tools/heroes/build_heroes.py`, `tools/heroes/test_build_heroes.py`, `art/heroes/heroes.json`, `js/data/hero-sprites.js`, `js/data/avatar-catalog.js`, `js/ui/avatar.js`, `js/ui/creator.js`, `server/rooms.js`, `tests/lab.test.js`, `server/test.js`, `docs/art/hero-requests.md`, `ARCHITECTURE.md`, stamped HTML files, `handoff/{TASKS,UPDATES}.md`
- Tests: `python -m unittest tools/heroes/test_build_heroes.py` → 32 OK; `npm test` → all passed ×3 (server + lab + mastery); `build_heroes.py --preview` → 2 faces, 2 hair, 2 bodies; stamp: 4 files updated, 2 pre-existing warnings (`js/*/quest-days.js`)
- Checked: n/a (browser check skipped per T63; owner to test creator/classroom at STOP)
- Decisions: hair 1-px outline step expands 4-connected from non-dark hair pixels only (avoids chaining from bangs down into pupils); combined front+back hair passed to `to_keys` so back hair shares the same colour ramp; added `DH.Creator.pick` to unit-test face-switch hair reset; escaped literal `0x08` in pre-existing `tests/lab.test.js` regex `lyr-head\b`
- Questions for lead: none
- Commit: not committed (`git status` had 12 pre-existing untracked files under `assets/bg/` and `tools/heroes/` at task start)

### T62 — Game profile picture / icon (logo polish) — DONE — 2026-12-06
- Changed: `assets/brand/share-1200x630.png`, `handoff/UPDATES.md`
- Tests: npm test → all passed (server + lab + mastery); stamp: 0 stamp changes, 2 pre-existing warnings (`js/*/quest-days.js`)
- Checked: n/a in browser (verified zoomed fantasy logo closeup & `share-1200x630.png` composition in scratch preview)
- Decisions: Upgraded `share-1200x630.png` title (`400×210` crisp `3×` pixel grid over the `5×` background) to ornate chiseled metallic-gold & fiery-crimson fantasy serif lettering with horned wing-flares + golden flanking filigree, replaced `O` in `DRAGON` with a fierce horned reptilian dragon skull (`#fde047`/`#ef4444` eyes, curved gold horns, fangs, dark center cavity), and framed `[ FBD QUEST ]` with 4-way colored FBD force arrows (`↑` green, `↓` blue, `←` gold, `→` red)
- Questions for lead: none (waiting for owner review at STOP)
- Commit: committed locally on wip/guild-update ("T62: Fantasy logo with dragon skull O and 4-way FBD arrows")

### T62 — Game profile picture / icon — DONE — 2026-12-06
- Created: `assets/brand/icon-1024.png` (1024×1024 master), `assets/brand/icon-512.png` (512×512), `assets/brand/icon-180.png` (180×180 apple-touch-icon), `assets/brand/icon-32.png` (32×32 favicon), `assets/brand/share-1200x630.png` (1200×630 wide OG share card with `DRAGON HERO` + `FBD QUEST` pixel title)
- Changed: `index.html`, `classroom/{index,host,play}.html` (`<head>` icon, apple-touch-icon, `og:title`, `og:image` relative tags only), `tests/lab.test.js`, `handoff/{TASKS,UPDATES}.md`
- Tests: npm test → all passed (server + lab incl. 2 T62 checks + mastery); stamp: 0 stamp changes, 2 pre-existing warnings (`index.html / stage-lab.html never loads js/*/quest-days.js` from lead commit)
- Checked: n/a in browser (verified pixel preview & 32×32/180×180/share renders via contact sheet in scratch)
- Decisions: Generated 100×100 pixel-art icon master (crimson hero facing charcoal/crimson-winged dragon with glowing cyan FBD force arrow on midnight-indigo sky) and 240×126 wide share card (adding N/W/F vectors + chunky gold pixel display title), snapping grid cleanly and hand-polishing `icon-32.png` dragon eye, jaw, hero belt, and arrow shaft for 32px readability
- Questions for lead: none (waiting for owner review at STOP)
- Commit: committed locally on wip/guild-update ("T62: Game profile picture / icon")

### T60 — Priest (and mage) normal hit that doesn't hide the monster — DONE — 2026-12-05
- Changed: classroom/css/host-game.css, classroom/host.html, tests/lab.test.js, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T60 `#hgRoot .impact-fx` magic/holy override check + mastery); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Left `css/anim-fx.css` untouched; added `#hgRoot .impact-fx` overrides in `classroom/css/host-game.css` turning `.magic-circle` into a `152px` hollow ring (capped at `1.16×` scale via `hgMagicSpin` at `0.36s`, transparent center, outer border + dashed `::after` + rim-masked `::before` rune ticks in purple-blue for magic and gold-white for holy); shrank `.magic-burst` (`112px`, `0.12s` at `0.54s`, normal blend) and `.fx-magic .flash` (`108px`, `0.12s` at `0.46s`, normal blend) and hid both under `prefers-reduced-motion: reduce`
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T60: Priest (and mage) normal hit that doesn't hide the monster")

### T59 — Ultimates for warrior, archer, knight and priest that read as ultimates — DONE — 2026-12-05
- Changed: classroom/js/host/battle.js, classroom/css/host-game.css, classroom/host.html, tests/lab.test.js, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T59 hero-attached dome, 30-arrow volley, warrior afterglow & priest halo/feathers checks + mastery); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Clamped all coordinates inside `640×480` (`overflow: hidden` on `.hg-ult-fx`) and capped quick impact flashes to `0.12s` (`<= 130px`, hidden in `prefers-reduced-motion`); warrior got thicker sharp X blades (white core, orange edge), `120px` quick flash, and `.war-x-line` white afterglow fading at `0.80s`; archer got `.is-bow-draw` pull-back/recoil pose + `.arch-bow-arc`, 3 waves × 10 thicker green-gold arrows (`30` total, `0.36s` flight so 8+ show together), and impact `.arch-ult-burst` rings/rays; knight attaches `.kni-dome` directly inside `heroEl` (moves with dash, `bottom: 20px` above name tag, translucent interior) and replaces the flat pillar with an SVG shield-crest downward smash + ground cracks; priest replaces the covering pillar with a hero-framing `.pri-halo` + `.pri-ground-aura` + 10 sparkles, `32px`/`24px` ❤️, narrower `58px` holy beam, and 8 falling feathers/motes; `clearFx()` cleans hero classes/children too
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T59: Ultimates for warrior, archer, knight and priest that read as ultimates")

### T58 — Meteor from the owner's fireball picture — DONE — 2026-12-05
- Changed: classroom/js/host/battle.js, classroom/host.html, tests/lab.test.js, assets/fx/{meteor_head,meteor_comet}.png, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T58 meteor_head/comet preload, fallback & asset check + mastery); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Preloaded `../assets/fx/meteor_head.png` (`1024×1024`) and `../assets/fx/meteor_comet.png` (`1264×848`) once on `battle.js` load; in `playMeteor()` prefers `meteor_comet.png` (measured head anchor `(0.79, 0.72)`, tail-to-head angle `29.4°` rotated to fall vector, `"lighter"` blend, ±6% scale / 0.9–1 alpha flicker), else `meteor_head.png` (`2.2 × curR`, `1 turn/s` rotation + flicker), else falls back to T57 `drawFireballCore`; when using pictures, keeps particles as extras only (tail wisps capped `<= 60`, `alpha <= 0.35`, pure `orangeWisp`→`red` with no white; smoke & embers as T57); left `docs/art/fx-requests.md` and `docs/art/refs/` unstaged
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T58: Meteor from the owner's fireball picture")

### T57 — A real fireball for the meteor — DONE — 2026-12-05
- Changed: classroom/js/host/battle.js, classroom/css/host-game.css, classroom/host.html, tests/lab.test.js, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T57 canvas/rAF/cancelAnimationFrame checks + mastery); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Replaced `.meteor-rock`/`.meteor-trail` with one 640×480 `<canvas class="meteor-canvas">` using pre-baked 64×64 glow stamps (cap 280 live particles) driven by `requestAnimationFrame`: normal-blend dark smoke (`alpha <= 0.35`), additive `"lighter"` wispy stretched flame tail (white→yellow→orange→red by age), ambient orange glow + 3-layer pulsing core + flickering flame arcs + rim tongues, gravity embers, and a 52-particle radial fire burst (+ smoke/embers) at `620ms` impact; `reducedMotion()` draws one graded still frame with no rAF; `stopLoop()` / `stopRafs()` cancel rAF at `1720ms` and in `clearFx()`/`leave()`; kept untracked `docs/art/refs/` unstaged
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T57: A real fireball for the meteor")

### T56 — Meteor: let the fall be seen — DONE — 2026-12-05
- Changed: classroom/css/host-game.css, classroom/js/host/battle.js, classroom/host.html, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Started `hgMeteorDrop` on-screen top-left at `translate(-230px, -200px) scale(0.56)` with `6%` fade-in, `0.68s cubic-bezier(0.45, 0, 0.9, 0.6)` fall (lands at `91%` ≈ `0.62s`, rock visible ~`0.58s`), trail angled `41deg` to match path, shadow peaking at `74%` of `0.86s` (~`0.64s`); shifted CSS impact delays (`0.44s/0.50s` → `0.62s/0.68s`) and `battle.js` impact/remove/wave timers `+170ms` (`450→620ms`, `1550→1720ms`, `t`/`lastMonPop`)
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T56: Meteor: let the fall be seen")

### T55 — Ultimates that look like ultimates — DONE — 2026-12-05
- Changed: classroom/js/host/battle.js, classroom/css/host-game.css, classroom/host.html, tests/lab.test.js, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. 4 T55 ult/meteor/cleanup checks + mastery); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Scoped all new CSS under `.hg-fx` / `#hgRoot` in `classroom/css/host-game.css` (single-player and mage/priest magic circles untouched); replaced static meteor with `playMeteor()` (scaled rock + fire trail + growing shadow + 0.45s impact flash/rings/12 chunks/translate crit shake/`☄️ +<meteor>` pop, removed at 1.55s); added `playUltFx()` for warrior (after-images + giant orange X + guard shards), archer (14 staggered sky arrows), knight (hex SVG dome over `#hgParty` + heavy slam), and priest (gold pillar + rising ❤️ per hero + holy beam), removed at 1.18s; boosted normal archer/knight/warrior hits under `.hg-fx .impact-fx`; added `clearFx()` called in `enter()` and `leave()` plus timed removal of `.phase-up-flash`/`.phase-up-banner`/`.impact-fx`
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T55: Ultimates that look like ultimates")

### T54 — Heal pop shows "+45" when the monster is already at full HP — DONE — 2026-12-05
- Changed: server/{game,selfpaced,test}.js, classroom/js/host/battle.js, classroom/js/play/scene.js, classroom/{host,play}.html, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab + mastery incl. T54 full-HP 0-dmg healed===0 & capped-heal checks); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Stored `healed = m.hp - hpAfterHit` in `server/game.js` and `r.healed` in `server/selfpaced.js` (forwarded to phone `playerView`); gated host heal pop, flash, and heal caption (`classroom/js/host/battle.js`) and phone `mon-heal-pop` (`classroom/js/play/scene.js`) on `healAmt > 0` (`b.healed` / `v.healed`, falling back to `effect.amount` if missing); left `classroom/js/host/question.js` pre-battle warning untouched
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T54: Heal pop shows \"+45\" when the monster is already at full HP")

### T53 — Monster HP bar jumps UP when the monster heals — DONE — 2026-12-05
- Changed: server/game.js, server/test.js, classroom/js/host/{game,battle}.js, classroom/css/host-game.css, classroom/host.html, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab + mastery incl. T53 hpBefore/hpAfterHit/heal check); stamp: ok
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Saved `hpBefore` and `hpAfterHit` on `g.battle` before applying heal in `server/game.js`; kept `K.bar(v)` updating `.hg-hp-track i` width in place so CSS `0.5s` ease slides first down to `hpAfterHit` on hit (`t+150`), then back up `+700ms` later with `.is-heal-flash` green glow and `+<amount> 💧` popup; left `js/ui/screens/battle.js` untouched (single-player already renders `m2.hp` after hit without `barBefore()` pre-battle reconstruction)
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T53: Monster HP bar jumps UP when the monster heals")

### T52 — CRIT numbers still overlap — DONE — 2026-12-05
- Changed: classroom/js/host/game.js, classroom/css/host-game.css, css/anim-fx.css, tests/lab.test.js, stamped HTML files, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T52 popSlot() & offsetHeight checks + mastery); stamp: ok (0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Extracted pure `popSlot(liveSlots)` (lowest free slot index freed on element removal) so active pops never share a slot; step uses measured `offsetHeight + 4` and wraps after 3 into a second column (`cx + 0.6 * pw`, clamped to `0..640 - pw`); moved `.hg-pop.is-crit` out of `css/anim-fx.css` (`46px !important`) into `classroom/css/host-game.css` at `31px` (`1.4×` rest vs `22px` `.is-hit`) with bounce peaking at `scale(1.43)` (`~2×`) on one line
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T52: CRIT numbers still overlap")

### T51 — Readable damage numbers + full-screen ultimate cut-in — DONE — 2026-12-05
- Changed: classroom/js/host/{game,battle}.js, classroom/css/host-game.css, css/anim-fx.css, tests/lab.test.js, stamped HTML files, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T51 ultCutIn & pop checks + mastery); stamp: ok (0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: `K.pop()` tracks active pops per target via `WeakMap`, stacks upward `26px` per pop (wrapping after 4) with `±18px` alternating x offsets, measures `offsetWidth` after append and clamps inside `0..640`; `is-total` waits `lastMonPop + 1050ms` to appear centered & larger (`52px`) after per-hero pops fade; `ultCutIn()` appends to `#hgRoot` (`z-index: 29`, below `.hg-bar` `30`, hero `45vh`, name `7vh`), and `leave()` cleans up any unremoved screen overlays
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T51: Readable damage numbers + full-screen ultimate cut-in")

Older entries: `handoff/archive/UPDATES-2026-12.md`, `handoff/archive/UPDATES-2026-11.md`.
