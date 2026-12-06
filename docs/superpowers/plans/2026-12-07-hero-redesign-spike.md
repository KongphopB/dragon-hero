# Hero Redesign Spike Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn 2 Gemini hero pictures into a head piece and a body piece each, and show any head on any body in the game, so the owner can judge the new look before making the rest.

**Architecture:** A Python tool (`tools/heroes/build_heroes.py`) keys out the magenta background, scales each picture onto the existing 64×64 hero grid with a fixed neck row and feet row, splits it at the neck, turns colours into the game's recolour keys, and writes `js/data/hero-sprites.js`. The game draws a new look version (`v: 4`) from those sprites; every older look renders exactly as today. The creator is not touched in this spike.

**Tech Stack:** Python 3 + Pillow 11 (already used by `tools/avatar/`), classic browser JS on `window.DH`, Node test suites.

**Spec:** `docs/superpowers/specs/2026-12-07-hero-redesign-design.md`

## Global Constraints
- Hero grid is 64×64. Feet (lowest opaque row of the figure) on row **58**; neck row **27** (head = rows 0–26, body = rows 27–63); figure centred on x **32**.
- Recolour keys come from `tools/avatar/shade.py` `KEYS6` (materials `skin`, `hair`, `main`, `trim`, `eye`; 6 shade levels, level 0 lightest, level 2 = the player's chosen colour).
- Single-player runs from `file://`: classic `<script>`, data on `window.DH`, no `import`/`fetch`.
- Never open generated files: `js/data/avatar-sprites.js`, the new `js/data/hero-sprites.js`, anything under `assets/`.
- Old looks (`v` 1–3) must render exactly as today. `server/` is not changed in the spike.
- After js changes: `python tools/stamp.py`; `npm test` prints `all passed` 3 times.

## Review Focus
1. Long hair that falls past the shoulders (ponytail, long straight hair): the narrowest-row neck guess can land in the hair; `heroes.json` `neck` override must fix it (Task 1 test `test_neck_override`).
2. Anti-aliased pink fringe left around the figure after keying (Task 1 test `test_no_magenta_fringe`).
3. A source figure that is small, large or off-centre must land on the same feet/neck rows (Task 1 test `test_normalised_rows`).
4. Black outline and eye pixels must stay fixed colours, never become recolourable hair (Task 1 test `test_outline_stays_fixed`).
5. A v4 look naming a head or body that does not exist falls back to the first one instead of drawing nothing (Task 2 test).

---

### Task 1: The hero builder tool

**Files:**
- Create: `tools/heroes/build_heroes.py`, `tools/heroes/test_build_heroes.py`, `art/heroes/heroes.json` (empty list), `docs/art/hero-requests.md`

**Interfaces:**
- Consumes: `KEYS6` from `tools/avatar/shade.py`.
- Produces:
  - `key_out(im: Image) -> Image` RGBA, background (255,0,255) and pinkish fringe pixels transparent.
  - `find_neck(im: Image) -> int` source row of the neck (narrowest opaque row between 18% and 40% of the figure height from its top; ties → the lower row).
  - `normalise(im: Image, neck: int | None) -> Image` 64×64, scale = 31 / (feet − neck) (BOX downscale, alpha ≥ 128 → 255 else 0), neck on row 27, feet on row 58, neck centre on x 32.
  - `split(im64: Image) -> (head: Image, body: Image)` both 64×64. Head = rows 0–26 **plus** every pixel below row 26
    whose colour matches a colour of the head's hair (the most common non-skin, non-outline colour in rows 0–17,
    ± 24 per channel) and that is 4-connected to the head through such pixels (a ponytail or long hair stays with
    the head; the head layer is drawn above the body).
  - `to_keys(im: Image, part: "head"|"body", override: dict | None) -> Image` ≤16 colours; materials guessed: head → `skin` (warm light: hue 0.02–0.12, sat 0.15–0.65, value ≥ 0.55), `hair` (the most common other cluster with value ≥ 0.18 in rows above 18); body → `skin` (same test), `main` (most common other cluster), `trim` (second most common). Value < 0.18 (outline, pupils) and every other cluster stay fixed colours. Within a material, clusters sorted light → dark get levels spread over 0–5 with the middle cluster on level 2. `override` = `{"skin": [[r,g,b],...], "hair": [...], "main": [...], "trim": [...]}` replaces the guess for the listed materials.
  - `build(src: Path, out_js: Path, preview: Path | None)` reads `src/heroes.json` = `{"heroes": [{"id": "boy_spiky", "file": "boy_spiky.png", "job": "warrior", "neck": null, "colors": null}]}` and writes `out_js`:
    `window.DH.AVATAR_SPRITES = Object.assign(window.DH.AVATAR_SPRITES || {}, {...})` with `hero_head_<id>`, `hero_body_<id>`, `hero_shadow` (the ground ellipse of `tools/avatar/shapes/body.py`), plus `window.DH.HEROES = {heads: [ids], bodies: [{id, job}]}`. `--preview` writes `tools/heroes/preview.png`: every head on every body at 4×, recoloured with the defaults.
  - CLI: `python tools/heroes/build_heroes.py [--preview]` (src `art/heroes/`, out `js/data/hero-sprites.js`).

- [ ] **Step 1: Write the failing tests** in `tools/heroes/test_build_heroes.py` (unittest). Fixture `figure(scale, dx)`: a magenta 400×600 canvas with a skin-coloured head circle, a 2-px-narrow neck, a red body block, dark legs and a 1-px black outline, drawn at `scale` and shifted by `dx`; with a 1-px blended magenta/red fringe.
  - `test_no_magenta_fringe`: after `key_out`, no opaque pixel has r > 200, b > 200, g < 80.
  - `test_normalised_rows`: for `figure(0.5, -80)` and `figure(1.3, 60)`: lowest opaque row of `normalise(...)` == 58, the narrowest row near the neck == 27, neck centre x in 31–33.
  - `test_neck_override`: a figure with a wide "ponytail" block beside the neck: `find_neck` misses, `normalise(im, neck=<true row>)` puts the true neck on 27.
  - `test_split`: `split` gives a head with no opaque pixel below row 26 and a body with none above row 27; together they equal the input.
  - `test_ponytail_stays_with_head`: a figure with a hair-coloured tail hanging from the head down to row 45: every tail pixel is in the head piece, none in the body piece; the body's red block stays in the body.
  - `test_outline_stays_fixed`: after `to_keys(head, "head", None)` the black outline pixels are not any `KEYS6` colour; the skin circle pixels are all `KEYS6["skin"]` colours.
  - `test_override_colors`: `to_keys(body, "body", {"main": [[200, 30, 30]]})` maps that colour to `KEYS6["main"]`.
  - `test_build_writes_bundle`: `build()` on a temp dir with two fixture pictures writes a JS file containing `hero_head_a`, `hero_body_b`, `hero_shadow` and `window.DH.HEROES`.
- [ ] **Step 2: Run them, watch them fail**
  Run: `python -m unittest tools/heroes/test_build_heroes.py -v` → Expected: ImportError / FAIL.
- [ ] **Step 3: Implement** the functions above in `tools/heroes/build_heroes.py` (Pillow only; quantise with `Image.quantize(16, method=MEDIANCUT)` on the opaque pixels).
- [ ] **Step 4: Run them, watch them pass** (same command → all OK).
- [ ] **Step 5: Docs** — `docs/art/hero-requests.md`: where pictures go (`art/heroes/<id>.png` + a line in `heroes.json`), the rules (one hero, front view, arms slightly away from the body, empty hands, feet slightly apart, flat magenta #FF00FF background, no ground shadow, no text, about 80% of the picture height), the Gemini prompt with a `<description>` slot, and the 2 spike heroes (boy_spiky warrior, girl_ponytail archer). Add a row to `ARCHITECTURE.md` "Where do I edit…?": `New heroes (ตัวละครแบบใหม่) | art/heroes/ + tools/heroes/build_heroes.py | python tools/heroes/build_heroes.py --preview`.
- [ ] **Step 6: Commit** (ask the owner first): `Heroes: tool that turns Gemini pictures into head and body sprites`.

### Task 2: The game draws v4 heroes

**Files:**
- Modify: `js/data/avatar-catalog.js` (`normalize`, before the `look.v === 3` branch), `js/ui/avatar.js` (`frontLayers`, `palette`, back view in `renderAvatar`), `index.html`, `preview.html`, `stage-lab.html` (load `js/data/hero-sprites.js` right after `avatar-sprites.js`)
- Test: `tests/lab.test.js`

**Interfaces:**
- Consumes: `DH.HEROES`, sprite names `hero_head_<id>`, `hero_body_<id>`, `hero_shadow` (Task 1).
- Produces: look `{v: 4, head, body, skin, hairColor, main, trim, weapons}`; `DH.AVATAR.normalize(look, job)` returns it cleaned; `DH.Avatar.layers(look, job)` for v4 = `["hero_shadow", <weapon>_back, "hero_body_<body>", "hero_head_<head>", <weapon>]` (weapon keys as `weaponKey()` today).

- [ ] **Step 1: Write the failing test** in `tests/lab.test.js` (new block "Heroes v4"), loading `avatar-catalog.js` + `avatar.js` in a vm with a stub `DH.HEROES = {heads: ["a", "b"], bodies: [{id: "a", job: "warrior"}, {id: "b", job: "archer"}]}` and a stub `DH.AvatarColor.has` that knows `hero_*` and `weapon_warrior*`:
  - `normalize({v: 4, head: "b", body: "a"}, "warrior")` keeps `v: 4, head: "b", body: "a"` and fills the colours with hex strings.
  - `normalize({v: 4, head: "zzz", body: "zzz"}, "warrior")` → `head: "a", body: "a"`.
  - `layers({v: 4, head: "b", body: "a"}, "warrior").map(l => l.name)` has `hero_body_a` before `hero_head_b` and `hero_shadow` first.
  - a v3 look's layer names are unchanged (compare with the same call before the change, saved as a literal list in the test).
  - `index.html`, `preview.html`, `stage-lab.html` load `hero-sprites.js` after `avatar-sprites.js` and before `avatar-color.js`.
- [ ] **Step 2: Run** `node tests/lab.test.js` → the new checks FAIL.
- [ ] **Step 3: Implement** the v4 branch in `normalize` (colours cleaned with `A.cleanHex` like v3), the v4 layer list in `frontLayers` (palette roles: head and body use the normal palette), and the same list for `opts.backView`. If `js/data/hero-sprites.js` does not exist yet, write a stub one by running the Task 1 tool on the empty `heroes.json`.
- [ ] **Step 4: Run** `npm test` → `all passed` ×3; `python tools/stamp.py`.
- [ ] **Step 5: Commit** (ask the owner first): `Heroes: the game can draw a v4 hero (head + body)`.

### Task 3: Spike with the owner's 2 pictures

**Files:**
- Add: `art/heroes/boy_spiky.png`, `art/heroes/girl_ponytail.png`, their lines in `heroes.json`; regenerate `js/data/hero-sprites.js`

- [ ] **Step 1:** Run `python tools/heroes/build_heroes.py --preview`; look at `tools/heroes/preview.png` (all 4 head/body mixes). Fix colour or neck guesses with `colors` / `neck` in `heroes.json` until skin, hair and clothes recolour cleanly.
- [ ] **Step 2:** In `preview.html` (local server), set a v4 look in the console, e.g. `DH.Avatar.render({v:4, head:"girl_ponytail", body:"boy_spiky"}, "warrior", {large:true})`, and screenshot head A on body B and head B on body A next to an old v3 hero, plus one on the farm background from the battle stage.
- [ ] **Step 3:** Send the screenshots to the owner. **STOP** — the owner decides whether to make the remaining heroes (then a second plan: creator, server `cleanLook`, migration of old looks, classroom pages).
- [ ] **Step 4: Commit** (ask the owner first): `Heroes: first two heroes from Gemini (spike)`.
