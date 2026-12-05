# Task queue (lead → worker)

Status marks: `[ ]` todo · `[~]` in progress · `[x]` done · `[?]` blocked (question in UPDATES.md).
Take the first `[ ]` task. Stop at a **STOP** line and wait for the lead. **Read `handoff/BRIEF.md` first.**

## History (done — don't redo)
- T1–T36.1 are done. Full old queue: `handoff/archive/TASKS-2026-11.md` (read it only if a task points you there).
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
- Commits: the owner is committing a clean baseline first. If `git status` is clean when you start a task,
  commit it locally when done (`T<n>: <title>`); otherwise don't, and say so.

---

## Roadmap from the picks (lead, 2026-11-30) — J done; M1 in progress
- **J · Battle feel** (now): streak + weapon glow, crit, monster attack bar, hit feel, board feel, music per world.
- **K · Bosses**: boss changes form at half HP (c11), boss taunts your exact mistake (a31), class-wide ultimate
  gauge driven by class accuracy (c09/a07), minions that heal (a23), secret mini-boss (c43), drops (c12).
- **L · Journey (roguelite)**: world map with branching routes (c22, a35), class votes the route (c17), villager-quest
  nodes (c25), pick 1 of 3 blessings after a stage (a26), shop (c45), weather/world rules that hint slick/rough (a33, c27),
  cutscene after each boss (c24). Story chosen: `docs/story/guild-story-draft.md` (guild adventurers, 3 acts).
- **M · My hero**: animal races + lots of dress-up (a28), levels + outfits (c29), arrow skins (c31), pet (a32),
  skill badges (c30) and skill tree (c33) on top of DH.Mastery.
- **N · Learning tools**: practice mode (a50), review all misses (a46), first-5 vs last-5 graph (a43), twin questions
  (a36), one-click lesson presets (a49), fastest-pair shout-out (a05), then new question types (c35–c37, c39).

---

# Milestone M1 — Free hero creator (owner, 2026-11-30)
The new story (`docs/story/guild-story-draft.md`, read "กฎหลัก" only) has **no fixed main character**: the hero is
the one each student creates, freely, from imagination. The owner asked for free creation, not a choice of a few
characters. The job (warrior/archer/mage/knight/priest) is only a play style and never limits the look.
Start from what exists: `js/data/avatar-catalog.js` (options + `normalize`), `js/ui/creator.js` (UI), `js/ui/avatar.js`
(layers), `js/ui/avatar-color.js` (recolour by material keys), `tools/avatar/` (part builder; the unused animal parts
are in `tools/avatar/shapes/animals.py`, preview `tools/avatar/animal_preview.png`), `server/rooms.js` `cleanLook`.
Never open `js/data/avatar-sprites.js`; rebuild it with `python tools/avatar/build_parts.py`.
Keep the current pixel style (64×64 layers, same shading). Old saved looks must still load (upgrade on the fly).

## T36.2 [x] Coat patterns and breed presets (cats, dogs, more) (size M)
Owner review 2026-11-30: "I still can't make a ginger cat, a Siamese, a calico, a tortie, a Persian, a Russian Blue…
or a Shiba, a Husky, a Golden…". One fur colour plus one marking can't make real coats. Add **coat patterns with
up to 3 colours** and **shape variants**, then **breed presets** built only from those slots (a preset is just a
quick start; every slot stays changeable).
- **Look v3 additions** (+ `normalize`, `cleanLook`, tests): `coat` (pattern id), `coatColor2`, `coatColor3` (#rrggbb).
  Old looks get `coat: "solid"`.
- **Coat patterns** (work on every furry head + body skin + tail, front/back/walk):
  - solid
  - tabby stripes
  - colour-point: dark mask, ears, paws and tail tip (Siamese)
  - calico: patches in colours 2 and 3
  - tortoiseshell: mottled colours 2 and 3
  - tuxedo: white chest, paws and muzzle
  - husky mask
  - urajiro: light cheeks, chest and belly (Shiba)
  - saddle / back patch
  - dalmatian spots
  - The existing markings slot stays and can be added on top.
- **Shape variants** (new part ids):
  - Cat ears: normal, folded, big.
  - Dog ears: pointed, floppy, long floppy.
  - Rabbit ears: upright, lop.
  - Cheek ruff / fluffy face for long-haired breeds (Persian, Pomeranian).
  - Tails: thin, fluffy, curled-over-back (Shiba), short stub (Corgi).
  - Short / long muzzle for dogs.
- **Breed presets** (Thai names in the creator, grouped under their species):
  - **Cats:**
    - แมวส้ม: ginger tabby
    - วิเชียรมาศ: cream + dark brown points, blue eyes
    - สามสี: white + orange + black calico
    - กระ / แมวเปรอะ: tortoiseshell black + orange
    - เปอร์เซีย: long fluff, ruff, flat face
    - รัสเซียนบลู: blue-grey solid, green eyes
    - ขาวมณี: white, odd or yellow eyes
    - แมววัว: tuxedo black/white
    - สก็อตติชโฟลด์: folded ears
    - แมวดำ: black solid
  - **Dogs:**
    - ชิบะ: red + urajiro, curled tail, pointed ears
    - ไซบีเรียน: grey/black + white husky mask, blue eyes
    - โกลเด้น: golden, floppy ears, fluffy tail
    - คอร์กี้: orange + white tuxedo, big ears, stub tail
    - ปอมเมอเรเนียน: fluff ruff
    - บีเกิ้ล: tri-colour saddle, long floppy ears
    - ดัลเมเชียน: white + black spots
    - ลาบราดอร์: black, yellow or chocolate solid
    - หลังอาน (Thai Ridgeback): red/blue solid
    - บางแก้ว: white + brown patches, fluffy
    - เยอรมันเชพเพิร์ด: black saddle + tan
  - **Others (cheap):**
    - Rabbit: ลอป, ดัตช์ (two-tone)
    - Fox: จิ้งจอกขั้วโลก (white), จิ้งจอกดำ
    - Bear: หมีขั้วโลก, หมีควาย (black + white V on chest)
- `DH.AVATAR.breeds`: `{ id, species, name, look:{…slots} }`. T37 shows them as a "สายพันธุ์" quick-pick row.
- **Preview sheet:** remake `tools/avatar/mixed_preview.png` with every cat and dog breed preset in a row (front + back),
  labelled. Each breed must be recognisable at a glance; if one isn't, say so in the update.

## T37 [x] M1.3 · Creator as the guild's adventurer card (size M)
**First, two art fixes from the owner's T36.2 review (2026-11-30, owner: "fix them in T37 and go on"):**
1. **Coat patterns must never paint over clothes or shoes.** Chest/belly/paw patches (urajiro, tuxedo, husky, Dutch,
   socks, belly) now show as white blocks on the shirt and boots. Draw them only on fur that shows: face, neck, hands,
   tail. The outfit and shoes always sit on top of the coat.
2. **Upright-eared dogs read as foxes/cats** (Shiba, Thai Ridgeback, Pomeranian, GSD, Bangkaew). Give dog heads a
   wider, longer muzzle with a clear nose and a broader skull than the fox. Give the Pomeranian a big fluffy neck ruff.
   Rebuild and remake the breed sheet (`tools/avatar/mixed_preview.png`); put the path in the update.

- The creator is themed as filling in the **adventurer card at the guild counter** (Thai text, no story NPC lines yet).
- Steps/tabs: tribe preset → head & ears & tail & horns → markings → hair → eyes & mouth → outfit → hat & accessory →
  weapon → colours → name → job (job last, labelled as play style; changing it never changes the look except the weapon).
- **Colour picker:** a row of preset swatches plus a free picker (`<input type="color">`) for each colour slot
  (incl. coat colours 2 and 3 when the pattern uses them).
- **สายพันธุ์ row** (from `DH.AVATAR.breeds`) under the tribe step: one tap fills the slots; everything stays editable.
- Buttons: random hero, random colours only, undo last change. Big live preview, front/back toggle.
- Works on phone 390px and desktop; all touch targets ≥ 40px.
- Lead review of T36: hats 1 (witch), 4 (hood) and 5 (helmet) ignore `hatColor` (the hood even takes the hair colour);
  make them follow `hatColor` like beret/feather (crowns may stay gold).

## T38 [x] M1.4 · The created hero everywhere (size S)
- Same hero (v3) in: single-player battle stage (`js/stage/hero.js`), journey/outcome screens, classroom phone
  creator (`classroom/js/play.js`), projector lobby/party/battle views, summary.
- Checks: `file://` desktop + 390px; classroom game with 20 bots using random v3 looks; 0 console errors; projector
  with 40 different heroes stays smooth.

**STOP** — the owner makes a few heroes and says if creation feels free enough. (Milestone L tasks come after this.)

---

# Milestone L1 — The guild story shows up in play (owner, 2026-11-30)
The lead already rewrote `js/data/story.js` (guild story, 5 current stages; speakers in `DH.STORY.who`). Read
`docs/story/guild-story-draft.md` sections "กฎหลัก" and "ตัวละครที่โผล่ซ้ำทั้งเกม" only. **Don't touch
`classroom/js/editor/qform.js`**: the lead is rebuilding the question editor's object picker at the same time.
Target: ready for the advisor presentation (~2026-12-07). Single-player first; the classroom must keep working.

## T39 [x] New props for the guild story (size S)
Add to `tools/props/build_props.py` (same style as the existing props), then rebuild `js/data/prop-sprites.js`:
`veg_crate` (crate of vegetables), `shop_sign` (hanging shop sign), `dragon_egg` (big red egg), `sack`, `water_bucket`,
`bell` (big bell), `lantern`, `anvil`, `hay_bale`, `mine_cart`, `wooden_beam`, `trunk` (travel trunk).
Each must read clearly at the FBD board size. List the ids in the update (the lead adds them to the editor).
Check: a contact sheet image of all props, path in the update.

## T40 [x] NPC portraits from the hero creator (size S)
- New `js/data/npcs.js`: v3 looks (built with the creator's parts and colours) for
  - ป้ามิว: a tabby cat with glasses and an apron-like outfit.
  - หัวหน้าบรุน: an old brown bear with an eyepatch or scar and heavy armour.
  - ปาร์ตี้ดาบเงิน: a silver fox, an owl and a rhino-like grey bear.
  - ลุงแพะ: a goat farmer.
  - เชเช: a lizard/dragonkin merchant.
- Show the speaker's portrait (rendered with `DH.Avatar.render`, head-and-shoulders crop) next to every NPC line:
  - single-player prologue pages
  - the chapter card quest note
  - the ending lines
  - the classroom projector captions
- Monsters keep their monster art.

## T41 [x] Guild hall between stages: rank-up + quest board + after-boss scene (size M)
- **After-boss scene:** after a monster falls (single-player), show a short scene: the stage `win` line with the
  matching NPC portrait. Skippable with one tap.
- **Guild hall screen** between stages (single-player):
  - **Rank-up ceremony:** the hero's adventurer card flips from F→E→D→C→B; after the dragon, it shows S.
  - **Quest board:** pick 1 of 3 quest notes for the next stage. Every note uses the same next stage and the same
    questions; it only changes:
    - the flavour line (Thai, from the guild-story draft's side quests)
    - the reward: an extra tactic card, +1 heart, or a bigger card choice
  - Write the quest notes in a data file (`js/data/quests.js`), 3 per stage.
- **Classroom:**
  - The projector shows the rank-up and the after-boss scene with portraits.
  - The quest is picked automatically (the first note) for now; class voting comes later.
  - No new waiting time: these scenes auto-advance on the projector like the current story captions.
- **Save/resume:** `dh_solo_run` must keep working through the new screens.
- **Checks:** `file://` desktop + 390px full run with a win and a loss; classroom game with 20 bots; 0 console errors.

**STOP** — the owner plays a full run and says if the guild feels alive.

---

# Milestone M2 — Boss scenes for the advisor demo (lead, 2026-12-03)
The zone quests already play as short films. The zone bosses are still plain cards. Advisor demo ≈ 2026-12-07, so
polish beats size. **Before T42:** read `handoff/BRIEF.md` → "READ FIRST" (the game changed a lot since T41), and the
two newest lead entries in `handoff/UPDATES.md`.

How films work (read once, all three tasks use it):
- Player: `DH.Cutscene.play(steps, { hero: { look, job, name }, onDone })` in `js/ui/cutscene.js`. The comment at the
  top of that file lists every step type (`bg, add, remove, face, walk, move, say, narr, emote, title, wait, shake, anim,
  cam, fx, par`). `DH.Cutscene.playing` is true while a film runs.
- Scripts: `js/data/cutscenes.js` returns arrays of steps. Copy the style of `questIntro`, `questOutro` and `rankUp`
  (same file). Monsters on stage: `{ add: "boss", kind: "mon", ref: <monster object>, x, y: 19, size, face: "l" }`;
  for a boss use the stage's own monster (`DH.STAGES.filter(s => s.monsterId === zone)[0]`, or `g.monster`), not `mini()`.
- Backgrounds: `bg` keys from `js/data/scenes.js` (`farm` slime, `forest` goblin, `mountain` fenrir, `fortress` orc,
  `volcano` dragon, `guild_hall`). NPC ids: `js/data/npcs.js` (`DH.NPCS.forStage(zone)` gives the zone's NPC).
- Every `say`/`narr` line gets a `vo` id (e.g. `boss_slime_1`). Add each new line to `docs/story/voice-script.md`.
- Thai for everything the player sees or hears. Lines short (≤ 2 subtitle lines on a 375px phone).
- **Self-review rule (owner):** play every film yourself at desktop width and at 375px. Fix before marking done:
  actors hidden behind subtitles, actors off screen, wrong background, a line too fast to read, a monster too small to
  feel like a boss. The owner rejects anything that "looks cheap".

## T42 [x] Check the new creator in the classroom phone page (size S)
- Context: the creator (`js/ui/creator.js`, `css/creator.css`) was rebuilt on 2026-11-30 (UPDATES.md, newest lead
  entry). The classroom phone page `classroom/play.html` uses the same code through `classroom/js/play.js`
  `showCreator()`, which passes its own `title`, `intro`, `startLabel`, `assetBase: "../"`, and hides resume/timer/mute.
- Steps:
  1. `npm start` (server on port 8080). Open `http://localhost:8080/classroom/host.html` as the teacher, make a room.
  2. Open `http://localhost:8080/classroom/play.html` in a 390px-wide view, join the room.
  3. Check: the stage background loads (path uses `../assets/…`), the carousels scroll and pick, the info panel sits on
     the right of the stage, nothing overflows the screen sideways.
  4. Press start with no name → the toast "ตั้งชื่อก่อนนะ…" appears and the name box gets focus.
  5. Type a name, press start → the hero appears on the teacher screen.
  6. Use the "edit character" path (`editing`) → change tribe and hat, save → the teacher screen updates.
  7. Repeat 2–5 once at desktop width.
- Fix only layout/flow bugs you find there (CSS in `css/creator.css`, or `classroom/js/play.js`). Don't change the
  creator's design or its six choices. Single-player (`index.html`) must look the same as now.
- Done when: steps 1–7 pass, 0 console errors on both pages, `npm test` all passed, `python tools/stamp.py` clean.

## T43 [x] Boss intro and after-boss films for the 5 zone bosses (size M)
**A. Boss intro** (all 5 zones: slime, goblin, fenrir, orc, dragon)
- Where: `js/ui/screens/zone-board.js`, the `btnZoneBoss` handler (now just `DH.Game.startZoneBoss()`).
- Change it to the same pattern as the quest cards just above it: play `DH.CUTSCENES.bossIntro(zone, { name })`, and in
  `onDone` call `DH.Game.startZoneBoss()` then, if the phase is `"ENCOUNTER"`, `DH.Game.startQuestion()`.
  If `DH.Cutscene` or `DH.CUTSCENES.bossIntro` is missing, just do the old call.
- The film (8–14 steps): zone `bg`; hero walks in from the left; short `narr` of the place; `shake`; the boss pops in
  on the right, big (`size` about 1.5–1.8); `title` "บอสเขต" with the boss name as `sub`; the boss says 1–2 lines; the
  hero or the zone NPC answers with 1 line; the hero steps forward.
- Lines: why this boss is here, from `docs/story/guild-story-draft.md` and the zone's `win`/`escape` lines in
  `js/data/story.js` (e.g. the slime king's herd ate the farm because the forest burned). The boss never talks about
  forces, angles, or which answer is right.
- Boss names (already used in `rankUp`): ราชาสไลม์, ราชาก๊อบลิน, เฟนริล, จอมทัพออร์ค, แม่มังกร. The dragon zone boss is
  the final boss (`m.isBoss`); its intro must feel bigger (longer shake, `cam` zoom).

**B. After the boss falls** (zones 1–4; the dragon goes to T44)
- Where: `js/ui/screens/stage-end.js`, scene `MON_DEFEAT`. Today, while `!g.afterBossDone`, it shows the card `#abCard`
  (NPC portrait + `win` line + heart heal), and tapping calls `DH.Game.finishAfterBoss()`.
- Change: in `bind`, when `MON_DEFEAT`, `!g.afterBossDone`, `DH.Cutscene` exists and no film is playing, play
  `DH.CUTSCENES.bossDown(zone, { name, heal: g.bossHeal, hearts: g.hearts, max: g.maxHearts })`, with
  `onDone: DH.Game.finishAfterBoss`. Keep the card in `html` as it is: it stays under the film and is the fallback.
  Guard against playing twice (same idea as `lq.played` in `QUEST_DONE`: set a flag on `g` before playing).
- The film (6–10 steps): zone `bg`; hero and boss face each other; the boss `anim` (wiggle/shiver), `fx` dust + sparkle,
  then `remove` the boss; the zone NPC (`DH.NPCS.forStage(zone)`) walks in and says the stage `win` line split into
  1–3 short lines; if `heal`, an `fx: "card"` "❤️ หัวใจ +1 (h/max)".
- The card draft (pick 1 card) and "back to the guild" button after the film stay as now.

**C. The boss escapes** (zones 1–4, phase `MON_ESCAPE`)
- Same file, scene `MON_ESCAPE` shares the `MON_DEFEAT` code. Play `DH.CUTSCENES.bossFlee(zone, { name })` once
  (flag on `g`), no `onDone` needed: the boss shakes, moves off to the right (`move`), the NPC worries with the
  stage `escape` line (1–2 lines). The old card stays under it.

**D. Data + checks**
- Add `bossIntro`, `bossDown`, `bossFlee` to the `DH.CUTSCENES = {…}` export at the end of `js/data/cutscenes.js`.
- Resume: reload the page in the middle of a boss fight and after it → `dh_solo_run` resumes, no film replays
  (`MON_DEFEAT` with `afterBossDone` true must show the draft directly).
- Tests: add a small "Boss films" suite to `tests/lab.test.js`: for each zone, the three functions return arrays
  whose first step is a `bg` and every `say`/`narr` step has a `vo`.
- Checks: `npm test`; in the browser (`python -m http.server 8090`, `http://localhost:8090/`) play zone 1: board →
  2 quests → boss intro → win → after film → draft → guild. Then play zone 2's boss and lose on purpose (answer wrong
  until it escapes) → flee film. Desktop and 375px. 0 console errors. `python tools/stamp.py`.

## T44 [x] Ending film after the dragon (size S)
- Story: the mother dragon (แม่มังกร) only attacked because the orcs stole her egg. Winning = she calms down, gets her
  egg back, flies home; the north forest grows back; the slimes go home (see `win` in `js/data/story.js` for dragon).
  It is NOT a kill.
- Where: `js/ui/screens/finale.js`, scene `VICTORY`. In `bind`, when `VICTORY` and a flag on `g` (e.g. `g.endingFilm`)
  is not set: set it, then play `DH.CUTSCENES.ending({ name, rankFrom: g.rankFrom })`. The finale card under it stays as is.
- The film (10–16 steps): `volcano` — the dragon `shiver`s then calms, the egg cage prop opens (`cage`, then `egg` if it
  exists in `DH.PROP_SPRITES`, else skip the egg prop), the dragon takes the egg and leaves (`move` off screen up/right);
  `narr` of the forest growing back; `bg: "guild_hall"` — Brun and Mew and NPCs met on the way (`squirrel_chief`,
  `uncle_goat` …, only ids that exist in `js/data/npcs.js`) cheer (`anim hop`); Brun gives rank S
  (`fx: "card"` "🪪 <name> · แรงก์ <rankFrom> → S" + `fx: "stamp"` "แรงก์ S"); closing `title` "จบภาคที่ 1" with
  `sub` "ตำนานกิลด์นักผจญภัย · ยังมีต่อ…".
- Add `ending` to the `DH.CUTSCENES` export. Add its lines to `docs/story/voice-script.md`.
- Resume: reload on the finale → the film does not replay.
- Checks: start a run, then in the console `DH.Game.newRun(4)` to jump to the dragon zone (no new URL hook); win the boss;
  watch the film at desktop and 375px; Skip button works; `npm test`; `python tools/stamp.py`.

**STOP** — the owner watches the boss films and the ending and says if they feel like an anime.

---

# Milestone M3 — Films that match the story (lead, 2026-12-04)
Owner review of the films: **"the animation is still stiff, and many backgrounds don't match the scene."** Examples:
the veg-cart quest never shows the hero walking up and moving the cart, and the "vegetable cart" is a cart of stones
(prop `cart` is the goblin stone cart); the slime-swarm quest says the slimes eat the vegetable plots, but there are no
plots. Root causes (lead audit): (1) every quest in a zone uses the same zone backdrop, nothing on screen shows the
place the story names; (2) hanging things (sign, lift crate, sack, lantern, bell, egg cage) float in the air with no
rope, beam or branch; (3) props and monsters slide at constant speed, nobody breathes, pushed things leave the hero
behind (`questOutro` "push" moves the prop but not the hero).

**Verify rule (AGENTS.md step 4): `npm test` once + `python tools/stamp.py`. No browser checks.** The lead looks at
the films in `preview.html` (cutscene tab) after T47, then the owner.
**Git:** `AGENTS.md` has an uncommitted lead edit (the verify rule). Treat it like a `handoff/` lead edit: include it
in your T45 commit.

## T45 [x] Livelier film engine (size M)
Files: `js/ui/cutscene.js`, `css/cutscene.css` (+ the step list in the comment at the top of cutscene.js).
All changes must keep every existing film working (old steps keep their meaning).
1. **Breathing:** every actor's `.cs-body` gets a slow idle loop (scaleY 1 → 1.025, 1.6–2.2 s, random delay per
   actor so they don't move in sync). Props don't breathe. Talking (`is-talking`) still wins.
2. **Soft shadow** under every actor (dark ellipse at the feet, scales with `--s`).
3. **Walk/move feel:** `walk`/`move` use `ease-in-out` instead of `linear`. While a monster moves: hop-steps (bounce
   about 4px, 3 per second). While a prop moves: a small rock (±2°) and `dust` puffs at its base every ~400 ms.
4. **Drag:** `{ move: "p0", to: X, ms, drag: "hero" }` moves the prop and the dragging actor together (same dx, same
   ms). The dragger uses its walk frames plus a new `lean` pose (body rotated about 10° toward the motion; `pull` =
   leaning away from the prop). Also accept `drag: ["hero", "npc"]`.
5. **Ropes:** `{ rope: id, from: A, to: B, kind: "rope"|"chain"|"goo" }` and `{ unrope: id }`. A and B are an actor
   id (hands for hero/npc, top centre for a prop/monster) or a point `[x, y]` in the same % units as actors. Draw as
   an SVG line inside `.cs-world` (rope brown 2px, chain grey dashed 3px, goo green translucent 4px) and update it
   every animation frame while the film runs, so it follows moving actors. A `bg` step removes all ropes.
6. **Sets:** `{ set: key }` lays a transparent picture from `DH.SCENES.set(key)` over the backdrop, in front of the
   backdrop but behind actors (`{ set: key, front: true }` = in front of actors, for foreground plants). A `bg` step
   removes sets. Missing key → skip silently.
7. **New `anim` names:** `munch` (squash-and-stretch chewing loop, for monsters eating), `lean`, `pull`, `flinch`
   (quick jump back), `bounce` (anticipation squash, then jump with stretch, land squash). `hop` gets the same
   squash/stretch.
8. Everything above is off under `prefers-reduced-motion` (actors just move).
9. Tests in `tests/lab.test.js`: the step list comment mentions `drag`, `rope`, `set`; `DH.Cutscene` still exports
   `play`. Keep it small.

## T46 [x] Set pieces and a real vegetable cart (size M)
1. **Sets** in `js/data/scenes.js`: add `SETS` (painted in code like `PAINTED`: pixel-style SVG, 320×180, transparent
   background, `shape-rendering="crispEdges"`, colours that sit well on the zone's WebP backdrop) and
   `DH.SCENES.set(key)` → data URL or null. Objects stand on the actors' ground line (cutscene `GROUND` = 27% from the
   bottom, so y ≈ 131 of 180). Paint:
   - `veg_rows` — 3–4 rows of tilled soil with cabbages and carrots, across the middle/right; plus `veg_rows_front`
     (a few big cabbages at the bottom edge, used with `front: true`).
   - `goo_pond` — a wide shiny green slime pond on the road (x 50–75%).
   - `wood_beam` — a wooden beam across the top (y 20–28) on two posts, for things that hang (shop sign, bell).
   - `tree_lift` — a huge tree trunk on the right with a plank platform high up, a pulley wheel at the platform edge,
     a rope ladder; for the squirrel village lift.
   - `branch` — a thick branch reaching in from the top-right (for the hanging sack).
   - `ice_lake` — a flat, shiny frozen lake across the ground with cracks and snow banks at the edges.
   - `rock_ledge` — an overhanging snowy rock from the top-left (for the lantern).
   - `rails` — mine rails with sleepers across the ground, ending at a broken buffer on the right.
   - `fort_hall` — dark stone pillars left and right and an iron beam across the top (for bells and the spiked ball).
   - `lava_pit` — a glowing lava pit in the middle of the ground with a rock arch above it (for the egg cage).
2. **Prop `veg_cart`** in `tools/props/build_props.py`: a wooden farm cart (two big wheels, handles on the left)
   piled with cabbages, carrots and pumpkins, same size and ground line as `cart`. Rebuild with
   `python tools/props/build_props.py` (never open the generated `js/data/prop-sprites.js`).
3. Use it: `js/data/zones.js` `z1_veg_cart.ob = "veg_cart"`; `js/data/questions.js` (this task allows it): set
   `"ob": "veg_cart"` on `s1_cart_goo_pull`, `s1_cart_dirt_push` and `s2_cart_ramp_oil_rope` (a villager's cart).
   Change nothing else in questions.js. `npm test` must still pass (server suite too).
4. Tests: every key used by T47 exists in `DH.SCENES.set`; `DH.PROP_SPRITES.veg_cart` exists.

## T47 [x] Re-stage every quest film and the boss films to match the story (size L)
File: `js/data/cutscenes.js` (`Q` table, `questIntro`, `questOutro`, boss films). Lines stay the same unless a line
says something the picture can't show. Physics rule (AGENTS.md): the motion follows the quest's questions.
Add to the `Q` entries: `sets: [...]`, `ropes: [[propIndex, anchor, kind]]` (anchor `[x, y]`), and a per-quest
`act` that the outro plays. Hero and NPC always **walk up** to the object before acting (no teleporting next to it).

| Quest | Sets | What we must see |
| --- | --- | --- |
| z1_veg_cart | `goo_pond` | `veg_cart` sunk in the goo, wheels spinning (`shiver`). Win: hero walks to the right of the cart, a `rope` hero→cart, hero `pull`s and walks right with `drag`, the cart comes out of the goo (`fx: "goo"` splash), uncle goat hops. Fail: the rope goes taut, the cart only `shiver`s. |
| z1_shop_sign | `wood_beam` | `shop_sign` hanging from the beam by 2 ropes, tilted (rotate); win: hero fixes it, it swings to level. |
| z1_slime_swarm | `veg_rows`, `veg_rows_front` (front) | small slimes sitting **on** the rows `munch`ing; uncle goat 😨. Win: hero runs in, slimes `flinch` and hop away off the right edge. |
| z2_squirrel_lift | `tree_lift` | `veg_crate` hanging from the pulley by 2 ropes (45°), squirrel chief on the ground. Win: crate lowered smoothly to the ground (rope follows). |
| z2_stolen_goods | `branch` | `sack` hanging by 1 rope from the branch; `chest` on the ground. Win: rope cut → sack lowered; hero pushes the chest with `drag`. |
| z2_goblin_scout | – | goblins `bounce` between the trees; win: they flee. |
| z3_supply_sled | – | sled roped to the hero; win: hero `pull`s it uphill to the right with `drag`. |
| z3_silver_trail | `ice_lake`, `rock_ledge` | trunk sliding on the ice by itself (no one touches it), lantern hanging under the ledge on 1 rope. |
| z3_snow_wolves | `ice_lake` | wolves `bounce`, one nudges the sled with its head; win: they run uphill. |
| z4_mine_cart | `rails` | `mine_cart` rolling on the rails; win: hero pushes it (`drag`, leaning down) off the broken end, `shake`. |
| z4_fort_traps | `fort_hall` | `bell` hanging from the beam by 2 `chain`s; win: hero holds it, it stops swinging. |
| z4_orc_guard | `fort_hall` | guards `bounce`; win: they fall back (`flinch`) and leave. |
| z5_open_path | – | `shield_sled` with the wounded friend roped to the hero by a `chain`; win: hero pulls it uphill (`drag`); `lava_rock` pushed aside. |
| z5_hoard | – | `chest_gold` pulled by a `chain` (`drag`), crystal slides down by itself. |
| z5_egg_carrier | `lava_pit` | `cage` hanging over the pit by 2 `chain`s to the arch; orc runs off. |

Boss films (`bossIntro`, `bossDown`, `bossFlee`): use the zone's main set (slime → `veg_rows`, goblin → none,
fenrir → `ice_lake`, orc → `fort_hall`, dragon → `lava_pit`); bosses `bounce` on entry (they breathe on their own after T45); the hero takes a step back (`flinch`) at the boss's roar. `ending`: the egg cage hangs by `chain`s over
`lava_pit`; the chains are removed (`unrope`) when it opens.
- Lines: if you change a line, update `docs/story/voice-script.md` (same `vo` id).
- Tests: for every quest, `questIntro` and `questOutro(… won true/false …)` start with `bg`, every `say`/`narr` has a
  `vo`, every `rope`/`drag` refers to an actor added earlier in the same film, every `set` key exists.

**STOP** — the lead watches the films in `preview.html`, then the owner says if they feel alive.

---

# Milestone M4 — Classroom demo on the web (lead, 2026-12-04)
Owner: the advisor demo (~2026-12-07) shows the **classroom sync mode** (everyone sees the same question), opened
**from a web link** (students use their own phones/iPads and mobile data). It only has to be playable end to end.
The site will run on Render's free plan from branch `wip/guild-update` (`npm start`, `PORT` from the environment;
the server already reads `PORT`, the client already uses `wss://` on https, and the QR uses the page's own address
when it is not localhost). Verify rule as always: `npm test` once + `python tools/stamp.py`, no browser.

## T48 [x] Demo polish for the classroom (size S)
1. **Health route:** `server/index.js` answers `GET /healthz` with `200 ok` (text/plain), before the static files.
   Add one check in `server/test.js` if the suite already starts the HTTP server; otherwise skip the test.
2. **New room option `showCounts`** in `classroom/js/setup.js` `OPTS`: name "โชว์จำนวนคนถูก/ผิดตอนเฉลย",
   note "ปิดไว้ = เห็นแค่ลูกศรของทั้งห้องกับจุดที่ควรระวัง". Default **off** (`opts` defaults on line ~50).
   In `classroom/js/host/question.js` `statsHtml(v)`: when `v.settings`/room opts say `showCounts` is off, leave out
   the coloured bar, the legend numbers and the "N คน" chips; keep the class accuracy %, the damage, the streak chips
   and the mistake tips (without counts). Find how the host view reads room options (e.g. how `hideWrong` reaches
   the host) and pass `showCounts` the same way. Old rooms without the option behave as off.
3. **Docs:** add a short section "Put the classroom online (Render free)" to `ARCHITECTURE.md` (or the README if
   there is one): Web Service, branch `wip/guild-update`, build command none, start command `npm start`, health check
   path `/healthz`, free plan sleeps after ~15 min idle (first visit then waits ~1 min, open the page before class).
- Git: `docs/art/bg-requests.md` is a lead file waiting to be committed; include it in your T48 commit.
- Done when: `npm test` all passed, stamps clean. Single-player `index.html` unchanged.

**STOP** — the lead plays one full sync game with test bots on the web link, then the owner shows the advisor.

## T49 [x] Battle scene shrinks after the first CRIT + "great job" for students who answered nothing (size S)
Lead found both on the live site (2026-12-04).
1. **Shrinking battlefield (teacher screen).** `classroom/js/host/game.js` `fit()` scales `#hgWorld` with an inline
   `transform: translateX(-50%) scale(k)`. `classroom/js/host/battle.js` (lines ~119 and ~163) adds `.shake-crit`
   to `#hgWorld`; `css/scenes.css` `.shake-crit` runs `@keyframes critShake` on `transform` with fill-mode `both`,
   which overrides the inline transform for good → after the first CRIT the 640×480 world drops to scale 1 at
   `left: 50%` (small box at the bottom right on a 1920 screen).
   Fix: write `critShake` with the CSS `translate` property instead of `transform`
   (`0%,100% { translate: 0 0 } 15% { translate: -8px -4px } …`, same numbers). `translate` adds on top of
   `transform`, so the scale stays; single-player keeps the same shake. Check `css/scenes.css` and `css/anim-fx.css`
   for any other animation that can land on `#hgWorld`/`.scene-stage` with `transform` (e.g. `is-hitstop`) and
   convert it the same way. Rule for the future (write it as a comment above `critShake`): effects on the stage
   must never animate `transform`.
2. **Phone summary praise.** `classroom/js/play/game.js` `finalScreen()` line ~277 shows "🌟 ไม่มีจุดผิดซ้ำเลย
   เยี่ยมมาก!" when `me.mistakes` is empty, also when the student answered nothing. When `me.answered` is 0 show
   "ยังไม่ได้ส่งคำตอบในเกมนี้ ครั้งหน้าลองตอบดูนะ!" in a neutral colour instead.
- Test: a small check in `tests/lab.test.js` or `server/test.js` that `critShake` in `css/scenes.css` has no
  `transform:` inside it.

## T50 [x] Battle effects that hit hard (size M)
Owner: "the skill effects are weak". Files: `css/anim-fx.css` (shared by single-player and the teacher screen),
`classroom/js/host/battle.js` (`impact()`, the ultimate banner at line ~92, `comboBurst`), `js/ui/screens/battle.js`
(single-player uses the same classes). Keep the timings the server/clients already use (don't make a round longer
than +400 ms). **Never animate `transform` on `#hgWorld`/`.scene-stage`** (T49); use a child element or the
`translate`/`scale` properties.
1. **Ultimate cut-in (anime style), teacher screen, inside `#hgFx` (covers the whole screen):** 1.1 s — screen dims,
   a diagonal band in the ult colour slides in from the left with speed lines, the hero's avatar (large, from
   `DH.Avatar.render(look, job, { xl: true })` of the first ult user in `b.ults`) slides across it, the ult name in
   big outlined text, then a white flash. Replaces today's `ult-flash` + `ult-banner`.
2. **Hit effects by attack style** (`DH.Avatar.attackStyle(job)`: melee / ranged / magic / slam / …, see
   `js/ui/avatar.js` `ATTACK_STYLE`): sized relative to the monster (`--mon-fx-*` already gives the hit point), at
   least 2× today's size. Melee: 2–3 crossing slash arcs with a bright edge. Ranged: a volley of 5 arrow streaks
   that land in sequence. Magic: a magic circle that spins open, then a burst. Slam: a ground shockwave ring and
   debris. Every hit: 10–16 sparks flying out in random directions (CSS vars per spark), a short white flash on the
   monster (`filter: brightness(3)` 60 ms) and knockback.
3. **CRIT:** full-screen white flash 70 ms, existing hit-stop, a quick zoom punch (scale 1.06 on a child of the
   world or the wrap, 180 ms), the damage number 2× bigger with a bounce and a thick dark outline, "CRIT!" in gold.
4. **Monster attack on the class (`impact("on-hero …")`):** red edge vignette on the whole screen for 300 ms, the
   heroes flinch back.
5. **Combo (`comboBurst`):** the "×N" grows with N (bigger, hotter colour from 3 up).
6. Respect `prefers-reduced-motion` (no flashes, no shake; numbers only).
- Tests: keep `npm test` green; add a check that `css/anim-fx.css` has no `@keyframes` that animates `transform`
  on a selector containing `scene-stage` or `hg-world`.

**STOP** — the lead plays one classroom game on the live site at 1920 wide, then the owner.

## T51 [x] Readable damage numbers + full-screen ultimate cut-in (size S)
Lead found both on the live site at 1920×1080 (2026-12-04, after T50).
1. **Damage numbers pile up.** On the teacher screen each hero's hit calls `K.pop(mon, …)`
   (`classroom/js/host/battle.js` ~line 298, `K.pop` in `classroom/js/host/game.js` line ~138), all at the same
   point above the monster, so with 5 heroes the numbers and "⚡ CRIT!" tags print on top of each other
   ("CICRIT!1+") and the right ones run past the right edge of the 640×480 world.
   Fix in `pop()`: keep a short list of pops still on screen for the same target; give each new one a vertical
   offset (stack upward about 26px per pop, wrap after 4) and a small alternating x offset (±18px); clamp the left
   position so the pop's box stays inside the world (0…640 minus its width; measure after appending). The final
   total (`is-total`, line ~325) goes in the middle, bigger, after the per-hero pops fade. Single-player
   (`js/ui/screens/battle.js`) only if it has the same problem; don't change its look otherwise.
2. **Cut-in covers only the game box.** `#hgFx` lives inside `#hgWorld` (scaled 640×480 box), so `ultCutIn()`
   (battle.js ~line 130) is clipped to the middle of a wide screen. Append the cut-in to `#hgRoot` instead (full
   screen, `position: fixed`/absolute inset 0, z-index above the world and below the top bar), sizes in `vw`/`vh`.
   Make the hero about 45% of the screen height and the ult name font about 7vh. The same for `.crit-screen-flash`
   and `.hurt-vignette` if they are also inside `#hgFx`: they must cover the whole screen. Remove the element after
   it ends, as now.
- Rule from T49 still applies: never animate `transform` on `#hgWorld`/`.scene-stage`.
- Test: keep `npm test` green; a small check that `ultCutIn` doesn't append to `hgFx`.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.

## T52 [x] CRIT numbers still overlap (size S)
Lead check on the live site at 1920×1080 after T51 (2026-12-05): the clamp works (no number leaves the world), and
normal pops stack, but the big CRIT pops still cover each other. Measured: CRIT pops are ~72 world px tall (tag +
number at 2×), the stack step is 26px, so they overlap by ~2/3; and two CRIT pops got the very same position (the
per-target list lost count when pops were removed/re-added).
Fix in `classroom/js/host/game.js` `pop()`:
1. Step = the new pop's own measured `offsetHeight` (world px) + 4, not a fixed 26px; stack upward from the anchor.
   Wrap after 3 by moving to a second column (x + 0.6 × pop width, still clamped inside 0…640).
2. Count slots, not array length: give each live pop a slot index (the lowest free slot for that target) and free
   the slot when the pop is removed, so two live pops can never share a slot.
3. Make the CRIT pop smaller at rest: the bounce may peak at 2×, but settle at 1.4× (CSS in
   `classroom/css/host-game.css`), and put "⚡ CRIT!" on the same line before the number, so the pop is one line.
- Test: a small node check of the slot logic if it can be pulled into a pure function (`popSlot(liveSlots)`),
  otherwise a string check that the step uses `offsetHeight`.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.

## T53 [x] Monster HP bar jumps UP when the monster heals (size S)
Owner report on the live site (2026-12-05): "the monster's HP goes up on the 2nd hit". Lead found the cause:
the heal is real (the monster's `regen`/`charge` move, `server/tactics.js` lines ~241–242, +15% max HP when fewer
than half the class answered fully / the class hit too little), but the teacher screen shows it wrongly:
- `server/game.js` `battle()` (~line 397) takes the damage off and THEN adds the heal, so `m.hp` already includes it.
- `classroom/js/host/battle.js` `barBefore()` (line ~172) rebuilds "HP before the round" as `m.hp + b.total`, which
  is the true before-HP **plus the heal**. So when the battle starts, the bar jumps up above where it was, then
  drops to the final HP; the "+N 💧" pop comes 700ms after the bar is already final. Students see "it got hit and
  gained HP".
Fix:
1. Server (`server/game.js` `battle()`): store `g.battle.hpBefore` (HP before damage) and `g.battle.hpAfterHit`
   (after damage, before heal) and make sure both reach the host view (`v.battle`). Don't change the HP math.
2. Host `barBefore()`: show `b.hpBefore` (fall back to the old math only if it is missing).
3. Host at `t + 150` (battle.js ~line 333): set the bar to `b.hpAfterHit` first (the damage). If there is a heal
   and the monster is alive, 700ms later show the "+N 💧" pop together with a short Thai line on the caption,
   e.g. `💧 ฟื้นตัว! ทั้งห้องตอบถูกครบไม่ถึงครึ่ง` (use `b.effect.why`), and only then set the bar to the final
   `m.hp`. The bar fill should slide (CSS `transition: width .5s` on `.hg-hp-track i`), so update the existing
   `<i>` width and the HP text in place instead of rebuilding the bar's HTML when the bar is already there.
   The bar fill flashes green-blue during the heal (a class for ~0.8s), red flash on damage is optional.
4. Single-player (`js/ui/screens/battle.js` ~line 86) only if it has the same "bar before" bug; otherwise leave it.
- Test: a node check in `server/test.js` that after a round with a heal effect, `hpBefore - total` (floored at 0)
  equals `hpAfterHit`, and the final `hp` equals `min(maxHp, hpAfterHit + heal)`.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.

## T54 [x] Heal pop shows "+45" when the monster is already at full HP (size XS)
Lead check on the live site after T53 (2026-12-05): T53 works (bar drops for the damage, then rises with the heal).
But in a round with 0 damage at full HP (300/300) the teacher screen still pops "+45 💧" and the caption says
"มอนฟื้น +45 HP", while the HP stays 300: the heal was capped at max HP, so nothing healed.
Fix:
1. `server/game.js` `battle()`: after the heal, store the real amount `g.battle.healed = m.hp - hpAfterHit`
   (0 when no heal, or when capped at full). Same in `server/selfpaced.js` (~line 144) if it shows a heal amount.
2. `classroom/js/host/battle.js`: use `b.healed` (fall back to `b.effect.amount` if missing) for the pop and the
   caption. When it is 0, show no heal pop, no flash and no heal caption: keep the normal damage caption.
   Also the "💧 มอนฟื้น" part anywhere else on the teacher or phone screen after the battle, if it shows the amount.
3. Do NOT change the warning before the answer (`classroom/js/host/question.js` line ~181): that one is a promise
   ("จะฟื้น +N"), fine as is.
- Test: in `server/test.js`, a heal round at full HP with 0 damage gives `healed === 0`; a round with damage gives
  `healed === min(heal, maxHp - hpAfterHit)`.
- Verify = `npm test` once + `python tools/stamp.py`. No browser.

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.

## T55 [x] Ultimates that look like ultimates (size M)
Owner report (2026-12-05): "the mage ultimate is lame: just an orange ball that stays above the monster's head".
Lead checked every job on the live teacher screen (frozen frames):
- **Mage ult (อุกกาบาต)** `classroom/js/host/battle.js` line ~225 adds `<div class="meteor-fx"><span>` to `#hgFx`.
  The CSS (`css/tactics.css` line ~120) puts it at a fixed `right: 18%; top: 0`, falls only 170px with fill `both`
  (it STAYS at the end), and the element is never removed. Result: a 46px orange ball frozen above the monster.
- **Other ults** (warrior ฟันทะลวง, archer ฝนธนู, knight ป้อมปราการ, priest แสงศักดิ์สิทธิ์): after the shared cut-in,
  the hit looks exactly like a normal hit. Nothing on the battlefield says "ultimate".
- **Normal hits:** the mage/priest magic circle reads well. Archer arrows are thin streaks that end left of the
  monster; knight slam ring and debris peak at low opacity and are hard to see; warrior slashes are faint.
Fix (teacher screen, `classroom/js/host/battle.js` + CSS in `classroom/css/host-game.css`; scope all new CSS under
`.hg-fx` / `#hgRoot` so single-player does not change):
1. **Meteor, redone.** After the cut-in, a big flaming rock (about the monster's height, `--mon-fx-s` scaled) with a
   long fire trail falls diagonally from off-screen top-left and lands ON the monster (`--mon-fx-x/--mon-fx-y`, call
   `monFx()` first). A dark shadow on the ground under the monster grows while it falls. On impact (~0.45s fall):
   big white-orange flash, shockwave ring, 10+ fire/rock chunks flying out, a crit-size shake (use the `translate`
   rule from T49, never `transform` on `#hgWorld`), and a pop "☄️ +<meteor>" on the monster. Remove every element
   when done (≤ 1.6s). No animation may end visible (no `fill: both` leftovers).
2. **One battlefield effect per ult**, played on the ult owner's hit (`a.ult` on the attacker / `b.ults`; in party
   waves use the member's `ult` if present, otherwise play it once at the start of the wave that has them):
   - warrior: a giant orange X slash across the whole monster + the hero's after-image dash; a few "guard shards".
   - archer: a rain of 12–16 arrows falling from the top of the world onto the monster area, landing staggered.
   - knight: a blue hexagon shield dome over the party for ~1s (shimmer, then fades), + a heavy slam on the monster.
   - priest: a pillar of gold light on the party with ❤️ rising from each hero, then a holy beam on the monster.
   Each: ≤ 1.2s, removed after, sized with `--mon-fx-s`, works at 1920×1080 and at a small 800px window.
3. **Normal hits easier to see:** archer arrows thicker (~10px) and ending at the monster centre; knight slam
   ring/debris at full opacity at the peak; warrior slash brighter/wider. Don't change the mage/priest circle.
4. **Leftover check:** every element `battle.js` appends to `#hgFx`/`#hgRoot` is removed by a timer AND in
   `leave()` (meteor, ult fx, combo, phase-up banner if it is not meant to stay).
- Rules: never hint right/wrong before submit (this is after); `prefers-reduced-motion` → skip the shake/flash only.
- Test: string checks in `tests/lab.test.js` or `server/test.js` that `battle.js` removes `.meteor-fx` and the new
  ult fx classes, and that `leave()` clears them.
- Verify = `npm test` once + `python tools/stamp.py`. No browser (the lead checks every job on the live site).

**STOP** — the lead pushes (with the owner's OK) and checks it on the live site.
