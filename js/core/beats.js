// Battle beats (lab, stage 1 sample): every question is a moment in the fight.
// Turns alternate: the hero attacks, then the monster attacks. The player draws the FBD
// (graded as before) and picks 1 of 3 actions; the right action is decided by physics.
// Pure rules here (no DOM), shared by the game core, the screens and tests/lab.test.js.
(function (global) {
  var DH = global.DH = global.DH || {};

  var KINDS = ["cut", "push", "strike", "guard", "move"];

  // How each job does an action kind. "move" actions (step, jump, spill goo…) use their own label.
  var VERBS = {
    cut:    { warrior: "ฟัน", archer: "ยิงธนู", mage: "ยิงลูกไฟ", knight: "ขว้างโล่", priest: "ยิงแสง" },
    push:   { warrior: "ผลัก", archer: "เตะ", mage: "ผลักด้วยเวท", knight: "ชนโล่", priest: "ผลักด้วยแสง" },
    strike: { warrior: "ฟัน", archer: "ยิง", mage: "ยิงลูกไฟ", knight: "ฟาดโล่", priest: "ยิงแสง" },
    guard:  { warrior: "ยกดาบกัน", archer: "ยกคันธนูกัน", mage: "กางโล่เวท", knight: "ยกโล่", priest: "กางโล่แสง" }
  };

  var ATTACK_MISS = 0.25;   // attack turn, wrong action: a glancing blow
  var COUNTER = 0.5;        // defend turn, right action: counter-attack share

  function turnFor(qInStage) { return qInStage % 2 === 1 ? "attack" : "defend"; }

  // { turn, acc (FBD accuracy 0..1), actionOk, card } -> { dmgFactor (x base damage), lost (hearts) }
  function outcome(o) {
    var acc = Math.max(0, Math.min(1, o.acc || 0));
    if (o.turn === "attack") {
      return { dmgFactor: acc * (o.actionOk || o.card === "breaker" ? 1 : ATTACK_MISS), lost: 0 };
    }
    if (o.actionOk) return { dmgFactor: COUNTER * acc, lost: 0 };
    return { dmgFactor: 0, lost: o.card === "shield" ? 0 : 1 };
  }

  function monsterHp(base, attacks, defends, hpFactor) {
    return Math.round(base * (attacks + 0.5 * defends) * hpFactor);
  }

  function actionLabel(a, job) {
    if (a.kind === "move" || !VERBS[a.kind]) return a.label || a.target || "";
    var jb = (DH.JOBS && DH.JOBS[job]) || { icon: "" };
    var verb = VERBS[a.kind][job] || VERBS[a.kind].warrior;
    return (jb.icon ? jb.icon + " " : "") + verb + " " + (a.target || "");
  }

  // The action the ✂️ card hides: the first wrong one, in data order.
  function hiddenAction(q) {
    var a = (q.actions || []).filter(function (x) { return x.ok !== true; })[0];
    return a ? a.id : null;
  }

  function validate(q) {
    var out = [];
    if (q.turn !== "attack" && q.turn !== "defend") out.push("turn must be attack or defend");
    if (typeof q.scene !== "string" || !q.scene) out.push("scene missing");
    var acts = q.actions || [];
    if (acts.length !== 3) out.push("needs exactly 3 actions");
    if (acts.filter(function (a) { return a.ok === true; }).length !== 1) out.push("needs exactly 1 right action");
    var ids = {};
    acts.forEach(function (a) {
      if (!a.id || ids[a.id]) out.push("action ids must be unique");
      ids[a.id] = 1;
      if (KINDS.indexOf(a.kind) < 0) out.push("unknown kind " + a.kind);
      if (a.kind === "move" ? !a.label : !a.target) out.push("action " + a.id + " needs " + (a.kind === "move" ? "label" : "target"));
      if (!a.why) out.push("action " + a.id + " needs why");
    });
    return out;
  }

  DH.Beats = {
    KINDS: KINDS, VERBS: VERBS, ATTACK_MISS: ATTACK_MISS, COUNTER: COUNTER,
    turnFor: turnFor, outcome: outcome, monsterHp: monsterHp,
    actionLabel: actionLabel, hiddenAction: hiddenAction, validate: validate
  };
})(window);
