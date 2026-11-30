# Monster Moves: Every Question Is the Monster's Attack (T20)

**Core loop:** Monster launches a move → time freezes (`เวลาหยุด!`) on the object coming at you → draw its FBD → outcome plays immediately (**All right:** dodge + full counter; **Some wrong:** hit −1 HP + `ตีเบา`; **All wrong:** hit −1 HP, no counter).
**Compatibility:** Zero required new fields in `js/data/questions.js`; `js/core/grading.js`, `classroom/js/packs.js`, `classroom/js/editor/`, and Party v2 keep working.

---

## 1. Question = One Monster Move (Exact Physics)
Every question is framed as a **ท่าของมอน** frozen at one instant; the FBD subject is the projectile, trap, or monster body threatening the hero.
- **Free flight (`throw`) is used deliberately, not everywhere:** A blob/rock in mid-air has **only `W (270°)`** (no forward force `F` after release). Use 1 per stage to test the *"แรงส่งไปข้างหน้า"* (`EXTRA_FORCE`) misconception.
- **Full syllabus preserved:** Most moves freeze while forces are physically acting — sliding on rough/slick ground (`slide`: `W, N, f`), pushed/pulled at `0°/180°/angled` (`shove`: `W, N, F, f`), swinging or taut on 1–2 ropes (`swing`/`drop`: `W, T, U, F`), rolling or rope-held on an incline (`slope`: `W, N, T, f` at `ia°`), or colliding 2–3 bodies (`stack`: `P, Q` contact forces). `decompose` (`type:"D"`) reuses the same moves while asking for `sin`/`cos` components. All 5 topics and 17 mistake codes remain covered.

---

## 2. Outcome Tiers, Scoring & Party v2 Mapping
`js/core/grading.js` (`gradeAnswer`) needs **zero math changes** — its 3 existing `acc` bands map 1-to-1 to the 3 move outcomes (keeping `0.5` as the partial floor so placing only `W` on a 3–4 force question gives `acc ≤ 0.33` → no free counter):

| Tier | `acc` (`grading.js`) | Stage Outcome | Single-Player / Solo (`game.js`, `tactics.js`) | Classroom `scoreAnswer` (`server/game.js`) | Party v2 (`server/party.js`, keep all v2 rules) |
| --- | --- | --- | --- | --- | --- |
| **1. หลบพ้น + สวนเต็มแรง** | `≥ 0.999` (`correct`) | Dodge + full counter | 0 HP lost, `1.0×` counter, `streak++`, ult `+1` | Unchanged (`baseDmg * sSpeed * mStreak * mClass`) | 0 miss HP, counts for Team Rush (`≥ 80%`), Knight can save others, Priest heals `+2` & cleanses `ตีเบา` |
| **2. โดนเฉียด + สวนเบา** | `0.50–0.99` (`partial`) | Hit + weak counter | **−1 ❤️** (blocked by Shield/Fortress/Knight 1st shield) + **`ตีเบา`** (`×0.5` counter), `streak = 0`, ult `+0.5` | `Math.round(scoreAnswer * 0.5)` + sets `p.weak = 1` | **−1 chip HP** to party (capped at 1 even in S4–5) + **`ตีเบา`**; still counts toward Team Rush (avoids teammate blame); Knight saves `wrong` first, then `partial` |
| **3. โดนเต็มๆ + สวนไม่ได้** | `< 0.50` or no answer (`wrong`) | Hit, no counter | **−1 ❤️** (`−2` on Heavy/Sweep unless shielded), `dmg = 0`, `streak = 0`, ult `+0` | `0` damage, `streak = 0` | Full `−stageDmg` (`1` S1–3, `2` S4–5) unless saved by Knight; Lone Wolf uses free miss-shield or takes `stageDmg` |

- **`ตีเบา` debuff rule:** Applies `×0.5` to **this turn's staggered counter** AND persists for **1 following question** (`weak = 1`, non-stacking; expires after the next question resolves, or cleansed early by `heal` card / Priest heal). Does **not** stack multiplicatively with `exhausted` (`hearts === 0`, cap floor `×0.5`) so struggling players aren't locked out.
- **Party v2 HP & balance delta:** All Party v2 systems stay (shared HP `2×size`, Team Rush `≥ 80%`, Knight save, Priest `+2`, Mage `×1.15`, Boss Sweep `isSweep`, Lone Wolf `×1.28`, `+50%` stage refill). Only two additions: `partial` adds 1 chip HP + `ตีเบา`, and Priest heal cleanses `ตีเบา`. Re-tune `HP_FACTOR` slightly (`~1.40 → 1.25`) with the 20-bot sim when implementing.

---

## 3. Continuity: Each Stage Is One Escalating Boss Fight
Instead of separate story-slot text banners, every question is the monster's next attack on the same arena (`tier: 1` เปิดฉาก → `tier: 2` ท่าปกติ → `tier: 3` `⚠️ ท่าใหญ่` aligned with `isSweep`). Because each move is self-contained (telegraph → freeze → resolve), reordering by `Adaptive.pick` or custom packs never breaks continuity; `Adaptive.pick` prefers `tier === 3` on sweep turns and `tier === 1` on `qInStage === 1`, falling back to the full pool for weakness re-tests.

### Stage 1 — ราชาสไลม์ (ทุ่งเมือก · 12 Moves, `tol:12`, `type:"A"`)
*Preserves all 8 existing S1 IDs + 4 new moves. Angles: `0°` right, `90°` up, `180°` left, `270°` down.*

| Tier | ID | Move Name (`move`) | What the Monster Does → FBD Subject (`ob`) | Forces & Answer Key (`ex`) |
| :-: | --- | --- | --- | --- |
| 1 | `s1_move_spit` *(new)* | พ่นก้อนเมือก (`throw`) | ราชาสไลม์พ่นก้อนเมือกพุ่งโค้งใส่คุณ แช่แข็งกลางอากาศ (ไม่คิดแรงต้านอากาศ) → `goo_ball` | `[["W",270]]` (`bt:W,N,F,f` · ไร้แรงไปข้างหน้า!) |
| 1 | `s1_flat_rest` *(rw)* | ซุ่มรอจังหวะกระโดด (`slide`) | ลูกสไลม์ 4 kg หมอบนิ่งบนพื้นหญ้าเตรียมกระโดดใส่คุณ → `slime` | `[["W",270],["N",90]]` |
| 1 | `s1_hang_1` | หย่อนตัวลอบกัด (`drop`) | ราชาสไลม์หย่อนลูกสไลม์ 2 kg ลงมาจากกิ่งไม้ด้วยเส้นเมือกแนวดิ่งเหนือหัวคุณ → `slime_awake` | `[["W",270],["T",90]]` (`rp:[90]`) |
| 2 | `s1_flat_push_smooth_left` *(new)* | ผลักไถลเมือกลื่น (`shove`) | ราชาสไลม์พ่นเมือกลื่น (`sf:"goo"`) แล้วผลักลูกสไลม์พุ่งซ้ายใส่คุณด้วยแรง F (เร่งซ้าย) → `slime` | `[["W",270],["N",90],["F",180]]` (`fa:[180]`) |
| 2 | `s1_flat_pull_smooth` *(rw)* | ดูดลูกสไลม์บนเมือกลื่น (`shove`) | ราชาสไลม์ยิงเส้นเมือกลากลูกสไลม์ 5 kg ไปทางขวาบนแอ่งเมือกลื่น (เร่งขวา) → `slime` | `[["W",270],["N",90],["F",0]]` (`fa:[0],sf:"goo"`) |
| 2 | `s1_flat_slide_stop` *(new)* | ลูกสไลม์พุ่งไถลชะลอ (`slide`) | ราชาสไลม์ปล่อยลูกสไลม์ไถลซ้ายใส่คุณบนหญ้าฝืด ไม่มีแรงผลักต่อแล้ว กำลังชะลอตัว → `slime` | `[["W",270],["N",90],["f",0]]` (`bt:W,N,F,f` · ไร้ `F`!) |
| 2 | `s1_flat_pull_right_f` | ลากลูกสไลม์คืนบนดินฝืด (`shove`) | ราชาสไลม์ลากลูกสไลม์ที่สลบกลับขวาด้วยแรง F ความเร็วคงตัวบนถนนดินฝืด → `slime_ko` | `[["W",270],["N",90],["F",0],["f",180]]` (`fa:[0]`) |
| 2 | `s1_hang_wall_push` | ง้างสลิงเมือกยิง (`swing`) | ลูกสไลม์ห้อยเส้นเมือกเฉียงซ้าย 60° (`rp:[120]`) ราชาสไลม์ดึงรั้งขวาด้วยแรง F (`0°`) ก่อนดีด → `slime_awake` | `[["W",270],["T",120],["F",0]]` |
| 2 | `s1_hang_pull_left` *(new)* | เหวี่ยงสายเมือกซ้าย (`swing`) | ลูกสไลม์ห้อยเส้นเมือกเฉียงขวา 60° (`rp:[60]`) ถูกหนวดเมือกดึงตึงไปทางซ้าย (`180°`) → `slime_awake` | `[["W",270],["T",60],["F",180]]` |
| 2 | `s1_hang_2_horiz` | ขึงกับดัก 2 เส้น (`swing`) | ราชาสไลม์ขึงลูกสไลม์ 5 kg ด้วยเชือก 2 เส้น (`150°` และแนวราบ `0°`) เตรียมดีดใส่คุณ → `slime_awake` | `[["W",270],["T",150],["U",0]]` (`two:1`) |
| 3 | `s1_flat_push_left` | ⚠️ ดันราชาสไลม์ไม่ขยับ (`shove`) | ราชาสไลม์หนัก 300 N นอนขวางทางอยู่ คุณใช้โล่ผลักมันไปซ้าย (`180°`) แต่มันไม่ขยับเลย (พื้นหญ้าฝืด) → `mon_slime` | `[["W",270],["N",90],["F",180],["f",0]]` |
| 3 | `s1_hang_2_sym` | ⚠️ ทิ้งดิ่งสายเมือกคู่ (`drop`) | สไลม์ทหาร 10 kg ห้อยนิ่งเหนือปาร์ตี้ด้วยเส้นเมือก 2 เส้น (`45°`, `135°`) เตรียมตัดเชือกทิ้งทับ → `slime_awake` | `[["W",270],["T",45],["U",135]]` (`two:1`) |

### Stage 2 — ราชาก๊อบลิน (ป่ากับดัก · 12 Moves, `tol:12`)
*Preserves all 8 existing S2 IDs + 4 new moves. Incline `ia=θ` rises up-right → `N=90°+θ`, up-slope `θ`, down-slope `180°+θ`.*

| Tier | ID | Move Name (`move`) | What the Monster Does → FBD Subject (`ob`) | Forces & Answer Key (`ex`) |
| :-: | --- | --- | --- | --- |
| 1 | `s2_move_lob` *(new)* | ขว้างหินโค้ง (`throw`) | ราชาก๊อบลินเหวี่ยงก้อนหินโค้งข้ามพุ่มไม้ใส่คุณ แช่แข็งกลางอากาศ (ไร้แรงต้านอากาศ) → `boulder` | `[["W",270]]` (`bt:W,N,F,f`) |
| 1 | `s2_rope_60_30` | ห้อยเชือกรอบซุ่ม (`swing`) | ราชาก๊อบลินห้อยตัวกลางป่าด้วยเชือก 2 เส้น (`60°` และ `150°`) เล็งจุดโจมตี → `mon_goblin` | `[["W",270],["T",60],["U",150]]` (`two:1`) |
| 1 | `s2_rope_vert_wall` | กรงไม้ขึงดัก (`drop`) | ก๊อบลินขึงกรงไม้ไว้เหนือทางเดินด้วยเชือก `30°` และเชือกแนวราบซ้าย `180°` → `cage_wood` | `[["W",270],["T",30],["U",180]]` (`two:1`) |
| 2 | `s2_rope_37_53` *(rw)* | แขวนหีบกับดัก (`swing`) | ก๊อบลินขึงหีบเสบียงหนักไว้กลางอากาศด้วยเชือก `37°` และ `127°` เตรียมปล่อยหล่น → `chest` | `[["W",270],["T",37],["U",127]]` (`two:1`) |
| 2 | `s2_flat_angled_pull` | ชักเชือกเฉียงขวา (`shove`) | ก๊อบลินคล้องเชือกลากหีบกับดักไปทางขวาเฉียงขึ้น 37° ความเร็วคงตัวบนดินฝืด → `chest` | `[["W",270],["N",90],["F",37],["f",180]]` |
| 2 | `s2_flat_angled_push` | กดรถเข็นพุ่งชน (`shove`) | ราชาก๊อบลินออกแรงกดผลักรถเข็นพุ่งขวาเฉียงลง 30° (`330°`) ความเร็วคงตัวบนดินฝืด → `cart` | `[["W",270],["N",90],["F",330],["f",180]]` |
| 2 | `s2_flat_angled_pull_left` *(new)* | กระชากหีบพุ่งซ้าย (`shove`) | ก๊อบลินดึงหีบกับดักพุ่งซ้ายใส่คุณด้วยเชือกเฉียงขึ้นซ้าย 30° (`150°`) ความเร็วคงตัว → `chest` | `[["W",270],["N",90],["F",150],["f",0]]` |
| 2 | `s2_inc_30_smooth_rope` | หินบนลาดน้ำมัน (รั้งเชือก) (`slope`) | ก๊อบลินรั้งก้อนหินไว้บนลาดน้ำมันลื่น 30° (`sf:"oil"`) ด้วยเชือกขนานพื้น (`30°`) ก่อนตัด → `boulder` | `[["W",270],["N",120],["T",30]]` |
| 2 | `s2_inc_30_smooth_free` *(new)* | ตัดเชือกหินไถลลื่น (`slope`) | ก๊อบลินตัดเชือก! ก้อนหินไถลลงลาดน้ำมันลื่น 30° อิสระพุ่งใส่คุณ (ไร้ f และไร้เชือก) → `boulder` | `[["W",270],["N",120]]` (`sf:"oil"`) |
| 2 | `s2_inc_45_rope_15` | ลูกตุ้มหนามลาด 45° (`slope`) | ลูกตุ้มหนามบนลาดน้ำมันลื่น 45° มีเชือกรั้ง 15° เหนือผิวลาด (`60°`) ก่อนปล่อยกลิ้ง → `spiked_ball` | `[["W",270],["N",135],["T",60]]` |
| 3 | `s2_inc_37_friction_rest` | ⚠️ จังก้าบนเนินชัน (`slope`) | ราชาก๊อบลินยืนจังก้านิ่งบนเนินดินฝืด 37° เตรียมกระโจนใส่ทั้งปาร์ตี้ (รองเท้าเกาะพื้น) → `mon_goblin` | `[["W",270],["N",127],["f",37]]` |
| 3 | `s2_inc_30_rough_pull_up` *(new)* | ⚠️ ชักกรงหนามขึ้นเนินทิ้ง (`slope`) | ราชาก๊อบลินออกแรงดึงกรงไม้ขึ้นเนินดินฝืด 30° ด้วยเชือกขนานพื้น (`30°`) ความเร็วคงตัว → `cage_wood` | `[["W",270],["N",120],["T",30],["f",210]]` |

---

## 4. Cheap Reusable Animation (No Character Design Needed)
Built on existing `js/stage/` (320×180 pixel canvas, `DH.Puppet` for King Slime, static sprite fallback for S2–5, neutral hooded hero silhouette or current avatar, generic hit-flash counter — zero job animations needed yet). **6 move-type templates** cover all 60+ bank questions and every teacher question:

| Template | Motion (driven by question numbers `ia, rp, fa, sf`) | 3 Endings (after FBD submit) |
| --- | --- | --- |
| `throw` | Monster wind-up → parabolic arc (`y = y₀ − v_y t + ½gt²`) → freeze mid-air | **All right:** hero ducks, blob splats behind, golden counter-flash on monster · **Partial:** clips hero (`−1 ❤️`, `ตีเบา`), dim counter-spark · **Wrong:** direct splat (`−1 ❤️`, no counter) |
| `slide` | Object slides horizontally (`ease("out")` on rough turf, linear on `goo/ice/oil`) or crouches pulsing → freeze | Same 3 endings: leap over + counter / grazed + weak counter / bowled over |
| `shove` | Monster pushes/pulls along `fa[0]` angle (visible push wave or pull tendril) → freeze | Same 3 endings: deflect + counter / pushed back + weak counter / slammed |
| `swing` | Anchor(s) at exact `rp[]` angles; object swings (`StagePhys.swing`) or pulls taut along `fa[0]` → freeze | Same 3 endings: duck under arc + counter / clipped + weak counter / smacked |
| `drop` | Object hangs on `rp:[90]` (or 2-rope hoist) directly above hero, rope trembling → freeze | Same 3 endings: sidestep before drop + counter / grazed + weak counter / squashed |
| `slope` | Ramp drawn at exact `ia°` (`sf` texture), optional rope at `rp[0]`, object slides/poises → freeze | Same 3 endings: vault off ramp + counter / clipped + weak counter / flattened |
| *(Multi `stack`)* | Reuses `shove` (flat) or `slope` (`ia°`) drawing 2–3 contacting bodies (`ws`/`b2`/`b3`) | Same 3 endings |

---

## 5. Zero-Friction Teacher Editor (`classroom/js/editor/qform.js`)
Teachers author questions **exactly as today** (no new required fields; old custom packs keep working). One optional dropdown is added to Section 1 ("ฉาก"): **`ท่าของมอน`** (default **`อัตโนมัติ`**; optional overrides: `ขว้างกลางอากาศ`, `ไถลพื้น`, `ผลัก/ดึง`, `โหนเชือก`, `หย่อนทับ`, `ไถลทางลาด`).

### Auto-Derivation Table (`deriveMove(q)`, top-to-bottom)
| Priority | Existing Question Fields | Derived Move Type | Stage Parameters Used |
| :-: | --- | --- | --- |
| 1 | `q.move` set by teacher (not `""`) | `q.move` | All matching scene params |
| 2 | `q.k === "ws"` or `/^b/.test(q.k)` | `stack` (`slope` if `ia`, else `shove`) | `ia`, `ob`, `sf` |
| 3 | `q.k === "inc"` | `slope` | `ia`, `sf`, `rp`, `fa`, `ob` |
| 4 | `q.k === "r"` & `rp.length === 1` & `rp[0] ≈ 90°` & no `fa` | `drop` | `rp:[90]`, `rs`, `ob` |
| 5 | `q.k === "r"` (all other 1- or 2-rope setups) | `swing` | `rp[]`, `rs`, `fa`, `ob` |
| 6 | `q.k === "flat"` & `fa.length > 0` | `shove` | `fa[0]`, `sf`, `ob` |
| 7 | `q.k === "flat"` & `ex` has ONLY `W` (no `N/T/F/f`) | `throw` | `ob` (mid-air arc, no ground) |
| 8 | `q.k === "flat"` (default: `W+N` or `W+N+f`) | `slide` | `sf`, `ob`, `ex` (moving if `f` present) |

### 3 Editor Edge Cases & Fixes
1. **Free-flight question made with `k:"flat"` (`ex:[["W",270]]`):** Today `qform.js` only offers `flat`/`inc`/`r`, so a teacher draws a tossed ball in `flat` with only `W`. Left alone, the board would show a floor underneath (misleading students into adding `N`). **Fix:** Priority 7 auto-derives `throw` (sky-only intro animation); in `qform.js`, hint the teacher *"โจทย์กลางอากาศ — เลือกท่า 'ขว้างกลางอากาศ' เพื่อซ่อนพื้น"* so hiding the floor is driven by `q.move === "throw"` (never by inspecting `ex` on the client, which would leak the answer).
2. **Teacher picks the stage's own boss as `ob`** (e.g. `stage:1` + `ob:"mon_slime"`): Spawning King Slime as both attacker and projectile creates a twin clone. **Fix:** If `ob` matches the stage boss (`mon_slime` in S1, `mon_goblin` in S2, etc.), templates set `selfMove = true` and animate the boss body itself sliding/lunging/hanging.
3. **Rightward `fa:[0]` in `flat` mode** (monster stands on the right, hero on the left): Pushing rightward *away* from the hero looks backwards. **Fix:** When `fa[0]` is within `±60°` of `0°`, `shove` renders the monster **yanking** the object rightward toward itself with a rope/goo tendril (exact `0°` physics preserved, reads naturally as a boss mechanic).
