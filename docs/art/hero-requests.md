# New heroes from Gemini (owner makes them, lead 2026-12-07)

Design: `docs/superpowers/specs/2026-12-07-hero-face-hair-design.md`. Heroes are built from separate pieces:
**face** (a bald base head), **hairstyle** (front over the face + back behind the body) and **body** (clothes,
arms, legs, shoes), so players pick job → face → hairstyle → clothes → colours.

## Walking sheets drawn at the game's pixel size (owner + lead, 2026-12-07) — the new way
The game draws heroes on a **64×64 pixel grid**. A high-detail picture shrunk that far loses its eyes and lines, and
one front picture cannot walk. So every piece is now drawn **as pixel art at the game's size, as a walking sheet**,
in the style of the owner's reference (simple eyes of a few pixels, 1-pixel dark outline, head about a third of
the hero). Everything is our own drawing: the reference is only the style.

**Sheet layout** (template: `art/heroes/template/`, made by `python tools/heroes/make_template.py`)
- 3 × 3 frames of 64×64 → a **192×192** picture (or the same blown up evenly, e.g. 960×960 = 5×5 blocks).
- Columns: **left step · stand · right step**. Rows: **front · back · side facing right**
  (the game mirrors the side row for walking left).
- In every frame: head top on row 8, chin on row 25, neck row 26, body from row 27, **feet on row 58**, body centred
  on columns 31–32. The front stand frame's right fist (viewer's right) is at about (43, 43): weapons go there.
- `sheet_guide.png` = the guide lines on a transparent layer: put it under the drawing, hide it before export.
  `sheet_blank.png` = an empty magenta canvas. `sheet_preview.png` = the guide with Thai labels, for reading.
- Flat magenta background (#FF00FF) or transparent. No purple or pink in the hero (it is cut out with the background).

**Pieces** — one sheet each, all with the same 9 poses so they stack exactly:
1. **Bald base** (`faces/<face>.png`): bald head, face, ears, plain body in simple underwear. Make this first and
   get all 9 frames right: every other piece is drawn on top of it.
2. **Hairstyle** (`hair/<face>_<style>.png`): only the hair, drawn on a layer over the base, then export the hair
   layer alone. Hair behind the head (ponytail, long hair) is drawn too: the tool puts what is below the neck
   behind the body.
3. **Clothes** (`bodies/<id>.png`): only the clothes (and shoes), drawn on a layer over the base; export that layer.

**Best way to keep frames lined up:** draw in a pixel editor with layers (Aseprite, Piskel or Pixilart): the
guide layer, the base layer, then one layer per hairstyle and outfit. Gemini can help with a rough first base
sheet (attach `sheet_preview.png` and the style reference), but clean it in the editor before drawing on it.

**Start small:** one base, one hairstyle, one outfit. The lead makes the game walk with those first, then the
rest are drawn.

## Where pictures go (`art/heroes/`)
- **Faces (bald base):** save as `art/heroes/faces/<face>.png` (e.g. `boy.png`, `girl.png`).
  Add to `"faces"` in `art/heroes/heroes.json`:
  `{"id": "boy", "file": "faces/boy.png", "label": "ชาย", "gender": "m"}`
- **Hairstyles:** save as `art/heroes/hair/<face>_<style>.png` (using `<face>.png` as the Gemini reference image).
  Add to `"hair"` in `art/heroes/heroes.json`:
  `{"id": "boy_spiky", "face": "boy", "file": "hair/boy_spiky.png"}`
- **Bodies (new clothes):** save as `art/heroes/<id>.png` (or `art/heroes/bodies/<id>.png`).
  Add to `"bodies"` in `art/heroes/heroes.json`:
  `{"id": "knight_plate", "file": "bodies/knight_plate.png", "job": "knight"}`
  (`job` = the job whose outfit the body is: `warrior`, `archer`, `mage`, `knight`, `priest` or `casual`).
- Tell the lead when pictures arrive (it runs `python tools/heroes/build_heroes.py --preview`).

## Rules for every picture
- One hero only, **straight front view**, standing straight, arms relaxed and a little away from the body,
  **empty hands**, feet slightly apart.
- **Flat magenta background (#FF00FF)**, no ground shadow, no text, no frame. Size and place as in the size rule above.
- **No purple or pink clothes or hair** (they would be cut out with the background).
- **Important rule for hair pictures:** every hair picture **must** use its bald face picture (`faces/<face>.png`) as the
  reference image and keep the **exact same pose, face, proportions and size**. The tool aligns each hair picture to
  its bald base and keeps only what changed as the hair.
- Make every hero in the **same Gemini chat** so the style, size and pose stay the same.

## Gemini prompt — rough bald base sheet (attach `template/sheet_preview.png` + the style reference)
```
Pixel-art RPG character walking sprite sheet, my own original character in the style of the attached reference
(simple pixel eyes of a few pixels with one white highlight pixel, 1-pixel dark outline, flat colours with 1-2
shading steps, head about one third of the body height). Follow the attached layout exactly: 3 columns (left step,
stand, right step) x 3 rows (facing front, facing back, facing right). Each frame is 64x64 pixels; every pixel is a
clean square block, no anti-aliasing, no blur. Same character, same size and the same feet line in every frame.
Bald smooth head, plain simple underwear, empty hands. Flat solid magenta background (#FF00FF), no guide lines, no
text, no frame.
Character: <description>
```
Hairstyles and clothes are drawn on layers over the cleaned base in the pixel editor (see the walking sheets
section). The `<description>` texts below still describe what each one should look like.

## Detailed `<description>` library (ready to paste into the `<description>` slot)

> Colour rule for `build_heroes.py`: avoid purple, violet, hot pink (keyed out with `#FF00FF`) and pitch black hair
> (mixed with outlines). Use warm chestnut brown `(120, 76, 36)` or golden blonde hair, and vibrant
> non-skin main cloth colours (crimson, forest green, royal blue, cobalt, teal, white/gold).

### 1. Bald base faces — for the base sheet (`art/heroes/faces/<id>.png`)
| file | id / label | ready `<description>` |
| --- | --- | --- |
| `faces/boy.png` | `boy` ("ชาย") | a young boy RPG adventurer with a completely bald smooth scalp (zero hair), warm fair peach skin, big bright navy-blue anime pixel eyes, thin dark eyebrows, cheerful confident little smile, clear visible slender neck, wearing a plain simple bright-red adventurer tunic with a brown belt, grey trousers and dark brown boots |
| `faces/girl.png` | `girl` ("หญิง") | a young girl RPG adventurer with a completely bald smooth scalp (zero hair), warm fair peach skin, large sparkling emerald-green anime pixel eyes with subtle eyelashes, soft gentle smile, clear visible slender neck, wearing a plain simple forest-green tunic with a brown leather vest, dark leggings and brown boots |

### 2. Hairstyles — draw over the base (`art/heroes/hair/<id>.png`)
*(Always ask for long hair falling **behind the shoulders/back** so it layers cleanly behind the body; avoid hair draped in front of the chest or near the hands.)*

| file | face | style | ready `<description>` |
| --- | --- | --- | --- |
| `hair/boy_spiky.png` | `boy` | ผมชี้ | warm chestnut-brown medium short spiky anime adventurer hair, energetic messy spiky bangs slightly above the eyebrows without covering the eyes, neatly framing the ears |
| `hair/boy_short.png` | `boy` | ผมสั้นเรียบ | warm chestnut-brown neat short rounded hair with soft parted fringe on the forehead and short tapered sideburns neatly above the ears |
| `hair/boy_side.png` | `boy` | แสกข้าง | warm chestnut-brown tousled side-parted medium-short hair, soft sweeping diagonal bangs across the forehead leaving both eyes clear, slightly flared tips above the collar |
| `hair/boy_messy.png` | `boy` | ผมยุ่ง/รากไทร | warm chestnut-brown fluffy layered wolf-cut hair, messy wispy bangs above the eyes and short ruffled back tips sitting gently behind the neck and collar |
| `hair/boy_band.png` | `boy` | คาดผม | warm chestnut-brown short spiky hair tied neatly with a crisp red cloth headband across the forehead, loose spiky locks tucked above the ears |
| `hair/girl_ponytail.png` | `girl` | หางม้า | rich warm brown hair with soft parted fringe above the eyes and a long high ponytail tied at the back falling neatly **behind** one shoulder down past the waist, keeping chest and hands completely clear |
| `hair/girl_twintails.png` | `girl` | ทวินเทล | rich warm brown hair with neat straight bangs above the eyebrows and two bouncy long twin-tails falling straight down **behind** the shoulders and away from both arms |
| `hair/girl_bob.png` | `girl` | ผมบ๊อบ | rich warm brown cute chin-length curved bob haircut with gentle wispy bangs above the eyes and smooth rounded ends tucking cleanly around the neck without covering the shoulders |
| `hair/girl_long.png` | `girl` | ผมยาวตรง/ฮิเมะ | rich warm brown silky long straight hime-cut hair with straight forehead bangs, neat cheek-length side locks, and the full long hair flowing down **behind** the back past the waist |
| `hair/girl_braid.png` | `girl` | เปีย | rich warm brown hair with parted wispy bangs and a thick neat single braid hanging down **behind** the back past the waist (never crossing in front of the chest) |
| `hair/girl_bun.png` | `girl` | มวยคู่ | rich warm brown hair with cute wispy bangs above the eyebrows and two neat round space-buns sitting symmetrically high on top of the head |

### 3. Bodies / Jobs — draw over the base (`art/heroes/bodies/<id>.png`)
*(Only the body from neck row down is kept in game; using a bold solid main colour lets players recolour the outfit cleanly in the creator.)*

| file | job | ready `<description>` |
| --- | --- | --- |
| `bodies/warrior_tunic.png` | `warrior` | bold young RPG warrior with simple bald head, wearing a vibrant crimson-red sleeved adventurer tunic with rolled cuffs, wide dark-brown leather waist belt with brass buckle, sturdy charcoal trousers and cuffed brown leather combat boots |
| `bodies/archer_ranger.png` | `archer` | nimble RPG forest archer with simple bald head, wearing an emerald-green hooded ranger tunic (hood folded down on shoulders), dark-brown leather chest strap and bracers, dark olive leggings and tall lace-up brown boots |
| `bodies/mage_robe.png` | `mage` | young fantasy academy mage with simple bald head, wearing a vibrant royal-blue knee-length wizard robe with sky-blue & gold trim along the hem, crisp brown leather satchel belt, dark trousers and pointed brown boots (no purple or pink) |
| `bodies/knight_armor.png` | `knight` | stout chibi RPG paladin knight with simple bald head, wearing bright silver-steel breastplate armor and shoulder pauldrons over a deep cobalt-blue surcoat with gold trim, dark iron greaves and armored steel boots |
| `bodies/priest_vestment.png` | `priest` | gentle RPG shrine priest with simple bald head, wearing crisp ivory-white ceremonial vestments with a bright cyan-blue shoulder stole and gold-trimmed hem, warm brown sash, cream trousers and tidy brown shoes |
| `bodies/casual_student.png` | `casual` | cheerful RPG academy student adventurer with simple bald head, wearing a bright teal-blue vest over a crisp white shirt, neat ochre neckerchief, dark navy shorts/trousers and sturdy brown traveler shoes |

## Current spike heroes (kept until bald bases arrive)
| piece | id | notes |
| --- | --- | --- |
| face + own hair | `boy_spiky` ("ชาย"), `girl_ponytail` ("หญิง") | spike pictures reused as face + fallback hair until `faces/` & `hair/` art arrives |
| bodies | `boy_spiky` (warrior), `girl_ponytail` (archer) | red tunic warrior; green tunic + leather vest archer |

## Weapons from Gemini (owner asked 2026-12-07: today's weapons don't match the new style and aren't in the hand)
Done first: **2 weapons** (`warrior_sword`, `archer_bow`). Remaining 18 match `DH.AVATAR.weapons` in `js/data/avatar-catalog.js`.
- Save as `art/weapons/<job>_<id>.png`, e.g. `art/weapons/warrior_axe.png`.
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
| file | name (TH) | ready `<description>` |
| --- | --- | --- |
| `warrior_sword.png` ✅ | ดาบอัศวิน | a knight's straight steel sword with a gold cross-guard and a brown leather grip |
| `warrior_axe.png` | ขวานศึก | a heavy single-edged steel RPG battle axe with a dark wooden shaft, brass collar and brown leather grip wrap near the bottom |
| `warrior_katana.png` | ดาบคาตานะ | a slender curved silver-steel katana standing upright with a small gold round handguard and a dark teal wrapped hilt |
| `warrior_greatsword.png` | ดาบผลึกโลหิต | a broad crimson-and-steel fantasy greatsword with a glowing ruby crystal set in the gold cross-guard and a long dark leather grip |
| `archer_bow.png` ✅ | ธนูเรเคิร์ฟ | a wooden recurve bow with a light cream bowstring and a leather grip in the middle |
| `archer_elven.png` | ธนูเอลฟ์ทอง | an ornate slender golden elven longbow with graceful curved tips, emerald leaf accent and a clean cream bowstring |
| `archer_crossbow.png` | หน้าไม้เหล็ก | a compact steel-and-oak fantasy crossbow held upright from the bottom handle, sturdy steel bow limbs and a brass trigger guard |
| `archer_darkbow.png` | ธนูเงาอสรพิษ | a sleek charcoal-obsidian and emerald-accented fantasy recurve bow with sharp curved tips and a pale grey bowstring (no purple) |
| `mage_crystal.png` | คทาคริสตัล | a tall polished oak wizard staff topped with a glowing sky-blue diamond crystal cradled in gold prongs |
| `mage_fire.png` | คทาเปลวเพลิง | a dark mahogany mage staff topped with a golden sun-ring holding a bright orange-yellow flame orb |
| `mage_moon.png` | คทาจันทรา | a slender silver wizard staff topped with a glowing pale-cyan crescent moon and golden star ornament (no purple) |
| `mage_grim.png` | คทารูนโบราณ | an ancient twisted dark-wood rune staff topped with a floating emerald rune stone bound by copper rings |
| `knight_lance.png` | หอกทวน & โล่ | a tall steel knight's jousting lance standing straight up with a brass handguard and blue-and-gold pennant ribbon near the tip |
| `knight_royal.png` | ดาบราชวงศ์ | an ornate royal knight's broadsword with gleaming silver blade, sapphire jewel in a winged gold guard, and navy grip |
| `knight_halberd.png` | ง้าว & โล่กลม | a tall steel polearm halberd with crescent axe blade and spear tip on top of a sturdy dark wood shaft |
| `knight_dragon.png` | หอกมังกร | a fierce dragon-knight steel spear with gold dragon-wing crossbar below the spearhead and crimson-wrapped grip |
| `priest_sun.png` | คทาสุริยัน | a tall radiant gold priest staff topped with a glowing warm amber sun emblem and ivory wrapped handle |
| `priest_angel.png` | คทาเทวทูต | a tall pearly silver-white cleric staff topped with twin white angel wings framing a sky-blue gem |
| `priest_mace.png` | ค้อนศักดิ์สิทธิ์ | a noble gold-and-steel flanged cleric mace with a glowing warm cream orb core and brown leather grip |
| `priest_lantern.png` | ตะเกียงแสง | a golden ceremonial shepherd staff with a curved hook on top holding a small glowing warm yellow lantern |

The tool (`build_heroes.py`, done 2026-12-07) keys out the background, finds the grip (under the cross-guard, else
the middle), tilts the weapon at full size, scales it and puts the grip on the new heroes' right fist
(`HAND`). Per-weapon fixes go in `art/weapons/weapons.json`: `{"warrior_sword": {"angle": -40, "length": 28, "grip": 0.82}}`.
A v4 hero uses `hero_weapon_<job>_<id>` when it exists, else the old weapon.
