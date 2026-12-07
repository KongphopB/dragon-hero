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
