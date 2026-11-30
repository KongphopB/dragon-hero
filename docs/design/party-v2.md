# Party v2 & Removing the Class Shield — Design Review (`T6.2`)

> Design review for the owner & lead (no code changes). Goal: make being in a party **visibly and mechanically matter** on the projector, and remove the Class Shield (`SHIELD_RATE`) in every mode so HP loss, 🛡️ Knight, and ✨ Priest genuinely drive survival.

---

## 1. Honest Review of the Two Party Ideas

### Idea A — ⚡ Party Combo (`×1.5` when everyone passes)
**Verdict: Great idea — but the naive "100% strict all-pass = ×1.5" version has two serious classroom traps. Ship the softened version below instead.**

| Risk | What happens with naive "strict all-pass ×1.5" | Recommended fix (**Team Rush / คอมโบปาร์ตี้**) |
| --- | --- | --- |
| **Blaming a weak student** | One missed arrow drops the whole party from `×1.5` to `×1.0`. High-school teammates immediately point fingers at whoever missed. | **≥ 80% effective pass** + **🛡️ Knight covers 1 miss**: in a 5-person party, 4/5 right still fires the combo (and a passing Knight covers a 2nd miss!). When a combo misses, show `"ขาดอีก 1 คน!"` — **never name who broke it**. |
| **5-person vs 2-person unfairness** | At 70% skill, a 2p party hits strict all-pass **49.0%** of turns (`score 2,808`), while a 5p party hits only **16.8%** (`score 2,130`) — **2p beats 5p by +32%!** | **Scale combo bonus with party size**: `2p → ×1.25`, `3p → ×1.35`, `4p → ×1.45`, `5p → ×1.50`. Larger parties earn the biggest spectacle (`⚡ คอมโบเต็มทีม ×1.5!`), while 2p parties can't farm `×1.5` every other question. |
| **Offline / didn't answer** | One dropped phone permanently breaks the combo. | **Denominator = active members** (online or submitted this question). Offline players don't count; an online non-submitter counts as a miss (otherwise players could game combos by not answering). If `< 2` active, no combo fires. |
| **Fairness with 🐺 Lone Wolf** | Lone Wolves never get combo multipliers, so they fall behind by 15–20%. | Raise `LONE_WOLF_DMG_MULT` from `1.12` → **`1.28`** (or `1.30`). In the 12,000-question sim below, Lone Wolf vs Party mean sits at **`-4.4%`** (well inside `±10%`). |

### Idea B — ⚔️ Parties Attack Together on the Projector
**Verdict: Strongly YES — this is the #1 fix for "I don't see why the party matters."**

- **Today (`buildBattle`):** Shows top-5 individual attackers mixed together. A student cannot visually tell which team is hitting the boss.
- **Proposed (`team === "party"` only):** Replace the 5-individual wave with **Team Waves** on the battlefield:
  1. Each active party (`2–5` avatars standing tightly in one cluster under a `🛡️ ชื่อปาร์ตี้` banner) dashes and strikes the boss **together** in one synchronized volley (≈ 1.1 s per party), popping one **combined party damage number** (`-1,420`) and a **⚡ COMBO ×1.5!** banner + flash if their combo fired.
  2. Any passing **🐺 Lone Wolves** (up to 3 fastest) strike in one quick final `"🐺 ฉายเดี่ยว"` cluster with a wolf badge.
  3. **Pacing guard:** Keep total `BATTLE` duration ≤ 8–9 s even with 8 parties by capping animated waves to the **top 4 parties + top Lone Wolf volley**, while remaining parties' damage still lands in the final class total pop.

---

## 2. Replacing the Class Shield (Every Mode)

**Why removing `SHIELD_RATE` (70%) is the right call:** In a typical class (~70% right), the class shield triggers ~60%+ of turns, cancelling monster damage altogether. Even *without* the class shield, current `PARTY_HP_PER_MEMBER = 3` (15 HP for 5 players) is so bloated that a 5-DPS party with **zero Knight and zero Priest** hits `0.0%` downed stages across 2,500 simulated stages!

### Proposed Replacement: **Always-On Counter + Telegraphed Boss Sweep (ท่าใหญ่)**
Remove `SHIELD_RATE` / `out.shield` everywhere (`server/tactics.js`, `host/question.js`, `play/tactics.js`, `play/scene.js`). Replace with three simple rules:

1. **Monster strikes every turn (no class-wide block):** Every unsaved wrong/no-answer costs HP immediately.
   - **Stage scaling (`STAGE_DMG`):** Stages 1–3 = **1 HP/miss**; Stages 4–5 (Orc & Dragon) = **2 HP/miss**.
2. **Telegraphed Boss Sweep (`⚠️ ท่าใหญ่!`) every 3rd question (`qInStage % 3 === 0`):**
   - Shown clearly during `QUESTION` (`⚠️ มอนกำลังชาร์จท่าใหญ่! วาด FBD ถูก = ลดดาเมจครึ่งหนึ่ง`).
   - **Party mode:** Deals `Math.ceil(active * 0.4)` unavoidable party chip HP (5p → 2 HP, 2p–3p → 1 HP) on top of any miss damage; each passing 🛡️ Knight absorbs `1` sweep HP.
   - **Lone Wolf:** `1 HP` chip if right (cannot be zeroed without a shield card), or uses free miss-shield / `stageDmg` if wrong.
   - **Solo mode (`cards: true`):** Right FBD blocks the sweep (`0` hearts lost); wrong FBD loses `2` hearts (unless Shield card / Knight passive / Fortress).
3. **Tighter HP + Meaningful Healing:**
   - **Party mode:** Lower `PARTY_HP_PER_MEMBER` from `3` → **`2`** (5p = 10 HP, 2p = 4 HP; Lone Wolf stays `3` HP). Raise ✨ Priest heal from `+1` → **`+2 HP`** per passing Priest (cap max).
   - **Solo mode (`cards: true`):** Keep `MAX_HEARTS = 3`, and add **+1 heart recovery on stage clear** (cap 3) so solo players recover between bosses without the class shield, making Heal/Shield cards and Knight's 1st-miss passive genuinely clutch.

### Simulation Proof (600 games × 5 stages × 4q = 12,000q per setup, equal skill `0.70`)

| Composition | Current (`HP=3/p`, no shield, strict `×1.5`) | **Recommended v2** (`HP=2/p`, Sweep q3, Stage 4–5 `×2`, `≥80%` + Knight combo, Priest `+2`) |
| --- | --- | --- |
| **5p K+P (mixed)** | loss `3.86`/st · down **`0.0%`** · score `2,130` | loss **`6.78`/st** · down **`6.1%`** · combo `71.2%` · score **`2,643`** |
| **5p Priest only** | loss `6.02`/st · down `0.0%` · score `2,143` | loss `10.48`/st · down **`15.2%`** · combo `52.4%` · score `2,488` |
| **5p Knight only** | loss `3.85`/st · down `0.0%` · score `2,154` | loss `6.66`/st · down **`19.2%`** · combo `71.9%` · score `2,647` |
| **5p DPS only (no K/P)** | loss `6.04`/st · down **`0.0%`** · score `2,136` | loss **`10.42`/st** · down **`50.1%`** (8× worse!) · combo `52.5%` · score `2,414` |
| **3p K+P+M** | — | loss `4.31`/st · down `9.8%` · combo `63.9%` · score `2,439` |
| **2p K+M** | loss `1.56`/st · down `0.7%` · score `2,808` | loss `2.54`/st · down `29.5%` · combo `69.5%` · score `2,270` |
| **2p DPS only** | loss `2.41`/st · down `1.3%` · score `2,738` | loss `4.34`/st · down **`56.1%`** · combo `49.4%` · score `2,143` |
| **🐺 Lone Wolf (avg)** | loss `0.45`/st · down `1.0%` · score `2,355` | loss `1.59`/st · down `18.6%` · combo `0%` · score **`2,318`** |

- **Survival gap:** A `5p K+P` party is downed only **6.1%** of stages vs **50.1%** for `5p DPS-only` (and `2p K+M` **29.5%** vs `2p DPS` **56.1%**). Every party loses multiple HP per stage, so Priest and Knight visibly carry the team.
- **Fairness (`Lone Wolf` vs `Party` mean):** `2,318` vs `2,425` = **`-4.40%`** (comfortably inside `±10%`).

---

## 3. Recommendation, Constants & Build Plan

**Recommend building:** Softened **Team Rush Combo** (`≥80%` effective pass + Knight cover + size-scaled bonus) + **Team Wave battle animation** + **Class Shield removal with Always-On Counter & q3 Boss Sweep**.

**Proposed constants (`server/party.js` & `server/tactics.js`):**
- `PARTY_HP_PER_MEMBER = 2`, `LONE_WOLF_HP = 3`, `PRIEST_HEAL = 2`, `DOWNED_MULT = 0.5`
- `SWEEP_EVERY = 3`, `STAGE_DMG = [1, 1, 1, 2, 2]`, `SWEEP_PARTY_RATIO = 0.4`
- `COMBO_RATE = 0.80`, `COMBO_MULT = { 2: 1.25, 3: 1.35, 4: 1.45, 5: 1.50 }`
- `LONE_WOLF_DMG_MULT = 1.28`, `PARTY_2_DMG_MULT = 1.05`, `PARTY_3_DMG_MULT = 1.02`
- Solo (`tactics.js`): delete `SHIELD_RATE`; add `STAGE_CLEAR_HEAL = 1` on `MON_DEFEAT`.

**Short build plan (1–2 medium tasks after owner approves):**
1. **Server (`server/party.js`, `server/tactics.js`, `server/game.js`):** Remove `SHIELD_RATE` & `out.shield`; add Boss Sweep warning (`v.sweep`) & stage-scaled HP loss; add `COMBO_RATE` + `COMBO_MULT` + Knight combo-cover; build `battle.teamWaves` in `buildBattle()` when `partyState` is active; add solo stage-clear `+1` heart.
2. **UI (`classroom/js/host/battle.js`, `question.js`, `classroom/js/play/tactics.js`, `scene.js`, `game.js`, CSS):** Remove class-shield banner/text; add `⚠️ ท่าใหญ่!` banner on sweep turns; animate party clusters + `⚡ คอมโบปาร์ตี้ ×1.5!` pop on projector `BATTLE`; show combo celebration on phone `REVEAL`.
3. **Tests (`server/test.js`):** Update Tactics tests (no class shield, Boss Sweep damage, solo stage-clear heal); add Party v2 tests (combo sizes 2–5, Knight combo save, offline member excluded, `teamWaves` payload, Priest `+2` heal, and 240q balance sim asserting `|wolf − party| ≤ 10%` and `DPS-only down% > 2× K+P down%`).
