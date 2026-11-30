# Battle Mechanic Redesign Proposal — *Dragon Hero: FBD Quest*

> T1 design options to make every physics question feel like real combat (monster acts → solve with physics → hero attacks), shine in whole-class projector + phone play, prove learning over luck, and run in 30–60 s.

## 1. Honest Critique of the Current Loop (`index.html?lab=1` & `stage-lab.html`)

Playtesting `index.html?lab=1` (including at 390 px mobile width) and all scenes in `stage-lab.html` reveals five structural flaws:

1. **FBD and action are mechanically disconnected.** On defend beats (`js/core/game.js:313`), a 0% garbage FBD still survives unharmed (`"รอด!"`) if the player clicks the right 1-of-3 button; conversely, a 100% FBD loses a heart on a misclick. Drawing forces feels like a homework tax stapled onto a 3-choice quiz.
2. **3-choice buttons invite 33% luck and rote memorization** (Advisor #5). After one run, players memorize "cut left / cut thread / pour goo / guard up" without reading forces.
3. **Two disconnected worlds and heavy mobile scroll (~1,500 px).** One beat stacks HUD → monster HP → turn banner → 320×180 stage → ultimate bar → orphaned tactic cards → quest text → a *second* FBD board with a different King Slime sprite → force buttons → 3 action buttons → Submit. On phones, you cannot see the stage while drawing, nor the FBD while picking an action, and the timer ticks while scrolling.
4. **Jobs are cosmetic verb swaps** (Advisor #1). Warrior vs. Mage swaps `"ฟัน"` to `"ยิงลูกไฟ"` on `cut`/`guard`, while half of Stage 1's actions (`kind: "move"`) ignore job entirely. Solo passives give no team meaning.
5. **No whole-class resolution.** With 35 phones picking different actions, the current beat design has no rule for what animates on the projector, how jobs help teammates, or how rounds stay under ~45 s (currently ~55–75 s with outcome + 10 s reveal).

---

## 2. Three Mechanic Options

### Option A — **Force-Manipulation Duel** *(Draw FBD → Cut or Counter a Force on the Same Board)*
**Core idea:** Delete multiple-choice buttons. You fight by **mapping the real forces**, then **breaking or balancing equilibrium directly on those vectors**—either **✂️ Cut/Nullify** one drawn force, or **🛡️ Inject 1 Hero Force** at an angle.

- **One round step-by-step:**
  1. **Threat / Opening (2 s):** Monster acts on the 320×180 stage and freezes at the critical instant.
  2. **Step 1 — Force-Eye (`ตาเวท`, ~20 s):** Drag existing forces (`W, N, T, f, F`) onto one compact board.
  3. **Step 2 — Physics Move (`ลงมือ!`, ~8 s):** On the *same board*, tap **✂️ ตัด/ลบแรง** on one arrow you drew (e.g., cut `T₂` or wipe `f` with goo) *or* aim **1 Hero Counter-Vector** (`🛡️ ต้าน / ⚔️ ดัน`).
  4. **Resolution (2.5 s):** Physics evaluates the resultant $\Sigma\vec{F}$. You cannot cut a force you failed to draw, nor block a force from the wrong angle. Both right → full job attack/parry hits the boss. Right FBD + wrong move → glancing blow (logged as *"knows forces, missed application"*). Wrong FBD → monster hits; brief overlay flags the missing/wrong arrow.
- **Jobs (whole-class Raid Squad + solo flair):** **⚔️ Warrior / 🏹 Archer** deal ×1.4 Boss HP damage on Attack turns; **🛡️ Knight**'s right Defend raises a Class Barrier softening hits for classmates who missed; **🔮 Mage** accuracy charges Party Resonance (+damage combo / reveals angle ticks); **✨ Priest** heals shared **Party HP** on right turns.
- **Whole-class (projector + phones):** Projector shows live 320×180 stage, Boss HP vs. Party HP, and the 5-job party; phones show *only* the compact Force Board (fits 1 screen, zero scroll). Projector animates the class's dominant vector move + `% รอด / % โดน` bar and job triggers; phones show personal feedback + Hooky's 1-line fix.
- **Time / question:** **30–40 s.** **Build cost:** **Medium** (reuses `js/stage/`, `fbd-board.js`, `grading.js`, `server/game.js`; adds 2nd-step cut/counter vector mode + Raid Party HP/job triggers).

### Option B — **Live Interactive Stage** *(Draw FBD → Tap Canvas Hotspot; Sim Plays YOUR FBD)*
**Core idea:** Keep spatial choices (left/right rope, pit, overhead guard), move them **onto the 320×180 canvas as tappable hotspots**, and **simulate what your drawn FBD predicts**.

- **One round step-by-step:** (1) Monster freezes; glowing hotspots appear on stage (2 s). (2) Student draws FBD and taps a canvas hotspot (~30 s). (3) **Wrong FBD overrides a lucky tap:** e.g., drawing `f` on slick goo causes your phantom `f` to shatter on stage before you slide into King Slime; both right fires your job animation at that hotspot (3 s).
- **Jobs & whole-class:** Same 5-job Raid Squad on projector; projector replays the majority hotspot plus a split badge of how many got caught by wrong FBDs.
- **Time / question:** **35–45 s.** **Build cost:** **High** (canvas hotspot hit-testing + responsive tap UI + custom wrong-FBD consequence branches per template).

### Option C — **Fast Arcade FBD Raid + Boss Finisher** *(3 Rapid FBD Counter Rounds + 1 Climax Puzzle)*
**Core idea:** Maximize **Kahoot speed**. Rounds 1–3 have **one single action** (draw the FBD to parry and counter-attack immediately); Round 4 is **one dramatic Boss Finisher puzzle** per stage.

- **One round step-by-step:** (1) **Rounds 1–3 (25–30 s each):** Monster attacks in a story scene; drawing the FBD casts Sage Newt's Force-Eye counter. Perfect FBD → job parry + counter-strike; missing a force triggers a mistake-specific hit callout (`"ลืมแรง N!"`). (2) **Round 4 Finisher (~40 s):** Boss is cornered (ropes / spike pit); class draws FBD + live tug-of-war vote bar on projector executes the KO trap.
- **Jobs & whole-class:** Fastest projector cadence; 5-job Raid Squad triggers every round; phones only show the FBD board on Rounds 1–3, adding the vote strip only on Round 4.
- **Time / question:** **25–30 s** (normal), **40 s** (finisher). **Build cost:** **Low–Medium** (minimal changes to `fbd-board.js` and `server/game.js`; adds mistake reactions + 1 finisher per stage).

---

## 3. Recommendation & Alignment with Advisor + Owner Goals

**Recommend Option A (Force-Manipulation Duel)**, combined with **Option C's lean Raid HUD** (dropping orphaned solo tactic cards on beat screens so phones never scroll). Clickable throwaway mock: `prototypes/force-duel-mock.html`.

- **Why Option A:** Option C risks feeling like the old FBD quiz for 75% of rounds; Option B is costly to author across 5 stages. Option A turns **every single round** into physical combat ("find the forces → break or counter one"), fits one phone screen, eliminates 33% MCQ luck, and scales cleanly across ropes, ramps, friction, and multi-body bosses.
- **Answers all constraints:**
  - *Advisor #1 (Whole-class + meaningful jobs):* Shared Boss HP vs. Party HP Raid where all 5 jobs contribute distinct co-op effects on the projector every round.
  - *Advisor #2 & #3 (Story-integrated physics):* Every beat opens with the boss acting in the world; the FBD subject *is* that scene's boulder, hero, or boss.
  - *Advisor #4 & #5 (End summary + skill vs. luck):* Vector-only input cuts random guessing to **<2%**. Tracking **two separate signals** (*Identify Forces* vs. *Manipulate Physics*) across **repeated concept transfer** (e.g., slick goo in Stage 1 → oiled ramp in Stage 2 → ice slope in Stage 3) powers a **Learning Curve** card in `summary.js` and classroom CSV (`ครั้งแรกพลาด → โจทย์ต่างฉากถูกซ้ำ 2/2 = ชำนาญจริง`).
  - *Owner (Game feel, pixel art, fast, `file://`):* Alternating threats and hero attacks, automatic grading, ~35 s rounds, zero `fetch`, reuses our 320×180 pixel stage and puppets.

---

## 4. Worked Stage 1 Examples (King Slime — Meadow)

| Option | Stage 1 Situation (Story Context) | Right Input & Outcome | Wrong-Physics Consequence |
| --- | --- | --- | --- |
| **A (Force-Manipulation Duel)** | **⚔️ Attack:** 10 kg boulder hangs by `T₁` (45° right) and `T₂` (135° left); King Slime sits under `T₁`'s anchor.<br>*(🛡️ Defend: mini-slime's thread snaps overhead → draw `W` 270°, drag `🛡️` counter to 90° UP.)* | **1. Draw boulder FBD:** `W` (270°), `T₁` (45°), `T₂` (135°).<br>**2. Tap `✂️ ตัดแรง` on `T₂` (135°).**<br>→ Remaining `W + T₁` swings boulder right into King Slime with your job's cut VFX! | Cut `T₁` → swings left (miss). Cut both → drops straight down (miss). Omitted `T₂` from FBD → cannot target `T₂`; move fizzles. |
| **B (Live Interactive Stage)** | **🛡️ Defend:** King Slime hauls you right (`F` 0°) with a goo thread while you stand on slick slime goo (no friction). | **1. Draw hero FBD:** `W` (270°), `N` (90°), `F` (0°) *(no `f`)*.<br>**2. Tap glowing thread hotspot on stage.**<br>→ `F` vanishes; hero stops and counters. | Drawing `f` (180°) + tapping ground → phantom `f` shatters (`"พื้นลื่น ไม่มี f!"`), hero slides into King Slime (`-1 ❤`). |
| **C (Fast Raid + Finisher)** | **🛡️ Round 2:** Mini-slime dangles on a fraying thread overhead.<br>**⚔️ Round 4 Finisher:** King Slime sits on rough grass beside a spike pit (pushed left `F` 180°, held by `f` 0°). | **R2:** Draw `W` (270°), `T` (90°) → instant overhead job guard + counter-hit.<br>**R4:** Draw `W, N, F (180°), f (0°)` + class votes `🧪 ราดเมือกลบ f` → slides into pit (Boss KO). | R2: adding `N` aims guard low → mini-slime bonks head (`"ลอยอยู่ ไม่มี N!"`). R4: voting "press down" raises `N` & `f`, slime won't budge. |
