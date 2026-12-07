# Hero Creator v4 Implementation Plan

> Executed inline (superpowers:executing-plans). Owner asked 2026-12-07: "เริ่มทำหน้าสร้างตัวละครใหม่เลย".

**Goal:** The creator (single-player and the classroom phone, one shared `js/ui/creator.js`) offers only the new
heroes: job, head, body, skin colour, hair colour, clothes colour. Bots and plaza walkers are new heroes too.

**Spec:** `docs/superpowers/specs/2026-12-07-hero-redesign-design.md` ("Game side").

## Global Constraints
- `file://` single-player: classic scripts, data on `window.DH`. Never open `js/data/*-sprites.js`.
- `js/data/questions.js` untouched. `npm test` → `all passed` ×3; `python tools/stamp.py` after js/css changes.
- NPC looks (v3, `js/data/npcs.js`) and every other place that draws a v3 look stay exactly as today:
  old looks are turned into v4 only when the player opens the creator.

## Decisions (lead's calls)
- Any body with any job (changing job never changes the look, as today). A new player's default body is the
  first body made for that job.
- Old look → v4 (`DH.AVATAR.toV4(look, job)`): long-hair styles (`long`, `ponytail`, `twin`, `bun`, `braid`, …)
  → the first head marked `long` in `heroes.json`, else the first head; body → first body of that job, else the
  first; skin, hair colour, clothes colours and weapons kept.
- No back view for v4 yet: the 🔄 button is hidden for v4 heroes.
- `DH.AVATAR.random(job)` returns a v4 hero when `DH.HEROES` has heads (server loads `hero-sprites.js` too).

## Review Focus
1. A saved v3 look on the phone → opens the creator as v4, and the server accepts it (`cleanLook` v4).
2. A tampered v4 look (unknown head, `<script>` colour) → cleaned to a valid head and hex colours.
3. v3 NPC portraits unchanged (existing T40 test).
4. An empty `DH.HEROES` (no pictures) → creator and random fall back to v3 instead of drawing nothing.

### Task 1: data + server
- `tools/heroes/build_heroes.py`: `heroes.json` entry `"long_hair": true` → `DH.HEROES.long = [ids]`.
- `js/data/avatar-catalog.js`: `toV4(look, job)`, `random` v4 branch.
- `server/shared.js` loads `js/data/hero-sprites.js`; `server/rooms.js` `cleanLook` keeps v4.
- `classroom/host.html`, `index.html`, `play.html` load `hero-sprites.js` after `avatar-sprites.js`.
- Tests: `tests/lab.test.js` "Hero creator v4" (toV4, random), `server/test.js` (cleanLook v4 + tampered).

### Task 2: the creator
- `js/ui/creator.js`: v4 rows (job, head, body, skin, hair colour, clothes colour), random v4, info panel without
  tribe, 🔄 hidden; convert the look with `toV4` on open.
- Tests: creator helpers in `tests/lab.test.js` (rows html has head/body cards, no tribe row).
- Check in the browser (single-player creator + phone creator), screenshots to the owner.
