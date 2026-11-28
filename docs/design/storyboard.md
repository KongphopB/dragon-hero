# Storyboard & In-World Question Pass — *Dragon Hero: FBD Quest*

> Design document for **T3** (no code changes). Covers all 5 stages, all 36 bank questions in `js/data/questions.js`, proposed edits to `js/data/story.js`, and the mistake-code transfer table for mastery verification (T9/T10).
> All player-facing strings are **Thai**; physics numbers, angles, surfaces, and answer keys are preserved unchanged.

---

## 1. Stage-by-Stage Storyboard & Question Pass (36 Bank Questions)

*Convention: `New t` is `—` when the current `t` in `js/data/questions.js` already clearly shows the monster causing the situation. `win` / `lose` lines are ≤ 1 Thai line shown after answers lock (in Classroom, `<name>` or class-level phrasing works directly).*

### Stage 1 — บทที่ 1: ทุ่งเมือกของราชาสไลม์ (`slime`)
**Opener:**
- ทุ่งหญ้านอกเมืองกลายเป็นทะเลเมือกลื่น ชาวบ้านกระต่ายล้มกลิ้งกันทั้งหมู่บ้าน
- ราชาสไลม์นอนแผ่ทับเศษลูกแก้วชิ้นแรกอยู่กลางทุ่ง พร้อมกองทัพลูกสไลม์ที่ห้อยซุ่มอยู่ตามกิ่งไม้
- ฮูกี้กระซิบ: *"เปิดตาเวทมองแรงให้ชัด! พื้นเมือกลื่นไม่มี f แต่หญ้ากับดินมี — พร้อมลุย!"*

| `id` | What monster does | FBD subject | `win` (right FBD) | `lose` (wrong FBD) | New `t` (only if updated) |
| --- | --- | --- | --- | --- | --- |
| `s1_flat_rest` | Mini-slime crouches on grass ready to pounce | ลูกสไลม์ | อ่านจังหวะออก! ฟันสกัดก่อนลูกสไลม์กระโดดใส่ | โดนลูกสไลม์พุ่งชนหน้าเปียกเมือกเต็มๆ! | — |
| `s1_hang_1` | Mini-slime dangles overhead on a vertical goo thread | ลูกสไลม์ | เงยหน้าทัน! ยกอาวุธกันลูกสไลม์ที่ร่วงลงมาพอดี | โป๊ก! ลูกสไลม์หล่นแหมะลงกลางหัวเต็มเปา | — |
| `s1_flat_pull_smooth` | King Slime floods path with slick goo; hero yanks a mini-slime right before it merges | ลูกสไลม์ | ลากหลุดจากแอ่งเมือกได้ไว ก่อนราชาสไลม์จะกลืนคืน! | ลื่นพรืด! สะดุดเมือกกลิ้งไปชนราชาสไลม์เต็มแรง | ราชาสไลม์พ่นเมือกท่วมทางจนพื้นลื่นมาก (ไม่คิดแรงเสียดทาน) คุณรีบคล้องเชือกลากลูกสไลม์มวล 5 kg ไปทางขวาด้วยแรง F ในแนวราบให้เคลื่อนที่ด้วยความเร็วคงตัว ก่อนมันจะไหลกลับไปรวมร่าง! |
| `s1_flat_push_left` | King Slime sits blocking path on rough grass; hero shoves left | ราชาสไลม์ | มองเห็นแรงเสียดทานชัด! จี้จุดจนราชาสไลม์สะดุ้งถอย | ผลักไม่เขยื้อน แถมโดนราชาสไลม์เด้งพุงกระแทกปลิว! | — |
| `s1_hang_wall_push` | Mini-slime swings toward hero on angled goo thread (`60°` UL); hero holds it back right | ลูกสไลม์ | ดึงตรึงกลางอากาศได้เป๊ะ แล้วซัดสวนกลับเต็มแรง! | เชือกเมือกดีดกลับ! โดนลูกสไลม์เหวี่ยงฟาดเต็มแก้ม | ลูกสไลม์โหนเส้นเมือกที่ติดกิ่งไม้ (เฉียงขึ้นซ้าย 60° จากแนวราบ) เหวี่ยงพุ่งใส่คุณ คุณใช้แส้ดึงมันไปทางขวาด้วยแรง F ในแนวราบจนมันค้างนิ่ง |
| `s1_hang_2_horiz` | King Slime strings a mini-slime ambush across the village gate on 2 ropes (`30°` UL, `0°` R) | ลูกสไลม์ | อ่านแนวเชือกขาด! ตัดกับดักสไลม์หน้าประตูหมู่บ้านได้ฉับไว | วิ่งชนกับดักเมือก! ตัวพันเชือกหนึบขยับไม่ออก | ราชาสไลม์ขึงกับดักดักทางเข้าหมู่บ้านไว้ด้วยลูกสไลม์มวล 5 kg ห้อยด้วยเชือก 2 เส้น เชือก 1 ผูกกิ่งไม้เฉียงขึ้นซ้าย 30° จากแนวราบ เชือก 2 ผูกรั้วทางขวาในแนวราบ |
| `s1_flat_pull_right_f` | King Slime tries to re-absorb a KO'd mini-slime; hero drags it right on rough dirt | ลูกสไลม์ | ลากลูกสไลม์พ้นระยะดูดของบอสได้ทัน ตัดกำลังราชาสไลม์สำเร็จ! | ลากผิดจังหวะ ราชาสไลม์ฉวยโอกาสกระโจนทับใส่! | ราชาสไลม์กำลังจะดูดลูกสไลม์ที่สลบกลับไปฟื้นพลัง! คุณรีบลากมันหนีไปทางขวาด้วยแรง F ในแนวราบ ให้เคลื่อนที่ด้วยความเร็วคงตัวบนถนนดินขรุขระ |
| `s1_hang_2_sym` | Soldier slime (`10 kg`) hangs on symmetric `45°`/`135°` goo threads ready to drop | สไลม์ทหาร | มองแรงตึงทั้งสองเส้นทะลุปรุโปร่ง! สวนกลับจนสไลม์ทหารปลิว | แหม่ะ! สไลม์ทหารทิ้งตัวลงมาทับแบนติดพื้นหญ้า | — |

---

### Stage 2 — บทที่ 2: ป่ากับดักของราชาก๊อบลิน (`goblin`)
**Opener:**
- ป่าสนยามอัสดงเต็มไปด้วยเชือกกับดักและเนินดินราดน้ำมัน กรงขังชาวบ้านกระรอกห้อยแกว่งอยู่บนยอดไม้
- ราชาก๊อบลินหัวเราะก้องจากชิงช้าเหนือหัว พลางชูเศษลูกแก้วชิ้นที่ 2 เยาะเย้ยทั้งคณะ
- ฮูกี้เตือน: *"เชือกดึงตามแนวเชือกเสมอ และบนทางลาด แรง N ตั้งฉากกับผิวลาด อย่าเผลอชี้ตรงขึ้นฟ้าล่ะ!"*

| `id` | What monster does | FBD subject | `win` (right FBD) | `lose` (wrong FBD) | New `t` (only if updated) |
| --- | --- | --- | --- | --- | --- |
| `s2_rope_60_30` | Goblin King taunts from a 2-rope trap swing (`60°` R, `30°` L) | ราชาก๊อบลิน | อ่านแนวเชือกเป๊ะ! ซัดชิงช้าจนราชาก๊อบลินเสียหลักเกือบตก | มัวแต่มองงง โดนราชาก๊อบลินแกว่งชิงช้าถีบหน้าหงาย! | — |
| `s2_rope_37_53` | Goblin archer dangles on `37°` R / `53°` L ropes aiming down | ก๊อบลินพลธนู | หลบลูกธนูแล้วสวนกลับแม่นยำ ก๊อบลินพลธนูร่วงตุ้บ! | ฉึก! โดนก๊อบลินบนเชือกยิงลูกธนูไม้ปักหมวกดังเป๊าะ | — |
| `s2_rope_vert_wall` | Goblin King hoists villager cage on `30°` UR rope + horizontal left tie | กรงชาวบ้าน | เห็นแรงตึงชัด! ฟันเชือกถูกจังหวะช่วยกรงชาวบ้านลงปลอดภัย | ตัดพลาด! กรงแกว่งเฉียด แถมโดนก๊อบลินปาหินใส่หัว | ราชาก๊อบลินแขวนกรงขังชาวบ้านไว้เหนือหลุมกับดัก ด้วยเชือก 1 เฉียงขึ้นขวา 30° จากแนวราบ และเชือก 2 รั้งไว้กับต้นไม้ทางซ้ายในแนวราบ ต้องมองแรงให้ออกก่อนช่วย! |
| `s2_flat_angled_pull` | Goblin hauls stolen treasure chest (`10 kg`) at `37°` UR on rough dirt | หีบสมบัติ | สกัดก๊อบลินทันควัน! แย่งหีบสมบัติคืนมาได้สำเร็จ | ก๊อบลินลากหีบหนีไปพร้อมหันมาแลบลิ้นเยาะเย้ย! | — |
| `s2_flat_angled_push` | Goblin crouches to lunge; hero shoves it right at `-30°` on rough forest floor | ก๊อบลิน | กดดันตรงจังหวะ! ดันก๊อบลินกระเด็นถอยไปติดโคนไม้ | ก๊อบลินมุดหลบใต้โล่แล้วเคาะหน้าแข้งดังป๊อก! | ก๊อบลินหมอบตั้งท่าจะพุ่งแทง คุณรีบใช้โล่ดันมันด้วยแรง F เฉียงลงไปทางขวา 30° ใต้แนวระดับ ดันมันไถลไปทางขวาด้วยความเร็วคงตัวบนพื้นดินป่าฝืด |
| `s2_inc_30_smooth_rope` | Goblin holds `6 kg` boulder on oiled `30°` ramp ready to cut rope | หินกลม | อ่านทิศ N กับทางลาดออก! กระโดดหลบหินกลิ้งแล้วตีสวนก๊อบลิน | โครม! หินกลิ้งลงเนินน้ำมันมาทับกลิ้งเป็นลูกขนุน | — |
| `s2_inc_37_friction_rest` | Goblin scout (`5 kg`) ambushes from `37°` rough dirt slope | ก๊อบลินสอดแนม | จับไต๋จุดซุ่มได้! พุ่งสกัดก๊อบลินสอดแนมจนลื่นตกเนิน | โดนก๊อบลินบนเนินกระโดดขี่คอจนมึนตึ้บ! | — |
| `s2_inc_45_rope_15` | Goblin holds `20 N` spiked ball on oiled `45°` ramp (`15°` above ramp) | ลูกตุ้มหนาม | คำนวณมุม 60° เป๊ะ! ปัดลูกตุ้มหนามกระเด็นกลับใส่ค่ายก๊อบลิน | โอ๊ย! ลูกตุ้มหนามกลิ้งลงแผ่นไม้น้ำมันมาสะกิดก้นเต็มๆ | — |

---

### Stage 3 — บทที่ 3: ลาดน้ำแข็งของเฟนริล (`fenrir`)
**Opener:**
- ลมหายใจเยือกแข็งของหมาป่ายักษ์เฟนริลแช่แข็งลาดป่าเห็ดเรืองแสงจนลื่นราวกระจก
- เศษลูกแก้วชิ้นที่ 3 ที่ติดอยู่บนปลอกคอทำให้ผู้พิทักษ์ป่าคลุ้มคลั่ง พ่นลูกบอลน้ำแข็งและหิมะถล่มใส่ไม่ยั้ง
- ฮูกี้ตะโกนฝ่าพายุหิมะ: *"จำให้แม่น! ของที่พิงกันจะออกแรง P ดันกันคนละทิศ และพื้นเอียงฝืด f ชี้สวนทิศเคลื่อนที่เสมอ!"*

| `id` | What monster does | FBD subject | `win` (right FBD) | `lose` (wrong FBD) | New `t` (only if updated) |
| --- | --- | --- | --- | --- | --- |
| `s3_inc_30_horiz_push` | Fenrir freezes `30°` slope; wolf cub slides down; hero braces horizontally right | ลูกหมาป่า | ยันโล่รับแรงเป๊ะ! หยุดลูกหมาป่าแล้วซัดปลอกคอเฟนริล | ลื่นบนน้ำแข็ง! โดนลูกหมาป่าพุ่งชนไถลตกเนินทั้งคู่ | — |
| `s3_inc_53_pull_down` | Fenrir snared in vines; hero hauls it down `53°` rough mossy slope | เฟนริล | ดึงเฟนริลลงจากจุดได้เปรียบได้สำเร็จ เปิดช่องโจมตี! | เฟนริลสะบัดเถาวัลย์หลุดแล้วตะปบสวนเข้าเต็มสีข้าง! | — |
| `s3_inc_37_pull_up_f` | Fenrir chases wounded ally on sled; hero drags sled up `37°` mossy slope | เลื่อน | อ่านแรงเสียดทานลงเนินออก! ลากเพื่อนหนีพ้นคมเขี้ยวเฟนริลหวุดหวิด | ลากผิดจังหวะ เลื่อนไถลถอยหลังจนโดนเฟนริลพ่นไอเย็นใส่แข็งเป๊ก! | — |
| `s3_ws_30_vert` | Fenrir blasts ice balls A (`2 kg`) & B (`3 kg`) wedged on `30°` ice slope against vertical wall | ลูกบอลน้ำแข็ง A & B | มองแรงสัมผัส P ทะลุ! ฟันจุดเชื่อมจนลูกบอลน้ำแข็งแตกกระจาย | ลูกบอลน้ำแข็งแตกใส่เต็มหน้า เย็นจนฟันกระทบกันกึกๆ! | — |
| `s3_ws_30_perp` | Fenrir conjures perpendicular ice wall holding ice balls A & B (`3 kg`) on `30°` slope | ลูกบอลน้ำแข็ง A & B | จับทางแรงกำแพง R ที่มุม 30° ได้เป๊ะ! ทลายกำแพงน้ำแข็งกระจุย | โดนกำแพงน้ำแข็งของเฟนริลขังแล้วซัดลมหนาวอัดเต็มๆ! | — |
| `s3_ws_37_sw` | Fenrir howls to unleash giant snowballs A & B (`10 kg`) on `37°` ice slope | ก้อนหิมะ A & B | หาจุดสมดุลของก้อนล่าง A เจอ! สะกิดพังหิมะถล่มใส่เฟนริลแทน | ตูม! โดนก้อนหิมะยักษ์กลิ้งทับกลายเป็นตุ๊กตาหิมะทั้งตัว | — |

---

### Stage 4 — บทที่ 4: ป้อมเครื่องจักรของจอมทัพออร์ค (`orc`)
**Opener:**
- กลางทุ่งเถ้าถ่านตั้งตระหง่านด้วยป้อมเหล็กของจอมทัพออร์ค เต็มไปด้วยเครื่องยิงหิน ลูกตุ้มโซ่ และถังดินปืน
- จอมทัพออร์คคำรามลั่น: *"เครื่องจักรข้าแข็งแกร่งทุกทิศทาง!"* พร้อมสั่งกองทัพเตรียมยิงถล่ม
- ฮูกี้ชี้จุดอ่อน: *"แตกแรงเป็น cos (ชิดมุม) กับ sin (ห่างมุม) แล้วจะเห็นจุดอ่อนของเครื่องจักรทุกชิ้น!"*

| `id` | What monster does | FBD subject | `win` (right FBD) | `lose` (wrong FBD) | New `t` (only if updated) |
| --- | --- | --- | --- | --- | --- |
| `s4_dec_inc_30_w` | Heavy Orc guards `30°` fortress ramp | ทหารออร์ค | แตก mg sin/cos เป๊ะ! ซัดตรงแนวลงเนินจนทหารออร์คกลิ้งตกป้อม | แตกแรงสลับ! ฟันติดเกราะหนาแล้วโดนออร์คฟาดกระบองสวน | — |
| `s4_dec_inc_37_all` | Orc Warlord challenges from `37°` rough gravel ramp | จอมทัพออร์ค | มองเห็นครบทั้ง 4 แรง! ทะลวงท่าตั้งรับจอมทัพออร์คเข้าเต็มๆ | โดนจอมทัพออร์คเหวี่ยงกระบองเหล็กซัดกระเด็นลงลาดกรวด! | — |
| `s4_dec_rope_60_30` | Orc swings giant iron wrecking ball on chains `T₁ 60°`, `T₂ 30°` | ลูกตุ้มเหล็ก | แตกแรงโซ่ทั้งสองเส้นแม่นยำ! เบี่ยงลูกตุ้มเหล็กกลับไปชนหอคอยออร์ค | แคร้ง! โดนลูกตุ้มเหล็กยักษ์แกว่งเสยปลิวขึ้นฟ้า | — |
| `s4_dec_pull_37` | Orc drags catapult stone (`37°` UR) across rough gravel to load catapult | หินกระสุน | อ่าน F cos/sin ขาด! ขัดขาเครื่องยิงหินจนโซ่หลุดมือออร์ค | เครื่องยิงหินยิงออกทัน! โดนหินกระสุนเฉี่ยวหัวหวุดหวิด | — |
| `s4_dec_inc_horiz_f` | Orc slides down `30°` slick steel ramp; hero braces horizontally with spear | ทหารออร์ค | แตกแรง F เข้าแกนทางลาดเป๊ะ! ยันออร์คหยุดกึกแล้วซัดสวน | หลุดหลักบนลาดเหล็ก! โดนทหารออร์คไถลชนล้มกลิ้งเป็นแถว | — |
| `s4_b2_spheres` | Orc Warlord loads 2 cannonballs (`1 kg`, `r=2.5 cm`) in `8 cm` smooth crate to fire | ลูกปืนใหญ่ A & B | จับมุมสัมผัส 53° ได้แม่น! ฟันลังกระสุนแตกก่อนออร์คจุดชนวน | บึ้ม! ออร์คบรรจุกระสุนทัน ยิงดินปืนควันโขมงใส่หน้าดำปื๋อ | จอมทัพออร์คกำลังบรรจุลูกปืนใหญ่ 2 ลูก (มวล 1 kg เท่ากัน รัศมี 2.5 cm) ในลังกระสุนกว้าง 8 cm ผนังลื่น (ลูก A ล่างชิดซ้าย ลูก B บนชิดขวาพิง A) ก่อนมันจะยิงใส่คุณ ต้องมองแรงของแต่ละลูกให้ออก! |
| `s4_b3_cyl_rope` | Orc engineers stack 3 battering-ram logs (`4 kg`, `r=10 cm`, `32 cm` rope) on slick steel | ท่อนซุง A & B | เจอแรงตึง T ที่ท่อนล่าง! ฟันเชือกรั้งจนซุงกลิ้งทับป้อมออร์คเอง | โครม! ท่อนซุงกระทุ้งประตูพุ่งกระแทกจนฟันสั่นทั้งแถบ | กองช่างออร์คซ้อนท่อนซุงเครื่องกระทุ้งประตู 3 ท่อน (มวล 4 kg เท่ากัน รัศมี 10 cm) บนพื้นเหล็กลื่น มัดท่อนล่างสองท่อนด้วยเชือกยาว 32 cm (A อยู่บน B อยู่ล่างซ้าย) เตรียมพังแนวกั้นของคุณ! |
| `s4_b3_cyl_box` | Orc Warlord stacks 3 gunpowder barrels (`3 kg`, `r=0.5 m`, `1.6 m` apart) in slick steel trough | ถังดินปืน A & B | อ่านแรง P ระหว่างถังเป๊ะ! สะกิดถังระเบิดทำลายคลังอาวุธออร์ค | ตูม! ออร์คจุดชนวนถังดินปืนก่อน แรงอัดซัดหัวฟูเป็นสิงโต | จอมทัพออร์คซ้อนถังดินปืน 3 ถังในรางเหล็กลื่น (มวล 3 kg เท่ากัน รัศมี 0.5 m ศูนย์กลางถังล่างห่างกัน 1.6 m; A อยู่บน B อยู่ล่างซ้าย) เตรียมระเบิดสะพานข้ามป้อม! |

---

### Stage 5 — บทที่ 5: รังมังกรเพลิงบรรพกาล (`dragon`)
**Opener:**
- ทะเลลาวาเดือดพล่านใต้หน้าผา กรงเหล็กของปราชญ์นิวท์ห้อยแกว่งอยู่เหนือบ่อลาวา
- มังกรเพลิงบรรพกาลคำรามสั่นสะเทือนทั้งถ้ำ *(ถ้ามีมอนหนีมาได้: เศษลูกแก้วที่ลูกน้องคาบมาเพิ่มพลังให้มันเรืองแสงจ้า!)*
- ฮูกี้ให้กำลังใจครั้งสุดท้าย: *"ใช้ทุกวิชาที่เรียนมา ระวังมุมวัดจากแนวดิ่ง กับพื้นออบซิเดียนที่ลื่นเหมือนกระจก!"*

| `id` | What monster does | FBD subject | `win` (right FBD) | `lose` (wrong FBD) | New `t` (only if updated) |
| --- | --- | --- | --- | --- | --- |
| `s5_boss_dec_rope_vert` | Dragon suspends Sage Newt's cage over lava (`T₁ 37°` from vertical, `T₂` left) | กรงปราชญ์นิวท์ | ไม่หลงกลมุมแนวดิ่ง! ปลดโซ่ปลอดภัย ปราชญ์นิวท์ตะโกนเชียร์! | สลับ sin/cos! โซ่กระตุกจนกรงแกว่งเฉียดลาวา โดนหางมังกรฟาดซ้ำ | — |
| `s5_boss_eq_incline_push` | Dragon tail swipes Orb shard down `37°` slick obsidian slope; hero braces right | เศษลูกแก้ว | หยุดเศษลูกแก้วก่อนร่วงลงลาวาได้ฉิวเฉียด พร้อมซัดสวนมังกร! | พลาดจังหวะ! โดนแรงกระแทกจากหางมังกรปลิวไปชนผนังถ้ำ | — |
| `s5_boss_eq_pull_30` | Dragon inhales fire; hero drags dragon's gold chest (`30°` UR) across rough rock as cover | หีบสมบัติทอง | ลากหีบทองมากำบังเปลวไฟได้ทันเวลาแล้วสวนกลับเต็มแรง! | ลากหีบช้าไปครึ่งก้าว! โดนเปลวไฟมังกรลวกขนหางไหม้เกรียม | 🐉 มังกรสูดลมหายใจเตรียมพ่นไฟ! คุณรีบลากหีบสมบัติทองของมังกรมาเป็นที่กำบัง ด้วยแรง F เฉียงขึ้น 30° กับแนวระดับ ให้เคลื่อนที่ด้วยความเร็วคงตัวบนพื้นหินภูเขาไฟพรุน (ฝืด) จงลากแรงและองค์ประกอบ cos/sin วางให้ถูกทิศ |
| `s5_boss_inc_pull_53_f` | Dragon slams cliff causing lava surge; hero hauls wounded ally on shield-sled up `53°` rough slope | โล่เลื่อน | วางแรงเสียดทานลงเนินถูกเป๊ะ! พาเพื่อนขึ้นที่สูงพ้นลาวาได้ทัน | ลาวาทะลักไล่หลัง! ต้องกระโดดหนีจนเสียจังหวะโดนมังกรคำรามอัด | — |
| `s5_boss_fbd_inc_rope_vert` | Dragon blasts giant lava rock onto `30°` rough slope held by chain (`37°` above slope = `67°`) | หินลาวา | มองมุม 67° + แรงเสียดทานออก! เบี่ยงหินลาวากลับไปฟาดคางมังกร | ตูม! หินลาวาหลุดโซ่กลิ้งลงมาเฉี่ยวร้อนฉ่าจนต้องวิ่งหนีจ้าละหวั่น | — |
| `s5_boss_eq_2ropes_37_53` | Final blow! Sage's 2 sealing chains (`37°` R, `53°` L) bind Dragon mid-air | มังกรเพลิง | ปิดฉากสมบูรณ์แบบ! แตกแรงโซ่ผนึกเป๊ะ ซัดท่าไม้ตายโค่นมังกรบรรพกาล! | โซ่ผนึกสั่นสะเทือน! มังกรสะบัดปีกปล่อยคลื่นไฟซัดทั้งคณะกระเด็น | — |

*(Note: All 36 bank questions fit the story cleanly once the 7 passive `t` texts above are sharpened — **0 `REPLACE` rows needed**. Minor cleanup note for T7: `s1_flat_rest.why` still says `พื้นโต๊ะ` instead of `พื้นหญ้า`.)*

---

## 2. Stage End Lines & Finale Endings

- **Stage 1 (`slime`):**
  - *Win:* ราชาสไลม์แตกเป็นสไลม์จิ๋วหนีกระเจิง เศษลูกแก้วชิ้นแรกกลิ้งมาหยุดที่เท้า เมือกทั่วทุ่งค่อยๆ แห้ง
  - *Escape:* ราชาสไลม์ไถลหนีไปตามรางเมือกพร้อมเศษลูกแก้ว *"จะไปฟ้องท่านมังกร!"* (+HP ให้มังกร)
- **Stage 2 (`goblin`):**
  - *Win:* ราชาก๊อบลินร่วงตุ้บจากชิงช้ากับดักของตัวเอง เชือกทุกเส้นคลายออก ชาวบ้านกระรอกเป็นอิสระ ได้เศษชิ้นที่ 2!
  - *Escape:* ราชาก๊อบลินโหนเชือกหนีขึ้นยอดไม้ *"เศษแก้วนี่ ท่านมังกรต้องตบรางวัลข้างามแน่!"*
- **Stage 3 (`fenrir`):**
  - *Win:* เศษลูกแก้วหลุดจากปลอกคอ ดวงตาเฟนริลกลับมาใสเป็นสีฟ้า มันก้มหัวขอบคุณแล้ววิ่งกลับเข้าป่า ได้เศษชิ้นที่ 3!
  - *Escape:* เฟนริลกระโจนข้ามหุบเขาหายไปทางภูเขาไฟ ปลอกคอเศษลูกแก้วยังเรืองแสงสีแดงฉาน
- **Stage 4 (`orc`):**
  - *Win:* เครื่องจักรพังครืนทีละเครื่องเพราะโดนจี้จุดอ่อนแรง จอมทัพออร์คทรุดลง *"เจ้า… มองเห็นสิ่งที่ข้ามองไม่เห็น"* ได้เศษชิ้นที่ 4!
  - *Escape:* จอมทัพออร์คซิ่งเครื่องยิงหินที่เหลือหนีไปทางภูเขาไฟ *"ท่านมังกรจะบดขยี้เจ้าเอง!"*
- **Stage 5 (`dragon`) — 3 Finale Endings:**
  - *Win:* มังกรร่วงลงสู่บ่อลาวา เศษลูกแก้วทั้ง 5 ลอยขึ้นมารวมเป็นลูกแก้วสมดุลอีกครั้ง ปราชญ์นิวท์ยิ้ม: *"เจ้าไม่ได้ชนะเพราะดาบ แต่เพราะมองเห็นแรงที่คนอื่นมองไม่เห็น"*
  - *Defeat (Eat):* มังกรอ้าปากงับทั้งคณะ! ฮูกี้บินหนีออกมาได้พร้อมสมุดบันทึกจุดที่มองแรงพลาด *"กลับไปฝึกตาเวทใหม่ แล้วค่อยมาช่วยอาจารย์นะ!"*
  - *Defeat (Burn):* เปลวไฟมังกรกลืนทั้งหน้าผาจนหัวฟูกันหมด! ฮูกี้คาบสมุดบันทึกจุดที่พลาดหนีออกมาได้ *"ดูกราฟพัฒนาการก่อน แล้วกลับมาแก้มือกัน!"*

---

## 3. Proposed Changes to `js/data/story.js` (old → new)

Most of `js/data/story.js` is already sharp and phone-friendly. Only 3 light polishes are proposed so Classroom Party mode and the new Learning Curve end screen tie into the story:

1. **`departClass`** (tie into guilds/parties):
   - Old: `"ศิษย์ทั้งสำนักออกจากประตูเมือง มุ่งหน้าตามหาเศษลูกแก้วชิ้นแรก…"`
   - New: `"ศิษย์ทั้งห้องรวมตี้และนักผจญภัยฉายเดี่ยวออกจากประตูเมือง มุ่งหน้าทวงคืนเศษลูกแก้วชิ้นแรก…"`
2. **`stages.slime.win`** (tighten slightly for mobile toast):
   - Old: `"ราชาสไลม์แตกเป็นสไลม์ตัวเล็กหนีกระเจิง เศษลูกแก้วชิ้นแรกกลิ้งมาหยุดที่เท้า เมือกทั่วทุ่งค่อยๆ แห้ง"`
   - New: `"ราชาสไลม์แตกเป็นสไลม์จิ๋วหนีกระเจิง เศษลูกแก้วชิ้นแรกกลิ้งมาหยุดที่เท้า เมือกทั่วทุ่งค่อยๆ แห้ง"`
3. **`endings.retry`** (tie into the new Learning Curve / Mastery end screen):
   - Old: `"กลับไปฝึกตาเวทใหม่ แล้วค่อยมาช่วยอาจารย์!"`
   - New: `"เช็กจุดพลาดกับกราฟพัฒนาการด้านล่าง แล้วกลับมาแก้มือช่วยอาจารย์กันใหม่!"`

---

## 4. Mistake-Code Transfer Table (For T9 Mastery & Advisor #5)

*Rule: for each mistake code in `js/data/mistakes.js` (using `js/core/adaptive.js` relevance rules + `q.sf` for slick surfaces), list the first stage that teaches it and all later-stage question IDs that re-test it in a different scene/angle. Any code or sub-concept with **< 2 later questions** is flagged `⚠️ FLAG (<2 later)`.*

| Mistake code | First taught | Later-stage transfer questions (different scenes) | Later count | Flag |
| --- | --- | --- | :---: | --- |
| `MISS_W` | Stage 1 (all 8) | All 28 questions in Stages 2–5 | 28 | OK |
| `REVERSED` | Stage 1 (all 8) | All 28 questions in Stages 2–5 | 28 | OK |
| `MISS_N` | Stage 1 (`s1_flat_*`, 4) | S2: `s2_flat_angled_pull`, `s2_flat_angled_push`, `s2_inc_30_smooth_rope`, `s2_inc_37_friction_rest`, `s2_inc_45_rope_15` · S3: all 6 · S4: `s4_dec_inc_37_all`, `s4_dec_pull_37`, `s4_dec_inc_horiz_f`, `s4_b2_spheres`, `s4_b3_cyl_rope`, `s4_b3_cyl_box` · S5: `s5_boss_eq_incline_push`, `s5_boss_eq_pull_30`, `s5_boss_inc_pull_53_f`, `s5_boss_fbd_inc_rope_vert` | 21 | OK |
| `MISS_T` / `T_NOT_ROPE` | Stage 1 (`s1_hang_*`, 4) | S2: `s2_rope_60_30`, `s2_rope_37_53`, `s2_rope_vert_wall`, `s2_inc_30_smooth_rope`, `s2_inc_45_rope_15` · S3: `s3_inc_37_pull_up_f` · S4: `s4_dec_rope_60_30`, `s4_b3_cyl_rope` · S5: `s5_boss_dec_rope_vert`, `s5_boss_inc_pull_53_f`, `s5_boss_fbd_inc_rope_vert`, `s5_boss_eq_2ropes_37_53` | 12 | OK |
| `MISS_F` | Stage 1 (`s1_flat_pull_smooth`, `s1_flat_push_left`, `s1_hang_wall_push`, `s1_flat_pull_right_f`) | S2: `s2_flat_angled_pull`, `s2_flat_angled_push`, `s2_inc_37_friction_rest` · S3: `s3_inc_30_horiz_push`, `s3_inc_53_pull_down`, `s3_inc_37_pull_up_f` · S4: `s4_dec_inc_37_all`, `s4_dec_pull_37`, `s4_dec_inc_horiz_f` · S5: `s5_boss_eq_incline_push`, `s5_boss_eq_pull_30`, `s5_boss_inc_pull_53_f`, `s5_boss_fbd_inc_rope_vert` | 13 | OK |
| `EXTRA_N` *(hanging, no ground)* | Stage 1 (`s1_hang_*`, 4) | S2: `s2_rope_60_30`, `s2_rope_37_53`, `s2_rope_vert_wall` · S4: `s4_dec_rope_60_30` · S5: `s5_boss_dec_rope_vert`, `s5_boss_eq_2ropes_37_53` | 6 | OK |
| `EXTRA_FORCE` *(slick surface, no `f`)* | Stage 1 (`s1_flat_pull_smooth`, goo) | S2 (oil): `s2_inc_30_smooth_rope`, `s2_inc_45_rope_15` · S3 (ice): `s3_inc_30_horiz_push`, `s3_ws_30_vert`, `s3_ws_30_perp`, `s3_ws_37_sw` · S4 (steel): `s4_dec_inc_horiz_f`, `s4_b3_cyl_rope` · S5 (obsidian): `s5_boss_eq_incline_push` | 9 | OK *(note: only 1 slick-flat q in S1)* |
| `FRICTION_DIR` | Stage 1 (`s1_flat_push_left`, `s1_flat_pull_right_f`) | S2: `s2_flat_angled_pull`, `s2_flat_angled_push`, `s2_inc_37_friction_rest` · S3: `s3_inc_53_pull_down`, `s3_inc_37_pull_up_f` · S4: `s4_dec_inc_37_all`, `s4_dec_pull_37` · S5: `s5_boss_eq_pull_30`, `s5_boss_inc_pull_53_f`, `s5_boss_fbd_inc_rope_vert` | 10 | OK *(moving-incline sub-case has only 1 later q in S5)* |
| `ANGLE_COMPLEMENT` | Stage 1 (`s1_hang_wall_push`, `s1_hang_2_horiz`, `s1_hang_2_sym`) | S2: all 8 · S3: `s3_inc_30_horiz_push`, `s3_inc_53_pull_down`, `s3_inc_37_pull_up_f` · S4: `s4_dec_*` (5) · S5: all 6 | 22 | ⚠️ Sub-case *"angle measured from vertical"* appears **only once** (`s5_boss_dec_rope_vert`, **0 later**) |
| `N_VERTICAL` | Stage 2 (`s2_inc_30_smooth_rope`, `s2_inc_37_friction_rest`, `s2_inc_45_rope_15`) | S3: `s3_inc_30_horiz_push`, `s3_inc_53_pull_down`, `s3_inc_37_pull_up_f` · S4: `s4_dec_inc_30_w`, `s4_dec_inc_37_all`, `s4_dec_inc_horiz_f` · S5: `s5_boss_eq_incline_push`, `s5_boss_inc_pull_53_f`, `s5_boss_fbd_inc_rope_vert` | 9 | OK |
| `W_TILTED` | Stage 2 (`s2_inc_*`, 3) | Same 9 later incline questions in S3–S5 | 9 | OK |
| `MISS_CONTACT` | Stage 3 (`s3_ws_30_vert`, `s3_ws_30_perp`, `s3_ws_37_sw`) | S4: `s4_b2_spheres`, `s4_b3_cyl_rope`, `s4_b3_cyl_box` | 3 | OK *(0 in S5 — mastery finishes in S4)* |
| `INTERNAL_FORCE` | Stage 3 (`s3_ws_*`, 3) | S4: `s4_b2_spheres`, `s4_b3_cyl_rope`, `s4_b3_cyl_box` | 3 | OK *(0 in S5 — mastery finishes in S4)* |
| `SIN_COS_SWAP` | Stage 4 (`s4_dec_*`, 5) | S5: `s5_boss_dec_rope_vert`, `s5_boss_eq_incline_push`, `s5_boss_eq_pull_30`, `s5_boss_inc_pull_53_f`, `s5_boss_eq_2ropes_37_53` | 5 | OK |
| `WRONG_AXIS` | Stage 4 (`s4_dec_*`, 5) | Same 5 decompose questions in S5 | 5 | OK |
| `COMPONENT_SIGN` | Stage 4 (`s4_dec_*`, 5) | Same 5 decompose questions in S5 | 5 | OK |

### Summary of Flagged Coverage Gaps (< 2 later questions)
- **All 17 top-level mistake codes** in `js/data/mistakes.js` have **≥ 3 later-stage questions** for cross-scenario transfer (none fall below 2 at the top-level code).
- **Two narrow sub-cases flagged for lead awareness:**
  1. `ANGLE_COMPLEMENT` *(angle measured from vertical)*: only `s5_boss_dec_rope_vert` (0 later questions).
  2. `MISS_CONTACT` / `INTERNAL_FORCE`: tested in S3 (3) and S4 (3), with **0 questions in Stage 5** (so multi-body transfer completes by Stage 4; no Dragon multi-body question).
