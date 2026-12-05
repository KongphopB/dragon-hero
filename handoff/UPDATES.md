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

### T50 — Battle effects that hit hard — DONE — 2026-12-04
- Changed: css/anim-fx.css, classroom/js/host/battle.js, js/ui/screens/battle.js, server/tactics.js, tests/lab.test.js, stamped HTML files, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T50 Battle FX safety & coverage checks + mastery); stamp: ok (0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Added `look: p.look` to `out.ults` in `server/tactics.js` (with fallback lookup) so the 1.1s anime `.ult-cutin` inside `#hgFx` renders the actual ult caster's xl avatar; kept `DH.Avatar.attackStyle` unchanged (`melee`/`ranged`) so `anim-hero.css` stays intact while mapping jobs to 2×+ style VFX (`fx-melee` 3 crossing slashes, `fx-ranged` 5-arrow volley, `fx-magic`/`fx-holy` spinning circle + burst, `fx-slam` ground shockwave + debris, 14 random-var sparks, 60ms monster brightness flash); CRIT zoom punch animates CSS `scale` on `.hg-world-wrap`/`.actors-row` (never `transform` on `.scene-stage`/`#hgWorld`)
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T50: Battle effects that hit hard")

### T49 — Battle scene shrinks after the first CRIT + "great job" for students who answered nothing — DONE — 2026-12-04
- Changed: css/scenes.css, css/anim-fx.css, classroom/js/play/game.js, tests/lab.test.js, stamped HTML files, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. T49 critShake/sceneShake checks + mastery); stamp: ok (0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Converted both `critShake` (`css/scenes.css`) and `sceneShake` (`css/anim-fx.css`) from `transform: translate(...)` to CSS `translate` with rule comments so `#hgWorld` inline `scale(k)` is never overridden; `is-hitstop` uses only `animation-play-state` + `::after` (no `transform`); phone `finalScreen()` checks `!(me.answered > 0)` before showing the zero-mistakes praise
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T49: Battle scene shrinks after the first CRIT + 'great job' for students who answered nothing")

### T48 — Demo polish for the classroom — DONE — 2026-12-04
- Changed: server/{index,rooms,game,test}.js, classroom/js/{setup,host/question}.js, classroom/host.html, ARCHITECTURE.md, docs/art/bg-requests.md (lead file), handoff/{TASKS,UPDATES}.md (`index.html` unchanged)
- Tests: npm test → all passed (server incl. `/healthz` & `showCounts` checks + lab + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Replaced existing JSON `/healthz` response with `200 ok` (`text/plain`) as requested and updated `server/test.js` health check accordingly; passed `showCounts` from `server/game.js` `hostView` (same server-resolved pattern as `hideWrong`, plus `v.settings`/`ctx().room` fallback in `statsHtml`)
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T48: Demo polish for the classroom", incl. docs/art/bg-requests.md)

### T47 — Re-stage every quest film and the boss films to match the story — DONE — 2026-12-04
- Changed: js/data/cutscenes.js, tests/lab.test.js, index.html, preview.html, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. Re-staged quest & boss films T47 checks across all 15 quests + 5 bosses + ending + mastery); stamp: ok (0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4; ready for lead/owner review in `preview.html`)
- Decisions: Re-staged all 15 quests with matching T46 sets, rope/chain anchors aligned to SVG hooks, `veg_cart`, `munch`/`bounce`/`flinch`/`drag` actions, and hero walk-in on every outro (no teleporting); mini-monsters use `face:"r"` (native left-facing) and flip right when fleeing; boss films use `ZONE_SET` + `bounce` entry + hero `flinch` step-back; `ending` hangs egg cage over `lava_pit` on 2 chains and `unrope`s on open; no lines changed so `voice-script.md` stays in sync
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T47: Re-stage every quest film and the boss films to match the story")

### T46 — Set pieces and a real vegetable cart — DONE — 2026-12-04
- Changed: js/data/scenes.js, tools/props/build_props.py, js/data/prop-sprites.js (rebuilt), js/data/zones.js, js/data/questions.js, tests/lab.test.js, index.html, preview.html, classroom/{host,play}.html, stage-lab.html, handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. Set pieces & veg_cart T46 checks + mastery); stamp: ok (0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Painted all 11 transparent 320×180 crispEdges SVG sets (`veg_rows`, `veg_rows_front`, `goo_pond`, `wood_beam`, `tree_lift`, `branch`, `ice_lake`, `rock_ledge`, `rails`, `fort_hall`, `lava_pit`) grounded at y≈131; `veg_cart` matches `cart` size & y=57 wheel line with cabbages, carrots, and a ribbed pumpkin; changed only `"ob": "veg_cart"` on the 3 specified questions in `questions.js`
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T46: Set pieces and a real vegetable cart")

### T45 — Livelier film engine — DONE — 2026-12-04
- Changed: js/ui/cutscene.js, css/cutscene.css, tests/lab.test.js, index.html, preview.html, AGENTS.md (lead edit), handoff/{TASKS,UPDATES}.md
- Tests: npm test → all passed (server + lab incl. Cutscene engine T45 checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: n/a (no browser checks per AGENTS.md step 4)
- Decisions: Breathing uses CSS `scale` (stacks cleanly with `--s` & `face-l`); ropes track live `.cs-body` rects per rAF in a non-scaling-stroke SVG overlay; added optional `rot` on `add` / `{ rot, to, ms }` for tilted hanging props (e.g. `shop_sign`); `prefers-reduced-motion` disables decorative animations
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T45: Livelier film engine", incl. AGENTS.md lead edit)

### T44 — Ending film after the dragon — DONE — 2026-12-04
- Changed: js/data/cutscenes.js, js/ui/screens/finale.js, js/core/game.js, docs/story/voice-script.md, tests/lab.test.js, index.html, preview.html
- Tests: npm test → all passed (server + lab incl. 5 T44 checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: n/a (skipped browser checks per owner rule 2026-12-04; owner plays at STOP)
- Decisions: Egg prop dynamically resolves `egg` or `dragon_egg` in `DH.PROP_SPRITES` (skips cleanly if absent); cheering guild crowd filters against `DH.NPCS.list` (6 NPCs spaced evenly left/right); `g.endingFilm` persisted via `saveRun(true)` before playing so reloading `VICTORY` does not replay
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T44: Ending film after the dragon")

### T43 — Boss intro and after-boss films for the 5 zone bosses — DONE — 2026-12-03
- Changed: js/data/cutscenes.js, js/ui/cutscene.js, js/ui/screens/{zone-board,stage-end}.js, js/core/game.js, docs/story/voice-script.md, tests/lab.test.js, index.html
- Tests: npm test → all passed (twice: server + lab incl. 22 new Boss films checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: `http://localhost:8090/` at 1280×800 & 375×812 — Zone 1 full loop (board → 2 quests → bossIntro → mid-battle reload no replay → win + heal → bossDown + ❤️ heal card → draft reload no replay → guild), Zone 2 bossFlee + reload no replay, plus visual check of all 5 bosses (incl. dragon zoom/shake & Fenrir 3 Silver Sword NPCs); 0 console/page errors
- Decisions: Fixed 3 visual bugs caught in self-review: (1) monster sprites natively face left so bosses use `face:"r"` (and flip right when fleeing), (2) boss `y:12` + tuned `BOSS_SIZE` (`1.48–1.65`) for 375px headroom, (3) moved `if (st.wait)` below `if (st.fx)` in `js/ui/cutscene.js` so `fx: "card"`/`"stamp"` with `wait:` render instead of being swallowed
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T43: Boss intro and after-boss films for the 5 zone bosses")

### T42 — Check the new creator in the classroom phone page — DONE — 2026-12-03
- Changed: handoff/{BRIEF.md,TASKS.md,UPDATES.md} (no code changes needed — creator & phone flow already clean)
- Tests: npm test → all passed (twice: server + lab + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: `npm start` (`http://localhost:8080/classroom/host.html` + `classroom/play.html`) at 390×844 & 1280×800 — all 7 steps passed, 0 console/page/network errors: `../assets/bg/bg_plaza.webp` loaded, all 6 carousels scrolled/picked (‹ › arrows on desktop, swipe on 390px), info panel on right, 0 horizontal overflow (375px<=390px, 1265px<=1280px), empty-name toast+focus worked, submit & `plEdit` edit-character updated teacher lobby live
- Decisions: Left `css/creator.css` & `classroom/js/play.js` untouched (8px sword-tip touch on translucent right info panel at 390px & desktop ‹ › button edges didn't clip content or hurt usability)
- Questions for lead: none
- Commit: committed locally on wip/guild-update ("T42: Check the new creator in the classroom phone page", incl. handoff/ lead edits)

### Lead: character creator rebuilt to the owner's sketch — 2026-11-30 (commit 440c908, pushed to wip/guild-update)
- `js/ui/creator.js` + `css/creator.css`: tabs and step nav removed. Big centred title "สร้างตัวละครของคุณ"; wide
  town-square stage (shell widens to 1040px via `.solo-shell:has(> .cc-card)`), info panel overlaid on the right,
  turn button top-left; name box + random/undo/mute under the stage; one horizontal card carousel per choice
  (tribe, play style, outfit, eyes, hat, skin) with ‹ › arrows on desktop, swipe on phones.
- Removed from the creator: breeds, parts, coat, hair, mouth/blush/beard, accessories, pets, weapons, all colours but skin.
  Old saves keep those slots. "สุ่มทั้งหมด" rolls only the six choices; "สุ่มสีผิว" rolls skin only.
- Checked desktop 1280px + 375px. Not checked: the classroom phone page (T42).

### Lead: cutscenes, contact-point FBD, difficulty curve — 2026-11-30
- Owner review: no cutscenes, wrong backgrounds (shop sign in the slime field), text-page prologue, friction drawn from the
  centre, easy dragon questions. Fixed:
  - FBD board: N and f start at the contact point (`forceOrigin` in fbd-board.js); drag angle still from the centre.
  - Difficulty rubric (scratch script): stage averages 1.3 / 1.9 / 2.9 / 4.2 / 5.5 after rewriting 5 dragon questions as
    tilted-axis decompositions / angles from the vertical / slanted pull with friction (same ids, graded 100% by key).
  - Cutscene player `js/ui/cutscene.js` (+ css/cutscene.css): walk, talk, subtitles, browser Thai voice (file override via
    DH.VOICE_FILES), title cards, camera, fx, skip; portrait phones put subtitles under the frame.
  - Scripts `js/data/cutscenes.js`: opening film (replaces text pages), every quest's on-site intro (NPC leads you to the
    problem) and outro (job done or failed, thanks, report to Mew / guild pigeon), rank-up at the guild by Brun.
  - Locations `js/data/scenes.js`: painted guild hall; guild front = town-square art. New NPC: ผู้ใหญ่บ้านกระรอก.
  - Townsfolk NPCs carry no weapon (`noWeapon`). Voice script for recording: docs/story/voice-script.md (98 lines).
- Tests: all passed. Checked in the browser (desktop + 375px): film, shop sign, veg cart + report, slime/goblin hunts, rank-up.
- Not done yet: boss intro/after scenes are still cards; classroom has no cutscenes.

### Lead: zone quest boards replace the minion trails — 2026-11-30
- Owner: "questions have nothing to do with the monster; what you take is what you meet; monster after monster is boring".
- `js/data/zones.js`: per zone 3 quests (2 work with no monster + 1 hunt), pick 2, then the zone boss. Each quest and boss has
  its own question pool (every question in play is assigned). Work quests show the quest object, have no monster intent,
  skip the battle clip, ask every question in story order, and give their reward only on success.
- New: ZONE_BOARD (zone-board.js), QUEST_DONE (stage-end.js); guild hall is rank-up only + "next zone". trails.js removed.
- 5 new questions (veg cart, shop sign, snow wolf); in play 56. Tests: all passed (new "Zones" suite). Checked in the browser:
  board, cart work quest, slime hunt, boss card, 375px board. Classroom unchanged.

### Lead: 22 new questions + zone sub-stages — 2026-11-30
- Bank: 22 new questions for stages 2-5 (guild props, no monster pictures), each graded 100% by its own key and checked
  against typical mistakes (N_VERTICAL, FRICTION_DIR, EXTRA_FORCE, COMPONENT_SIGN). In play: 51 (11/10/10/10/10), parked 11.
- Single-player zones are now minion -> minion -> boss (`js/data/trails.js`, `buildEncounter`/`nextTrail` in game.js,
  TRAIL_CLEAR scene in stage-end.js). Minions: no draft, no dragon HP, rank only after the boss. Classroom unchanged.
- Tests: all passed (new suite "Zone sub-stages"); balance sim boss-win 52-57%. Checked in the browser: slime zone 1/3 -> 2/3
  -> boss 3/3 cards, dragon zone orc minion. Not tuned yet: hearts over the longer run (3 fights per zone).

### Lead: monster-picture questions parked — 2026-11-30
- Owner: questions that draw a monster PNG as the FBD object (orc on a slope, dragon…) look bad. 11 questions with `ob: "mon_*"`
  are moved to `DH.QUESTIONS_PARKED` by a block at the end of `js/data/questions.js` (delete it to bring them back).
  Bank in play: 29 (stages 11/4/4/5/5). Editor picker no longer offers monster pictures. Mastery still reads parked ids.
- Tests updated (bank counts include parked). Balance sim: boss win a bit higher (solo 60–70%, party 47–77%); the
  `boss <= 75` check can fail now and then.

### T40–T41 finished by the lead (Antigravity quota ran out) — DONE — 2026-11-30
- Antigravity stopped mid-T40/T41. Lead added the missing `DH.QUESTS.rankForStage` (tests crashed on it), removed the duplicate
  npcs/quests script tags in `classroom/host.html`, added the 12 T39 props to the editor picker (`classroom/js/editor/qform.js`).
- Lead also rebuilt the editor's object picker: picture grid, stage-themed default (no more plain box), guess from question text.
- Tests: npm test all passed; stamp ok. Checked single-player in the browser: after-boss scene with NPC portrait → card draft →
  guild hall (rank F→E, Brun line, 3 quest notes) → quest reward applied → stage 2 card shows quest + Mew's note; 390px OK.
- Not checked by hand: classroom projector rank-up/after-boss captions (code only).

### T39 — New props for the guild story — DONE — 2026-11-30
- Changed: tools/props/build_props.py, js/data/prop-sprites.js
- Contact sheet: `C:/Users/User/OneDrive/Documents/dragon hero/tools/props/preview.png` (34 total props, 12 new)
- New prop ids: `veg_crate`, `shop_sign`, `dragon_egg`, `sack`, `water_bucket`, `bell`, `lantern`, `anvil`, `hay_bale`, `mine_cart`, `wooden_beam`, `trunk`
- Tests: rebuilt with `python tools/props/build_props.py --preview` (34 props -> `js/data/prop-sprites.js`); stamp & `npm test` run after T40–T41 batch
- Checked: Visually inspected `tools/props/preview.png` — all 12 new props match the 64×64 hires pixel-art style and read clearly at FBD board size
- Decisions: Placed ground props (`veg_crate`, `dragon_egg`, `sack`, `water_bucket`, `anvil`, `hay_bale`, `mine_cart`, `trunk`) cleanly on the y=56..57 ground line and hanging props (`shop_sign`, `bell`, `lantern`) with top iron/bronze rings at y=10..13; left `classroom/js/editor/qform.js` untouched per lead instructions
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T38 — M1.4 · The created hero everywhere — DONE — 2026-11-30
- Changed: js/data/avatar-catalog.js, classroom/js/lobby.js, tests/lab.test.js
- Tests: npm test → all passed (server + lab incl. 40-random-hero v3 check + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Browser verified at `http://localhost:3099` (`index.html`, `index.html?lab=1`, `classroom/host.html`, `classroom/play.html` at desktop 1280×800 & phone 390×844) — same v3 hero renders across creator, plaza lobby, journey back-view, battle stage, phone join, and projector plaza with **40 random v3 bots** patrolling smoothly and **0 console errors**
- Decisions: Upgraded `DH.AVATAR.random` so ~45% of random heroes/bots draw from `DH.AVATAR.breeds` + coats & mix-and-match parts; skipped redundant `place()` layout writes in `classroom/js/lobby.js` for stationary kids unless resized so 40-hero projector stays smooth; confirmed `js/stage/hero.js`, single-player screens, and all classroom host/play views already render Look v3 via `DH.Avatar.render`/`layers`
- Questions for lead: none — reached **STOP** after T38 (ready for owner to create a few heroes and test creation freedom)
- Commit: not committed (working tree had uncommitted changes before starting)

### T37 — M1.3 · Creator as the guild's adventurer card — DONE — 2026-11-30
- Changed: tools/avatar/shapes/{animals.py,hats.py}, tools/avatar/preview.py, js/data/avatar-sprites.js, js/ui/{avatar.js,creator.js}, css/creator.css, tests/lab.test.js
- Preview sheet: `C:/Users/User/OneDrive/Documents/dragon hero/tools/avatar/mixed_preview.png` (rebuilt 748 parts / 350 KB after both T36.2 review fixes: coats/markings strictly under `outfit_*`, broader dog skulls/muzzles/noses + rounded upright dog ears + big Pom/Bangkaew fluffy neck ruff)
- Tests: npm test → all passed (server + lab incl. T37 coat-under-outfit, hatColor, and `randomizeColorsOnly` checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Browser verified `index.html` at 1280×800 & 390×844 (0 console errors, 0 overflow, all 67 buttons ≥ 40px after fixing `.cc-head-acts .mute-btn`); tested 11-step Guild Adventurer Card order (job last, never alters look), สายพันธุ์ quick-pick row, front/back toggle, coatColor2/3 + free `<input type="color">`, witch hat `hat_1` following `hatColor`, random colors, and undo
- Decisions: Moved `coat_*_body` and `mark_*` under `outfit_*` (and drew only on exposed neck/hands) so clothes & shoes always sit on top of fur; switched hats 1 (witch), 3 (headband), 4 (hood), and 5 (helmet) to keyed `"main"` (`hatColor`), keeping crowns gold; kept `#inpName` always mounted on card top so `classroom/js/play.js` focus/validation works unchanged
- Questions for lead: none
- Commit: not committed (working tree had uncommitted changes before starting)

### T36.2 — Coat patterns and breed presets (cats, dogs, more) — DONE — 2026-11-30
- Changed: tools/avatar/shapes/animals.py, tools/avatar/preview.py, js/data/{avatar-catalog.js,avatar-sprites.js}, js/ui/avatar.js, server/rooms.js, tests/lab.test.js, server/test.js
- Preview sheet: `C:/Users/User/OneDrive/Documents/dragon hero/tools/avatar/mixed_preview.png` (all 27 breeds in labelled Thai/EN rows: 10 cats, 11 dogs, 6 rabbit/fox/bear — front + walking back)
- Tests: npm test → all passed (server incl. coat/coatColor2/coatColor3 validation + lab incl. 7 new T36.2 checks + mastery); stamp: ok (`all stamps up to date`, 0 warnings)
- Checked: Visually inspected remade `tools/avatar/mixed_preview.png` across two passes (removed outlines on coat overlays, removed hair wigs on Persian/Pom/Bangkaew, cleaned Dalmatian spots & Ridgeback coat) — all 27 breeds are clearly recognisable at a glance (`avatar-sprites.js` = 748 parts, 357 KB)
- Decisions: Rendered 9 non-solid coat overlays (`coat_<id>`, `coat_<id>_body`, outline-free) using existing `main`/`trim` material keys mapped to `coatColor2`/`coatColor3` + auto `coat2skin` tinting on ears & tail for `point` (Siamese); switched `head_cat` muzzle puffs to fur-matched highlight so solid black/blue/white cats look authentic; added `mark_chest_v` for Moon Bear (`หมีควาย`) white V chest; added `DH.AVATAR.breeds` (27) + `applyBreed`
- Questions for lead: none — reached **STOP** after T36.2 (ready for owner to review `tools/avatar/mixed_preview.png` before T37)
- Commit: not committed (working tree had uncommitted changes before starting)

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

Older entries: `handoff/archive/UPDATES-2026-11.md`.
