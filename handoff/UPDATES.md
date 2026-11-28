# Worker updates (newest first)

Add one entry per task at the top, ≤ 12 lines, in this shape:

```
### T<n> — <title> — DONE | PARTIAL | BLOCKED — <YYYY-MM-DD>
- Changed: <files, short>
- Tests: npm test → <all passed | what failed>; stamp: <ok | warnings>
- Checked: <what you looked at in the browser, or "n/a">
- Decisions: <choices the task left open, 1 line each>
- Questions for lead: <or "none">
- Commit: <hash | not committed (why)>
```

---

### T6 — Party mode during the game — DONE — 2026-11-28
- Changed: server/game.js, server/test.js, classroom/js/host/{game,question,battle,board,summary}.js, classroom/js/play/game.js, classroom/css/{host-game,play-game}.css (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab, incl. party CSV assertion); stamp: ok
- Checked: Live Chrome headless (host 1280×720 + 2 phones 390×720) — played full 5-stage party game (2 parties + 2 Lone Wolves) to FINAL/SUMMARY + CSV download, visually verified reveal/board/final/phone screenshots; verified solo mode has zero party UI & 0 console errors
- Decisions: Placed party HP strip directly under host top bar (`has-party-strip`), showed effect callouts in both REVEAL and BATTLE, rendered party average board side-by-side with Top 10 on BOARD plus trophy strip on FINAL/SUMMARY; CSV adds `ปาร์ตี้` and `ฉายเดี่ยว` columns only in party mode so solo CSV stays unchanged
- Questions for lead: none — reached STOP checkpoint (ready for owner to try party mode & review `docs/design/storyboard.md`)
- Commit: see git log (T6: Party mode during the game)

### T5 — Party lobby UI — DONE — 2026-11-28
- Changed: classroom/js/setup.js, classroom/js/play.js, classroom/js/lobby.js, classroom/css/classroom.css (+ stamped HTMLs)
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: Live server + headless Chrome (host 1280×720 + 2 isolated phones 390×720 + 5 bots): party toggle, create/join/move bot to party, zero console errors, both phones scrollWidth=390 (no horizontal scroll), visually inspected screenshots
- Decisions: Hid wandering plaza sprites behind party columns on projector (`is-party`) and anchored join feed to bottom-right to avoid overlap; added quick `＋ สร้างปาร์ตี้` and per-player `สร้างปาร์ตี้ใหม่ให้คนนี้` actions for teachers; solo mode lobby untouched
- Questions for lead: none
- Commit: see git log (T5: Party lobby UI)

### T4 — Party rules on the server — DONE — 2026-11-28
- Changed: server/party.js (new), server/rooms.js, server/game.js, server/test.js
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: n/a (server rules + live WS & 240q balance sim in server/test.js)
- Decisions: Tuned `LONE_WOLF_DMG_MULT` 1.20 → 1.12 so equal-skill Lone Wolves vs parties stay balanced across skills (240q sim, skill=0.72: wolf=29459, party=28675 [full5=28430, duo=29287], diff=+2.73%; at 1.20 wolf led by +10.09%); 1-member parties auto-dissolve into Lone Wolf at game start; mid-game joiners enter as Lone Wolf
- Questions for lead: none
- Commit: see git log (T4: Party rules on the server)

### T3 — Storyboard + question pass — DONE — 2026-11-28
- Changed: docs/design/storyboard.md (doc only; zero code changes)
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: n/a (doc only; verified all 36 bank question ids & transfer counts via node script)
- Decisions: Kept all 36 questions (0 REPLACE needed), proposed sharper monster-driven `t` on 9 passive questions, added funny Thai `win`/`lose` lines for all 36, proposed 3 small `story.js` edits, flagged 2 narrow transfer sub-cases (vertical-angle trap in S5; no multi-body in S5)
- Questions for lead: none (ready for owner/advisor review while T4–T6 proceed)
- Commit: see git log (T3: Storyboard + question pass)

### Owner Direction Update (post-T2) — Ready for Lead — 2026-11-28
- Changed: docs/design/game-direction.md (no game code touched)
- Tests: npm test → all passed (no code changes since T2); stamp: ok
- Checked: n/a (design alignment with owner)
- Decisions: Owner rejected T1/T2 2-step mechanics and chose to build on main's fast FBD-only Kahoot-RPG core: (1) Classroom Multi supports both Solo Arena & Guild/Party Raid with fair "🐺 ฉายเดี่ยว (Lone Wolf)" opt-in (avg team score + solo compensation buff); (2) Single-player RPG stays for high-school teachers; (3) Full 5-stage storyboard + in-world FBD questions (zero grey boxes); (4) End screen upgraded with behavioral telemetry, cross-scenario mastery rules (≥2-3 consecutive right), and Learning Curve graph
- Questions for lead: Please review docs/design/game-direction.md and replace parked beat tasks (P1–P5) with new build tasks for this direction
- Commit: not committed (working tree has pre-existing uncommitted changes)

### T2 — Job attacks: every job fights with its own weapon — DONE — 2026-11-28
- Changed: docs/design/job-attacks.md, prototypes/job-attack-mock.html (zero game code touched)
- Tests: npm test → all passed (server + lab); stamp: ok (all stamps up to date)
- Checked: prototypes/job-attack-mock.html at 390x720 mobile (zero scroll across Defend FBD, Swordsman, Archer) & 1024x760 desktop via file://
- Decisions: Recommended M1 (Resultant Arcane Blast), K1 (Angled Shield Deflect via N), P1 (Light Tether Tension); Archer fix uses pull-anywhere drag + live θ/v readout + 38% Force-Sight arc on right flight-FBD + tiered hurtbox
- Questions for lead: Which options for Mage (M1/M2), Knight (K1/K2), and Priest (P1/P2) does the owner pick? How did the drag-slash and parabolic bow feel in prototypes/job-attack-mock.html?
- Commit: not committed (working tree had 53 pre-existing uncommitted files before T2 started)

### T1 — Redesign the battle mechanic — DONE — 2026-11-28
- Changed: docs/design/mechanic-proposal.md, prototypes/force-duel-mock.html (optional mock; zero game code touched)
- Tests: npm test → all passed (server + lab); stamp: ok (all stamps up to date)
- Checked: index.html?lab=1 (390px mobile scroll audit), stage-lab.html (all scenes), prototypes/force-duel-mock.html (file://)
- Decisions: Recommended Option A (Force-Manipulation Duel: draw FBD, then cut/counter a force on the same board—zero MCQ) + whole-class 5-job Raid HUD and 2-layer learning curve; built optional Stage 1 clickable mock in prototypes/
- Questions for lead: Which option (A, B, or C) does the owner pick? If Option A, should we keep solo tactic cards out of beat turns?
- Commit: not committed (working tree had 52 pre-existing uncommitted files before T1 started)

### T0 — Lead: handoff set up — DONE — 2026-11-28
- Changed: AGENTS.md, GEMINI.md, handoff/TASKS.md, handoff/UPDATES.md, tools/status.py, .claude/settings.json
- Tests: npm test → all passed (server + lab); stamp: ok
- Checked: stage-1 lab plays end to end at index.html?lab=1 (done by the lead before handoff)
- Decisions: worker commits locally per task, never pushes
- Questions for lead: none
- Commit: see git log
