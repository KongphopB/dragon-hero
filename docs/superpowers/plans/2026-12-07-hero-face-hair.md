# Hero Faces + Hairstyles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A v4 hero is drawn from a face (bald head), a hairstyle (front + back layers) and a body; the creator
picks job → face → hairstyle → clothes → colours.

**Architecture:** `tools/heroes/build_heroes.py` reads a new `art/heroes/heroes.json` (faces, hair, bodies). A
hairstyle is cut out of "bald base + hair" Gemini pictures by comparing them with the bald base. Until the owner's
bald pictures exist, the two spike pictures become faces whose own hair stays on the face and whose long hair
becomes a back layer. The game draws shadow, hair back, body, face, hair front, weapon.

**Tech Stack:** Python 3 + Pillow (tool), classic browser JS on `window.DH`, Node test suites.

**Spec:** `docs/superpowers/specs/2026-12-07-hero-face-hair-design.md`

## Global Constraints
- 64×64 grid, NECK row 27, FEET row 58, HAND (43.5, 43.0): unchanged.
- `file://` single-player: classic scripts, data on `window.DH`. Never open `js/data/*-sprites.js` or `assets/`.
- `js/data/questions.js` untouched. After js/css changes `python tools/stamp.py`; `npm test` → `all passed` ×3.
- Ask the owner before every commit and push; never push `main`. The creator v4 work from earlier today is still
  uncommitted: ask to commit it before Task 1 so this plan's diffs stay separate.
- v3 looks (NPCs, old saves) render exactly as today; v4 was never pushed, so `head` is replaced, not migrated.

## Review Focus
1. Gemini repaints the whole hero: clothes and face pixels differ slightly → they must not land in the hair layers (Task 1 `test_jitter_is_not_hair`).
2. The hair picture sits 1–2 px off the base → aligned before comparing (Task 1 `test_hair_aligned_to_base`).
3. Eyes and face not covered by the hair stay in the face, never in the hair layer (Task 1 `test_face_stays_out_of_hair`).
4. A look whose hair belongs to another face (face switched, tampered phone) → that face's first hairstyle (Task 2 normalize + server tests).
5. A face with no hairstyle yet → bald, creator shows one "หัวโล้น" card, no missing layer (Tasks 2 and 3).

---

### Task 1: The tool makes faces, hair layers and bodies

**Files:**
- Modify: `tools/heroes/build_heroes.py`, `art/heroes/heroes.json`
- Test: `tools/heroes/test_build_heroes.py`

**Interfaces:**
- Produces:
  - `heroes.json` = `{"faces": [{"id", "file", "label", "gender": "m"|"f", "neck"?, "colors"?}],
    "hair": [{"id", "face", "file"?, "neck"?, "colors"?}], "bodies": [{"id", "file", "job", "neck"?, "colors"?}]}`.
    Files: faces `faces/<id>.png`, hair `hair/<id>.png`, bodies `<file>` (the spike pictures stay where they are).
    A hair entry **without** `file` is the face picture's own hair (spike fallback).
  - `align(base: Image, other: Image) -> (dx, dy)`: both normalised 64×64; the shift in −2..2 that minimises the
    mean colour distance over the base's skin pixels (rows 10–26) opaque in both.
  - `hair_layers(base: Image, pic: Image) -> (front: Image, back: Image)`: unkeyed 64×64. Hair = pixels of the
    shifted `pic` that are transparent in `base` or differ from it by more than `DIFF = 60` (`dist`), keeping only
    those 8-connected to a differing pixel above NECK through differing pixels; plus one step of dark outline
    pixels around them. Rows < NECK → front, rows ≥ NECK → back.
  - Sprites: `hero_face_<face>`, `hero_hairf_<hair>`, `hero_hairb_<hair>` (each only if non-empty),
    `hero_body_<body>`, `hero_shadow`, weapons as today. Face = rows < NECK of the face picture (keyed `head`);
    hair layers keyed `head` with the face colour of their base. Spike fallback (hair without `file`): face =
    rows < NECK of the face picture's `split` head (hair included), back = its rows ≥ NECK, no front.
  - `window.DH.HEROES = {faces: [{id, label, gender}], hair: [{id, face}], bodies: [{id, job}], hand}`.
- New `heroes.json`: faces `boy_spiky` ("ชาย", m) and `girl_ponytail` ("หญิง", f, neck 345) using the spike
  files and colour fixes; hair `boy_spiky_own` (face boy_spiky) and `girl_ponytail_own` (face girl_ponytail), no
  file; bodies `boy_spiky` (warrior) and `girl_ponytail` (archer) with their colour fixes.

- [ ] **Step 1: Write the failing tests.** Fixture `bald(dx=0, jitter=0)`: a 64×64 normalised-style hero (skin
  head rows 8–26 with two dark pupils at rows 18–19, red body rows 27–58, black outline); `with_hair(...)` = the
  same plus a brown cap rows 4–14 (with outline) and a brown tail x 44–47 rows 14–45.
  - `test_hair_aligned_to_base`: `align(bald(), with_hair(dx=1))` == `(-1, 0)`.
  - `test_face_stays_out_of_hair`: front of `hair_layers(bald(), with_hair())` has every cap pixel and no pupil or
    skin pixel of rows 15–26.
  - `test_tail_goes_behind`: back has the tail pixels in rows ≥ 27; front has none there.
  - `test_jitter_is_not_hair`: `hair_layers(bald(), with_hair(jitter=20))`: no pixel of the red body in front or
    back.
  - `test_build_faces_hair_bodies`: `build()` on a temp dir with one face, one hair (with file), one hair without
    file, one body writes `hero_face_`, `hero_hairf_`, `hero_hairb_`, `hero_body_` and
    `"faces"`, `"hair"`, `"bodies"` in `DH.HEROES`.
  - Replace `test_build_writes_weapons` / `test_build_writes_bundle` inputs with the new `heroes.json` shape.
- [ ] **Step 2: Run** `python -m unittest tools/heroes/test_build_heroes.py` → Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `align`, `hair_layers`, the new `build` reading; keep `split`, `to_keys`, weapons.
- [ ] **Step 4: Run** the same command → Expected: OK (all tests). Then `python tools/heroes/build_heroes.py --preview`
  (the preview sheet: every face with each of its hairstyles on every body).
- [ ] **Step 5: Commit** (ask the owner first): `Heroes: faces and hairstyles as separate pieces (tool)`.

### Task 2: The game draws face + hair

**Files:**
- Modify: `js/data/avatar-catalog.js` (v4 `normalize`, `hasHeroes`, `toV4`, `random`, new `hairFor`),
  `js/ui/avatar.js` (`heroLayers`), `server/rooms.js` (`cleanLook` v4)
- Test: `tests/lab.test.js` ("Heroes v4", "Hero creator v4"), `server/test.js`

**Interfaces:**
- Consumes: `DH.HEROES` from Task 1.
- Produces:
  - Look `{v: 4, face, hair, body, skin, hairColor, eyeColor, main, trim, weapons}`.
  - `DH.AVATAR.hairFor(face) -> string[]` hair ids made for that face.
  - `normalize`: unknown face → first face; `hair` not in `hairFor(face)` → `hairFor(face)[0] || ""`; unknown body →
    first body. `hasHeroes()` = at least one face and one body.
  - `toV4(look, job)`: v3 hair in `LONG_HAIR` → first face with gender "f", else first face; others → first face
    with gender "m"; hair = that face's first; body = first body of the job.
  - `layers` for v4: `hero_shadow`, `hero_hairb_<hair>` (cls `px-bob lyr-hhead`), [old weapon back if no hero
    weapon], `hero_body_<body>` (`px-bob lyr-hbody`), `hero_face_<face>` and `hero_hairf_<hair>`
    (`px-bob lyr-hhead`), weapon. Missing sprites are skipped (as today's `add`).

- [ ] **Step 1: Write the failing tests** (stub `DH.HEROES = {faces: [{id:"m1",gender:"m"},{id:"f1",gender:"f"}],
  hair: [{id:"m1a",face:"m1"},{id:"f1a",face:"f1"},{id:"f1b",face:"f1"}], bodies: [{id:"a",job:"warrior"}]}`):
  - `normalize({v:4, face:"f1", hair:"f1b", body:"a"})` keeps them; `{v:4, face:"f1", hair:"m1a"}` → hair `"f1a"`;
    `{v:4, face:"zz"}` → face `"m1"`, hair `"m1a"`; a face with no hair entry → hair `""`.
  - layer names for `{v:4, face:"f1", hair:"f1b", body:"a"}` in order: `hero_shadow`, `hero_hairb_f1b`,
    `hero_body_a`, `hero_face_f1`, `hero_hairf_f1b`, then the weapon.
  - `toV4({v:3, hair:"ponytail"}, "warrior").face === "f1"`; short hair → `"m1"`.
  - server: `cleanLook({v:4, face:"f1", hair:"m1a", body:"a", skin:"<script>"}, "warrior")` → hair `"f1a"`, skin a
    `#rrggbb` value (real `DH.HEROES` from `hero-sprites.js`; use its own ids).
  - Update the existing "Heroes v4" / "Hero creator v4" checks from `head` to `face` + `hair`.
- [ ] **Step 2: Run** `npm test` → Expected: the new checks FAIL.
- [ ] **Step 3: Implement** the Produces list.
- [ ] **Step 4: Run** `npm test` → Expected: `all passed` ×3; `python tools/stamp.py`.
- [ ] **Step 5: Commit** (ask the owner first): `Heroes: the game draws face, hairstyle and body`.

### Task 3: Creator rows face + hairstyle

**Files:**
- Modify: `js/ui/creator.js` (`rowHead` → `rowFace` + `rowHair`, `rowsHtml`, the pick handler)
- Test: `tests/lab.test.js` ("Hero creator v4")

**Interfaces:**
- Consumes: `DH.AVATAR.hairFor`, look fields from Task 2.
- Produces: v4 rows in order: อาชีพ, หน้า (cards labelled with the face's `label`), ทรงผม (cards "แบบ N" for
  `hairFor(face)`, or a single "หัวโล้น" card with hair `""` when the list is empty), ชุด, สีผิว, สีผม, สีเสื้อ.
  Picking a face sets `hair` to `hairFor(face)[0] || ""`.

- [ ] **Step 1: Write the failing tests** with `DH.Creator.rowsFor(cd)`: html contains "หน้า", "ทรงผม", the face
  labels, two hair cards for face `f1` and one "หัวโล้น" card for a face with no hair; no "ทรงผม" card from another face.
- [ ] **Step 2: Run** `node tests/lab.test.js` → Expected: FAIL.
- [ ] **Step 3: Implement** the rows and the face-pick reset.
- [ ] **Step 4: Run** `npm test` → `all passed` ×3; `python tools/stamp.py`.
- [ ] **Step 5: Check in the browser:** single-player creator (`solo-static`) and the phone creator (`classroom`):
  switch face ชาย ↔ หญิง, pick each hairstyle, pick green hair; the ponytail is behind the body; screenshots to
  the owner.
- [ ] **Step 6: Commit** (ask the owner first): `Creator: pick a face, then a hairstyle`.

### Task 4: Art instructions for the owner

**Files:**
- Modify: `docs/art/hero-requests.md`, `ARCHITECTURE.md` ("Where do I edit…?" row for heroes)

- [ ] **Step 1:** In `hero-requests.md`: the new folders (`faces/`, `hair/`), the `heroes.json` lines, and three
  Gemini prompts with a `<description>` slot: (1) a bald base hero (boy / girl) in the fixed pose on #FF00FF;
  (2) "the same character, same pose and face, now with hairstyle <description>" using the base as the reference
  image; (3) a full hero for new clothes. Rule: hair pictures must keep the base's pose, face and size.
- [ ] **Step 2:** Update the `ARCHITECTURE.md` heroes row (folders + command). No tests; send the owner the prompts in chat.
- [ ] **Step 3: Commit** with Task 3's commit (same ask).
