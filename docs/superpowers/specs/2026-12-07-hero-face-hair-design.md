# Hero faces and hairstyles as separate layers (design, 2026-12-07)

Follows `2026-12-07-hero-redesign-design.md` (heroes from Gemini art, v4 look).

## Why
After the spike (2 heroes, head + body), the owner wants players to build their hero in two steps: first a face
(a boy's or a girl's face), then a hairstyle on top. More hairstyles and more clothes come next, so the creator
should grow by mixing parts, not by drawing every face-and-hair pair.

## Goals
- The hero is drawn from: **face** (a bald head: face, ears, skull), **hairstyle** (front and back layers),
  **body** (clothes, arms, legs: unchanged from the spike), weapon.
- The creator: job → face (ชาย / หญิง) → hairstyle (the ones made for that face) → clothes → colours.
- The owner can add a hairstyle or a set of clothes by dropping one Gemini picture into `art/` and running the tool.

## Non-goals
- Hats, beards, glasses, back view, walk frames (as in the first design).
- Any hairstyle on any face: a hairstyle belongs to the face it was drawn on (see Decisions).

## Anti-goals
- A hairstyle that floats off the head, leaves a gap at the forehead, or carries face pixels (eyes, skin) with it.
- Odd-coloured pixels after recolouring (the problem just fixed must not come back).

## Approaches
- **A (picked by the owner): bald base + same character with hair.** In Gemini the owner makes one bald hero per
  face, then, using it as the reference, the same hero with hairstyle X. The tool aligns each hair picture to its
  bald base and keeps what changed: that is the hair. The face under the bangs is real.
- B (not picked): cut the hair out of ordinary full pictures by colour and paint the hidden forehead with skin.
  Cheaper to draw, but the forehead is guessed and faces differ between pictures, so hair would not sit right.

## Design
- **Art (owner, Gemini):**
  - `art/heroes/faces/<face>.png`: a bald hero, front pose, flat magenta background (same rules as today).
    First two: `boy` and `girl`.
  - `art/heroes/hair/<face>_<style>.png`: the same hero as `<face>.png` with one hairstyle.
  - `art/heroes/bodies/<id>.png`: any full hero for clothes (as the spike's pictures).
  - `art/heroes/heroes.json` lists faces (id, label), hairstyles (id, face, label, optional colour/neck fixes) and
    bodies (id, job, optional colour fixes). `docs/art/hero-requests.md` gets the Gemini prompts for the bald base
    and for "same character, add hairstyle".
- **Tool (`tools/heroes/build_heroes.py`):**
  - Face sprite = head of the bald picture (rows 0–26 as today), keyed skin / eye / fixed.
  - Hair: normalise the hair picture like the base, nudge it (a few pixels at most) to the offset where its face
    best matches the base's face, then hair = pixels that differ from the base and are hair-coloured, plus the
    dark outline pixels that border them. Hair above the neck row → `hero_hairf_<id>` (drawn over the face);
    hair below the neck row (ponytail, long hair down the back) → `hero_hairb_<id>` (drawn behind the body).
  - Bodies as today. The spike's `boy_spiky` and `girl_ponytail` stay as bodies only.
  - `DH.HEROES = {faces: [{id, label}], hair: [{id, face, label}], bodies: [{id, job}], hand}`.
- **Game:**
  - Look `{v: 4, face, hair, body, skin, hairColor, eyeColor, main, trim, weapons}`. v4 has never been pushed,
    so `head` is simply replaced; nothing to migrate except v3 → v4 (`toV4`: long-hair v3 styles → a girl face
    with its first hairstyle, others → boy face with its first hairstyle).
  - Layers: shadow, hair back, body, face, hair front, weapon. Idle animation: hair layers move with the head.
  - `normalize` / server `cleanLook`: unknown face → first face; hair not made for that face → that face's first
    hairstyle; unknown body → first body.
  - Creator rows: อาชีพ, หน้า, ทรงผม, ชุด, สีผิว, สีผม, สีเสื้อ. Changing the face resets the hairstyle to that
    face's first one. A face with no hairstyles yet shows "หัวโล้น" only.

## Decisions (lead's calls, for the owner to check)
- Hairstyles are tied to the face they were drawn on, so they always fit; a long-haired boy is just another
  hairstyle drawn on the boy face.
- Hair falling in front of the shoulders is drawn behind the body in this version (only the part above the neck
  is in front).
- Until the owner's bald pictures exist, the game keeps the spike's two heroes working: the tool turns each spike
  picture into a face + one hairstyle by colour (approach B) so the creator is never empty. These are replaced
  when the real pictures arrive.

## Left to the builder
The exact match/offset search, the colour tolerance for "differs from the base", file names inside the tool,
and test fixtures.
