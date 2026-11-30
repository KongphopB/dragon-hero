# Questions v2 — Design Proposal (T19)

**Owner priority:** (a) how a question looks → (b) content & question count → (c) story inside the questions.
**Compatibility rule:** Every new field in `js/data/questions.js` is optional; `server/`, `classroom/js/packs.js`, `classroom/js/editor/`, and `js/core/grading.js` keep working unchanged.

---

## (a) Look — Making Each Question Read as a Live World Moment

Today `js/ui/fbd-board.js` places one isolated prop sprite at `(180, 135)` over a flat biome hill. Students read about King Slime spraying goo or Goblin King hoisting a cage, but the board shows no monster, no hero, and no impending threat.

Below are **2 visual options** — both reuse existing `DH.PROP_SPRITES` + biome palettes + a neutral hero silhouette (animal characters wait), keep `js/core/grading.js` untouched, and are clickable side-by-side in [`prototypes/question-scene-mock.html`](../../prototypes/question-scene-mock.html) across 3 real questions (2 from Stage 1, 1 from Stage 2).

### Option 1 — Story Strip + Clean FBD Board (แถบฉากสถานการณ์ + กระดาน FBD สะอาด)
- **Layout:** A slim **16:5 story strip** (`~360×112` on phone, `~460×140` on projector) sits directly above the existing 360×270 FBD board.
- **Strip contents:** Biome landmark (village gate, pine trap-tree, oil slope), the **monster causing the threat** (e.g., King Slime spraying goo, Goblin King holding the trap line), a **neutral hero silhouette** reacting, the **object in danger** highlighted with a dashed target box, and a short threat badge (`"กำลังจะไหลไปรวมร่าง!"`).
- **Board below:** Unchanged high-contrast 360×270 drag surface with a small `"🔍 โฟกัสที่: <object>"` chip linking the strip to the FBD center.

### Option 2 — Live World Inside the FBD Board (ฉากโลกจริงในกระดานเดียว + Focus Dimming)
- **Layout:** One unified **360×270** board. The monster, neutral hero silhouette, and place landmark are framed in the outer margins around the FBD object (`r > 92`), framed by a subtle *"ตาเวทมองเห็นแรง"* radial vignette so the center object + dashed compass ring pop forward.
- **Drag clarity:** While dragging an arrow (`pointerdown` → `pointerup`), background actors dim softly (`opacity: 0.30`) so vectors and angles stay razor-sharp; they brighten back between drags (plus an optional `👁️ ฉากเต็ม` toggle).

| Criterion | Option 1: Story Strip + Clean Board | Option 2: Live World Inside Board |
| --- | --- | --- |
| **390 px phone height** | Taller (+105 px); needs concise ≤ 2-line `t` so Submit stays reachable | Fits in 1 screen with zero added height |
| **Thumb dragging & arrow clarity** | **Best** — zero background shapes near compass or angle labels | Good (auto-dims on drag), tighter on multi-body (`ws`/`b2`/`b3`) |
| **Projector (1280×720) readability** | Clean split: story at top, arrows crystal clear from back row | Strong RPG immersion ("magic eye" look), must keep corners uncluttered |
| **Multi-body & Decompose safety** | Works identically for all 5 question types (`A`–`D`, `ws`/`b2`/`b3`) | Needs corner-margin rules for `ws`/`b2`/`b3` |
| **Optional schema field** | `scene: { actor, hero, threat, landmark }` (omitted → strip hidden) | Same optional `scene` field (omitted → current plain board) |

**Recommendation:** **Option 1** is safest for classroom readability and multi-body physics; **Option 2** feels punchiest on phones. Review both live in `prototypes/question-scene-mock.html` before choosing.

---

## (b) Content & Count — Bank v2 Plan (36 → 60 Questions)

### Audit of Current 36 Questions
- Current counts per stage: `8, 8, 6, 8, 6 = 36`. A `long` game (`3,3,3,4,5 = 18q`) burns half the bank in one run, and Stages 3 & 5 (`6q` each) repeat quickly on replay.
- **Gaps found:** `MISS_CONTACT`/`INTERNAL_FORCE` have only 6 questions total (none in Stage 5); Stage 1 has only 2 friction-direction questions and `s1_flat_rest` still says `"พื้นโต๊ะ"` in `why`; `s1_flat_pull_smooth` says `"ความเร็วคงตัว"` despite an unbalanced horizontal `F` on frictionless goo (physics bug — must be `"กำลังเร่งความเร็ว"`); `s2_rope_60_30` and `s2_rope_37_53` duplicate the exact same goblin-hanging prop.

### Proposed v2 Bank: **60 Questions** (12 per stage = 4 story slots × 3 variants)
- **Keep as-is:** 30 existing IDs (all existing `ref: bankId` teacher packs remain valid).
- **Rewrite in place (same ID):** 6 existing IDs (`s1_flat_rest` fix `why`; `s1_flat_pull_smooth` fix `st` to accelerating; `s2_rope_37_53` change prop to hanging supply chest; tighten 3 Stage 3–5 wordings).
- **Drop:** **0 IDs deleted** (deleting IDs breaks saved teacher packs).
- **Add new:** **24 new questions** (`+4` S1, `+4` S2, `+6` S3, `+4` S4, `+6` S5). Every one of the **17 mistake codes** gets **≥ 6 questions across ≥ 3 distinct scenes** (guaranteeing ≥ 2 transfer re-tests per mistake).

| Stage | Count | Topics | Difficulty | Key Mistake Codes Drilled |
| --- | --- | --- | --- | --- |
| **1. ทุ่งเมือก** | 12 (8 keep/rw + 4 new) | `flat` (6), `rope` (6) | ง่าย | `MISS_W`, `MISS_N`, `MISS_T`, `MISS_F`, `EXTRA_N`, `EXTRA_FORCE`, `FRICTION_DIR` |
| **2. ป่ากับดัก** | 12 (8 keep/rw + 4 new) | `rope` (4), `flat` (4), `incline` (4) | ง่าย→กลาง | `T_NOT_ROPE`, `ANGLE_COMPLEMENT`, `N_VERTICAL`, `W_TILTED`, `FRICTION_DIR` |
| **3. ลาดน้ำแข็ง** | 12 (6 keep + 6 new) | `incline` (6), `multi` (6) | กลาง→ยาก | `N_VERTICAL`, `W_TILTED`, `FRICTION_DIR` (up/down), `MISS_CONTACT`, `INTERNAL_FORCE` |
| **4. ป้อมเครื่องจักร** | 12 (8 keep + 4 new) | `decompose` (7), `multi` (5) | กลาง→ยาก | `SIN_COS_SWAP`, `WRONG_AXIS`, `COMPONENT_SIGN`, `MISS_CONTACT`, `INTERNAL_FORCE` |
| **5. รังมังกร** | 12 (6 keep + 6 new) | `decompose` (7), `incline` (3), `multi` (2) | ยาก | All 17 codes (vertical-measured angles, incline + angled `F`, multi-body lava traps) |

### Full Stage 1 Specification (12 Questions, Exact Physics)
Angles: `0°` right, `90°` up, `180°` left, `270°` down. All `type: "A"`, `lv: "ง่าย"`, `tol: 12`.

| Slot | ID (Status) | Topic / Scene / Surface | Thai `t` | Object (`ob`) & Answer Key (`ex`) |
| --- | --- | --- | --- | --- |
| 1 | `s1_flat_rest` *(rewrite `why`)* | `flat` · `k:"flat"` · หญ้า | ลูกสไลม์มวล 4 kg หมอบนิ่งอยู่บนพื้นหญ้าแนวราบ รอจังหวะกระโดดใส่คุณ ใช้ตาเวทดูว่ามีแรงอะไรกระทำต่อมันบ้าง | `slime` · `[["W",270],["N",90]]` (สมดุล; แก้ `why` จากพื้นโต๊ะเป็นพื้นหญ้า) |
| 1 | `s1_hang_1` *(keep)* | `rope` · `k:"r"` · `rp:[90]` | ลูกสไลม์มวล 2 kg ห้อยลงมาจากกิ่งไม้ด้วยเส้นเมือก 1 เส้นในแนวดิ่ง ซุ่มอยู่เหนือหัวคุณ | `slime_awake` (`rs:"goo"`) · `[["W",270],["T",90]]` (สมดุล) |
| 1 | `s1_flat_rest_king` *(new)* | `flat` · `k:"flat"` · หญ้า | ราชาสไลม์มวล 30 kg นอนทับเศษลูกแก้วนิ่งอยู่กลางทุ่งหญ้า ยังไม่มีใครไปผลักมัน มีแรงอะไรกระทำต่อราชาสไลม์บ้าง | `mon_slime` · `[["W",270],["N",90]]` (`bt:["W","N","F","f"]`, สมดุล ไม่มี `f`) |
| 2 | `s1_flat_pull_smooth` *(rewrite `st`)* | `flat` · `k:"flat"` · `sf:"goo"` | ราชาสไลม์พ่นเมือกท่วมทางจนพื้นลื่นมาก (ไม่คิดแรงเสียดทาน) คุณคล้องเชือกลากลูกสไลม์มวล 5 kg ไปทางขวาด้วยแรง F จนมันเร่งไถลหนี! | `slime` · `fa:[0]` · `[["W",270],["N",90],["F",0]]` (`st:"กำลังเร่งไปทางขวา"`) |
| 2 | `s1_flat_push_smooth_left` *(new)* | `flat` · `k:"flat"` · `sf:"goo"` | บนแอ่งเมือกลื่นไร้แรงเสียดทาน คุณใช้โล่ดันลูกสไลม์ไปทางซ้ายด้วยแรง F ในแนวราบจนมันพุ่งไถลเร่งไปทางซ้าย | `slime` · `fa:[180]` · `[["W",270],["N",90],["F",180]]` (`bt:["W","N","F","f"]`) |
| 2 | `s1_flat_pull_right_f` *(keep)* | `flat` · `k:"flat"` · ดินฝืด | ราชาสไลม์กำลังจะดูดลูกสไลม์ที่สลบกลับไปฟื้นพลัง! คุณรีบลากมันหนีไปทางขวาด้วยแรง F ในแนวราบ ด้วยความเร็วคงตัวบนถนนดินขรุขระ | `slime_ko` · `fa:[0]` · `[["W",270],["N",90],["F",0],["f",180]]` (สมดุล) |
| 3 | `s1_hang_wall_push` *(keep)* | `rope` · `k:"r"` · `rp:[120]` | ลูกสไลม์โหนเส้นเมือกที่ติดกิ่งไม้ (เฉียงขึ้นซ้าย 60° จากแนวราบ) คุณใช้แส้ดึงมันไปทางขวาด้วยแรง F ในแนวราบจนมันค้างนิ่ง | `slime_awake` (`rs:"goo"`) · `fa:[0]` · `[["W",270],["T",120],["F",0]]` |
| 3 | `s1_hang_2_horiz` *(keep)* | `rope` · `k:"r"` · `rp:[150,0]` | ราชาสไลม์ขึงกับดักไว้ด้วยลูกสไลม์มวล 5 kg ห้อยด้วยเชือก 2 เส้น: เชือก 1 ผูกกิ่งไม้เฉียงขึ้นซ้าย 30° จากแนวราบ เชือก 2 ผูกรั้วทางขวาในแนวราบ | `slime_awake` (`two:1`) · `[["W",270],["T",150],["U",0]]` |
| 3 | `s1_hang_pull_left` *(new)* | `rope` · `k:"r"` · `rp:[60]` | ลูกสไลม์ห้อยเส้นเมือกจากกิ่งไม้เฉียงขึ้นขวา 60° จากแนวราบ คุณใช้เชือกคล้องดึงมันไปทางซ้ายด้วยแรง F ในแนวราบจนหยุดนิ่งกลางอากาศ | `slime_awake` (`rs:"goo"`) · `fa:[180]` · `[["W",270],["T",60],["F",180]]` |
| 4 | `s1_flat_push_left` *(keep)* | `flat` · `k:"flat"` · หญ้าฝืด | ราชาสไลม์หนัก 300 N นอนขวางทางอยู่ คุณใช้โล่ผลักมันไปทางซ้ายด้วยแรง F ในแนวราบ แต่มันไม่ขยับเลย (พื้นหญ้าฝืด) | `mon_slime` · `fa:[180]` · `[["W",270],["N",90],["F",180],["f",0]]` |
| 4 | `s1_hang_2_sym` *(keep)* | `rope` · `k:"r"` · `rp:[45,135]` | สไลม์ทหารมวล 10 kg เกาะกิ่งไม้สองข้างทางด้วยเส้นเมือก 2 เส้น (เฉียงขึ้นขวา 45° และเฉียงขึ้นซ้าย 45° จากแนวราบ) ห้อยนิ่งเตรียมทิ้งตัวทับคุณ | `slime_awake` (`two:1`,`rs:"goo"`) · `[["W",270],["T",45],["U",135]]` |
| 4 | `s1_flat_slide_stop` *(new)* | `flat` · `k:"flat"` · หญ้าฝืด | ราชาสไลม์พุ่งไถลมาทางขวาบนพื้นหญ้าฝืดแล้วกำลังชะลอความเร็วลง (ไม่มีแรงผลักต่อแล้ว) จงวาดแรงที่กระทำต่อราชาสไลม์ขณะนี้ | `mon_slime` · `bt:["W","N","F","f"]` · `[["W",270],["N",90],["f",180]]` (ไม่มี `F`!) |

### Full Stage 2 Specification (12 Questions, Exact Physics)
Incline `ia = θ` rises up-right → `N = 90°+θ`, up-slope = `θ`, down-slope = `180°+θ`. `tol: 12`.

| Slot | ID (Status) | Topic / Scene / Surface | Thai `t` | Object (`ob`) & Answer Key (`ex`) |
| --- | --- | --- | --- | --- |
| 1 | `s2_rope_60_30` *(keep)* | `rope` · `k:"r"` · `rp:[60,150]` | ราชาก๊อบลินห้อยตัวกลางป่าด้วยเชือก 2 เส้น: เชือก 1 เฉียงขึ้นขวา 60° และเชือก 2 เฉียงขึ้นซ้าย 30° จากแนวราบ | `mon_goblin` (`two:1`) · `[["W",270],["T",60],["U",150]]` |
| 1 | `s2_rope_vert_wall` *(keep)* | `rope` · `k:"r"` · `rp:[30,180]` | กรงไม้ขังชาวบ้านกระรอกห้อยด้วยเชือก 1 เฉียงขึ้นขวา 30° จากแนวราบ และเชือก 2 ขึงตึงไปทางซ้ายในแนวราบติดลำต้นสน | `cage_wood` (`two:1`) · `[["W",270],["T",30],["U",180]]` |
| 1 | `s2_rope_37_53` *(rewrite prop)* | `rope` · `k:"r"` · `rp:[37,127]` | ก๊อบลินแขวนหีบเสบียงชาวบ้านไว้กลางกับดักด้วยเชือก 1 เฉียงขึ้นขวา 37° และเชือก 2 เฉียงขึ้นซ้าย 53° จากแนวราบ | `chest` (`two:1`) · `[["W",270],["T",37],["U",127]]` |
| 2 | `s2_flat_angled_pull` *(keep)* | `flat` · `k:"flat"` · ดินฝืด | คุณคล้องเชือกลากหีบสมบัติไปทางขวาด้วยแรง F ทำมุม 37° เหนือแนวราบ ให้เคลื่อนที่ด้วยความเร็วคงตัวบนพื้นป่าฝืด | `chest` · `fa:[37]` · `[["W",270],["N",90],["F",37],["f",180]]` |
| 2 | `s2_flat_angled_push` *(keep)* | `flat` · `k:"flat"` · ดินฝืด | ราชาก๊อบลินกดผลักตัวเอง/รถเข็นไปทางขวาด้วยแรง F เฉียงลง 30° ใต้แนวราบ (330°) ความเร็วคงตัวบนพื้นป่าฝืด | `mon_goblin` · `fa:[330]` · `[["W",270],["N",90],["F",330],["f",180]]` |
| 2 | `s2_flat_angled_pull_left` *(new)* | `flat` · `k:"flat"` · ดินฝืด | คุณดึงหีบสมบัติหนีไปทางซ้ายด้วยเชือกทำมุม 30° เหนือแนวราบด้านซ้าย (150°) ด้วยความเร็วคงตัวบนพื้นดินฝืด | `chest` · `fa:[150]` · `[["W",270],["N",90],["F",150],["f",0]]` |
| 3 | `s2_inc_30_smooth_rope` *(keep)* | `incline` · `ia:30` · `sf:"oil"` | ก้อนหินกับดักวางบนทางลาดราดน้ำมันลื่นเอียง 30° มีเชือกขึงขนานพื้นเอียง (30°) รั้งไว้ไม่ให้กลิ้งลงมา | `boulder` · `rp:[30]` · `[["W",270],["N",120],["T",30]]` |
| 3 | `s2_inc_45_rope_15` *(keep)* | `incline` · `ia:45` · `sf:"oil"` | ลูกตุ้มหนามวางบนทางลาดน้ำมันลื่นเอียง 45° มีเชือกรั้งทำมุม 15° เหนือผิวลาด (รวม 60° จากแนวราบ) | `spiked_ball` · `rp:[60]` · `[["W",270],["N",135],["T",60]]` |
| 3 | `s2_inc_30_smooth_free` *(new)* | `incline` · `ia:30` · `sf:"oil"` | ก๊อบลินตัดเชือก! ก้อนหินบนทางลาดน้ำมันลื่นเอียง 30° กำลังไถลลงอิสระ (ไร้แรงเสียดทานและไร้เชือก) มีแรงอะไรกระทำต่อมันบ้าง | `boulder` · `bt:["W","N","T","f"]` · `[["W",270],["N",120]]` |
| 4 | `s2_inc_37_friction_rest` *(keep)* | `incline` · `ia:37` · ดินฝืด | ราชาก๊อบลินยืนจังก้านิ่งอยู่บนเนินดินฝืดเอียง 37° ไม่ไถลลงเพราะรองเท้าเกาะพื้น (แรงเสียดทานสถิตต้านขึ้นเนิน) | `mon_goblin` · `[["W",270],["N",127],["f",37]]` |
| 4 | `s2_inc_30_rough_pull_up` *(new)* | `incline` · `ia:30` · ดินฝืด | คุณออกแรงดึงเชือกขนานพื้นเอียง (30°) ลากกรงไม้ขึ้นเนินดินฝืดเอียง 30° ด้วยความเร็วคงตัว | `cage_wood` · `rp:[30]` · `[["W",270],["N",120],["T",30],["f",210]]` |
| 4 | `s2_rope_53_horiz_left` *(new)* | `rope` · `k:"r"` · `rp:[53,180]` | ราชาก๊อบลินโหนชิงช้าเหนือกับดักด้วยเชือกหลักเฉียงขึ้นขวา 53° และเชือกรั้งแนวราบซ้าย 180° จนหยุดนิ่ง | `mon_goblin` (`two:1`) · `[["W",270],["T",53],["U",180]]` |

### Stages 3–5 Outline (12 Questions Each = 36 Questions)
- **Stage 3 — ลาดน้ำแข็งของเฟนริล (6 keep + 6 new):**
  - *Slot 1 (ice slopes):* `s3_inc_30_horiz_push` (keep: horizontal push on 30° ice), `s3_inc_37_smooth_slide` (new: sled sliding freely down 37° ice, `W, N` only), `s3_inc_53_horiz_push_rough` (new: horizontal push holding sled on 53° rough snow, `f` down/up-slope).
  - *Slot 2 (rough slope push/pull):* `s3_inc_53_pull_down` (keep: pull down 53° rough slope, `f@53`), `s3_inc_37_pull_up_f` (keep: pull up 37° rough slope, `f@217`), `s3_inc_45_push_up_f` (new: push crate up 45° slope at constant speed, `F@45, f@225`).
  - *Slot 3 (2-body stacked/side-by-side on ice):* `s3_ws_30_vert` (keep: 2 ice blocks on 30° slope, vertical wall), `s3_ws_30_perp` (keep: 2 ice blocks, perpendicular stopper), `s3_flat_2blocks_push` (new: 2 frozen crates pushed right on smooth ice, `P@0 / P@180` internal vs external).
  - *Slot 4 (Fenrir boss traps):* `s3_ws_37_sw` (keep: 2 snow blocks on 37° slope), `s3_inc_37_angled_rope_f` (new: Fenrir tethered on 37° rough slope by rope 15° above slope), `s3_ws_45_wall` (new: 2 ice shards wedged against vertical cliff at 45°).
- **Stage 4 — ป้อมเครื่องจักรของจอมทัพออร์ค (8 keep + 4 new):**
  - *Slot 1 (decompose basics):* `s4_dec_inc_30_w` (keep: decompose `mg` on 30° slope), `s4_dec_pull_37` (keep: decompose 37° pull on flat stone), `s4_dec_push_53_flat` (new: decompose 53° downward push on flat siege cart).
  - *Slot 2 (decompose incline + ropes):* `s4_dec_inc_37_all` (keep: full axes on 37° rough slope), `s4_dec_rope_60_30` (keep: decompose 60°/30° iron-ball hoist), `s4_dec_rope_45_45` (new: symmetric 45°/135° battering-ram hoist decomposition).
  - *Slot 3 (multi-body siege machines):* `s4_b2_spheres` (keep: 2 cannonballs in trough), `s4_b3_cyl_rope` (keep: 3 logs tied by rope), `s4_b3_cyl_box` (keep: 3 barrels in wooden frame).
  - *Slot 4 (Warlord boss machines):* `s4_dec_inc_horiz_f` (keep: horizontal `F` decomposed on 30° steel slope), `s4_dec_inc_53_pull_up` (new: angled rope `T` on 53° rough ramp decomposed), `s4_b2_stacked_flat` (new: 2 heavy iron crates stacked vertically on flat stone — vertical contact `P@90 / P@270`).
- **Stage 5 — รังมังกรเพลิงบรรพกาล (6 keep + 6 new):**
  - *Slot 1 (obsidian & angled pulls):* `s5_boss_eq_pull_30` (keep: 30° pull on gold chest), `s5_boss_eq_incline_push` (keep: horizontal push on 37° obsidian), `s5_boss_dec_flat_push_37` (new: downward-angled 37° shield push on rough volcanic floor).
  - *Slot 2 (vertical-measured angles):* `s5_boss_dec_rope_vert` (keep: Sage Newt's cage, 37° from vertical), `s5_boss_fbd_inc_rope_vert` (keep: lava rock on 30° slope with rope 23° from vertical), `s5_boss_dec_rope_vert_53` (new: dragon chain measured 53° from vertical + horizontal anchor).
  - *Slot 3 (multi-body & rough lava slopes):* `s5_boss_inc_pull_53_f` (keep: shield sled pulled up 53° rough slope), `s5_boss_ws_37_lava` (new: 2 obsidian shards wedged on 37° cliff — `all/A/B` contact forces), `s5_boss_b2_magma_spheres` (new: 2 magma orbs trapped between cliff walls).
  - *Slot 4 (Ancient Dragon climax):* `s5_boss_eq_2ropes_37_53` (keep: 37°/53° dragon restraint decomposition), `s5_boss_dec_inc_45_all` (new: full decomposition on 45° volcanic ramp with angled pull), `s5_boss_fbd_inc_down_53` (new: dragon lunging down 53° rough ridge with opposing static/kinetic friction).

---

## (c) Story Inside the Questions — Story Slots That Survive Reordering

Each stage becomes a **4-act mini-arc** (`slot: 1` arrival → `slot: 2` trick escalates → `slot: 3` counter-trap → `slot: 4` boss climax) where each question carries two **optional** fields:
- `slot: 1 | 2 | 3 | 4` — narrative beat position within the stage (3 interchangeable questions per slot).
- `beat: "…"` *(optional short Thai header, ≤ 45 chars)* — sets the transition without assuming which exact prior question ID was played (e.g., `"บทที่ 1 · ช่วงที่ 2: พื้นเริ่มเจิ่งนองด้วยเมือก!"`), so question `n` always flows cleanly into question `n+1`.

### How the Chain Survives Every Mode
1. **Game lengths (`short` / `medium` / `long`):** Map `(qInStage, count)` to a target slot sequence:
   - `count=1 → [4]`, `count=2 → [1, 4]`, `count=3 → [1, 2, 4]`, `count=4 → [1, 2, 3, 4]`, `count=5 → [1, 2, 3, 3, 4]`.
2. **Adaptive picker (`js/core/adaptive.js`) & mastery transfer:** When picking for `targetSlot`, `Adaptive.pick` first filters `unused` to `q.slot === targetSlot`, then runs its exact existing weakness-weighting and `TRANSFER_BOOST` among the 3 variants in that slot. **Safety fallback:** if a recent mistake code has zero matching questions in `targetSlot` (or a teacher pack has no questions in that slot), `pick` smoothly falls back to the full unused stage pool so mastery transfer is never starved.
3. **Teacher packs (`classroom/js/packs.js`) & Editor (`classroom/js/editor/`):** Custom questions omit `slot`, `beat`, and `scene`. When a pack contains custom/unslotted questions, `Adaptive.pick` ignores slots and uses normal pool selection; the UI omits the `beat` header and falls back to the clean board. Zero changes required in `editor/` or `packs.js`.
