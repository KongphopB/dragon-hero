// Building blocks shared by several scenes: top HUD strip, monster rig, monster HP panel, dash maths.
// Scenes reach them as DH.Screens.kit.<name>.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  K.bgFilterStyle = function (m) {
    if (!m || !m.isBoss) return "";
    if (m.phase === 2) return "filter:sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
    if (m.phase === 3) return "filter:brightness(0.62) contrast(1.15) saturate(1.25)";
    return "";
  };

  // Monster = action wrapper (enter / lunge / hurt / dead) > rig with its own idle loop > overlapping layered parts.
  // workInner: extra markup inside a work target's slot (the classroom's work crew, K.workCrewHtml).
  K.monsterHtml = function (m, animClass, extraStyle, workInner) {
    if (m.work) {
      return '<div class="monster-slot work-slot ' + (animClass || "anim-mon-idle") + '" style="' + (extraStyle || "") + '">' +
        '<img class="work-prop" src="' + DH.esc(m.sprite) + '" alt="' + DH.esc(m.name) + '">' +
        (workInner || "") +
        '<div class="monster-shadow"></div></div>';
    }
    var rig = (DH.MONSTER_RIGS && DH.MONSTER_RIGS[m.id]) || { parts: [], fx: [] };
    var fallbackSrc = DH.esc(m.sprite);
    var baseSrc = rig.baseSrc ? DH.esc(rig.baseSrc) : fallbackSrc;
    var baseClip = rig.base ? (' style="clip-path:' + rig.base + '"') : "";
    var mini = m.mini && m.look ? m.look : null;
    var hidden = (mini && mini.hide) || [];
    var parts = (rig.parts || []).filter(function (p) { return hidden.indexOf(p.name) < 0; }).map(function (p) {
      var pSrc = p.src ? DH.esc(p.src) : fallbackSrc;
      var st = "transform-origin:" + (p.pivot || "50% 50%") + ";z-index:" + (p.z || 3) + (p.clip ? ";clip-path:" + p.clip : "");
      return '<img class="mon-part part-' + p.name + '" src="' + pSrc + '" alt="" style="' + st + '">';
    }).join("");
    var fx = (rig.fx || []).map(function (f) {
      return '<span class="mon-fx fx-' + f.name + '" style="left:' + f.left + ';top:' + f.top + '"></span>';
    }).join("");
    var atkSeq = rig.atkSeq || [];
    var seqTag = atkSeq.length ? (" seq-" + atkSeq.length + "f") : "";
    var atkHtml = atkSeq.map(function (src, idx) {
      return '<img class="mon-atk-frame atk-f-' + idx + '" src="' + DH.esc(src) + '?v=9" alt="">';
    }).join("");
    var miniAct = mini ? ' style="scale:' + (Number(mini.size) || 0.6) + ';transform-origin:50% 100%"' : '';
    var miniObj = mini && mini.filter ? ' style="filter:' + DH.esc(mini.filter) + '"' : '';
    return '<div class="monster-slot mon-' + DH.esc(m.id) + seqTag + (mini ? " is-mini" : "") + ' ' + (animClass || "anim-mon-idle") + '" style="' + (extraStyle || "") + '">' +
      '<div class="mon-act"' + miniAct + '>' +
        '<div class="monster-obj mon-rig rig-' + DH.esc(m.id) + (m.isBoss ? " is-boss phase-" + (m.phase || 1) : "") + '" role="img" aria-label="' + DH.esc(m.name) + '"' + miniObj + '>' +
          '<div class="mon-idle-layer"><img class="mon-base" src="' + baseSrc + '" alt=""' + baseClip + '>' + parts + fx + '</div>' +
          atkHtml +
        '</div>' +
      '</div>' +
      '<div class="monster-shadow shadow-' + DH.esc(m.id) + '"' + (mini ? ' style="scale:' + (Number(mini.size) || 0.6) + ';transform-origin:50% 50%"' : '') + '></div>' +
    '</div>';
  };

  // Classroom quest days: the people doing the job around a work target, each at the spot and in the pose
  // the question's forces call for (DH.QuestDays.crewFor). Goes inside the work slot (K.monsterHtml's workInner).
  //   crew: [{ id, name, job, look, pose, side: "L"|"R", flip }]
  K.workCrewHtml = function (crew) {
    var count = {};
    return (crew || []).map(function (c) {
      var n = count[c.side] = (count[c.side] || 0) + 1;
      return '<div class="work-crew side-' + DH.esc(c.side) + ' pose-' + DH.esc(c.pose) + (c.flip ? ' is-flip' : '') + (n > 1 ? ' is-outer' : '') +
        '" data-id="' + DH.esc(c.id || "") + '">' +
        (c.pose === "pull" ? '<i class="crew-rope"></i>' : '') +
        DH.Avatar.render(c.look, c.job, {}) +
        (c.name ? '<div class="actor-tag">' + DH.esc(c.name) + '</div>' : '') +
      '</div>';
    }).join("");
  };

  // Top strip on every in-run screen: hero, hearts, stage / timer text, score, home, mute.
  K.hudBar = function (g, charDraft) {
    var jb = DH.JOBS[charDraft.job] || DH.JOBS.warrior;
    var hs = "";
    for (var i = 0; i < g.maxHearts; i++) hs += i < g.hearts ? "❤️" : "🖤";
    var tired = g.hearts <= 0 && g.phase !== "LOBBY";
    return '<div class="hud-strip">' +
      '<span>' + jb.icon + ' ' + DH.esc(charDraft.name) + ' ' + hs +
        (tired ? ' <b class="hud-tired" title="หัวใจหมด: ดาเมจ ×0.5 จนกว่าจะฟื้น">😵 หมดแรง</b>' : '') +
      '</span>' +
      '<span id="sTimerTxt" style="color:var(--gold)">ด่าน ' + (g.stageIdx + 1) + '/' + DH.STAGES.length + '</span>' +
      '<span style="color:var(--gold)">⚔️ ' + g.score + (g.streak >= 2 ? ' ' + (DH.Combat ? DH.Combat.streakBadge(g.streak) : '· 🔥' + g.streak) : '') + K.homeButtonHtml(g) + K.muteButtonHtml() + '</span>' +
    '</div>';
  };

  K.homeButtonHtml = function (g) {
    var inRun = g && g.phase !== "LOBBY" && g.phase !== "SUMMARY";
    return '<button type="button" class="mute-btn" data-home="' + (inRun ? "run" : "lobby") + '" aria-label="หน้าแรก" title="กลับหน้าแรก">🏠</button>';
  };

  if (global.document && !DH._soloHomeBound) {
    DH._soloHomeBound = true;
    global.document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("[data-home]");
      if (!b) return;
      var msg = b.dataset.home === "run"
        ? "ออกไปหน้าแรก? ความคืบหน้าของรอบนี้ถูกบันทึกไว้แล้ว กลับมาเล่นต่อได้"
        : "ออกไปหน้าแรก?";
      if (global.confirm(msg)) {
        if (DH.Game && DH.Game.saveRun) DH.Game.saveRun(true);
        global.location.href = "classroom/index.html";
      }
    });
  }

  K.muteButtonHtml = function () {
    var on = DH.SFX.isEnabled();
    return '<button type="button" class="mute-btn" data-mute="1" aria-label="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '" title="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '">' + (on ? "🔊" : "🔇") + '</button>';
  };

  // Compact monster HP panel above the question / answer key.
  K.monsterMiniHud = function (m) {
    if (m.work) {
      var done = Math.max(0, Math.min(100, Math.round(100 * (1 - m.hp / Math.max(1, m.maxHp)))));
      return '<div class="mon-mini">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<b style="font-size:0.95rem;color:#fef08a">' + DH.esc(m.subtitle) + '</b>' +
          '<span style="font-size:0.8rem;color:#cbd5e1;font-weight:700">งานเสร็จ ' + done + '%</span>' +
        '</div>' +
        '<div class="hp-track"><div class="hp-fill work-fill" style="width:' + done + '%"></div></div>' +
        K.targetLine(DH.Game.getState()) +
      '</div>';
    }
    var pct = Math.max(0, Math.min(100, 100 * m.hp / Math.max(1, m.maxHp)));
    var bonusHp = (DH.Game.getState() || {}).bossBonusHp || 0;
    return '<div class="mon-mini">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<b style="font-size:0.95rem;color:#fef08a">' + DH.esc(m.name) + (m.isBoss ? ' (เฟส ' + m.phase + '/3)' : '') + (m.isBoss && bonusHp > 0 ? ' <span style="color:#fb923c;font-size:0.78rem">(+' + bonusHp + ' HP)</span>' : '') + '</b>' +
        '<span style="font-size:0.8rem;color:#cbd5e1;font-weight:700">HP ' + m.hp + ' / ' + m.maxHp + '</span>' +
      '</div>' +
      '<div class="hp-track"><div class="hp-fill" style="width:' + pct + '%"></div></div>' +
      K.targetLine(DH.Game.getState()) +
    '</div>';
  };

  // How much damage is still needed to finish this monster, and how hard that is.
  K.targetLine = function (g) {
    if (!g || !g.monster) return "";
    var m = g.monster;
    var unit = m.work ? "แต้มงาน" : "ดาเมจ";
    var left = Math.max(0, m.count - g.qInStage + (g.phase === "QUESTION" ? 1 : 0));
    var cls, txt;
    if (m.hp <= 0) {
      cls = "ok";
      txt = (m.work ? "✅ งานเสร็จแล้ว!" : "🎯 โค่นได้แล้ว!");
    } else if (left === 0) {
      cls = "bad";
      txt = "🎯 ไม่เหลือข้อให้โจมตีแล้ว (ขาดอีก " + m.hp + " " + unit + ")";
    } else {
      var per = Math.ceil(m.hp / left);
      var hint;
      if (per <= m.baseDmg) { cls = "ok"; hint = "ตอบถูกครบก็พอ"; }
      else if (per <= Math.round(m.baseDmg * 1.5)) { cls = "warn"; hint = "ต้องตอบถูกและเร็ว"; }
      else { cls = "bad"; hint = "ต้องตอบถูกเร็ว + ใช้การ์ดดาบคู่"; }
      txt = "🎯 " + (m.isBoss ? "เป้าโค่นมังกร: " : "") + "ขาดอีก " + m.hp + " " + unit + " ใน " + left + " ข้อ (≈" + per + "/ข้อ · " + hint + ")";
    }
    return '<div class="target-line t-' + cls + '">' + txt + '</div>';
  };

  K.hitStop = function (stageEl, delayMs, durMs) {
    if (!stageEl) return;
    var wait = delayMs == null ? 460 : delayMs;
    var hold = durMs == null ? 80 : durMs;
    setTimeout(function () {
      if (!stageEl || !stageEl.isConnected) return;
      stageEl.classList.add("is-hitstop");
      setTimeout(function () {
        if (stageEl) stageEl.classList.remove("is-hitstop");
      }, hold);
    }, wait);
  };

  // Melee dashes and monster lunges should close the actual gap between the two, whatever the screen width.
  K.setDashDistance = function () {
    var stage = document.querySelector(".scene-stage");
    var row = document.querySelector(".actors-row");
    var hero = row && row.querySelector(".avatar-stack");
    var mon = row && row.querySelector(".monster-obj");
    if (!hero || !mon || !stage) return;
    var stR = stage.getBoundingClientRect();
    var rowR = row.getBoundingClientRect();
    var hR = hero.getBoundingClientRect();
    var mR = mon.getBoundingClientRect();
    var gap = mR.left - hR.right;
    var dashY = Math.round((mR.top + mR.height * 0.55) - (hR.top + hR.height * 0.50));
    stage.style.setProperty("--dash", Math.max(30, Math.round(gap + 12)) + "px");
    stage.style.setProperty("--dash-y", dashY + "px");
    stage.style.setProperty("--hero-fx-x", Math.round(hR.left + hR.width * 0.55 - stR.left) + "px");
    stage.style.setProperty("--hero-fx-y", Math.round(hR.top + hR.height * 0.50 - stR.top) + "px");
    stage.style.setProperty("--mon-fx-x", Math.round(mR.left + mR.width * 0.42 - stR.left) + "px");
    stage.style.setProperty("--mon-fx-y", Math.round(mR.top + mR.height * 0.50 - stR.top) + "px");

    var mouth = mon.querySelector(".fx-fire-glow");
    var mPt = mouth ? mouth.getBoundingClientRect() : null;
    var mx = mPt ? (mPt.left + mPt.width / 2 - rowR.left - 8) : (mR.left + mR.width * 0.16 - rowR.left);
    var my = mPt ? (mPt.top + mPt.height / 2 - rowR.top + 4) : (mR.top + mR.height * 0.70 - rowR.top);
    var hx = hR.left + hR.width * 0.52 - rowR.left;
    var hy = hR.top + hR.height * 0.50 - rowR.top;
    var dx = hx - mx;
    var dy = hy - my;
    row.style.setProperty("--mouth-x", Math.round(mx) + "px");
    row.style.setProperty("--mouth-y", Math.round(my) + "px");
    row.style.setProperty("--fire-dx", Math.round(dx) + "px");
    row.style.setProperty("--fire-dy", Math.round(dy) + "px");
    row.style.setProperty("--fire-dist", Math.round(Math.hypot(dx, dy)) + "px");
    row.style.setProperty("--fire-ang", (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + "deg");
  };

  // ---------------------------------------------------------------- story (js/data/story.js)
  function storyOf(m) { return (DH.STORY && DH.STORY.stages[m.zoneId || m.id]) || null; }

  // Chapter opening on the ENCOUNTER card: title, active side-quest, scene, the boss's line, ป้ามิว's quest note.
  K.chapterHtml = function (m, bonusHp, activeQuest, rewardMsg) {
    var S = storyOf(m);
    if (!S) return "";
    var tipWho = (DH.STORY.who && DH.STORY.who.tip) || "🐱 ป้ามิว";
    var tipPic = DH.NPCS ? DH.NPCS.portraitHtml(tipWho, { size: "sm" }) : "";
    var qHtml = "";
    if (activeQuest) {
      var qPic = DH.NPCS ? DH.NPCS.portraitHtml(activeQuest.who, { size: "sm" }) : "";
      qHtml = '<div class="npc-line story-side-quest">' + qPic +
        '<div class="npc-line-body"><b>📋 เควสกิลด์: ' + DH.esc(activeQuest.title) + '</b> — ' + DH.esc(activeQuest.flavour) +
          (rewardMsg ? '<div class="story-q-rew">' + DH.esc(rewardMsg) + '</div>' : '') +
        '</div></div>';
    }
    var tipHtml = '<div class="npc-line story-hooky">' + tipPic +
        '<div class="npc-line-body"><b>' + DH.esc(tipWho) + ':</b> ' + DH.esc(S.hooky) + '</div>' +
      '</div>';
    // Zones (js/data/zones.js): a quest card shows only its own story; the zone boss shows the boss line + tip.
    if (m.questId) {
      var npc = DH.NPCS ? DH.NPCS.resolve(m.who) : null;
      var npcPic = DH.NPCS ? DH.NPCS.portraitHtml(m.who, { size: "sm" }) : "";
      return '<div class="story-chapter">' +
        '<div class="story-title">' + DH.esc(m.subtitle) + ' <span class="story-step">' + (m.work ? "งานเควส" : "เควสล่า") + '</span></div>' +
        '<div class="npc-line story-trail">' + npcPic +
          '<div class="npc-line-body">' + (npc ? '<b>' + DH.esc(npc.name) + ':</b> ' : '') + DH.esc(m.open) + '</div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="story-chapter">' +
      '<div class="story-title">📖 ' + DH.esc(S.title) + (m.zoneBoss ? ' <span class="story-step">บอสประจำเขต</span>' : '') + '</div>' +
      (m.zoneBoss ? '' : qHtml) +
      (m.zoneBoss ? (bonusHp > 0 && S.openBonus ? '<div class="story-open">' + DH.esc(S.openBonus) + '</div>' : '')
             : '<div class="story-open">' + DH.esc(S.open) + (bonusHp > 0 && S.openBonus ? " " + DH.esc(S.openBonus) : "") + '</div>') +
      '<div class="story-boss">💬 "' + DH.esc(S.boss) + '"</div>' +
      tipHtml +
    '</div>';
  };

  // One story line after a monster falls ("win") or runs away ("escape").
  K.storyLine = function (m, kind) {
    var S = storyOf(m);
    return S && S[kind] ? '<div class="story-line">' + DH.esc(S[kind]) + '</div>' : "";
  };

  // The ending: "win", "eat" or "burn" — with speaker NPC portrait (T40).
  K.endingHtml = function (kind) {
    var E = DH.STORY && DH.STORY.endings;
    if (!E || !E[kind]) return "";
    var isWin = kind === "win";
    var who = isWin ? ((DH.STORY.who && DH.STORY.who.sage) || "🐻 หัวหน้าบรุน") : ((DH.STORY.who && DH.STORY.who.retry) || "🐱 ป้ามิว");
    var pic = DH.NPCS ? DH.NPCS.portraitHtml(who, { size: "md" }) : "";
    var line = isWin ? E.sage : E.retry;
    return '<div class="story-line">' + DH.esc(E[kind]) + '</div>' +
      '<div class="npc-line story-ending-npc">' + pic +
        '<div class="npc-line-body"><b>' + DH.esc(who) + ':</b> "' + DH.esc(line) + '"</div>' +
      '</div>';
  };

  // ---------------------------------------------------------------- battle-beat lab (index.html?lab=1)
  var beatEnvP = null, beatEnvKey = "";

  // Hero sprite + monster puppets for the battle stage, built once per look/job.
  K.beatEnv = function () {
    var ch = DH.Game.getChar(), key = ch.job + "|" + JSON.stringify(ch.look);
    if (!beatEnvP || key !== beatEnvKey) {
      beatEnvKey = key;
      var puppets = {};
      beatEnvP = Promise.all([DH.Stage.hero(ch.look, ch.job)].concat(Object.keys(DH.MONSTERS).map(function (id) {
        return DH.Puppet.load(DH.MONSTERS[id]).then(function (p) { puppets[id] = p; });
      }))).then(function (r) { return { hero: r[0], job: ch.job, puppets: puppets }; });
    }
    return beatEnvP;
  };

  // Mount the scene make(env) in #hostId once the stage is ready (ignored if the screen moved on).
  K.mountBeat = function (hostId, make, opts) {
    K.beatEnv().then(function (env) {
      var host = document.getElementById(hostId);
      if (host) DH.Stage.mount(host, make(env), opts);
    });
  };

  // Reveal: the 3 actions with right/wrong, the player's pick, and Hooky's reason for each.
  K.actionsReviewHtml = function (q, chosenId, job) {
    return '<div class="beat-review"><div class="beat-review-head">🦉 ฮูกี้: ทำไมท่านี้ถึงได้ผล?</div>' +
      q.actions.map(function (a) {
        var mine = a.id === chosenId;
        return '<div class="beat-review-row ' + (a.ok ? "is-ok" : "is-bad") + (mine ? " is-mine" : "") + '">' +
          '<b>' + (a.ok ? "✔" : "✘") + ' ' + DH.esc(DH.Beats.actionLabel(a, job)) + (mine ? ' <span>← ที่คุณเลือก</span>' : '') + '</b>' +
          '<div>' + DH.esc(a.why) + '</div></div>';
      }).join("") +
      (chosenId ? '' : '<div class="beat-review-row is-bad is-mine"><b>⏰ ไม่ได้เลือกท่า</b><div>หมดเวลาก่อนเลือก นับเป็นท่าที่พลาด</div></div>') +
    '</div>';
  };

  // Used outside the scene files (creator, preview.html).
  DH.Screens.monsterHtml = K.monsterHtml;
  DH.Screens.muteButtonHtml = K.muteButtonHtml;
  DH.Screens.setDashDistance = K.setDashDistance;
})(window);
