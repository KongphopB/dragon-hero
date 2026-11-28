# Job-Specific Weapon Attacks — *Dragon Hero: FBD Quest*

> T2 design doc (≤ 2 pages). Every round has two tight beats on a single no-scroll phone screen + projector Raid HUD (Boss HP vs. Party HP):
> **1. 🛡️ Monster Attacks** — scene freezes; student draws the FBD only (no action buttons). Right FBD = dodge/block; wrong = get hit.
> **2. ⚔️ Hero Counter-Attacks** — each job fights with its own weapon via direct touch/mouse physics (no multiple choice).

---

## 1. Locked Jobs: Swordsman & Archer (with Drag-Aim Evaluation)

### ⚔️ Swordsman — Direct Physics Slash (Locked)
- **Interaction:** Drag directly across/from the monster on the stage to set slash **angle $\theta$** and **force $F$** (capped at weapon max $F_{\max}$). Release → hero dashes and slashes.
- **Physics:** Normal force shifts with vertical slash component: $N = \max(0, mg - F\sin\theta)$ on flat ground (or $mg\cos\alpha - F\sin\theta$ on slope $\alpha$), giving $f_{\max} = \mu N$. Horizontal push is $F_x = F\cos\theta$. The monster is knocked off balance into the pit/spikes only when $F_x > f_{\max}$ (e.g., slashing downward increases $N$ and $f_{\max}$ → blocked; an angled upward slash reduces $N$ and wins).
- **Worked Stage 1 (King Slime):** King Slime ($m = 30\text{ kg}, W = 300\text{ N}$) sits on rough grass ($\mu = 0.5$) beside a spike pit to the right; sword cap $F_{\max} = 160\text{ N}$. Flat max $f_{\max} = 150\text{ N}$. Slashing downward at $-25^\circ$ ($160\text{ N}$) raises $N = 368\text{ N} \Rightarrow f_{\max} = 184\text{ N} > F_x = 145\text{ N}$ (**blocked**). Slashing upward-right at $+25^\circ$ ($160\text{ N}$) lowers $N = 232\text{ N} \Rightarrow f_{\max} = 116\text{ N} < F_x = 145\text{ N}$ (**net $+29\text{ N}$ → knocks King Slime into spikes!**).

### 🏹 Archer — Parabolic Artillery + Flight FBD (Locked + Feasibility Critique)
- **Interaction:** (a) Quick **Flight FBD** of the arrow mid-air (**only `W` down 270°** — exposes the classic *"forward force in flight"* misconception). Right FBD unlocks a **short Force-Sight arc** (first 38% of parabola); wrong FBD = shoot blind. (b) Pull back from the archer and release; arrow flies under real gravity $x(t)=x_0+v_0\cos\theta\cdot t,\; y(t)=y_0-v_0\sin\theta\cdot t+\tfrac{1}{2}gt^2$ over obstacles onto the boss.
- **Honest evaluation of drag-aim on phones (35 students, 30–60 s):**
  - *Risks:* (1) A thumb pulling on a 390 px canvas obscures the hero; (2) pixel-exact hitboxes cause frustrating 3 px misses and turn into trial-and-error rather than physics; (3) drawing FBD + aiming must stay ≤ 35 s.
  - *Closest fix (keeps exact pull-back-and-release + visible flight):* Allow **pull-anywhere** on the canvas (not just on the tiny archer sprite) with a live `θ° / v` HUD readout, cap to **1 shot per beat** (no spam), use **generous tiered hitboxes** (bullseye 100%, body hit 70%, close graze 30%), and show the **short 38% Force-Sight arc** on a right FBD so students read gravity's bend without receiving a free landing marker.
- **Worked Stage 1 (King Slime):** Distance $\Delta x = 18\text{ m}$ (`180 px` at `10 px/m`), stone wall at $x = 10\text{ m}$ ($h = 5.2\text{ m}$), $g = 10\text{ m/s}^2$. Right FBD = `W` only (270°). Pull back to $\theta \approx 55^\circ, v_0 \approx 14\text{ m/s}$: at $x = 10\text{ m}$, $t = 1.25\text{ s}, y = 6.5\text{ m} > 5.2\text{ m}$ (clears wall) and lands at $R = \frac{14^2\sin 110^\circ}{10} \approx 18.4\text{ m}$ (hits King Slime!).

---

## 2. Designs for Mage, Knight & Priest (2 Physics Options Each)

| Job | Option 1 (Recommended) | Option 2 (Alternative) | Stage 1 Worked Example (King Slime, Option 1) |
| --- | --- | --- | --- |
| **🔮 Mage** *(Staff)* | **M1 — Resultant Arcane Blast (Vector Sum / `sin·cos`):** Boss holds a magic ward or pushes back with 1–2 known forces shown on stage. Drag your **spell vector $\vec{F}$** (angle + power) so its component **overcomes or balances the exact axis** (e.g., cancel a $37^\circ$ diagonal push or clear $mg\sin\theta$). *Pure `sin/cos` decomposition + vector addition.* | **M2 — Frost-Then-Blast (Friction Control):** First swipe the ground under the boss with Frost ($\mu: 0.5 \to 0.05$), *only if* your FBD identified friction `f`; then drag a straight Magic Bolt. Raw bolt ($110\text{ N}$) fails on rough ground ($f_{\max}=150\text{ N}$) unless Frost was applied. | King Slime braces behind a slime-boulder on a $37^\circ$ meadow slope ($m=10\text{ kg}, \mu=0$): slope pull $mg\sin 37^\circ = 60\text{ N}$. Drag Mage beam **up-slope at $37^\circ$** with $F > 60\text{ N}$ (e.g. $80\text{ N}$) to shove the boulder back into King Slime. |
| **🛡️ Knight** *(Tower Shield)* | **K1 — Angled Shield Deflect (Normal Force $\vec{N}$):** Boss hurls a boulder/slimeball; drag to **tilt your Tower Shield plane** so its Normal force $\vec{N}$ (perpendicular to shield face) reflects the incoming projectile straight back into the boss! *Teaches perpendicular $\vec{N}$ and slope angles directly.* | **K2 — Multi-Body Shield Ram (Contact Force $P$):** A heavy crate ($m_A$) blocks King Slime ($m_B$) on rough ground. Drag horizontal charge force $F$ so contact force $P$ between A & B accelerates both ($F > \mu(m_A+m_B)g$). Slashing down increases $N$ and stalls. | King Slime drops a heavy slimeball straight down ($270^\circ$) while standing right of the hero. Tilt Knight shield to **$45^\circ$** (so $\vec{N}$ points at **$45^\circ$ up-right**) → slimeball deflects horizontally right into King Slime! |
| **✨ Priest** *(Holy Staff)* | **P1 — Light Tether & Tension Snap (`T` + `sin·cos`):** Drag a **beam of light** from an overhead anchor (tree/arch) to a hanging hazard or boss to form a **Tension tether $\vec{T}$** at angle $\theta$ (max safe tension $T_{\max}$). Too flat makes $T = \frac{W}{2\sin\theta} > T_{\max}$ (snaps!); right angle yanks the boss off balance or drops a holy bell onto it. | **P2 — Scales of Equilibrium ($\Sigma\vec{F}=0$ Smite):** Boss tilts a suspended stone bridge/scale; drag a **Light Pillar force** (position/angle) to restore $\Sigma F_x = 0, \Sigma F_y = 0$, unlocking a Holy Smite beam + Party HP heal. | King Slime sits under a $10\text{ kg}$ ($100\text{ N}$) crystal held by one anchor; Priest's tether snaps if $T > 160\text{ N}$. Drag tether at $\theta \ge 45^\circ$ ($T_y = T\sin 45^\circ \Rightarrow T \approx 141\text{ N} \le 160\text{ N}$) to swing & slam King Slime without snapping the beam! |

---

## 3. Automatic Grading & Two Learning Signals (Skill vs. Luck)

Every round logs **two separate scores** (feeding the end-screen Learning Curve and teacher CSV, answering Advisor #5):
1. **Signal 1 — Identify Forces (`FBD`, 0–100%):** Graded automatically by existing `DH.Grading.gradeAnswer` ($\pm 12^\circ$ angle tolerance, missing/extra force penalties). Decides Defend survival (≥ 100% = clean dodge/block; 50–99% = graze; < 50% = hit) and Archer's aim-guide unlock.
2. **Signal 2 — Use Physics (`Weapon`, 0–100%):** Pure continuous physics—**zero multiple choice (<2% guess rate)**:
   - **Swordsman / Mage (M1) / Knight (K2):** Compute exact $F_{\text{net}}$ from dragged `(F, θ)`. $F_{\text{net}} \le 0$ = blocked (`0%`); $0 < F_{\text{net}} < F_{\text{crit}}$ = knockback hit (`60–90%`); $F_{\text{net}} \ge F_{\text{crit}}$ (knocked into pit/hazard) = **Critical (`100%`, ×1.4 dmg)**.
   - **Archer:** Simulated landing distance `d` from boss centre (`d ≤ 14 px` = Bullseye `100%`; `d ≤ 26 px` = Hit `70%`; wall/miss = `0%`). Right flight-FBD adds `+25%` damage multiplier on hit.
   - **Knight (K1) / Priest (P1):** Angular window on deflection/tether angle ($\pm 8^\circ$ = `100%`, $\pm 16^\circ$ = `65%`; snapped tether or wrong quadrant = `0%`).

---

## 4. Whole-Class Raid Mode (Projector + Phones, 35–45 s / Round)

- **Shared Scene Data:** One stage beat stores shared physical geometry (`bossMass`, `mu`, `pitX`, `wallRect`, `anchors`, `slopeDeg`) so **all 5 jobs fight on the exact same battlefield** with different weapon mechanics—no splitting the class into separate questions.
- **Beat Flow:**
  1. **🛡️ Defend (18 s):** Projector freezes monster attack; every phone draws FBD only. Reveal flashes class `% รอด`; missed students subtract from shared **Party HP** (Priests who scored 100% heal Party HP; Knights absorb part of the hit!).
  2. **⚔️ Counter-Attack (18 s):** Every phone unlocks its job's drag-weapon right on the compact canvas (fits 390 px, zero scrolling).
  3. **Team Combo Replay (4 s on Projector):** All 35 students' submitted vectors play **together on the projector**—Swordsmen dash-slash in waves, a volley of real parabolic Arrows arcs over the wall, Mage beams, Knight deflections, and Priest tethers strike King Slime in one synchronized 320×180 pixel climax! Boss HP drops from the combined team damage, while each phone shows the student's personal physics readout (`F_x vs f_max`, trajectory, and mistake code).
