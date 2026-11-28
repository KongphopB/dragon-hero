// Battle-beat lab tests (stage 1 sample): pure rules, data, stage helpers.
//   node tests/lab.test.js
// Loads the browser files into a vm context (window = the context), like server/shared.js does.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = { console, Math, JSON, Date, Promise, Object, Array };
ctx.window = ctx;
vm.createContext(ctx);
function load(f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f }); }

let failed = 0;
function ok(cond, name) {
  if (cond) console.log("  ✓ " + name);
  else { failed++; console.log("  ✗ " + name); }
}
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);

function suite(title, files, fn) {
  console.log(title);
  try {
    files.forEach(load);
    fn(ctx.DH);
  } catch (e) {
    failed++;
    console.log("  ✗ " + title + " crashed: " + (e && e.message));
  }
}

// ------------------------------------------------------------------ Task 1: beat rules + sample beats
suite("Beat rules", ["js/data/characters.js", "js/data/beats-stage1.js", "js/core/beats.js"], (DH) => {
  const B = DH.Beats;
  ok(JSON.stringify([1, 2, 3, 4].map(B.turnFor)) === JSON.stringify(["attack", "defend", "attack", "defend"]), "turns alternate, attack first");
  let r = B.outcome({ turn: "attack", acc: 0.8, actionOk: true });
  ok(near(r.dmgFactor, 0.8) && r.lost === 0, "attack + right action: full damage by FBD accuracy");
  ok(near(B.outcome({ turn: "attack", acc: 1, actionOk: false }).dmgFactor, 0.25), "attack + wrong action: x0.25");
  ok(near(B.outcome({ turn: "attack", acc: 1, actionOk: false, card: "breaker" }).dmgFactor, 1), "breaker card keeps full damage on a wrong attack action");
  r = B.outcome({ turn: "defend", acc: 0.6, actionOk: true });
  ok(near(r.dmgFactor, 0.3) && r.lost === 0, "defend + right action: no heart lost, counter x0.5");
  r = B.outcome({ turn: "defend", acc: 1, actionOk: false });
  ok(r.dmgFactor === 0 && r.lost === 1, "defend + wrong (or timed-out) action: lose a heart, no damage");
  ok(B.outcome({ turn: "defend", acc: 1, actionOk: false, card: "shield" }).lost === 0, "shield card saves the heart on a wrong defend");
  ok(B.monsterHp(100, 2, 2, 0.65) === 195, "monster HP = base x (attacks + 0.5 defends) x hpFactor");

  const Q = DH.BEAT_QUESTIONS || [];
  ok(Q.length === 4, "4 sample beats");
  ok(Q.every((q) => B.validate(q).length === 0), "every beat passes validate()");
  ok(JSON.stringify(Q.map((q) => q.turn)) === JSON.stringify(["attack", "defend", "attack", "defend"]), "sample beats alternate attack/defend");
  ok(Q.every((q) => { const id = B.hiddenAction(q); const a = q.actions.find((x) => x.id === id); return a && !a.ok; }), "cut card hides a wrong action, never the right one");
  const lbl = B.actionLabel({ kind: "cut", target: "เชือกเส้นซ้าย" }, "archer");
  ok(lbl.indexOf("ยิงธนู") >= 0 && lbl.indexOf("เชือกเส้นซ้าย") >= 0, "archer's cut label: ยิงธนู + target");
  ok(B.actionLabel({ kind: "move", label: "ยกโล่เหนือหัว" }, "mage").indexOf("ยกโล่เหนือหัว") >= 0, "move actions use their own label");
  ok(B.validate({ turn: "attack", scene: "x", actions: [{ id: "a", kind: "cut", ok: true }, { id: "b", kind: "cut", ok: true }, { id: "c", kind: "cut" }] }).length > 0, "validate rejects two right actions");
  ok(B.validate({ turn: "attack", scene: "x", actions: [{ id: "a", kind: "zap", ok: true }, { id: "b", kind: "cut" }, { id: "c", kind: "cut" }] }).length > 0, "validate rejects an unknown kind");
});

// ------------------------------------------------------------------ Task 2: stage helpers
suite("Stage physics + puppet", ["js/stage/physics.js", "js/stage/puppet.js", "js/stage/engine.js"], (DH) => {
  const P = DH.StagePhys;
  ok(P.ease("linear", 0.5) === 0.5, "linear ease");
  ok(P.ease("inOut", 0) === 0 && P.ease("inOut", 1) === 1, "inOut ease ends at 0 and 1");
  const s = P.swing([100, 50], 40, -45, -90, 1, 1);
  ok(near(s[0], 100, 0.01) && near(s[1], 90, 0.01), "swing ends straight below the anchor at -90°");
  const f = P.fall([0, 0], 100, 1, 1);
  ok(near(f[0], 0) && near(f[1], 100), "fall covers dy at t = dur");
  ok(near(P.fall([0, 0], 100, 0.5, 1)[1], 25), "fall accelerates (t²)");
  const sl = P.slide([0, 0], 0, 50, 1, 1, "linear");
  ok(near(sl[0], 50) && near(sl[1], 0), "slide 0° moves right");
  const Pu = DH.Puppet;
  const track = [[0, 0, 0, 0, 1, 1], [1, 90, 10, 0, 1, 1]];
  ok(near(Pu.sample(track, 0.5).rot, 45), "puppet sample halfway = 45°");
  ok(Pu.sample(track, -1).rot === 0 && Pu.sample(track, 5).rot === 90, "puppet sample clamps before/after the keys");
  ok(typeof DH.Stage.mount === "function" && typeof DH.Stage.bg === "function", "stage engine exposes mount and bg");
});

// ------------------------------------------------------------------ Task 3: monster puppets
suite("Monster puppets", ["js/data/monster-parts.js", "js/data/monsters/king-slime.js"], (DH) => {
  ["king_slime", "mini_slime"].forEach((id) => {
    const def = DH.MONSTERS && DH.MONSTERS[id];
    ok(!!def, id + " puppet defined");
    if (!def) return;
    const parts = Object.keys(def.parts);
    ok(parts.every((n) => !!DH.MONSTER_PARTS[def.parts[n].src]), id + ": every part image exists");
    ok(parts.every((n) => !def.parts[n].parent || def.parts[def.parts[n].parent]), id + ": every parent is a part");
    ok(Object.keys(def.poses).every((p) => def.poses[p].dur > 0 && Object.keys(def.poses[p].keys).every((k) => def.parts[k])), id + ": poses have a length and only animate real parts");
  });
  const need = { king_slime: ["idle", "shoot_thread", "pull", "throw", "slam", "hurt", "fall"], mini_slime: ["idle", "hang", "drop"] };
  Object.keys(need).forEach((id) => ok(need[id].every((p) => DH.MONSTERS[id] && DH.MONSTERS[id].poses[p]), id + " has poses " + need[id].join(", ")));
});

// ------------------------------------------------------------------ Task 5: scene templates
suite("Scene templates", ["js/stage/fx.js", "js/stage/kit.js", "js/stage/templates/hang_two_cut.js", "js/stage/templates/pulled_on_slick.js",
  "js/stage/templates/push_block.js", "js/stage/templates/drop_from_thread.js", "js/stage/templates/arena.js"], (DH) => {
  const stubPuppet = { draw() {}, pose() { return { dur: 1 }; } };
  const env = { hero: { img: null }, job: "warrior", puppets: { king_slime: stubPuppet, mini_slime: stubPuppet } };
  DH.BEAT_QUESTIONS.forEach((q) => {
    const T = DH.StageTemplates && DH.StageTemplates[q.scene];
    ok(!!T, q.id + ": template " + q.scene + " exists");
    if (!T) return;
    const sc = T.build(q, env);
    ok(sc.intro.dur > 0 && typeof sc.intro.draw === "function", q.id + ": intro has a length");
    ok(q.actions.every((a) => { const o = sc.outcome(a.id); return o.ok === !!a.ok && o.dur > 0 && typeof o.draw === "function"; }), q.id + ": each action's outcome matches right/wrong");
    ok(sc.outcome(null).ok === false, q.id + ": running out of time is a wrong outcome");
  });
  const A = DH.StageTemplates && DH.StageTemplates.arena;
  ok(!!A, "arena template exists");
  if (A) {
    const a = A.build(null, env);
    ok(a.intro.dur > 0 && a.outcome("defeat").dur > 0 && a.outcome("escape").dur > 0, "arena has intro, defeat and escape");
  }
});

// ------------------------------------------------------------------ Task 6: lab mode in the game core
(function () {
  const store = {};
  ctx.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  ctx.location = { search: "?lab=1" };
  ctx.setInterval = () => 1; ctx.clearInterval = () => {}; ctx.setTimeout = () => 1;
  suite("Lab mode (game core)", ["js/data/tactics.js", "js/data/mistakes.js", "js/data/stages.js", "js/data/questions.js",
    "js/core/grading.js", "js/core/adaptive.js", "js/core/game.js"], (DH) => {
    DH.SFX = { roar() {}, hit() {}, hurt() {}, win() {}, lose() {}, tick() {} };
    DH.LAB = true;
    const G = DH.Game;
    G.setCallbacks(() => {}, () => {});
    G.newRun(0);
    let g = G.getState();
    ok(g.lab === true && g.monster.count === 4 && g.monster.maxHp === DH.Beats.monsterHp(g.monster.baseDmg, 2, 2, DH.STAGES[0].hpFactor), "lab run: 4 beats, HP from the beat formula");
    G.enterEncounter();
    G.startQuestion();
    g = G.getState();
    ok(g.turn === "attack" && /^beat_s1_/.test(g.curQ.id) && g.curQ.turn === "attack", "first beat is an attack beat from DH.BEAT_QUESTIONS");
    ok(g.intent === null && g.timeTotal === g.curQ.tm + 8, "no monster intent; time = tm + 8");
    ok(Array.isArray(g.actionOrder) && g.actionOrder.length === 3, "the 3 actions get a display order");
    const right = g.curQ.actions.find((a) => a.ok);
    G.chooseAction(right.id);
    const perfect = (q) => ({ all: Object.fromEntries(q.ex), A: {}, B: {} });
    G.submitAnswer(false, perfect(g.curQ));
    g = G.getState();
    ok(g.phase === "OUTCOME" && g.lastRes.actionOk === true && g.lastRes.turn === "attack" && g.lastRes.dmg > 0, "right action + perfect FBD: OUTCOME phase with damage");
    G.saveRun(true);
    ok(!("dh_solo_run" in store), "a lab run is never saved for resume");
    G.enterReveal();
    ok(G.getState().phase === "REVEAL", "enterReveal moves on to the answer reveal");
    G.afterReveal();
    g = G.getState();
    ok(g.phase === "QUESTION" && g.turn === "defend" && g.curQ.turn === "defend", "after the reveal comes the monster's beat");
    const hearts = g.hearts;
    G.submitAnswer(true, perfect(g.curQ));
    g = G.getState();
    ok(g.lastRes.actionOk === false && g.hearts === hearts - (g.lastRes.protectedBy ? 0 : 1), "time out on a defend beat = wrong action, heart lost unless protected");
  });
})();

console.log(failed ? "\n" + failed + " failed" : "\nall passed");
process.exit(failed ? 1 : 0);
