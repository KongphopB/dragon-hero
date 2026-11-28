# New Game Direction — *Dragon Hero: FBD Quest* (Owner-Approved Pivot)

> Written for the lead after the owner reviewed T2 (`prototypes/job-attack-mock.html`) and aligned on a new direction combining the **University Advisor's Consult (23 Nov)** and **High-School Teacher** feedback.

---

## 1. Owner Verdict on T1 & T2 — Why We Are Pivoting Back to `main`'s Core

- **Rejected T1 (3-choice / cut-force) and T2 (sword slash / bow artillery):** Too slow and game-mechanical in the wrong way for Thai high-schoolers. The owner judged the existing `main` version on GitHub (fast Kahoot-style classroom RPG + pure FBD drawing) **more fun to actually play**.
- **Root insight:** The problem with `main` was **not** the core FBD-battle rhythm—it was the 4 specific gaps flagged in Consult 23 Nov:
  1. Solo-only jobs felt pointless; whole-class Kahoot play is much stronger.
  2. Questions looked like disconnected grey boxes ("ช็อตฟีล") instead of belonging to the adventure world.
  3. Storyboard and question content need to be woven together from Stage 1 to the Dragon.
  4. The end screen is already a highlight, but needs **behavioural proof of real learning (not luck)** via repeated transfer checks and a **learning-curve graph** (not "1 right out of 10 = improved").
- **High-school teacher input:** Teachers also want the **RPG adventure feel** and **single-player must remain playable** (for homework/self-practice), alongside classroom multiplayer.

---

## 2. Approved Core Design: Fast FBD RPG + Flexible Classroom Modes

### A. Core Gameplay Loop (Shared by Classroom & Single-Player)
- **Pure FBD drawing only** — remove extra 3-choice action buttons and 2-step weapon aiming mini-games. Keep rounds snappy (~20–30 s/question) so a whole class stays energized.
- **5-Stage Storyboard + In-World Physics Questions (Zero "ช็อตฟีล"):**
  - Every question is a live situation caused by the stage's monster (e.g., Stage 1: King Slime pulling on slick goo / hanging boulder; Stage 2: Goblin King rolling a boulder down an oiled 30° slope / dragging a treasure chest; Stage 3: Fenrir on ice / mushroom sled; Stage 4: Orc Warlord stacked crates / wrecking ball; Stage 5: Ancient Fire Dragon hanging Sage Newt's cage over lava).
  - The FBD board shows the **exact in-world object, surface, and biome** from that story beat—never a generic box.
  - After answers lock, the battle stage resolves visually (right FBD → dodge/counter-attack with job VFX; wrong FBD → hit by the monster's trap, with funny named reactions on the projector).

### B. Classroom Multiplayer Modes (Primary Showcase — Fair for Both Party & Solo Students)
When creating a classroom room, the teacher chooses the mode:
1. **⚔️ Individual Arena (Kahoot-style — `แข่งเดี่ยวทั้งห้อง`):** Everyone plays solo on equal footing, competing on the individual leaderboard while damaging the boss together (with class-wide shield threshold as on `main`).
2. **🛡️ Guild / Party Raid (`โหมดปาร์ตี้/กิลด์`) — WITH `🐺 ฉายเดี่ยว (Lone Wolf)` Opt-In:**
   - Students who want a group join a **2–5 player party** and divide real RPG roles:
     - **⚔️ Warrior / 🏹 Archer:** primary party damage & speed-crit MVP.
     - **🛡️ Knight:** accurate answer raises a party shield absorbing a hit for a teammate who missed (protects party streak/score).
     - **🔮 Mage:** consecutive accurate answers trigger a party damage multiplier / reduce decoys for teammates.
     - **✨ Priest:** accurate answer heals shared party HP after boss attacks.
   - Students who do **not** want a group (or are left over) tap **`🐺 ฉายเดี่ยว (Lone Wolf)`** in the same room—**never forced into a group, never disadvantaged**:
     - **Fair scoring:** Guild rankings use **per-player average** (not raw sum); the Top-10 Individual leaderboard is strictly 1v1.
     - **Lone Wolf balance buff (`🐺 ฉายเดี่ยว`):** Automatic compensation for lacking teammates: `+15–20%` base damage (offsets Mage buff) + `1 free error shield per stage` (offsets Knight) + faster ultimate charge. Small parties (2–3 players) also get scaled buffs so partial teams stay competitive.
3. **🏃 Self-Paced (`ทำตามจังหวะตัวเอง`):** Kept as-is for independent class practice.

### C. Single-Player RPG (`index.html`, `file://`-safe)
- Kept fully playable (meets high-school teacher need for RPG solo play/homework) with the exact same 5-stage storyboard, in-world FBD questions, job flair/ultimates/cards, and the upgraded learning-curve summary screen.

---

## 3. Upgraded End Screen & Proof of Real Skill (Advisor Points #4–5)

Upgrade the already-praised summary screen (student phone, teacher projector, and CSV export) with rigorous anti-luck mastery tracking:
1. **Repeated Cross-Scenario Verification (Transfer, Not Memorization):**
   - When a student misses a concept (e.g., draws friction `f` on slick goo in Stage 1, or draws `N` vertically on a slope), the adaptive picker schedules that **same physics concept in a different story scene/angle** later (e.g., oiled ramp in Stage 2, ice slope in Stage 3) so rote memorization fails.
2. **Behavioral Telemetry per Question:**
   - Log per-force accuracy, mistake codes, **time-to-answer**, and **edit/re-drag count** (separates confident mastery from frantic trial-and-error).
3. **Explicit 3-Tier Mastery Criterion per Topic** *(explicitly avoids counting 1/10 right as "improved")*:
   - 🔴 **ยังไม่นิ่ง / เสี่ยงเดา (Unstable / Guessing):** low accuracy, or a single isolated right answer followed by repeating the same error.
   - 🟡 **กำลังพัฒนา (Improving):** missed early, then solved the concept correctly after reveal on a fresh scenario.
   - 🟢 **เข้าใจจริง (Mastered):** **≥ 2–3 consecutive correct answers** on that concept across different scenes/angles.
4. **Visual Learning Curve Graph (`กราฟพัฒนาการ`):**
   - Line chart on the summary screen plotting accuracy & stability from start → end of the run (plus cross-session trend across attempts stored in `localStorage` / teacher CSV), alongside a 5-topic mastery breakdown (`พื้นราบ`, `แรงเสียดทาน`, `แรงตึงเชือก`, `พื้นเอียง`, `วัตถุซ้อน`).

---

## 4. Reuse Notes for Lead Task Planning

- **Already built & ready to reuse:** `js/data/story.js` (draft 5-stage story), `js/data/prop-sprites.js` + themed `js/ui/fbd-board.js` (in-world props & biome backdrops), upgraded 16-bit `js/stage/` + King Slime puppet (great for short 2–3 s story/outcome clips), and `server/` + `classroom/` WebSocket architecture.
- **Can be retired / left unused:** `?lab=1` 3-choice action system (`js/core/beats.js`, `js/data/beats-stage1.js`) and throwaway mocks (`prototypes/force-duel-mock.html`, `prototypes/job-attack-mock.html`).
- **Suggested build epic order for lead:** (1) Storyboard + full in-world question pass across Stages 1–5 (zero grey boxes); (2) Classroom Party/Guild mode + `🐺 ฉายเดี่ยว (Lone Wolf)` balance + room mode toggle; (3) Behavioral telemetry + cross-scenario mastery rules + Learning Curve chart on Solo & Classroom end screens + CSV; (4) Stage battle animations/cutscenes wired to FBD outcomes.
