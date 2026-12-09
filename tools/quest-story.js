// Prints every quest day as the class sees it: quest intro/win/fail, each scene line, and each question's
// text + win/lose lines AFTER the quest's own `text` overrides (js/data/quest-days.js). For story reviews.
//   node tools/quest-story.js            all playable quests
//   node tools/quest-story.js d_hoard    one quest
"use strict";
const { DH } = require("../server/shared");

const only = process.argv[2] || "";
const byId = {};
(DH.QUESTIONS || []).concat(DH.QUESTIONS_PARKED || []).forEach((q) => { byId[q.id] = q; });
const npc = (id) => { const n = DH.NPCS && DH.NPCS.resolve && DH.NPCS.resolve(id); return (n && n.name) ? n.name + " (" + id + ")" : id; };

DH.QUEST_DAYS.quests.forEach((Q) => {
  if (Q.draft || (only && Q.id !== only)) return;
  console.log("\n## " + Q.id + " | " + Q.title + " | who: " + npc(Q.who));
  console.log("  open: " + Q.open);
  console.log("  win:  " + Q.win);
  console.log("  fail: " + Q.fail);
  Q.scenes.forEach((s, i) => {
    console.log("  [scene " + (i + 1) + " " + s.kind + (s.name ? " " + s.name : "") + (s.ob ? " ob=" + s.ob : "") + "] " + s.line);
    s.q.forEach((id) => {
      const base = byId[id];
      if (!base) { console.log("    - " + id + ": ?? missing"); return; }
      const own = s.text && s.text[id];
      const o = typeof own === "string" ? { t: own } : (own || {});
      const mark = (k) => (o[k] ? " (quest)" : "");
      console.log("    - " + id + " [ob=" + (base.ob || "") + "]");
      console.log("        t" + mark("t") + ": " + (o.t || base.t));
      console.log("        win" + mark("win") + ": " + (o.win || base.win));
      console.log("        lose" + mark("lose") + ": " + (o.lose || base.lose));
    });
  });
});
