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

// ------------------------------------------------------------------ Milestone E (T17): clash clip template
suite("Clash clip template (T17)", ["js/data/stages.js", "js/stage/templates/clash.js"], (DH) => {
  const C = DH.StageTemplates && DH.StageTemplates.clash;
  ok(!!C && typeof C.build === "function", "clash template exists");
  if (!C) return;
  const mockCtx = {
    fillStyle: "", globalAlpha: 1, font: "", textAlign: "left",
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, transform() {}, setTransform() {},
    fillRect() {}, clearRect() {}, drawImage() {}, fillText() {},
    measureText(s) { return { width: String(s || "").length * 6 }; }
  };
  const stubPuppet = { draw() {}, pose() { return { dur: 1 }; } };
  const jobs = ["warrior", "archer", "mage", "knight", "priest"];
  const times = [0, 0.45, 0.95, 1.35, 1.68, 2.1, 2.8, 4.0];
  let allBuilt = true, allRan = true;
  jobs.forEach((job) => {
    [true, false].forEach((win) => {
      const sc = C.build({ biome: "slime", monster: "king_slime", job, win, hero: { img: null }, puppets: { king_slime: stubPuppet } });
      if (!(sc && sc.dur > 0 && sc.dur <= 2.8 && sc.ok === win && typeof sc.draw === "function")) allBuilt = false;
      try {
        times.forEach((t) => sc.draw(mockCtx, t));
      } catch (e) {
        allRan = false;
      }
    });
  });
  ok(allBuilt, "clash builds for every job x win/lose with dur <= 2.8 s");
  ok(allRan, "clash draws cleanly for all 10 job x win/lose clips (including hold past dur)");
  let fallbackOk = true;
  ["goblin", "fenrir", "orc", "dragon"].forEach((mon) => {
    [true, false].forEach((win) => {
      try {
        const sc = C.build({ biome: mon, monster: mon, job: "mage", win, hero: { img: null }, puppets: {} });
        times.forEach((t) => sc.draw(mockCtx, t));
      } catch (e) {
        fallbackOk = false;
      }
    });
  });
  ok(fallbackOk, "clash falls back cleanly for stages 2-5 without puppets (no crash)");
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

  suite("Stage 1 calm-scene data + deriveMove (T27)", ["js/data/prop-sprites.js", "js/data/questions.js", "js/core/moves.js", "js/core/adaptive.js"], (DH) => {
    const M = DH.Moves;
    ok(Array.isArray(DH.MOVES_STAGES) && DH.MOVES_STAGES.length === 1 && DH.MOVES_STAGES[0] === 1, "DH.MOVES_STAGES = [1]");
    ok(M.isMoveStage(1) && !M.isMoveStage(2) && !M.isMoveStage(5), "isMoveStage true for stage 1 only");

    // Always derived from physics fields (ignores any stale move field)
    ok(M.deriveMove({ k: "flat", move: "drop", ex: [["W", 270], ["N", 90]] }) === "slide", "deriveMove always derives from physics fields (ignores explicit move)");
    ok(M.deriveMove({ k: "ws", ia: 30 }) === "stack" && M.deriveMove({ k: "b2" }) === "stack" && M.deriveMove({ k: "b3" }) === "stack", "deriveMove: multi-body -> stack");
    ok(M.deriveMove({ k: "inc", ia: 30 }) === "slope", "deriveMove: incline -> slope");
    ok(M.deriveMove({ k: "r", rp: [] }) === "throw", "deriveMove: rope scene with empty rp -> throw even without ex (publicQuestion)");
    ok(M.deriveMove({ k: "r", rp: [90] }) === "drop", "deriveMove: single vertical rope without F -> drop");
    ok(M.deriveMove({ k: "r", rp: [120], fa: [0] }) === "swing" && M.deriveMove({ k: "r", rp: [45, 135] }) === "swing", "deriveMove: angled/2 ropes -> swing");
    ok(M.deriveMove({ k: "flat", fa: [180] }) === "shove", "deriveMove: flat + fa -> shove");
    ok(M.deriveMove({ k: "flat", ex: [["W", 270]] }) === "throw", "deriveMove: flat + only W -> throw");
    ok(M.deriveMove({ k: "flat", ex: [["W", 270], ["N", 90]] }) === "slide", "deriveMove: default flat -> slide");

    // Stage 1 bank checks: 8 original + 4 new = 12, total bank = 40
    const origS1 = ["s1_flat_rest", "s1_hang_1", "s1_flat_pull_smooth", "s1_flat_push_left", "s1_hang_wall_push", "s1_hang_2_horiz", "s1_flat_pull_right_f", "s1_hang_2_sym"];
    const newS1 = ["s1_move_spit", "s1_flat_push_smooth_left", "s1_flat_slide_stop", "s1_hang_pull_left"];
    // Owner 2026-11-30: monster-picture questions are parked (DH.QUESTIONS_PARKED); count both lists.
    const BANK = DH.QUESTIONS.concat(DH.QUESTIONS_PARKED || []);
    const s1 = BANK.filter((q) => q.stage === 1);
    ok(BANK.length === 97 && s1.length === 22, "bank has 97 questions (67 + 30 for the 10 new quests, lead 2026-12-17), parked ones included");
    ok(DH.QUESTIONS.every((q) => !/^mon_/.test(q.ob || "")), "no question in play draws a monster picture as the FBD object");
    ok(origS1.concat(newS1).every((id) => s1.some((q) => q.id === id)), "all 8 original + 4 new stage 1 IDs present");
    ok(s1.every((q) => !("move" in q) && M.VALID.indexOf(M.deriveMove(q)) >= 0 && [1, 2, 3].indexOf(q.tier) >= 0), "every stage 1 question drops move, derives valid scene, and keeps tier");
    ok(s1.every((q) => q.ob && DH.PROP_SPRITES[q.ob]), "every stage 1 question has a valid ob sprite");
    ok(s1.every((q) => /^อ่านแรงขาด!/.test(q.win || "") && !/เตรียม(กระโดด|ทิ้งตัว|ดีด|ตัดเชือก)|รวมร่าง|ดูดพลัง/.test(q.t || "")), "all 12 stage-1 stories are calm scenes with read-the-forces win lines (no magic eye since L1)");
    const spit = s1.find((q) => q.id === "s1_move_spit");
    ok(spit && spit.ob === "goo_ball" && spit.ex.length === 1 && spit.ex[0][0] === "W" && M.deriveMove(spit) === "throw", "s1_move_spit uses goo_ball, only W, and derives throw");
    // Physics sanity: no monster self-push (if subject is mon_slime and F is in ex, hero pushes it)
    const noSelfPush = s1.every((q) => {
      if (q.ob !== "mon_slime") return true;
      const hasF = Array.isArray(q.ex) && q.ex.some((e) => e[0] === "F");
      return !hasF || q.t.indexOf("คุณ") >= 0;
    });
    ok(noSelfPush, "physics sanity: mon_slime never pushes itself");

    // Adaptive picker tier preference + fallback
    const p1 = DH.Adaptive.pick(s1, [], {}, { tier: 1 });
    const p3 = DH.Adaptive.pick(s1, [], {}, { tier: 3 });
    const s2 = DH.QUESTIONS.filter((q) => q.stage === 2);
    const p2Fallback = DH.Adaptive.pick(s2, [], {}, { tier: 1 });
    ok(p1.q.tier === 1 && p3.q.tier === 3 && !!p2Fallback.q, "Adaptive.pick prefers tier 1 opener, tier 3 sweep, and falls back on untiered stages");
  });

  suite("Magic-eye scene template (T28)", ["js/data/questions.js", "js/core/moves.js", "js/stage/physics.js", "js/stage/puppet.js",
    "js/stage/engine.js", "js/stage/fx.js", "js/stage/kit.js", "js/stage/templates/move.js"], (DH) => {
    ok(DH.StageTemplates && DH.StageTemplates.move && typeof DH.StageTemplates.move.build === "function", "move template exists");
    const s1 = DH.QUESTIONS.concat(DH.QUESTIONS_PARKED || []).filter((q) => q.stage === 1);
    ok(s1.length === 22, "22 stage-1 questions tested");
    const mockCtx = {
      fillStyle: "", strokeStyle: "", globalAlpha: 1, font: "", textAlign: "left",
      fillRect() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      drawImage() {}, fillText() {}, measureText(s) { return { width: String(s || "").length * 6 }; },
      beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {}
    };
    const mockPuppet = { draw() {} };
    const env = { biome: "slime", puppets: { king_slime: mockPuppet, mini_slime: mockPuppet }, hero: { img: {} } };
    let allRan = true;
    s1.forEach((q) => {
      const built = DH.StageTemplates.move.build(q, env);
      if (!built || !built.intro || !(built.intro.dur > 0) || !built.magicEye || !(built.magicEye.dur >= 1.2 && built.magicEye.dur <= 1.8)) allRan = false;
      [0, built.intro.dur * 0.5, built.intro.dur].forEach((t) => built.intro.draw(mockCtx, t));
      [0, 0.3, 0.8, built.magicEye.dur, built.magicEye.dur + 0.2].forEach((t) => built.magicEye.draw(mockCtx, t));
      ["read", "miss"].forEach((kind) => {
        const end = built.ending(kind, { acc: kind === "read" ? 0.75 : 0, dmg: kind === "read" ? 75 : 0 });
        const out = built.outcome(kind, { acc: kind === "read" ? 1 : 0, dmg: kind === "read" ? 100 : 0 });
        if (!end || !(end.dur > 0) || end.kind !== kind || !out || !(out.dur > built.magicEye.dur)) allRan = false;
        [0, end.dur * 0.3, end.dur * 0.65, end.dur].forEach((t) => end.draw(mockCtx, t));
        [0, 0.5, 1.5, 2.2, out.dur].forEach((t) => out.draw(mockCtx, t));
      });
    });
    ok(allRan, "all 12 stage-1 questions build and run intro + magicEye + ending(read/miss) + outcome cleanly");
  });

  // T26 + T29.1: T16 rules everywhere — 0.5–0.999 loses no heart in every stage (1..5), stage 1 plays like stage 2 (straight to REVEAL, then BATTLE)
  (function () {
    const store = {};
    ctx.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
    ctx.location = { search: "" };
    ctx.setInterval = () => 1; ctx.clearInterval = () => {}; ctx.setTimeout = () => 1;
    suite("Single-player T16 rules across all stages (T26 / T29.1)", ["js/data/tactics.js", "js/data/mistakes.js", "js/data/stages.js",
      "js/data/questions.js", "js/core/grading.js", "js/core/adaptive.js", "js/core/game.js"], (DH) => {
      DH.SFX = { roar() {}, hit() {}, hurt() {}, win() {}, lose() {}, tick() {}, card() {} };
      DH.LAB = false;
      const G = DH.Game;
      G.setCallbacks(() => {}, () => {});
      Object.assign(G.getChar(), { name: "ฮีโร่", job: "warrior", timed: false });

      const partialPlace = (q) => {
        if (Array.isArray(q.ex)) {
          if (q.ex.length === 1) return { all: { [q.ex[0][0]]: q.ex[0][1], F: 180 }, A: {}, B: {} };
          return { all: Object.fromEntries(q.ex.slice(0, Math.ceil(q.ex.length / 2))), A: {}, B: {} };
        }
        const mk = (arr) => arr.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
        return { all: {}, A: mk(q.ex.A), B: mk(q.ex.B.slice(0, Math.max(1, q.ex.B.length - 1))) };
      };
      const perfectPlace = (q) => {
        if (Array.isArray(q.ex)) return { all: Object.fromEntries(q.ex), A: {}, B: {} };
        const mk = (arr) => arr.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
        return { all: {}, A: mk(q.ex.A), B: mk(q.ex.B) };
      };

      // 1. Every stage (1..5): a 0.5–0.999 answer deals scaled damage, loses 0 hearts, and goes straight to REVEAL
      let allStagesOk = true;
      for (let idx = 0; idx < DH.STAGES.length; idx++) {
        G.newRun(idx);
        G.enterEncounter();
        G.startQuestion();
        const g = G.getState();
        g.intent = "heavy"; // even under heavy intent, >= 0.5 must NOT lose hearts
        g.armedCard = null;
        G.submitAnswer(false, partialPlace(g.curQ));
        const r = G.getState().lastRes;
        if (!(G.getState().phase === "REVEAL" && r.acc >= 0.5 && r.acc < 0.999 && r.heartsLost === 0 && G.getState().hearts === 3 && r.dmg > 0 && !("weakTurns" in G.getState()))) {
          allStagesOk = false;
        }
      }
      ok(allStagesOk, "0.5–0.999 answer goes straight to REVEAL, loses no heart, and deals positive damage in every stage (1..5)");

      // 2. Stage 1 plays like stage 2: REVEAL -> BATTLE -> QUESTION, and < 0.5 loses a heart
      G.newRun(0);
      G.getState().monster.hp = 500;
      G.getState().monster.maxHp = 500;
      G.getState().monster.count = 5;
      G.enterEncounter();
      G.startQuestion();
      let g = G.getState();
      ok(g.curQ.stage === 1 && g.curQ.tier === 1, "stage 1 opens with tier 1 question");
      G.submitAnswer(false, perfectPlace(g.curQ));
      g = G.getState();
      ok(g.phase === "REVEAL" && g.hearts === 3 && g.lastRes.dmg > 0, "stage 1 full answer goes straight to REVEAL with full dmg and 3 hearts");
      G.afterReveal();
      ok(G.getState().phase === "BATTLE", "afterReveal in stage 1 enters BATTLE like stages 2-5");
      G.afterBattle();
      g = G.getState();
      ok(g.phase === "QUESTION", "afterBattle advances to next QUESTION");
      g.intent = "open";
      G.submitAnswer(true, { all: {}, A: {}, B: {} });
      g = G.getState();
      ok(g.lastRes.dmg === 0 && g.hearts === 2, "wrong/timeout (< 0.5) deals 0 dmg and loses 1 heart");

      // 3. T30: streak multiplier table, weapon tiers, crit window, untimed = no crit, streak crack
      const C = DH.Combat;
      ok(C.streakMult(0) === 1 && C.streakMult(1) === 1 && C.streakMult(2) === 1.05 && C.streakMult(3) === 1.1 && C.streakMult(4) === 1.1 && C.streakMult(5) === 1.2 && C.streakMult(9) === 1.2,
        "T30: streakMult table (0/1->1, 2->1.05, 3/4->1.1, 5+->1.2)");
      ok(C.weaponTier(0) === "iron" && C.weaponTier(1) === "iron" && C.weaponTier(2) === "bronze" && C.weaponTier(3) === "silver" && C.weaponTier(4) === "gold" && C.weaponTier(5) === "fire" && C.weaponTier(8) === "fire",
        "T30: weaponTier levels up iron -> bronze -> silver -> gold -> fire at 0/2/3/4/5+");
      ok(C.isCrit(1, 0.6, true) && !C.isCrit(1, 0.599, true) && !C.isCrit(0.9, 0.9, true) && !C.isCrit(1, 0.95, false),
        "T30: isCrit requires acc=1, first 40% of time (rem>=0.6), and timed mode");
      ok(C.points(1, 0, 1) === 100 && C.points(1, 1, 1) === 150 && C.points(1, 0.5, 1) === 125 && C.points(1, 1, 5) === 180 &&
        C.points(0.5, 0, 0) === 50 && C.points(0, 1, 5) === 0 && C.points(1, 2, 1) === 150 && C.points(1, 0.9, 1) > C.points(1, 0.2, 1),
        "pt: 100 right, +50% max for time left, x streak, partial = share, wrong = 0, faster = more");

      // Single-player timed crit vs slow vs untimed + streak crack
      G.getChar().timed = true;
      G.newRun(1);
      G.getState().monster.hp = 2000; G.getState().monster.maxHp = 2000; G.getState().monster.count = 5;
      G.enterEncounter(); G.startQuestion();
      g = G.getState();
      g.timeLeft = g.timeTotal * 0.75; // 25% elapsed -> crit!
      G.submitAnswer(false, perfectPlace(g.curQ));
      g = G.getState();
      // (no dmg comparison with the next question: questions differ in base damage, so it was flaky)
      ok(g.lastRes.crit === true && g.crits === 1 && g.log[0].crit === true && g.streak === 1, "T30: single-player fast perfect in timed mode triggers CRIT and logs it");
      G.afterReveal(); G.afterBattle();
      g = G.getState();
      g.timeLeft = g.timeTotal * 0.4; // 60% elapsed -> no crit
      G.submitAnswer(false, perfectPlace(g.curQ));
      g = G.getState();
      ok(g.lastRes.crit === false && g.crits === 1 && g.streak === 2, "T30: single-player slower perfect does not crit and builds streak=2");
      G.afterReveal(); G.afterBattle();
      g = G.getState();
      g.intent = "open"; g.armedCard = null;
      G.submitAnswer(true, { all: {}, A: {}, B: {} });
      g = G.getState();
      ok(g.streak === 0 && g.lastRes.streakBroken === 2, "T30: miss drops streak back to 0 with streakBroken crack count");

      // Untimed single-player: never crits even with instant answer
      G.getChar().timed = false;
      G.newRun(1);
      G.enterEncounter(); G.startQuestion();
      g = G.getState();
      G.submitAnswer(false, perfectPlace(g.curQ));
      g = G.getState();
      ok(g.lastRes.crit === false && g.crits === 0 && g.log[0].crit === false, "T30: untimed single-player never crits");
    });
  })();

  // T32 + T34: FBD board fixed lock angles (15° + 3-4-5 + 67°), ±4° pull, 7° hysteresis & 180° flip
  suite("FBD board snap & 180° flip (T32 / T34)", ["js/data/characters.js", "js/data/questions.js", "js/ui/fbd-board.js"], (DH) => {
    const F = ctx.FBD;
    ok(typeof F.snapAngle === "function" && typeof F.flipAngle === "function" && typeof F.flipPlaced === "function" && Array.isArray(F.LOCK_ANGLES),
      "FBD exposes pure snapAngle, flipAngle, flipPlaced, LOCK_ANGLES");
    // Fixed lock set covers every answer angle in DH.QUESTIONS (never depends on current question)
    const lockSet = new Set(F.LOCK_ANGLES);
    let allBankCovered = true;
    DH.QUESTIONS.forEach((q) => {
      const lists = Array.isArray(q.ex) ? [q.ex] : Object.values(q.ex);
      lists.forEach((arr) => arr.forEach((e) => {
        const as = Array.isArray(e[1]) ? e[1] : [e[1]];
        as.forEach((a) => { if (!lockSet.has(((a % 360) + 360) % 360)) allBankCovered = false; });
      }));
    });
    ok(allBankCovered, "T34: fixed global LOCK_ANGLES covers every answer angle in js/data/questions.js (incl. 3-4-5 & 67°)");

    // T34 snap cases: 35->37 locked, 33->30 locked, 37->43 hysteresis stays 37, 37->45 goes to 45, 22 unsnapped 1° step
    const s35 = F.snapAngle(35), s33 = F.snapAngle(33), s0 = F.snapAngle(357), s67 = F.snapAngle(65);
    ok(s35.angle === 37 && s35.snapped, "T34: 35° snaps cleanly to 37° (30° and 37° never fight)");
    ok(s33.angle === 30 && s33.snapped, "T34: 33° snaps cleanly to 30°");
    ok(s0.angle === 0 && s0.snapped && s67.angle === 67 && s67.snapped, "T34: 357°->0° and 65°->67° snap within ±4°");
    const hHold = F.snapAngle(43, 37), hLeave = F.snapAngle(45, 37), hFree = F.snapAngle(22, null);
    ok(hHold.angle === 37 && hHold.snapped, "T34: hysteresis 37° -> 43° (< 7° away) stays locked at 37°");
    ok(hLeave.angle === 45 && hLeave.snapped, "T34: hysteresis 37° -> 45° (>= 7° away) releases and locks to 45°");
    ok(hFree.angle === 22 && hFree.snapped === false, "T34: between locks (e.g. 22°) moves freely in 1° steps");

    // All 24 x 15° ticks + 3-4-5 family snap identically (no question parameter, zero right/wrong hint)
    let allSym = true;
    for (let deg = 0; deg < 360; deg += 15) {
      const a = F.snapAngle(deg + 2), b = F.snapAngle(deg - 2);
      if (!(a.snapped && a.angle === deg && b.snapped && b.angle === deg)) allSym = false;
    }
    [37, 53, 67, 127, 143, 217, 233, 307, 323].forEach((deg) => {
      const a = F.snapAngle(deg + 2), b = F.snapAngle(deg - 2);
      if (!(a.snapped && a.angle === deg && b.snapped && b.angle === deg)) allSym = false;
    });
    ok(allSym, "all 24 x 15° ticks and 3-4-5 (+67°) family snap symmetrically for any question");

    // 180° flip (scalar & repeatable array)
    ok(F.flipAngle(0) === 180 && F.flipAngle(90) === 270 && F.flipAngle(270) === 90 && F.flipAngle(30) === 210 && F.flipAngle(345) === 165,
      "flipAngle flips any angle cleanly by 180°");
    const pl = { W: 90, P: [30, 180] };
    ok(F.flipPlaced(pl, "W", 0) === 270 && pl.W === 270, "flipPlaced flips scalar placed force 90° -> 270°");
    ok(F.flipPlaced(pl, "P", 1) === 0 && pl.P[0] === 30 && pl.P[1] === 0, "flipPlaced flips indexed repeatable force P[1] 180° -> 0°");
  });

  // Random practice (โหมดฝึกโจทย์, owner 2026-12-13): a topic answered wrong comes up more often.
  suite("Random practice", ["js/data/mistakes.js", "js/data/questions.js", "js/core/adaptive.js", "js/core/practice.js"], (DH) => {
    const P = DH.Practice;
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const qs = P.pool();
    const topics = [...new Set(qs.map((q) => q.topic))];
    ok(P.COUNTS.join() === "10,20,30,0" && P.newSession(20).count === 20 && P.newSession(99).count === 10, "counts are 10/20/30/no limit (0); anything else falls back to 10");
    const s = P.newSession(0);
    ok(topics.every((t) => P.topicWeights(s, qs)[t] === 1), "a new session weighs every topic the same");
    const share = (sess, topic, n) => { let hit = 0; for (let i = 0; i < n; i++) if (P.pickTopic(sess, qs, rnd) === topic) hit++; return hit / n; };
    const even = share(s, "rope", 6000);
    const wrong = { acc: 0, codes: ["MISS_T"] }, right = { acc: 1, codes: [] };
    const ropeQ = qs.find((q) => q.topic === "rope");
    P.record(s, ropeQ, wrong);
    ok(P.topicWeights(s, qs).rope === 3 && P.topicWeights(s, qs).flat === 1, "one miss in a topic makes it 3x as likely (weight 1 -> 3)");
    const boosted = share(s, "rope", 6000);
    ok(boosted > even * 2, "after a miss in rope, rope comes up far more often (" + Math.round(even * 100) + "% -> " + Math.round(boosted * 100) + "%)");
    P.record(s, ropeQ, wrong); P.record(s, ropeQ, wrong); P.record(s, ropeQ, wrong); P.record(s, ropeQ, wrong);
    ok(P.topicWeights(s, qs).rope === 1 + 2 * P.MAX_MISSES, "the boost stops growing after " + P.MAX_MISSES + " misses (weight 7)");
    P.record(s, ropeQ, right);
    ok(s.misses.rope === 4 && P.topicWeights(s, qs).rope === 7, "a right answer takes one miss back off");
    for (let i = 0; i < 4; i++) P.record(s, ropeQ, right);
    ok(P.topicWeights(s, qs).rope === 1, "enough right answers bring the topic back to normal");
    ok(s.mistakes.MISS_T === 5 && s.stats.rope.asked === 10 && s.stats.rope.right === 5, "mistake codes and per-topic counts are kept");
    // questions: never the same one twice in a row, no repeat inside a topic until it is used up
    const s2 = P.newSession(0);
    let prev = null, back2back = false;
    for (let i = 0; i < 200; i++) { const q = P.next(s2, qs, rnd); if (q.id === prev) back2back = true; prev = q.id; P.record(s2, q, right); }
    ok(!back2back, "the same question never comes twice in a row (200 questions)");
    const s3 = P.newSession(0), seen = new Set();
    const flatN = qs.filter((q) => q.topic === "flat").length;
    const flatOnly = qs.filter((q) => q.topic === "flat");
    for (let i = 0; i < flatN; i++) { const q = P.next(s3, flatOnly, rnd); seen.add(q.id); P.record(s3, q, right); }
    ok(seen.size === flatN, "every question of a topic is asked once before any repeats");
    const s4 = P.newSession(10);
    for (let i = 0; i < 10; i++) P.record(s4, ropeQ, i < 3 ? right : wrong);
    const sm = P.summary(s4);
    ok(P.isDone(s4) && sm.asked === 10 && sm.right === 3 && sm.weak[0] === "rope" && sm.topics[0].label === DH.TOPIC_LABELS.rope, "a 10-question session ends at 10 and the summary names the weak topic");
    ok(!P.isDone(Object.assign(P.newSession(0), { asked: 500 })), "no limit never ends by itself");
  });

  // Question library (คลังโจทย์, owner 2026-12-13): edits of game questions and the teacher's own questions, in this browser.
  (function () {
    const mem = {};
    const saved = ctx.localStorage;
    ctx.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
    suite("Question library store", ["js/data/characters.js", "js/data/questions.js", "classroom/js/editor/store.js"], (DH) => {
      const S = DH.PackStore;
      const flat = DH.QUESTIONS.find((q) => q.id === "s1_flat_rest");
      const multi = DH.QUESTIONS.find((q) => !Array.isArray(q.ex));
      S.setEdit(flat.id, { tm: 55, lv: "ยาก" });
      ok(S.bankById(flat.id).tm === 55 && S.bankById(flat.id).lv === "ยาก" && flat.tm !== 55, "a light edit changes time and level for this browser, the bank stays as it is");
      S.setEdit(flat.id, { full: 1, k: "flat", t: "ใหม่", tm: 30, lv: "กลาง", bt: ["W", "N", "F"], ex: [["W", 270], ["N", 90], ["F", 0]], stage: 1, topic: "flat", tg: "x" });
      ok(S.bankById(flat.id).ex.length === 3 && S.bankById(flat.id).t === "ใหม่", "a full edit of a one-object question changes its key");
      S.setEdit(multi.id, { full: 1, k: "flat", ex: [["W", 270]], t: "แก้" });
      ok(JSON.stringify(S.bankById(multi.id).ex) === JSON.stringify(multi.ex) && S.bankById(multi.id).t === "แก้", "a multi-object question keeps its key even if an edit says otherwise");
      S.clearEdit(flat.id);
      ok(S.bankById(flat.id).tm === flat.tm && !S.getEdit(flat.id), "reset brings back the game's question");
      const byId = (id) => DH.QUESTIONS.find((q) => q.id === id);
      ok(S.canEdit(flat) && !S.canEdit(byId("s2_pulley_crate_rest")) && !S.canEdit(byId("s3_sled_train_back_ice")) &&
        !S.canEdit(byId("s1_crates_b_goo")) && S.canEdit(byId("s2_vine_sack_low")),
        "pulley, two-sled and side-by-side questions open in the text-only editor (the form can't draw them)");
      S.setEdit("s2_pulley_crate_rest", { full: 1, k: "flat", ex: [["W", 270]], t: "แก้รอก" });
      ok(byId("s2_pulley_crate_rest").pl && S.bankById("s2_pulley_crate_rest").pl && S.bankById("s2_pulley_crate_rest").ex.length === byId("s2_pulley_crate_rest").ex.length,
        "a pulley question keeps its pulley and key even if an edit says otherwise");
      S.clearEdit("s2_pulley_crate_rest");
      ok(DH.hangOf({ k: "r", rp: [53, 180] }).ropes.join() === "53,180" && DH.hangOf({ k: "inc", rp: [37] }) === null &&
        DH.hangOf({ k: "r", rp: [180] }) === null && DH.hangOf({ k: "flat", rp: [90], pl: 1 }) === null && DH.hangOf(null) === null &&
        DH.hangOf({ k: "r", rp: [90], pl: 1 }).pulley === true,
        "hangOf: a rope question with a rope going up hangs; a slope, a sideways pull or a cart on the ground does not");
      ok(DH.forceName("T", { two: 1 }) === "แรงตึงเชือก 1 (T₁)" && DH.forceName("T", flat) === DH.FORCES.T.n && DH.forceName("U", {}) === DH.FORCES.U.n,
        "result lists call the first rope T₁ when there are two ropes, as the board's button does");
      // a pack from before the library, with a written question inside
      const written = { k: "flat", t: "กล่อง", bt: ["W", "N"], ex: [["W", 270], ["N", 90]], stage: 1, lv: "ง่าย", topic: "flat", tm: 20 };
      S.save({ id: "my:old", name: "เก่า", items: [{ ref: flat.id }, { q: written }] });
      ok(S.migrate() === 1 && S.mine().length === 1 && S.get("my:old").items[1].ref === S.mine()[0].id, "migrate moves a pack's written question into my questions");
      ok(S.resolve(S.get("my:old"))[1].t === "กล่อง", "a pack resolves my questions by id");
      const port = S.portable(S.get("my:old"));
      ok(port[0].ref === flat.id && port[1].q && port[1].q.t === "กล่อง" && !port[1].q.id, "a pack travels with game questions by reference and written ones inside");
      S.removeMine(S.mine()[0].id);
      ok(S.mine().length === 0 && S.get("my:old").items.length === 1, "deleting my question takes it out of its packs");
    });
    ctx.localStorage = saved;
  })();

  // Exact angles (owner 2026-12-13): an arrow counts only on the answer's own lock angle.
  suite("Exact answer angles", ["js/data/characters.js", "js/data/questions.js", "js/core/grading.js", "js/ui/fbd-board.js"], (DH) => {
    const G = DH.Grading;
    ok(G.LOCK_ANGLES.join() === ctx.FBD.LOCK_ANGLES.join(), "grading and the board share one list of lock angles");
    ok(G.okAng(37, 37) && G.okAng(0, 360) && G.okAng(-90, 270) && !G.okAng(37, 38) && !G.okAng(270, 259), "okAng is exact: same angle after 0-359 wrap, 1° off is wrong");
    ok(G.nearestLock(50) === 53 && G.nearestLock(359) === 0 && G.nearestLock(-3) === 0 && G.nearestLock(44) === 45, "nearestLock moves an angle onto the closest lock angle");
    ok(DH.QUESTIONS.every((q) => !("tol" in q)), "no bank question carries an angle tolerance");
    const place = (q, shift, view) => {
      const p = { all: {}, A: {}, B: {} };
      (Array.isArray(q.ex) ? [["all", q.ex]] : [["A", q.ex.A], ["B", q.ex.B]]).forEach(([v, list]) => {
        list.forEach((e, i) => {
          const a = (Array.isArray(e[1]) ? e[1][0] : e[1]) + (v === view && i === 0 ? shift : 0);
          p[v][e[0]] = p[v][e[0]] === undefined ? a : [].concat(p[v][e[0]], a);
        });
      });
      return p;
    };
    let exactOk = true, offWrong = true;
    DH.QUESTIONS.forEach((q) => {
      const v = Array.isArray(q.ex) ? "all" : "A";
      if (G.gradeAnswer(q, place(q, 0, v)).outcome !== "correct") exactOk = false;
      if (G.gradeAnswer(q, place(q, 1, v)).outcome === "correct") offWrong = false;
    });
    ok(exactOk, "every bank question: arrows on the exact lock angles are graded right");
    ok(offWrong, "every bank question: one arrow 1° off the answer is not right");
    // the undecomposed fallback F of the 53 chest pull points at 50°, which no arrow can reach: 53° (its lock) gets the credit
    const chest = DH.QUESTIONS.find((q) => q.id === "s5_dec_chest_pull_53");
    const fbRow = (a) => G.gradeAnswer(chest, { all: { F: a, N: 120, f: 210, "mg sin30°": 210, "mg cos30°": 300 } }).rows.find((r) => r.force === "F");
    ok(/cos\/sin/.test(fbRow(53).msg) && fbRow(53).status === "ok", "a fallback force is matched on its nearest lock angle (F 50° → 53°)");
    ok(fbRow(45).status !== "ok", "a fallback force elsewhere is still wrong");
  });

  // T33: per-world WebAudio chiptune tracks, boss <30% speedup, stingers, mute & autoplay arming
  suite("Music per world (T33)", ["js/sfx.js", "js/music.js"], (DH) => {
    const M = DH.Music;
    // Background music is off for now (owner 2026-12-09): the game never starts it.
    M.sync("QUESTION", { id: "goblin", isBoss: false, hp: 100, maxHp: 200 });
    M.sync("VICTORY", { id: "dragon", isBoss: true, hp: 0, maxHp: 500 });
    ok(M.isOn() === false && M.getState().desiredWorld === null && !M.getState().lastStinger,
      "background music is off: no track or victory jingle is armed");
    M.setOn(true);   // the engine below is kept for when music comes back
    const worlds = ["slime", "goblin", "fenrir", "orc", "dragon"];
    ok(worlds.every((w) => M.TRACKS[w] && M.TRACKS[w].lead.length === 32 && M.TRACKS[w].bass.length === 32 && M.TRACKS[w].bpm > 100),
      "all 5 stage worlds have 32-step lead + bass chiptune tracks");
    ok(new Set(worlds.map((w) => JSON.stringify(M.TRACKS[w].lead))).size === 5, "all 5 worlds have distinct melodies");
    ok(M.tempoFor("dragon", true) > M.tempoFor("dragon", false), "dragon boss urgent variant speeds up (<30% HP)");
    ok(Array.isArray(M.STINGERS.victory) && M.STINGERS.victory.length >= 4 && Array.isArray(M.STINGERS.defeat) && M.STINGERS.defeat.length >= 4,
      "victory and defeat stingers defined");

    // Autoplay-blocked arming (before unlock): never throws, stays armed
    M.sync("QUESTION", { id: "goblin", isBoss: false, hp: 100, maxHp: 200 });
    let st = M.getState();
    ok(st.desiredWorld === "goblin" && st.armed === true && st.playingWorld === null, "before user tap, music arms cleanly without starting AudioContext");

    // Boss <30% HP triggers urgent speedup; >=30% stays normal
    M.sync("QUESTION", { id: "dragon", isBoss: true, hp: 250, maxHp: 500 });
    ok(M.getState().desiredWorld === "dragon" && M.getState().desiredUrgent === false, "boss at 50% HP plays normal boss tempo");
    M.sync("QUESTION", { id: "dragon", isBoss: true, hp: 100, maxHp: 500 });
    ok(M.getState().desiredWorld === "dragon" && M.getState().desiredUrgent === true, "boss under 30% HP switches to urgent speedup");

    // Victory & defeat stingers stop looping BGM
    M.sync("VICTORY", { id: "dragon", isBoss: true, hp: 0, maxHp: 500 });
    ok(M.getState().desiredWorld === null && M.getState().lastStinger === "victory", "VICTORY plays victory stinger and stops BGM");
    M.sync("DEFEAT", { id: "dragon", isBoss: true, hp: 100, maxHp: 500 });
    ok(M.getState().desiredWorld === null && M.getState().lastStinger === "defeat", "DEFEAT plays defeat stinger and stops BGM");

    // Mute sync
    M.sync("QUESTION", { id: "slime", isBoss: false, hp: 100, maxHp: 100 });
    DH.SFX.setEnabled(false);
    ok(M.getState().muted === true && M.getState().playingWorld === null, "muting SFX silences music immediately");
    DH.SFX.setEnabled(true);
    ok(M.getState().muted === false && M.getState().desiredWorld === "slime", "unmuting restores desired world state");
    M.stop();
    M.setOn(false);
  });

  // T35: Look v3 — free #rrggbb colours, v1/v2 -> v3 upgrade, mix-and-match part slots & rendering
  suite("Look v3 free colours + mix-and-match (T35)", ["js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js"], (DH) => {
    const A = DH.AVATAR, P = DH.AVATAR_PALETTES;
    const hex = (list, i) => A.rgbToHex(list[i % list.length]);

    // 1. v1 -> v3 upgrade preserves skin, hair, hairColor, outfit colour, hat
    const u1 = A.normalize({ skin: 2, hair: 3, hairColor: 4, outfit: 2, hat: 1 }, "archer");
    ok(u1.v === 3 && u1.skin === hex(P.skin, 2) && u1.hair === "band" && u1.hairColor === hex(P.hair, 4) && u1.main === hex(P.cloth, 4) && u1.hat === "1" && u1.ears === "" && u1.tail === "" && u1.horns === "",
      "T35: v1 -> v3 upgrade keeps the exact same skin, hair, colours, and hat");

    // 2. v2 -> v3 upgrade keeps exact colours and maps race/raceVar to independent slots
    const u2Elf = A.normalize({ v: 2, race: "elf", raceVar: "", skin: 1, eyes: "sharp", eyeColor: 2, mouth: "cat", beard: "", blush: false, hair: "long", hairColor: 5, outfit: "mage", main: 8, trim: 2, hat: "1", acc: "scarf", pet: "owl", weapons: { mage: "moon" } }, "mage");
    ok(u2Elf.v === 3 && u2Elf.ears === "elf" && u2Elf.tail === "" && u2Elf.horns === ""
      && u2Elf.skin === hex(P.skin, 1) && u2Elf.eyeColor === hex(P.eye, 2) && u2Elf.hairColor === hex(P.hair, 5)
      && u2Elf.main === hex(P.cloth, 8) && u2Elf.trim === hex(P.cloth, 2) && u2Elf.hatColor === u2Elf.main && u2Elf.accColor === u2Elf.main
      && u2Elf.weapons.mage === "moon" && u2Elf.blush === false,
      "T35: v2 elf -> v3 keeps exact palette hexes, ears='elf', and all parts");

    const u2Fox = A.normalize({ v: 2, race: "beast", raceVar: "fox", skin: 3, hair: "spiky", hairColor: 1, outfit: "rogue", main: 3, trim: 6 }, "warrior");
    ok(u2Fox.v === 3 && u2Fox.ears === "fox" && u2Fox.tail === "fox" && u2Fox.horns === "",
      "T35: v2 beast(fox) -> v3 fills ears='fox' and tail='fox'");

    const u2Demon = A.normalize({ v: 2, race: "demon", raceVar: "ram", skin: 6, hair: "short", hairColor: 0, outfit: "knight", main: 7, trim: 2 }, "knight");
    ok(u2Demon.v === 3 && u2Demon.horns === "ram" && u2Demon.tail === "demon" && u2Demon.ears === "",
      "T35: v2 demon(ram) -> v3 fills horns='ram' and tail='demon'");

    // 3. Free mix-and-match + arbitrary hex colours render without missing layers (front + back)
    const mix = A.normalize({
      v: 3, race: "human", head: "human", ears: "cat", tail: "fox", horns: "small", markings: "",
      skin: "#7ec8e3", hair: "ponytail", hairColor: "#ff55aa", eyes: "big", eyeColor: "#22ff88",
      mouth: "grin", beard: "goatee", blush: true, outfit: "samurai", main: "#334499", trim: "#ffd700",
      hat: "2", hatColor: "#cc2244", acc: "cape", accColor: "#22aa77", pet: "cat", weapons: { warrior: "katana" }
    }, "warrior");
    const layers = DH.Avatar.layers(mix, "warrior");
    const names = layers.map((l) => l.name);
    ok(names.includes("ears_cat") && names.includes("tail_fox") && names.includes("horns_small") && names.includes("hat_2") && names.includes("acc_cape"),
      "T35: mixed hero (cat ears + fox tail + small horns + hat + cape) emits all part layers");
    ok(layers.every((l) => DH.AvatarColor.has(l.name)), "T35: every emitted layer exists in DH.AVATAR_SPRITES (zero missing layers)");
    const htmlFront = DH.Avatar.render(mix, "warrior", {});
    const htmlBack = DH.Avatar.render(mix, "warrior", { backView: true });
    const htmlBald = DH.Avatar.render(Object.assign({}, mix, { hair: "", ears: "", tail: "", horns: "", hat: "", acc: "", pet: "" }), "mage", { walking: true });
    ok(htmlFront.includes("lyr-tail") && htmlFront.includes("lyr-hat") && htmlBack.includes("lyr-tail") && !htmlBald.includes('src=""'),
      "T35: front, back, and all-'none' renders cleanly with no empty sprite src");

    // 4. Arbitrary hex colour ramp preserves 6 distinct shading levels
    const r = DH.AvatarColor.ramp("#7ec8e3", "skin");
    ok(Array.isArray(r) && r.length === 6 && r[0][0] >= r[5][0] && r[0][2] >= r[5][2],
      "T35: AvatarColor.ramp works with arbitrary hex colours and keeps 6 shading levels");
  });

  // T36: 14 animal species + markings + horns + hats/accs + back view + walk frames
  suite("Animal tribes, markings, horns & walk/back frames (T36)", ["js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js"], (DH) => {
    const A = DH.AVATAR, S = DH.AVATAR_SPRITES;
    const species = ["cat", "dog", "fox", "wolf", "rabbit", "bear", "mouse", "tiger", "panda", "raccoon", "goat", "owl", "frog", "dragonkin"];
    const hasAll6 = (base) => ["", "_s1", "_s2", "_back", "_back_s1", "_back_s2"].every((suf) => !!S[base + suf]);

    ok(species.every((sp) => hasAll6("head_" + sp) && hasAll6("ears_" + sp) && hasAll6("tail_" + sp)),
      "T36: all 14 animal species have head/ears/tail with front, _s1/_s2 walk frames, and _back/_back_s1/_back_s2");
    ok(hasAll6("ears_elf") && hasAll6("tail_demon"),
      "T36: elf ears and demon tail also have full front/walk/back frames");
    ok(["small", "ram", "antlers", "dragon"].every((h) => hasAll6("horns_" + h)),
      "T36: all 4 horn styles (small, ram, antlers, dragon) have front/walk/back frames");
    ok(["stripes", "spots", "eyemask", "belly", "socks"].every((m) => hasAll6("mark_" + m)),
      "T36: all 5 markings (stripes, spots, eyemask, belly, socks) have front/walk/back frames");
    ok(["beret", "feather", "leaf"].every((h) => hasAll6("hat_" + h)) && ["ribbon", "bell"].every((a) => hasAll6("acc_" + a)),
      "T36: new hats (beret, feather, leaf) and accessories (ribbon, bell) have front/walk/back frames");

    // Every species tribe preset + cross-species mix renders front/walk/back without empty srcs
    const renderOk = species.concat(["human", "elf", "dwarf", "demon"]).every((race, i) => {
      const look = A.applyRacePreset(A.normalize({}, "warrior"), race, "ram");
      look.markings = ["stripes", "spots", "eyemask", "belly", "socks"][i % 5];
      look.hat = ["beret", "feather", "leaf", "1", ""][i % 5];
      look.acc = ["ribbon", "bell", "scarf", "cape", ""][i % 5];
      const f = DH.Avatar.render(look, "warrior", { walking: true });
      const b = DH.Avatar.render(look, "warrior", { walking: true, backView: true });
      return !f.includes('src=""') && !b.includes('src=""') && f.includes("step-s1") && b.includes("step-s2");
    });
    ok(renderOk, "T36: all 18 tribes render cleanly in front/back walking cycles with no missing sprites");

    // T36.1: Frog has no ears/tail/hair, animal presets default hair="", 3 animal-friendly hairs, bigger palettes, clearEyes on animal head
    const frog = A.racePreset("frog");
    const tiger = A.racePreset("tiger");
    const dragon = A.racePreset("dragonkin");
    ok(frog.ears === "" && frog.tail === "" && frog.hair === "" && frog.skin === "#52b848",
      "T36.1: frog preset sets no ears, no tail, no hair, and green skin");
    ok(tiger.hair === "" && tiger.markings === "stripes" && tiger.skin === "#e47428" && tiger.markColor === "#242430",
      "T36.1: tiger preset sets no hair, orange fur, and black stripes");
    ok(dragon.hair === "" && dragon.horns === "dragon" && dragon.tail === "dragonkin",
      "T36.1: dragonkin preset sets no hair, dragon horns, and dragonkin tail");
    ok(species.every((sp) => A.racePreset(sp).hair === ""), "T36.1: every animal preset starts with no hair (hair='')");
    ok(["tuft", "mane", "fluff"].every((h) => !!S["hair_" + h] && !!S["hair_" + h + "_back"]),
      "T36.1: 3 animal-friendly hairstyles (tuft, mane, fluff) built with back views");
    ok(DH.AVATAR_PALETTES.skin.length >= 22 && DH.AVATAR_PALETTES.cloth.length >= 20,
      "T36.1: expanded fur (>=22) and outfit (>=20) palettes built");
    const animalWithSweep = DH.Avatar.layers(Object.assign(A.normalize({}, "warrior"), { head: "cat", hair: "sweep" }), "warrior");
    const hairLyr = animalWithSweep.find((l) => l.name === "hair_sweep");
    ok(hairLyr && hairLyr.clearEyes === true, "T36.1: existing hairstyles on animal heads clear the eye window");

    // T36.2: Look v3 coat patterns, shape variants, and 27 breed presets
    const coats = ["solid", "tabby", "point", "calico", "tortie", "tuxedo", "husky", "urajiro", "saddle", "dalmatian"];
    ok(Array.isArray(A.coats) && coats.every((c) => A.coats.some((o) => o.id === c)),
      "T36.2: catalog defines all 10 coat patterns");
    ok(coats.slice(1).every((c) => hasAll6("coat_" + c) && hasAll6("coat_" + c + "_body")),
      "T36.2: all 9 non-solid coat patterns have front/walk/back frames for head and body");
    ok(["cat_fluff", "dog_fluff", "dog_short", "dog_long"].every((h) => hasAll6("head_" + h))
      && ["cat_fold", "cat_big", "dog_point", "dog_long", "rabbit_lop"].every((e) => hasAll6("ears_" + e))
      && ["thin", "fluff", "curl", "stub"].every((t) => hasAll6("tail_" + t))
      && hasAll6("mark_chest_v"),
      "T36.2: all new head, ear, tail shape variants and chest_v marking have front/walk/back frames");

    // Old v1/v2 looks default coat="solid" + valid hex coatColor2/coatColor3
    const oldV1 = A.normalize({ skin: 1, hair: 0 }, "warrior");
    const oldV2 = A.normalize({ v: 2, race: "cat", skin: 2, main: 0, trim: 2 }, "warrior");
    ok(oldV1.coat === "solid" && A.isHex(oldV1.coatColor2) && A.isHex(oldV1.coatColor3)
      && oldV2.coat === "solid" && A.isHex(oldV2.coatColor2) && A.isHex(oldV2.coatColor3),
      "T36.2: v1 and v2 looks upgrade cleanly with coat='solid' and valid hex coatColor2/coatColor3");

    // Point coat tints ears & tail with coat2skin role
    const siamese = A.applyBreed(A.normalize({}, "warrior"), "cat_siamese");
    const siamLayers = DH.Avatar.layers(siamese, "warrior");
    ok(siamLayers.some((l) => l.name === "coat_point" && l.palRole === "coat")
      && siamLayers.some((l) => l.name === "ears_cat_big" && l.palRole === "coat2skin")
      && siamLayers.some((l) => l.name === "tail_thin" && l.palRole === "coat2skin"),
      "T36.2: point coat applies coat layer and coat2skin tinting to ears and tail");

    // All 27 breed presets (10 cats, 11 dogs, 6 others) normalize & render front/back/walk with zero missing sprites
    const catB = A.breeds.filter((b) => b.species === "cat");
    const dogB = A.breeds.filter((b) => b.species === "dog");
    const othB = A.breeds.filter((b) => b.species !== "cat" && b.species !== "dog");
    ok(catB.length === 10 && dogB.length === 11 && othB.length === 6,
      "T36.2: DH.AVATAR.breeds contains 10 cats, 11 dogs, and 6 rabbit/fox/bear presets (27 total)");
    const allBreedsOk = A.breeds.every((b) => {
      const l = A.normalize(A.applyBreed(A.normalize({}, "warrior"), b.id), "warrior");
      const lyrs = DH.Avatar.layers(l, "warrior");
      const f = DH.Avatar.render(l, "warrior", { walking: true });
      const bk = DH.Avatar.render(l, "warrior", { walking: true, backView: true });
      return lyrs.every((x) => DH.AvatarColor.has(x.name)) && !f.includes('src=""') && !bk.includes('src=""');
    });
    ok(allBreedsOk, "T36.2: all 27 breed presets normalize and render front/back/walk cleanly with 0 missing sprites");

    // T37: coat_body & markings render UNDER outfit_* (clothes/shoes always on top of fur)
    const shibaL = DH.Avatar.layers(A.applyBreed(A.normalize({ markings: "socks" }, "warrior"), "dog_shiba"), "warrior");
    const shibaNames = shibaL.map((l) => l.name);
    const idxCoatBody = shibaNames.indexOf("coat_urajiro_body");
    const idxOutfit = shibaNames.indexOf("outfit_tunic");
    const idxHead = shibaNames.indexOf("head_dog_short");
    ok(idxCoatBody >= 0 && idxOutfit > idxCoatBody && idxHead > idxOutfit,
      "T37: coat_*_body sits under outfit_* so clothes/shoes never get painted over by coat patterns");

    // T37: hats 1 (witch), 3 (headband), 4 (hood), 5 (helmet) follow hatColor ("hat" palRole)
    const hatOk = ["1", "3", "4", "5", "beret", "feather"].every((hid) => {
      const lyrs = DH.Avatar.layers(A.normalize({ v: 3, hat: hid, hatColor: "#11cc88" }, "warrior"), "warrior");
      return lyrs.some((l) => l.name === "hat_" + hid && l.palRole === "hat");
    });
    ok(hatOk, "T37: hats 1, 3, 4, 5, beret, and feather all use palRole='hat' (hatColor)");

    // T38: 40 random Look v3 heroes (with breeds/coats/free hexes) render cleanly with 0 missing sprites
    const jobs = ["warrior", "archer", "mage", "knight", "priest"];
    let all40 = true;
    for (let i = 0; i < 40; i++) {
      const jb = jobs[i % jobs.length];
      const rl = A.normalize(A.random(jb, () => false), jb);
      const lyrs = DH.Avatar.layers(rl, jb);
      const fr = DH.Avatar.render(rl, jb, { walking: true });
      const bk = DH.Avatar.render(rl, jb, { walking: true, backView: true });
      if (!lyrs.every((x) => DH.AvatarColor.has(x.name)) || fr.includes('src=""') || bk.includes('src=""')) all40 = false;
    }
    ok(all40, "T38: 40 random Look v3 heroes render cleanly in front/back/walk with 0 missing sprites");
  });

  // T37: Creator pure helper check (randomizeColorsOnly preserves all shape/part slots)
  suite("Creator Adventurer Card helpers (T37)", ["js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js", "js/ui/creator.js"], (DH) => {
    const A = DH.AVATAR;
    const orig = A.applyBreed(A.normalize({ outfit: "mage", hat: "4", acc: "scarf", pet: "owl" }, "mage"), "dog_husky");
    const copy = JSON.parse(JSON.stringify(orig));
    DH.Creator.randomizeColorsOnly(copy);
    ok(copy.race === orig.race && copy.head === orig.head && copy.ears === orig.ears && copy.tail === orig.tail
      && copy.coat === orig.coat && copy.outfit === orig.outfit && copy.hat === orig.hat && copy.acc === orig.acc && copy.pet === orig.pet
      && A.isHex(copy.skin) && A.isHex(copy.coatColor2) && A.isHex(copy.coatColor3) && A.isHex(copy.main) && A.isHex(copy.trim) && A.isHex(copy.hatColor),
      "T37: randomizeColorsOnly keeps every part/coat/outfit/gear slot intact and writes valid #rrggbb hexes");
  });

  // T39: 12 new guild story props built into DH.PROP_SPRITES
  suite("Guild story props (T39)", ["js/data/prop-sprites.js"], (DH) => {
    const newProps = ["veg_crate", "shop_sign", "dragon_egg", "sack", "water_bucket", "bell", "lantern", "anvil", "hay_bale", "mine_cart", "wooden_beam", "trunk"];
    ok(newProps.every((id) => typeof DH.PROP_SPRITES[id] === "string" && DH.PROP_SPRITES[id].startsWith("data:image/png;base64,")),
      "T39: all 12 new guild story props exist in DH.PROP_SPRITES as valid data URLs");
  });

  // T40: NPC portraits from Look v3 creator parts
  suite("NPC portraits (T40)", ["js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js", "js/data/story.js", "js/data/npcs.js"], (DH) => {
    const N = DH.NPCS, A = DH.AVATAR;
    const reqIds = ["mew", "brun", "silver_fox", "silver_owl", "silver_rhino", "uncle_goat", "cheche"];
    ok(reqIds.every((id) => N.list[id] && N.list[id].look && N.list[id].look.v === 3),
      "T40: all 7 guild NPC entries defined with Look v3");
    ok(reqIds.every((id) => {
      const npc = N.list[id];
      const lyrs = DH.Avatar.layers(A.normalize(npc.look, npc.job), npc.job);
      const html = N.portraitHtml(id);
      return lyrs.every((l) => DH.AvatarColor.has(l.name)) && html.includes("npc-portrait") && !html.includes('src=""');
    }), "T40: every NPC portrait renders cleanly via DH.Avatar.render with 0 missing sprites");
    ok(N.portraitHtml("🐱 ป้ามิว").includes("npc-portrait")
      && N.portraitHtml("🐻 หัวหน้าบรุน").includes("npc-portrait")
      && N.portraitHtml("ปาร์ตี้ดาบเงิน").includes("npc-portrait-trio")
      && N.portraitHtml("ลุงแพะ").includes("npc-portrait")
      && N.portraitHtml("เชเช").includes("npc-portrait"),
      "T40: portraitHtml resolves all Thai speaker labels including Silver Sword trio");
    ok(["slime", "goblin", "fenrir", "orc", "dragon"].every((id) => !!N.forStage(id)),
      "T40: every stage has a matching NPC for its after-boss scene");
  });

  // T41: Guild Hall (rank-up F->E->D->C->B->S, 3 quest notes per stage, rewards, after-boss skip, save/resume)
  // Lead 2026-11-30 (owner: "what you take is what you meet"): zone quest board, pick 2 of 3, then the boss.
  suite("Zones: quest board, work/hunt quests, boss", [
    "js/data/characters.js", "js/data/tactics.js", "js/data/mistakes.js", "js/data/stages.js", "js/data/zones.js",
    "js/data/story.js", "js/data/quests.js", "js/data/questions.js",
    "js/core/grading.js", "js/core/adaptive.js", "js/core/mastery.js", "js/sfx.js", "js/core/game.js"
  ], (DH) => {
    const G = DH.Game, Z = DH.ZONES;
    const ids = new Set(DH.QUESTIONS.map((q) => q.id));
    ok(DH.STAGES.every((st) => Z[st.monsterId] && Z[st.monsterId].quests.length === 5 && Z[st.monsterId].pick === 2),
      "every zone has 5 quests and the player picks 2");
    ok(Object.keys(Z).every((k) => Z[k].quests.filter((q) => q.type === "work").length === 4 && Z[k].quests.filter((q) => q.type === "hunt").length === 1),
      "every zone has 4 work quests (no monster) and 1 hunt quest");
    ok(Object.keys(Z).every((k) => Z[k].quests.every((q) => q.pool.length >= q.n && q.pool.every((id) => ids.has(id))) && Z[k].boss.pool.every((id) => ids.has(id))),
      "every quest and boss pool lists real questions in play, enough for its question count");
    ok(Object.keys(Z).every((k) => Z[k].quests.every((q) => q.type !== "work" || (q.ob && q.reward && q.open && q.win && q.fail))),
      "every work quest has an object, a reward and its lines");
    ok(Object.keys(Z).every((k, zi) => Z[k].quests.every((q) => q.pool.every((id) => DH.QUESTIONS.find((x) => x.id === id).stage === zi + 1))),
      "a zone's quests only use questions from its own stage");

    G.setCallbacks(() => {}, () => {});
    G.newRun(1);
    let g = G.getState();
    ok(g.phase === "ZONE_BOARD" && g.zoneDone.length === 0, "a zone starts on its quest board");
    G.startZoneBoss();
    ok(G.getState().phase === "ZONE_BOARD", "the boss stays locked before 2 quests are done");
    const work = Z.goblin.quests.find((q) => q.type === "work");
    G.startZoneQuest(work.id); g = G.getState();
    ok(g.phase === "ENCOUNTER" && g.monster.work && g.monster.questId === work.id && g.monster.id === "task", "a work quest has no monster: the target is the quest's job");
    G.startQuestion(); g = G.getState();
    ok(g.intent === null && work.pool.indexOf(g.curQ.id) >= 0, "work quests have no monster intent and ask their own questions");
    const cards0 = g.cards.length;
    g.monster.hp = 0; G.afterBattle(); g = G.getState();
    ok(g.phase === "QUESTION" && g.qInStage === 2, "a work quest asks all its questions even when the job is already done");
    g.monster.hp = 0; G.afterBattle(); g = G.getState();
    ok(g.phase === "QUEST_DONE" && g.lastQuest.won && g.lastQuest.msg && g.cards.length === cards0 + 1 && !g.draft, "a work quest done well gives its reward (card), no draft");
    G.backToBoard(); g = G.getState();
    ok(g.phase === "ZONE_BOARD" && g.zoneDone.length === 1, "back to the board with 1 quest done");
    G.startZoneQuest(work.id);
    ok(G.getState().phase === "ZONE_BOARD", "a finished quest can't be taken again");
    const hunt = Z.goblin.quests.find((q) => q.type === "hunt");
    G.startZoneQuest(hunt.id); g = G.getState();
    ok(g.monster.mini && !g.monster.work && g.monster.questId === hunt.id, "a hunt quest is a minion fight");
    const bonus0 = g.bossBonusHp;
    g.qInStage = g.monster.count; G.afterBattle(); g = G.getState();
    ok(g.phase === "QUEST_DONE" && !g.lastQuest.won && !g.lastQuest.msg && g.bossBonusHp === bonus0, "a failed quest gives no reward and adds no HP to the dragon");
    G.backToBoard();
    const third = Z.goblin.quests.find((q) => q.id !== work.id && q.id !== hunt.id);
    G.startZoneQuest(third.id);
    ok(G.getState().phase === "ZONE_BOARD", "after 2 quests the third one is locked");
    G.startZoneBoss(); g = G.getState();
    ok(g.phase === "ENCOUNTER" && !g.monster.questId && g.monster.zoneBoss && g.monster.id === "goblin", "then the zone boss");
    G.startQuestion(); g = G.getState();
    ok(Z.goblin.boss.pool.indexOf(g.curQ.id) >= 0 || g.usedQids.length > 0, "the boss asks its own questions first");
    g.hearts = 1; g.monster.hp = 0; G.afterBattle(); g = G.getState();
    ok(g.phase === "MON_DEFEAT" && Array.isArray(g.draft) && g.hearts === 2, "beating the boss: card draft + 1 heart back");
    G.finishAfterBoss(); G.enterGuildHall(); g = G.getState();
    ok(g.phase === "GUILD_HALL" && g.rankTo === "D", "rank goes up only after the boss");
    G.leaveGuild(); g = G.getState();
    ok(g.phase === "ZONE_BOARD" && g.stageIdx === 2 && g.zoneDone.length === 0, "leaving the guild opens the next zone's board");
    delete DH.ZONES; // later suites test the one-boss-per-stage flow (classroom-style)
  });

  suite("Guild Hall, quests, after-boss & save/resume (T41)", [
    "js/data/characters.js", "js/data/tactics.js", "js/data/mistakes.js", "js/data/stages.js",
    "js/data/story.js", "js/data/quests.js", "js/data/questions.js",
    "js/core/grading.js", "js/core/adaptive.js", "js/core/mastery.js", "js/sfx.js", "js/core/game.js"
  ], (DH) => {
    const Q = DH.QUESTS, G = DH.Game;
    const stages = ["slime", "goblin", "fenrir", "orc", "dragon"];
    ok(stages.every((id) => Q.forStage(id).length === 3), "T41: every stage has 3 quest notes in DH.QUESTS");
    ok(stages.every((id) => {
      const rews = new Set(Q.forStage(id).map((q) => q.reward));
      return rews.has("card") && rews.has("heart") && rews.has("draft");
    }), "T41: each stage's 3 quest notes offer all 3 reward types (card, heart, draft)");
    ok(Q.rankAfterStage(0, true).to === "E" && Q.rankAfterStage(1, true).to === "D"
      && Q.rankAfterStage(2, true).to === "C" && Q.rankAfterStage(3, true).to === "B"
      && Q.rankAfterStage(4, true).to === "S",
      "T41: rank progression follows F->E->D->C->B->S");

    // Full single-player transition: afterBattle (kill) -> MON_DEFEAT (afterBossDone=false) -> finishAfterBoss -> enterGuildHall (rank F->E) -> pickQuest (heart/card/draft) -> ENCOUNTER + save/resume
    G.setCallbacks(() => {}, () => {});
    G.newRun(0);
    let g = G.getState();
    ok(g.rank === "F", "T41: new run starts at guild rank F");
    g.monster.hp = 0;
    G.afterBattle();
    g = G.getState();
    ok(g.phase === "MON_DEFEAT" && g.afterBossDone === false, "T41: defeating a monster opens the skippable after-boss scene");
    G.finishAfterBoss();
    ok(G.getState().afterBossDone === true, "T41: one-tap finishAfterBoss reveals draft/next step");
    G.enterGuildHall();
    g = G.getState();
    ok(g.phase === "GUILD_HALL" && g.rankFrom === "F" && g.rankTo === "E" && g.rank === "E" && g.questNotes.length === 3,
      "T41: Guild Hall promotes rank F->E and offers 3 quest notes for stage 2 (goblin)");

    // Save & resume while in GUILD_HALL
    G.saveRun(true);
    const saved = G.getSavedRun();
    ok(saved && saved.g.phase === "GUILD_HALL" && saved.g.rank === "E", "T41: dh_solo_run saves cleanly on GUILD_HALL");
    ok(G.resumeRun() === true && G.getState().phase === "GUILD_HALL" && G.getState().questNotes.length === 3,
      "T41: resumeRun restores GUILD_HALL with rank & quest notes intact");

    // Pick the "draft" quest reward -> enters stage 2 ENCOUNTER with extraDraft=1
    const draftNote = g.questNotes.find((x) => x.reward === "draft");
    G.pickQuest(draftNote.id);
    g = G.getState();
    ok(g.phase === "ENCOUNTER" && g.stageIdx === 1 && g.extraDraft === 1 && g.activeQuest.id === draftNote.id,
      "T41: picking draft quest advances to stage 2 ENCOUNTER with extraDraft=+1");
    // Defeat stage 2 -> draft has +1 extra choice (4 for warrior instead of 3)
    g.monster.hp = 0;
    G.afterBattle();
    ok(G.getState().draft.length === 4, "T41: extraDraft reward grants +1 extra card choice after next stage");

    // Test heart quest reward & S-rank on Dragon victory
    G.finishAfterBoss();
    G.enterGuildHall();
    g = G.getState();
    g.hearts = 1;
    const heartNote = g.questNotes.find((x) => x.reward === "heart");
    G.pickQuest(heartNote.id);
    ok(G.getState().hearts === 2 && G.getState().rank === "D", "T41: heart quest restores +1 heart and rank is D");

    // Jump to dragon boss kill -> VICTORY with rank S
    G.newRun(4);
    g = G.getState();
    g.rank = "B";
    g.monster.hp = 0;
    G.afterBattle();
    g = G.getState();
    ok(g.phase === "VICTORY" && g.rank === "S" && g.rankTo === "S", "T41: defeating the dragon promotes rank to S");
  });

  // T39 + T40 + T41: Guild props, NPC portraits, after-boss scene, rank-up, quest board & save/resume
  suite("Guild story props, NPC portraits & Guild Hall (T39-T41)", [
    "js/data/prop-sprites.js", "js/data/characters.js", "js/data/tactics.js",
    "js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js",
    "js/data/stages.js", "js/data/story.js", "js/data/npcs.js", "js/data/quests.js",
    "js/data/mistakes.js", "js/data/questions.js", "js/sfx.js",
    "js/core/grading.js", "js/core/adaptive.js", "js/core/mastery.js", "js/core/game.js"
  ], (DH) => {
    // T39: all 12 new guild story props exist in DH.PROP_SPRITES
    const newProps = ["veg_crate", "shop_sign", "dragon_egg", "sack", "water_bucket", "bell", "lantern", "anvil", "hay_bale", "mine_cart", "wooden_beam", "trunk"];
    ok(newProps.every((id) => typeof DH.PROP_SPRITES[id] === "string" && DH.PROP_SPRITES[id].startsWith("data:image/")),
      "T39: all 12 new guild story props built into DH.PROP_SPRITES");

    // T40: all guild NPCs + Silver Sword trio resolve Thai labels & render cleanly with 0 missing sprites
    const npcIds = ["mew", "brun", "silver_fox", "silver_owl", "silver_rhino", "uncle_goat", "cheche"];
    const npcsOk = npcIds.every((id) => {
      const n = DH.NPCS.list[id];
      const lyrs = DH.Avatar.layers(n.look, n.job);
      const html = DH.NPCS.portraitHtml(id, { size: "sm" });
      return lyrs.every((l) => DH.AvatarColor.has(l.name)) && html.includes("npc-portrait") && !html.includes('src=""');
    });
    ok(npcsOk, "T40: all 7 NPC looks (ป้ามิว, หัวหน้าบรุน, ปาร์ตี้ดาบเงิน×3, ลุงแพะ, เชเช) render cleanly with 0 missing sprites");
    ok(DH.NPCS.portraitHtml("🐱 ป้ามิว").includes("npc-portrait")
      && DH.NPCS.portraitHtml("🐻 หัวหน้าบรุน").includes("npc-portrait")
      && DH.NPCS.portraitHtml("ปาร์ตี้ดาบเงิน").includes("npc-portrait-trio")
      && DH.NPCS.portraitHtml("ลุงแพะ").includes("npc-portrait")
      && DH.NPCS.portraitHtml("เชเช").includes("npc-portrait"),
      "T40: Thai speaker labels resolve cleanly to NPC single/trio portraits");

    // T41: 3 quest notes per stage, rank progression F->E->D->C->B->S, after-boss, Guild Hall rewards & save/resume
    const stageIds = ["slime", "goblin", "fenrir", "orc", "dragon"];
    ok(stageIds.every((sid) => {
      const qs = DH.QUESTS.forStage(sid);
      const rews = new Set(qs.map((q) => q.reward));
      return qs.length === 3 && rews.has("card") && rews.has("heart") && rews.has("draft");
    }), "T41: every stage has 3 quest notes covering card, heart, and draft rewards");

    const rSeq = [0, 1, 2, 3, 4].map((i) => DH.QUESTS.rankAfterStage(i, true).to);
    ok(rSeq.join(",") === "E,D,C,B,S", "T41: rank progression flips F->E->D->C->B->S across stages");

    // Full single-player transition: MON_DEFEAT -> afterBossDone -> GUILD_HALL -> pickQuest (all 3 rewards) -> ENCOUNTER + save/resume
    const G = DH.Game;
    G.setCallbacks(() => {}, () => {});
    G.newRun(0);
    let g = G.getState();
    ok(g.rank === "F", "T41: new run starts at Guild rank F");
    g.monster.hp = 0;
    G.afterBattle();
    g = G.getState();
    ok(g.phase === "MON_DEFEAT" && g.afterBossDone === false, "T41: defeating a normal boss opens after-boss scene first");
    G.finishAfterBoss();
    ok(G.getState().afterBossDone === true, "T41: one-tap finishAfterBoss skips/completes after-boss scene");
    G.pickDraft(G.getState().draft[0]);
    G.enterGuildHall();
    g = G.getState();
    ok(g.phase === "GUILD_HALL" && g.rankFrom === "F" && g.rankTo === "E" && g.rank === "E" && g.questNotes.length === 3,
      "T41: Guild Hall promotes F->E and presents 3 quest notes for stage 2 (goblin)");

    // Save/resume right inside GUILD_HALL
    G.saveRun(true);
    ok(G.resumeRun() === true && G.getState().phase === "GUILD_HALL" && G.getState().rank === "E" && G.getState().questNotes.length === 3,
      "T41: dh_solo_run saves and resumes cleanly inside GUILD_HALL");

    // Pick 'draft' quest -> enters stage 2 ENCOUNTER with activeQuest and extraDraft=1
    const qDraft = G.getState().questNotes.find((q) => q.reward === "draft");
    G.pickQuest(qDraft.id);
    g = G.getState();
    ok(g.phase === "ENCOUNTER" && g.stageIdx === 1 && g.activeQuest.id === qDraft.id && g.extraDraft === 1,
      "T41: picking draft quest enters next stage ENCOUNTER with +1 extraDraft choice");
    // Defeat goblin -> draft offers +1 choice (4 for warrior instead of 3)
    g.monster.hp = 0;
    G.afterBattle();
    ok(G.getState().draft.length === 4 && G.getState().extraDraft === 0,
      "T41: extraDraft reward grants +1 card choice in the next treasure draft");

    // Pick 'heart' quest on next Guild Hall (stage 2 -> 3, E -> D)
    G.finishAfterBoss();
    G.pickDraft(G.getState().draft[0]);
    G.getState().hearts = 2;
    G.enterGuildHall();
    const qHeart = G.getState().questNotes.find((q) => q.reward === "heart");
    G.pickQuest(qHeart.id);
    ok(G.getState().rank === "D" && G.getState().hearts === 3 && G.getState().stageIdx === 2,
      "T41: heart quest restores +1 heart and advances E->D to stage 3");

    // Dragon win -> VICTORY with rank S
    G.newRun(4);
    G.getState().rank = "B";
    G.getState().monster.hp = 0;
    G.afterBattle();
    ok(G.getState().phase === "VICTORY" && G.getState().rank === "S" && G.getState().rankFrom === "B",
      "T41: defeating the dragon promotes rank B->S on VICTORY");
  });

  // T43: Boss intro, after-boss win, and boss flee films for all 5 zones
  suite("Boss films (T43)", [
    "js/data/stages.js", "js/data/story.js", "js/data/npcs.js",
    "js/data/zones.js", "js/data/cutscenes.js"
  ], (DH) => {
    const zones = ["slime", "goblin", "fenrir", "orc", "dragon"];
    const C = DH.CUTSCENES;
    ok(typeof C.bossIntro === "function" && typeof C.bossDown === "function" && typeof C.bossFlee === "function",
      "T43: DH.CUTSCENES exports bossIntro, bossDown, and bossFlee");

    const checkSteps = (steps) => {
      if (!Array.isArray(steps) || !steps.length || !steps[0].bg) return false;
      const walk = (arr) => arr.every((s) => {
        if (!s) return true;
        if (s.par) return walk(s.par);
        if (s.say || s.narr) return typeof s.vo === "string" && s.vo.trim().length > 0;
        return true;
      });
      return walk(steps);
    };

    const flatSteps = (arr) => arr.reduce((out, s) => out.concat(s && s.par ? flatSteps(s.par) : [s]), []);
    zones.forEach((z) => {
      const intro = C.bossIntro(z, { name: "เทส" });
      const down = C.bossDown(z, { name: "เทส", heal: true, hearts: 3, max: 3 });
      const flee = C.bossFlee(z, { name: "เทส" });
      ok(checkSteps(intro), "T43: bossIntro('" + z + "') starts with bg and every say/narr has vo");
      ok(checkSteps(down), "T43: bossDown('" + z + "') starts with bg and every say/narr has vo");
      ok(checkSteps(flee), "T43: bossFlee('" + z + "') starts with bg and every say/narr has vo");
      ok(flatSteps(down).some((s) => s && s.fx === "card" && /หัวใจ/.test(s.text || "")),
        "T43: bossDown('" + z + "') with heal=true shows heart heal card");
    });

    const dragonIntro = C.bossIntro("dragon", { name: "เทส" });
    ok(flatSteps(dragonIntro).some((s) => s && s.cam && s.cam.zoom > 1),
      "T43: dragon bossIntro uses camera zoom for a bigger final-boss feel");

    // T44: Ending film after calming the dragon
    ok(typeof C.ending === "function", "T44: DH.CUTSCENES exports ending");
    const end = C.ending({ name: "เทส", rankFrom: "B" });
    const flatEnd = flatSteps(end);
    ok(checkSteps(end) && end[0].bg === "volcano", "T44: ending starts with volcano bg and every say/narr has vo");
    ok(flatEnd.some((s) => s && s.bg === "guild_hall"), "T44: ending transitions to guild_hall for celebration");
    ok(flatEnd.some((s) => s && s.fx === "card" && /B → S/.test(s.text || ""))
      && flatEnd.some((s) => s && s.fx === "stamp" && s.text === "แรงก์ S"),
      "T44: ending shows Rank B -> S card and Rank S stamp");
    ok(end[end.length - 1] && end[end.length - 1].title === "จบภาคที่ 1",
      "T44: ending closes with 'จบภาคที่ 1' title card");
  });

  // T45: Livelier film engine (step docs + DH.Cutscene.play export)
  suite("Cutscene engine (T45)", ["js/ui/cutscene.js"], (DH) => {
    const src = fs.readFileSync(path.join(ROOT, "js/ui/cutscene.js"), "utf8");
    const header = src.split("(function")[0];
    ok(typeof DH.Cutscene === "object" && typeof DH.Cutscene.play === "function",
      "T45: DH.Cutscene exports play()");
    ok(/\bdrag\b/.test(header) && /\brope\b/.test(header) && /\bset\b/.test(header),
      "T45: cutscene.js step list comment documents drag, rope, and set");
  });

  // T46: Set pieces (DH.SCENES.set) and veg_cart prop
  suite("Set pieces & veg_cart prop (T46)", ["js/data/scenes.js", "js/data/prop-sprites.js", "js/data/zones.js", "js/data/questions.js"], (DH) => {
    const sets = ["veg_rows", "veg_rows_front", "goo_pond", "wood_beam", "tree_lift", "branch", "ice_lake", "rock_ledge", "rails", "fort_hall", "lava_pit"];
    ok(typeof DH.SCENES.set === "function", "T46: DH.SCENES.set is a function");
    ok(sets.every((k) => { const u = DH.SCENES.set(k); return typeof u === "string" && u.startsWith("data:image/svg+xml"); }),
      "T46: all 11 set pieces resolve to SVG data URLs in DH.SCENES.set");
    ok(DH.SCENES.set("no_such_set") === null, "T46: unknown set key returns null");
    ok(typeof DH.PROP_SPRITES.veg_cart === "string" && DH.PROP_SPRITES.veg_cart.startsWith("data:image/"),
      "T46: DH.PROP_SPRITES.veg_cart built by tools/props/build_props.py");
    const z1Cart = DH.ZONES.slime.quests.find((q) => q.id === "z1_veg_cart");
    ok(z1Cart && z1Cart.ob === "veg_cart", "T46: z1_veg_cart uses ob='veg_cart'");
    const qIds = ["s1_cart_goo_pull", "s1_cart_dirt_push", "s2_cart_ramp_oil_rope"];
    ok(qIds.every((id) => { const q = DH.QUESTIONS.find((x) => x.id === id); return q && q.ob === "veg_cart"; }),
      "T46: s1_cart_goo_pull, s1_cart_dirt_push, and s2_cart_ramp_oil_rope use ob='veg_cart'");
  });

  // T47: Every quest film (intro + win/fail outro), boss film, and ending passes structural & reference checks
  suite("Re-staged quest & boss films (T47)", [
    "js/data/scenes.js", "js/data/prop-sprites.js", "js/data/stages.js", "js/data/story.js",
    "js/data/npcs.js", "js/data/zones.js", "js/data/cutscenes.js"
  ], (DH) => {
    const C = DH.CUTSCENES;
    const validateFilm = (steps, label) => {
      if (!Array.isArray(steps) || !steps.length || !steps[0].bg) return label + ": missing leading bg";
      const actors = new Set();
      const checkStep = (s) => {
        if (!s) return null;
        if (s.par) {
          // Within par, register all adds first so sibling steps in the same par can reference them
          s.par.forEach((p) => { if (p && p.add) actors.add(p.add); });
          for (const p of s.par) { const err = checkStep(p); if (err) return err; }
          return null;
        }
        if (s.add) actors.add(s.add);
        if (s.remove) actors.delete(s.remove);
        if ((s.say || s.narr) && !(typeof s.vo === "string" && s.vo.trim().length > 0)) return label + ": missing vo";
        if (s.set && !DH.SCENES.set(s.set)) return label + ": unknown set '" + s.set + "'";
        if (s.rope) {
          if (typeof s.from === "string" && !actors.has(s.from)) return label + ": rope.from '" + s.from + "' not added";
          if (typeof s.to === "string" && !actors.has(s.to)) return label + ": rope.to '" + s.to + "' not added";
        }
        if (s.drag) {
          const ids = Array.isArray(s.drag) ? s.drag : [s.drag];
          for (const id of ids) {
            if (!actors.has(id)) return label + ": drag '" + id + "' not added";
          }
        }
        return null;
      };
      for (const st of steps) {
        const err = checkStep(st);
        if (err) return err;
      }
      return null;
    };

    const errs = [];
    let questCount = 0;
    Object.keys(DH.ZONES).forEach((z) => {
      DH.ZONES[z].quests.forEach((zq) => {
        questCount++;
        const e1 = validateFilm(C.questIntro(z, zq, { name: "เทส" }), zq.id + ".intro");
        const e2 = validateFilm(C.questOutro(z, zq, true, "รางวัล", { name: "เทส" }), zq.id + ".outro(win)");
        const e3 = validateFilm(C.questOutro(z, zq, false, "", { name: "เทส" }), zq.id + ".outro(fail)");
        if (e1) errs.push(e1);
        if (e2) errs.push(e2);
        if (e3) errs.push(e3);
      });
    });
    ok(questCount === 25 && errs.length === 0,
      "T47: all 25 quest intro/win/fail films have bg, vo, valid set keys, and valid rope/drag refs" + (errs.length ? " (" + errs.join("; ") + ")" : ""));

    const bossErrs = [];
    ["slime", "goblin", "fenrir", "orc", "dragon"].forEach((z) => {
      [
        validateFilm(C.bossIntro(z, { name: "เทส" }), z + ".bossIntro"),
        validateFilm(C.bossDown(z, { name: "เทส", heal: true, hearts: 3, max: 3 }), z + ".bossDown"),
        validateFilm(C.bossFlee(z, { name: "เทส" }), z + ".bossFlee")
      ].forEach((e) => { if (e) bossErrs.push(e); });
    });
    const endErr = validateFilm(C.ending({ name: "เทส", rankFrom: "B" }), "ending");
    if (endErr) bossErrs.push(endErr);
    ok(bossErrs.length === 0,
      "T47: all 5 zone boss films and ending pass bg, vo, set, rope, and drag checks" + (bossErrs.length ? " (" + bossErrs.join("; ") + ")" : ""));

    // Spot-check key T47 staging requirements
    const flat = (arr) => arr.reduce((o, s) => o.concat(s && s.par ? flat(s.par) : [s]), []);
    const cartWin = flat(C.questOutro("slime", DH.ZONES.slime.quests[0], true, "", { name: "เทส" }));
    ok(cartWin.some((s) => s && s.set === "goo_pond") && cartWin.some((s) => s && s.add === "p0" && s.ref === "veg_cart")
      && cartWin.some((s) => s && s.drag === "hero") && cartWin.some((s) => s && s.rope),
      "T47: z1_veg_cart win uses goo_pond, veg_cart, rope, and drag:'hero'");
    const endFlat = flat(C.ending({ name: "เทส", rankFrom: "B" }));
    ok(endFlat.some((s) => s && s.set === "lava_pit") && endFlat.some((s) => s && s.rope && s.kind === "chain")
      && endFlat.some((s) => s && s.unrope),
      "T47: ending hangs egg cage over lava_pit by chains and unropes when opened");
  });

  // T49: Stage shake animations must not animate transform (preserves #hgWorld scale(k))
  suite("Stage shake CSS & phone summary (T49)", [], () => {
    const extractKf = (css, name) => {
      const m = css.match(new RegExp("@keyframes\\s+" + name + "\\s*\\{([\\s\\S]*?\\n)\\}"));
      return m ? m[1] : "";
    };
    const scenesCss = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
    const fxCss = fs.readFileSync(path.join(ROOT, "css/anim-fx.css"), "utf8");
    const critBody = extractKf(scenesCss, "critShake");
    const sceneBody = extractKf(fxCss, "sceneShake");
    ok(critBody.length > 0 && !/\btransform\s*:/.test(critBody) && /\btranslate\s*:/.test(critBody),
      "T49: critShake in css/scenes.css uses translate and has no transform:");
    ok(sceneBody.length > 0 && !/\btransform\s*:/.test(sceneBody) && /\btranslate\s*:/.test(sceneBody),
      "T49: sceneShake in css/anim-fx.css uses translate and has no transform:");
  });

  // T50: Battle effects that hit hard (no transform keyframes on scene-stage / hg-world)
  suite("Battle FX safety & coverage (T50)", [], () => {
    const fxCss = fs.readFileSync(path.join(ROOT, "css/anim-fx.css"), "utf8");
    const stripComments = fxCss.replace(/\/\*[\s\S]*?\*\//g, "");
    const kfMap = {};
    const kfRe = /@keyframes\s+([\w-]+)\s*\{([\s\S]*?\n)\}/g;
    let m;
    while ((m = kfRe.exec(stripComments))) kfMap[m[1]] = m[2];
    const badStageAnims = [];
    const ruleRe = /([^{}@]+)\{([^{}]+)\}/g;
    while ((m = ruleRe.exec(stripComments))) {
      const sel = m[1], body = m[2];
      if (/\b(scene-stage|hg-world)\b/.test(sel)) {
        const animMatch = body.match(/animation(?:-name)?\s*:\s*([^;]+)/);
        if (animMatch) {
          animMatch[1].split(",").forEach((part) => {
            const name = part.trim().split(/\s+/)[0];
            if (kfMap[name] && /\btransform\s*:/.test(kfMap[name])) badStageAnims.push(sel.trim() + " -> " + name);
          });
        }
      }
    }
    ok(badStageAnims.length === 0,
      "T50: css/anim-fx.css has no @keyframes animating transform on scene-stage or hg-world" + (badStageAnims.length ? " (" + badStageAnims.join(", ") + ")" : ""));
    ok(fxCss.includes(".ult-cutin") && fxCss.includes(".volley-arrow") && fxCss.includes(".magic-circle")
      && fxCss.includes(".debris") && fxCss.includes(".crit-screen-flash") && fxCss.includes(".hurt-vignette")
      && fxCss.includes("prefers-reduced-motion"),
      "T50: css/anim-fx.css defines ult cut-in, style VFX, CRIT flash, hurt vignette, and reduced-motion rules");

    // T51: Full-screen ultCutIn (never appends to hgFx) + stacked/clamped battle pops
    const battleJs = fs.readFileSync(path.join(ROOT, "classroom/js/host/battle.js"), "utf8");
    const gameHostJs = fs.readFileSync(path.join(ROOT, "classroom/js/host/game.js"), "utf8");
    const ultFn = (battleJs.match(/function ultCutIn[\s\S]*?\n  \}/) || [""])[0];
    ok(ultFn.length > 0 && ultFn.includes("hgRoot") && !ultFn.includes("hgFx"),
      "T51: ultCutIn appends to hgRoot (full-screen) and never appends to hgFx");
    ok(fxCss.includes("45vh") && fxCss.includes("7vh"),
      "T51: full-screen ult cut-in scales hero to 45vh and ult name to 7vh");
    ok(gameHostJs.includes("activePops") && gameHostJs.includes("offsetWidth") && gameHostJs.includes("offsetHeight"),
      "T51/T52: host pop() tracks active pops per target, steps by offsetHeight, and clamps offsetWidth inside 640px world");
  });

  // T52: Pure popSlot(liveSlots) allocates lowest free slot and never collides
  suite("Host popSlot() allocation (T52)", ["classroom/js/host/game.js"], (DH) => {
    const slot = DH.HostGame.popSlot;
    ok(typeof slot === "function", "T52: DH.HostGame.popSlot is exported");
    ok(slot([]) === 0 && slot([0]) === 1 && slot([0, 1]) === 2 && slot([0, 1, 2]) === 3,
      "T52: popSlot assigns sequential slots 0..3 as pops stack");
    ok(slot([1, 2]) === 0 && slot([0, 2]) === 1 && slot([0, 1, 3]) === 2,
      "T52: popSlot picks the lowest free slot when earlier pops are removed (no collision)");
  });

  // T55: Teacher battlefield ultimates, redone meteor, hit visibility, and cleanup
  suite("Teacher battlefield ultimates & cleanup (T55)", [], () => {
    const battleJs = fs.readFileSync(path.join(ROOT, "classroom/js/host/battle.js"), "utf8");
    const hostCss = fs.readFileSync(path.join(ROOT, "classroom/css/host-game.css"), "utf8");
    const meteorFn = (battleJs.match(/function playMeteor[\s\S]*?\n  \}/) || [""])[0];
    const ultFxFn = (battleJs.match(/function playUltFx[\s\S]*?\n  \}/) || [""])[0];
    const clearFn = (battleJs.match(/function clearFx[\s\S]*?\n  \}/) || [""])[0];
    const leaveFn = (battleJs.match(/leave:\s*function\s*\(\)\s*\{[\s\S]*?\n    \}/) || [""])[0];
    ok(meteorFn.includes("monFx()") && meteorFn.includes("meteor-fx") && meteorFn.includes("el.remove()") && meteorFn.includes("☄️ −"),
      "T55/T69: playMeteor calls monFx(), pops '☄️ −<meteor>', and removes .meteor-fx on a timer");
    ok(ultFxFn.includes("hg-ult-fx") && ultFxFn.includes('"warrior"') && ultFxFn.includes('"archer"')
      && ultFxFn.includes('"knight"') && ultFxFn.includes('"priest"') && ultFxFn.includes("el.remove()"),
      "T55: playUltFx handles warrior/archer/knight/priest battlefield FX and removes .hg-ult-fx on a timer");
    ok(clearFn.includes(".meteor-fx") && clearFn.includes(".hg-ult-fx") && clearFn.includes(".ult-fx-warrior")
      && clearFn.includes(".ult-fx-archer") && clearFn.includes(".ult-fx-knight") && clearFn.includes(".ult-fx-priest")
      && clearFn.includes(".impact-fx")
      && clearFn.includes(".phase-up-flash") && clearFn.includes(".phase-up-banner")
      && leaveFn.includes("clearFx()"),
      "T55: leave() clears .meteor-fx, all ult fx classes, .impact-fx, and phase-up elements");
    ok(hostCss.includes(".hg-fx .meteor-shadow") && hostCss.includes(".hg-fx .meteor-canvas")
      && hostCss.includes(".hg-fx .war-x-blade") && hostCss.includes(".hg-fx .arch-rain-arrow")
      && hostCss.includes(".kni-dome") && hostCss.includes(".hg-fx .pri-halo")
      && hostCss.includes(".hg-fx .pri-beam") && hostCss.includes("prefers-reduced-motion"),
      "T55/T57/T59: classroom/css/host-game.css scopes meteor/ult/hit VFX under .hg-fx/#hgRoot with reduced-motion flash skip");
    ok(meteorFn.includes('createElement("canvas")') && meteorFn.includes("requestAnimationFrame")
      && meteorFn.includes("cancelAnimationFrame") && battleJs.includes("stopRafs()") && clearFn.includes("stopRafs()"),
      "T57: playMeteor creates a particle canvas, runs rAF, and cancels it on end and in clearFx()/leave()");
    ok(battleJs.includes("meteor_head.png") && meteorFn.includes("meteorImgs") && meteorFn.includes("drawFireballCore")
      && fs.existsSync(path.join(ROOT, "assets/fx/meteor_head.png")),
      "T58: playMeteor preloads & draws meteor_head/comet pictures with lighter blend and keeps T57 canvas fallback");
    const waveMatch = ultFxFn.match(/waves\s*=\s*(\d+),\s*perWave\s*=\s*(\d+)/);
    const arrowCount = waveMatch ? Number(waveMatch[1]) * Number(waveMatch[2]) : 0;
    ok(ultFxFn.includes('heroEl.querySelector(".avatar-stack")') && ultFxFn.includes("domeHost.appendChild(dome)") && hostCss.includes(".avatar-stack > .kni-dome") && clearFn.includes(".kni-dome") && arrowCount >= 24
      && ultFxFn.includes("is-bow-draw") && hostCss.includes(".war-x-line") && hostCss.includes(".pri-feather"),
      "T59: knight dome lives in the hero's .avatar-stack (moves with the dash), archer fires >=24 arrows (" + arrowCount + ") with bow-draw pose, warrior has slash-line afterglow, priest frames hero + feathers");
    ok(battleJs.includes("function keyBlack(") && battleJs.includes("img._keyed = keyBlack(img)") && !meteorFn.includes("drawImage(pic.img,"),
      "T58 fix: the pictures' black background is keyed to transparency at load (no black box on screen)");
    ok(hostCss.includes("#hgRoot .impact-fx .magic-circle") && hostCss.includes("#hgRoot .impact-fx .magic-burst")
      && hostCss.includes("#hgRoot .impact-fx.fx-magic .flash") && hostCss.includes("#hgRoot .impact-fx.fx-holy .magic-circle"),
      "T60: classroom/css/host-game.css overrides .magic-circle, .magic-burst, and .flash under #hgRoot .impact-fx for teacher screen only");
  });

// ------------------------------------------------------------------ Quest days (plan 2026-12-06, Task 1)
suite("Quest days data", ["js/data/characters.js", "js/data/mistakes.js", "js/data/questions.js", "js/data/stages.js", "js/data/zones.js", "js/data/quest-days.js", "js/core/quest-days.js"], (DH) => {
  const QD = DH.QuestDays, data = DH.QUEST_DAYS;
  const qids = new Set(DH.QUESTIONS.map((q) => q.id));
  const topicIds = data.topics.map((t) => t.id);
  const stageMons = DH.STAGES.map((s) => s.monsterId);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const bad = data.quests.filter((q) => !(topicIds.indexOf(q.topic) >= 0 && stageMons.indexOf(q.bg) >= 0 && q.scenes.length >= 1
    && q.scenes.every((s) => s.q.length >= 1 && s.q.every((id) => qids.has(id)) && typeof s.line === "string" && s.line.length > 0
      && (s.kind === "work" ? !!s.ob : s.kind === "fight" && !!s.mon))));
  ok(bad.length === 0, "every quest has a known topic and bg, and every scene has a line, known questions and an object or monster" + (bad.length ? " (bad: " + bad.map((q) => q.id).join(", ") + ")" : ""));
  ok(same(topicIds.slice().sort(), ["decompose", "flat", "incline", "multi", "rope"]), "the 5 topics are the bank's own topic ids");
  ok(data.quests.length >= 20, "the first library has at least 20 quests (" + data.quests.length + ")");
  ok(new Set(data.quests.map((q) => q.id)).size === data.quests.length, "no quest id repeats");
  const inClass = new Set(); data.quests.forEach((q) => q.scenes.forEach((s) => s.q.forEach((id) => inClass.add(id))));
  const soloOnly = []; Object.values(DH.ZONES).forEach((z) => (z.quests || []).forEach((q) => (q.pool || []).forEach((id) => { if (!inClass.has(id)) soloOnly.push(q.id + ":" + id); })));
  ok(soloOnly.length === 0, "every single-player zone quest's questions are also in a classroom quest (teachers can pick them)" + (soloOnly.length ? " (missing: " + soloOnly.join(", ") + ")" : ""));
  const perTopic = topicIds.map((t) => data.quests.filter((q) => q.topic === t).length);
  ok(perTopic.every((n) => n >= 3), "every topic has at least 3 quests (" + topicIds.map((t, i) => t + " " + perTopic[i]).join(", ") + ")");
  ok(data.quests.filter((q) => q.scenes.every((s) => s.kind === "work")).length >= 5, "at least 5 quests have no monster at all");
  ok(QD.quest("d_shop_sign").scenes.every((s) => s.kind === "work") && QD.quest("nope") === null, "d_shop_sign is a day with no monster; unknown ids give null");

  ok(same(QD.cleanDays(["d_veg_cart", "nope", "d_veg_cart", "d_shop_sign"], DH.QUESTIONS), ["d_veg_cart", "d_shop_sign"]), "cleanDays drops unknown and repeated ids, keeps order");
  ok(QD.cleanDays(data.quests.slice(0, 7).map((q) => q.id), DH.QUESTIONS).length === 5, "cleanDays keeps at most 5 days");
  data.quests.push(Object.assign({}, QD.quest("d_shop_sign"), { id: "d_draft_test", draft: true }));
  data.quests.push(Object.assign({}, QD.quest("d_shop_sign"), { id: "d_draft_q_test", scenes: [{ kind: "work", ob: "shop_sign", line: "x", q: ["no_such_q"] }] }));
  ok(same(QD.cleanDays(["d_draft_test", "d_draft_q_test", "d_shop_sign"], DH.QUESTIONS), ["d_shop_sign"]), "cleanDays drops draft quests and quests with a missing question");
  ok(same(QD.cleanDays(["d_shop_sign"], DH.QUESTIONS.map((q) => q.id === "s1_sign_1rope" ? Object.assign({}, q, { draft: true }) : q)), []), "cleanDays drops a quest that uses a draft question");
  data.quests.splice(-2, 2);

  const st = QD.steps(["d_veg_cart", "d_shop_sign"]);
  ok(st.length === 6 && st[0].day === 1 && st[3].day === 2 && st[3].sceneIdx === 0 && st[3].sceneTotal === 3 && st[2].kind === "fight",
    "steps flattens days into scenes with day, scene index and kind");
  ok(same(st[0].qids, QD.quest("d_veg_cart").scenes[0].q) && st[0].questId === "d_veg_cart" && st[0].ob === "veg_cart" && st[0].bg === "slime",
    "a step carries its questions, quest id, object and background");

  ok(same(QD.recordProgress(null, ["a", "b"]), { day: 2, done: ["a", "b"] }), "recordProgress starts from day 0");
  ok(same(QD.recordProgress({ day: 2, done: ["a"] }, ["a", "c"]), { day: 4, done: ["a", "c"] }), "recordProgress adds days and keeps done ids unique, first-seen order");
  ok(QD.estimateSecs(["d_shop_sign"], 30) === 3 * 30 + 3 * 25 + 20, "estimateSecs = questions x secs + 25 s a scene + 20 s a day");

  // Work crews: who does the job, read from the question's own forces (never a force the answer doesn't have)
  const Q = {}; DH.QUESTIONS.forEach((q) => { Q[q.id] = q; });
  const crew = (id) => QD.crewFor(Q[id]).map((c) => c.pose + ":" + c.side + (c.flip ? "<" : ">")).join(" ");
  ok(crew("s1_cart_goo_pull") === "pull:R> push:L>", "pulled to the right: one pulls in front (right), one pushes behind");
  ok(crew("s1_cart_dirt_push") === "push:R< pull:L<", "pushed to the left: the pusher leads, behind on the right, both facing left");
  ok(crew("s2_flat_angled_pull") === "pull:R> push:L>" && crew("s5_lava_rock_push_up") === "push:L> pull:R>", "an angled or uphill F still sets front and back");
  ok(crew("s4_dec_cart_push_down_30").split(" ").length === 2 && crew("s4_dec_cart_push_down_30").startsWith("push:L>"), "a split F (cos / sin parts) is added back up");
  ok(crew("s1_sign_1rope") === "rope:L>" && crew("s1_sign_2rope_sym") === "rope:R< rope:L>", "a hanging thing: one person per rope, on the rope's side");
  ok(crew("s2_pulley_crate_rest") === "rope:R<" && crew("s2_pulley_crate_up") === "rope:R<" && crew("s4_gate_pulley_up") === "rope:R<",
    "a load hung on a pulley: one person hauls the free end, which hangs on the right of the pulley (T74 drawing)");
  ok(crew("s2_pulley_crate_floor") === "check:L>", "a crate on the floor held by a rope straight up (over a pulley to a weight): nobody pulls it");
  ok(crew("s2_vine_sack_pushed") === "pole:L>", "a hung sack pushed sideways: one person with a stick, from the side the push comes from");
  ok(crew("s5_egg_obsidian_push_horiz") === "push:L>", "a level push on a slope: just the pusher (a level rope from up the slope would miss the load)");
  ok(crew("s5_lava_rock_push_up") === "push:L> pull:R>", "a push along the slope keeps both: the pusher below, the puller up the slope");
  ok(QD.crewFor(Q["s3_sled_ice_rope"])[0].ang === 30 && QD.crewFor(Q["s2_flat_angled_pull"])[0].ang === 37 &&
     QD.crewFor(Q["s5_boss_inc_pull_53_f"])[0].ang === 53, "an angled rope: the puller holds it at the question's angle");
  ok(!("ang" in QD.crewFor(Q["s1_cart_goo_pull"])[0]), "a level pull has no angle");
  ok(same(DH.slopeOf(Q["s3_sled_ice_rope"]), { deg: 30, up: "R" }) && DH.slopeOf(Q["s1_cart_goo_pull"]) === null &&
     DH.slopeOf(Q["s2_vine_sack_pushed"]) === null, "a work object on a slope: DH.slopeOf gives its angle (none on flat ground or hung)");
  ok(crew("s4_dec_bell_chain_53_37") === "rope:R< rope:L>", "split rope forces (T1, T2) give one person per rope");
  ok(crew("s2_cart_ramp_oil_rope") === "pull:R>", "a rope along a slope: one person hauls it, nobody adds a push");
  ok(crew("s3_trunk_ice_slide") === "check:L>" && crew("s3_trunk_rough_rest") === "check:L>", "no applied force (sliding, at rest): one person checks it, hands off");
  ok(crew("s3_ws_30_vert") === "check:L>" && crew("s4_b2_spheres") === "check:L>", "objects pressing on each other: hands off");
  ok(QD.crewFor(null).length === 1 && QD.crewFor({}).length === 1, "no question: one checker");
  ok(DH.QUEST_DAYS.quests.every((qd) => qd.scenes.every((s) => s.kind !== "work" || s.q.every((id) => QD.crewFor(Q[id]).length >= 1 && QD.crewFor(Q[id]).length <= 2))),
    "every work question gets a crew of 1 or 2");
});

// Quest days on the teacher screen and the phones (plan Task 4). The host scenes run against a stub kit.
(function questDayScreens() {
  console.log("Quest days screens");
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const has = (f) => fs.existsSync(path.join(ROOT, f));
  const daysJs = has("classroom/js/host/days.js") ? read("classroom/js/host/days.js") : "";
  const playJs = read("classroom/js/play/game.js"), sceneJs = read("classroom/js/play/scene.js");
  const hostGameJs = read("classroom/js/host/game.js"), storyJs = read("classroom/js/host/story.js");
  const battleJs = read("classroom/js/host/battle.js"), hostHtml = read("classroom/host.html");
  ok(["DAY_START", "DAY_END", "SCENE_DONE"].every((p) => daysJs.includes('DH.HostGame.scene("' + p + '"')),
    "host/days.js registers DAY_START, DAY_END and SCENE_DONE");
  ok(["DAY_START:", "DAY_END:", "SCENE_DONE:"].every((s) => playJs.includes(s)), "the phone has DAY_START, DAY_END and SCENE_DONE screens");
  ok(hostGameJs.includes("PROP_SPRITES[") && sceneJs.includes("PROP_SPRITES["), "teacher world and phone scene draw a work target from DH.PROP_SPRITES");
  const iStory = hostHtml.indexOf("js/host/story.js"), iDays = hostHtml.indexOf("js/host/days.js");
  ok(iDays > iStory && iStory > 0, "host.html loads host/days.js after host/story.js");
  ok(playJs.includes("ส่งแล้ว รอครูเฉลย") && playJs.includes("pg-hourglass") && playJs.includes("⌛") && !playJs.includes("✅ ส่งแล้ว") && playJs.includes("pgLockedBoard") && playJs.includes("readOnly: true"),
    "T67/T69: Kahoot sync phone locks the board after send and shows animated hourglass ⌛ 'ส่งแล้ว รอครูเฉลย'");
  ok(!playJs.includes("· ฉาก ") && !playJs.includes("pg-day-sc") && !playJs.includes("ทั้งห้องช่วยกันทำให้เสร็จ") && !playJs.includes("⭐ "),
    "T69 C1/C3/C5/C7: phone omits scene-number clutter, work sub-lines, and score emojis");
  ok(playJs.includes("คะแนนของคุณ ") && playJs.includes("phoneQuestionsHtml") && playJs.includes("ไม่ได้ส่งคำตอบ") && playJs.includes("pgSumBoard"),
    "T69 C5/C7: phone uses 'คะแนนของคุณ ... pt' and renders per-question summary review with toggleable FBD boards");
  ok(playJs.includes("var isWork = !!(v.monster && v.monster.work)") && playJs.includes("(v.tac && !isWork)"),
    "T69 C4: phone hides tactics (ultimate/cards) during work scenes");
  ok(battleJs.includes('if (mon && !v.noHp)') && battleJs.includes('"−" + a.dmg') && battleJs.includes('"☄️ −"') && battleJs.includes('"is-pt"'),
    "T69 A: teacher battle shows −N on monster (omitted in noHp) and +N pt over each hero");
  ok(!read("js/ui/screens/battle.js").includes("r2.dmg + ' ⚔️'") && read("js/ui/screens/battle.js").includes("−' : '−') + r2.dmg"),
    "T69 A: single-player battle shows −N on monster without +damage over hero");
  ok(sceneJs.includes("var bigPop = !v.noHp") && sceneJs.includes("−') + v.lastDmg"),
    "T69 A: phone battle shows −N on monster only when HP mode is active and +N pt over hero");
  ok(read("js/ui/creator.js").includes("classroom/index.html") && read("js/ui/screens/lobby.js").includes("classroom/index.html") && read("js/ui/screens/common.js").includes("classroom/index.html"),
    "T67: single-player creator, lobby, and HUD link back to classroom/index.html");
  const qJsCheck = read("classroom/js/host/question.js"), bdJsCheck = read("classroom/js/host/board.js");
  ok(qJsCheck.includes('<p>\' + K.esc(v.q.t) + \'</p>') && !qJsCheck.includes("hg-streaks") && !qJsCheck.includes("streakMult"),
    "T67: teacher reveal shows the question text and omits streak multiplier chips");
  ok(bdJsCheck.includes("hb-streak") && bdJsCheck.includes("🔥") && bdJsCheck.includes("💔"),
    "T67: teacher leaderboard shows streak fire and broken-streak heart next to names");
  ok(storyJs.includes("v.day") && !storyJs.includes("แต้มงาน") && !storyJs.includes("ฉาก "), "ENCOUNTER uses quest scene line without work-points or scene-number clutter (T66)");
  ok(battleJs.includes("m.work"), "the battle scene knows a work target (no lunge at heroes)");
  const workFn = (battleJs.match(/function workRound\([\s\S]*?\n  }\n/) || [""])[0];
  const phoneWork = (sceneJs.match(/if \(m\.work\) \{[\s\S]*?return \{/) || [""])[0];
  ok(workFn && !/anim-atk|impact\(|critPunch|shakeCritWorld|flashMonster|anim-mon-lunge/.test(workFn) && battleJs.includes("if (m.work) return workRound(v)"),
    "teacher screen: a work round is the crew at work, not an attack (no dash, slash, crit, flash or lunge)");
  ok(workFn.includes("workCrewHtml(") && read("js/ui/screens/common.js").includes("K.workCrewHtml = function"), "the crew stands at its spots around the prop");
  ok(phoneWork && !/anim-atk|impactOnMonster/.test(phoneWork) && phoneWork.includes("v.crewMe"), "phone: in a work scene your hero joins the crew at your spot, no attack");
  ok(workFn.includes('K.$("hgParty").innerHTML = ""'), "teacher screen: a work round draws only the crew, nobody stands by");
  const qJs = read("classroom/js/host/question.js");
  ok(/v\.monster && v\.monster\.work \? "🛠️ ไปลงมือทำงาน" : "⚔️ ไปฉากต่อสู้"/.test(qJs) && !qJs.includes('setButtons("⚔️ ไปฉากต่อสู้'),
    "teacher reveal button: a work scene goes to work, not to a fight");
  // every quest place is a picture that exists or one the owner has on the to-make list
  const bgReq = read("docs/art/bg-requests.md");
  const places = [];
  read("js/data/quest-days.js").replace(/place: "([\w-]+)"/g, (m0, p) => { if (places.indexOf(p) < 0) places.push(p); return m0; });
  const unlisted = places.filter((p) => !fs.existsSync(path.join(ROOT, "assets/bg/" + p + ".webp")) && !fs.existsSync(path.join(ROOT, "assets/bg/" + p + ".png")) && !bgReq.includes("`" + p + "`"));
  ok(places.length >= 10 && !unlisted.length, "every quest place is a picture or on docs/art/bg-requests.md (missing: " + unlisted.join(", ") + ")");
  // party mode was removed (owner, 2026-12-06): no team choice, no party lobby, no party waves or boards
  const partyFiles = ["classroom/js/setup.js", "classroom/js/lobby.js", "classroom/js/play.js", "classroom/js/host/game.js", "classroom/js/host/battle.js",
    "classroom/js/host/board.js", "classroom/js/host/question.js", "classroom/js/host/summary.js", "classroom/js/play/game.js", "classroom/js/play/scene.js"];
  const partyLeft = partyFiles.filter((f) => /team === "party"|teamWaves|partyLobby|myParty|partyBoard|partyEvents|loneWolf|party:create|host:party_/.test(read(f)));
  ok(!partyLeft.length && !fs.existsSync(path.join(ROOT, "server/party.js")), "party mode is gone from the classroom (left in: " + partyLeft.join(", ") + ")");
  ok(read("classroom/js/host/board.js").includes('v.result === "days"') && read("classroom/js/host/summary.js").includes('v.result === "days"') && playJs.includes('v.result === "days"'),
    "the final ranking talks about the quest days, not the dragon");
  const scenesCss = read("css/scenes.css");
  const hostGameCss = read("classroom/css/host-game.css");
  ok(scenesCss.includes(".work-crew.pose-push") && scenesCss.includes(".work-crew.pose-lift"),
    "css/scenes.css styles .work-crew.pose-push and .work-crew.pose-lift");
  ok(hostGameCss.includes(".hg-caption.is-day"),
    "classroom/css/host-game.css styles day cards");

  // run the host scenes against a stub kit
  const sc = {}, out = { cap: "", btn: "" };
  const kit = {
    esc: (s) => String(s == null ? "" : s), caption: (h) => { out.cap = String(h).replace(/<[^>]+>/g, ""); }, setButtons: (a) => { out.btn = a; },
    world: () => {}, setMonsterAnim: () => {}, bar: () => {}, send: () => {}, layer: () => ({}), $: () => null
  };
  const hctx = { console, Math, JSON, Object, Array, String, Number };
  hctx.window = hctx;
  hctx.DH = { HostGame: { kit, scene: (p, d) => [].concat(p).forEach((k) => { sc[k] = d; }) } };
  vm.createContext(hctx);
  try { vm.runInContext(daysJs, hctx, { filename: "days.js" }); } catch (e) { ok(false, "days.js runs: " + e.message); }
  const day = (extra) => Object.assign({
    n: 1, of: 2, no: 3, quest: { id: "d_shop_sign", icon: "🪧", title: "ป้ายร้าน", who: "", open: "ช่วยแขวนป้ายที", win: "ป้ายสวยมาก", fail: "เกือบแล้ว" },
    scene: { idx: 0, total: 3, kind: "work", line: "แขวนป้ายด้วยเชือกเส้นเดียว" }
  }, extra || {});
  const mon = { id: "task", work: true, ob: "sign", name: "ป้ายร้าน", hp: 100, maxHp: 100, count: 2 };
  if (sc.DAY_START) {
    sc.DAY_START.enter({ phase: "DAY_START", day: day(), monster: mon, party: [] });
    ok(out.cap.includes("☀️ วันที่ 3") && out.cap.includes("ป้ายร้าน") && out.cap.includes('"ช่วยแขวนป้ายที"') && !out.cap.includes("ฉาก "),
      "DAY_START card: day number, quest title, giver line, no scene count (T66)");
  } else ok(false, "DAY_START scene exists");
  if (sc.SCENE_DONE) {
    sc.SCENE_DONE.enter({ phase: "SCENE_DONE", day: day(), sceneResult: "done", monster: mon, party: [] });
    ok(out.cap.includes("✅ เรียบร้อยแล้ว!") && !out.cap.includes("ฉาก "), "SCENE_DONE done line without scene count (T66)");
    sc.SCENE_DONE.enter({ phase: "SCENE_DONE", day: day(), sceneResult: "partial", monster: mon, party: [] });
    ok(out.cap.includes("😅 ทำได้บางส่วน ไปต่อกันเถอะ") && !out.cap.includes("แขวนป้ายด้วยเชือก"), "SCENE_DONE partial line, no next-scene spoiler");
  } else ok(false, "SCENE_DONE scene exists");
  if (sc.DAY_END) {
    sc.DAY_END.enter({ phase: "DAY_END", day: day({ result: "win" }), monster: mon, party: [] });
    ok(out.cap.includes("🌙 จบวันที่ 3") && out.cap.includes("ป้ายสวยมาก") && out.cap.includes("พรุ่งนี้มีเควสใหม่รออยู่"), "DAY_END win with more days");
    sc.DAY_END.enter({ phase: "DAY_END", day: day({ n: 2, result: "partial" }), monster: mon, party: [] });
    ok(out.cap.includes("เกือบแล้ว") && out.cap.includes("จบคาบนี้แล้ว"), "DAY_END partial on the last day");
  } else ok(false, "DAY_END scene exists");
})();

// Class progress (plan Task 5): each class's day count and played quests, kept in this browser.
(function classProgress() {
  console.log("Class progress");
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const has = (f) => fs.existsSync(path.join(ROOT, f));
  const store = {};
  const pctx = { console, Math, JSON, Object, Array, String, Number };
  pctx.window = pctx;
  pctx.localStorage = {
    getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }
  };
  vm.createContext(pctx);
  try {
    ["js/data/quest-days.js", "js/core/quest-days.js", "classroom/js/progress.js"].forEach((f) => vm.runInContext(read(f), pctx, { filename: f }));
  } catch (e) { ok(false, "progress.js loads: " + e.message); return; }
  const CP = pctx.DH.ClassProgress;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(CP.get("ม.4/2") === null, "a class with no record has no progress");
  ok(same(CP.save("ม.4/2", ["d_veg_cart"]), { day: 1, done: ["d_veg_cart"] }) && same(CP.get("ม.4/2"), { day: 1, done: ["d_veg_cart"] }),
    "save then get: day 1, the quest is done (Thai class name as the key)");
  ok(CP.save("ม.4/2", ["d_shop_sign"]).day === 2 && same(CP.get("ม.4/2").done, ["d_veg_cart", "d_shop_sign"]), "a second lesson adds a day and its quest");
  ok(CP.get(" ม.4/2 ").day === 2, "the class name is trimmed");
  const before = JSON.stringify(store);
  ok(CP.get("  ") === null && CP.save("", ["d_veg_cart"]) === null && JSON.stringify(store) === before, "an empty class name reads and writes nothing");
  CP.save("ม.4/2", ["d_boss_slime"], "ROOM1:7");
  ok(CP.save("ม.4/2", ["d_boss_slime"], "ROOM1:7").day === 3 && CP.get("ม.4/2").day === 3, "the same game saved twice counts once");
  ok(JSON.parse(store.dh_class_progress)["ม.4/2"].day === 3, "stored under dh_class_progress by class name");
  CP.reset("ม.4/2");
  ok(CP.get("ม.4/2") === null, "reset clears the class");
  store.dh_class_progress = "{broken";
  ok(CP.get("ม.4/2") === null && CP.save("ม.5/1", ["d_veg_cart"]).day === 1, "a broken record starts over");

  const setupJs = read("classroom/js/setup.js"), summaryJs = read("classroom/js/host/summary.js"), hostHtml = read("classroom/host.html");
  ok(setupJs.includes("days:") && setupJs.includes("dayStart:") && setupJs.includes("ClassProgress.get("), "setup sends the day plan and reads the class progress");
  ok(setupJs.includes("เริ่มนับวันใหม่") && setupJs.includes("ClassProgress.reset("), "setup can restart a class's day count");
  ok(summaryJs.includes("ClassProgress.save("), "the summary records the class progress");
  const iProg = hostHtml.indexOf("js/progress.js"), iSetup = hostHtml.indexOf("js/setup.js");
  ok(has("classroom/js/progress.js") && iProg > 0 && iProg < iSetup, "host.html loads progress.js before setup.js");
})();

// T62: Brand profile icon / favicon / apple-touch-icon / og metadata across the 4 pages
suite("Game profile icon & share card (T62)", [], () => {
  const brandFiles = [
    "assets/brand/icon-1024.png",
    "assets/brand/icon-512.png",
    "assets/brand/icon-180.png",
    "assets/brand/icon-32.png",
    "assets/brand/share-1200x630.png"
  ];
  ok(brandFiles.every((f) => fs.existsSync(path.join(ROOT, f))),
    "T62: all 5 brand image files exist under assets/brand/");
  const pages = [
    ["index.html", "assets/brand/"],
    ["classroom/index.html", "../assets/brand/"],
    ["classroom/host.html", "../assets/brand/"],
    ["classroom/play.html", "../assets/brand/"]
  ];
  ok(pages.every(([pg, prefix]) => {
    const html = fs.readFileSync(path.join(ROOT, pg), "utf8");
    return html.includes(prefix + "icon-32.png")
      && html.includes(prefix + "icon-180.png")
      && html.includes('property="og:title"')
      && html.includes('property="og:image"')
      && html.includes("assets/brand/share-1200x630.png");
  }), "T62: index.html and classroom/{index,host,play}.html link assets/brand/icon-32.png, icon-180.png, and og tags with relative paths");
});

// ------------------------------------------------------------------ Hero redesign spike: v4 look (head + body)
suite("Heroes v4", ["js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js"], (DH) => {
  const A = DH.AVATAR;
  const v3look = { v: 3, hair: "ponytail", outfit: "knight", hat: "1", acc: "cape", ears: "elf" };
  const v3before = ["acc_cape", "weapon_warrior_sword_back", "hair_ponytail_behind", "body", "outfit_knight", "eyes_normal", "eyes_normal_blink", "mouth_smile", "blush", "acc_cape_front", "hair_ponytail", "ears_elf", "hat_1", "weapon_warrior_sword"];
  const savedHeroes = DH.HEROES, savedHas = DH.AvatarColor.has;
  DH.HEROES = {
    faces: [{ id: "m1", gender: "m" }, { id: "f1", gender: "f" }],
    hair: [{ id: "m1a", face: "m1" }, { id: "f1a", face: "f1" }, { id: "f1b", face: "f1" }],
    bodies: [{ id: "a", job: "warrior" }]
  };
  DH.AvatarColor.has = (n) => /^hero_/.test(n) || savedHas(n);
  try {
    const k = A.normalize({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior");
    const isHex = (h) => /^#[0-9a-f]{6}$/i.test(h);
    ok(k.v === 4 && k.face === "f1" && k.hair === "f1b" && k.body === "a" && [k.skin, k.hairColor, k.main, k.trim].every(isHex),
      "Heroes v4: normalize keeps v4 face/hair/body and fills colours with hex strings");
    const wrongHair = A.normalize({ v: 4, face: "f1", hair: "m1a", body: "a" }, "warrior");
    ok(wrongHair.face === "f1" && wrongHair.hair === "f1a",
      "Heroes v4: hair from another face falls back to that face's first hairstyle");
    const z = A.normalize({ v: 4, face: "zz", hair: "zz", body: "zzz" }, "warrior");
    ok(z.face === "m1" && z.hair === "m1a" && z.body === "a",
      "Heroes v4: unknown face/body falls back to the first one");
    DH.HEROES.faces.push({ id: "b1", gender: "m" });
    const bald = A.normalize({ v: 4, face: "b1", hair: "m1a", body: "a" }, "warrior");
    ok(bald.face === "b1" && bald.hair === "",
      "Heroes v4: a face with no hairstyles gets hair \"\"");
    DH.HEROES.faces.pop();
    const names = DH.Avatar.layers({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior").map((l) => l.name);
    ok(JSON.stringify(names) === JSON.stringify(["hero_shadow", "hero_hairb_f1b", "hero_body_a", "hero_face_f1", "hero_hairf_f1b", "hero_weapon_warrior_sword"]),
      "Heroes v4: layers = shadow, hairb, body, face, hairf, weapon (" + names.join(",") + ")");
    const lyr = DH.Avatar.layers({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior");
    const cls = (n) => (lyr.filter((l) => l.name === n)[0] || {}).cls || "";
    ok(/lyr-hbody/.test(cls("hero_body_a")) && /lyr-hhead/.test(cls("hero_hairb_f1b")) && /lyr-hhead/.test(cls("hero_face_f1")) && /lyr-hhead/.test(cls("hero_hairf_f1b"))
      && DH.Avatar.render({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior", {}).includes("hero-v4"),
      "Heroes v4: body and face/hair pieces have their own idle classes, the stack is marked hero-v4");
    ok(A.toV4({ v: 3, hair: "ponytail" }, "warrior").face === "f1" && A.toV4({ v: 3, hair: "short" }, "warrior").face === "m1",
      "Heroes v4: toV4 maps long v3 hair to female face and short hair to male face");
    DH.HEROES.hand = [43.5, 43];
    ok(DH.Avatar.render({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior", {}).includes("transform-origin:67.97% 67.19%"),
      "Heroes v4: the new weapon swings from the hand (DH.HEROES.hand)");
    DH.AvatarColor.has = (n) => (/^hero_/.test(n) && !/^hero_weapon_/.test(n)) || savedHas(n);
    const old = DH.Avatar.layers({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior").map((l) => l.name);
    ok(old[old.length - 1] === "weapon_warrior_sword", "Heroes v4: with no new weapon picture yet, the old weapon is used");
    ok(JSON.stringify(DH.Avatar.layers(v3look, "warrior").map((l) => l.name)) === JSON.stringify(v3before),
      "Heroes v4: a v3 look still gives exactly the same layers");
  } finally {
    DH.HEROES = savedHeroes; DH.AvatarColor.has = savedHas;
  }
  ok(["index.html", "preview.html", "stage-lab.html"].every((pg) => {
    const h = fs.readFileSync(path.join(ROOT, pg), "utf8");
    const a = h.indexOf("js/data/avatar-sprites.js"), b = h.indexOf("js/data/hero-sprites.js"), c = h.indexOf("js/ui/avatar-color.js");
    return a >= 0 && b > a && c > b;
  }), "Heroes v4: index/preview/stage-lab load hero-sprites.js after avatar-sprites.js and before avatar-color.js");
});

// ------------------------------------------------------------------ Walking-sheet heroes (art/heroes/sheets/modular)
suite("Heroes sheets", ["js/data/avatar-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js"], (DH) => {
  const A = DH.AVATAR;
  const savedHeroes = DH.HEROES, savedHas = DH.AvatarColor.has;
  DH.HEROES = {
    faces: [{ id: "mb", gender: "m", sheet: true, hand: [41.5, 48] }, { id: "m1", gender: "m" }],
    hair: [{ id: "mbh", face: "mb" }, { id: "m1a", face: "m1" }],
    bodies: [{ id: "vest", job: "warrior", sheet: true }, { id: "a", job: "warrior" }],
    hand: [43.5, 43]
  };
  DH.AvatarColor.has = (n) => /^hero_/.test(n) && !/^hero_s_sb_/.test(n) || savedHas(n);
  try {
    ok(A.bodiesFor("mb").join() === "vest" && A.bodiesFor("m1").join() === "a",
      "Heroes sheets: a walking-sheet base wears only sheet outfits, a one-picture face only one-picture bodies");
    ok(A.normalize({ v: 4, face: "mb", hair: "mbh", body: "a" }, "warrior").body === "vest",
      "Heroes sheets: a one-picture body on a sheet base falls back to a sheet outfit");
    const look = { v: 4, face: "mb", hair: "mbh", body: "vest" };
    const names = DH.Avatar.layers(look, "warrior").map((l) => l.name);
    ok(JSON.stringify(names) === JSON.stringify(["hero_shadow", "hero_s_ab_mb_f", "hero_s_bd_mb_f", "hero_s_pt_vest_f", "hero_s_sh_vest_f",
      "hero_s_hr_mbh_f", "hero_s_af_mb_f", "hero_s_sf_vest_f", "hero_weapon_warrior_sword"]),
      "Heroes sheets: front layers back to front, missing pieces skipped, weapon in front (" + names.join(",") + ")");
    const wpn = DH.Avatar.layers(look, "warrior").filter((l) => l.weapon)[0];
    ok(wpn.offsetX === -2 && wpn.offsetY === 5, "Heroes sheets: the weapon moves from DH.HEROES.hand to the base's own fist");
    const walk = DH.Avatar.render(look, "warrior", { walking: true });
    ok(walk.includes("hero-sheet") && ["hero_s_bd_mb_f", "hero_s_hr_mbh_f"].every((n) => walk.includes("step-idle")) &&
      (walk.match(/step-s1/g) || []).length === 7 && (walk.match(/step-s2/g) || []).length === 7,
      "Heroes sheets: walking shows the three walk frames of all 7 pieces");
    const back = DH.Avatar.render(look, "warrior", { backView: true });
    const side = DH.Avatar.render(look, "warrior", { facing: "l" });
    ok(back.indexOf("lyr-weapon") < back.indexOf("px-layer px-bob lyr-hbody") && !/_[frl]"/.test(back.replace(/src="[^"]*"/g, "")),
      "Heroes sheets: the back view puts the weapon behind the hero");
    ok(/lyr-weapon"[^>]*translate:-32\.81% 7\.81%;scale:-1 1/.test(back),
      "Heroes sheets: from behind the weapon sits in the mirrored fist (x 22.5), flipped");
    const sprites = [];
    const savedUrl = DH.AvatarColor.url;
    DH.AvatarColor.url = (n) => { sprites.push(n); return "x"; };
    try {
      DH.Avatar.render(look, "warrior", { backView: true });
      DH.Avatar.render(look, "warrior", { facing: "l", walking: true });
    } finally { DH.AvatarColor.url = savedUrl; }
    ok(sprites.indexOf("hero_s_bd_mb_b") >= 0 && sprites.indexOf("hero_s_hr_mbh_l_s1") >= 0 && sprites.indexOf("hero_s_bd_mb_f") < 0,
      "Heroes sheets: backView uses the back row, facing \"l\" the left row with its walk frames");
    ok(side.includes("hero-sheet"), "Heroes sheets: side view renders");
    // action poses (art/heroes/sheets/modular boy_actions_*): hero_s_<layer>_<id>_<action>, no weapon, no walk frames
    DH.HEROES.faces[0].actions = { pull_rope: { dir: "r", hand: [42.2, 41.2] } };
    const got = [];
    DH.AvatarColor.url = (n) => { got.push(n); return "x"; };
    let pull, plain, mir, noAct;
    try {
      pull = DH.Avatar.render(look, "warrior", { action: "pull_rope", walking: true });
      got.push("|");
      mir = DH.Avatar.render(look, "warrior", { action: "pull_rope", mirror: true });
      noAct = DH.Avatar.render(look, "warrior", { action: "lift_up", mirror: true });
      plain = DH.Avatar.render({ v: 4, face: "m1", hair: "m1a", body: "a" }, "warrior", { action: "pull_rope", mirror: true });
    } finally { DH.AvatarColor.url = savedUrl; }
    ok(["hero_s_ab_mb_pull_rope", "hero_s_bd_mb_pull_rope", "hero_s_pt_vest_pull_rope", "hero_s_sh_vest_pull_rope", "hero_s_hr_mbh_pull_rope",
      "hero_s_af_mb_pull_rope", "hero_s_sf_vest_pull_rope"].every((n) => got.indexOf(n) >= 0 && got.indexOf(n) < got.indexOf("|")) && got.slice(0, got.indexOf("|")).indexOf("hero_s_bd_mb_f") < 0,
      "Heroes sheets: an action draws every piece of that pose");
    ok(pull.includes("is-action act-pull_rope") && !pull.includes("lyr-weapon") && !pull.includes("step-s1"),
      "Heroes sheets: an action pose holds no weapon and has no walk frames");
    ok(/av-scale" style="scale:-1 1"/.test(mir) && !/av-scale" style/.test(pull), "Heroes sheets: mirror turns the pose to face left");
    ok(!noAct.includes("is-action") && !/av-scale" style/.test(noAct) && !plain.includes("is-action") && !/av-scale" style/.test(plain),
      "Heroes sheets: a pose the hero doesn't have, or a hero without poses, stands as usual and is not mirrored");
    ok(JSON.stringify(DH.Avatar.actionHand(look, "pull_rope")) === "[42.2,41.2]" && DH.Avatar.actionHand(look, "lift_up") === null,
      "Heroes sheets: actionHand gives the pose's fist on the 64x64 grid");
    // walking poses: the side walk frames (legs, pants, shirt, hair) with the pose's arms (<action>_w), and a held rope
    DH.HEROES.faces[0].actions.pull_rope.walk = [43.2, 40.2];
    const got2 = [];
    DH.AvatarColor.url = (n) => { got2.push(n); return "x"; };
    let walkPull, heldUp;
    try {
      walkPull = DH.Avatar.render(look, "warrior", { action: "pull_rope", walking: true, hold: "rope" });
      DH.HEROES.faces[0].actions.lift_up = { dir: "f", hand: [42.1, 30.1] };
      heldUp = DH.Avatar.render(look, "warrior", { action: "lift_up", hold: "rope-up" });
    } finally { DH.AvatarColor.url = savedUrl; delete DH.HEROES.faces[0].actions.lift_up; }
    ok(["hero_s_ab_mb_pull_rope_w", "hero_s_af_mb_pull_rope_w", "hero_s_sf_vest_pull_rope_w", "hero_s_bd_mb_r_s1", "hero_s_pt_vest_r_s2",
      "hero_s_hr_mbh_r", "hero_s_sh_vest_r_s1"].every((n) => got2.indexOf(n) >= 0) && got2.indexOf("hero_s_bd_mb_pull_rope") < 0,
      "Heroes sheets: a walking pose steps on the side walk frames with the pose's arms");
    ok(walkPull.includes("is-walking") && walkPull.includes("act-pull_rope") && (walkPull.match(/step-s1/g) || []).length === 4,
      "Heroes sheets: only the legs, pants, shirt and hair step; the arms hold the pose");
    ok(/<i class="held-rope hold-fwd" style="left:67\.50%;top:62\.81%"><\/i>/.test(walkPull),
      "Heroes sheets: the held rope starts in the walking fist (43.2, 40.2 of 64)");
    ok(/<i class="held-rope hold-up" style="left:65\.78%;top:47\.03%"><\/i>/.test(heldUp), "Heroes sheets: a rope held overhead starts in the raised fist");
    ok(!DH.Avatar.render({ v: 4, face: "m1", hair: "m1a", body: "a" }, "warrior", { action: "pull_rope", hold: "rope" }).includes("held-rope"),
      "Heroes sheets: no pose, no held rope");
    ok(JSON.stringify(DH.Avatar.actionHand(look, "pull_rope", true)) === "[43.2,40.2]", "Heroes sheets: actionHand(look, action, walking) gives the walking fist");
  } finally {
    DH.HEROES = savedHeroes; DH.AvatarColor.has = savedHas;
  }
  const css = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
  ok(/\.hero-sheet\.is-walking \.step-idle\s*\{[^}]*stepIdle[^}]*\}/.test(css) && !/\.hero-sheet\.is-walking \.step-idle\s*\{[^}]*walkBob/.test(css),
    "Heroes sheets: walk frames don't also float with walkBob (the frames have their own head dip)");
});

// ------------------------------------------------------------------ Free body on the student phone (owner 2026-12-08)
suite("FBD free body", ["js/data/characters.js", "js/data/questions.js", "js/ui/fbd-board.js"], (DH) => {
  const F = ctx.FBD, B = F.BIOMES.slime, Q = DH.QUESTIONS;
  const svg = (q, free, view) => F.renderSceneSvg(q, { biome: "slime", freeBody: free, view: view });
  // the faded scenery layer of a free-body drawing and what is drawn after it (the object, on top)
  const split = (x) => {
    const i = x.indexOf('<g class="fbd-faded"');
    if (i < 0) return ["", x];
    let d = 0, j = i;
    const re = /<g[\s>]|<\/g>/g; re.lastIndex = i;
    for (let m; (m = re.exec(x));) { d += m[0] === "</g>" ? -1 : 1; if (!d) { j = re.lastIndex; break; } }
    return [x.slice(i, j), x.slice(j)];
  };
  const flat = { k: "flat", type: "A", ex: [["W", 270], ["N", 90]] };
  let [scen, top] = split(svg(flat, true));
  ok(!split(svg(flat, false))[0] && scen.includes(B.turfTop) && !top.includes(B.turfTop) && /<rect|<image/.test(top),
    "flat: the floor stays but faded; the object is drawn on top at full strength (scene unchanged without freeBody)");
  const inc = { k: "inc", ia: 30, type: "A", ex: [["W", 270]] };
  [scen, top] = split(svg(inc, true));
  ok(scen.includes(B.turfTop) && !top.includes(B.turfTop) && top.includes("θ = 30°"), "slope: faded slope, its angle written at full strength");
  // New quests (2026-12-17): ropes on flat ground, a pulley at the rope's end, a second object beside the first
  const pul = svg(Q.find((q) => q.id === "s3_cliff_sled_rest"), false);
  ok(/stroke-width="6.5"/.test(pul) && /A22 22 0 0 1 322 157/.test(pul), "flat + rope over a pulley at the cliff edge: the rope and the pulley are drawn");
  const up = svg(Q.find((q) => q.id === "s2_pulley_crate_rest"), false);
  ok(/A30 30 0 0 1 240 35/.test(up), "rope straight up over a pulley: the pulley hangs above with the weight on its right");
  const pair = svg(Q.find((q) => q.id === "s1_crates_b_goo"), false);
  ok(pair.includes('opacity="0.55"') && />A<\/text>/.test(pair) && />B<\/text>/.test(pair), "blocks in contact: the neighbour is drawn faded and both are labelled A and B");
  const train = svg(Q.find((q) => q.id === "s3_sled_train_front_ice"), false);
  ok(/<text x="100"[^>]*>A<\/text>/.test(pair) && /<text x="40"[^>]*>B<\/text>/.test(train) && /<text x="102" y="125"[^>]*>เชือก 2<\/text>/.test(train),
    "tied by a rope: the neighbour sits further out than a touching block, and the rope's name sits in the gap above the rope");
  const egg = Q.filter((x) => x.id === "s5_egg_basket_held")[0], land = (o) => F.renderSceneSvg(egg, o);
  ok(land({ biome: "task", stage: 5 }).includes(F.BIOMES.dragon.hillFar) && !land({ biome: "task", stage: 5 }).includes(B.hillFar),
    "a quest-day task (monster id \"task\") gets the backdrop of the quest's zone, not the slime field");
  ok(land({ biome: "task" }).includes(F.BIOMES.dragon.hillFar) && land({ biome: "goblin" }).includes(F.BIOMES.goblin.hillFar),
    "an unknown biome falls back to the question's stage; a known one still wins");
  ok(!/A22 22|A30 30/.test(svg(flat, false)) && !/>A<\/text>/.test(svg(flat, false)), "a plain flat question draws no pulley and no neighbour");
  const hang = { k: "hang", rp: [90], type: "A", ex: [["W", 270], ["T", 90]] };
  [scen, top] = split(svg(hang, true));
  ok(scen.includes("#451a03") && scen.includes(B.wallFill) && !top.includes("#451a03"), "hanging: the rope and its wall stay, faded");
  const two = { k: "hang", rp: [45, 135], two: true, type: "A", ex: [["W", 270]] };
  top = split(svg(two, true))[1];
  ok(top.includes("เชือก 1") && top.includes("เชือก 2"), "two ropes: their names are drawn again at full strength (T1 and T2 easy to read)");
  ok(svg(flat, true).includes('<rect class="fbd-faded"'), "the backdrop (sky and hills) is dimmed too");
  const pic = { k: "custom", imgUrl: "data:image/png;base64,AAAA", type: "A", ex: [["W", 270]] };
  const noIds = (x) => x.replace(/dh_sky_[0-9]+/g, "");
  ok(noIds(svg(pic, true)) === noIds(svg(pic, false)), "a teacher's picture question is one picture and stays as it is");
  const multi = Q.filter((q) => q.k === "b2" || q.k === "ws" || (q.ex && !Array.isArray(q.ex)))[0];
  if (multi) {
    [scen, top] = split(svg(multi, true, "A"));
    ok(/>B</.test(scen) && !/>B</.test(top) && />A</.test(top) && noIds(svg(multi, true, "all")) === noIds(svg(multi, false, "all")),
      "two objects: focus A fades the walls, floor and B, draws A on top; the overview is unchanged");
  }
  ok(Q.every((q) => { try { return svg(q, true).indexOf("<svg") === 0; } catch (e) { return false; } }),
    "every bank question draws with faded scenery");
  const src = fs.readFileSync(path.join(ROOT, "js/ui/fbd-board.js"), "utf8");
  ok(!src.includes("fbd-scene-thumb") && !fs.readFileSync(path.join(ROOT, "css/theme.css"), "utf8").includes("fbd-scene-thumb"),
    "no tap-to-view scene picture (owner 2026-12-08: only fade the scenery)");
  const phone = fs.readFileSync(path.join(ROOT, "classroom/js/play/game.js"), "utf8");
  ok((phone.match(/freeBody: true/g) || []).length === (phone.match(/FBD\.mount\(/g) || []).length && (phone.match(/freeBody: true/g) || []).length >= 2, "the phone draws, locks, and reveals answers with faded scenery");
  ok(src.includes("fbd-dock") && src.includes("is-docked") && src.includes("fbd-submit"),
    "with opts.submit the force buttons, clear and send share one row docked at the bottom of the screen");
  ok(phone.includes('submit: { id: "pgSubmit"') && !phone.includes('<button type="button" class="btn-pri" id="pgSubmit"') && phone.includes('.pg-q").scrollIntoView'),
    "the phone's send button lives in the board's docked row, and a new question scrolls to the board");
  const css = fs.readFileSync(path.join(ROOT, "css/theme.css"), "utf8");
  ok(/\.fbd-dock\.is-docked\s*\{[^}]*position:\s*sticky[^}]*bottom:\s*0/.test(css), "the docked row sticks to the bottom of the screen");

  // T69 B: angle θ marks on ropes (q.rp) and given forces (q.fa) match the number written in q.t
  const withRpFa = Q.filter((q) => (q.rp && q.rp.length) || (q.fa && q.fa.length));
  const badAngles = [];
  let angledQs = 0;
  withRpFa.forEach((q) => {
    const marks = F.angleMarksFor(q);
    if (!marks.length) return;
    angledQs++;
    const rendered = svg(q, true);
    const [, topPart] = split(rendered);
    marks.forEach((m) => {
      const label = m.deg + "°";
      if (!String(q.t || "").includes(label)) badAngles.push(q.id + ": " + label + " not in q.t");
      if (!topPart.includes(">" + label + "</text>")) badAngles.push(q.id + ": " + label + " missing at full strength");
    });
  });
  ok(angledQs >= 20 && !badAngles.length,
    "T69 B: every bank question with angled rp/fa shows the exact angle(s) written in q.t at full strength (" + angledQs + " questions; " + (badAngles.join("; ") || "0 mismatches") + ")");
  const qVert = Q.find((q) => q.id === "s5_egg_cage_2chain_60");
  const qSlopeRp = Q.find((q) => q.id === "s2_inc_45_rope_15");
  const qSlopeFa = Q.find((q) => q.id === "s5_dec_chest_pull_53");
  const qFlatDown = Q.find((q) => q.id === "s4_dec_cart_push_down_30");
  const qStraight = Q.find((q) => q.id === "s1_hang_1");
  ok(F.angleMarksFor(qVert).map((m) => m.deg + "@" + m.ref).join(",") === "30@90,53@90",
    "T69 B: vertical-reference ropes measure from 90° (s5_egg_cage_2chain_60 -> 30°, 53°)");
  ok(F.angleMarksFor(qSlopeRp).map((m) => m.deg + "@" + m.ref).join(",") === "15@45" &&
     F.angleMarksFor(qSlopeFa).map((m) => m.deg + "@" + m.ref).join(",") === "20@210",
    "T69 B: slope-reference rope & applied force measure from slope line (15°, 20°)");
  ok(F.angleMarksFor(qFlatDown).map((m) => m.deg + "@" + m.ref).join(",") === "30@180" &&
     F.angleMarksFor(qStraight).length === 0,
    "T69 B: downward angled F labels 30° from horizontal; straight vertical rope adds no angle mark");
});

// ------------------------------------------------------------------ Hero creator v4 (face + hair + body choices)
suite("Hero creator v4", ["js/data/avatar-sprites.js", "js/data/hero-sprites.js", "js/data/avatar-catalog.js", "js/ui/avatar-color.js", "js/ui/avatar.js", "js/ui/creator.js"], (DH) => {
  const A = DH.AVATAR, H = DH.HEROES;
  const isHex = (h) => /^#[0-9a-f]{6}$/i.test(h);
  const longFace = (H.faces.filter((f) => f.gender === "f")[0] || H.faces[0]).id;
  const shortFace = (H.faces.filter((f) => f.gender === "m")[0] || H.faces[0]).id;
  // the outfit a face wears for a job: that job's own outfit if the face can wear one, else the face's first outfit
  const jobBody = (f, job) => (H.bodies.filter((b) => b.job === job && A.bodiesFor(f).indexOf(b.id) >= 0)[0] || { id: A.bodiesFor(f)[0] }).id;
  const archerBody = jobBody(longFace, "archer"), warriorFor = (f) => jobBody(f, "warrior");
  const a = A.toV4({ v: 3, hair: "ponytail", skin: "#8d5a3b", hairColor: "#123456", main: "#2f5fb3", trim: "#ffd700", weapons: { archer: "bow" } }, "archer");
  ok(a.v === 4 && a.face === longFace && a.hair === (A.hairFor(longFace)[0] || "") && a.body === archerBody && a.skin === "#8d5a3b" && a.hairColor === "#123456" && a.main === "#2f5fb3" && a.weapons.archer === "bow",
    "Creator v4: an old long-hair archer becomes the female face + its hair on the archer body, colours and weapon kept");
  const w = A.toV4({ skin: 2, hair: 1, hairColor: 0, outfit: 0, hat: 0 }, "warrior");
  ok(w.v === 4 && w.face === shortFace && w.hair === (A.hairFor(shortFace)[0] || "") && w.body === warriorFor(shortFace) && isHex(w.skin),
    "Creator v4: an old v1 short-hair warrior becomes the male face + its hair on the warrior body");
  const v4 = A.toV4({ v: 4, face: longFace, hair: A.hairFor(longFace)[0] || "", body: warriorFor(longFace), main: "#010203" }, "mage");
  ok(v4.face === longFace && v4.hair === (A.hairFor(longFace)[0] || "") && v4.body === warriorFor(longFace) && v4.main === "#010203", "Creator v4: a v4 look stays as it is");
  const rs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => A.random("archer"));
  ok(rs.every((r) => r.v === 4 && H.faces.some((f) => f.id === r.face) && (A.hairFor(r.face).length ? A.hairFor(r.face).indexOf(r.hair) >= 0 : r.hair === "") && H.bodies.some((b) => b.id === r.body) && isHex(r.main) && isHex(r.hairColor)),
    "Creator v4: random heroes (bots, plaza walkers) are new heroes");
  const rows = DH.Creator.rowsFor({ name: "x", job: "archer", look: a });
  ok(rows.includes('data-row="face"') && rows.includes('data-row="hair"') && rows.includes('data-row="body"')
    && rows.includes('data-row="hairColor"') && rows.includes('data-row="main"')
    && !rows.includes('data-row="head"') && !rows.includes('data-row="race"') && !rows.includes('data-row="hat"'),
    "Creator v4: real HEROES rows use face + hair + body (no head, tribe, hat)");
  const savedH = DH.HEROES;
  DH.HEROES = {
    faces: [{ id: "m1", label: "ชาย", gender: "m" }, { id: "f1", label: "หญิง", gender: "f" }, { id: "b1", label: "โล้น", gender: "m" }],
    hair: [{ id: "m1a", face: "m1" }, { id: "f1a", face: "f1" }, { id: "f1b", face: "f1" }],
    bodies: [{ id: "a", job: "warrior" }]
  };
  try {
    const cdF = { name: "x", job: "warrior", look: A.normalize({ v: 4, face: "f1", hair: "f1b", body: "a" }, "warrior") };
    const htmlF = DH.Creator.rowsFor(cdF);
    const order = ["job", "face", "hair", "body", "skin", "hairColor", "main"].map((r) => htmlF.indexOf('data-row="' + r + '"'));
    ok(order.every((p, i) => p >= 0 && (i === 0 || p > order[i - 1])),
      "Creator v4: rows order = job, face, hair, body, skin, hairColor, main");
    ok(htmlF.includes("หน้า") && htmlF.includes("ทรงผม") && htmlF.includes("ชาย") && htmlF.includes("หญิง") && htmlF.includes("โล้น")
      && htmlF.includes('data-f="hair" data-v="f1a"') && htmlF.includes('data-f="hair" data-v="f1b"')
      && !htmlF.includes('data-f="hair" data-v="m1a"') && !htmlF.includes("หัวโล้น"),
      "Creator v4: f1 shows face labels + its 2 hairstyles only");
    const htmlB = DH.Creator.rowsFor({ name: "x", job: "warrior", look: A.normalize({ v: 4, face: "b1", body: "a" }, "warrior") });
    ok(htmlB.includes("หัวโล้น") && htmlB.includes('data-f="hair" data-v=""') && !htmlB.includes('data-f="hair" data-v="f1a"'),
      "Creator v4: a face with no hairstyles shows one หัวโล้น card");
    DH.Creator.pick(cdF, "face", "m1");
    ok(cdF.look.face === "m1" && cdF.look.hair === "m1a", "Creator v4: picking a face resets hair to that face's first hairstyle");
    DH.Creator.pick(cdF, "face", "b1");
    ok(cdF.look.face === "b1" && cdF.look.hair === "", "Creator v4: picking a bald face resets hair to \"\"");
  } finally { DH.HEROES = savedH; }
  // owner 2026-12-07: a student uniform belongs to one gender: the boy face sees only the boy uniform, the girl only the girl's
  const savedG = DH.HEROES;
  DH.HEROES = {
    faces: [{ id: "m1", label: "ชาย", gender: "m" }, { id: "f1", label: "หญิง", gender: "f" }],
    hair: [{ id: "m1a", face: "m1" }, { id: "f1a", face: "f1" }],
    bodies: [{ id: "a", job: "warrior" }, { id: "sm", job: "", gender: "m" }, { id: "sf", job: "", gender: "f" }]
  };
  try {
    ok(A.bodiesFor("m1").join() === "a,sm" && A.bodiesFor("f1").join() === "a,sf", "Creator v4: bodiesFor keeps the face's own uniform only");
    ok(A.normalize({ v: 4, face: "m1", body: "sf" }, "warrior").body === "a" && A.normalize({ v: 4, face: "f1", body: "sf" }, "warrior").body === "sf",
      "Creator v4: a girl's uniform on a boy face falls back to a body he can wear");
    const htmlM = DH.Creator.rowsFor({ name: "x", job: "warrior", look: A.normalize({ v: 4, face: "m1", body: "sm" }, "warrior") });
    ok(htmlM.includes('data-f="body" data-v="sm"') && !htmlM.includes('data-f="body" data-v="sf"'), "Creator v4: the boy face lists only the boy uniform");
    const cdS = { name: "x", job: "warrior", look: A.normalize({ v: 4, face: "f1", body: "sf" }, "warrior") };
    DH.Creator.pick(cdS, "face", "m1");
    ok(cdS.look.body === "a", "Creator v4: switching to the boy face takes off the girl's uniform");
    ok(Array.from({ length: 40 }, () => A.random("warrior")).every((r) => A.bodiesFor(r.face).indexOf(r.body) >= 0),
      "Creator v4: random heroes wear a body of their own face's gender");
  } finally { DH.HEROES = savedG; }
  const saved = DH.HEROES;
  DH.HEROES = { faces: [], hair: [], bodies: [] };
  try {
    ok(A.random("archer").v === 3 && A.toV4({ v: 3, hair: "long" }, "archer").v === 3,
      "Creator v4: with no hero pictures, random and toV4 stay on the old heroes");
  } finally { DH.HEROES = saved; }
  ok(["classroom/host.html", "classroom/index.html", "classroom/play.html"].every((pg) => {
    const h = fs.readFileSync(path.join(ROOT, pg), "utf8");
    const i = h.indexOf("js/data/avatar-sprites.js"), j = h.indexOf("js/data/hero-sprites.js"), k = h.indexOf("js/ui/avatar-color.js");
    return i >= 0 && j > i && k > j;
  }), "Creator v4: classroom pages load hero-sprites.js after avatar-sprites.js and before avatar-color.js");
});

// ------------------------------------------------------------------ T72: in-game confirm box (DH.Ask)
suite("Teacher confirm box (T72)", ["classroom/js/ask.js"], (DH) => {
  ok(typeof DH.Ask === "function", "T72: DH.Ask helper is defined");
  const files = [
    "classroom/js/host/game.js",
    "classroom/js/host/selfpaced.js",
    "classroom/js/host/summary.js",
    "classroom/js/lobby.js",
    "classroom/js/setup.js",
    "classroom/js/ask.js"
  ];
  ok(files.every((f) => !fs.readFileSync(path.join(ROOT, f), "utf8").includes("confirm(")),
    "T72: teacher host scripts no longer call browser confirm()");
  ok(files.slice(0, 5).every((f) => fs.readFileSync(path.join(ROOT, f), "utf8").includes("DH.Ask(")),
    "T72: all 5 teacher host scripts call DH.Ask(...)");
  const hostHtml = fs.readFileSync(path.join(ROOT, "classroom/host.html"), "utf8");
  const askIdx = hostHtml.indexOf("js/ask.js");
  ok(askIdx >= 0 && ["js/setup.js", "js/lobby.js", "js/host/game.js", "js/host/summary.js", "js/host/selfpaced.js"]
    .every((s) => hostHtml.indexOf(s) > askIdx),
    "T72: classroom/host.html loads js/ask.js before setup, lobby, and host scripts");
  const clsCss = fs.readFileSync(path.join(ROOT, "classroom/css/classroom.css"), "utf8");
  ok(clsCss.includes(".dh-ask") && clsCss.includes(".dh-ask-ok") && clsCss.includes(".dh-ask-cancel"),
    "T72: classroom.css styles .dh-ask modal and buttons");
});

// ------------------------------------------------------------------ T73: Art & films for 10 new quests
suite("New quest props, sets & board (T73)", [
  "js/data/scenes.js", "js/data/prop-sprites.js", "js/data/stages.js", "js/data/story.js",
  "js/data/npcs.js", "js/data/zones.js", "js/data/cutscenes.js"
], (DH) => {
  const newProps = ["fruit_crate", "sandbag", "slime_swing", "lift_cage", "fort_gate", "egg_basket", "cart_back"];
  ok(newProps.every((k) => typeof DH.PROP_SPRITES[k] === "string" && DH.PROP_SPRITES[k].startsWith("data:image/")),
    "T73: all 7 new props exist in DH.PROP_SPRITES");
  ok(["cliff_pulley", "bank_road"].every((k) => {
    const u = DH.SCENES.set(k);
    return typeof u === "string" && u.startsWith("data:image/svg+xml");
  }), "T73: cliff_pulley and bank_road sets resolve to SVG data URLs");
  const newQuests = [
    "z1_crate_row", "z1_slime_swing", "z2_pulley_lift", "z2_vine_sack", "z3_cliff_pulley",
    "z3_sled_train", "z4_lift_cage", "z4_prison_gate", "z5_egg_basket", "z5_bank_cart"
  ];
  ok(newQuests.every((id) => {
    const q = DH.CUTSCENES.quests[id];
    return q && Array.isArray(q.props) && q.props.length > 0 && Array.isArray(q.sets) && q.sets.length > 0;
  }), "T73: all 10 new quests have custom scenes, props, and sets in DH.CUTSCENES.quests");
  const scCss = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
  ok(scCss.includes(".zb-quests") && scCss.includes("flex-wrap: wrap") && scCss.includes(".zb-badges") && scCss.includes(".zb-stamp"),
    "T73: css/scenes.css styles wrapped 3+2 zone quest board cards and stamps");
});

// ------------------------------------------------------------------ T74: Hanging props hang in work scenes
suite("Hanging work props (T74)", [
  "js/data/characters.js", "js/ui/screens/core.js", "js/ui/screens/common.js"
], (DH) => {
  const slopeHtml = DH.Screens.kit.monsterHtml({ work: true, ob: "sled", sprite: "x.png", name: "s", slope: { deg: 30, up: "R" } }, "anim-mon-idle");
  ok(/work-slot is-slope slope-up-R /.test(slopeHtml) && /style="--slope:30deg;/.test(slopeHtml) &&
     !/is-slope/.test(DH.Screens.kit.monsterHtml({ work: true, ob: "sled", sprite: "x.png", name: "s" }, "")),
    "a work object on a slope gets is-slope and --slope for the ramp; flat ground doesn't");
  ok(DH.hangOf({ k: "r", rp: [90], rs: "chain" }).rs === "chain" &&
     DH.hangOf({ k: "r", rp: [90], ob: "sack", t: "กระสอบแขวนกิ่งสน" }).rs === "vine" &&
     DH.hangOf({ k: "r", rp: [90] }).rs === "rope",
    "T74: DH.hangOf reports rs (chain/vine/rope) while preserving ropes and pulley");
  const mGround = { id: "task", work: true, ob: "veg_cart", name: "เกวียนผัก", sprite: "x.png", hang: null };
  const hGround = DH.Screens.monsterHtml(mGround, "anim-mon-idle");
  ok(hGround.includes("work-slot") && !hGround.includes("is-hanging") && !hGround.includes("work-hang-svg"),
    "T74: work prop with hang=null renders identically to non-hanging slot");

  const mEgg = { id: "task", work: true, ob: "egg_basket", name: "ตะกร้าไข่", bg: "assets/bg/bg_lava_nest.webp", sprite: "e.png",
    hang: { ropes: [53, 180], pulley: false, rs: "rope" } };
  const hEgg = DH.Screens.monsterHtml(mEgg, "anim-mon-enter");
  ok(hEgg.includes("is-hanging") && hEgg.includes("has-side-rope") && hEgg.includes("is-lava") && hEgg.includes("work-hang-svg"),
    "T74: lava egg basket renders is-hanging, has-side-rope, is-lava, and SVG ropes");

  const mGate = { id: "task", work: true, ob: "fort_gate", name: "ประตูคุก", bg: "assets/bg/bg_fort_hall.webp", sprite: "g.png",
    hang: { ropes: [90], pulley: true, rs: "chain" } };
  const hGate = DH.Screens.monsterHtml(mGate, "anim-mon-idle");
  ok(hGate.includes("is-pulley") && hGate.includes("<circle") && hGate.includes("#94a3b8"),
    "T74: pulley prison gate renders is-pulley wheel and steel chain styling");

  const stageEnd = fs.readFileSync(path.join(ROOT, "js/ui/screens/stage-end.js"), "utf8");
  ok(stageEnd.includes('K.monsterHtml(m, won ? "work-done" : "work-fail")'),
    "T74: stage-end QUEST_DONE reuses K.monsterHtml for hanging/work targets");
  const hostGame = fs.readFileSync(path.join(ROOT, "classroom/js/host/game.js"), "utf8");
  ok(hostGame.includes("m.hang ? JSON.stringify(m.hang)"),
    "T74: classroom host worldKey includes m.hang across multi-scene quest days");
  const scCss = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
  ok(scCss.includes(".work-slot.is-hanging") && scCss.includes(".work-hang-unit") && scCss.includes(".work-slot.is-hanging.is-lava .monster-shadow"),
    "T74: css/scenes.css styles .work-slot.is-hanging lift, sway, lava glow, and mobile sizing");
});

// ------------------------------------------------------------------ T76: Rope ends in hero's own hand (no extra hands)
suite("Work crew uses hero sprite hand (T76)", [
  "js/data/characters.js", "js/ui/screens/core.js", "js/ui/screens/common.js"
], (DH) => {
  const prevAvatar = DH.Avatar;
  let crewOpts = null;
  // a hero without action poses (actionHand null): the old loose rope for a puller
  DH.Avatar = { render: (_l, _j, o) => { crewOpts = o; return '<div class="avatar-stack"></div>'; }, actionHand: () => null };
  const ropeCrew = DH.Screens.kit.workCrewHtml([{ id: "c1", name: "ทดสอบ", job: "warrior",
    look: { skin: "#fde2c8", main: "#2563eb" }, pose: "rope", side: "R", flip: true }]);
  const pullCrew = DH.Screens.kit.workCrewHtml([{ id: "c2", job: "warrior", look: {}, pose: "pull", side: "R" }]);
  DH.Avatar = prevAvatar;
  ok(crewOpts && crewOpts.noWeapon === true, "the work crew puts its weapons away: hands are free for the rope");
  // action poses: everyone faces the prop. Side poses are drawn facing right and turn left with mirror (inside the
  // stack, so the crew's scale animations can't undo it); the crew gets is-posed so is-flip doesn't mirror again.
  const seen = [];
  DH.Avatar = { render: (_l, _j, o) => { seen.push(o); return '<div class="avatar-stack"></div>'; } };
  let lastHtml = "";
  const job = (pose, side, flip, opts) => { seen.length = 0; lastHtml = DH.Screens.kit.workCrewHtml([{ id: "x", look: {}, pose, side, flip }], opts); return seen[0]; };
  const pullR = job("pull", "R", false), pullL = job("pull", "L", true), pushL = job("push", "L", false), pushR = job("push", "R", true);
  const lift = job("lift", "R", true), haul = job("rope", "R", true, { pulley: true }), steady = job("rope", "L", false), check = job("check", "L", false);
  ok(pullR.action === "pull_rope" && pullR.mirror === true && pullL.action === "pull_rope" && pullL.mirror === false,
    "crew poses: a puller on the right turns left to face the load, one on the left faces right");
  ok(pushL.action === "push_crate" && pushL.mirror === false && pushR.action === "push_crate" && pushR.mirror === true,
    "crew poses: a pusher faces the load it pushes");
  job("pull", "R", false);
  const posedHtml = lastHtml;
  job("lift", "R", true);
  ok(posedHtml.includes(" is-posed") && !lastHtml.includes("is-posed"), "crew poses: side poses mark the crew is-posed; the front lift pose doesn't");
  ok(lift.action === "lift_up" && lift.mirror === false && haul.action === "lift_up" && haul.hold === "rope-up" && !haul.walking,
    "crew poses: lifting raises both arms; the pulley hauler grips the hanging rope overhead");
  ok(pullR.walking === true && pullR.hold === "rope" && pushL.walking === true && !pushL.hold,
    "crew poses: the puller walks holding the rope in its fists, the pusher walks pushing");
  job("pull", "R", false); const pullHtml = lastHtml;
  job("push", "L", false); const pushHtml = lastHtml;
  job("push", "R", true); const pushLeftHtml = lastHtml;
  job("rope", "R", true, { pulley: true }); const haulHtml = lastHtml;
  ok(/is-walkpose[^"]*go-R/.test(pullHtml) && /is-walkpose[^"]*go-R/.test(pushHtml) && /go-L/.test(pushLeftHtml),
    "crew poses: the cart goes the way the pull / push goes, and the crew walks with it");
  ok(!pullHtml.includes("crew-rope") && haulHtml.includes("is-hauler"), "crew poses: the posed puller's rope is in its own hands (no loose .crew-rope)");
  DH.Avatar = prevAvatar;
  ok(!steady.action && !check.action, "crew poses: someone steadying a hung load or checking stands as usual");
  const poseCss = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
  ok(/\.work-crew\.is-posed \.avatar-stack\s*\{\s*scale:\s*none;?\s*\}/.test(poseCss) &&
     poseCss.indexOf(".work-crew.is-posed .avatar-stack") > poseCss.indexOf(".work-crew.is-flip .avatar-stack"),
    "crew poses: is-posed cancels the is-flip mirror (the pose turns itself)");
  ok(/is-walkpose\.go-R\)\.work-done \.monster-shadow/.test(poseCss) && /is-walkpose\.go-L\)\.work-done \.monster-shadow/.test(poseCss),
    "crew on the ground: the prop's shadow travels with the cart and its crew");
  ok(/is-hauler\.side-R\.pose-rope \.avatar-stack \{[^}]*transform-origin: 50% 90%/.test(poseCss) &&
     !/@keyframes workHaulDip \{[^}]*translate/.test(poseCss) && !/@keyframes workHaulBig \{[^}]*translate/.test(poseCss),
    "crew on the ground: the pulley hauler squats from the soles (no sliding down through the ground)");
  const poleHtml = (() => { const prevA = DH.Avatar; let h = ""; DH.Avatar = { render: (l, j, o) => (h = JSON.stringify(o)) };
    const out = DH.Screens.kit.workCrewHtml([{ id: "p", pose: "pole", side: "L", flip: false, look: {} }]); DH.Avatar = prevA; return out + "|" + h; })();
  ok(/pose-pole/.test(poleHtml) && /"action":"push_crate"/.test(poleHtml) && /"hold":"pole"/.test(poleHtml) && !/is-walkpose/.test(poleHtml),
    "stick pusher: the push pose with a stick, standing (a hung load doesn't walk away)");
  const angHtml = (() => { const prevA = DH.Avatar; DH.Avatar = { render: () => "" };
    const out = DH.Screens.kit.workCrewHtml([{ id: "a", pose: "pull", side: "R", flip: false, ang: 30, look: {} }, { id: "b", pose: "pull", side: "R", flip: false, look: {} }]);
    DH.Avatar = prevA; return out; })();
  ok(/data-ang="30"/.test(angHtml) && (angHtml.match(/data-ang/g) || []).length === 1, "an angled puller carries its rope angle (data-ang); a level one doesn't");
  ok(/\.held-pole \{/.test(poseCss) && /is-working\[data-ang\] \.avatar-stack \{ rotate: 0deg; \}/.test(poseCss) &&
     poseCss.includes("to { translate: var(--trek, 56px) 0; }"), "CSS: the stick, no lean on an angled rope, the walk fits the stage (--trek)");
  ok(typeof DH.Screens.kit.snapCrew === "function" && typeof DH.Screens.kit.feetY === "function" &&
     typeof DH.Screens.kit.drawnEdgesAt === "function",
    "crew on the ground: K.snapCrew stands feet on the prop's drawn bottom and fits hands at their height");
  ok(!ropeCrew.includes("crew-hands") && !ropeCrew.includes("crew-rope") && pullCrew.includes('class="crew-rope"'),
    "T76: K.workCrewHtml omits extra .crew-hands everywhere and keeps .crew-rope only for pose=pull");

  const mPulley = { id: "task", work: true, ob: "fruit_crate", name: "ลิฟต์รอก", bg: "assets/bg/bg_tree_village.webp", sprite: "f.png",
    hang: { ropes: [90], pulley: true, rs: "rope" } };
  const hPulley = DH.Screens.monsterHtml(mPulley, "anim-mon-idle");
  ok(hPulley.includes("hang-free-rope") && hPulley.includes('x2="100.0" y2="130.0"') &&
     !hPulley.includes('cx="100"') && !hPulley.includes('cx="84"'),
    "T76: pulley free rope ends in right crew's own sprite hand (100, 130) with no floating knot");

  const scCss = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
  ok(!scCss.includes("crew-hands") && !scCss.includes("workPulleyHands") && !scCss.includes("workSteadyHands") &&
     scCss.includes("right: 34%") && scCss.includes("bottom: 43px") &&
     scCss.includes("@keyframes workPulleyPull") && scCss.includes("@keyframes workPulleyBigHaul"),
    "T76: css/scenes.css removes extra hands, anchors .crew-rope to hero hand, and animates whole-sprite pulley hauls");
});

// ------------------------------------------------------------------ T78: Work objects on a slope stand on a drawn ramp
suite("Sloped work objects & ramp (T78)", [
  "js/data/characters.js", "js/ui/screens/core.js", "js/ui/screens/common.js"
], (DH) => {
  ok(DH.slopeOf({ k: "inc", ia: 30 }).deg === 30 && DH.slopeOf({ k: "flat" }) === null && DH.slopeOf({ k: "r", rp: [53], ia: 30 }) === null,
    "T78: DH.slopeOf returns deg/up for inclines and null for flat or hanging loads");

  const mFlat = { id: "task", work: true, ob: "veg_cart", name: "เกวียนผัก", sprite: "c.png", slope: null };
  const hFlat = DH.Screens.monsterHtml(mFlat, "anim-mon-idle");
  ok(!hFlat.includes("is-slope") && !hFlat.includes("work-ramp-svg"),
    "T78: non-sloped work object renders without .is-slope or .work-ramp-svg");

  const mIce = { id: "task", work: true, ob: "sled", name: "เลื่อน", bg: "assets/bg/bg_snow_path.webp", stage: 3, sprite: "s.png", slope: { deg: 30, up: "R" } };
  const hIce = DH.Screens.monsterHtml(mIce, "anim-mon-idle");
  const mLava = { id: "task", work: true, ob: "lava_rock", name: "หินลาวา", bg: "assets/bg/bg_lava_nest.webp", stage: 5, sprite: "r.png", slope: { deg: 37, up: "R" } };
  const hLava = DH.Screens.monsterHtml(mLava, "anim-mon-idle");
  const mWood = { id: "task", work: true, ob: "veg_cart", name: "เกวียน", bg: "assets/bg/bg_forest_branch.webp", stage: 2, sprite: "v.png", slope: { deg: 37, up: "R" } };
  const hWood = DH.Screens.monsterHtml(mWood, "anim-mon-idle");
  ok(hIce.includes("is-slope slope-up-R") && hIce.includes("--slope:30deg") && hIce.includes('class="work-ramp-svg"') && hIce.includes("#bae6fd"),
    "T78: ice slope emits .is-slope.slope-up-R, --slope:30deg, and ice palette .work-ramp-svg");
  ok(hLava.includes("--slope:37deg") && hLava.includes("#fb923c") && hWood.includes("#d97706"),
    "T78: ramp matches volcanic/lava (#fb923c) and forest/wood (#d97706) palettes");
  const hFarm5 = DH.Screens.monsterHtml(Object.assign({}, mLava, { bg: "assets/bg/bg_farm_goo.webp", stage: 5 }), "anim-mon-idle");
  const hNest3 = DH.Screens.monsterHtml(Object.assign({}, mLava, { bg: "assets/bg/bg_lava_nest.webp", stage: 3 }), "anim-mon-idle");
  const hNoBg5 = DH.Screens.monsterHtml(Object.assign({}, mLava, { bg: "", stage: 5 }), "anim-mon-idle");
  const hFen = DH.Screens.monsterHtml(Object.assign({}, mLava, { bg: "assets/bg/bg_fen.webp", stage: 3 }), "anim-mon-idle");
  ok(hFarm5.includes("#d97706") && !hFarm5.includes("#fb923c") && hNest3.includes("#fb923c") && !hNest3.includes("#bae6fd") &&
    hNoBg5.includes("#fb923c") && hFen.includes("#d97706") && !hFen.includes("#bae6fd"),
    "T78: the ramp follows the backdrop shown (a farm backdrop in zone 5 gets wood); the zone decides only with no backdrop");
  {
    const fs2 = require("fs"), path2 = require("path"), rd = (f) => fs2.readFileSync(path2.join(__dirname, "..", f), "utf8");
    const QD = DH.QUEST_DAYS, byId = {};
    DH.QUESTIONS.forEach((q) => { byId[q.id] = q; });
    const bad = [];
    QD.quests.forEach((d) => d.scenes.forEach((sc, i) => {
      const q = sc.kind === "work" && byId[(sc.q || [])[0]], sl = q && DH.slopeOf(q);
      if (!sl) return;
      const ps = QD.slopeBgs[sc.place];
      if (!ps || ps.deg !== sl.deg || !(ps.toe[0] > 0 && ps.toe[0] < 1 && ps.toe[1] > 0 && ps.toe[1] < 1)) bad.push(d.id + "#" + i);
    }));
    ok(bad.length === 0, "painted slopes: every slope scene asks for a slope picture at its question's angle " + bad.join(" "));
    const K2 = DH.Screens.kit;
    ok(K2.paintedSlope("../assets/bg/bg_slope_lava_37.webp?v=2") === QD.slopeBgs.bg_slope_lava_37 && !K2.paintedSlope("assets/bg/bg_dragon.webp") &&
      !K2.paintedSlope(""), "painted slopes: a backdrop is found by its file name (any path, extension or query)");
    const hP = DH.Screens.monsterHtml(Object.assign({}, mLava, { bg: "assets/bg/bg_slope_lava_37.webp" }), "anim-mon-idle");
    ok(hP.includes("is-painted") && hP.includes("work-ramp-svg") && !hLava.includes("is-painted"),
      "painted slopes: the slot is .is-painted (ramp kept for measuring, hidden); a plain backdrop keeps the drawn ramp");
    ok(rd("js/ui/screens/common.js").includes("K.rampFit(slot);") && rd("css/scenes.css").includes(".work-slot.is-painted .work-ramp-svg { opacity: 0; }") &&
      rd("classroom/js/host/game.js").includes('querySelector(".work-slot.is-painted")') &&
      rd("classroom/js/play/game.js").includes('querySelector(".work-slot.is-painted")'),
      "painted slopes: the slot moves onto the painted line before measuring (snapCrew), on the teacher screen and the phone");
  }

  const scCss = fs.readFileSync(path.join(ROOT, "css/scenes.css"), "utf8");
  ok(scCss.includes(".work-slot.is-slope .work-prop") && scCss.includes("rotate: calc(-1 * var(--slope") &&
     scCss.includes("@keyframes workSlopeSlideR") && scCss.includes("@keyframes workSlopeTrekR") &&
     scCss.includes("--slope-k: 0.75"),
    "T78: css/scenes.css tilts prop/shadow along --slope, follows ramp on work-done, and scales for 375px phone");

  // The lead's fit (crew and prop rest on the ramp): the surface as a function, and points of a tilted prop
  const K = DH.Screens.kit;
  const line = { getCTM: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 3 }), getAttribute: (n) => ({ x1: -8, y1: 92, x2: 148, y2: -25 })[n] };
  const rampSlot = { classList: { contains: (c) => c === "is-slope" }, querySelectorAll: () => [line] };
  const at = K.rampSurface(rampSlot);
  ok(at && Math.abs(at(70) - (95 - 78 * 117 / 156)) < 0.01 && at(200) === -22 && at(-50) === 90,
    "ramp surface: along the drawn line, its top past the high end, the flat strip (5 units up) at the toe");
  ok(K.rampSurface({ classList: { contains: () => false }, querySelectorAll: () => [line] }) === null, "no ramp on flat ground");
  const prevGCS = ctx.getComputedStyle;
  ctx.getComputedStyle = () => ({ rotate: "-90deg" });
  const img = { getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 100 }), closest: () => null, offsetWidth: 100, offsetHeight: 100 };
  const pt = K.propPoint(img, 1, 0.5);   // right middle of the picture, turned a quarter left: ends up at the top middle
  ctx.getComputedStyle = prevGCS;
  ok(Math.abs(pt.x - 50) < 0.01 && Math.abs(pt.y - 0) < 0.01, "propPoint follows the prop's tilt (rotate) around its middle");
  const commonSrc = fs.readFileSync(path.join(ROOT, "js/ui/screens/common.js"), "utf8");
  ok(commonSrc.includes('slot.style.setProperty("--slope-lift"') && commonSrc.includes("K.drawnEdgePoints(c, slot)"),
    "snapCrew rests the tilted prop (--slope-lift, measured) and each hero (nearest drawn pixel) on the ramp");
  ok(commonSrc.includes('c.style.setProperty("--trek-drop"') && scCss.includes("var(--trek-drop, 0px)") && at(200, true) < -22,
    "the walk on a ramp stays on it: it stops before the ends, ends on the slope (--trek-drop); the lift uses the slope's line");
});

console.log(failed ? "\n" + failed + " failed" : "\nall passed");
process.exit(failed ? 1 : 0);
