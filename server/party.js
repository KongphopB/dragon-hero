// Classroom Party mode + Lone Wolf rules (pure logic, all balance constants at top).
// Active only when room.settings.mode === "sync" && room.settings.team === "party".
"use strict";
const { DH } = require("./shared");

// ---------------------------------------------------------------- balance constants (Party v2, docs/design/party-v2.md §3)
const PARTY_MIN = 2;
const PARTY_MAX = 5;
const PARTY_HP_PER_MEMBER = 2;
const LONE_WOLF_HP = 3;
const PRIEST_HEAL = 2;
const DOWNED_MULT = 0.5;

const SWEEP_EVERY = 3;
const STAGE_DMG = [1, 1, 1, 2, 2];
const SWEEP_PARTY_RATIO = 0.6;

const COMBO_RATE = 0.80;
const COMBO_MULT = { 2: 1.25, 3: 1.35, 4: 1.45, 5: 1.50 };

const MAGE_STREAK_NEED = 2;
const MAGE_BUFF_MULT = 1.15;

const LONE_WOLF_DMG_MULT = 1.28;
const LONE_WOLF_ULT_MULT = 1.25;
const PARTY_2_DMG_MULT = 1.05;
const PARTY_3_DMG_MULT = 1.02;

const PASS_ACC = 0.5;
const FULL_ACC = 0.999;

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

const BAD_WORDS = ["ควย", "เหี้ย", "สัส", "เย็ด", "มึง", "กู", "หี", "แตด", "fuck", "shit", "bitch", "dick"];

function hasBadWord(flat) {
  return BAD_WORDS.some((w) => (w === "หี" ? /หี(?!บ)/.test(flat) : flat.includes(w)));
}

function isActive(room) {
  return !!(room && room.settings && room.settings.mode === "sync" && room.settings.team === "party");
}

function cleanPartyName(raw) {
  const s = String(raw || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  if (!s) return { error: "ตั้งชื่อปาร์ตี้ก่อนนะ" };
  const flat = s.toLowerCase().replace(/[\s._\-*]/g, "");
  if (hasBadWord(flat)) return { error: "ชื่อนี้ใช้ไม่ได้ ลองตั้งชื่ออื่น" };
  return { name: s };
}

// ---------------------------------------------------------------- lobby party management
function initRoom(room) {
  room.parties = new Map();   // partyId -> { id, name, members: [playerId...] }
  room.nextPartyId = 1;
}

function removeMember(room, p) {
  if (!room.parties || !p || !p.partyId) { if (p) p.partyId = null; return; }
  const pt = room.parties.get(p.partyId);
  if (pt) {
    pt.members = pt.members.filter((id) => id !== p.id);
    if (!pt.members.length) room.parties.delete(pt.id);
  }
  p.partyId = null;
}

function create(room, p, rawName) {
  if (!isActive(room) || room.phase !== "LOBBY" || !p || !p.ready) return { error: "not_allowed" };
  const c = cleanPartyName(rawName);
  if (c.error) return { error: c.error };
  let name = c.name, k = 2;
  const taken = (nm) => { let hit = false; room.parties.forEach((x) => { if (x.name === nm) hit = true; }); return hit; };
  while (taken(name)) name = c.name.slice(0, 13) + " " + k++;
  removeMember(room, p);
  const id = "t" + room.nextPartyId++;
  const pt = { id, name, members: [p.id] };
  room.parties.set(id, pt);
  p.partyId = id;
  return { ok: true, party: pt };
}

function join(room, p, partyId) {
  if (!isActive(room) || room.phase !== "LOBBY" || !p || !p.ready) return { error: "not_allowed" };
  const pt = room.parties && room.parties.get(String(partyId));
  if (!pt) return { error: "ไม่พบปาร์ตี้นี้" };
  if (p.partyId === pt.id) return { ok: true, party: pt };
  if (pt.members.length >= PARTY_MAX) return { error: "ปาร์ตี้เต็มแล้ว (สูงสุด " + PARTY_MAX + " คน)" };
  removeMember(room, p);
  pt.members.push(p.id);
  p.partyId = pt.id;
  return { ok: true, party: pt };
}

function leave(room, p) {
  if (!p) return { ok: false };
  removeMember(room, p);
  return { ok: true };
}

// Teacher moves any ready player (human or bot) to a partyId, or null / "" / "wolf" for Lone Wolf.
function move(room, playerId, partyId) {
  if (!isActive(room) || room.phase !== "LOBBY") return { error: "not_allowed" };
  const p = room.players.get(String(playerId));
  if (!p || !p.ready) return { error: "no_player" };
  if (!partyId || partyId === "wolf") {
    removeMember(room, p);
    return { ok: true };
  }
  return join(room, p, partyId);
}

// Teacher creates a named party directly (useful for grouping bots or pre-forming teams).
function hostCreate(room, rawName, playerIds) {
  if (!isActive(room) || room.phase !== "LOBBY") return { error: "not_allowed" };
  const c = cleanPartyName(rawName);
  if (c.error) return { error: c.error };
  let name = c.name, k = 2;
  const taken = (nm) => { let hit = false; room.parties.forEach((x) => { if (x.name === nm) hit = true; }); return hit; };
  while (taken(name)) name = c.name.slice(0, 13) + " " + k++;
  const id = "t" + room.nextPartyId++;
  const pt = { id, name, members: [] };
  room.parties.set(id, pt);
  if (Array.isArray(playerIds)) {
    playerIds.slice(0, PARTY_MAX).forEach((pid) => {
      const p = room.players.get(String(pid));
      if (p && p.ready) { removeMember(room, p); pt.members.push(p.id); p.partyId = id; }
    });
  }
  return { ok: true, party: pt };
}

// Lobby payload for host & phones.
function lobbyView(room) {
  if (!isActive(room)) return null;
  const parties = [];
  if (room.parties) {
    room.parties.forEach((pt) => {
      const members = pt.members.map((id) => room.players.get(id)).filter((p) => p && p.ready);
      const jobs = {};
      members.forEach((p) => { jobs[p.job] = (jobs[p.job] || 0) + 1; });
      const missing = [];
      if (!jobs.knight) missing.push("knight");
      if (!jobs.priest) missing.push("priest");
      if (!jobs.mage) missing.push("mage");
      parties.push({
        id: pt.id, name: pt.name, max: PARTY_MAX,
        members: members.map((p) => ({ id: p.id, name: p.name, job: p.job, online: p.bot || !!p.sock, bot: !!p.bot })),
        missing
      });
    });
  }
  const wolves = [...room.players.values()].filter((p) => p.ready && !p.partyId)
    .map((p) => ({ id: p.id, name: p.name, job: p.job, online: p.bot || !!p.sock, bot: !!p.bot }));
  return { parties, wolves, min: PARTY_MIN, max: PARTY_MAX };
}

// ---------------------------------------------------------------- runtime game state
function setupGame(room) {
  if (!isActive(room)) return null;
  const g = room.game;
  const ready = [...room.players.values()].filter((p) => p.ready);
  const readySet = new Set(ready.map((p) => p.id));
  const active = new Map();

  if (room.parties) {
    room.parties.forEach((pt) => {
      const members = pt.members.filter((id) => readySet.has(id)).slice(0, PARTY_MAX);
      if (members.length >= PARTY_MIN) {
        const maxHp = members.length * PARTY_HP_PER_MEMBER;
        active.set(pt.id, {
          id: pt.id, name: pt.name, members,
          hp: maxHp, maxHp, downed: false, mageBuff: false,
          avgScore: 0, rank: 0, prevRank: 0
        });
      } else {
        // 1-person party dissolves to Lone Wolf at start
        members.forEach((id) => { const p = room.players.get(id); if (p) p.partyId = null; });
      }
    });
  }

  ready.forEach((p) => {
    if (!p.partyId || !active.has(p.partyId)) {
      p.partyId = null;
      p.wolf = { hp: LONE_WOLF_HP, maxHp: LONE_WOLF_HP, downed: false, shieldUsed: false };
    } else {
      p.wolf = null;
    }
    p.partyTurn = null;
  });

  g.partyState = { parties: active, lastEvents: [], board: [] };
  return g.partyState;
}

// Mid-game joiner becomes a Lone Wolf.
function ensurePlayer(room, p) {
  if (!isActive(room) || !room.game || !room.game.partyState || !p) return;
  if (p.partyId && room.game.partyState.parties.has(p.partyId)) return;
  p.partyId = null;
  if (!p.wolf) p.wolf = { hp: LONE_WOLF_HP, maxHp: LONE_WOLF_HP, downed: false, shieldUsed: false };
}

// Refill +50% of max HP (rounded up, capped at max), clear downed, and refresh Lone Wolf shield at a new stage.
function newStage(room) {
  const ps = room.game && room.game.partyState;
  if (!ps) return;
  ps.parties.forEach((pt) => {
    pt.hp = Math.min(pt.maxHp, pt.hp + Math.ceil(pt.maxHp * 0.5));
    pt.downed = false;
  });
  room.players.forEach((p) => {
    if (p.wolf) {
      p.wolf.hp = Math.min(p.wolf.maxHp, p.wolf.hp + Math.ceil(p.wolf.maxHp * 0.5));
      p.wolf.downed = false;
      p.wolf.shieldUsed = false;
    }
  });
}

function sizeMult(partySize) {
  if (!partySize) return LONE_WOLF_DMG_MULT;
  if (partySize === 2) return PARTY_2_DMG_MULT;
  if (partySize === 3) return PARTY_3_DMG_MULT;
  return 1;
}

// Combined damage multiplier for player p on the current question (before this question's HP updates).
function damageMult(room, p) {
  const ps = room.game && room.game.partyState;
  if (!ps) return 1;
  if (p.partyId && ps.parties.has(p.partyId)) {
    const pt = ps.parties.get(p.partyId);
    let m = sizeMult(pt.members.length);
    if (pt.mageBuff) m *= MAGE_BUFF_MULT;
    if (pt.downed) m *= DOWNED_MULT;
    return m;
  }
  let m = LONE_WOLF_DMG_MULT;
  if (p.wolf && p.wolf.downed) m *= DOWNED_MULT;
  return m;
}

function rankParties(room) {
  const ps = room.game && room.game.partyState;
  if (!ps) return [];
  const list = [...ps.parties.values()];
  list.forEach((pt) => {
    pt.prevRank = pt.rank || 0;
    const members = pt.members.map((id) => room.players.get(id)).filter(Boolean);
    const sum = members.reduce((s, p) => s + (p.score || 0), 0);
    pt.avgScore = members.length ? Math.round(sum / members.length) : 0;
  });
  list.sort((a, b) => b.avgScore - a.avgScore || a.name.localeCompare(b.name));
  list.forEach((pt, i) => { pt.rank = i + 1; });
  ps.board = list.map((pt) => ({
    id: pt.id, name: pt.name, size: pt.members.length, avgScore: pt.avgScore,
    hp: pt.hp, maxHp: pt.maxHp, downed: pt.downed, mageBuff: pt.mageBuff,
    rank: pt.rank, move: pt.prevRank ? pt.prevRank - pt.rank : 0
  }));
  return ps.board;
}

// Apply all Party v2 / Lone Wolf rules for the just-completed question.
// Mutates player.partyTurn, a.dmg, party/wolf HP, combo, sweep & mage buffs.
function apply(room, ready, prevStreaks) {
  const g = room.game;
  const ps = g && g.partyState;
  if (!ps) return null;

  const events = [];
  const noMonster = !!(g.monster && g.monster.work);   // quest days: a work scene has no monster to hit back
  const sweep = !noMonster && isSweep(g.qInStage || 0, g.monster && g.monster.count);
  const stageDmg = noMonster ? 0 : stageDmgFor(g.stageIdx || 0);

  // 1. Evaluate each party's active members & Team Rush combo first so combo scales this question's damage.
  const partyMeta = new Map();
  ps.parties.forEach((pt) => {
    const members = pt.members.map((id) => room.players.get(id)).filter((p) => p && p.ready);
    const active = [];
    const passed = [];
    const wrong = [];
    members.forEach((p) => {
      const a = g.answers.get(p.id);
      const online = p.bot || p.sock;
      if (!a && !online) return;                      // offline & didn't answer -> excluded from denominator
      active.push(p);
      if (a && a.res.acc >= PASS_ACC) passed.push(p);
      else wrong.push(p);
    });
    const knights = passed.filter((p) => p.job === "knight");
    const effPasses = Math.min(active.length, passed.length + Math.min(knights.length, wrong.length));
    const need = Math.ceil(active.length * COMBO_RATE);
    const comboFired = active.length >= 2 && passed.length > 0 && effPasses >= need;
    const comboMult = comboFired ? (COMBO_MULT[Math.min(5, Math.max(2, active.length))] || 1.50) : 1;
    const comboShort = (!comboFired && active.length >= 2) ? Math.max(1, need - effPasses) : 0;
    pt.lastCombo = { fired: comboFired, mult: comboMult, short: comboShort, active: active.length };
    partyMeta.set(pt.id, { active, passed, wrong, knights });
    if (comboFired) {
      events.push({
        type: "combo", partyId: pt.id, partyName: pt.name, mult: comboMult,
        text: "⚡ " + pt.name + " คอมโบปาร์ตี้ ×" + comboMult + "!"
      });
    } else if (comboShort > 0 && passed.length > 0) {
      events.push({
        type: "combo_miss", partyId: pt.id, partyName: pt.name, short: comboShort,
        text: "⚡ " + pt.name + " ขาดอีก " + comboShort + " คน!"
      });
    }
  });

  // 2. Scale damage for this question + Lone Wolf ult boost (when cards/tactics is on).
  ready.forEach((p) => {
    ensurePlayer(room, p);
    const a = g.answers.get(p.id);
    const pt = p.partyId ? ps.parties.get(p.partyId) : null;
    const lc = pt && pt.lastCombo ? pt.lastCombo : null;
    const mult = damageMult(room, p) * (lc && lc.fired ? lc.mult : 1);
    p.partyTurn = {
      partyId: pt ? pt.id : null,
      partyName: pt ? pt.name : null,
      loneWolf: !pt,
      mult: Math.round(mult * 100) / 100,
      mageBuffUsed: !!(pt && pt.mageBuff),
      downedUsed: !!(pt ? pt.downed : (p.wolf && p.wolf.downed)),
      comboFired: !!(lc && lc.fired),
      comboMult: lc && lc.fired ? lc.mult : 1,
      comboShort: lc && !lc.fired ? lc.short : 0,
      sweep: sweep,
      sweepLoss: 0,
      savedBy: null,
      shielded: false
    };
    if (a && a.dmg > 0) {
      a.dmg = Math.round(a.dmg * mult);
    }
    if (!pt && g.tactics && a && p.tac && !p.tac.ult) {
      const acc = a.res.acc;
      const baseGain = acc >= FULL_ACC ? 1 : (acc >= PASS_ACC ? 0.5 : 0);
      if (baseGain > 0) {
        p.ult = Math.min(DH.ULT_MAX, p.ult + baseGain * (LONE_WOLF_ULT_MULT - 1));
      }
    }
  });

  // 3. Resolve each party: Knights save 1 wrong teammate each -> HP loss (wrong x stageDmg + sweep) -> Priests heal +2 -> Mages prime next buff.
  ps.parties.forEach((pt) => {
    const info = partyMeta.get(pt.id) || { active: [], passed: [], wrong: [], knights: [] };
    const { active, passed, wrong, knights } = info;

    // 🛡️ Knights block HP loss + streak break of 1 wrong teammate each
    const savedSet = new Set();
    for (let i = 0; i < Math.min(knights.length, wrong.length); i++) {
      const kn = knights[i], vic = wrong[i];
      savedSet.add(vic.id);
      if (prevStreaks && prevStreaks.has(vic.id)) vic.streak = prevStreaks.get(vic.id);
      vic.lastStreakBroken = 0;
      if (vic.partyTurn) vic.partyTurn.savedBy = kn.name;
      events.push({
        type: "knight", partyId: pt.id, partyName: pt.name, by: kn.name, target: vic.name,
        text: "🛡️ " + kn.name + " กันให้ " + vic.name
      });
    }

    // Party HP loss: unsaved wrong x stageDmg + Boss Sweep chip (reduced by passing knights)
    const unsavedLoss = (wrong.length - savedSet.size) * stageDmg;
    let sweepLoss = 0;
    if (sweep && active.length > 0) {
      const rawSweep = Math.ceil(active.length * SWEEP_PARTY_RATIO);
      sweepLoss = Math.max(0, rawSweep - knights.length);
      events.push({
        type: "sweep", partyId: pt.id, partyName: pt.name, loss: sweepLoss,
        text: sweepLoss > 0 ? ("⚠️ ท่าใหญ่: " + pt.name + " −" + sweepLoss + " HP") : ("🛡️ ท่าใหญ่: อัศวินกันให้ " + pt.name + " ครบ!")
      });
    }
    pt.lastSweepLoss = sweepLoss;
    active.forEach((m) => { if (m.partyTurn) m.partyTurn.sweepLoss = sweepLoss; });

    const totalLoss = unsavedLoss + sweepLoss;
    pt.lastHpLoss = totalLoss;
    if (totalLoss > 0) {
      pt.hp = Math.max(0, pt.hp - totalLoss);
    }

    // ✨ Priests heal party HP +PRIEST_HEAL each (cap = maxHp)
    if (!pt.downed) {
      const priests = passed.filter((p) => p.job === "priest");
      priests.forEach((pr) => {
        if (pt.hp < pt.maxHp) {
          const before = pt.hp;
          pt.hp = Math.min(pt.maxHp, pt.hp + PRIEST_HEAL);
          const gained = pt.hp - before;
          if (gained > 0) {
            events.push({
              type: "priest", partyId: pt.id, partyName: pt.name, by: pr.name, amount: gained,
              text: "✨ " + pr.name + " ฮีลปาร์ตี้ +" + gained
            });
          }
        }
      });
      if (pt.hp <= 0) {
        pt.downed = true;
        events.push({
          type: "downed", partyId: pt.id, partyName: pt.name,
          text: "💥 ปาร์ตี้ " + pt.name + " ล้ม! (ดาเมจ ×0.5 จนถึงด่านถัดไป)"
        });
      }
    }

    // 🔮 Mage on a 2+ right streak -> whole party damage x1.15 next question
    const buffedMage = passed.find((p) => p.job === "mage" && p.streak >= MAGE_STREAK_NEED);
    pt.mageBuff = !!buffedMage;
    if (buffedMage) {
      events.push({
        type: "mage", partyId: pt.id, partyName: pt.name, by: buffedMage.name, mult: MAGE_BUFF_MULT,
        text: "🔮 " + buffedMage.name + " เปิดคอมโบ ×" + MAGE_BUFF_MULT
      });
    }
  });

  // 4. Resolve Lone Wolves: 1 free miss-shield per stage (blocks miss, cannot block right-answer sweep chip), own 3 HP pool.
  ready.forEach((p) => {
    if (p.partyId || !p.wolf) return;
    const a = g.answers.get(p.id);
    const online = p.bot || p.sock;
    if (!a && !online) return;
    const acc = a ? a.res.acc : 0;
    const ok = acc >= PASS_ACC;
    let wolfLoss = 0;
    if (!ok) {
      if (!p.wolf.shieldUsed) {
        p.wolf.shieldUsed = true;
        if (prevStreaks && prevStreaks.has(p.id)) p.streak = prevStreaks.get(p.id);
        p.lastStreakBroken = 0;
        if (p.partyTurn) p.partyTurn.shielded = true;
        events.push({
          type: "wolf_shield", playerId: p.id, by: p.name,
          text: "🐺 " + p.name + " เกราะฉายเดี่ยวกันพลาด!"
        });
      } else {
        wolfLoss += stageDmg;
      }
      if (sweep && p.partyTurn) p.partyTurn.sweepLoss = wolfLoss;
    } else if (sweep) {
      // Sweep chips a passing Lone Wolf for 1 HP (free miss-shield cannot block it).
      wolfLoss += 1;
      if (p.partyTurn) p.partyTurn.sweepLoss = 1;
      events.push({
        type: "sweep", playerId: p.id, by: p.name, loss: 1,
        text: "⚠️ ท่าใหญ่: 🐺 " + p.name + " −1 HP"
      });
    }
    if (wolfLoss > 0) {
      p.wolf.hp = Math.max(0, p.wolf.hp - wolfLoss);
      if (p.wolf.hp <= 0 && !p.wolf.downed) {
        p.wolf.downed = true;
        events.push({
          type: "wolf_downed", playerId: p.id, by: p.name,
          text: "💥 🐺 " + p.name + " หมดแรง! (ดาเมจ ×0.5 จนถึงด่านถัดไป)"
        });
      }
    }
  });

  ps.lastEvents = events;
  return { events, parties: partiesView(room), sweep };
}

// Build team-wave attack list for Projector BATTLE in party mode:
// top 4 parties by damage this question + 1 Lone Wolf wave (3 fastest passing wolves).
function buildTeamWaves(room) {
  const g = room.game;
  const ps = g && g.partyState;
  if (!ps) return [];
  const partyWaves = [];
  ps.parties.forEach((pt) => {
    const members = [];
    let dmg = 0;
    pt.members.forEach((id) => {
      const p = room.players.get(id);
      if (!p || !p.ready) return;
      const a = g.answers.get(p.id);
      if (!a && !(p.bot || p.sock)) return;
      const d = a ? Math.max(0, a.dmg || 0) : 0;
      const hit = !!(a && a.res.acc >= PASS_ACC && d > 0);
      dmg += d;
      members.push({ id: p.id, name: p.name, job: p.job, look: p.look, hit, dmg: d, crit: !!(a && a.crit), streak: p.streak || 0, streakBroken: p.lastStreakBroken || 0 });
    });
    if (!members.length) return;
    members.sort((x, y) => y.dmg - x.dmg);
    partyWaves.push({
      partyId: pt.id,
      name: pt.name,
      loneWolf: false,
      members: members.slice(0, PARTY_MAX),
      dmg,
      crits: members.filter((m) => m.crit).length,
      combo: pt.lastCombo && pt.lastCombo.fired ? pt.lastCombo.mult : 0
    });
  });
  partyWaves.sort((a, b) => b.dmg - a.dmg || a.name.localeCompare(b.name));
  const out = partyWaves.slice(0, 4);

  // Lone Wolf wave: up to 3 fastest passing Lone Wolves
  const wolves = [];
  room.players.forEach((p) => {
    if (!p.ready || p.partyId) return;
    const a = g.answers.get(p.id);
    if (!a || a.res.acc < PASS_ACC || (a.dmg || 0) <= 0) return;
    wolves.push({ p, a });
  });
  wolves.sort((x, y) => x.a.at - y.a.at);
  if (wolves.length) {
    const topW = wolves.slice(0, 3);
    out.push({
      partyId: null,
      name: "🐺 ฉายเดี่ยว",
      loneWolf: true,
      members: topW.map((w) => ({ id: w.p.id, name: w.p.name, job: w.p.job, look: w.p.look, hit: true, dmg: w.a.dmg || 0, crit: !!w.a.crit, streak: w.p.streak || 0 })),
      dmg: wolves.reduce((s, w) => s + Math.max(0, w.a.dmg || 0), 0),
      crits: wolves.filter((w) => w.a.crit).length,
      combo: 0
    });
  }
  return out;
}

function partiesView(room) {
  const ps = room.game && room.game.partyState;
  if (!ps) return [];
  return [...ps.parties.values()].map((pt) => ({
    id: pt.id, name: pt.name, size: pt.members.length,
    hp: pt.hp, maxHp: pt.maxHp, downed: pt.downed, mageBuff: pt.mageBuff,
    avgScore: pt.avgScore, rank: pt.rank, move: pt.prevRank ? pt.prevRank - pt.rank : 0
  }));
}

function playerPartyView(room, p) {
  const ps = room.game && room.game.partyState;
  if (!ps) return null;
  if (p.partyId && ps.parties.has(p.partyId)) {
    const pt = ps.parties.get(p.partyId);
    return {
      loneWolf: false, id: pt.id, name: pt.name, size: pt.members.length,
      hp: pt.hp, maxHp: pt.maxHp, downed: pt.downed, mageBuff: pt.mageBuff,
      rank: pt.rank, avgScore: pt.avgScore, last: p.partyTurn || null
    };
  }
  const w = p.wolf || { hp: LONE_WOLF_HP, maxHp: LONE_WOLF_HP, downed: false, shieldUsed: false };
  return {
    loneWolf: true, id: null, name: null, size: 1,
    hp: w.hp, maxHp: w.maxHp, downed: w.downed, shieldUsed: w.shieldUsed,
    last: p.partyTurn || null
  };
}

// Restore party HP (or Lone Wolf pool) from tactic heal card / Priest ultimate.
function healPool(room, p, amount) {
  const ps = room && room.game && room.game.partyState;
  if (!ps || !p) return null;
  ensurePlayer(room, p);
  const delta = Math.max(0, Number(amount) || 0);
  if (p.partyId && ps.parties.has(p.partyId)) {
    const pt = ps.parties.get(p.partyId);
    const before = pt.hp;
    pt.hp = Math.min(pt.maxHp, pt.hp + delta);
    return { gained: pt.hp - before, hp: pt.hp, maxHp: pt.maxHp, loneWolf: false };
  }
  if (p.wolf) {
    const before = p.wolf.hp;
    p.wolf.hp = Math.min(p.wolf.maxHp, p.wolf.hp + delta);
    return { gained: p.wolf.hp - before, hp: p.wolf.hp, maxHp: p.wolf.maxHp, loneWolf: true };
  }
  return null;
}

module.exports = {
  PARTY_MIN, PARTY_MAX, PARTY_HP_PER_MEMBER, LONE_WOLF_HP, PRIEST_HEAL, DOWNED_MULT,
  SWEEP_EVERY, STAGE_DMG, SWEEP_PARTY_RATIO, COMBO_RATE, COMBO_MULT,
  MAGE_STREAK_NEED, MAGE_BUFF_MULT, LONE_WOLF_DMG_MULT, LONE_WOLF_ULT_MULT,
  PARTY_2_DMG_MULT, PARTY_3_DMG_MULT, PASS_ACC, FULL_ACC,
  isSweep, stageDmgFor,
  isActive, cleanPartyName, initRoom, create, join, leave, move, hostCreate, lobbyView,
  setupGame, ensurePlayer, newStage, sizeMult, damageMult, healPool, apply, buildTeamWaves, rankParties, partiesView, playerPartyView
};
