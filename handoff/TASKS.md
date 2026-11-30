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
