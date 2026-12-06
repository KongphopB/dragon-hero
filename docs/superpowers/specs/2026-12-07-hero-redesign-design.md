# Hero redesign: natural-looking heroes from Gemini art (design, approved 2026-12-07)

## Why
The owner finds today's heroes strange: odd heads and hair, odd clothes, trousers that look split in two.
They are built in code from many small layers (`tools/avatar/`, 18 races, 24 hairstyles, 13 outfits, hats,
pets…). The owner wants heroes that look natural, like hand-made pixel-art characters (their reference: a sheet
of small chibi-ish fantasy characters, about 2.5 heads tall, one-piece legs, clean shading). The reference is a
style guide only: no character, outfit or palette is copied from it.

## Goals
- Heroes with natural proportions and clean pixel art, made by the owner in Gemini.
- Keep a small hero creator: about 8 heads (4 boys, 4 girls) × about 6 bodies (one per job + casual),
  3 skin tones, hair colour and clothes colour choices.
- Works everywhere a hero shows today: single-player, classroom lobby, teacher battle stage, phone, cutscenes.

## Non-goals (for now)
- Animal races, hats, pets, beards, glasses and the other extra parts (removed from the creator).
- New weapons (today's weapons stay until a later redraw).
- New walk frames or blink (a hero without them simply doesn't walk-cycle or blink).

## Approaches (picked by the owner)
1. Pre-made heroes, pick one: best look fastest, no dressing up. Not picked.
2. **Redraw the parts, fewer of them (picked)**: keep a creator, every part redrawn in the new style.
3. Fix the code-drawn parts: cheapest, but would still look "drawn by code". Not picked.
Artist: **the owner, in Gemini** (picked over Antigravity drawing it in code).

## Design
- **Two pieces per hero:** a *head* (face + hairstyle) and a *body* (clothes, arms, legs and shoes in one piece),
  joined at the neck. Weapons stay separate as today.
- **The owner makes whole characters, not parts.** Each Gemini picture is one full hero in a fixed front pose on a
  flat magenta background. A tool splits it at the neck into a head and a body. So 8 pictures give 8 heads and
  8 bodies, and any head fits any body (all pictures are normalised to the same height and neck point).
- **Tool** `tools/heroes/build_heroes.py` (lead): key out the background, find the figure, scale it to the
  existing 64×64 hero grid (same height and feet line as today, so stage, grips and CSS keep working), snap to a
  small palette, split at the neck, and turn colours into the game's recolour keys (skin / hair / main / trim
  materials, 6 shade levels) so `DH.AvatarColor` recolours them like today. Which colour cluster is skin, hair,
  clothes or fixed (eyes, outline, leather) is guessed by the tool and can be corrected in a small per-picture
  JSON next to the picture. Output: generated `js/data/hero-sprites.js` (adds sprites to `DH.AVATAR_SPRITES`).
- **Sources:** the owner's pictures go in `art/heroes/` as `<id>.png` (e.g. `boy_spiky.png`), with the name of the
  head and the job of the body in `art/heroes/heroes.json`.
- **Game side (lead):** a new look version (`v: 4`: head, body, skin, hairColor, main, trim, weapons) drawn by
  `js/ui/avatar.js`; old saved looks map to the nearest new head and body; the creator (single-player and the
  classroom phone) shows only the new choices; the server's `cleanLook` accepts v4. Back view and walking use
  the front picture until back/walk pictures exist.
- **Spike first:** the owner makes 2 heroes; the lead builds the tool and shows head A on body B and head B on
  body A in the game. Only if that looks right does the owner make the rest.

## Left to the builder
Palette size, the exact neck-finding rule, the colour-cluster guesses, file names inside the tool, and where the
preview page lives.
