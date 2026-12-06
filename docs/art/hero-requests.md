# New heroes from Gemini (owner makes them, lead 2026-12-07)

Design: `docs/superpowers/specs/2026-12-07-hero-redesign-design.md`. One picture = one whole hero. The tool
`tools/heroes/build_heroes.py` cuts it into a **head** (face + hair) and a **body** (clothes, arms, legs, shoes),
so any head can go on any body in the game.

## Where pictures go
1. Save the picture as `art/heroes/<id>.png` (id = short English name, e.g. `boy_spiky`).
2. Add a line to `art/heroes/heroes.json`: `{"id": "boy_spiky", "file": "boy_spiky.png", "job": "warrior"}`
   (`job` = the job whose outfit the body is: warrior, archer, mage, knight, priest or casual).
3. Tell the lead (it runs `python tools/heroes/build_heroes.py --preview`).

## Rules for every picture
- One hero only, **straight front view**, standing straight, arms relaxed and a little away from the body,
  **empty hands**, feet slightly apart.
- **Flat magenta background (#FF00FF)**, no ground shadow, no text, no frame. The hero fills about 80% of the height.
- **No purple or pink clothes or hair** (they would be cut out with the background).
- Make every hero in the **same Gemini chat** so the style, size and pose stay the same.

## Prompt (first hero; change the last line)
```
Pixel-art game character, full body, straight front view facing the viewer, standing straight, arms relaxed and
slightly away from the body, empty hands, feet slightly apart. Chibi fantasy RPG style, about 2.5 heads tall,
clean dark outline, simple soft shading, limited colours. One character only, centred, filling about 80% of the
picture height. Flat solid magenta background (#FF00FF), no ground shadow, no text, no frame.
Character: <description>
```
Next heroes: `Same style, same size, same pose and same magenta background as the previous character.
Character: <description>`

## Spike heroes (made 2026-12-07)
| id | head | body (job) |
| --- | --- | --- |
| `boy_spiky` | short spiky brown hair | red tunic, belt, grey trousers, boots (warrior) |
| `girl_ponytail` | long blonde ponytail | green tunic, leather vest, leggings, boots (archer) |

## Weapons from Gemini (owner asked 2026-12-07: today's weapons don't match the new style and aren't in the hand)
Spike first: **2 weapons** (`warrior_sword`, `archer_bow`). If they look right in the hand, the other 18 follow
(list: `DH.AVATAR.weapons` in `js/data/avatar-catalog.js`).
- Save as `art/weapons/<job>_<id>.png`, e.g. `art/weapons/warrior_sword.png`.
- Make them in the **same Gemini chat as the heroes**, so the style matches.
- One weapon, **standing straight up** (tip on top, handle at the bottom; a bow stands up with its grip in the
  middle), side view, no hand, flat magenta background (#FF00FF), no shadow, no text. No purple or pink parts.

Prompt:
```
Pixel-art game weapon, same style as the characters before: clean dark outline, simple soft shading, limited
colours. One weapon only, standing straight up (tip at the top, handle at the bottom), side view, centred,
filling about 80% of the picture height. No hand, no character. Flat solid magenta background (#FF00FF),
no shadow, no text, no frame.
Weapon: <description>
```
| file | description |
| --- | --- |
| `warrior_sword.png` | a knight's straight steel sword with a gold cross-guard and a brown leather grip |
| `archer_bow.png` | a wooden recurve bow with a light string and a leather grip in the middle |

The tool (`build_heroes.py`, done 2026-12-07) keys out the background, finds the grip (under the cross-guard, else
the middle), tilts the weapon at full size, scales it and puts the grip on the new heroes' right fist
(`HAND`). Per-weapon fixes go in `art/weapons/weapons.json`: `{"warrior_sword": {"angle": -40, "length": 28, "grip": 0.82}}`.
A v4 hero uses `hero_weapon_<job>_<id>` when it exists, else the old weapon.
