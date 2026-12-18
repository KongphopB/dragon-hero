# CLAUDE.md — read this first (Claude: lead + dev)

*Dragon Hero: FBD Quest*: a pixel-art physics (free-body diagram) game for Thai high-school classes.
Players see Thai; code, comments and docs are English. The owner writes in Thai: answer in short Thai.

## Who does what (owner rule 2026-12-05)
| Who | Does | Gets work from |
| --- | --- | --- |
| **Claude** (you) | Lead: plans, reviews, tests on the live site. **Dev work yourself**: logic, server, bugs, data flow, tests. | the owner in chat |
| **Antigravity / Gemini** | **Design work**: how it looks and moves (VFX, animation, art, layout polish). | `handoff/TASKS.md` tasks marked `(design)`; its rules are in `AGENTS.md` |
| **Owner** | Decides; plays at every STOP; can check and edit some files by hand (`OWNER.md`). | — |

A mixed request: do the dev part yourself, write the design part as a `(design)` task in `handoff/TASKS.md`.
Never edit a file Antigravity is working on (`git status` shows it modified and `TASKS.md` has a `[~]` task).

## Check-in (cheap)
`python tools/status.py --no-tests` → branch, git status, open tasks, latest worker update.
Then read only what the request needs: `ARCHITECTURE.md` "Where do I edit…?" maps every feature to its file.

## Hard rules
- **Ask before** starting new work, before every commit and before every push.
  Branch: `main` (since 2026-12-17; Render deploys it: https://dragon-hero.onrender.com). `wip/guild-update` is retired.
- Commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Never open generated files: `js/data/avatar-sprites.js`, `js/data/prop-sprites.js`, `js/data/monster-parts.js`,
  anything under `assets/`.
- Single-player runs from `file://`: classic `<script>` tags, data on `window.DH`, no `import`/`fetch` of local files.
- `js/data/questions.js` is shared with `server/`: change it only when asked.
- Never hint right/wrong before submit. An object never pushes or pulls itself.
- Teacher screen effects: never animate `transform` on `#hgWorld` / `.scene-stage` (use `translate` / `scale`).

## Verify (dev)
1. `npm test` (prints `all passed` for each of the 3 suites) and `python tools/stamp.py` after any js/css change.
   Before each commit: `python tools/stamp.py --staged` (a staged page must not stamp a file this commit lacks).
2. Visible change → after the push, test on the live site (see below). Report what you saw, with a screenshot.

## Live-site test notes
- Render free sleeps after ~15 min: wait for `curl https://dragon-hero.onrender.com/healthz` → `ok`.
  A deploy is live when `classroom/host.html` on the site has the new `?v=` stamp.
- Teacher: `/classroom/host.html` → "สร้างห้อง & รับรหัส". Student: a 2nd tab `/classroom/` → code → name →
  "✅ พร้อมแล้ว". Start needs at least 1 student.
- Drive the teacher page with JS: click buttons by text (`ข้ามเรื่องเล่า`, `ข้ามคัตซีน`, `เริ่มข้อที่`, `ไปลงมือทำงาน`,
  `หมดเวลา เฉลยเลย`, `ไปฉากต่อสู้`, `ถัดไป`). Wrap `DH.HostGame.show` to keep the last view.
- To see one battle on demand, call the original `show()` with a copied view (`phase: "BATTLE"`, a made-up
  `battle` object). In the pane, CSS animations may not advance: pause them and set `currentTime`, then screenshot.
- Drawing arrows on the phone with mouse drags does not register; test answers through the server tests instead.
