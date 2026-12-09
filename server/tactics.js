// Tactic layer for the class game (milestone 3): the single-player card system, adapted to a class.
// Only active when the teacher left "การ์ดกลยุทธ์ & ท่าไม้ตาย" on in room setup.
//
//   - The monster rolls ONE intent per question for the whole class (same weights as single-player).
//   - Every student has their own hand of cards, 3 hearts (kept across stages), and an ultimate gauge.
//   - Class shield (feature 4): if at least 70% of the class answers at least half right, the monster's
//     counter-attack fails for everyone this turn: nobody loses hearts, no stealing, no healing.
//   - After a monster falls each student picks 1 of 3 cards (mage: 4) on their phone.
//   - The server owns the clock, so "freeze" gives you the full speed bonus instead of stopping time.
//   - Self-paced mode (selfpaced.js) uses the same cards per student with resolveSolo(): no class
//     shield there, and the monster's move is judged on that student's own answer, as in single-player.
"use strict";
const { DH } = require("./shared");

// The monster's big move ("sweep"): its last question, and every 3rd question in longer stages.
const SWEEP_EVERY = 3;
const STAGE_DMG = [1, 1, 1, 2, 2];   // hearts a wrong answer costs, by zone
function isSweep(qInStage, stageCount) {
  const q = Number(qInStage) || 0;
  if (q <= 0) return false;
  const n = Number(stageCount) || 0;
  if (n > 0) {
    if (q === n) return true;                     // monster's last question: big move before it falls
    if (q === n - 1) return false;                // never two sweeps in a row
    return q < n && (q % SWEEP_EVERY === 0);      // every 3rd question inside longer stages
  }
  return q % SWEEP_EVERY === 0;
}
function stageDmgFor(stageIdx) {
  const i = Math.max(0, Math.min(STAGE_DMG.length - 1, Number(stageIdx) || 0));
  return STAGE_DMG[i] || 1;
}

const MAX_HEARTS = 3;
const EXHAUSTED_MULT = 0.5;
const STAGE_CLEAR_HEAL = 1;
const HEAL_RATE = 0.15;

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ---------------------------------------------------------------- setup
function setupPlayer(p) {
  p.hearts = MAX_HEARTS;
  p.cards = [];
  const start = (DH.JOBS[p.job] || {}).startCard;
  if (start && DH.CARDS[start]) p.cards.push(start);
  p.ult = 0;
  p.fortress = 0;
  p.heartsLost = 0;
  resetTurn(p);
  p.knightUsed = false;
  p.draft = null;
  p.draftPicked = null;
}

function resetTurn(p) {
  p.armed = null;          // card played this question
  p.ultArmed = false;
  p.hint = null;           // x-ray / cut help sent to this phone
  p.scUsed = false;        // second chance spent
  p.retry = null;          // second chance: what is still wrong
  p.tac = null;            // what happened to this student this turn (for the reveal)
}

function newStage(room) {
  room.players.forEach((p) => { p.knightUsed = false; });
}

// Solo / self-paced recovery when a stage monster is defeated (+1 heart, capped at MAX_HEARTS).
function stageClearHeal(room, soloPlayer) {
  const targets = soloPlayer ? [soloPlayer] : [...room.players.values()].filter((p) => p.ready);
  targets.forEach((p) => {
    if (typeof p.hearts === "number") p.hearts = Math.min(MAX_HEARTS, p.hearts + STAGE_CLEAR_HEAL);
  });
}

// The question this student may act on right now, whichever mode the room is in.
function turnOf(room, p) {
  const g = room.game;
  if (!g) return null;
  if (g.self) {
    const r = p.run;
    return r && r.phase === "QUESTION" ? { q: r.q, qn: r.qNum, answered: !!r.answer, endsAt: r.endsAt, timeTotal: r.timeTotal } : null;
  }
  return room.phase === "QUESTION" ? { q: g.q, qn: g.qNum, answered: g.answers.has(p.id), endsAt: g.endsAt, timeTotal: g.timeTotal } : null;
}

// ---------------------------------------------------------------- intents
function rollIntent(g, room) {
  if (g.stageIdx === 0 && g.qNum === 1) return "open";          // a friendly first question
  const raw = DH.MONSTER_INTENTS[g.monster.id] || { open: 1, heavy: 1 };
  // In no-HP mode, skip HP/heart-only intents (heavy, charge, regen).
  const table = g.noHp
    ? Object.keys(raw).reduce((o, k) => { if (k !== "heavy" && k !== "charge" && k !== "regen") o[k] = raw[k]; return o; }, {})
    : raw;
  const pool = Object.keys(table).length ? table : { open: 1, guard: 1, haste: 1 };
  const roll = () => {
    let total = 0, k;
    for (k in pool) total += pool[k];
    let r = Math.random() * total;
    for (k in pool) { r -= pool[k]; if (r <= 0) return k; }
    return Object.keys(pool)[0];
  };
  let id = roll();
  if (id === g.intent) id = roll();
  return id;
}

// Words for the intent, adjusted for a whole class.
function intentInfo(g) {
  const it = DH.INTENTS[g.intent];
  if (!it) return null;
  // a student on their own: the single-player wording
  if (g.solo) return { id: g.intent, icon: it.icon, name: it.name, desc: it.desc.replace("{X}", String(g.monster.baseDmg)), good: !!it.good, counter: it.counter };
  const desc = {
    open: "ตานี้ดาเมจของทุกคน ×1.5",
    heavy: "ใครตอบผิดเกินครึ่ง เสีย 2 หัวใจ",
    guard: "ดาเมจของทุกคนเหลือครึ่ง (ยกเว้นใช้ทุบเกราะ)",
    haste: "เวลาทำโจทย์ลดลง 30%",
    charge: "ถ้าทั้งห้องตีรวมไม่ถึง " + chargeTarget(g).toLocaleString() + " ดาเมจ มอนฟื้นเลือด 15%",
    regen: "ถ้าตอบถูกครบไม่ถึงครึ่งห้อง มอนฟื้นเลือด 15%",
    steal: "ใครตอบผิดเกินครึ่ง โดนขโมยการ์ด 1 ใบ"
  }[g.intent] || it.desc;
  return { id: g.intent, icon: it.icon, name: it.name, desc, good: !!it.good, counter: it.counter };
}

function chargeTarget(g) { return Math.round(g.monster.baseDmg * g.n * 0.5); }

// ---------------------------------------------------------------- playing cards / ultimate
function useCard(room, p, msg) {
  const t = turnOf(room, p);
  if (!t || msg.qn !== t.qn || t.answered || p.armed) return false;
  if (!room.game.self && room.game.monster && room.game.monster.work) return false;   // quest days: cards only in fights
  const idx = Math.floor(Number(msg.idx));
  const cid = p.cards[idx];
  if (!cid || (msg.cid && msg.cid !== cid)) return false;
  p.cards.splice(idx, 1);
  p.armed = cid;
  if (cid === "heal") {
    if (room.game && room.game.noHp) {
      p.hint = { kind: "msg", text: "💚 ถ้าตอบถูกได้โบนัส +15% pt" };
    } else {
      const before = p.hearts;
      p.hearts = Math.min(MAX_HEARTS, p.hearts + (p.job === "priest" ? 2 : 1));
      p.hint = { kind: "msg", text: p.hearts > before ? "💚 ฟื้นหัวใจ +" + (p.hearts - before) : "💚 หัวใจเต็มอยู่แล้ว · ถ้าตอบถูกยังได้โบนัส +15% pt" };
    }
  } else if (cid === "freeze") {
    p.hint = { kind: "msg", text: "❄️ หยุดเวลา: ข้อนี้คุณได้โบนัสความเร็วเต็มไม่ว่าจะตอบช้าแค่ไหน" };
  } else if (cid === "xray") {
    p.hint = xrayHint(t.q);
  } else if (cid === "cut") {
    const keys = {};
    if (Array.isArray(t.q.ex)) keys.all = t.q.ex.map((e) => e[0]);
    else Object.keys(t.q.ex).forEach((v) => { keys[v] = t.q.ex[v].map((e) => e[0]); });
    p.hint = { kind: "cut", keys };
  } else if (cid === "protractor") {
    p.hint = { kind: "protractor" };
  }
  return true;
}

// X-ray reveals one answer arrow: a harder force first (everyone knows weight points down).
function xrayHint(q) {
  const multi = !Array.isArray(q.ex);
  const view = multi ? "A" : "all";
  const list = (multi ? q.ex.A : q.ex).slice().sort((a, b) => (a[0] === "W") - (b[0] === "W"));
  const e = list[0];
  const angle = Array.isArray(e[1]) ? e[1][0] : e[1];
  return { kind: "xray", view, force: e[0], angle };
}

function useUltimate(room, p, msg) {
  const t = turnOf(room, p);
  if (!t || msg.qn !== t.qn || t.answered || p.ultArmed || p.ult < DH.ULT_MAX) return false;
  if (!room.game.self && room.game.monster && room.game.monster.work) return false;   // quest days: ultimates only in fights
  p.ultArmed = true;
  p.ult = 0;
  if (p.job === "priest") p.hearts = MAX_HEARTS;
  if (p.job === "knight") p.fortress = 2;
  return true;
}

// Second chance: a wrong first try is sent back with what is still wrong (once, if time remains).
// turn: anything with timeTotal / endsAt (the class game, or one student's run)
function wantsRetry(turn, p, res) {
  if (p.armed !== "second_chance" || p.scUsed || res.acc >= 0.999) return false;
  if (turn.timeTotal && turn.endsAt - Date.now() < 3000) return false;
  p.scUsed = true;
  p.scFirst = res;          // the first try: pt and mastery count this one, not the card's retry
  p.retry = res.wrongItems.slice(0, 6);
  return true;
}

// ---------------------------------------------------------------- the round
// Called by game.js at REVEAL for every ready student. No class shield: every unsaved miss costs HP.
function resolveRound(room, ready) {
  const g = room.game;
  const m = g.monster;
  const noHp = !!g.noHp;
  const intent = g.intent;
  const sweep = !m.work && !noHp && isSweep(g.qInStage || 0, g.monster && g.monster.count);
  const baseMiss = stageDmgFor(g.stageIdx || 0);
  const out = { sweep, effect: null, heartsLost: 0, stolen: 0, cards: {}, ults: [], meteor: 0 };

  // 1. damage for each answer
  let fullCount = 0;
  ready.forEach((p) => {
    const a = g.answers.get(p.id);
    p.tac = { card: p.armed, ult: p.ultArmed ? p.job : null, exhausted: !noHp && p.hearts <= 0 };
    if (p.armed) out.cards[p.armed] = (out.cards[p.armed] || 0) + 1;
    if (p.ultArmed) out.ults.push({ id: p.id, name: p.name, job: p.job, look: p.look });
    if (!a) return;
    const full = a.res.acc >= 0.999;
    if (full) fullCount++;
    a.dmg = damage(g, p, a);
    a.meteor = p.tac.ult === "mage" ? m.baseDmg * 2 : 0;
    out.meteor += a.meteor;
  });

  const counted = ready.filter((p) => p.bot || p.sock || g.answers.has(p.id)).length || 1;

  // 2. hearts (solo), streaks, steals, gauge for each student — monster counters every turn
  ready.forEach((p) => {
    const a = g.answers.get(p.id);
    const online = p.bot || p.sock;
    if (!a && !online) return;                       // gone: nothing happens to them
    const acc = a ? a.res.acc : 0;
    const full = acc >= 0.999, half = acc >= 0.5;
    let protectedBy = null, lost = 0;
    if (!half && !m.work && !noHp) {                 // no monster hit-back on work scenes or in no-HP mode
      if (p.armed === "shield") protectedBy = "shield";
      else if (p.fortress > 0) { p.fortress--; protectedBy = "fortress"; }
      else if (p.job === "knight" && !p.knightUsed) { p.knightUsed = true; protectedBy = "knight"; }
      if (!protectedBy) {
        lost = (intent === "heavy" || sweep) ? Math.max(2, baseMiss) : baseMiss;
      }
    }
    if (a && a.dmg < 0 && protectedBy) a.dmg = 0;     // "double" gone wrong, but you were protected
    if (!noHp) {
      p.hearts = Math.max(0, p.hearts - lost);
      p.heartsLost += lost;
      if (lost) out.heartsLost++;
    }
    const prevStreak = p.streak || 0;
    if (full) p.streak = prevStreak + 1;
    else if (!protectedBy) p.streak = 0;
    const streakBroken = prevStreak >= 2 && p.streak === 0 ? prevStreak : 0;
    if (intent === "steal" && !half && !protectedBy && !m.work && p.cards.length) {
      p.tac.stolen = p.cards.splice(Math.floor(Math.random() * p.cards.length), 1)[0];
      out.stolen++;
    }
    if (!p.tac.ult) p.ult = Math.min(DH.ULT_MAX, p.ult + (full ? 1 : (half ? 0.5 : 0)));
    Object.assign(p.tac, {
      lost, protectedBy, sweep, nowExhausted: !noHp && p.hearts <= 0,
      streakBroken, crit: !!(a && a.crit),
      dmg: a ? a.dmg + (a.meteor || 0) : 0
    });
  });

  // 3. the monster's own move (no class shield; no monster heal in no-HP mode)
  const total = ready.reduce((s, p) => { const a = g.answers.get(p.id); return s + (a ? Math.max(0, a.dmg) + (a.meteor || 0) : 0); }, 0);
  if (!noHp && intent === "charge" && total < chargeTarget(g)) out.effect = { type: "heal", amount: Math.round(m.maxHp * HEAL_RATE), why: "ชาร์จพลังสำเร็จ" };
  if (!noHp && intent === "regen" && fullCount < counted / 2) out.effect = { type: "heal", amount: Math.round(m.maxHp * HEAL_RATE), why: "ฟื้นตัว" };
  return out;
}

// One student's damage/pt this question (same maths as single-player, minus the timer cards).
// g: anything with .monster and .intent (the class game, or one student's run)
function damage(g, p, a) {
  const m = g.monster;
  const base = m.baseDmg;
  const res = a.res;
  const card = p.armed;
  const ult = p.ultArmed ? p.job : null;
  const full = res.acc >= 0.999, hasAcc = res.acc > 0;
  const remRatio = card === "freeze" || ult === "archer" ? 1 : a.remRatio;
  const maxSpd = p.job === "archer" ? 0.6 : 0.5;
  const sSpeed = hasAcc ? 1 + maxSpd * remRatio : 1;
  const streakNext = full ? p.streak + 1 : 0;
  const mStreak = DH.Combat.streakMult(streakNext);
  const mClass = (p.job === "warrior" && streakNext >= 3) ? 1.15 : 1;
  const crit = DH.Combat.isCrit(res.acc, a.remRatio, (g.timeTotal || 0) > 0);
  a.crit = crit;
  let dmg = 0;
  if (card === "double") {
    dmg = full ? Math.round(base * sSpeed * mClass * 2 * mStreak) : -Math.round(base * 0.5);
  } else if (hasAcc) {
    let mCard = DH.CARD_MULT[card] || 1;
    if (card === "second_chance" && !p.scUsed) mCard = 1;
    dmg = Math.round(base * res.acc * sSpeed * mClass * mCard * mStreak);
  }
  const pierce = card === "breaker" || ult === "warrior" || ult === "archer";
  const exhausted = !g.noHp && p.hearts <= 0;
  if (dmg > 0) {
    if (crit) dmg = Math.round(dmg * DH.Combat.CRIT_MULT);
    if (ult === "warrior") dmg = Math.round(dmg * 3);
    if (ult === "archer") dmg = Math.round(dmg * 1.6);
    if (ult === "knight" || ult === "priest") dmg = Math.round(dmg * 1.5);
    if (g.intent === "open") dmg = Math.round(dmg * 1.5);
    if (g.intent === "guard" && !pierce) dmg = Math.round(dmg * 0.5);
    if (exhausted) dmg = Math.round(dmg * EXHAUSTED_MULT);
  }
  if (g.intent === "guard" && dmg > 0 && pierce) p.tac.pierced = true;
  return dmg;
}

// Self-paced mode: one student's answer, judged like single-player (no class shield).
// run.healBase: the HP the monster's 15% heal is taken from (a share of the shared dragon).
function resolveSolo(p, run, a) {
  const m = run.monster, intent = run.intent;
  p.tac = { card: p.armed, ult: p.ultArmed ? p.job : null, exhausted: p.hearts <= 0 };
  const acc = a ? a.res.acc : 0;
  const full = acc >= 0.999, half = acc >= 0.5;
  let dmg = a ? damage(run, p, a) : 0;
  const meteor = p.tac.ult === "mage" ? m.baseDmg * 2 : 0;
  const sweep = isSweep(run.qInStage || 0, run.monster && run.monster.count);
  const baseMiss = stageDmgFor(run.stageIdx || 0);
  let protectedBy = null, lost = 0;
  if (!half) {
    if (p.armed === "shield") protectedBy = "shield";
    else if (p.fortress > 0) { p.fortress--; protectedBy = "fortress"; }
    else if (p.job === "knight" && !p.knightUsed) { p.knightUsed = true; protectedBy = "knight"; }
    if (!protectedBy) lost = (intent === "heavy" || sweep) ? Math.max(2, baseMiss) : baseMiss;
  }
  if (dmg < 0 && protectedBy) dmg = 0;
  p.hearts = Math.max(0, p.hearts - lost);
  p.heartsLost += lost;
  const prevStreak = p.streak || 0;
  if (full) p.streak = prevStreak + 1;
  else if (!protectedBy) p.streak = 0;
  const streakBroken = prevStreak >= 2 && p.streak === 0 ? prevStreak : 0;
  if (intent === "steal" && !half && !protectedBy && p.cards.length) p.tac.stolen = p.cards.splice(Math.floor(Math.random() * p.cards.length), 1)[0];
  if (!p.tac.ult) p.ult = Math.min(DH.ULT_MAX, p.ult + (full ? 1 : (half ? 0.5 : 0)));
  let effect = null;
  const heal = Math.round((run.healBase || m.maxHp) * HEAL_RATE);
  if (intent === "charge" && dmg + meteor < m.baseDmg) effect = { type: "heal", amount: heal, why: "ชาร์จพลังสำเร็จ" };
  if (intent === "regen" && !full) effect = { type: "heal", amount: heal, why: "ฟื้นตัว" };
  if (intent === "heavy" && !half && protectedBy) effect = { type: "blocked", why: "กันท่าโจมตีหนักไว้ได้" };
  if (intent === "steal" && !half && protectedBy) effect = { type: "blocked", why: "กันการขโมยไว้ได้" };
  Object.assign(p.tac, { lost, protectedBy, nowExhausted: p.hearts <= 0, streakBroken, crit: !!(a && a.crit), dmg: dmg + meteor });
  return { dmg, meteor, effect };
}

// ---------------------------------------------------------------- card reward after a monster falls
function drawDraft(n) {
  const pool = DH.ALL_CARDS.slice();
  const study = pool.filter((c) => DH.CARDS[c].kind === "study");
  const out = [pick(study)];
  while (out.length < n) { const c = pick(pool); if (out.indexOf(c) < 0) out.push(c); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// One student's reward (self-paced mode: each finds their own chest).
function offerDraft(p) {
  p.draft = drawDraft(p.job === "mage" ? 4 : 3);
  p.draftPicked = null;
}

function offerDrafts(room) {
  room.players.forEach((p) => {
    if (!p.ready) return;
    p.draft = drawDraft(p.job === "mage" ? 4 : 3);
    p.draftPicked = null;
  });
}

function pickDraft(room, p, cid) {
  const atChest = room.game && room.game.self ? p.run && p.run.phase === "MON_DEFEAT" : room.phase === "MON_DEFEAT";
  if (!atChest || !p.draft || p.draft.indexOf(cid) < 0) return false;
  if (p.cards.length >= DH.HAND_MAX) p.cards.shift();
  p.cards.push(cid);
  p.draftPicked = cid;
  p.draft = null;
  return true;
}

// Teacher moved on: anyone who didn't choose gets a random card from their offer.
function closeDrafts(room) {
  room.players.forEach((p) => { if (p.draft) pickDraft(room, p, pick(p.draft)); p.draft = null; });
}

function draftProgress(room) {
  let picked = 0, total = 0;
  room.players.forEach((p) => { if (!p.ready) return; total++; if (p.draftPicked) picked++; });
  return { picked, total };
}

// Bots play cards now and then, and always pick a reward.
function botTurn(room, p) {
  const g = room.game;
  const ctx = g.self ? p.run : g;
  if (p.ult >= DH.ULT_MAX && Math.random() < 0.6) useUltimate(room, p, { qn: ctx.qNum });
  if (p.cards.length && Math.random() < 0.35) {
    const counters = (DH.INTENTS[ctx.intent] || {}).counter || [];
    const i = Math.max(0, p.cards.findIndex((c) => counters.indexOf(c) >= 0));
    if (p.cards[i] !== "second_chance") useCard(room, p, { qn: ctx.qNum, idx: i });
  }
}

// ---------------------------------------------------------------- views
function playerTactics(room, p) {
  const g = room.game && room.game.self ? p.run : room.game;
  const noHp = !!(room.game && room.game.noHp);
  return {
    hearts: p.hearts, maxHearts: noHp ? 0 : MAX_HEARTS,
    cards: p.cards, armed: p.armed, ult: p.ult, ultMax: DH.ULT_MAX,
    ultArmed: p.ultArmed, fortress: noHp ? 0 : p.fortress, hint: p.hint, retry: p.retry,
    intent: g && g.intent ? intentInfo(g) : null
  };
}

module.exports = {
  setupPlayer, resetTurn, newStage, stageClearHeal, rollIntent, intentInfo, useCard, useUltimate, wantsRetry, resolveRound, resolveSolo,
  offerDraft, offerDrafts, pickDraft, closeDrafts, draftProgress, botTurn, playerTactics, STAGE_CLEAR_HEAL, MAX_HEARTS,
  isSweep, stageDmgFor, SWEEP_EVERY
};
