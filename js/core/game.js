(function (global) {
  var DH = global.DH = global.DH || {};

  var charDraft = JSON.parse(localStorage.getItem("dh_solo_char") || "null") || {
    name: "นักผจญภัย",
    job: "warrior",
    look: { skin: 0, hair: 1, hairColor: 0, outfit: 0, hat: 0 },
    timed: true
  };
  // Characters saved before the v2 creator get upgraded to the new look format once.
  if (DH.AVATAR && (!charDraft.look || charDraft.look.v !== 2)) {
    charDraft.look = DH.AVATAR.normalize(charDraft.look, charDraft.job);
    try { localStorage.setItem("dh_solo_char", JSON.stringify(charDraft)); } catch (e) { /* ignore */ }
  }

  var g = null;
  var tmr = null;
  var EXHAUSTED_MULT = 0.5;
  var SAVE_KEY = "dh_solo_run";
  // Phases worth resuming after a refresh; LOBBY/SUMMARY just start fresh.
  var RESUMABLE = ["INTRO", "ENCOUNTER", "QUESTION", "REVEAL", "BATTLE", "MON_DEFEAT", "MON_ESCAPE", "ZONE_BOARD", "QUEST_DONE", "GUILD_HALL", "VICTORY", "DEFEAT"];
  var lastSave = 0;
  var onRender = function () {};
  var onTick = function () {};

  function saveChar() {
    localStorage.setItem("dh_solo_char", JSON.stringify(charDraft));
  }

  function stopTimer() {
    if (tmr) { clearInterval(tmr); tmr = null; }
  }

  function initStage(idx) {
    // Hearts carry over between stages: only the heal card and the priest's ultimate restore them.
    g.knightShieldUsed = false;
    g.zoneDone = [];
    g.zoneQuest = null;
    g.lastQuest = null;
    buildBoss(idx);
  }

  // Zones (js/data/zones.js, single-player only): a quest board of 3 quests, pick 2, then the zone boss.
  function zoneOf(idx) {
    return (!g.lab && DH.ZONES && DH.ZONES[DH.STAGES[idx].monsterId]) || null;
  }
  function spriteOf(monId) {
    var hit = DH.STAGES.filter(function (x) { return x.monsterId === monId; })[0];
    return hit ? hit.sprite : "";
  }

  function buildBoss(idx) {
    var st = DH.STAGES[idx];
    var zone = zoneOf(idx);
    var maxHp = Math.round(st.count * st.baseDmg * st.hpFactor);
    if (st.isBoss && g.bossBonusHp > 0) maxHp += g.bossBonusHp;
    g.monster = {
      id: st.monsterId,
      zoneId: st.monsterId,
      stage: st.stage,
      name: st.name,
      subtitle: st.subtitle,
      bg: st.bg,
      sprite: st.sprite,
      hp: maxHp,
      maxHp: maxHp,
      isBoss: !!st.isBoss,
      zoneBoss: !!zone,
      pool: zone && zone.boss ? zone.boss.pool.slice() : null,
      phase: 1,
      count: st.count,
      baseDmg: st.baseDmg
    };
    g.qInStage = 0;
  }

  // A quest from the zone board: "work" has no monster (the quest's object is the target), "hunt" is a minion fight.
  function buildQuest(idx, zq) {
    var st = DH.STAGES[idx];
    var work = zq.type === "work";
    var hp = Math.round((zq.n || 2) * st.baseDmg * st.hpFactor);
    g.monster = {
      id: work ? "task" : (zq.mon || st.monsterId),
      zoneId: st.monsterId,
      stage: st.stage,
      name: work ? zq.title : (zq.name || zq.title),
      subtitle: zq.icon + " " + zq.title,
      bg: st.bg,
      sprite: work ? ((DH.PROP_SPRITES && DH.PROP_SPRITES[zq.ob]) || "") : (zq.mon ? spriteOf(zq.mon) : st.sprite),
      hp: hp,
      maxHp: hp,
      isBoss: false,
      work: work,
      mini: !work,
      ob: zq.ob || "",
      hang: work ? DH.hangOf(DH.QUESTIONS.filter(function (q) { return q.id === (zq.pool || [])[0]; })[0]) : null,
      slope: work && DH.slopeOf ? DH.slopeOf(DH.QUESTIONS.filter(function (q) { return q.id === (zq.pool || [])[0]; })[0]) : null,
      look: zq.look || null,
      who: zq.who || "",
      open: zq.open || "",
      winLine: zq.win || "",
      escLine: zq.fail || "",
      questId: zq.id,
      reward: zq.reward || "",
      pool: (zq.pool || []).slice(),
      phase: 1,
      count: zq.n || 2,
      baseDmg: st.baseDmg
    };
    g.qInStage = 0;
  }

  function enterZone() {
    stopTimer();
    if (zoneOf(g.stageIdx)) { g.phase = "ZONE_BOARD"; onRender(); }
    else enterEncounter();
  }

  function startZoneQuest(qid) {
    if (!g || g.phase !== "ZONE_BOARD") return;
    var z = zoneOf(g.stageIdx);
    if (!z) return;
    var zq = z.quests.filter(function (q) { return q.id === qid; })[0];
    if (!zq || g.zoneDone.indexOf(qid) >= 0 || g.zoneDone.length >= (z.pick || 2)) return;
    g.zoneQuest = qid;
    buildQuest(g.stageIdx, zq);
    enterEncounter();
  }

  function startZoneBoss() {
    if (!g || g.phase !== "ZONE_BOARD") return;
    var z = zoneOf(g.stageIdx);
    if (z && g.zoneDone.length < (z.pick || 2)) return;
    g.zoneQuest = null;
    buildBoss(g.stageIdx);
    enterEncounter();
  }

  function backToBoard() {
    if (!g || g.phase !== "QUEST_DONE") return;
    g.zoneQuest = null;
    g.phase = "ZONE_BOARD";
    onRender();
  }

  // Quest rewards (zone quests and the older guild-hall notes): returns the line shown to the player.
  function grantReward(kind) {
    var msg = "";
    if (kind === "card") {
      var pool = DH.ALL_CARDS.filter(function (c) { return g.cards.indexOf(c) < 0; });
      if (!pool.length) pool = DH.ALL_CARDS.slice();
      var cid = pool[Math.floor(Math.random() * pool.length)];
      if (g.cards.length >= DH.HAND_MAX) g.cards.shift();
      g.cards.push(cid);
      msg = "🃏 ได้รับการ์ด " + DH.CARDS[cid].icon + " " + DH.CARDS[cid].name;
    } else if (kind === "heart") {
      if (g.hearts < g.maxHearts) {
        g.hearts = Math.min(g.maxHearts, g.hearts + 1);
        msg = "❤️ ฟื้นหัวใจ +1 ดวง (" + g.hearts + "/" + g.maxHearts + ")";
      } else {
        g.maxHearts = Math.min(4, g.maxHearts + 1);
        g.hearts = g.maxHearts;
        msg = "❤️ พลังใจเต็มเปี่ยม! หัวใจสูงสุด " + g.maxHearts + " ดวง";
      }
    } else if (kind === "draft") {
      g.extraDraft = (g.extraDraft || 0) + 1;
      msg = "🎁 หีบสมบัติหลังชนะบอสจะให้เลือกการ์ดมากขึ้น +1 ใบ";
    }
    if (msg && DH.SFX && DH.SFX.card) DH.SFX.card();
    return msg;
  }

  function updateBossPhase() {
    var m = g.monster;
    if (!m.isBoss) return;
    var r = m.hp / Math.max(1, m.maxHp);
    if (r > 0.66) m.phase = 1;
    else if (r > 0.33) m.phase = 2;
    else m.phase = 3;
  }

  function pickQuestion() {
    var stNum = DH.STAGES[g.stageIdx].stage;
    var pool = g.lab
      ? DH.BEAT_QUESTIONS.filter(function (q) { return q.stage === stNum && q.turn === g.turn; })
      : DH.QUESTIONS.filter(function (q) { return q.stage === stNum; });
    // Zone quests and zone bosses ask their own questions first; the rest of the stage is the fallback.
    var mp = !g.lab && g.monster && g.monster.pool;
    if (mp && mp.length) {
      var own = pool.filter(function (q) { return mp.indexOf(q.id) >= 0 && g.usedQids.indexOf(q.id) < 0; });
      // Work quests tell a story in order (pull the cart out of the goo, then push it home): ask them in pool order.
      if (own.length && g.monster.work) {
        var next = mp.filter(function (id) { return g.usedQids.indexOf(id) < 0; })[0];
        var nq = own.filter(function (q) { return q.id === next; })[0];
        if (nq) { g.usedQids.push(nq.id); g.curFocus = null; return nq; }
      }
      if (own.length) pool = own;
    }
    var tier = !g.lab && !mp ? (g.qInStage === 1 ? 1 : (g.monster && g.qInStage >= g.monster.count ? 3 : null)) : null;
    var picked = DH.Adaptive.pick(pool, g.usedQids, g.mistakes, { transfer: true, log: g.log, tier: tier });
    g.usedQids.push(picked.q.id);
    g.curFocus = picked.focusCode;
    return picked.q;
  }

  function enterLobby() {
    stopTimer();
    g = {
      phase: "LOBBY",
      stageIdx: 0,
      qInStage: 0,
      qGlobal: 0,
      score: 0,
      streak: 0,
      crits: 0,
      hearts: 3,
      maxHearts: 3,
      cards: []
    };
    onRender();
  }

  function newRun(startStageIdx) {
    stopTimer();
    startStageIdx = startStageIdx || 0;
    var jb = DH.JOBS[charDraft.job] || DH.JOBS.warrior;
    var extra = DH.ALL_CARDS.filter(function (c) { return c !== jb.startCard; });
    var c2 = extra[Math.floor(Math.random() * extra.length)];
    g = {
      phase: "INTRO",
      stageIdx: startStageIdx,
      qInStage: 0,
      qGlobal: 0,
      score: 0,
      streak: 0,
      crits: 0,
      hearts: 3,
      maxHearts: 3,
      rank: DH.QUESTS ? DH.QUESTS.rankForStage(startStageIdx) : "F",
      rankFrom: DH.QUESTS ? DH.QUESTS.rankForStage(startStageIdx) : "F",
      rankTo: DH.QUESTS ? DH.QUESTS.rankForStage(startStageIdx) : "F",
      extraDraft: 0,
      activeQuest: null,
      questNotes: null,
      questPicked: null,
      questRewardMsg: "",
      afterBossDone: false,
      lastStageDefeated: false,
      cards: [jb.startCard, c2],
      intent: null,
      ult: 0,
      ultArmed: false,
      fortress: 0,
      draft: null,
      draftPicked: null,
      extraDraft: 0,
      rank: (DH.QUESTS && DH.QUESTS.RANKS[Math.min(startStageIdx, 4)]) || "F",
      rankFrom: null,
      rankTo: null,
      afterBossDone: false,
      endingFilm: false,
      lastStageDefeated: false,
      questNotes: null,
      activeQuest: null,
      questRewardMsg: "",
      cardMsg: "",
      usedQids: [],
      mistakes: {},
      topicStats: {},
      qLog: [],
      log: [],
      curFocus: null,
      accSum: 0,
      qTotal: 0,
      bossBonusHp: 0,
      knightShieldUsed: false,
      monster: null,
      curQ: null,
      armedCard: null,
      draftPlace: {},
      timeLeft: 0,
      timeTotal: 25,
      frozenLeft: 0,
      secondChanceUsed: false,
      secondChanceRetries: 0,
      secondChanceMsg: "",
      lastRes: null,
      revLeft: 10,
      revPaused: false,
      defeatFate: Math.random() < 0.5 ? "burn" : "eat",
      result: null,
      startedAt: Date.now()
    };
    if (DH.LAB) { g.lab = true; startStageIdx = 0; g.stageIdx = 0; }
    initStage(startStageIdx);
    if (g.lab) setupLabMonster();
    if (startStageIdx > 0 || (zoneOf(startStageIdx) && storySeen())) {
      enterZone();
    } else {
      g.phase = "INTRO";
      g.introLeft = 7.0;
      // the story prologue plays in full the first time; the walk-out timer waits until it is closed
      g.introHold = !g.lab && !storySeen();
      onRender();
      tmr = setInterval(function () {
        if (!g || g.phase !== "INTRO") { stopTimer(); return; }
        if (g.introHold) return;
        g.introLeft = Math.max(0, g.introLeft - 0.1);
        onTick();
        if (g.introLeft <= 0) {
          stopTimer();
          enterZone();
        }
      }, 100);
    }
  }

  // Battle-beat lab (index.html?lab=1): stage 1 only, 4 beats (attack, defend, attack, defend).
  function setupLabMonster() {
    var m = g.monster;
    m.count = 4;
    m.maxHp = m.hp = DH.Beats.monsterHp(m.baseDmg, 2, 2, DH.STAGES[0].hpFactor);
    m.puppet = "king_slime";
  }

  function enterEncounter() {
    stopTimer();
    g.phase = "ENCOUNTER";
    if (g.monster.isBoss) DH.SFX.roar();
    onRender();
  }

  // ---------- Monster intents ----------
  function rollIntent() {
    // The very first question of a run is a gentle opening so new players see a good intent first.
    if (g.stageIdx === 0 && g.qGlobal === 1) return "open";
    var table = DH.MONSTER_INTENTS[g.monster.id] || { open: 1, heavy: 1 };
    var pick = function () {
      var total = 0, k;
      for (k in table) total += table[k];
      var r = Math.random() * total;
      for (k in table) { r -= table[k]; if (r <= 0) return k; }
      return Object.keys(table)[0];
    };
    var id = pick();
    if (id === g.intent) id = pick(); // avoid long repeats
    return id;
  }

  function startQuestion() {
    stopTimer();
    g.qInStage++;
    g.qGlobal++;
    if (g.lab) g.turn = DH.Beats.turnFor(g.qInStage);
    g.curQ = pickQuestion();
    g.phase = "QUESTION";
    g.intent = (g.lab || g.monster.work) ? null : rollIntent();
    if (g.lab) {
      g.action = null;
      g.actionOrder = g.curQ.actions.map(function (a) { return a.id; }).sort(function () { return Math.random() - 0.5; });
    }
    g.armedCard = null;
    g.ultArmed = false;
    g.draftPlace = {};
    g.qStartAt = Date.now();
    g.timeTotal = (g.curQ.tm || 25) + (g.lab ? 8 : 0);
    g.hasteLost = 0;
    if (g.intent === "haste") {
      g.hasteLost = Math.round(g.timeTotal * 0.3);
      g.timeTotal -= g.hasteLost;
    }
    g.timeLeft = g.timeTotal;
    g.frozenLeft = 0;
    g.secondChanceUsed = false;
    g.secondChanceRetries = 0;
    g.secondChanceMsg = "";
    g.cardMsg = "";
    onRender();
    runQuestionTimer();
  }

  function runQuestionTimer() {
    stopTimer();
    if (charDraft.timed) {
      tmr = setInterval(function () {
        if (!g || g.phase !== "QUESTION") { stopTimer(); return; }
        if (g.frozenLeft > 0) {
          g.frozenLeft = Math.max(0, g.frozenLeft - 0.1);
          onTick();
          return;
        }
        g.timeLeft = Math.max(0, g.timeLeft - 0.1);
        onTick();
        if (g.timeLeft <= 0) {
          stopTimer();
          submitAnswer(true, g.draftPlace);
        }
      }, 100);
    }
  }

  // ---------- Cards and ultimates ----------
  function useCard(idx) {
    if (!g || g.phase !== "QUESTION" || g.armedCard) return;
    var cid = g.cards.splice(idx, 1)[0];
    if (!cid) return;
    g.armedCard = cid;
    DH.SFX.card();
    if (cid === "freeze") {
      g.frozenLeft = 10;
      if (g.hasteLost) {
        g.timeLeft += g.hasteLost;
        g.timeTotal += g.hasteLost;
        g.hasteLost = 0;
        g.cardMsg = "❄️ ลบผลเร่งเวลาของมอนแล้ว + แช่แข็งนาฬิกา 10 วินาที";
      }
    }
    if (cid === "heal") {
      var before = g.hearts;
      g.hearts = Math.min(g.maxHearts, g.hearts + (charDraft.job === "priest" ? 2 : 1));
      g.cardMsg = g.hearts > before ? "💚 ฟื้นหัวใจ +" + (g.hearts - before) : "💚 หัวใจเต็มอยู่แล้ว · ถ้าตอบถูกยังได้ดาเมจ +15%";
    }
    onRender();
  }

  function useUltimate() {
    if (!g || g.phase !== "QUESTION" || g.ultArmed || (g.ult || 0) < DH.ULT_MAX) return;
    g.ultArmed = true;
    g.ult = 0;
    DH.SFX.card();
    DH.SFX.hit();
    if (charDraft.job === "priest") g.hearts = g.maxHearts;
    if (charDraft.job === "knight") g.fortress = 2;
    onRender();
  }

  function submitAnswer(timedOut, place) {
    var q = g.curQ;
    var res = DH.Grading.gradeAnswer(q, place);

    if (!timedOut && g.armedCard === "second_chance" && !g.secondChanceUsed && res.acc < 0.999) {
      g.secondChanceUsed = true;
      g.secondChanceRetries = 1;
      g.secondChanceMsg = "🔁 โอกาสที่สอง! จุดที่ยังไม่ถูก: " + res.wrongItems.join(", ") + " — แก้แล้วส่งใหม่ได้เลย!";
      onRender();
      return;
    }

    stopTimer();
    var card = g.armedCard;
    var job = charDraft.job;
    var ult = g.ultArmed ? job : null;
    var intent = g.intent;
    var m = g.monster;
    var base = m.baseDmg;
    var full = res.acc >= 0.999;
    var half = res.acc >= 0.5;
    var lab = !!g.lab;
    var act = lab ? (q.actions.filter(function (a) { return a.id === g.action; })[0] || null) : null;
    var actionOk = !!(act && act.ok);

    // --- hearts and streak: what protects you this turn
    var lost = 0;
    var protectedBy = null;
    // lab: wrong action on defend beat hurts; normal game: a heart is lost only when accuracy < 0.5
    var takesHit = lab ? (g.turn === "defend" && !actionOk) : !half;
    if (takesHit) {
      var wouldLose = intent === "heavy" ? 2 : 1;
      if (card === "shield") protectedBy = "shield";
      else if (g.fortress > 0) { g.fortress--; protectedBy = "fortress"; }
      else if (job === "knight" && !g.knightShieldUsed) { g.knightShieldUsed = true; protectedBy = "knight"; }
      if (!protectedBy) lost = wouldLose;
    }
    var prevStreak = g.streak || 0;
    if (full) g.streak++;
    else if (!(card === "shield" || protectedBy)) g.streak = 0;
    var streakBroken = prevStreak >= 2 && g.streak === 0 ? prevStreak : 0;
    var shieldSaved = !!protectedBy;

    // --- damage
    var realRem = charDraft.timed ? Math.max(0, Math.min(1, g.timeLeft / Math.max(1, g.timeTotal))) : 0;
    var remRatio = charDraft.timed ? realRem : 0.4;
    var maxSpd = job === "archer" ? 0.6 : 0.5;
    if (ult === "archer") remRatio = 1;
    var sSpeed = half ? (1 + maxSpd * remRatio) : 1;
    var mStreak = DH.Combat ? DH.Combat.streakMult(g.streak) : (g.streak >= 5 ? 1.2 : (g.streak >= 3 ? 1.1 : (g.streak >= 2 ? 1.05 : 1)));
    var mClass = (job === "warrior" && g.streak >= 3) ? 1.15 : 1;
    var crit = !lab && !!(DH.Combat && DH.Combat.isCrit(res.acc, realRem, !!charDraft.timed));
    var dmg = 0;

    if (lab) {
      var bo = DH.Beats.outcome({ turn: g.turn, acc: res.acc, actionOk: actionOk, card: card });
      var mCardL = card === "double" || (card === "second_chance" && !g.secondChanceRetries) ? 1 : (DH.CARD_MULT[card] || 1);
      dmg = Math.round(base * bo.dmgFactor * sSpeed * mClass * mCardL * mStreak);
      if (card === "double") dmg = full && actionOk ? dmg * 2 : (shieldSaved ? 0 : -Math.round(base * 0.5));
    } else if (card === "double") {
      if (full) dmg = Math.round(base * sSpeed * mClass * 2 * mStreak);
      else if (shieldSaved) dmg = 0;
      else dmg = -Math.round(base * 0.5);
    } else if (half) {
      var mCard = DH.CARD_MULT[card] || 1;
      if (card === "second_chance" && !g.secondChanceRetries) mCard = 1;
      dmg = Math.round(base * res.acc * sSpeed * mClass * mCard * mStreak);
    }

    var pierce = card === "breaker" || ult === "warrior" || ult === "archer";
    if (dmg > 0) {
      if (crit) { dmg = Math.round(dmg * DH.Combat.CRIT_MULT); g.crits = (g.crits || 0) + 1; }
      if (ult === "warrior") dmg = Math.round(dmg * 3);
      if (ult === "archer") dmg = Math.round(dmg * 1.6);
      if (ult === "knight" || ult === "priest") dmg = Math.round(dmg * 1.5);
      if (intent === "open") dmg = Math.round(dmg * 1.5);
      if (intent === "guard" && !pierce) dmg = Math.round(dmg * 0.5);
    }
    // Out of hearts = exhausted: every hit does half damage until healed (heal card / priest ultimate).
    var exhausted = g.hearts <= 0;
    if (exhausted && dmg > 0) dmg = Math.round(dmg * EXHAUSTED_MULT);
    // The meteor lands whatever the answer was.
    var meteor = ult === "mage" ? base * 2 : 0;
    dmg += meteor;

    g.hearts = Math.max(0, g.hearts - lost);
    g.heartsLost = (g.heartsLost || 0) + lost;

    g.score += dmg;
    g.accSum += res.acc;
    g.qTotal++;
    var tp = q.topic || "general";
    g.topicStats[tp] = g.topicStats[tp] || { ok: 0, total: 0 };
    g.topicStats[tp].total++;
    if (full) g.topicStats[tp].ok++;
    res.codes.forEach(function (c) { g.mistakes[c] = (g.mistakes[c] || 0) + 1; });
    var meta = (place && place._meta) || {};
    g.log = g.log || [];
    g.log.push({
      n: g.log.length + 1,
      qid: q.id,
      stage: DH.STAGES[g.stageIdx].stage,
      topic: tp,
      codes: res.codes.slice(),
      acc: res.acc,
      ok: half,
      crit: crit,
      ms: Math.max(0, Date.now() - (g.qStartAt || Date.now())),
      firstMs: meta.firstMs != null ? Math.max(0, Math.round(Number(meta.firstMs))) : null,
      edits: Math.max(0, Math.round(Number(meta.edits) || 0))
    });
    g.qLog.push({
      stage: DH.STAGES[g.stageIdx].stage,
      acc: res.acc,
      codes: res.codes.slice(),
      focus: g.curFocus,
      fixedFocus: !!g.curFocus && res.codes.indexOf(g.curFocus) < 0 && half,
      turn: lab ? g.turn : null,
      actionOk: lab ? actionOk : null
    });

    var prevPhase = m.phase;
    if (dmg > 0) m.hp = Math.max(0, m.hp - dmg);

    // --- the monster's own move resolves after the blow
    var effect = null;
    if (m.hp > 0) {
      var regen = Math.round(m.maxHp * 0.15);
      if (intent === "charge" && dmg < base) effect = { type: "heal", amount: regen, why: "ชาร์จพลังสำเร็จ" };
      if (intent === "regen" && !full) effect = { type: "heal", amount: regen, why: "ฟื้นตัว" };
      if (effect) m.hp = Math.min(m.maxHp, m.hp + regen);
    }
    if (intent === "steal" && !half) {
      if (protectedBy) effect = { type: "blocked", why: "กันการขโมยไว้ได้" };
      else if (g.cards.length) {
        var si = Math.floor(Math.random() * g.cards.length);
        effect = { type: "stolen", card: g.cards.splice(si, 1)[0] };
      }
    }
    if (intent === "heavy" && !half && protectedBy) effect = { type: "blocked", why: "กันท่าโจมตีหนักไว้ได้" };
    if (intent === "guard" && dmg > 0 && pierce) effect = { type: "pierced" };

    updateBossPhase();
    var phaseUp = m.isBoss && m.hp > 0 && m.phase > prevPhase ? m.phase : 0;

    // --- ultimate gauge (not refilled on the turn it was spent)
    if (!ult) g.ult = Math.min(DH.ULT_MAX, (g.ult || 0) + (full ? 1 : (half ? 0.5 : 0)));

    g.lastRes = {
      timedOut: !!timedOut,
      acc: res.acc,
      outcome: shieldSaved && !half ? "shielded" : res.outcome,
      dmg: dmg,
      crit: crit,
      streak: g.streak,
      streakBroken: streakBroken,
      meteor: meteor,
      codes: res.codes,
      rows: res.rows,
      card: card,
      cardEarned: null,
      ult: ult,
      intent: intent,
      effect: effect,
      heartsLost: lost,
      protectedBy: protectedBy,
      exhausted: exhausted,
      nowExhausted: g.hearts <= 0,
      phaseUp: phaseUp,
      place: place,
      q: q,
      turn: lab ? g.turn : null,
      actionId: lab ? g.action : null,
      actionOk: lab ? actionOk : null
    };
    g.ultArmed = false;

    if (lab) {
      // the outcome plays as a scene first (js/ui/screens/outcome.js), then the reveal
      if (actionOk) DH.SFX.hit(); else DH.SFX.hurt();
      g.phase = "OUTCOME";
      onRender();
      return;
    }
    enterReveal();
  }

  function enterReveal() {
    stopTimer();
    g.phase = "REVEAL";
    g.revLeft = 10;
    g.revPaused = false;
    onRender();
    runRevealTimer();
  }

  // After the reveal: normal game plays the attack (BATTLE); lab already played its outcome clip.
  function afterReveal() {
    if (g.lab || (g.monster && g.monster.work)) afterBattle(); else enterBattle();
  }

  // Lab: the player's pick among the 3 actions (the screen highlights it; no re-render, so the scene keeps playing).
  function chooseAction(id) {
    if (!g || !g.lab || g.phase !== "QUESTION") return;
    if (g.curQ.actions.some(function (a) { return a.id === id; })) g.action = id;
  }

  function runRevealTimer() {
    stopTimer();
    tmr = setInterval(function () {
      if (!g || g.phase !== "REVEAL") { stopTimer(); return; }
      if (g.revPaused) { onTick(); return; }
      g.revLeft = Math.max(0, g.revLeft - 0.1);
      onTick();
      if (g.revLeft <= 0) { stopTimer(); afterReveal(); }
    }, 100);
  }

  function enterBattle() {
    stopTimer();
    g.phase = "BATTLE";
    var out = g.lastRes.outcome;
    if (out === "correct" || out === "partial") DH.SFX.hit(); else DH.SFX.hurt();
    if (g.lastRes.phaseUp) setTimeout(function () { if (g && g.phase === "BATTLE") DH.SFX.roar(); }, 1150);
    onRender();
  }

  function afterBattle() {
    var m = g.monster;
    // A zone quest ends: reward only on success, no card draft, no HP added to the dragon, no rank change.
    // Work quests always ask every question (they tell a story); hunts end early like any fight.
    if (m.questId && (g.qInStage >= m.count || (m.hp <= 0 && !m.work))) {
      var won = m.hp <= 0;
      if (g.zoneDone.indexOf(m.questId) < 0) g.zoneDone.push(m.questId);
      g.lastQuest = { id: m.questId, won: won, msg: won ? grantReward(m.reward) : "" };
      g.phase = "QUEST_DONE";
      onRender();
      return;
    }
    if (m.questId) { startQuestion(); return; }
    if (m.hp <= 0) {
      if (m.isBoss) {
        g.rankFrom = g.rank || "B";
        g.rank = "S";
        g.rankTo = "S";
        g.endingFilm = false;
        g.phase = "VICTORY";
        g.result = "win";
        DH.SFX.win();
        onRender();
        return;
      }
      // Owner 2026-11-30: zones are longer now (minion, minion, boss), so beating a zone boss heals 1 heart.
      g.bossHeal = 0;
      if (!g.lab && g.hearts < g.maxHearts) {
        g.hearts += 1;
        g.bossHeal = 1;
      }
      var draftN = (charDraft.job === "mage" ? 4 : 3) + (g.extraDraft || 0);
      g.extraDraft = 0;
      g.draft = drawDraft(Math.min(DH.ALL_CARDS.length, draftN));
      g.afterBossDone = !!g.lab;
      g.bossDownPlayed = false;
      g.lastStageDefeated = true;
      g.phase = "MON_DEFEAT";
      onRender();
      return;
    }
    if (g.qInStage >= m.count) {
      if (m.isBoss) { g.phase = "DEFEAT"; g.result = "lose"; DH.SFX.lose(); onRender(); return; }
      g.bossBonusHp += m.hp;
      g.lastStageDefeated = false;
      g.bossFleePlayed = false;
      g.phase = "MON_ESCAPE";
      onRender();
      return;
    }
    startQuestion();
  }

  // Pick-one-of-N card reward: distinct cards, at least one study card so help is always on offer.
  function drawDraft(n) {
    var pool = DH.ALL_CARDS.slice();
    var study = pool.filter(function (c) { return DH.CARDS[c].kind === "study"; });
    var out = [study[Math.floor(Math.random() * study.length)]];
    while (out.length < n) {
      var c = pool[Math.floor(Math.random() * pool.length)];
      if (out.indexOf(c) < 0) out.push(c);
    }
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function pickDraft(cid) {
    if (!g || !g.draft || g.draft.indexOf(cid) < 0) return;
    if (g.cards.length >= DH.HAND_MAX) g.cards.shift();
    g.cards.push(cid);
    g.draftPicked = cid;
    g.draft = null;
    DH.SFX.card();
    onRender();
  }

  function finishAfterBoss() {
    if (!g || g.phase !== "MON_DEFEAT" || g.afterBossDone) return;
    g.afterBossDone = true;
    onRender();
  }

  function nextStage() {
    g.draft = null;
    g.draftPicked = null;
    if (!g.lab && g.stageIdx + 1 < DH.STAGES.length) {
      if (DH.QUESTS && g.phase !== "GUILD_HALL") {
        var defeated = !!g.lastStageDefeated;
        var prevRank = g.rank || (DH.QUESTS.RANKS[Math.min(g.stageIdx, 4)] || "F");
        var rInfo = DH.QUESTS.rankAfterStage(g.stageIdx, defeated);
        g.rankFrom = prevRank;
        g.rankTo = defeated ? rInfo.to : prevRank;
        g.rank = g.rankTo;
        var nextSt = DH.STAGES[g.stageIdx + 1];
        g.questNotes = DH.QUESTS.forStage(nextSt.monsterId);
        g.questRewardMsg = "";
        g.phase = "GUILD_HALL";
        if (defeated && DH.SFX && DH.SFX.win) DH.SFX.win();
        onRender();
        return;
      }
      g.stageIdx++;
      initStage(g.stageIdx);
      enterEncounter();
    } else {
      g.phase = "SUMMARY";
      onRender();
    }
  }

  // Leaving the guild hall: the next zone's quest board (or its boss when there are no zones).
  function leaveGuild() {
    if (!g || g.phase !== "GUILD_HALL") return;
    g.questNotes = null;
    g.questRewardMsg = "";
    g.stageIdx++;
    initStage(g.stageIdx);
    enterZone();
  }

  // Older guild-hall quest notes (kept for runs without zones): reward now, then the next stage.
  function pickQuest(qid) {
    if (!g || g.phase !== "GUILD_HALL") return;
    var list = g.questNotes || [];
    var q = list.filter(function (x) { return x.id === qid; })[0] || list[0];
    if (!q) { leaveGuild(); return; }
    g.activeQuest = q;
    g.questRewardMsg = grantReward(q.reward);
    g.questNotes = null;
    g.stageIdx++;
    initStage(g.stageIdx);
    enterZone();
  }

  // ---------- Save / resume (a phone reload must not wipe a 15-minute run) ----------
  function saveRun(force) {
    try {
      if (g && g.lab) return;            // lab runs are experiments: never offered for resume
      if (!g || g.tutorial || RESUMABLE.indexOf(g.phase) < 0) {
        if (!g || g.phase === "SUMMARY" || g.phase === "LOBBY") localStorage.removeItem(SAVE_KEY);
        return;
      }
      var now = Date.now();
      if (!force && now - lastSave < 1000) return;
      lastSave = now;
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, savedAt: now, g: g }));
    } catch (e) { /* storage full or blocked: the game still works, it just won't resume */ }
  }

  function getSavedRun() {
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!raw || raw.v !== 1 || !raw.g || RESUMABLE.indexOf(raw.g.phase) < 0) return null;
      if (Date.now() - raw.savedAt > 3 * 24 * 3600 * 1000) return null; // stale after 3 days
      return raw;
    } catch (e) { return null; }
  }

  function discardSavedRun() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  function resumeRun() {
    var raw = getSavedRun();
    if (!raw) return false;
    stopTimer();
    g = raw.g;
    // Runs saved by an older version may hold cards that no longer exist (e.g. the old magnifier).
    var known = function (c) { return !!DH.CARDS[c]; };
    g.cards = (g.cards || []).filter(known);
    if (g.armedCard && !known(g.armedCard)) g.armedCard = null;
    if (g.lastRes && g.lastRes.card && !known(g.lastRes.card)) g.lastRes.card = null;
    if (g.draft) g.draft = g.draft.filter(known);
    g.ult = g.ult || 0;
    g.fortress = g.fortress || 0;
    g.rank = g.rank || "F";
    g.extraDraft = g.extraDraft || 0;
    if (g.phase === "GUILD_HALL" && (!g.questNotes || !g.questNotes.length) && DH.QUESTS && g.stageIdx + 1 < DH.STAGES.length) {
      g.questNotes = DH.QUESTS.forStage(DH.STAGES[g.stageIdx + 1].monsterId);
    }
    if (g.phase === "INTRO") { enterZone(); return true; }
    onRender();
    if (g.phase === "QUESTION") runQuestionTimer();
    else if (g.phase === "REVEAL") runRevealTimer();
    return true;
  }

  function storySeen() {
    // "dh_film_seen" (2026-11-30): the opening film replaced the old text pages, so players who saw those
    // ("dh_story_seen") still get the film once.
    try { return localStorage.getItem("dh_film_seen") === "1"; } catch (e) { return false; }
  }

  // Close the prologue: the hero walks out of the gate (the INTRO timer starts counting).
  function releaseIntro() {
    if (!g || g.phase !== "INTRO" || !g.introHold) return;
    g.introHold = false;
    try { localStorage.setItem("dh_film_seen", "1"); } catch (e) { /* ignore */ }
    // The opening film ends at the guild's quest board, so zones skip the walk out of the town gate.
    if (zoneOf(g.stageIdx)) { stopTimer(); enterZone(); return; }
    onRender();
  }

  DH.Game = {
    getChar: function () { return charDraft; },
    releaseIntro: releaseIntro,
    saveChar: saveChar,
    getState: function () { return g; },
    setCallbacks: function (renderCb, tickCb) {
      onRender = function () { saveRun(true); renderCb(); };
      onTick = function () { saveRun(false); tickCb(); };
    },
    getSavedRun: getSavedRun,
    discardSavedRun: discardSavedRun,
    resumeRun: resumeRun,
    exhaustedMult: EXHAUSTED_MULT,
    enterLobby: enterLobby,
    newRun: newRun,
    enterEncounter: enterEncounter,
    startQuestion: startQuestion,
    useCard: useCard,
    useUltimate: useUltimate,
    pickDraft: pickDraft,
    finishAfterBoss: finishAfterBoss,
    enterZone: enterZone,
    startZoneQuest: startZoneQuest,
    startZoneBoss: startZoneBoss,
    backToBoard: backToBoard,
    leaveGuild: leaveGuild,
    enterGuildHall: nextStage,
    pickQuest: pickQuest,
    submitAnswer: submitAnswer,
    enterBattle: enterBattle,
    afterBattle: afterBattle,
    enterReveal: enterReveal,
    afterReveal: afterReveal,
    chooseAction: chooseAction,
    saveRun: saveRun,
    nextStage: nextStage,
    toggleRevPause: function () { if (g) { g.revPaused = !g.revPaused; onRender(); } },
    goSummary: function () { if (g) { g.phase = "SUMMARY"; onRender(); } },
    resetToCreate: function () { stopTimer(); g = null; discardSavedRun(); onRender(); }
  };
})(window);
