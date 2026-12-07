# ตัวละครแบบใหม่: วาดเองเป็น pixel art แผ่นเดิน (เจ้าของโปรเจกต์วาด, lead เขียน 2026-12-07)

ตัวละครประกอบจากชิ้นแยกกัน: **ตัวเปล่าหัวโล้น** (หน้า หู ตัว) → **ทรงผม** → **ชุด** → สี
ผู้เล่นเลือก อาชีพ → หน้า → ทรงผม → ชุด → สี ในหน้าสร้างตัวละคร
(ที่มาของแบบ: `docs/superpowers/specs/2026-12-07-hero-face-hair-design.md`)

## ทำไมต้องวาดเป็นแผ่นเดินขนาดจริง
- ในเกม ตัวละครวาดบนตาราง **64×64 ช่อง** ต่อเฟรม รูปละเอียดสูงพอย่อลงมาขนาดนี้ ตาและเส้นจะเละ
- รูปหน้าตรงรูปเดียวทำท่าเดินไม่ได้
- เลยวาด **เป็น pixel art ขนาดเท่าในเกมเลย และเป็นแผ่นเดิน** ตามสไตล์รูป ref (ตาเป็นก้อนสีไม่กี่ช่อง เส้นขอบเข้ม 1 ช่อง หัวราว 1 ใน 3 ของตัว)
- ทุกตัววาดเองทั้งหมด รูป ref ใช้ดูแค่สไตล์ ห้ามลอกตัวละครในรูป

## วิธีแบบ Stardew: เดินแค่ตัวเปล่า ชิ้นอื่นขยับตาม
ดูจากไฟล์ของ Stardew ที่ส่งมา (ดูแค่วิธี ห้ามเอารูปของเขามาใช้หรือลอกลาย):
- **ตัวเปล่าเท่านั้นที่วาดครบทุกเฟรม** (ตัว แขน ขา กางเกงพื้นฐาน รองเท้า)
- **ผมกับเสื้อวาดแค่ 4 รูปในท่ายืน** (หน้า / หลัง / ขวา / ซ้าย) เกมเลื่อนขึ้นลงตามหัวและไหล่ของตัวเปล่าในแต่ละเฟรมให้เอง
  (เครื่องมือหาระยะเลื่อนจากตัวเปล่าเอง ไม่ต้องตั้งค่า)
- **แขนเสื้ออยู่บนตัวเปล่า:** ตัวเปล่าใส่เสื้อยืดสีขาว (มีแขนเสื้อสั้น) เกมจะเปลี่ยนสีขาวนี้เป็นสีเสื้อที่ใส่อยู่ให้เอง
  (แขนแกว่งตอนเดิน แขนเสื้อจึงต้องอยู่กับแขน ไม่อยู่ในรูปเสื้อ)
- สีผิว สีผม และสีเสื้อ ผู้เล่นเลือกเอง เกมสลับสีให้ (แบบตารางสีของ Stardew)

## ตัวเปล่าชายตัวแรก: `art/heroes/sheets/boy_base.png` (จาก Gemini, lead เก็บงานแล้ว: อ่านทีละก้อน pixel,
ล้างสีม่วงที่ขอบ, ทุกเฟรมสูงเท่ากัน) ใช้เป็นมาตรฐานของขนาดทุกชิ้น
**ยังต้องแก้:** แผ่นนี้มีแค่ 3 แถว และเดินหน้า / เดินหลังยังเดินเฉียง ต้องวาดใหม่ตาม template 3 × 4 (เดินตรง + แถวหันซ้าย)

## Template (อยู่ที่ `art/heroes/template/` สร้างด้วย `python tools/heroes/make_template.py`)
**1) แผ่นตัวเปล่า** 3 × 4 เฟรม เฟรมละ 64×64 → รูป **192×256**
- คอลัมน์: **ก้าวเท้าซ้าย · ยืน · ก้าวเท้าขวา**
- แถว: **หันหน้า · หันหลัง · หันขวา · หันซ้าย** (แถวซ้ายวาดเอง ไม่ใช่พลิกภาพ ผมแสกข้างหรือของที่อยู่ข้างเดียวจะได้ไม่สลับข้าง)
- **เดินหน้า / เดินหลัง ต้องเดินตรงเข้าหากล้อง / ออกจากกล้อง:** ตัวตั้งตรงไม่เอียง ขาสลับกันก้าว (ขาที่ก้าวยาวลงมา 1–2 ช่อง)
  แขนแกว่งสวนกับขา หัวยุบลง 1 ช่องในเฟรมก้าว ห้ามเดินเฉียง
- `sheet_guide.png` = เส้นไกด์บนพื้นใส · `sheet_blank.png` = ผ้าใบเปล่าสีม่วงแดง

**2) แถบผม / เสื้อ** 4 เฟรม ท่ายืน → รูป **256×64**
- เรียง: **หันหน้า · หันหลัง · หันขวา · หันซ้าย**
- `piece_guide.png` = เส้นไกด์บนพื้นใส · `piece_blank.png` = ผ้าใบเปล่าสีม่วงแดง

**ทั้งสองแบบ**
- จะขยายเท่ากันทุกช่องก็ได้ เช่น 960×1280 = 1 ช่องเป็นก้อน 5×5
- ทุกเฟรม (วัดจากตัวเปล่าชายตัวแรก `art/heroes/sheets/boy_base.png`): ตัวสูง 41 ช่อง หัวเริ่มแถว 18, คางแถว 36,
  เสื้อเริ่มแถว 37, **เท้าแตะแถว 58**, หัวอยู่กึ่งกลาง (คอลัมน์ 22–41)
- ท่ายืนหันหน้า กำมือขวา (ฝั่งขวาของภาพ) อยู่ราวตำแหน่ง (41, 47) อาวุธจะถือตรงนี้
- เส้นไกด์ใช้เป็น layer ล่างสุด แล้ว **ซ่อนก่อน export**
- `sheet_preview.png` = รูปอธิบายทั้งสองแบบ มีป้ายภาษาไทย (ไว้ดู ไม่ใช่ไว้วาดทับ)
- พื้นหลังสีม่วงแดงเรียบ (#FF00FF) หรือพื้นใส
- **ห้ามมีสีม่วงหรือชมพูในตัวละคร** เพราะจะโดนตัดทิ้งไปพร้อมพื้นหลัง

## ชิ้นที่ต้องวาด
1. **ตัวเปล่าหัวโล้น** (`faces/<หน้า>.png` เช่น `faces/boy.png`) แผ่น 3×4:
   หัวโล้น หน้า หู ตัว แขน เสื้อยืดสีขาว ขา กางเกงเรียบๆ รองเท้า
   **ทำชิ้นนี้ก่อนและให้ครบทั้ง 12 เฟรม** เพราะชิ้นอื่นทั้งหมดวาดทับชิ้นนี้
2. **ทรงผม** (`hair/<หน้า>_<ทรง>.png` เช่น `hair/boy_spiky.png`) แถบ 4 รูป:
   วาดเฉพาะผมใน layer ทับท่ายืนของตัวเปล่า แล้ว export เฉพาะ layer ผม
   ผมด้านหลัง (หางม้า ผมยาว) วาดด้วย ส่วนที่ต่ำกว่าคอ เครื่องมือจะเอาไปไว้หลังตัวให้เอง
3. **เสื้อ** (`bodies/<ชื่อ>.png` เช่น `bodies/warrior_tunic.png`) แถบ 4 รูป:
   วาดเฉพาะลำตัวของเสื้อ (ไม่ต้องวาดแขน) ทับท่ายืนของตัวเปล่า แล้ว export layer นั้น
   - ชุดที่คลุมขา เช่น เสื้อคลุมยาวของนักเวทหรือกระโปรง ขาขยับตอนเดิน จึงต้องวาด **แผ่น 3×4 เต็ม** เหมือนตัวเปล่า

**วิธีให้ทุกเฟรมตรงกัน:** วาดในโปรแกรม pixel ที่มี layer (Aseprite, Piskel หรือ Pixilart)
เรียง layer: ไกด์ → ตัวเปล่า → ผมแต่ละทรง / เสื้อแต่ละแบบ ทรงละ 1 layer
จะให้ Gemini ช่วยร่างตัวเปล่ารอบแรกก็ได้ (แนบ `sheet_preview.png` กับรูป ref) แต่ต้องเก็บงานในโปรแกรมก่อนวาดชิ้นอื่นทับ

**เริ่มเล็กๆ ก่อน:** ตัวเปล่า 1 ตัว ผม 1 ทรง เสื้อ 1 แบบ ส่งมาให้ lead ทำให้เดินในเกมได้ก่อน แล้วค่อยวาดที่เหลือ

## เซฟไฟล์ไว้ไหน และเพิ่มชื่อใน `art/heroes/heroes.json`
- **ตัวเปล่า:** `art/heroes/faces/<หน้า>.png` → เพิ่มในรายการ `"faces"`:
  `{"id": "boy", "file": "faces/boy.png", "label": "ชาย", "gender": "m"}`
- **ทรงผม:** `art/heroes/hair/<หน้า>_<ทรง>.png` → เพิ่มในรายการ `"hair"`:
  `{"id": "boy_spiky", "face": "boy", "file": "hair/boy_spiky.png"}`
- **เสื้อ / ชุด:** `art/heroes/bodies/<ชื่อ>.png` → เพิ่มในรายการ `"bodies"`:
  `{"id": "knight_plate", "file": "bodies/knight_plate.png", "job": "knight"}`
  (`job` = อาชีพของชุดนี้: `warrior`, `archer`, `mage`, `knight`, `priest` หรือ `""` ถ้าเป็นชุดทั่วไป;
  ใส่ `"gender": "m"` หรือ `"f"` ถ้าเป็นชุดของเพศเดียว เช่นชุดนักเรียน)
- รูปมาแล้วบอก lead (lead จะรัน `python tools/heroes/build_heroes.py --preview`)
- หมายเหตุ: ตอนนี้เครื่องมือยังอ่านไฟล์แบบแผ่นเดินไม่ได้ lead จะทำตอนรูปชุดแรกมาถึง

## Prompt ให้ Gemini ร่างตัวเปล่า (แนบ `template/sheet_preview.png` กับรูป ref)
```
Pixel-art RPG character walking sprite sheet, my own original character in the style of the attached reference
(simple pixel eyes of a few pixels with one white highlight pixel, 1-pixel dark outline, flat colours with 1-2
shading steps, head about one third of the body height). Follow the attached layout exactly: 3 columns (left step,
stand, right step) x 4 rows (facing front, facing back, facing right, facing left). The front and back rows walk
straight toward / away from the viewer: body upright and square, legs alternate, arms swing opposite the legs,
head 1 pixel lower in the step frames, no diagonal or turned poses. The left row is drawn facing left, not a
mirror of the right row. Each frame is 64x64 pixels; every pixel is a
clean square block, no anti-aliasing, no blur. Same character, same size and the same feet line in every frame.
Bald smooth head, plain white undershirt, plain trousers and simple shoes, empty hands. Flat solid magenta background (#FF00FF), no guide lines, no
text, no frame.
Character: <description>
```
ทรงผมกับชุดวาดเป็น layer ทับตัวเปล่าในโปรแกรมวาด ข้อความ `<description>` ด้านล่างใช้บอกหน้าตาของแต่ละแบบ
(จะเอาไปใส่ prompt ให้ Gemini ช่วยร่างก็ได้)

## คลังคำบรรยาย `<description>` (ก๊อปไปใส่ช่อง `<description>` ได้เลย)

> เรื่องสี: เลี่ยงม่วง ม่วงอมน้ำเงิน และชมพูสด (โดนตัดไปพร้อมพื้นหลัง #FF00FF) และผมดำสนิท (จะปนกับเส้นขอบ)
> ผมใช้น้ำตาลเกาลัด `(120, 76, 36)` หรือบลอนด์ทอง ชุดใช้สีสดที่ไม่ใช่สีผิว (แดงเข้ม เขียวป่า น้ำเงิน ฟ้าเข้ม เขียวอมฟ้า ขาว/ทอง)
> ผู้เล่นเปลี่ยนสีผม สีผิว และสีเสื้อเองได้ในเกม สีในรูปจึงเป็นแค่สีตั้งต้น

### 1. ตัวเปล่า (`art/heroes/faces/<id>.png`)
| ไฟล์ | id / ชื่อในเกม | `<description>` พร้อมใช้ |
| --- | --- | --- |
| `faces/boy.png` | `boy` ("ชาย") | a young boy RPG adventurer with a completely bald smooth scalp (zero hair), warm fair peach skin, big bright navy-blue anime pixel eyes, thin dark eyebrows, cheerful confident little smile, clear visible slender neck, wearing a plain white undershirt, plain trousers and simple shoes |
| `faces/girl.png` | `girl` ("หญิง") | a young girl RPG adventurer with a completely bald smooth scalp (zero hair), warm fair peach skin, large sparkling emerald-green anime pixel eyes with subtle eyelashes, soft gentle smile, clear visible slender neck, wearing a plain white undershirt, plain trousers and simple shoes |

### 2. ทรงผม — วาดทับตัวเปล่า (`art/heroes/hair/<id>.png`)
*(ผมยาวให้ไปอยู่ **หลังไหล่หรือหลังตัว** จะได้ซ้อนหลังตัวได้สวย อย่าให้ผมพาดหน้าอกหรือใกล้มือ)*

| ไฟล์ | หน้า | ทรง | `<description>` พร้อมใช้ |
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

### 3. ชุดตามอาชีพ — วาดทับตัวเปล่า (`art/heroes/bodies/<id>.png`)
*(เกมใช้แค่ส่วนตั้งแต่คอลงมา ชุดที่มีสีหลักสีเดียวชัดๆ ผู้เล่นจะเปลี่ยนสีได้สวย)*

| ไฟล์ | อาชีพ | `<description>` พร้อมใช้ |
| --- | --- | --- |
| `bodies/warrior_tunic.png` | `warrior` | bold young RPG warrior with simple bald head, wearing a vibrant crimson-red sleeved adventurer tunic with rolled cuffs, wide dark-brown leather waist belt with brass buckle, sturdy charcoal trousers and cuffed brown leather combat boots |
| `bodies/archer_ranger.png` | `archer` | nimble RPG forest archer with simple bald head, wearing an emerald-green hooded ranger tunic (hood folded down on shoulders), dark-brown leather chest strap and bracers, dark olive leggings and tall lace-up brown boots |
| `bodies/mage_robe.png` | `mage` | young fantasy academy mage with simple bald head, wearing a vibrant royal-blue knee-length wizard robe with sky-blue & gold trim along the hem, crisp brown leather satchel belt, dark trousers and pointed brown boots (no purple or pink) |
| `bodies/knight_armor.png` | `knight` | stout chibi RPG paladin knight with simple bald head, wearing bright silver-steel breastplate armor and shoulder pauldrons over a deep cobalt-blue surcoat with gold trim, dark iron greaves and armored steel boots |
| `bodies/priest_vestment.png` | `priest` | gentle RPG shrine priest with simple bald head, wearing crisp ivory-white ceremonial vestments with a bright cyan-blue shoulder stole and gold-trimmed hem, warm brown sash, cream trousers and tidy brown shoes |
| `bodies/casual_student.png` | `casual` | cheerful RPG academy student adventurer with simple bald head, wearing a bright teal-blue vest over a crisp white shirt, neat ochre neckerchief, dark navy shorts/trousers and sturdy brown traveler shoes |

## ตัวละครที่มีในเกมตอนนี้ (จากรูปละเอียดสูงชุดเก่า ใช้ไปก่อนจนกว่าแผ่นเดินจะมา)
- หน้า: `boy` (ชาย), `girl` (หญิง)
- ทรงผม: ชาย 5 ทรง, หญิง 6 ทรง
- ชุด: 5 ชุดตามอาชีพ, ชุดนักเรียนชาย, ชุดนักเรียนหญิง

## อาวุธ (จาก Gemini เหมือนเดิม)
ทำแล้ว **2 ชิ้น** (`warrior_sword`, `archer_bow`) ที่เหลือ 18 ชิ้นตรงกับ `DH.AVATAR.weapons` ใน `js/data/avatar-catalog.js`
- เซฟเป็น `art/weapons/<อาชีพ>_<ชื่อ>.png` เช่น `art/weapons/warrior_axe.png`
- อาวุธ 1 ชิ้นต่อรูป **ตั้งตรง** (ปลายอยู่บน ด้ามอยู่ล่าง ธนูตั้งขึ้นโดยมีด้ามจับอยู่ตรงกลาง) มุมด้านข้าง ไม่มีมือ
  พื้นหลังม่วงแดงเรียบ (#FF00FF) ไม่มีเงา ไม่มีตัวหนังสือ ห้ามมีส่วนสีม่วงหรือชมพู
- เครื่องมือตัดพื้นหลัง หาด้ามจับ (ใต้กระบัง ถ้าไม่มีก็ตรงกลาง) เอียงอาวุธ ย่อ แล้ววางด้ามไว้ที่กำมือขวาของตัวละคร
  ปรับทีละชิ้นได้ใน `art/weapons/weapons.json` เช่น `{"warrior_sword": {"angle": -40, "length": 28, "grip": 0.82}}`

Prompt:
```
Pixel-art game weapon, same style as the characters before: clean dark outline, simple soft shading, limited
colours. One weapon only, standing straight up (tip at the top, handle at the bottom), side view, centred,
filling about 80% of the picture height. No hand, no character. Flat solid magenta background (#FF00FF),
no shadow, no text, no frame.
Weapon: <description>
```
| ไฟล์ | ชื่อไทย | `<description>` พร้อมใช้ |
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
