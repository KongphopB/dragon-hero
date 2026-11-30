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

### T36.1 — Animal art fixes from the owner's review — DONE — 2026-11-30
- Changed: tools/avatar/shapes/{animals.py,hair.py}, tools/avatar/{build_parts.py,preview.py}, js/data/{avatar-catalog.js,avatar-sprites.js}, js/ui/{avatar.js,avatar-color.js}, js/stage/hero.js, tests/lab.test.js
- Preview sheet: `C:/Users/User/OneDrive/Documents/dragon hero/tools/avatar/mixed_preview.png` (all 14 species in natural presets [no hair, no hat] + 8 mixed heroes, front + walking back view)
- Tests: npm test → all passed (server + lab incl. 7 new T36.1 checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Visually inspected remade `tools/avatar/mixed_preview.png` — wide flat Frog with top eyes/wide smile/no ears/no tail, Dragonkin protruding snout/nostrils/scale ridge/cheek frills/heavy spiked tail, Owl face disc/beak, all markings clearly visible on every species, clear eye window through existing hairs (`avatar-sprites.js` = 556 parts, 283 KB)
- Decisions: Added 3 animal-friendly hairstyles (`tuft`, `mane`, `fluff` in `hair.py`) + eye-window clearing (`clearRect(25,14,14,10)`) in `avatar-color.js` for non-human heads wearing legacy hair; nudged frog eyes/eyewear up onto top eye-bumps (`-4px`) & hid human mouth overlay on frog/owl; added `NATURAL_PRESETS` (`hair:""`, frog `ears:""`/`tail:""`, per-species fur/mark/eye hexes); expanded palettes to 22 fur/skin tones & 20 cloth tones
- Questions for lead: none — reached **STOP (quota checkpoint)** after T36.1 (ready for owner to review `tools/avatar/mixed_preview.png` before T37)
- Commit: not committed (working tree had uncommitted changes before starting)

### T36 — M1.2 · Animal tribes and new parts — DONE — 2026-11-30
- Changed: tools/avatar/shapes/{animals.py,hats.py,accessories.py,__init__.py}, tools/avatar/{build_parts.py,preview.py}, js/data/{avatar-sprites.js,avatar-catalog.js}, js/ui/avatar.js, tests/lab.test.js
- Preview sheet: `C:/Users/User/OneDrive/Documents/dragon hero/tools/avatar/mixed_preview.png` (16 random mixed-species heroes, front + walking back view)
- Tests: npm test → all passed (server + lab incl. 6 new T36 checks for all 14 animals, elf/demon, 4 horns, 5 markings, 3 hats, 2 accs, all `_s1`/`_s2` walk & `_back` frames, all 18 tribes + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Visually inspected `tools/avatar/mixed_preview.png` (front & walking back views crisp across all 14 species, mixed ears/tails, horns, markings, hats, accessories; `avatar-sprites.js` rebuilt cleanly with `build_parts.py --preview` -> 549 parts, 278 KB)
- Decisions: Split all 14 animal species (`cat`, `dog`, `fox`, `wolf`, `rabbit`, `bear`, `mouse`, `tiger`, `panda`, `raccoon`, `goat`, `owl`, `frog`, `dragonkin`) into separate `head_*`, `ears_*`, `tail_*` parts using `"skin"` for fur so Look v3 free colours recolour cohesively; added 5 markings (`stripes`, `spots`, `eyemask`, `belly`, `socks` using `"main"`->`markColor`, with `belly`/`socks` layered over outfits), 4 horns (`small`, `ram`, `antlers`, `dragon`), `hat_beret`/`hat_feather`/`hat_leaf`, `acc_ribbon`/`acc_bell`, all with `_back` + `_s1`/`_s2` walk frames
- Questions for lead: none — reached **STOP (quota checkpoint)** after T36 (ready for owner to inspect `tools/avatar/mixed_preview.png` before T37 UI work)
- Commit: not committed (working tree had uncommitted changes before starting)

### T35 — M1.1 · Look v3: free colours + mix-and-match parts — DONE — 2026-11-30
- Changed: js/data/avatar-catalog.js, js/ui/avatar-color.js, js/ui/avatar.js, js/stage/hero.js, js/ui/creator.js, server/rooms.js, server/test.js, tests/lab.test.js
- Tests: npm test → all passed (server incl. v3 cleanLook tamper/mix checks + lab incl. 8 new T35 v1/v2→v3, mix-and-match & arbitrary hex ramp tests + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Chrome CDP on `file://` — 40 distinct free-colour mixed v3 heroes rendered in 52ms cold / 2ms cached (286 cache entries, 0 empty srcs, creator swatches write hex v3), 0 console errors
- Decisions: Look v3 stores 8 lowercase `#rrggbb` colour slots (`skin`, `hairColor`, `eyeColor`, `markColor`, `main`, `trim`, `hatColor`, `accColor`) and separate mixable slots (`head`, `ears`, `tail`, `horns`, `markings`, `hair` incl. `""`, `eyes`, `mouth`, `beard`, `outfit`, `hat`, `acc`, `weapons`, `pet`); `race` is now a preset (`racePreset`/`applyRacePreset`) filling part slots; `avatar.js` resolves new T36 sprite names (`ears_*`, `tail_*`, `horns_*`, `head_*`, `mark_*`) with fallback to existing `race_*` sprites and recolours hats/accs via `hatColor`/`accColor`; `avatar-color.js` caches ramps + up to 4000 sprite data URLs by colour key; `cleanLook` strictly validates part ids and `#rrggbb` hex
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### Lead review of T29.1–T34 — 2026-11-30
- Accepted. Lead edits: removed the flaky `critDmg > dmg` check in the T30 lab test (the 2nd question can have higher
  base damage; failed ~1 in 12 runs); added 67°'s mirrors 113/247/293 to `LOCK_ANGLES` so 67° does not stand out. Restamped, `npm test` all passed.

### T34 — Arrow angle lock that is easy to aim — DONE — 2026-11-30
- Changed: js/ui/fbd-board.js, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. T34 bank-angle coverage, 35→37, 33→30, hysteresis 37→43 stays 37 & 37→45 releases to 45, 1° between locks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Chrome CDP on `file://` desktop (1280×800) & phone (390×780, `scrollW=390`) — single quick drag to 35° locks to `37°`, wobble to 43° holds `37°` (zero jitter), release lands cleanly at `37°` using `getScreenCTM()`, 0 console errors
- Decisions: Audited all answer angles in `js/data/questions.js` (+ `fallbackForces` & `beats-stage1.js`): the only angle outside 15° multiples + 3-4-5 family was `67°` (`s5_boss_fbd_inc_rope_vert: T`), so added `67°` to the single fixed global `LOCK_ANGLES` set for all questions (never derived from current question); snap pull = ±4° (so 30° & 37° never fight), hysteresis hold = 7° (stay locked while `<7°` away), 1° steps between locks, grading tolerance unchanged
- Questions for lead: none — reached STOP checkpoint after T34 (ready for owner to test placing arrows)
- Commit: not committed (working tree had uncommitted changes before starting)

### T33 — Music per world — DONE — 2026-11-30
- Changed: js/music.js (new), js/sfx.js, js/ui/screens/core.js, index.html, classroom/host.html, classroom/js/host/game.js, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. 11 new T33 music/urgent/stinger/mute/autoplay tests + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Chrome CDP on `file://` — before user tap music stays armed with 0 AudioContext errors, real click unlocks & plays all 5 distinct world loops (`slime`, `goblin`, `fenrir`, `orc`, `dragon`), dragon `<30%` HP speeds up (`playingUrgent=true`), mute/unmute toggles silence/resume cleanly, `VICTORY`/`DEFEAT` stingers fire; classroom projector loads `DH.Music`+`DH.SFX` while `classroom/play.html` phones load neither (always silent), 0 console errors
- Decisions: Synthesized 5 distinct 32-step WebAudio chiptune loops + dragon `<30%` HP urgent tempo boost (148→184 BPM) + victory/defeat stingers in `js/music.js` (no audio files, works from `file://`); linked mute directly via `DH.SFX.setEnabled` (`localStorage("dh_sfx")` shared with projector `#hgMute`); synced automatically from `DH.Screens.render` and `DH.HostGame.show`/`hide`
- Questions for lead: none — reached STOP checkpoint after T33 (ready for owner to play single-player and a classroom game)
- Commit: not committed (working tree had uncommitted changes before starting)

### T32 — Hit feel + board feel — DONE — 2026-11-30
- Changed: js/ui/fbd-board.js, js/sfx.js, js/ui/screens/{common,battle}.js, classroom/js/{host/battle,play/scene}.js, css/{theme,scenes}.css, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. 7 new T32 15° snap & 180° flip tests + mastery); stamp: ok (0 warnings)
- Checked: Chrome CDP on `file://` at 390×780 phone (`scrollW=390`) & 1280×800 desktop — real drag via `getScreenCTM()` shows glowing ring + big `90°` digits above finger, soft-snaps 88°→90° with snap state, drops force-coloured `#3b82f6` sparks, double-tap flips placed arrow 90°→270°, and battle triggers + clears 80ms `.is-hitstop` freeze cleanly, 0 console errors
- Decisions: Replaced question-biased snap targets with pure geometric 15° soft snap (`FBD.snapAngle(deg, 15, 5)`, ±5° pull around all 24 ticks, smooth between ticks for 37°/53°), strictly identical for right and wrong arrows; exposed `FBD.snapAngle`, `FBD.flipAngle`, `FBD.flipPlaced` for testing; added `DH.SFX.snap()` subtle tick and `K.hitStop()` 80ms animation freeze + impact flash across single-player, projector, and phone battles
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T31 — Monster attack bar — DONE — 2026-11-30
- Changed: js/sfx.js, js/ui/screens/{core,question}.js, css/scenes.css, classroom/host.html, classroom/js/host/{game,question}.js, classroom/css/host-game.css, classroom/js/play/game.js, classroom/css/play-game.css
- Tests: npm test → all passed (server + lab + mastery); stamp: ok (0 warnings)
- Checked: Chrome CDP on `file://` single-player timed (bar fills 30%→76.7%, `<=5s` triggers `.is-danger` + `body.danger-edge`, clears on submit) & untimed (no bar, no warning), plus live 21-player (20 bots + real 390×780 phone) classroom party sweep game — projector shows big red sweep bar + monster wind-up/glow + mute toggle, phone shows thin 30px sweep bar (`scrollW=390`), `danger-edge`/glow clean up on REVEAL, 0 console errors
- Decisions: Added `DH.SFX.heartbeat()` ("lub-dub" WebAudio, autoplay-safe) and loaded `js/sfx.js` + mute toggle on projector only (phones stay silent); bar fills left-to-right as monster charges while leftover cyan/green shows speed bonus + 40% CRIT mark; timed sweep turns merge the sweep banner into the red attack bar so 390px phones stay compact
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T30 — Streak you can see + weapon glow + crit — DONE — 2026-11-30
- Changed: js/data/tactics.js, js/core/game.js, js/ui/avatar.js, js/ui/screens/{common,journey,battle,reveal}.js, css/scenes.css, server/{game,tactics,party,selfpaced}.js, classroom/js/{host/game,host/question,host/battle,play/game,play/scene}.js, tests/lab.test.js, server/test.js
- Tests: npm test → all passed (server + lab + mastery, incl. T30 streakMult/weaponTier/isCrit/untimed/CSV/topStreaks tests); stamp: ok (0 warnings)
- Sim (120g, 20 bots, medium, cards=on, HF=1.50, PM=1.44): Solo `last=59.0%, early=1.7%, esc=39.4%, boss=50.0%` | Party `last=60.0%, early=1.3%, esc=38.8%, boss=63.3%` (all within T16 targets: `last>=40%, early<=20%, esc>=15%, boss 25–75%`)
- Checked: Verified single-player & classroom logic via unit suites + 120-game real-bot sim
- Decisions: Put shared `DH.Combat` (`streakMult`, `weaponTier` 0/2/3/4/5+, `isCrit` `remRatio>=0.6 && timed`, `CRIT_MULT=1.3`, `streakBadge`) in `js/data/tactics.js` (loaded everywhere); tuned `HP_FACTOR=1.50` (+`paceAdj=0.92` for untimed where crits don't occur) so timed crit boost stays dead-center in T16 targets; added `"คริติคอล"` column in classroom CSV and `crit` flag in logs; streak crack clears when Knight/Wolf shield saves streak
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T29.1 — Remove the stage-1 scene, back to the old question screen — DONE — 2026-11-30
- Changed: js/core/game.js, js/ui/screens/{question,outcome,reveal}.js, css/scenes.css, classroom/js/{host/question,play/game}.js, classroom/css/{host-game,play-game}.css, index.html, classroom/{host,play,editor}.html, server/shared.js, tools/stamp.py, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. T29.1 stage-1 REVEAL→BATTLE checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Chrome CDP on `file://` (desktop 1280×800 + phone 390×780 `scrollW=390`) and live classroom game with bots — stage 1 has no move/magic-eye scene, flows QUESTION→REVEAL→BATTLE like stages 2–5, 0 console errors
- Decisions: Removed stage-1 scene wiring and unused stage/puppet scripts from `classroom/{host,play,editor}.html`, `index.html`, and `server/shared.js`; kept `js/core/moves.js`, `js/stage/templates/move.js`, and `stage-lab.html` panel for reference (added `stage-lab.html` to `COVERAGE["js"]` in `tools/stamp.py` so reference-only lab files pass with 0 warnings); kept T27 stage-1 stories, props, T26 rules, party v2, and mastery
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T29 — Antigravity's own 50 ideas — DONE — 2026-11-30
- Changed: docs/ideas/index.html (added `a01`–`a50` right after `/*AG_IDEAS*/`; nothing else touched)
- Tests: n/a (docs-only task per T29; no game files changed)
- Checked: Served via `python -m http.server 8090` and verified `http://127.0.0.1:8090/docs/ideas/index.html` in headless Chrome CDP — 100 cards rendered (100 unique IDs, 50 `ag` ideas shown under the Antigravity chip, all advisor tags valid), 0 console/JS errors; visually inspected screenshot
- Decisions: Covered 50 fresh FBD-core ideas for Thai high-schoolers (30–60 s rounds, buildable on `main`, zero overlap with `c01`–`c50` or rejected directions) spanning classroom social/team hype (`a01`–`a10`), tactile FBD board juice (`a11`–`a18`), strategic RPG twists (`a19`–`a27`), living story/world (`a28`–`a35`), fresh FBD micro-challenges (`a36`–`a42`), and mastery/teacher tools (`a43`–`a50`)
- Questions for lead: none — reached STOP checkpoint after T29 (ready for lead to republish the page for owner ticking)
- Commit: not committed (working tree had uncommitted changes before starting)

### T28 — The magic-eye scene in single-player and classroom — DONE — 2026-11-29
- Changed: js/stage/templates/move.js, js/core/moves.js, js/ui/screens/{question,outcome}.js, css/scenes.css, classroom/js/{host/question,play/game}.js, classroom/css/{host-game,play-game}.css, stage-lab.html, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. T28 12 stage-1 scenes × intro/magicEye/ending(read/miss)/outcome + `publicQuestion` free-flight deriveMove + mastery); stamp: ok (0 warnings)
- Checked: Single-player stage 1 from `file://` (desktop 1280×800 + phone 390×780 `scrollW=390`, `submitBottom=755`, 4:3 board) & live medium party game with 20 bots + real phone (projector 1280×720 + phone 390×780 `submitBottom=757`, stage 1 shows calm intro + magic-eye + read/miss ending, stage 2 unchanged, 0 console/JS errors); visually inspected all screenshots
- Screenshots (for owner): intro `C:/Users/User/.gemini/antigravity/brain/b89d22f1-fb5d-465b-9739-40e4178ee3f7/t28_intro.png`, magic eye `C:/Users/User/.gemini/antigravity/brain/b89d22f1-fb5d-465b-9739-40e4178ee3f7/t28_magic_eye.png`, ending `C:/Users/User/.gemini/antigravity/brain/b89d22f1-fb5d-465b-9739-40e4178ee3f7/t28_ending.png`
- Decisions: `move.js` exposes `intro` (calm still scene, motion trail only on truly moving objects, no freeze brackets or attack tags), `magicEye` (1.5 s dim + object glow + sequential W/N/T/F/f arrows, tap to skip), `ending("read"|"miss")` (smaller strike when `acc < 0.999`), and combined `outcome`; fixed `deriveMove` for `k==="r"` with empty `rp` so `publicQuestion` (which strips `ex`) still renders free-flight `throw` without a beam; updated `stage-lab.html` panel to 12 questions × (intro, magic eye, read, miss)
- Questions for lead: none — reached STOP checkpoint after T28 (ready for owner to play stage 1 in single-player and classroom)
- Commit: not committed (working tree had uncommitted changes before starting)

### T27 — Stage 1 stories rewritten as calm scenes — DONE — 2026-11-29
- Changed: js/data/questions.js, js/core/moves.js, js/ui/fbd-board.js, classroom/js/editor/qform.js, server/packs.js, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. T27 calm-scene / valid-ob / no-move / unchanged-ID checks + mastery); stamp: ok (0 warnings)
- Checked: Verified all 12 stage-1 questions keep exact ids, `ex`, `rp`, `fa`, `sf`, `ob`, `rs`, `tier`, derive valid scene types without `move`, match Newtonian physics (no self-push, no future-attack hints), and start `win` with `ตาเวทอ่านแรงขาด!`
- Decisions: Dropped `move` from bank/packs/editor (`ท่าของมอน` dropdown & hint removed from `qform.js`); `DH.Moves.deriveMove` always derives directly from physics fields; `fbd-board.js` restored to standard `q.k === "flat"` check; kept `tier` only as internal picker order
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T26 — Rules back to the T16 rules, everywhere — DONE — 2026-11-29
- Changed: js/core/game.js, js/ui/screens/{common,outcome,reveal}.js, css/scenes.css, server/{game,tactics,party,selfpaced,test}.js, classroom/js/{play/game,host/question}.js, classroom/css/play-game.css, tests/lab.test.js
- Tests: npm test → all passed (server + lab + mastery, incl. new T26 0.5–0.999 zero-heart-loss tests across stages 1..5 in solo/party/single-player); stamp: ok (0 warnings)
- Checked: 120-game 20-real-bot sim (medium, cards=on, normal speed) at `HP_FACTOR = 1.40` & `PARTY_HP_FACTOR = 1.44` — **Solo (`1.40`)**: `last=57.5%`, `early=1.0%`, `esc=41.5%`, `boss=47.5%`; **Party (`1.40×1.44`)**: `last=62.5%`, `early=0.6%`, `esc=36.9%`, `boss=62.5%` (all T16 targets cleanly met; no re-tune needed)
- Decisions: Removed all T24/T25 tiers, `weakTurns`/`ตีเบา` debuff, partial chip HP, priest cleanse, and HUD/reveal weak badges everywhere; restored Priest = heal only, Knight = wrong-only cover, and damage scaling linearly with accuracy (`>= 0.5` loses no heart/HP)
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T25 — Classroom stage 1 with moves — DONE — 2026-11-29
- Changed: server/{game,tactics,party,selfpaced,test}.js, classroom/{host,play}.html, classroom/js/host/question.js, classroom/js/play/game.js, classroom/css/{host-game,play-game}.css
- Tests: npm test → all passed (server incl. T25 party partial/combo/priest-cleanse + T16 real-bot sim + lab + mastery); stamp: ok (0 warnings)
- Checked: Live medium party game with 20 normal-speed bots + real student phone in Chrome CDP (projector 1280×720, phone 390×780) — verified stage 1 shows frozen move intro (`#hqMoveStage`, `#pgMoveStage`, phone `scrollW=390`, `submitBottom=761`, exact 4:3 board) & REVEAL endings (projector class-majority + phone student's own ending), stage 2 QUESTION & REVEAL have no move clips (unchanged), 0 JS/runtime errors; visually inspected all 4 screenshots
- Decisions: Re-tuned `HP_FACTOR` `1.40 → 1.13` and `PARTY_HP_FACTOR` `1.44 → 1.58` via 120-game 20-real-bot sim (medium, cards=on, normal speed): **Solo (`1.13`)**: `last=67.9%`, `early=2.1%`, `esc=30.0%`, `boss=59.2%` (vs `1.40` old: `last=24.1%`, `esc=75.9%`, `boss=2.5%`); **Party (`1.13×1.58`)**: `last=59.0%`, `early=1.5%`, `esc=39.6%`, `boss=60.0%`; phone skips QUESTION move intro if `innerHeight < 660` so board never scrolls; `classTier` computes majority among answering students (falls back to `wrong` only if 0 answered)
- Questions for lead: none — reached STOP checkpoint after T25 (ready for owner to play stage 1 in single-player and classroom)
- Commit: not committed (working tree had uncommitted changes before starting)

### T24 — Single-player stage 1 with moves — DONE — 2026-11-29
- Changed: js/core/game.js, js/ui/screens/{common,question,outcome,reveal}.js, css/scenes.css, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. 8 new T24 tier/debuff/expiry tests + mastery); stamp: ok
- Checked: Full stage-1 run via `file://` in headless Chrome CDP at 390×780 (`scrollW=390`, `submitBottom=738`, exact 4:3 board `1.326`, zero scroll needed) and desktop 1280×800 — verified move clip plays & freezes above board, partial triggers `-1 ❤️` + `💢 ตีเบา` HUD badge + OUTCOME clip (tap-to-skip to REVEAL), stage 2 unchanged (no move clip), 0 console errors; visually inspected screenshots
- Decisions: Scoped move clips & §2 tiers strictly to `DH.MOVES_STAGES` (`[1]`) so stages 2–5 and `?lab` remain untouched; placed tactics/cards below the stage-1 quest card so the frozen move clip + prompt + 4:3 FBD board + submit fit inside 390×780; `weakTurns` applies `×0.5` on partial's counter + 1 following question (capped at `×0.5` with `exhausted`, cleansed by `heal` card / Priest ult)
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T23 — Move clip templates — DONE — 2026-11-29
- Changed: js/stage/templates/move.js (new), stage-lab.html (added Moves panel: 12 stage-1 questions × intro/full/partial/wrong), index.html (script tag), tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. all 12 stage-1 moves × intro + 3 endings + mastery); stamp: ok (`move.js?v=6a1a7b3b`, 0 warnings)
- Checked: Verified all 12 stage-1 questions build and render intro (with freeze) + full/partial/wrong endings cleanly in Node lab test suite
- Decisions: Ported mock pixel motion (`throw`, `slide`, `shove`, `swing`, `drop`) driven by `q.rp/fa/sf/ob/rs`, with `DH.StageHero` avatar support + silhouette fallback, §5.2 boss-as-subject (`s1_flat_push_left` hero pushes King Slime left with no twin), and §5.3 rightward yank (`s1_flat_pull_smooth`, `s1_flat_pull_right_f`)
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T22 — Stage 1 move data + deriveMove — DONE — 2026-11-29
- Changed: js/core/moves.js (new), js/data/questions.js (stage 1 = 12 moves), js/core/adaptive.js, js/core/game.js, js/ui/fbd-board.js, classroom/js/editor/qform.js, server/{shared,packs,game,selfpaced}.js, index.html, stage-lab.html, classroom/{host,play,editor}.html, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. 17 new T22 assertions + mastery); stamp: ok (0 warnings)
- Checked: n/a (pure data/logic/editor schema; verified all 12 stage-1 moves, 8-tier deriveMove table, and Adaptive tier picker in Node)
- Decisions: Preserved all 8 original stage-1 IDs + added 4 new (`s1_move_spit`, `s1_flat_push_smooth_left`, `s1_flat_slide_stop`, `s1_hang_pull_left`) = 40 bank questions total; `fbd-board.js` hides the flat floor when `q.move === "throw"` so teacher free-flight questions work cleanly without leaking answers; `Adaptive.pick` accepts optional `opts.tier` (1 on opener, 3 on sweep) with full fallback on untiered stages/packs
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T21 — Monster-moves mock fixes — DONE — 2026-11-29
- Changed: tools/props/build_props.py, js/data/prop-sprites.js (regenerated, 22 props), docs/design/monster-moves.md, prototypes/monster-moves-mock.html, index.html & classroom/*.html & stage-lab.html (stamp `?v=`)
- Tests: npm test → all passed (server + lab + mastery); stamp: ok (`prop-sprites.js?v=b22b9250`, 0 warnings)
- Checked: Inspected generated `goo_ball.png` and `cart.png` pixel art; opened `prototypes/monster-moves-mock.html` via `file://` in headless Chrome CDP at 390×780 (`svg=280×211`, ratio `1.327`, `scrollW=390`, `submitBottom=707`) and 1280×720 (`svg=420×316`, ratio `1.329`, `submitBottom=675`) — zero letterboxing, real pointer drags at `0°/45°/180°/225°/270°` all landed with `0°` error at both sizes, `goo_ball` renders crisply in Move 1, 0 console errors
- Decisions: Added both `goo_ball` (glossy green blob with drips, no face) and `cart` (wooden push-cart with spoked wheels) to `tools/props/build_props.py`; fixed `s1_flat_push_left` back to hero pushing King Slime (`F 180` from hero, `f 0`), `s2_flat_angled_push` FBD subject to `cart` (`F 330` from Goblin King), and `s1_move_spit` subject to `goo_ball`; sized `.fbd-board` width (`280px` phone / `420px` projector) with `.fbd-svg { width: 100%; height: auto }` so there is zero letterboxing or pillarbox
- Questions for lead: none — reached STOP checkpoint after T21 (ready for owner to replay `prototypes/monster-moves-mock.html`)
- Commit: not committed (working tree had uncommitted changes before starting)

### T20 — Monster moves: every question is the monster's attack (design + mock) — DONE — 2026-11-29
- Changed: docs/design/monster-moves.md (new, ≤ 2 pages), prototypes/monster-moves-mock.html (new, zero game code changes)
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: Opened `prototypes/monster-moves-mock.html` via `file://` in headless Chrome CDP at 390×780 (`scrollW=390`, `submitBottom=731`, `touchAction=none` — zero scroll while dragging) and 1280×720 projector (`submitBottom=674`); played all 3 Stage 1 moves (`throw` spit, `slide` decelerating slime, `swing` ⚠️ Sweep slingshot) through intro → freeze (`เวลาหยุด!`) → real `FBD` + `DH.Grading` → all 3 endings (dodge + golden counter flash, grazed −1 ❤️ + `ตีเบา ×0.5` weak counter, direct hit −2 ❤️ sweep + no counter); visually inspected screenshots, 0 console errors
- Decisions: Mapped `grading.js` existing `acc` bands (`≥ 0.999` / `0.50–0.99` / `< 0.50`) directly to the 3 move tiers; `ตีเบา` applies `×0.5` to this turn's staggered counter + 1 following question (non-stacking, cleansed by Heal/Priest, never stacks under `exhausted`); Party v2 rules stay intact with `partial` adding 1 chip HP + `ตีเบา` while still counting toward Team Rush; designed 6 reusable `js/stage/` move templates + auto-derivation from existing `qform.js` fields + 1 optional `ท่าของมอน` dropdown (`อัตโนมัติ`)
- Questions for lead: none — reached STOP checkpoint after T20 (ready for owner to play `prototypes/monster-moves-mock.html` and review `docs/design/monster-moves.md`)
- Commit: not committed (working tree had uncommitted changes before starting)

### T19 — Questions v2 proposal + mock (design) — DONE — 2026-11-28
- Changed: docs/design/question-v2.md (new, ≤ 3 pages), prototypes/question-scene-mock.html (new, zero game code changes)
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: Opened `prototypes/question-scene-mock.html` via `file://` in headless Chrome CDP at 390×780 (`maxScrollWidth=390`) and 1280×720 projector — verified all 6 combos (Option 1 Story Strip & Option 2 Live World + drag-dimming × 3 real questions: `s1_flat_pull_smooth`, `s1_hang_wall_push`, `s2_inc_30_smooth_rope`), live `DH.Grading` check button works, neutral hero silhouette + existing sprites render crisply, 0 console errors; visually checked screenshots
- Decisions: Proposed 60-question v2 bank (12/stage = 4 story slots × 3 variants, keeping all 36 existing IDs with 6 rewrites + 24 new so teacher packs never break and every mistake code has ≥ 6 questions across ≥ 3 scenes); wrote Stages 1–2 (24q) in full with exact physics (incl. fixing `s1_flat_pull_smooth` unbalanced `F` from constant velocity to accelerating) and Stages 3–5 (36q) as 1-line outlines; designed optional `slot`/`beat`/`scene` fields with full fallback in `Adaptive.pick`, packs, and editor
- Questions for lead: none — reached STOP checkpoint after T19 (ready for owner review of `docs/design/question-v2.md` and `prototypes/question-scene-mock.html`)
- Commit: not committed (working tree had uncommitted changes before starting)

### T17 — Clip template + job attacks, stage 1 only — DONE — 2026-11-28
- Changed: js/stage/templates/clash.js (new), stage-lab.html, index.html (script tag for stamp), tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. 4 new clash tests + mastery); stamp: ok (0 warnings)
- Checked: Opened `stage-lab.html` via `file://` in headless Chrome CDP at 1× (`316×178` inner canvas) and 390×720 phone width (`scrollWidth=390`), cycled all 10 clips (5 jobs × win/lose) + Stage 2 Goblin fallback; visually verified contact sheet of all 5 distinct job attacks (warrior crescent slash, archer parabolic arrow arc, mage fireball + explosion burst, knight shield bash + blue-gold spark ring, priest sky-down holy light beam) + lose slam/knock-back/red flash; 0 console errors
- Decisions: Set clip durations to `2.6 s` (win) and `2.4 s` (lose) and clamped `t <= dur` so clips hold the final frame cleanly; added `DH.StageHero` alias + lazy hero build from `env.look` and static sprite fallback for stages 2–5 (`assetPrefix`-aware for classroom T18)
- Questions for lead: none — reached STOP checkpoint after T17 (ready for owner review of all 10 clips in `stage-lab.html` before T18)
- Commit: not committed (working tree had uncommitted changes before starting)

### T16 — Remove last stand, tune monster HP with the real bots — DONE — 2026-11-28
- Changed: server/game.js, classroom/js/host/{battle,question}.js, classroom/js/play/{scene,game}.js, classroom/css/{host-game,play-game}.css, server/test.js (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: 20 normal-speed bots (2×5p parties + 10 Lone Wolves), medium + cards in Chrome CDP to SUMMARY — slime DEFEAT (2/2), goblin ESCAPE (2100 HP), fenrir DEFEAT (2/2), orc ESCAPE (1609 HP), dragon DEFEAT (2997 HP); 0 1-HP clings, 0 lastStand, 0 console errors
- Real-bot sim (`server/game.js`, 20 bots, medium, cards on, `HP_FACTOR=1.40`, `PARTY_HP_FACTOR=1.44`, 200g / 40g test):
  | Team | Fell-last | Fell-early | Escaped | Boss-win |
  | --- | --- | --- | --- | --- |
  | solo | 64.9% (66.9%) | 0.6% (1.3%) | 34.5% (31.9%) | 53.5% (40.0%) |
  | party | 60.5% (67.5%) | 1.4% (1.9%) | 38.1% (30.6%) | 51.5% (45.0%) |
- Decisions: Removed all `lastStand` server logic, UI banners, and CSS cleanly; tuned `HP_FACTOR` 0.80→1.40 and `PARTY_HP_FACTOR` 1.35→1.44 using real `botPlace` partial credit + cards + normal bot timing (scales linearly with `g.n`)
- Questions for lead: none (STOP checkpoint reached; ready for owner replay with 20 normal-speed bots)
- Commit: not committed (working tree had uncommitted changes before starting)

### T15 — Monsters must last their questions — DONE — 2026-11-28
- Changed: server/game.js, classroom/js/host/{battle,question}.js, classroom/js/play/{scene,game}.js, classroom/css/{host-game,play-game}.css, server/test.js (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: Full medium Party v2 game in Chrome CDP (`1280×720` + `390×720`, normal pace & normal bot speed `botSpeed=1`, 2 parties + 2 Lone Wolves) to SUMMARY — played all 13/13 questions (`slime 2/2`, `goblin 2/2`, `fenrir 2/2`, `orc 3/3`, `dragon 4/4`), sweep fired on every monster's last question, Last Stand triggered cleanly on slime/fenrir/dragon with `🔥 <monster> ฮึดสู้ครั้งสุดท้าย!` visually verified on projector & phone; 0 console errors
- Sim (`medium [2,2,2,3,4]`, 80g, normal bot timing `remRatio 0.15..0.85`, `HP_FACTOR=0.80`, `PARTY_HP_FACTOR=1.35`):
  - Solo: skill 0.70 → `88.5%` last-Q kill, `2.0%` last stand; skill 0.45 → `3.90` escapes/game (cards on: `66.2%` kill, `6.0%` LS, `3.67` esc)
  - Party: skill 0.70 → `80.5%` last-Q kill, `5.8%` last stand; skill 0.45 → `3.88` escapes/game (cards on: `69.7%` kill, `11.8%` LS, `3.62` esc)
- Decisions: Clamped `sync` monster HP to `1` (`lastStand: true`) when overkill lands before `qInStage === count` (overkill still scores; skips monster heal while in last stand; falls on last question with any damage, escapes on 0 damage; boss included; self-paced & single-player untouched)
- Questions for lead: none (STOP checkpoint reached; ready for owner replay of medium Party v2)
- Commit: not committed (working tree had uncommitted changes before starting)

### T14 — Party v2 in real game lengths — DONE — 2026-11-28
- Changed: server/party.js, server/tactics.js, server/game.js, server/selfpaced.js, server/rooms.js, server/test.js
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: Real-length sims (60g, skill=0.70; tuned only `SWEEP_PARTY_RATIO` 0.4→0.6) + `isSweep`, `+50%` stage HP, name filter tests:
  | Length | Counts | Wolf vs Party | 5p K+P downed | 5p DPS downed | Min stage HP-loss |
  | --- | --- | --- | --- | --- | --- |
  | short | 1,1,1,2,3 | -2.55% | 3.3% | 26.8% | 100.0% |
  | medium | 2,2,2,3,4 | -0.50% | 6.8% | 47.3% | 100.0% |
  | long | 3,3,3,4,5 | +0.58% | 9.3% | 70.8% | 100.0% |
- Decisions: `isSweep(q, n)` fires at `q === n` + `q % 3 === 0` (`q < n - 1`, never consecutive); `newStage` refills `+ceil(maxHp*0.5)`; restored `หี` in `BAD_WORDS` (`party.js` & `rooms.js`) via `/หี(?!บ)/`
- Questions for lead: none (STOP checkpoint reached; ready for owner playtest)
- Commit: not committed (working tree had uncommitted changes before starting)

### T13 — Party v2 screens — DONE — 2026-11-28
- Changed: classroom/js/host/{question,battle}.js, classroom/js/play/{tactics,scene,game}.js, classroom/css/{host-game,play-game}.css (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: Headless Chrome CDP on Party v2 (`long`, 2 parties + 2 Lone Wolves) + Solo+cards — verified Q1 combo (`⚡ ปาร์ตี้ติดคอมโบ!`, Projector `teamWaves` cluster + `⚡ COMBO ×1.25!` burst), Q2 combo-miss (`ขาดอีก 1 คนจะติดคอมโบ`, zero player names), Q3 Boss Sweep warnings (`.hq-sweep` 1280×720, `.pg-sweep` 390×720 `sw=390`) & sweep REVEAL (`⚠️ ท่าใหญ่: ปาร์ตี้ −1 HP`), Solo+cards works with zero class-shield UI; 0 console errors; visually checked screenshots
- Decisions: Capped wave step to `1150 ms` (≤ 4 waves) / `1050 ms` (5 waves) so worst-case 5-wave + ult BATTLE completes in ~6.6 s (≤ 9 s); added dark opaque backdrop to `.hg-battle-ev .hp-callouts .hp-ev` for high contrast over bright arena skies; kept solo-team top-5 animation untouched except removing class-shield block visuals
- Questions for lead: none — reached STOP checkpoint after T13 (ready for owner playtest of Party v2 before Milestone E)
- Commit: not committed (working tree had uncommitted changes before starting)

### T12 — Party v2 rules on the server — DONE — 2026-11-28
- Changed: server/party.js, server/tactics.js, server/game.js, server/selfpaced.js, server/test.js
- Tests: npm test → all passed (server + lab + mastery); stamp: ok
- Checked: Balance & survival sim (400q, skill=0.70): wolf=53869 vs party=56721 (diff=-5.03%, within ±10%); 5p downed%: K+P=5.5% vs DPS-only=48.0% (> 2×)
- Decisions: Removed class shield (`SHIELD_RATE`/fields) in all modes; implemented Always-On Counter (`STAGE_DMG`), q3 Boss Sweep (`sweep: true`), Team Rush combo (`COMBO_RATE=0.80`, size-scaled `COMBO_MULT`, knight cover, offline excluded, never names who missed), `PARTY_HP_PER_MEMBER=2`, `PRIEST_HEAL=2`, `STAGE_CLEAR_HEAL=1` (solo/self), and `battle.teamWaves` (top 4 parties + top-3 Lone Wolf wave)
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T11 — Mastery: early tier for right answers needing re-test — DONE — 2026-11-28
- Changed: js/core/mastery.js, css/systems.css, js/ui/screens/summary.js, classroom/js/play/game.js, classroom/js/host/summary.js, tests/mastery.test.js (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab + 19 mastery/transfer tests); stamp: ok
- Checked: Verified `1 right = early` and `right twice on same qid = early` (blue `🔵 ถูกแล้ว รอวัดซ้ำ`) in `tests/mastery.test.js`; legends, CSV tier labels, and `dh_history` updated automatically via `TIER_META`
- Decisions: Placed `early` (`t-early`, calm sky-blue) between `mastered` and `improving` in `TIER_META`; `unstable` now exclusively covers patterns that contain a miss
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T10 — Learning curve on the end screens — DONE — 2026-11-28
- Changed: js/core/mastery.js, js/ui/screens/summary.js, server/game.js, classroom/js/host/summary.js, classroom/js/play/game.js, css/systems.css, server/test.js (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab + mastery, incl. CSV tier/telemetry columns & classCurve/studentGrid checks); stamp: ok
- Checked: Live Chrome headless across all 3 required views — single-player via `file://` at 390×720 (`dh_history` cross-run trend, 5 topic pills, inline SVG curve above mistakes, sw=390), classroom phone at 390×720 (chart + 5 topic pills + avg ms/edits, sw=390), projector at 1280×720 (class curve + student×topic grid); 0 console errors, visually verified screenshots
- Decisions: Placed shared pure SVG chart (`chartSvg`) and topic badge renderers in `js/core/mastery.js` + `.lc-*` styles in shared `css/systems.css`; kept every existing single-player summary block untouched; CSV appends 5 Thai topic tier columns + `เวลาเฉลี่ย (ms)` + `จำนวนแก้เฉลี่ย`
- Questions for lead: none — reached STOP checkpoint after T10 (ready for owner/advisor review + owner pick on `docs/design/party-v2.md`)
- Commit: not committed (`handoff/TASKS.md` had uncommitted lead edits before starting)

### T9 — Mastery rules + transfer — DONE — 2026-11-28
- Changed: js/core/mastery.js (new), js/core/adaptive.js, js/core/game.js, server/selfpaced.js, server/shared.js, tests/mastery.test.js (new), package.json, index.html, classroom/{host,play}.html
- Tests: npm test → all passed (server + lab + 18 mastery/transfer tests); stamp: ok
- Checked: n/a (pure logic + 18 hand-written unit & transfer tests in `tests/mastery.test.js`)
- Decisions: Guarded `improving` with `rightCount/n >= 0.25` when `n >= 4` so "1 right of 10" always returns `unstable` even when the 1 right is the 10th question; prevented empty-board/missing-force answers from passing direction codes (`N_VERTICAL` requires `N` placed, etc.); transfer boost (`TRANSFER_BOOST = 8`) applies only when `opts.transfer` is true (single-player & classroom `self`)
- Questions for lead: none
- Commit: not committed (`handoff/TASKS.md` had uncommitted lead edits before starting)

### T8 — Answer telemetry — DONE — 2026-11-28
- Changed: js/ui/fbd-board.js, js/core/game.js, classroom/js/play/game.js, server/game.js, server/selfpaced.js, server/test.js (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab, incl. sync & self `p.log` and `cleanMeta` tests); stamp: ok
- Checked: n/a (verified board edit counter + server sync/self telemetry logs via automated tests)
- Decisions: Attached `_meta: { edits, firstMs }` to submitted board state (safely ignored by `gradeAnswer` & `cleanPlace`) and preserved `_meta` across mid-question card re-renders; recorded `{ n, qid, stage, topic, codes, acc, ok, ms, firstMs, edits }` in `g.log` (single-player, auto-saved with `g`) and `p.log` (classroom sync & self)
- Questions for lead: none
- Commit: not committed (`handoff/TASKS.md` had uncommitted lead edits before starting)

### T7 — Apply the approved storyboard — DONE — 2026-11-28
- Changed: js/data/questions.js, js/data/story.js, server/game.js, js/ui/screens/reveal.js, classroom/js/host/question.js, classroom/js/play/game.js, css/scenes.css, server/test.js (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab, incl. non-empty `win`/`lose` across all 36 bank questions & `publicQuestion` stripping test); stamp: ok
- Checked: Verified via script that zero physics fields (`id`, `ex`, `rp`, `fa`, `ia`, `tol`, `tm`, `ob`, `sf`) changed on any of the 36 questions; 10 `t` texts replaced and 36 `win`/`lose` added verbatim from `docs/design/storyboard.md`
- Decisions: Shown `.rev-story` banner right after answers lock in single-player reveal, projector reveal (uses class `avgAcc >= 0.5`), and phone reveal (uses student `acc >= 0.5`)
- Questions for lead: none
- Commit: not committed (`handoff/TASKS.md` had uncommitted lead edits before starting)

### T6.2 — Make the party matter + remove the class shield — DONE — 2026-11-28
- Changed: docs/design/party-v2.md (doc only; zero code changes)
- Tests: npm test → all passed (no code changes since T6.1); stamp: ok
- Checked: n/a (doc only; ran 12,000q Node sim at skill=0.70 comparing current vs v2)
- Decisions: Recommended softened Team Rush combo (≥80% active pass + Knight covers 1 miss + size-scaled ×1.25..×1.50 so 5p isn't punished vs 2p and weak students aren't blamed), Team Wave battle animations on projector, removing Class Shield across all modes, and replacing it with Always-On Counter (Stage 4–5 = 2 HP/miss) + q3 Boss Sweep + PARTY_HP_PER_MEMBER=2 + Priest +2 HP (sim: 5p K+P 6.1% downed vs DPS-only 50.1%, Wolf vs Party -4.40%)
- Questions for lead: Ready for owner review; continuing directly to T7 per plan
- Commit: not committed (`handoff/TASKS.md` had uncommitted lead edits before starting)

### T6.1 — Fixes from the lead review — DONE — 2026-11-28
- Changed: server/party.js, server/tactics.js, server/test.js, classroom/js/play/{game,tactics,scene}.js, classroom/js/host/question.js, docs/design/storyboard.md (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab, incl. party+cards HP & หีบสมบัติ filter tests); stamp: ok
- Checked: Live Chrome headless (party + default cards ON, phone 390×720): confirmed single HP bar (`.pg-pt-bar`, zero `.pt-hearts`), cards still active, Lone Wolf shield reveal shows only 1 row (no Knight row), 0 console errors
- Decisions: Added `party.healPool()` so heal card & Priest ult restore +1 party/wolf HP in party mode; neutralized weapon verbs across all 36 storyboard win/lose lines (`s4_dec_inc_30_w` lose & `s2_flat_angled_push` lose too) and removed `departClass` change
- Questions for lead: none
- Commit: not committed (`handoff/TASKS.md` had uncommitted lead edits before starting)

### T6 — Party mode during the game — DONE — 2026-11-28
- Changed: server/game.js, server/test.js, classroom/js/host/{game,question,battle,board,summary}.js, classroom/js/play/game.js, classroom/css/{host-game,play-game}.css (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab, incl. party CSV assertion); stamp: ok
- Checked: Live Chrome headless (host 1280×720 + 2 phones 390×720) — played full 5-stage party game (2 parties + 2 Lone Wolves) to FINAL/SUMMARY + CSV download, visually verified reveal/board/final/phone screenshots; verified solo mode has zero party UI & 0 console errors
- Decisions: Placed party HP strip directly under host top bar (`has-party-strip`), showed effect callouts in both REVEAL and BATTLE, rendered party average board side-by-side with Top 10 on BOARD plus trophy strip on FINAL/SUMMARY; CSV adds `ปาร์ตี้` and `ฉายเดี่ยว` columns only in party mode so solo CSV stays unchanged
- Questions for lead: none — reached STOP checkpoint (ready for owner to try party mode & review `docs/design/storyboard.md`)
- Commit: see git log (T6: Party mode during the game)

### T5 — Party lobby UI — DONE — 2026-11-28
- Changed: classroom/js/setup.js, classroom/js/play.js, classroom/js/lobby.js, classroom/css/classroom.css (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: Live server + headless Chrome (host 1280×720 + 2 isolated phones 390×720 + 5 bots): party toggle, create/join/move bot to party, zero console errors, both phones scrollWidth=390 (no horizontal scroll), visually inspected screenshots
- Decisions: Hid wandering plaza sprites behind party columns on projector (`is-party`) and anchored join feed to bottom-right to avoid overlap; added quick `＋ สร้างปาร์ตี้` and per-player `สร้างปาร์ตี้ใหม่ให้คนนี้` actions for teachers; solo mode lobby untouched
- Questions for lead: none
- Commit: see git log (T5: Party lobby UI)

### T4 — Party rules on the server — DONE — 2026-11-28
- Changed: server/party.js (new), server/rooms.js, server/game.js, server/test.js
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: n/a (server rules + live WS & 240q balance sim in server/test.js)
- Decisions: Tuned `LONE_WOLF_DMG_MULT` 1.20 → 1.12 so equal-skill Lone Wolves vs parties stay balanced across skills (240q sim, skill=0.72: wolf=29459, party=28675 [full5=28430, duo=29287], diff=+2.73%; at 1.20 wolf led by +10.09%); 1-member parties auto-dissolve into Lone Wolf at game start; mid-game joiners enter as Lone Wolf
- Questions for lead: none
- Commit: see git log (T4: Party rules on the server)

### T3 — Storyboard + question pass — DONE — 2026-11-28
- Changed: docs/design/storyboard.md (doc only; zero code changes)
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: n/a (doc only; verified all 36 bank question ids & transfer counts via node script)
- Decisions: Kept all 36 questions (0 REPLACE needed), proposed sharper monster-driven `t` on 9 passive questions, added funny Thai `win`/`lose` lines for all 36, proposed 3 small `story.js` edits, flagged 2 narrow transfer sub-cases (vertical-angle trap in S5; no multi-body in S5)
- Questions for lead: none (ready for owner/advisor review while T4–T6 proceed)
- Commit: see git log (T3: Storyboard + question pass)

### Owner Direction Update (post-T2) — Ready for Lead — 2026-11-28
- Changed: docs/design/game-direction.md (no game code touched)
- Tests: npm test → all passed (no code changes since T2); stamp: ok
- Checked: n/a (design alignment with owner)
- Decisions: Owner rejected T1/T2 2-step mechanics and chose to build on main's fast FBD-only Kahoot-RPG core: (1) Classroom Multi supports both Solo Arena & Guild/Party Raid with fair "🐺 ฉายเดี่ยว (Lone Wolf)" opt-in (avg team score + solo compensation buff); (2) Single-player RPG stays for high-school teachers; (3) Full 5-stage storyboard + in-world FBD questions (zero grey boxes); (4) End screen upgraded with behavioral telemetry, cross-scenario mastery rules (≥2-3 consecutive right), and Learning Curve graph
- Questions for lead: Please review docs/design/game-direction.md and replace parked beat tasks (P1–P5) with new build tasks for this direction
- Commit: not committed (working tree has pre-existing uncommitted changes)

### T2 — Job attacks: every job fights with its own weapon — DONE — 2026-11-28
- Changed: docs/design/job-attacks.md, prototypes/job-attack-mock.html (zero game code touched)
- Tests: npm test → all passed (server + lab); stamp: ok (all stamps up to date)
- Checked: prototypes/job-attack-mock.html at 390x720 mobile (zero scroll across Defend FBD, Swordsman, Archer) & 1024x760 desktop via file://
- Decisions: Recommended M1 (Resultant Arcane Blast), K1 (Angled Shield Deflect via N), P1 (Light Tether Tension); Archer fix uses pull-anywhere drag + live θ/v readout + 38% Force-Sight arc on right flight-FBD + tiered hurtbox
- Questions for lead: Which options for Mage (M1/M2), Knight (K1/K2), and Priest (P1/P2) does the owner pick? How did the drag-slash and parabolic bow feel in prototypes/job-attack-mock.html?
- Commit: not committed (working tree had 53 pre-existing uncommitted files before T2 started)

### T1 — Redesign the battle mechanic — DONE — 2026-11-28
- Changed: docs/design/mechanic-proposal.md, prototypes/force-duel-mock.html (optional mock; zero game code touched)
- Tests: npm test → all passed (server + lab); stamp: ok (all stamps up to date)
- Checked: index.html?lab=1 (390px mobile scroll audit), stage-lab.html (all scenes), prototypes/force-duel-mock.html (file://)
- Decisions: Recommended Option A (Force-Manipulation Duel: draw FBD, then cut/counter a force on the same board—zero MCQ) + whole-class 5-job Raid HUD and 2-layer learning curve; built optional Stage 1 clickable mock in prototypes/
- Questions for lead: Which option (A, B, or C) does the owner pick? If Option A, should we keep solo tactic cards out of beat turns?
- Commit: not committed (working tree had 52 pre-existing uncommitted files before T1 started)

### T0 — Lead: handoff set up — DONE — 2026-11-28
- Changed: AGENTS.md, GEMINI.md, handoff/TASKS.md, handoff/UPDATES.md, tools/status.py, .claude/settings.json
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: stage-1 lab plays end to end at index.html?lab=1 (done by the lead before handoff)
- Decisions: worker commits locally per task, never pushes
- Questions for lead: none
- Commit: see git log
