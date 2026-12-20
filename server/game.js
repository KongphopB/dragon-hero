// Whole-class game loop (milestone 2: "same question for everyone", teacher presses next).
//
//   INTRO -> ENCOUNTER -> QUESTION -> REVEAL -> BATTLE -> BOARD -> QUESTION ...
//                                                       \-> MON_DEFEAT / MON_ESCAPE -> ENCOUNTER (next stage)
//   boss stage ends in VICTORY / DEFEAT -> FINAL (podium) -> SUMMARY (class mistakes, CSV)
// Quest days (room setting "days", sync only) walk the teacher's quests scene by scene instead:
//   DAY_START -> ENCOUNTER -> QUESTION ... -> SCENE_DONE / MON_DEFEAT -> next scene ... -> DAY_END -> next day ... -> FINAL
// A work scene has no monster (a progress bar of work points) and lets a wrong answer try again with hints.
// Room setting mode "self" runs selfpaced.js instead (each student plays their own whole run at their own pace).
// With tactics on (room setting "cards"), tactics.js adds monster intents, cards, hearts,
// ultimates, the class shield and the card reward after each monster.
//
// The server owns the clock, grades every answer with js/core/grading.js and picks questions with
// js/core/adaptive.js, steering toward the mistakes the whole class makes most.
"use strict";
const { DH } = require("./shared");
const T = require("./tactics");
const S = require("./selfpaced");
const fs = require("fs");
const path = require("path");
const BG_DIR = path.join(__dirname, "..", "assets", "bg");

const LENGTHS = { short: [1, 1, 1, 2, 3], medium: null, long: [3, 3, 3, 4, 5] };
const PACE = { normal: 1, slow: 1.5, untimed: 0 };
const INTRO_MS = 0;          // no auto-advance: the teacher pages through the story prologue, then presses next
const REVEAL_AUTO_MS = 10000;
const BATTLE_MS = 8000;
const HP_FACTOR = 1.50;           // class HP factor (T16/T30 real-bot tuning with crit)
const FIGHTERS = 3;               // heroes on the battlefield in a fight (the rest of the class isn't drawn)
// Quest days. A work scene counts who got the job right, in the zone's damage units: right at once = 1,
// right after a retry = 0.7, never = 0; the job is done when the class averages WORK_NEED a head.
const WORK_PTS = { first: 1, retry: 0.7 };
const WORK_NEED = 0.6;
// A quest fight's HP factor by room setting (cards on/off x timed/untimed): a typical class wins ~3 in 4.
const QUEST_FIGHT_HP = { cards: { timed: 1.5, untimed: 1.4 }, plain: { timed: 1.20, untimed: 1.12 } };
// A `cont` chain (one monster over several scenes): a bit less HP per question, so a typical class of 20
// brings it down on the chain's last 1-2 questions (sim 2026-12-09: dragon dies on Q4-5; a weak class may not)
const CHAIN_HP = 0.85;
// Per-quest fine-tuning of fight HP, per room setting (owner 2026-12-18: every fight should be won by a typical class
// about 3 times in 4). Written by `node tools/tune_fights.js` from the class sim (server/classsim.js, each quest
// played alone): { "<questId>": { "plain/timed": 1.0, "cards/timed": .., "plain/untimed": .., "cards/untimed": .. } }.
// A quest or setting that is missing uses 1. Re-run the tool after changing fight questions or tactics.
const FIGHT_TUNE = (() => { try { return require("./fight-tune.json"); } catch (e) { return {}; } })();
function tuneKey(settings) {
  return (settings.opts && settings.opts.cards ? "cards" : "plain") + "/" + (settings.pace === "untimed" ? "untimed" : "timed");
}
function fightTune(room, questId) {
  const t = FIGHT_TUNE[questId];
  return (t && t[tuneKey(room.settings)]) || 1;
}

function now() { return Date.now(); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// ---------------------------------------------------------------- questions
// The room's questions: the teacher's own pack if they brought one, else a built-in pack.
// Draft questions (waiting for the owner's physics check) never reach a room.
function packQuestions(room) {
  let list;
  if (room.customPack) list = room.customPack.questions;
  else {
    const p = (DH.PACKS || []).filter((x) => x.id === room.settings.pack)[0] || (DH.PACKS || [])[0];
    list = p ? p.questions : DH.QUESTIONS;
  }
  return list.filter((q) => !q.draft).map((q) => edited(room, q));
}

// A game question as this room's teacher edited it (server/packs.js cleanEdits), else as it is.
function edited(room, q) {
  return (q && room.edits && room.edits[q.id]) || q;
}

// What phones may see while answering: no answer key, no explanation.
function publicQuestion(q) {
  const out = clone(q);
  delete out.why;
  delete out.win;
  delete out.lose;
  delete out.fallbackForces;
  if (Array.isArray(q.ex)) delete out.ex;
  else out.ex = Object.keys(q.ex || {}).reduce((o, v) => { o[v] = []; return o; }, {});   // keeps the A/B views
  return out;
}

// Answers are small objects: { all|A|B: { forceKey: angle | [angles] } }
function cleanPlace(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  ["all", "A", "B"].forEach((v) => {
    const src = raw[v];
    if (!src || typeof src !== "object") return;
    const dst = {};
    Object.keys(src).slice(0, 12).forEach((k) => {
      if (typeof k !== "string" || k.length > 24) return;
      const val = src[k];
      const list = (Array.isArray(val) ? val : [val]).slice(0, 4).map(Number).filter((a) => isFinite(a)).map((a) => ((a % 360) + 360) % 360);
      if (list.length) dst[k] = list.length === 1 ? list[0] : list;
    });
    out[v] = dst;
  });
  return out;
}

function cleanMeta(msg) {
  const edits = Math.max(0, Math.min(500, Math.round(Number(msg && msg.edits) || 0)));
  const rawFirst = msg && msg.firstMs;
  const firstMs = rawFirst != null && rawFirst !== "" && isFinite(Number(rawFirst)) ? Math.max(0, Math.min(600000, Math.round(Number(rawFirst)))) : null;
  return { edits, firstMs };
}

// ---------------------------------------------------------------- game object
function newGame(room) {
  const s = room.settings;
  const days = s.mode === "sync" && Array.isArray(s.days) ? s.days : [];
  const steps = days.length ? DH.QuestDays.steps(days) : null;
  const per = steps ? steps.map((st) => st.qids.length) : (LENGTHS[s.length] || DH.STAGES.map((st) => st.count));
  const players = [...room.players.values()].filter((p) => p.ready);
  players.forEach((p) => {
    p.score = 0; p.streak = 0; p.lastStreakBroken = 0; p.crits = 0; p.answered = 0; p.correct = 0; p.accSum = 0; p.mistakes = {}; p.log = []; p.rank = 0; p.prevRank = 0; p.lastDmg = 0; p.lastPt = 0;
    if (s.opts.cards) T.setupPlayer(p);
  });
  return {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),   // one game (a room can play again)
    tactics: !!s.opts.cards,
    noHp: s.mode === "sync" && !!(s.opts && s.opts.noHp),
    intent: null,
    n: Math.max(1, players.length),
    perStage: per,
    qTotal: per.reduce((a, b) => a + b, 0),
    stageIdx: 0,
    qInStage: 0,
    qNum: 0,
    usedQids: [],
    classMistakes: {},
    topicStats: {},
    history: [],
    bossBonusHp: 0,
    monster: null,
    q: null,
    answers: new Map(),
    endsAt: 0,
    timer: null,
    botTimers: [],
    result: null,
    defeatFate: Math.random() < 0.5 ? "burn" : "eat",
    battle: null,
    reveal: null,
    // quest days
    quest: !!steps,
    steps: steps || [],
    stepIdx: 0,
    dayStart: s.dayStart || 1,
    sceneResults: [],       // per step: "done" | "partial"
    sceneResult: null,
    dayResult: null,
    tries: new Map(),       // work scenes: player id -> wrong tries on this question
    firstRes: new Map(),    // player id -> the first try's grade
    firstPlace: new Map(),  // player id -> the first try's placed arrows
    afterBoard: null,       // quest days: where "next" goes after BOARD
    boardKind: null         // "question" | "quest"
  };
}

function initStage(room) {
  const g = room.game;
  const st = DH.STAGES[g.stageIdx];
  const count = g.perStage[g.stageIdx];
  const paceAdj = room.settings.pace === "untimed" ? 0.92 : 1; // untimed has no crits, so keep T16 untimed HP
  let maxHp = Math.round(count * st.baseDmg * HP_FACTOR * paceAdj * g.n);
  if (st.isBoss) maxHp += g.bossBonusHp;
  g.monster = {
    id: st.monsterId, name: st.name, subtitle: st.subtitle, bg: st.bg, sprite: st.sprite,
    hp: maxHp, maxHp, isBoss: !!st.isBoss, phase: 1, count, baseDmg: st.baseDmg, stage: st.stage
  };
  g.qInStage = 0;
  if (g.tactics) T.newStage(room);
}

function zoneOf(monId) { return DH.STAGES.filter((st) => st.monsterId === monId)[0] || DH.STAGES[0]; }

// A quest scene's own background (js/data/quest-days.js `place`): the picture once it is in assets/bg/ (.webp or .png),
// else its stand-in, else "" (the zone background). Checked at each scene, so a new picture shows without a restart.
function placeBg(place, dir) {
  if (!place) return "";
  dir = dir || BG_DIR;
  const file = (name) => [".webp", ".png"].map((ext) => name + ext).filter((f) => fs.existsSync(path.join(dir, f)))[0];
  const own = file(place);
  if (own) return "assets/bg/" + own;
  const alt = (DH.QUEST_DAYS.placeFallback || {})[place];
  const sub = alt && file(alt);
  return sub ? "assets/bg/" + sub : "";
}

function questFightFactor(room) {
  const s = room.settings;
  const row = s.opts && s.opts.cards ? QUEST_FIGHT_HP.cards : QUEST_FIGHT_HP.plain;
  return s.pace === "untimed" ? row.untimed : row.timed;
}

// A student's accuracy (owner 2026-12-09): a question they were here for but did not answer counts as 0%,
// so skipping is not better than trying. p.log holds one entry per question they were here for.
function accuracy(p) {
  const seen = Math.max(p.answered || 0, (p.log || []).length);
  return seen ? (p.accSum || 0) / seen : 0;
}

// One student's work done on a work scene: proportional to accuracy (partial answers do part of the job).
// The question numbers (as the student saw them) where one mistake code happened, in order, no repeats.
function mistakeQNums(log, code) {
  const out = [];
  (log || []).forEach((e, i) => {
    const n = e.qNum || e.n || (i + 1);
    if ((e.codes || []).indexOf(code) >= 0 && out.indexOf(n) < 0) out.push(n);
  });
  return out;
}

function workPoints(m, a) {
  if (!(a.res.acc > 0)) return 0;
  return Math.round(m.baseDmg * a.res.acc);
}

// Quest days: one scene of one day. The quest's zone sets the background and the damage scale.
function initStep(room) {
  const g = room.game;
  const step = g.steps[g.stepIdx];
  const qd = DH.QuestDays.quest(step.questId);
  const zone = zoneOf(step.bg);
  // `cont`: the same monster keeps fighting from the scene before (HP, phase and question count carry over)
  const prev = g.monster;
  if (step.cont && prev && !prev.work && (g.noHp || prev.hp > 0)) {
    g.sceneBase = g.qInStage;
    const bg = placeBg(step.place) || zone.bg;
    prev.bg = bg;
    if (!step.boss) prev.subtitle = step.line;
    return;
  }
  g.sceneBase = 0;
  const count = chainCount(g);
  const maxHp = step.kind === "work"
    ? Math.round(count * zone.baseDmg * WORK_NEED * g.n)
    : Math.round(count * zone.baseDmg * questFightFactor(room) * fightTune(room, step.questId) * (count > step.qids.length ? CHAIN_HP : 1) * g.n);
  const base = { hp: maxHp, maxHp, phase: 1, count, baseDmg: zone.baseDmg, stage: zone.stage, bg: placeBg(step.place) || zone.bg };
  g.stageIdx = zone.stage - 1;              // tactics scale their hits by the zone
  if (step.kind === "work") {
    const firstQ = edited(room, DH.QUESTIONS.filter((q) => q.id === step.qids[0])[0]);
    g.monster = Object.assign({ id: "task", work: true, ob: step.ob, name: qd.title, subtitle: qd.icon + " " + step.line, sprite: "", isBoss: false,
      hang: DH.hangOf(firstQ), slope: DH.slopeOf(firstQ) }, base);
  } else {
    const mon = zoneOf(step.mon);
    g.monster = Object.assign({
      id: mon.monsterId, name: step.name || mon.name, subtitle: step.boss ? mon.subtitle : step.line, sprite: mon.sprite,
      mini: !step.boss, look: step.look || null, isBoss: !!step.boss, chain: count > step.qids.length
    }, base);
  }
  g.qInStage = 0;
  if (g.tactics) T.newStage(room);
}

// Questions this monster faces: its scene plus every following `cont` scene of the same day.
function chainCount(g) {
  const st = g.steps[g.stepIdx];
  let n = st.qids.length;
  for (let j = g.stepIdx + 1; j < g.steps.length && g.steps[j].cont && g.steps[j].day === st.day; j++) n += g.steps[j].qids.length;
  return n;
}
// Quest days: the scene's questions are used up (a `cont` chain counts questions across its scenes).
function sceneOver(g) { return g.qInStage >= (g.sceneBase || 0) + g.steps[g.stepIdx].qids.length; }
// The next scene continues this fight.
function nextIsCont(g) {
  const st = g.steps[g.stepIdx], nx = g.steps[g.stepIdx + 1];
  return !!(nx && nx.cont && nx.day === st.day && g.monster && !g.monster.work);
}

function bossPhase(m) {
  const r = m.hp / Math.max(1, m.maxHp);
  return r > 0.66 ? 1 : (r > 0.33 ? 2 : 3);
}

// ---------------------------------------------------------------- flow
function clearTimers(room) {
  const g = room.game;
  if (!g) return;
  clearTimeout(g.timer);
  g.botTimers.forEach(clearTimeout);
  g.botTimers = [];
}

function setPhase(room, phase, autoMs, next) {
  const g = room.game;
  clearTimers(room);
  room.phase = phase;
  g.phaseAt = now();
  g.autoAt = autoMs ? now() + autoMs : 0;
  if (autoMs) g.timer = setTimeout(next, autoMs);
  room.broadcastGame();
}

function start(room) {
  room.game = newGame(room);
  if (room.settings.mode === "self") return S.start(room);
  if (room.game.quest) { initStep(room); return setPhase(room, "DAY_START"); }
  initStage(room);
  setPhase(room, "INTRO", INTRO_MS, () => encounter(room));
}

function encounter(room) {
  setPhase(room, "ENCOUNTER");
}

// A quest's own wording of a shared question: only the story fields, never the physics.
function pickText(o) {
  const out = {};
  ["t", "win", "lose"].forEach((k) => { if (typeof o[k] === "string" && o[k]) out[k] = o[k]; });
  return out;
}

function startQuestion(room) {
  const g = room.game;
  if (g.quest) {
    // quest days: the scene's own questions, in the author's order
    const step = g.steps[g.stepIdx];
    const qid = step.qids[g.qInStage - (g.sceneBase || 0)];
    const base = edited(room, DH.QUESTIONS.filter((q) => q.id === qid)[0]);
    // a quest may retell a shared question to fit its own story (same physics, only the wording)
    const own = step.texts && step.texts[qid];
    g.q = base && own ? Object.assign({}, base, typeof own === "string" ? { t: own } : pickText(own)) : base;
    g.focus = null;
  } else {
    const st = DH.STAGES[g.stageIdx];
    const all = packQuestions(room);
    let pool = all.filter((q) => q.stage === st.stage);
    if (!pool.length) {
      // pack has nothing for this stage: take the nearest stage it does have
      const stages = [...new Set(all.map((q) => q.stage))].sort((a, b) => Math.abs(a - st.stage) - Math.abs(b - st.stage));
      pool = all.filter((q) => q.stage === stages[0]);
    }
    const nextQ = g.qInStage + 1;
    const sweepNext = T.isSweep(nextQ, g.monster && g.monster.count);
    const tier = nextQ === 1 ? 1 : (sweepNext ? 3 : null);
    const picked = DH.Adaptive.pick(pool, g.usedQids, g.classMistakes, { tier });
    g.q = picked.q;
    g.focus = picked.focusCode;
  }
  g.usedQids.push(g.q.id);
  g.qInStage++;
  g.qNum++;
  g.answers = new Map();
  g.tries = new Map();
  g.firstRes = new Map();
  g.firstPlace = new Map();
  g.afterBoard = null;
  g.boardKind = null;
  room.players.forEach((p) => { p.workRetry = null; });
  if (g.tactics) {
    room.players.forEach((p) => { if (p.ready) T.resetTurn(p); });
    g.intent = g.monster.work ? null : T.rollIntent(g, room);   // no monster, no monster move
  }
  const mult = PACE[room.settings.pace];
  g.timeTotal = mult ? Math.round((g.q.tm || 25) * mult) : 0;
  if (g.tactics && g.intent === "haste" && g.timeTotal) g.timeTotal = Math.max(8, Math.round(g.timeTotal * 0.7));
  g.qStartAt = now();
  g.endsAt = g.timeTotal ? g.qStartAt + g.timeTotal * 1000 : 0;
  setPhase(room, "QUESTION", g.timeTotal ? g.timeTotal * 1000 + 600 : 0, () => reveal(room));
  scheduleBots(room);
}

function answer(room, p, msg) {
  const g = room.game;
  if (g && g.self) return S.answer(room, p, msg);
  if (room.phase !== "QUESTION" || !g || msg.qn !== g.qNum || g.answers.has(p.id)) return;
  const place = cleanPlace(msg.place);
  const t = now();
  const res = DH.Grading.gradeAnswer(g.q, place);
  if (g.tactics && !g.monster.work && T.wantsRetry(g, p, res)) {
    if (p.sock) p.sock.sendJson(playerView(room, p));
    return;
  }
  const remRatio = g.timeTotal ? Math.max(0, Math.min(1, (g.endsAt - t) / (g.timeTotal * 1000))) : 0.4;
  const meta = cleanMeta(msg);
  g.answers.set(p.id, {
    place, at: t, secs: (t - g.qStartAt) / 1000, res, remRatio, edits: meta.edits, firstMs: meta.firstMs,
    tries: 0, first: p.scFirst || null, firstPlace: null
  });
  p.scFirst = null;
  if (p.sock) p.sock.sendJson({ t: "answered", qn: g.qNum });
  room.pushProgress();
  revealIfAllIn(room);
}

// Everyone who is here has answered: no need to wait for the clock.
function revealIfAllIn(room) {
  const g = room.game;
  if (!g || g.self || room.phase !== "QUESTION") return;
  const waiting = [...room.players.values()].filter((x) => x.ready && (x.bot || x.sock) && !g.answers.has(x.id));
  const qn = g.qNum;
  if (!waiting.length) setTimeout(() => { if (room.game === g && room.phase === "QUESTION" && g.qNum === qn) reveal(room); }, 600);
}

// The teacher removed a student mid-game: the others may now all be in (class game) or all done (self-paced).
function playerRemoved(room) {
  const g = room.game;
  if (!g) return;
  if (g.self) { if (room.phase === "SELF") S.checkAllDone(room); return; }
  revealIfAllIn(room);
  room.pushProgress();
}

function scoreAnswer(g, p, a) {
  const m = g.monster;
  const full = a.res.acc >= 0.999;
  const prevStreak = p.streak || 0;
  if (full) p.streak = prevStreak + 1; else p.streak = 0;
  a.streakBroken = prevStreak >= 2 && p.streak === 0 ? prevStreak : 0;
  a.crit = false;
  if (!(a.res.acc > 0)) return 0;
  const maxSpd = p.job === "archer" ? 0.6 : 0.5;
  const sSpeed = 1 + maxSpd * a.remRatio;
  const mStreak = DH.Combat.streakMult(p.streak);
  const mClass = (p.job === "warrior" && p.streak >= 3) ? 1.15 : 1;
  let dmg = Math.round(m.baseDmg * a.res.acc * sSpeed * mStreak * mClass);
  const timed = (g.timeTotal || 0) > 0;
  if (DH.Combat.isCrit(a.res.acc, a.remRatio, timed)) {
    dmg = Math.round(dmg * DH.Combat.CRIT_MULT);
    a.crit = true;
  }
  return dmg;
}

// Bucket every placed arrow so the teacher can see where the class put each force (feature 1).
function classArrows(g) {
  const views = {};
  g.answers.forEach((a) => {
    Object.keys(a.place).forEach((v) => {
      const bucket = views[v] = views[v] || {};
      Object.keys(a.place[v]).forEach((k) => {
        const angs = Array.isArray(a.place[v][k]) ? a.place[v][k] : [a.place[v][k]];
        angs.forEach((ang) => {
          const key = k + "|" + (Math.round(ang / 5) * 5) % 360;
          bucket[key] = (bucket[key] || 0) + 1;
        });
      });
    });
  });
  const out = {};
  Object.keys(views).forEach((v) => {
    out[v] = Object.keys(views[v]).map((key) => {
      const i = key.lastIndexOf("|");
      return { force: key.slice(0, i), angle: Number(key.slice(i + 1)), count: views[v][key] };
    }).sort((a, b) => b.count - a.count).slice(0, 30);
  });
  return out;
}

// Anonymized wrong-answer samples so the teacher can inspect real class mistakes on Reveal.
function wrongSamples(g) {
  const map = new Map();
  g.answers.forEach((a) => {
    const r0 = a.first || a.res;
    if (!r0 || r0.acc >= 0.999) return;
    const pl = a.firstPlace || a.place || {};
    const key = JSON.stringify(pl);
    if (!map.has(key)) {
      const labels = (r0.codes || []).slice(0, 2).map((c) => (DH.MISTAKE_META[c] || {}).label || c);
      map.set(key, { place: clone(pl), count: 0, labels });
    }
    map.get(key).count++;
  });
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 8);
}

// Per-expected-force accuracy breakdown for the teacher's end-of-game dashboard.
function expectedForcesList(q) {
  const multi = !Array.isArray(q.ex);
  const views = multi ? ["A", "B"] : ["all"];
  const out = [];
  views.forEach((v) => {
    const list = Array.isArray(q.ex) ? q.ex : ((q.ex && q.ex[v]) || []);
    const seen = {};
    list.forEach((pair) => {
      const fk = pair[0];
      const ea = Array.isArray(pair[1]) ? pair[1][0] : pair[1];
      seen[fk] = (seen[fk] || 0) + 1;
      const baseLabel = (q.lb && q.lb[fk]) || fk;
      const label = (multi ? (v + ": ") : "") + baseLabel + (seen[fk] > 1 ? " (" + seen[fk] + ")" : "");
      out.push({ view: v, force: fk, angle: ea, label });
    });
  });
  return out;
}

function matchExpectedForces(q, place) {
  const multi = !Array.isArray(q.ex);
  const views = multi ? ["A", "B"] : ["all"];
  const results = [];
  views.forEach((v) => {
    const list = Array.isArray(q.ex) ? q.ex : ((q.ex && q.ex[v]) || []);
    const p0 = (place && place[v]) || {};
    const avail = {};
    Object.keys(p0).forEach((k) => { avail[k] = Array.isArray(p0[k]) ? p0[k].slice() : [p0[k]]; });
    list.forEach((pair) => {
      const fk = pair[0];
      const ea = Array.isArray(pair[1]) ? pair[1][0] : pair[1];
      const arr = avail[fk] || [];
      let hit = false;
      for (let i = 0; i < arr.length; i++) {
        if (DH.Grading.okAng(arr[i], ea)) { arr.splice(i, 1); hit = true; break; }
      }
      avail[fk] = arr;
      results.push(hit);
    });
  });
  return results;
}

function forceStatsForRound(q, answers, totalStudents) {
  const defs = expectedForcesList(q);
  const counts = defs.map(() => 0);
  answers.forEach((a) => {
    const pl = a.firstPlace || a.place || {};
    const hits = matchExpectedForces(q, pl);
    hits.forEach((ok, i) => { if (ok) counts[i]++; });
  });
  const denom = Math.max(0, totalStudents != null ? totalStudents : answers.size);
  return defs.map((d, i) => ({
    view: d.view, force: d.force, angle: d.angle, label: d.label, ok: counts[i], total: denom
  }));
}

function qSnap(q) {
  if (!q) return null;
  const out = clone(q);
  delete out.win;
  delete out.lose;
  return out;
}

function reveal(room) {
  const g = room.game;
  if (room.phase !== "QUESTION") return;
  const m = g.monster;
  const ready = [...room.players.values()].filter((p) => p.ready);
  let total = 0, full = 0, part = 0, wrong = 0, crits = 0, accSum = 0;
  const codeCount = {};
  // with tactics, cards / intent / hearts / class shield decide each answer's damage first
  const prevStreaks = new Map(ready.map((p) => [p.id, p.streak || 0]));
  const tac = g.tactics ? T.resolveRound(room, ready) : null;
  ready.forEach((p) => {
    const a = g.answers.get(p.id);
    p.lastDmg = 0;
    p.lastPt = 0;
    p.lastRes = null;
    p.lastStreakBroken = 0;
    if (!a) {
      if (!tac) {
        const prev = prevStreaks.get(p.id) || 0;
        p.streak = 0;
        p.lastStreakBroken = prev >= 2 ? prev : 0;
      } else {
        p.lastStreakBroken = (p.tac && p.tac.streakBroken) || 0;
      }
      return;
    }
    a.dmg = tac ? a.dmg + (a.meteor || 0) : scoreAnswer(g, p, a);
    if (m.work) { a.dmg = workPoints(m, a); a.crit = false; a.meteor = 0; }
    p.lastStreakBroken = tac ? ((p.tac && p.tac.streakBroken) || 0) : (a.streakBroken || 0);
  });
  ready.forEach((p) => {
    const a = g.answers.get(p.id);
    if (!a) {
      if (p.bot || p.sock) {
        p.log = p.log || [];
        p.log.push({ n: p.log.length + 1, qNum: g.qNum, qid: g.q.id, stage: m.stage, topic: g.q.topic || "general", codes: [], acc: 0, ok: false, full: false, crit: false, ms: (g.timeTotal || 0) * 1000, firstMs: null, edits: 0, place: null });
      }
      return;
    }
    const dmg = a.dmg;
    // mastery and class stats use the first try (a work scene may retry); damage uses the final answer
    const r0 = a.first || a.res;
    // pt (the leaderboard) is the same rule for every job and card: first try, time left, streak (DH.Combat.points)
    a.pt = DH.Combat.points(r0.acc, a.remRatio, p.streak);
    p.lastDmg = dmg;
    p.lastPt = a.pt;
    p.lastRes = a;
    p.score += a.pt;
    p.answered++;
    p.accSum += r0.acc;
    if (r0.acc >= 0.999) { p.correct++; full++; } else if (r0.acc >= 0.5) part++; else wrong++;
    if (a.crit) { p.crits = (p.crits || 0) + 1; crits++; }
    accSum += r0.acc;
    total += dmg;
    r0.codes.forEach((c) => {
      p.mistakes[c] = (p.mistakes[c] || 0) + 1;
      g.classMistakes[c] = (g.classMistakes[c] || 0) + 1;
      codeCount[c] = (codeCount[c] || 0) + 1;
    });
    const ts = g.topicStats[g.q.topic] = g.topicStats[g.q.topic] || { ok: 0, total: 0 };
    ts.total++;
    if (r0.acc >= 0.999) ts.ok++;
    p.log = p.log || [];
    p.log.push({
      n: p.log.length + 1,
      qNum: g.qNum,
      qid: g.q.id,
      stage: m.stage,
      topic: g.q.topic || "general",
      codes: r0.codes.slice(),
      acc: r0.acc,
      ok: r0.acc >= 0.5,
      full: r0.acc >= 0.999,
      tries: a.tries || 0,
      crit: !!a.crit,
      ms: Math.max(0, Math.round((a.secs || 0) * 1000)),
      firstMs: a.firstMs != null ? a.firstMs : null,
      edits: a.edits || 0,
      place: clone(a.firstPlace || a.place || {})
    });
  });
  const n = g.answers.size;
  const noAnswer = ready.length - n;
  const forces = forceStatsForRound(g.q, g.answers, ready.length);
  g.reveal = {
    answered: n, players: ready.length, full, part, wrong, noAnswer, crits,
    avgAcc: n ? accSum / n : 0, damage: total,
    mistakes: Object.keys(codeCount).sort((a, b) => codeCount[b] - codeCount[a]).slice(0, 3).map((c) => ({
      code: c, count: codeCount[c], label: (DH.MISTAKE_META[c] || {}).label || c, tip: (DH.MISTAKE_META[c] || {}).tip || ""
    })),
    arrows: classArrows(g),
    wrongSamples: wrongSamples(g),
    forces,
    tactics: tac
  };
  g.history.push({
    qNum: g.qNum, id: g.q.id, t: g.q.t, tg: g.q.tg, topic: g.q.topic, stage: m.stage,
    full, part, wrong, noAnswer: ready.length - n, players: ready.length, avgAcc: g.reveal.avgAcc,
    forces, q: qSnap(g.q)
  });
  g.battle = buildBattle(room, Math.max(0, total), tac);
  setPhase(room, "REVEAL", room.settings.opts.autoNext ? REVEAL_AUTO_MS : 0, () => battle(room));
}

// Who walks up to the monster: only the heroes a fight needs (FIGHTERS). The fastest full-marks answers
// first, then the biggest other hits; a seat nobody earned goes to a wrong answer (the monster hits back).
function buildBattle(room, total, tac) {
  const g = room.game;
  const rows = [];
  g.answers.forEach((a, id) => { const p = room.players.get(id); if (p) rows.push({ p, a }); });
  const fast = rows.filter((r) => r.a.res.acc >= 0.999).sort((x, y) => x.a.at - y.a.at);
  const hitters = fast.slice(0, FIGHTERS);
  const used = new Set(hitters.map((r) => r.p.id));
  const extra = rows.filter((r) => !used.has(r.p.id) && r.a.dmg > 0).sort((x, y) => y.a.dmg - x.a.dmg || x.a.at - y.a.at);
  while (hitters.length < FIGHTERS && extra.length) {
    const nxt = extra.shift();
    hitters.push(nxt);
    used.add(nxt.p.id);
  }
  const wrongs = rows.filter((r) => !used.has(r.p.id) && r.a.dmg <= 0);
  for (let i = wrongs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [wrongs[i], wrongs[j]] = [wrongs[j], wrongs[i]]; }
  const missers = wrongs.slice(0, FIGHTERS - hitters.length);
  const hide = room.settings.opts.hideWrong;
  const card = (r, hit) => {
    return {
      id: r.p.id, name: hit || !hide ? r.p.name : "???", job: r.p.job, look: r.p.look,
      hit, dmg: r.a.dmg || 0, pt: r.a.pt || 0, crit: !!r.a.crit, streak: r.p.streak || 0, streakBroken: r.p.lastStreakBroken || 0,
      secs: Math.round(r.a.secs * 10) / 10, acc: r.a.res.acc,
      card: r.p.tac ? r.p.tac.card : null, ult: r.p.tac ? r.p.tac.ult : null, meteor: r.a.meteor || 0
    };
  };
  const out = {
    attackers: hitters.map((r) => card(r, true)).concat(missers.map((r) => card(r, false))), total,
    effect: tac ? tac.effect : null, intent: room.game.intent,
    ults: tac && !g.monster.work ? tac.ults : [], meteor: tac && !g.monster.work ? tac.meteor : 0   // no ultimates on a work target
  };
  if (g.monster.work) {
    // a work target: the fastest full-marks answers do the job, one per spot the question's forces call for
    const spots = DH.QuestDays.crewFor(g.q);
    out.crew = fast.slice(0, spots.length).map((r, i) => Object.assign({
      id: r.p.id, name: r.p.name, job: r.p.job, look: r.p.look, dmg: r.a.dmg || 0, pt: r.a.pt || 0, secs: Math.round(r.a.secs * 10) / 10
    }, spots[i]));
  }
  return out;
}

function battle(room) {
  const g = room.game;
  if (room.phase !== "REVEAL") return;
  const m = g.monster;
  const hpBefore = m.hp;
  if (g.noHp) {
    // No-HP mode: monsters take no HP damage and stay in phase 1; students compete for pt only.
    g.battle.hpBefore = hpBefore;
    g.battle.hpAfterHit = hpBefore;
    g.battle.healed = 0;
    if (m.isBoss) { m.phase = 1; g.battle.phaseUp = 0; }
  } else {
    const before = m.isBoss ? bossPhase(m) : 1;
    const hpAfterHit = Math.max(0, m.hp - g.battle.total);
    m.hp = hpAfterHit;
    // the monster's own move: charge / regen heal it if it is still standing
    const eff = g.battle.effect;
    if (eff && eff.type === "heal" && m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + eff.amount);
    g.battle.hpBefore = hpBefore;
    g.battle.hpAfterHit = hpAfterHit;
    g.battle.healed = m.hp - hpAfterHit;
    if (m.isBoss) {
      m.phase = bossPhase(m);
      g.battle.phaseUp = m.phase > before && m.hp > 0 ? m.phase : 0;
    }
  }
  rank(room);
  setPhase(room, "BATTLE", BATTLE_MS, () => afterBattle(room));
}

function afterBattle(room) {
  const g = room.game;
  const m = g.monster;
  if (g.quest) return afterScene(room);
  if (g.noHp) {
    if (g.qInStage < m.count) return setPhase(room, "BOARD");
    if (m.isBoss) { g.result = "win"; return setPhase(room, "VICTORY"); }
    if (g.tactics) { T.offerDrafts(room); botsPickDrafts(room); }
    return setPhase(room, "MON_DEFEAT");
  }
  if (m.hp <= 0) {
    if (m.isBoss) { g.result = "win"; return setPhase(room, "VICTORY"); }
    if (g.tactics) {
      T.stageClearHeal(room);
      T.offerDrafts(room);
      botsPickDrafts(room);
    }
    return setPhase(room, "MON_DEFEAT");
  }
  if (g.qInStage >= m.count) {
    if (m.isBoss) { g.result = "lose"; return setPhase(room, "DEFEAT"); }
    g.bossBonusHp += m.hp;
    return setPhase(room, "MON_ESCAPE");
  }
  setPhase(room, "BOARD");
}

// Quest days: a scene ends when its target is done or its questions are used up. Never an escape or a defeat.
// Show the pt leaderboard after each finished question/scene (and after each quest before the next day).
function afterScene(room) {
  const g = room.game;
  const m = g.monster;
  if (g.noHp) {
    if (!sceneOver(g)) {
      g.afterBoard = null;
      g.boardKind = "question";
      return setPhase(room, "BOARD");
    }
    g.sceneResults[g.stepIdx] = "done";
    if (nextIsCont(g)) { g.afterBoard = "NEXT_SCENE"; g.boardKind = "question"; return setPhase(room, "BOARD"); }
    if (!m.work) {
      if (g.tactics) { T.offerDrafts(room); botsPickDrafts(room); }
      return setPhase(room, "MON_DEFEAT");
    }
    g.afterBoard = lastOfDay(g) ? "DAY_END" : "SCENE_DONE";
    g.boardKind = lastOfDay(g) ? "quest" : "question";
    return setPhase(room, "BOARD");
  }
  if (m.hp > 0 && !sceneOver(g)) {
    g.afterBoard = null;
    g.boardKind = "question";
    return setPhase(room, "BOARD");
  }
  // the fight goes on in the next scene: this scene's part is done
  if (m.hp > 0 && nextIsCont(g)) {
    g.sceneResults[g.stepIdx] = "done";
    g.afterBoard = "NEXT_SCENE";
    g.boardKind = "question";
    return setPhase(room, "BOARD");
  }
  g.sceneResults[g.stepIdx] = m.hp <= 0 ? "done" : "partial";
  if (m.hp <= 0 && !m.work) {
    // hearts don't heal by themselves in quest days (no stage-clear heal): only cards do
    if (g.tactics) { T.offerDrafts(room); botsPickDrafts(room); }
    return setPhase(room, "MON_DEFEAT");
  }
  g.afterBoard = lastOfDay(g) ? "DAY_END" : "SCENE_DONE";
  g.boardKind = lastOfDay(g) ? "quest" : "question";
  return setPhase(room, "BOARD");
}

function lastOfDay(g) { const st = g.steps[g.stepIdx]; return st.sceneIdx === st.sceneTotal - 1; }

function endDay(room) {
  const g = room.game;
  if (g.tactics) T.closeDrafts(room);
  const day = g.steps[g.stepIdx].day;
  g.dayResult = g.steps.every((st, i) => st.day !== day || g.sceneResults[i] === "done") ? "win" : "partial";
  setPhase(room, "DAY_END");
}

function nextStep(room, phase) {
  const g = room.game;
  if (g.tactics) T.closeDrafts(room);
  g.stepIdx++;
  g.sceneResult = null;
  g.dayResult = null;
  initStep(room);
  if (phase === "DAY_START") setPhase(room, "DAY_START");
  else encounter(room);
}

function nextStage(room) {
  const g = room.game;
  if (g.tactics) T.closeDrafts(room);
  g.stageIdx++;
  initStage(room);
  encounter(room);
}

function rank(room) {
  const list = [...room.players.values()].filter((p) => p.ready);
  list.forEach((p) => { p.prevRank = p.rank || 0; });
  list.sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name));
  list.forEach((p, i) => { p.rank = i + 1; });
  return list;
}

// Teacher's "next" button: what it does depends on where we are.
function next(room) {
  const ph = room.phase;
  if (ph === "SELF") return S.endNow(room);
  const g = room.game;
  if (g && g.quest) {
    if (ph === "DAY_START") return encounter(room);
    if (ph === "BOARD") {
      const after = g.afterBoard;
      g.afterBoard = null;
      g.boardKind = null;
      if (after === "SCENE_DONE") { g.sceneResult = g.sceneResults[g.stepIdx]; return setPhase(room, "SCENE_DONE"); }
      if (after === "DAY_END") return endDay(room);
      if (after === "DAY_START") return nextStep(room, "DAY_START");
      if (after === "NEXT_SCENE") return nextStep(room);
      return startQuestion(room);
    }
    if (ph === "MON_DEFEAT") {
      // a `cont` chain whose monster fell early: its later scenes are over too
      while (nextIsCont(g)) { g.stepIdx++; g.sceneResults[g.stepIdx] = "done"; }
      return lastOfDay(g) ? endDay(room) : nextStep(room);
    }
    if (ph === "SCENE_DONE") return nextStep(room);
    if (ph === "DAY_END") {
      if (g.stepIdx + 1 < g.steps.length) {
        // After a quest finished via MON_DEFEAT -> DAY_END, show the post-quest pt leaderboard before the next day
        if (g.monster && !g.monster.work) {
          g.afterBoard = "DAY_START";
          g.boardKind = "quest";
          return setPhase(room, "BOARD");
        }
        return nextStep(room, "DAY_START");
      }
      g.result = "days";
      rank(room);
      return setPhase(room, "FINAL");
    }
  }
  if (ph === "INTRO") return encounter(room);
  if (ph === "ENCOUNTER" || ph === "BOARD") return startQuestion(room);
  if (ph === "QUESTION") return reveal(room);
  if (ph === "REVEAL") return battle(room);
  if (ph === "BATTLE") return afterBattle(room);
  if (ph === "MON_DEFEAT" || ph === "MON_ESCAPE") return nextStage(room);
  if (ph === "VICTORY" || ph === "DEFEAT") { rank(room); return setPhase(room, "FINAL"); }
  if (ph === "FINAL") return setPhase(room, "SUMMARY");
}

// Teacher's "end game" button (owner 2026-12-09): stop where the class is and go to the podium + summary.
// A question that is still open is not revealed, so it counts for no one. Self-paced has its own end.
function endEarly(room) {
  const g = room.game, ph = room.phase;
  if (!g || ph === "FINAL" || ph === "SUMMARY") return;
  if (ph === "SELF") return S.endNow(room);
  if (g.tactics) T.closeDrafts(room);
  g.result = "stopped";
  rank(room);
  setPhase(room, "FINAL");
}

function stop(room) {
  clearTimers(room);
  room.players.forEach((p) => { if (p.run) { clearTimeout(p.run.timer); p.run = null; } });
  room.game = null;
}

// ---------------------------------------------------------------- test bots
function botPlace(q, skill) {
  const ex = q.ex;
  const mk = (list) => {
    const o = {};
    // the same force can appear twice (two contact forces P): those become a list of angles
    list.forEach((e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); });
    return o;
  };
  const place = Array.isArray(ex) ? { all: mk(ex) } : Object.keys(ex).reduce((o, v) => { o[v] = mk(ex[v]); return o; }, {});
  if (Math.random() < skill) return place;
  // a typical slip: drop a force, or point one the wrong way
  Object.keys(place).forEach((v) => {
    const keys = Object.keys(place[v]);
    if (!keys.length) return;
    const k = pick(keys);
    if (Math.random() < 0.5) delete place[v][k];
    else place[v][k] = ([].concat(place[v][k])[0] + 90) % 360;
  });
  return place;
}

function scheduleBots(room) {
  const g = room.game;
  const limit = g.timeTotal ? g.timeTotal * 1000 : 20000;
  room.players.forEach((p) => {
    if (!p.bot || !p.ready) return;
    p.skill = p.skill || 0.35 + Math.random() * 0.6;
    const qn = g.qNum;
    const delay = (0.15 + Math.random() * 0.7) * limit * (room.botSpeed || 1);
    g.botTimers.push(setTimeout(() => {
      if (room.phase !== "QUESTION" || g.qNum !== qn) return;
      if (g.tactics) T.botTurn(room, p);
      answer(room, p, { qn, place: botPlace(g.q, p.skill) });
    }, delay));
  });
}

function botsPickDrafts(room) {
  room.players.forEach((p) => {
    if (p.bot && p.draft) setTimeout(() => { if (p.draft) { T.pickDraft(room, p, p.draft[0]); room.pushDraft(); } }, 600 + Math.random() * 2500);
  });
}

// The phone's own "next" button (self-paced mode only; in the class game the teacher drives).
function playerNext(room, p) {
  if (room.game && room.game.self) S.next(room, p);
}

// A student left: in self-paced mode they no longer hold up the ending.
function playerLeft(room) {
  if (room.game && room.game.self && room.phase === "SELF") S.checkAllDone(room);
}

// Phone actions with tactics: play a card, fire the ultimate, take a reward card.
function act(room, p, msg) {
  const g = room.game;
  if (!g || !g.tactics || !p.ready) return;
  let changed = false;
  if (msg.t === "card") changed = T.useCard(room, p, msg);
  else if (msg.t === "ult") changed = T.useUltimate(room, p, msg);
  else if (msg.t === "draft") { changed = T.pickDraft(room, p, String(msg.cid)); if (changed && !g.self) room.pushDraft(); }
  if (changed && p.sock) p.sock.sendJson(playerView(room, p));
}

// ---------------------------------------------------------------- views
function monsterView(m) {
  if (!m) return m;
  const v = { id: m.id, stage: m.stage, name: m.name, subtitle: m.subtitle, bg: m.bg, sprite: m.sprite, hp: m.hp, maxHp: m.maxHp, isBoss: m.isBoss, phase: m.phase, count: m.count, baseDmg: m.baseDmg };
  if (m.work) { v.work = true; v.ob = m.ob; v.hang = m.hang || null; v.slope = m.slope || null; }   // quest days: an object to work on (clients draw DH.PROP_SPRITES[ob], hung from m.hang ropes)
  if (m.mini) v.mini = true;
  if (m.look) v.look = m.look;
  return v;
}

// Quest days: where the class is in the day plan.
function dayView(room) {
  const g = room.game;
  const st = g.steps[g.stepIdx];
  const qd = DH.QuestDays.quest(st.questId);
  const v = {
    n: st.day, of: g.steps[g.steps.length - 1].day, no: g.dayStart + st.day - 1,
    quest: { id: qd.id, icon: qd.icon, title: qd.title, who: qd.who, open: qd.open, win: qd.win, fail: qd.fail },
    scene: { idx: st.sceneIdx, total: st.sceneTotal, kind: st.kind, line: st.line, cont: !!st.cont }
  };
  if (room.phase === "DAY_END") v.result = g.dayResult;
  return v;
}

// Current standings without re-ranking (rank() runs once per battle so the up/down arrows survive).
function standings(room) {
  return [...room.players.values()].filter((p) => p.ready).sort((a, b) => (a.rank || 999) - (b.rank || 999));
}

function leaderboard(room, n) {
  return standings(room).slice(0, n).map((p) => ({
    id: p.id, name: p.name, job: p.job, look: p.look, score: p.score, rank: p.rank, move: p.prevRank ? p.prevRank - p.rank : 0,
    lastDmg: p.lastDmg, lastPt: p.lastPt || 0, correct: p.correct, answered: p.answered,
    streak: p.streak || 0,
    streakBroken: (p.lastStreakBroken || 0) >= 3 ? p.lastStreakBroken : 0
  }));
}

// Teacher screen: everything about the class, plus the answer key once it is time to show it.
function hostView(room) {
  if (room.phase === "SELF") return S.hostView(room);
  const g = room.game;
  const ph = room.phase;
  const v = {
    t: "game", phase: ph, now: now(), autoAt: g.autoAt, stageIdx: g.stageIdx, stages: DH.STAGES.length,
    gameId: g.id, qNum: g.qNum, qTotal: g.qTotal, qInStage: g.qInStage, monster: monsterView(g.monster), bossBonusHp: g.bossBonusHp,
    players: [...room.players.values()].filter((p) => p.ready).length,
    // who stands on the battlefield between battles: only as many as the scene needs. A fight: the top
    // FIGHTERS of the class. A work scene: nobody yet (the crew walks in when the job is done).
    party: g.monster && g.monster.work ? [] : standings(room).slice(0, FIGHTERS).map((p) => (
      { id: p.id, name: p.name, job: p.job, look: p.look, streak: p.streak || 0 }
    )),
    topStreaks: [...room.players.values()].filter((p) => p.ready && (p.streak || 0) >= 2)
      .sort((a, b) => (b.streak || 0) - (a.streak || 0) || b.score - a.score)
      .slice(0, 4).map((p) => ({ name: p.name, streak: p.streak }))
  };
  if (ph === "INTRO") {
    const all = [...room.players.values()].filter((p) => p.ready);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    v.walkers = all.slice(0, 5).map((p) => ({ name: p.name, job: p.job, look: p.look }));
  }
  v.tactics = g.tactics;
  v.noHp = !!g.noHp;
  v.showCounts = !!(room.settings && room.settings.opts && room.settings.opts.showCounts);
  if (g.tactics && (ph === "QUESTION" || ph === "REVEAL")) {
    v.intent = T.intentInfo(g);
  }
  if (ph === "QUESTION" || ph === "REVEAL" || ph === "BATTLE") {
    v.sweep = !g.monster.work && !g.noHp && T.isSweep(g.qInStage || 0, g.monster && g.monster.count);
  }
  if (g.tactics && ph === "MON_DEFEAT") v.drafts = T.draftProgress(room);
  if (ph === "QUESTION" || ph === "REVEAL") {
    v.q = ph === "REVEAL" ? g.q : publicQuestion(g.q);
    v.focus = g.focus ? { code: g.focus, label: (DH.MISTAKE_META[g.focus] || {}).label } : null;
    v.timeTotal = g.timeTotal;
    v.endsAt = g.endsAt;
    v.answered = g.answers.size;
  }
  if (ph === "REVEAL") v.reveal = g.reveal;
  if (ph === "BATTLE") v.battle = g.battle;
  if (ph === "BOARD" || ph === "BATTLE") v.board = leaderboard(room, 10);
  if (ph === "BOARD") {
    if (g.boardKind) v.boardKind = g.boardKind;
    if (g.afterBoard) v.boardNext = g.afterBoard;
  }
  if (ph === "FINAL" || ph === "SUMMARY") {
    v.result = g.result;
    if (g.self) { v.self = true; v.selfWins = g.selfWins; v.selfTotal = g.selfTotal; }
    v.board = leaderboard(room, 60);
  }
  if (ph === "DEFEAT") v.defeatFate = g.defeatFate;
  if (ph === "SUMMARY") v.summary = summary(room);
  if (g.quest) { v.day = dayView(room); if (ph === "SCENE_DONE") v.sceneResult = g.sceneResult; }
  return v;
}

function summary(room) {
  const g = room.game;
  const cm = g.classMistakes;
  const classCurve = DH.Mastery.rollingAccuracy(
    (g.history || []).map((q, i) => ({ n: q.qNum || (i + 1), acc: q.avgAcc || 0, ok: (q.avgAcc || 0) >= 0.5 })),
    3
  );
  const studentGrid = standings(room).map((p) => ({
    id: p.id, name: p.name, job: p.job, score: p.score,
    topics: DH.Mastery.levels(p.log || []).topics,
    telemetry: DH.Mastery.telemetrySummary(p.log || [])
  }));
  return {
    mistakes: Object.keys(cm).sort((a, b) => cm[b] - cm[a]).slice(0, 6).map((c) => ({
      code: c, count: cm[c], label: (DH.MISTAKE_META[c] || {}).label || c, tip: (DH.MISTAKE_META[c] || {}).tip || ""
    })),
    topics: Object.keys(g.topicStats).map((t) => ({ topic: t, label: DH.TOPIC_LABELS[t] || t, ok: g.topicStats[t].ok, total: g.topicStats[t].total })),
    questions: g.history,
    classCurve,
    studentGrid
  };
}

// One student's phone.
function playerView(room, p) {
  if (room.phase === "SELF" && p.run) return S.playerView(room, p);
  const g = room.game;
  const ph = room.phase;
  const v = {
    t: "game", phase: ph, now: now(), autoAt: g.autoAt, qNum: g.qNum, qTotal: g.qTotal, monster: monsterView(g.monster),
    score: p.score || 0, rank: p.rank || 0, players: [...room.players.values()].filter((x) => x.ready).length,
    streak: p.streak || 0, streakBroken: (p.lastStreakBroken || 0) >= 3 ? p.lastStreakBroken : 0, noHp: !!g.noHp
  };
  if (g.tactics) {
    v.tac = T.playerTactics(room, p);
    if (ph === "REVEAL") { v.tac.last = p.tac; v.tac.round = g.reveal && g.reveal.tactics ? { effect: g.reveal.tactics.effect } : null; }
    if (ph === "MON_DEFEAT") { v.draft = p.draft; v.draftPicked = p.draftPicked; }
  }
  if (ph === "QUESTION" || ph === "REVEAL" || ph === "BATTLE") {
    v.sweep = !g.monster.work && !g.noHp && T.isSweep(g.qInStage || 0, g.monster && g.monster.count);
  }
  if (ph === "QUESTION") {
    v.q = publicQuestion(g.q);
    v.timeTotal = g.timeTotal;
    v.endsAt = g.endsAt;
    v.answered = g.answers.has(p.id);
    v.count = g.answers.size;
    if (p.workRetry) v.retry = p.workRetry;
  }
  if (ph === "REVEAL") {
    const a = g.answers.get(p.id);
    v.q = g.q;
    v.mine = a ? {
      place: a.place, acc: a.res.acc, outcome: a.res.outcome, rows: a.res.rows, dmg: a.dmg || 0, pt: a.pt || 0,
      crit: !!a.crit, secs: Math.round(a.secs * 10) / 10, tries: a.tries || 0
    } : null;
    v.classAcc = g.reveal.avgAcc;
  }
  if (ph === "BATTLE") {
    // the phone replays this student's own blow (or the monster's counter-attack on them)
    const a = p.lastRes, t = p.tac || {};
    v.my = {
      answered: !!a, acc: a ? a.res.acc : 0, crit: !!(a && a.crit), streakBroken: p.lastStreakBroken || 0,
      protectedBy: t.protectedBy || null, lost: t.lost || 0, card: t.card || null, ult: t.ult || null, meteor: a ? a.meteor || 0 : 0
    };
    v.effect = g.battle.effect;
    v.healed = g.battle.healed;
    // work scene: if this student is in the crew, their spot and pose around the prop
    const me = (g.battle.crew || []).filter((c) => c.id === p.id)[0];
    if (me) v.crewMe = { pose: me.pose, side: me.side, flip: me.flip, ang: me.ang || 0 };
  }
  if (ph === "DEFEAT") v.defeatFate = g.defeatFate;
  if (g.quest) { v.day = dayView(room); if (ph === "SCENE_DONE") v.sceneResult = g.sceneResult; }
  if (ph === "BATTLE" || ph === "BOARD") {
    v.lastDmg = p.lastDmg || 0;
    v.lastPt = p.lastPt || 0;
    v.inBattle = ph === "BATTLE" && g.battle.attackers.some((x) => x.id === p.id);
    v.move = p.prevRank ? p.prevRank - p.rank : 0;
  }
  if (ph === "FINAL" || ph === "SUMMARY" || ph === "VICTORY" || ph === "DEFEAT") {
    v.result = g.result;
    if (g.self && p.run) { v.self = true; v.myResult = p.run.result; }
    const pLog = p.log || [];
    v.me = {
      answered: p.answered, correct: p.correct, acc: accuracy(p),
      log: pLog.map((e) => ({ n: e.n, acc: e.acc, ok: e.ok, topic: e.topic })),
      tiers: DH.Mastery.levels(pLog).topics,
      telemetry: DH.Mastery.telemetrySummary(pLog),
      mistakes: Object.keys(p.mistakes || {}).sort((a, b) => p.mistakes[b] - p.mistakes[a]).slice(0, 3).map((c) => ({
        label: (DH.MISTAKE_META[c] || {}).label || c, tip: (DH.MISTAKE_META[c] || {}).tip || "", count: p.mistakes[c],
        qs: mistakeQNums(pLog, c)
      }))
    };
    if (ph === "FINAL" || ph === "SUMMARY") {
      if (g.self) {
        v.me.questions = pLog.map((e, i) => ({
          n: e.qNum || (i + 1),
          qid: e.qid,
          t: (e.q && e.q.t) || "",
          key: e.q ? clone(e.q.ex) : null,
          q: e.q ? clone(e.q) : null,
          stage: e.stage,
          place: e.place ? clone(e.place) : null,
          codes: (e.codes || []).slice(),
          acc: e.acc || 0,
          ok: !!e.ok,
          full: e.acc >= 0.999
        }));
      } else {
        const byQNum = new Map();
        pLog.forEach((e) => { if (e.qNum != null && !byQNum.has(e.qNum)) byQNum.set(e.qNum, e); });
        v.me.questions = (g.history || []).map((h, i) => {
          const qn = h.qNum || (i + 1);
          const e = byQNum.get(qn) || null;
          const answered = !!(e && e.place);
          return {
            n: qn,
            qid: h.id,
            t: h.t,
            key: h.q ? clone(h.q.ex) : null,
            q: h.q ? clone(h.q) : null,
            stage: h.stage,
            place: answered ? clone(e.place) : null,
            codes: e ? (e.codes || []).slice() : [],
            acc: e ? (e.acc || 0) : 0,
            ok: e ? !!e.ok : false,
            full: e ? (e.acc >= 0.999) : false
          };
        });
      }
    }
  }
  return v;
}

// Results for the teacher's spreadsheet (owner 2026-12-14): one CSV, in blocks that follow the teacher's
// summary screen top to bottom, then every student's phone summary as one row per student per question.
// Each block: a title row, a header row, its rows, a blank row. Pictures (avatars, diagrams, chart lines)
// become numbers.
function csv(room) {
  const g = room.game;
  const list = standings(room);
  const s = summary(room);
  const BOM = "\uFEFF";   // Excel reads the Thai as UTF-8
  const hist = g.history || [];
  const pc = (a, b) => (b ? Math.round(100 * a / b) : 0);
  const misLabel = (c) => (DH.MISTAKE_META[c] || {}).label || c;
  const resultText = g.self ? "ต่างคนต่างทำ · ปราบมังกรได้ " + (g.selfWins || 0) + "/" + (g.selfTotal || 0) + " คน"
    : g.result === "stopped" ? "ครูจบเกมก่อนเล่นครบ"
    : g.result === "days" ? "จบวันของเควส"
    : g.result === "win" ? "ปราบมังกรสำเร็จ"
    : g.result === "lose" ? "ยังไม่ชนะมังกร" : "ยังเล่นไม่จบ";
  const blocks = [];
  const block = (title, head, rows) => blocks.push([[title], head].concat(rows, [[]]));

  block("ข้อมูลห้อง", ["หัวข้อ", "ค่า"], [
    ["ห้อง", (room.settings && room.settings.cls) || "-"],
    ["รหัสห้อง", room.code],
    ["วันที่ดาวน์โหลด", new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })],
    ["ผลเกม", resultText],
    ["จำนวนนักเรียน", list.length],
    ["จำนวนข้อ", hist.length]
  ]);

  const tierCols = DH.Mastery.TOPICS.map((tp) => "ระดับ: " + (DH.Mastery.TOPIC_SHORT[tp] || tp));
  // nothing twice (owner 2026-12-14): a class game's "out of" is the room's question count, so only
  // self-paced runs (each student their own count) get that column
  const head = ["อันดับ", "ชื่อ", "อาชีพ", "คะแนนรวม (pt)", "ถูกเต็ม", "คริติคอล", "ตอบ"].concat(g.self ? ["จากทั้งหมด"] : [],
    ["ความถูกต้องเฉลี่ย (%)", "จุดที่พลาดบ่อย"], tierCols, ["เวลาเฉลี่ย (ms)", "จำนวนแก้เฉลี่ย"]);
  const rows = list.map((p) => {
    const pLog = p.log || [];
    const lv = DH.Mastery.levels(pLog).topics;
    const tel = DH.Mastery.telemetrySummary(pLog);
    const base = [
      p.rank, p.name, (DH.JOBS[p.job] || {}).name || p.job
    ];
    base.push(
      p.score, p.correct, p.crits || 0, p.answered
    );
    if (g.self) base.push(p.run ? p.run.qNum : 0);
    base.push(
      Math.round(100 * accuracy(p)),
      Object.keys(p.mistakes || {}).sort((a, b) => p.mistakes[b] - p.mistakes[a]).slice(0, 3).map((c) =>
        misLabel(c) + " ×" + p.mistakes[c] + " (ข้อ " + mistakeQNums(pLog, c).join(", ") + ")").join("; ")
    );
    DH.Mastery.TOPICS.forEach((tp) => {
      const tm = DH.Mastery.TIER_META[lv[tp] || "unseen"] || DH.Mastery.TIER_META.unseen;
      base.push(tm.label);
    });
    base.push(tel.avgMs, tel.avgEdits);
    return base;
  });
  block("อันดับรวม", head, rows);

  block("จุดที่ห้องพลาดบ่อย", ["จุดที่พลาด", "จำนวนครั้ง", "คำแนะนำ"],
    s.mistakes.length ? s.mistakes.map((m) => [m.label, m.count, m.tip]) : [["แทบไม่มีจุดผิดซ้ำ", 0, ""]]);

  block("ถูกครบแยกตามเรื่อง", ["เรื่อง", "ถูกครบ (ครั้ง)", "ตอบทั้งหมด (ครั้ง)", "ถูกครบ (%)"],
    s.topics.map((t) => [t.label, t.ok, t.total, pc(t.ok, t.total)]));

  block("วิเคราะห์แต่ละข้อ", ["ข้อ", "โจทย์", "เรื่อง", "ผู้เล่น (คน)", "ถูกครบ (คน)", "ถูกบางส่วน (คน)", "ยังไม่ถูก (คน)", "ไม่ได้ตอบ (คน)", "ถูกครบ (%)", "ความถูกต้องเฉลี่ย (%)", "เฉลี่ย 3 ข้อล่าสุด (%)"],
    hist.map((h, i) => {
      const n = h.players || (h.full + h.part + h.wrong + h.noAnswer);
      const c = (s.classCurve || [])[i];   // the class learning curve, same order as the history
      return [h.qNum, h.t, DH.TOPIC_LABELS[h.topic] || h.topic || "", n, h.full, h.part, h.wrong, h.noAnswer, pc(h.full, n),
        Math.round(100 * (h.avgAcc || 0)), c ? Math.round(100 * c.rolling) : ""];
    }));

  const forceRows = [];
  hist.forEach((h) => (h.forces || []).forEach((f) => forceRows.push([h.qNum, f.label, f.ok, f.total, pc(f.ok, f.total)])));
  block("ความถูกต้องรายแรง", ["ข้อ", "แรง", "วางถูก (คน)", "ทั้งหมด (คน)", "วางถูก (%)"], forceRows);

  // every student's phone summary: their own questions (self-paced: the ones they met, in their order)
  const perRows = [];
  list.forEach((p) => {
    const pLog = p.log || [];
    let items;
    if (g.self) {
      items = pLog.map((e, i) => ({ n: e.qNum || (i + 1), t: (e.q && e.q.t) || "", topic: e.topic, e }));
    } else {
      const byQNum = new Map();
      pLog.forEach((e) => { if (e.qNum != null && !byQNum.has(e.qNum)) byQNum.set(e.qNum, e); });
      items = hist.map((h, i) => ({ n: h.qNum || (i + 1), t: h.t, topic: h.topic, e: byQNum.get(h.qNum || (i + 1)) || null }));
    }
    items.forEach((it) => {
      const e = it.e, sent = !!(e && e.place);
      const acc = sent ? (e.acc || 0) : 0;
      const res = !sent ? "ไม่ได้ส่งคำตอบ" : acc >= 0.999 ? "ถูกครบ" : acc > 0 ? "ถูกบางส่วน" : "ยังไม่ถูก";
      // a class game: the question number points at the per-question block; self-paced: each student
      // met their own questions in their own order, so the text and topic stay on the row
      perRows.push([p.rank, p.name, it.n].concat(g.self ? [it.t, DH.TOPIC_LABELS[it.topic] || it.topic || ""] : [], [
        res, Math.round(100 * acc),
        sent ? (e.codes || []).map(misLabel).join("; ") : "",
        sent ? Math.round((e.ms || 0) / 100) / 10 : "", sent ? (e.edits || 0) : ""
      ]));
    });
  });
  block("ผลรายคนรายข้อ", ["อันดับ", "ชื่อ", "ข้อ"].concat(g.self ? ["โจทย์", "เรื่อง"] : [],
    ["ผล", "ความถูกต้อง (%)", "จุดที่พลาด", "เวลาที่ใช้ (วินาที)", "จำนวนแก้ลูกศร"]), perRows);

  const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const lines = [];
  blocks.forEach((b) => b.forEach((r) => lines.push(r.map(q).join(","))));
  return BOM + lines.join("\r\n") + "\r\n";
}

module.exports = {
  // used by selfpaced.js
  FIGHT_TUNE, tuneKey,
  packQuestions, cleanPlace, cleanMeta, PACE, scoreAnswer, accuracy, mistakeQNums, endEarly, chainCount, CHAIN_HP, bossPhase, rank, standings, setPhase, monsterView, botPlace,
  expectedForcesList, matchExpectedForces, qSnap,
  start, next, answer, act, battle, playerNext, playerLeft, playerRemoved, stop, hostView, playerView, csv, publicQuestion, LENGTHS, HP_FACTOR, QUEST_FIGHT_HP, placeBg };
