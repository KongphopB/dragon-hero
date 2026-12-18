// Sets each quest fight's HP so a typical class wins it about 3 times in 4 (owner 2026-12-18).
//   node tools/tune_fights.js            tune every fight quest in every room setting, write server/fight-tune.json
//   node tools/tune_fights.js d_boss_orc tune only these quests (keeps the others)
// How: the class sim (server/classsim.js, 20 bots of mixed skill, each quest played alone) with a bisection on the
// HP multiplier. Run it again after changing a fight's questions, the tactics or the damage rules; then npm test.
"use strict";
const fs = require("fs");
const path = require("path");
const G = require("../server/game");
const CS = require("../server/classsim");

const TARGET = 0.75;          // share of fights a typical class wins
const GAMES = 300;            // rooms per try (about ±2.5 points of noise)
const STEPS = 10;             // bisection steps between LO and HI
const LO = 0.3, HI = 3;
const OUT = path.join(__dirname, "..", "server", "fight-tune.json");

const only = process.argv.slice(2);
const quests = CS.fightQuests().filter((id) => !only.length || only.indexOf(id) >= 0);
const table = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};

quests.forEach((id) => {
  const row = {};
  CS.SETTINGS.forEach(([pace, cards]) => {
    const key = G.tuneKey({ pace, opts: { cards } });
    G.FIGHT_TUNE[id] = G.FIGHT_TUNE[id] || {};
    let lo = LO, hi = HI;
    for (let i = 0; i < STEPS; i++) {
      const mid = Math.sqrt(lo * hi);                       // HP multipliers are ratios: search in log space
      G.FIGHT_TUNE[id][key] = mid;
      if (CS.fightWinRate(id, pace, cards, GAMES) > TARGET) lo = mid; else hi = mid;
    }
    row[key] = Math.round(Math.sqrt(lo * hi) * 100) / 100;
    G.FIGHT_TUNE[id][key] = row[key];
    const won = Math.round(100 * CS.fightWinRate(id, pace, cards, GAMES));
    console.log(id.padEnd(18), key.padEnd(14), "HP x" + row[key].toFixed(2), " won " + won + "%");
  });
  table[id] = row;
});

fs.writeFileSync(OUT, JSON.stringify(table, null, 2) + "\n");
console.log("wrote " + path.relative(process.cwd(), OUT));
