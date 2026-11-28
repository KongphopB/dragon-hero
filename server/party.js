// Classroom Party mode + Lone Wolf rules (pure logic, all balance constants at top).
// Active only when room.settings.mode === "sync" && room.settings.team === "party".
"use strict";
const { DH } = require("./shared");

// ---------------------------------------------------------------- balance constants
const PARTY_MIN = 2;
const PARTY_MAX = 5;
const PARTY_HP_PER_MEMBER = 3;
const LONE_WOLF_HP = 3;
const DOWNED_MULT = 0.5;

const MAGE_STREAK_NEED = 2;
const MAGE_BUFF_MULT = 1.15;

const LONE_WOLF_DMG_MULT = 1.12; // tuned from 1.20 via 240q balance sim (1.20 gave +10.1% at skill=0.72)
const LONE_WOLF_ULT_MULT = 1.25;
const PARTY_2_DMG_MULT = 1.10;
const PARTY_3_DMG_MULT = 1.05;

const PASS_ACC = 0.5;
const FULL_ACC = 0.999;

const BAD_WORDS = ["ควย", "เหี้ย", "สัส", "เย็ด", "มึง", "กู", "หี", "แตด", "fuck", "shit", "bitch", "dick"];

function isActive(room) {
  return !!(room && room.settings && room.settings.mode === "sync" && room.settings.team === "party");
}

function cleanPartyName(raw) {
  const s = String(raw || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  if (!s) return { error: "ตั้งชื่อปาร์ตี้ก่อนนะ" };
  const flat = s.toLowerCase().replace(/[\s._\-*]/g, "");
  if (BAD_WORDS.some((w) => flat.includes(w))) return { error: "ชื่อนี้ใช้ไม่ได้ ลองตั้งชื่ออื่น" };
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

// Refill HP, clear downed state, and refresh Lone Wolf stage shield at the start of every stage.
function newStage(room) {
  const ps = room.game && room.game.partyState;
  if (!ps) return;
  ps.parties.forEach((pt) => {
    pt.hp = pt.maxHp;
    pt.downed = false;
  });
  room.players.forEach((p) => {
    if (p.wolf) {
      p.wolf.hp = p.wolf.maxHp;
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

// Apply all party / Lone Wolf rules for the just-completed question.
// Expects `results`: Map<playerId, { a, prevStreak, rawDmg }> or uses room.game.answers.
// Returns { events, parties, board } and mutates player.partyTurn, a.dmg, party/wolf HP & buffs.
function apply(room, ready, prevStreaks) {
  const g = room.game;
  const ps = g && g.partyState;
  if (!ps) return null;

  const events = [];

  // 1. Scale damage for this question + Lone Wolf ult boost (when cards/tactics is on).
  ready.forEach((p) => {
    ensurePlayer(room, p);
    const a = g.answers.get(p.id);
    const mult = damageMult(room, p);
    const pt = p.partyId ? ps.parties.get(p.partyId) : null;
    p.partyTurn = {
      partyId: pt ? pt.id : null,
      partyName: pt ? pt.name : null,
      loneWolf: !pt,
      mult: Math.round(mult * 100) / 100,
      mageBuffUsed: !!(pt && pt.mageBuff),
      downedUsed: !!(pt ? pt.downed : (p.wolf && p.wolf.downed)),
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

  // 2. Resolve each party: Knights save wrong teammates -> HP loss -> Priests heal -> Mages prime next buff.
  ps.parties.forEach((pt) => {
    const members = pt.members.map((id) => room.players.get(id)).filter((p) => p && p.ready);
    const passed = [];
    const wrong = [];
    members.forEach((p) => {
      const a = g.answers.get(p.id);
      const online = p.bot || p.sock;
      if (!a && !online) return;
      if (a && a.res.acc >= PASS_ACC) passed.push(p);
      else wrong.push(p);
    });

    // 🛡️ Knights block HP loss + streak break of 1 wrong teammate each (only if knight passed)
    const knights = passed.filter((p) => p.job === "knight");
    const savedSet = new Set();
    for (let i = 0; i < knights.length && i < wrong.length; i++) {
      const kn = knights[i], vic = wrong[i];
      savedSet.add(vic.id);
      if (prevStreaks && prevStreaks.has(vic.id)) vic.streak = prevStreaks.get(vic.id);
      if (vic.partyTurn) vic.partyTurn.savedBy = kn.name;
      events.push({
        type: "knight", partyId: pt.id, partyName: pt.name, by: kn.name, target: vic.name,
        text: "🛡️ " + kn.name + " กันให้ " + vic.name
      });
    }

    // Party HP loss for each unsaved wrong member
    const unsaved = wrong.length - savedSet.size;
    if (unsaved > 0) {
      pt.hp = Math.max(0, pt.hp - unsaved);
    }

    // ✨ Priests heal party HP +1 each (cap = maxHp), only while party is not already downed from an earlier round
    if (!pt.downed) {
      const priests = passed.filter((p) => p.job === "priest");
      let healed = 0;
      priests.forEach((pr) => {
        if (pt.hp < pt.maxHp) {
          pt.hp = Math.min(pt.maxHp, pt.hp + 1);
          healed++;
          events.push({
            type: "priest", partyId: pt.id, partyName: pt.name, by: pr.name, amount: 1,
            text: "✨ " + pr.name + " ฮีลปาร์ตี้ +1"
          });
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

  // 3. Resolve Lone Wolves: 1 free miss-shield per stage, own pool of 3 HP, downed at 0.
  ready.forEach((p) => {
    if (p.partyId || !p.wolf) return;
    const a = g.answers.get(p.id);
    const online = p.bot || p.sock;
    if (!a && !online) return;
    const ok = !!(a && a.res.acc >= PASS_ACC);
    if (!ok) {
      if (!p.wolf.shieldUsed) {
        p.wolf.shieldUsed = true;
        if (prevStreaks && prevStreaks.has(p.id)) p.streak = prevStreaks.get(p.id);
        if (p.partyTurn) { p.partyTurn.shielded = true; p.partyTurn.savedBy = "🐺 เกราะฉายเดี่ยว"; }
        events.push({
          type: "wolf_shield", playerId: p.id, by: p.name,
          text: "🐺 " + p.name + " เกราะฉายเดี่ยวกันพลาด!"
        });
      } else {
        p.wolf.hp = Math.max(0, p.wolf.hp - 1);
        if (p.wolf.hp <= 0 && !p.wolf.downed) {
          p.wolf.downed = true;
          events.push({
            type: "wolf_downed", playerId: p.id, by: p.name,
            text: "💥 🐺 " + p.name + " หมดแรง! (ดาเมจ ×0.5 จนถึงด่านถัดไป)"
          });
        }
      }
    }
  });

  ps.lastEvents = events;
  return { events, parties: partiesView(room) };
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

module.exports = {
  PARTY_MIN, PARTY_MAX, PARTY_HP_PER_MEMBER, LONE_WOLF_HP, DOWNED_MULT,
  MAGE_STREAK_NEED, MAGE_BUFF_MULT, LONE_WOLF_DMG_MULT, LONE_WOLF_ULT_MULT,
  PARTY_2_DMG_MULT, PARTY_3_DMG_MULT, PASS_ACC, FULL_ACC,
  isActive, cleanPartyName, initRoom, create, join, leave, move, hostCreate, lobbyView,
  setupGame, ensurePlayer, newStage, sizeMult, damageMult, apply, rankParties, partiesView, playerPartyView
};
