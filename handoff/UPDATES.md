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
