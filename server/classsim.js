// A simulated class playing quest days: bots of mixed skill answer every question, the teacher presses next.
// Used by server/test.js (balance checks) and tools/tune_fights.js (sets each fight's HP from the results).
// Bots: skill 0.35–0.95 = chance of a fully right answer; otherwise one force dropped or turned (G.botPlace).
"use strict";
const G = require("./game");
const T = require("./tactics");
const DH = require("./shared").DH;

const SETTINGS = [["normal", false], ["normal", true], ["untimed", false], ["untimed", true]];

function mkRoom(n, settings) {
  const players = new Map(); const jobs = ["warrior", "archer", "mage", "knight", "priest"];
  for (let i = 0; i < n; i++) players.set("b" + i, { id: "b" + i, name: "B" + i, job: jobs[i % 5], look: {}, ready: true, bot: true, sock: null, skill: 0.35 + Math.random() * 0.6 });
  return { settings: Object.assign({ cls: "sim", mode: "sync", length: "short", pace: "normal", opts: { cards: false, hideWrong: true, autoNext: false } }, settings),
    phase: "LOBBY", players, botSpeed: 1, broadcastGame() {}, pushProgress() {}, pushDraft() {} };
}

// One room plays `days` to the end. Returns one entry per scene: { questId, kind: "work"|"fight", done }.
// The room runs in one synchronous loop, so the server's short timers (auto-reveal, bot card picks) never fire;
// they are cleared when the room ends, or thousands of rooms would stay in memory.
function playRoom(days, pace, cards, students) {
  const realSet = global.setTimeout, pending = [];
  global.setTimeout = function () { const h = realSet.apply(this, arguments); pending.push(h); return h; };
  try { return playRoomSync(days, pace, cards, students); }
  finally { global.setTimeout = realSet; pending.forEach(clearTimeout); }
}

function playRoomSync(days, pace, cards, students) {
  const r = mkRoom(students || 20, { pace, days, opts: { cards, hideWrong: true, autoNext: false } });
  G.start(r);
  for (let safety = 0; r.phase !== "SUMMARY" && safety < 600; safety++) {
    const g = r.game;
    if (r.phase === "QUESTION") {
      g.botTimers.forEach(clearTimeout); g.botTimers = [];
      const limit = g.timeTotal ? g.timeTotal * 1000 : 60000;
      r.players.forEach((p) => {
        if (g.tactics) T.botTurn(r, p);
        let delay = (0.15 + Math.random() * 0.6) * limit;
        for (let t = 0; t < 5 && !g.answers.has(p.id); t++) {
          G.answer(r, p, { qn: g.qNum, place: G.botPlace(g.q, Math.min(1, p.skill + t * 0.15)) });
          g.botTimers.forEach(clearTimeout); g.botTimers = [];
          delay += 0.08 * limit;
        }
        const a = g.answers.get(p.id);
        if (a) { a.remRatio = g.timeTotal ? Math.max(0, 1 - delay / limit) : 0.4; a.secs = delay / 1000; }
      });
    }
    if (r.phase === "MON_DEFEAT") r.players.forEach((p) => { if (p.draft) T.pickDraft(r, p, p.draft[0]); });
    G.next(r);
  }
  const out = r.game.steps.map((st, i) => ({ questId: st.questId, kind: st.kind === "work" ? "work" : "fight", done: r.game.sceneResults[i] === "done" }));
  G.stop(r);
  return out;
}

// The quests that have at least one fight scene.
function fightQuests() {
  return DH.QUEST_DAYS.quests.filter((q) => q.scenes.some((s) => s.kind !== "work")).map((q) => q.id);
}

// Share of a quest's fight scenes won when the quest is played alone (one quest per lesson), over `games` rooms.
function fightWinRate(questId, pace, cards, games) {
  let won = 0, n = 0;
  for (let i = 0; i < games; i++) playRoom([questId], pace, cards).forEach((s) => { if (s.kind === "fight") { n++; won += s.done; } });
  return n ? won / n : 1;
}

module.exports = { SETTINGS, mkRoom, playRoom, fightQuests, fightWinRate };
