// Student phone during a class game. The big picture is on the projector; the phone is for
// answering, seeing your own result, and knowing your damage and rank.
//   DH.PlayGame.show(view, { send, me })   view = the server's "game" message for this student
(function () {
  var DH = window.DH, PT = DH.PlayTactics;
  var v = null, ctx = null, skew = 0, tick = 0;
  var draft = {}, draftQn = 0, board = null, sentQn = 0;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return DH.esc(s); }
  function app() { return $("app"); }
  function left(ts) { return Math.max(0, (ts - (Date.now() + skew)) / 1000); }

  function partyBar() {
    var mp = v.myParty;
    if (!mp) return "";
    var pct = Math.max(0, Math.min(100, Math.round(100 * mp.hp / Math.max(1, mp.maxHp))));
    var cls = "pg-pt-bar" + (mp.loneWolf ? " is-wolf" : "") + (mp.downed ? " is-down" : (pct <= 34 ? " is-low" : ""));
    var title = mp.loneWolf
      ? "🐺 ฉายเดี่ยว"
      : "🛡️ " + esc(mp.name) + (mp.rank ? " <small>#" + mp.rank + "</small>" : "");
    var badge = "";
    if (mp.downed) badge = '<span class="pg-pt-tag is-down">💥 ล้ม ×0.5</span>';
    else if (mp.loneWolf) badge = '<span class="pg-pt-tag' + (mp.shieldUsed ? " is-used" : " is-ok") + '">' + (mp.shieldUsed ? "🛡️ ใช้เกราะแล้ว" : "🛡️ เกราะพร้อม") + '</span>';
    else if (mp.mageBuff) badge = '<span class="pg-pt-tag is-mage">🔮 ×1.15</span>';
    return '<div class="' + cls + '">' +
      '<span class="pg-pt-nm">' + title + '</span>' +
      '<span class="pg-pt-track"><i style="width:' + pct + '%"></i></span>' +
      '<span class="pg-pt-hp">❤️ ' + mp.hp + '/' + mp.maxHp + '</span>' +
      badge +
    '</div>';
  }

  function partyRevealBox() {
    var mp = v.myParty;
    if (!mp) return "";
    var last = mp.last || {};
    var rows = [];
    if (!mp.loneWolf && last.comboFired) {
      rows.push('<div class="pg-pt-ev is-combo">⚡ <b>ปาร์ตี้ติดคอมโบ!</b> ดาเมจทั้งทีม <b>×' + last.comboMult + '</b></div>');
    } else if (!mp.loneWolf && last.comboShort > 0) {
      rows.push('<div class="pg-pt-ev is-combo-miss">⚡ ขาดอีก <b>' + last.comboShort + '</b> คนจะติดคอมโบ!</div>');
    }
    if (last.sweep) {
      if (!mp.loneWolf) {
        if (last.sweepLoss > 0) rows.push('<div class="pg-pt-ev is-sweep">⚠️ ท่าใหญ่: ปาร์ตี้ −' + last.sweepLoss + ' HP</div>');
        else rows.push('<div class="pg-pt-ev is-knight">🛡️ ท่าใหญ่: อัศวินกันให้ปาร์ตี้ครบ!</div>');
      } else if (last.sweepLoss > 0) {
        rows.push('<div class="pg-pt-ev is-sweep">⚠️ ท่าใหญ่: คุณ −' + last.sweepLoss + ' HP</div>');
      }
    }
    if (last.savedBy && !last.shielded) rows.push('<div class="pg-pt-ev is-knight">🛡️ <b>' + esc(last.savedBy) + '</b> ใช้โล่อัศวินกันให้คุณ! (ไม่เสีย HP ปาร์ตี้ · สตรีคไม่หลุด)</div>');
    if (last.shielded) rows.push('<div class="pg-pt-ev is-wolf">🐺 <b>เกราะฉายเดี่ยว</b>กันพลาดให้คุณ! (ไม่เสีย HP · สตรีคไม่หลุด)</div>');
    if (last.mageBuffUsed) rows.push('<div class="pg-pt-ev is-mage">🔮 ได้รับคอมโบนักเวทปาร์ตี้ <b>×1.15</b> ในข้อนี้!</div>');
    if (last.downedUsed) rows.push('<div class="pg-pt-ev is-down">💥 กำลังล้ม (ดาเมจ ×0.5 จนถึงด่านถัดไป)</div>');
    if (!mp.loneWolf && mp.mageBuff) rows.push('<div class="pg-pt-ev is-mage">🔮 นักเวทในปาร์ตี้ปลุกคอมโบ! ข้อหน้าปาร์ตี้ดาเมจ ×1.15</div>');
    if (!rows.length) return "";
    return '<div class="pg-pt-rev">' + rows.join("") + '</div>';
  }

  function soloSweepReveal(passed) {
    if (v.myParty || !v.sweep || !v.tac || !v.tac.last) return "";
    if (v.tac.last.lost) return '<div class="pg-pt-rev"><div class="pg-pt-ev is-sweep">⚠️ ท่าใหญ่: เสีย −' + v.tac.last.lost + ' หัวใจ</div></div>';
    if (passed) return '<div class="pg-pt-rev"><div class="pg-pt-ev is-knight">🛡️ ท่าใหญ่: วาด FBD ถูก กันไว้ได้!</div></div>';
    return "";
  }

  function hud() {
    var me = ctx.me(), jb = DH.JOBS[me.job] || DH.JOBS.warrior;
    var st = (v.streak >= 2 && DH.Combat) ? ' ' + DH.Combat.streakBadge(v.streak) : '';
    return '<div class="pg-hud">' +
      '<span class="pg-me">' + jb.icon + ' ' + esc(me.name) + (v.tac ? ' ' + PT.hearts(v.tac) : '') + st + '</span>' +
      (v.self && v.stageIdx != null ? '<span class="pg-stagechip">ด่าน ' + (v.stageIdx + 1) + '/' + v.stages + '</span>' : '') +
      (v.day ? '<span class="pg-stagechip">วันที่ ' + v.day.no + ' · ฉาก ' + (v.day.scene.idx + 1) + '/' + v.day.scene.total + '</span>' : '') +
      '<span class="pg-score">⚔️ ' + (v.score || 0).toLocaleString() + '</span>' +
      (v.rank ? '<span class="pg-rank">#' + v.rank + '<small>/' + v.players + '</small></span>' : '') +
    '</div>' + partyBar();
  }

  function monsterMini() {
    var m = v.monster;
    if (!m) return "";
    var pct = Math.max(0, Math.min(100, 100 * m.hp / Math.max(1, m.maxHp)));
    return '<div class="pg-mon"><b>' + esc(m.name.split(" (")[0]) + '</b><div class="pg-mon-track"><i' + (m.work ? ' class="work-fill"' : '') + ' style="width:' + pct + '%"></i></div><span>' + (m.work ? 'แต้มงาน ' : 'HP ') + m.hp.toLocaleString() + '</span></div>';
  }

  function hero(opts) { var me = ctx.me(); return '<div class="pg-hero">' + DH.Avatar.render(me.look, me.job, opts || {}) + '</div>'; }

  // ---------------------------------------------------------------- per phase
  // Like single-player: your own hero faces the monster; the question only opens when the teacher starts it.
  function onStage(sceneHtml, text, cls, extra) {
    return hud() + sceneHtml + '<div class="rpg-card pg-cap' + (cls ? " " + cls : "") + '">' + text + (extra || "") + '</div>';
  }
  function scene(o) { return DH.PlayScene.html(v, ctx.me(), o); }
  function monName() { return esc(v.monster.name.split(" (")[0]); }
  function storyOf(m) { return (DH.STORY && m && DH.STORY.stages[m.id]) || null; }
  function storyLine(kind) {
    var S = storyOf(v.monster);
    return S && S[kind] ? '<div class="pg-story"><span>📖 ' + esc(S[kind]) + '</span></div>' : '';
  }
  var WAIT_Q = '<div class="pg-waitq">⏳ รอครูกดเริ่มทำโจทย์ แล้วโจทย์จะขึ้นที่นี่</div>';
  // Self-paced mode: the student moves on with their own button instead of waiting for the teacher.
  function goBtn(label, disabled) {
    return '<button type="button" class="btn-pri pg-go" id="pgNext"' + (disabled ? " disabled" : "") + '>' + label + '</button>';
  }

  function rankCard() {
    var mv = v.move > 0 ? '<span class="pg-up">▲ ขึ้น ' + v.move + ' อันดับ</span>' : (v.move < 0 ? '<span class="pg-down">▼ ลง ' + (-v.move) + ' อันดับ</span>' : '');
    return '<div class="pg-rankrow' + (v.rank && v.rank <= 3 ? " rank-frame-" + v.rank : "") + '">' +
      '<span>อันดับของคุณ</span><b class="pg-bigrank">#' + v.rank + '<small>/' + v.players + '</small></b>' + mv +
      '<div class="pg-total">ดาเมจสะสม ⚔️ ' + v.score.toLocaleString() + (v.lastDmg ? ' <small>(+' + v.lastDmg.toLocaleString() + ')</small>' : '') + '</div>' +
      (v.streak >= 2 ? '<div class="pg-streak">🔥 ถูกติดกัน ' + v.streak + ' ข้อ</div>' : '') +
    '</div>';
  }

  // Quest days: the day's quest and this scene, from v.day.
  function questHead() {
    var d = v.day;
    return '<div class="pg-story"><b>' + esc(d.quest.icon || "📋") + ' ' + esc(d.quest.title) + ' · ฉาก ' + (d.scene.idx + 1) + '/' + d.scene.total + '</b>' +
      (d.scene.line ? '<span>📖 ' + esc(d.scene.line) + '</span>' : '') + '</div>';
  }
  function questEncounter() {
    var m = v.monster;
    return onStage(scene({ monAnim: "anim-mon-enter" }), questHead() +
      (m.work ? '🛠️ <b>งาน:</b> ' + esc(m.name) + '<div class="pg-sub">' + m.count + ' ข้อ · ทั้งห้องช่วยกันทำให้เสร็จ</div>'
              : (m.isBoss ? '🔥 <b>บอสใหญ่ปรากฏตัว!</b> ' : '⚠️ <b>พบศัตรูขวางทาง!</b> ') + monName() + '<div class="pg-sub">ต้องสู้ ' + m.count + ' ข้อ · ทั้งห้องช่วยกันตี</div>'),
      m.isBoss ? "is-boss" : "", WAIT_Q);
  }

  var SCREENS = {
    DAY_START: function () {
      var d = v.day;
      return onStage(scene({ monAnim: "anim-mon-enter", walking: true }),
        '☀️ <b>วันที่ ' + d.no + ' · ' + esc(d.quest.title) + '</b><div class="pg-sub">ดูเรื่องบนจอหน้าห้อง</div>');
    },
    SCENE_DONE: function () {
      var done = v.sceneResult === "done", m = v.monster;
      return onStage(scene({ monAnim: m.work ? (done ? "anim-mon-idle work-done" : "anim-mon-idle work-fail") : "anim-mon-idle" }),
        (done ? '✅ <b>ผ่านฉากนี้แล้ว!</b>' : '😅 <b>ทำได้บางส่วน ไปต่อกันเถอะ</b>') + rankCard(), done ? "is-good" : "is-warn", WAIT_Q);
    },
    DAY_END: function () {
      var d = v.day, win = d.result === "win";
      return onStage(scene({ heroAnim: win ? "anim-walk" : "" }),
        '🌙 <b>จบวันที่ ' + d.no + '</b>' +
        '<div class="pg-story"><span>📖 ' + esc(win ? d.quest.win : d.quest.fail) + '</span></div>' +
        '<div class="pg-sub">' + (d.n < d.of ? 'พรุ่งนี้มีเควสใหม่รออยู่' : 'จบคาบนี้แล้ว') + '</div>', win ? "is-good" : "is-warn");
    },
    INTRO: function () {
      var me = ctx.me();
      return hud() +
        '<div class="scene-stage pg-stage"><div class="crane-world"><img class="crane-bg" src="../assets/bg/bg_depart_crane.webp" alt="">' +
          '<div class="crane-walker">' + DH.Avatar.render(me.look, me.job, { walking: true, backView: true }) + '</div></div><div class="scene-scrim"></div></div>' +
        '<div class="rpg-card pg-cap">🎬 <b>' + esc(me.name) + '</b> ' + esc(DH.STORY.depart) + '<div class="pg-sub">📖 ฟังเรื่องเล่าบนจอหน้าห้อง</div></div>';
    },
    ENCOUNTER: function () {
      if (v.day) return questEncounter();
      var m = v.monster, S = storyOf(m);
      var chapter = S ? '<div class="pg-story"><b>📖 ' + esc(S.title) + '</b>' + (v.self ? '<span>' + esc(S.open) + '</span>' : '') +
        '<span class="pg-boss-line">💬 "' + esc(S.boss) + '"</span>' + (v.self ? '<span>' + esc((DH.STORY.who && DH.STORY.who.tip) || "🐱 ป้ามิว") + ': ' + esc(S.hooky) + '</span>' : '') + '</div>' : '';
      if (v.self) {
        return onStage(scene({ monAnim: "anim-mon-enter" }), chapter +
          (m.isBoss ? '🔥 <b>ถึงถ้ำมังกรแล้ว!</b> ' + monName() : '⚠️ <b>พบศัตรูขวางทาง!</b> ' + monName()) +
          '<div class="pg-sub">ด่าน ' + (v.stageIdx + 1) + '/' + v.stages + ' · ต้องสู้ ' + m.count + ' ข้อ' + (m.isBoss ? '' : ' · ทำตามจังหวะของคุณเอง') + '</div>',
          m.isBoss ? "is-boss" : "", goBtn(m.isBoss ? "🔥 บุกถ้ำมังกร!" : "⚔️ เริ่มสู้!"));
      }
      return onStage(scene({ monAnim: "anim-mon-enter" }), chapter +
        (m.isBoss ? '🔥 <b>บอสใหญ่ปรากฏตัว!</b> ' : '⚠️ <b>พบศัตรูขวางทาง!</b> ') + monName() + '<div class="pg-sub">ต้องสู้ ' + m.count + ' ข้อ · ทั้งห้องช่วยกันตี</div>',
        m.isBoss ? "is-boss" : "", WAIT_Q);
    },
    QUESTION: question,
    REVEAL: reveal,
    BATTLE: function () {
      var b = DH.PlayScene.battle(v, ctx.me());
      return onStage(b.scene, b.text, b.good ? "is-good" : "is-bad", v.self ? goBtn("ต่อไป ▶") : "");
    },
    BOARD: function () {
      return onStage(scene({}), rankCard(), "", WAIT_Q);
    },
    MON_DEFEAT: function () {
      return onStage(scene({ monAnim: "anim-mon-dead", heroAnim: "anim-walk" }),
        '💥 <b>โค่น ' + monName() + ' สำเร็จ!</b>' + (v.day ? '' : storyLine("win")) + '<div class="pg-sub">' +
          (v.tac ? (v.draftPicked ? "รอเพื่อนเลือกการ์ด แล้วครูจะพาไปด่านต่อไป" : "เลือกการ์ดรางวัลก่อนไปด่านต่อไป") : "ทั้งห้องช่วยกันได้เยี่ยม รอครูพาไปด่านต่อไป") + '</div>',
        "is-good", (v.tac ? PT.draftHtml(v) : "") + (v.self ? goBtn("ไปด่านต่อไป ▶", v.tac && v.draft && !v.draftPicked) : ""));
    },
    MON_ESCAPE: function () {
      return onStage(scene({ monAnim: "anim-mon-flee" }),
        '💨 <b>' + monName() + ' หนีไปได้!</b>' + storyLine("escape") + '<div class="pg-sub">เลือดที่เหลือไปเพิ่มให้มังกรบอส ต้องตีให้แรงขึ้น!</div>', "is-warn", v.self ? goBtn("ไปด่านต่อไป ▶") : "");
    },
    VICTORY: function () {
      return onStage(scene({ monAnim: "anim-mon-dead", heroAnim: "anim-walk", bgStyle: "filter:brightness(0.95)" }),
        (v.self ? '🎉 <b>ชัยชนะ!</b> คุณโค่นมังกรเพลิงบรรพกาลได้สำเร็จ!' : '🎉 <b>ชัยชนะ!</b> ห้องเราโค่นมังกรเพลิงบรรพกาลได้สำเร็จ!<div class="pg-sub">ดูจอหน้าห้อง ใครคือฮีโร่ของห้อง?</div>') +
          '<div class="pg-story"><span>📖 ' + esc(DH.STORY.endings.win) + '</span></div>',
        "is-good", v.self ? goBtn("🏁 จบการผจญภัย ▶") : "");
    },
    DEFEAT: function () {
      var eat = v.defeatFate === "eat";
      return onStage(scene({ monAnim: "anim-mon-lunge", heroAnim: "anim-hurt", bgStyle: "filter:brightness(0.65) saturate(1.3)",
          overlay: '<div class="' + (eat ? "dragon-eat-overlay" : "dragon-fire-overlay") + '"></div>' }),
        (eat ? '🐉 <b>พ่ายแพ้…</b> ดาเมจไม่พอ ถูกมังกรกลืนลงท้อง!' : '🔥 <b>พ่ายแพ้…</b> ดาเมจไม่พอ ถูกเปลวไฟมังกรเผาวอด!') +
        '<div class="pg-story"><span>' + esc((DH.STORY.who && DH.STORY.who.retry) || "🐱 ป้ามิว") + ': "' + esc(DH.STORY.endings.retry) + '"</span></div>' +
        (v.self ? '' : '<div class="pg-sub">ดูจอหน้าห้องเพื่อดูอันดับ</div>'), "is-bad", v.self ? goBtn("🏁 จบการผจญภัย ▶") : "");
    },
    DONE: function () {
      var me = v.me || {};
      return onStage(scene({ monAnim: v.result === "win" ? "anim-mon-dead" : "anim-mon-idle" }),
        '🏁 <b>จบการผจญภัยของคุณแล้ว!</b> ' + (v.result === "win" ? "ปราบมังกรสำเร็จ 🐉✅" : "มังกรยังไม่ล้ม") +
        '<div class="pg-stats pg-stats-sm"><span>⚔️ ' + (v.score || 0).toLocaleString() + '<small>ดาเมจรวม</small></span>' +
          '<span>#' + v.rank + '<small>อันดับตอนนี้</small></span>' +
          '<span>' + Math.round(100 * (me.acc || 0)) + '%<small>แม่นยำ</small></span></div>' +
        '<div class="pg-waitq">⏳ รอเพื่อนเล่นให้จบ (' + v.doneCount + '/' + v.doneOf + ' คน) หรือครูกดจบเกม</div>', v.result === "win" ? "is-good" : "");
    },
    FINAL: finalScreen,
    SUMMARY: finalScreen
  };

  function timerBar() {
    if (!v.timeTotal) return "";
    var cls = "pg-matk" + (v.sweep ? " is-sweep" : "");
    var lbl = v.monster && v.monster.work ? "⏱ เวลาทำงาน" : (v.sweep ? "⚠️ ท่าใหญ่กำลังชาร์จ!" : "⚔️ มอนกำลังชาร์จ");
    return '<div class="' + cls + '" id="pgAtkWrap">' +
      '<div class="pg-matk-top"><b id="pgAtkLbl">' + lbl + '</b><span id="pgAtkBonus">⚡ +50%</span><b id="pgTsec"></b></div>' +
      '<div class="pg-matk-track"><i id="pgTbar" style="width:0%"></i><span class="matk-crit-mark"></span></div>' +
    '</div>';
  }

  function question() {
    var q = v.q;
    if (v.answered || sentQn === v.qNum) {
      return hud() + timerBar() +
        '<div class="rpg-card pg-watch pg-sent"><div class="pl-big-ico">✅</div><b>ส่งคำตอบแล้ว!</b>' +
        (v.retry && v.retry.letGo ? '<span>' + esc(v.retry.text) + '</span>' : '') + '<span>รอเพื่อนส่งให้ครบ <b id="pgCount">' + (v.count || 0) + '/' + v.players + '</b></span>' + hero({ large: true }) + '</div>';
    }
    var me = ctx.me();
    var qCard = '<div class="rpg-card pg-q">' +
        '<div class="pg-qhead"><span>📜 ข้อ ' + v.qNum + '/' + v.qTotal + '</span><span class="su-chip">' + esc(q.lv) + '</span><span class="su-chip">' + esc(q.tg) + '</span></div>' +
        '<p class="pg-qtext">' + esc(q.t) + '</p>' +
        '<div id="pgBoard"></div>' +
        retryBox() +
        '<button type="button" class="btn-pri" id="pgSubmit" style="width:100%;margin-top:8px">' + (v.retry ? '🔁 ส่งอีกครั้ง' : (v.monster && v.monster.work ? '🛠️ ส่งคำตอบ!' : '⚔️ ส่งคำตอบ!')) + '</button>' +
      '</div>';
    var tacHtml = v.tac ? PT.intentBar(v.tac) + PT.ultBar(v.tac, me.job) + PT.hand(v.tac) : '';
    return hud() + monsterMini() + timerBar() +
      (!v.timeTotal && v.sweep ? '<div class="pg-sweep">⚠️ <b>มอนกำลังชาร์จท่าใหญ่!</b> วาด FBD ถูก = โดนน้อยลง</div>' : '') +
      tacHtml + qCard;
  }

  // Work scene, after a wrong send: the arrows stay, a box says what to check (no hint after the 1st miss).
  function retryBox() {
    var r = v.retry;
    if (!r || r.letGo) return "";
    return '<div class="pg-sweep pg-retry" id="pgRetry">' + (r.tries >= 2 ? '💡 ' : '') + esc(r.text) +
      ' <small>(ลองครั้งที่ ' + (r.tries + 1) + ')</small></div>';
  }

  function resultTitle(mine) {
    if (!mine) return ["⏱", "หมดเวลา · ไม่ได้ส่งคำตอบ", "bad"];
    if (mine.acc >= 0.999) return mine.crit ? ["⚡", "CRIT! ถูกครบและไว (×1.3)", "ok"] : ["⚔️", "ถูกครบ! โจมตีเต็มแรง", "ok"];
    if (mine.acc >= 0.5) return ["🟡", "ถูกบางส่วน (" + Math.round(mine.acc * 100) + "%)", "part"];
    return ["💥", "ยังไม่ถูก", "bad"];
  }

  function reveal() {
    var mine = v.mine, t = resultTitle(mine);
    var passed = !!(mine && mine.acc >= 0.5);
    var storyOutcome = v.q ? (passed ? v.q.win : v.q.lose) : "";
    return hud() +
      '<div class="rpg-card pg-res is-' + t[2] + '">' +
        '<div class="pg-res-head"><b>' + t[0] + ' ' + t[1] + '</b><b class="pg-dmg">' + (mine && mine.dmg ? '+' + mine.dmg.toLocaleString() : '+0') + ' ดาเมจ</b></div>' +
        (storyOutcome ? '<div class="rev-story ' + (passed ? "is-win" : "is-lose") + '">📖 ' + esc(storyOutcome) + '</div>' : '') +
        (mine ? '<div class="pg-res-sub">ตอบใน ' + mine.secs + ' วิ · ' + (v.myAcc ? 'ความแม่นยำของคุณตอนนี้ ' : 'ห้องนี้ถูกเฉลี่ย ') + Math.round(v.classAcc * 100) + '%</div>' : '') +
        (v.tac ? PT.revealLog(v.tac, ctx.me().job) : '') +
        soloSweepReveal(passed) +
        partyRevealBox() +
        '<div id="pgRevBoard"></div>' +
        (mine ? '<ul class="fb-list">' + mine.rows.map(function (row) {
          if (row.header) return '<li style="color:var(--accent);font-weight:800">' + esc(row.header) + '</li>';
          var fn = (DH.FORCES[row.force] && DH.FORCES[row.force].n) || row.force;
          var ok = row.status === "ok";
          return '<li style="color:' + (ok ? "#4ade80" : "#f87171") + '">' + (ok ? "✓" : "✗") + ' ' + esc(fn) + ' — ' + esc(row.msg) + '</li>';
        }).join("") + '</ul>' : '') +
        '<p class="pg-why">' + esc(v.q.why).replace(/\n/g, "<br>") + '</p>' +
        (v.self ? goBtn("⚔️ ไปฉากต่อสู้ ▶") : '') +
      '</div>';
  }

  function phoneCurveHtml(me) {
    if (!DH.Mastery || !me) return "";
    var pts = DH.Mastery.rollingAccuracy(me.log || [], 3);
    var tel = me.telemetry || { avgMs: 0, avgEdits: 0, count: 0 };
    return '<div class="rpg-card pg-curve">' +
      '<div class="lc-head"><h3>📈 กราฟพัฒนาการของคุณ</h3><span class="lc-key">🟢 ผ่าน · 🔴 พลาด</span></div>' +
      DH.Mastery.chartSvg(pts) +
      DH.Mastery.topicBadgesHtml(me.tiers || {}) +
      '<div class="lc-legend">🟢 คล่องแล้ว · 🔵 ถูกแล้ว รอวัดซ้ำ · 🟡 กำลังดีขึ้น · 🔴 ยังไม่นิ่ง · ⚪ ยังไม่เจอ</div>' +
      (tel.count ? '<div class="lc-meta">⏱ เฉลี่ย ' + (tel.avgMs / 1000).toFixed(1) + ' วิ/ข้อ · ✏️ แก้ลูกศรเฉลี่ย ' + tel.avgEdits + ' ครั้ง/ข้อ</div>' : '') +
    '</div>';
  }

  function finalScreen() {
    var me = v.me || {}, place = v.rank;
    var medal = place === 1 ? "🥇" : place === 2 ? "🥈" : place === 3 ? "🥉" : "⚔️";
    return hud() +
      '<div class="rpg-card pg-final' + (place && place <= 3 ? " rank-frame-" + place : "") + '">' +
        '<div class="pg-final-top">' + (v.self
          ? (v.myResult === "win" ? "🎉 คุณปราบมังกรสำเร็จ!" : (v.myResult === "lose" ? "🐉 มังกรของคุณยังไม่ล้ม ครั้งหน้าเอาใหม่!" : "⏹ ครูจบเกมก่อนคุณเล่นจบ"))
          : v.result === "days" ? "🌙 จบ " + (v.day ? v.day.of : "") + " วันของเควสแล้ว!"
          : (v.result === "win" ? "🎉 ห้องเราปราบมังกรสำเร็จ!" : "🐉 มังกรยังไม่ล้ม ครั้งหน้าเอาใหม่!")) + '</div>' +
        hero({ large: true }) +
        '<b class="pg-bigrank">' + medal + ' อันดับ ' + place + '<small>/' + v.players + '</small></b>' +
        (v.myParty ? (v.myParty.loneWolf
          ? '<div class="pg-final-pt is-wolf">🐺 ฉายเดี่ยว (จัดอันดับในตารางเดี่ยว 1v1)</div>'
          : '<div class="pg-final-pt">🛡️ ปาร์ตี้ <b>' + esc(v.myParty.name) + '</b> · อันดับ #' + (v.myParty.rank || '-') + ' (เฉลี่ย ⚔️ ' + (v.myParty.avgScore || 0).toLocaleString() + '/คน)</div>') : '') +
        '<div class="pg-stats"><span>⚔️ ' + (v.score || 0).toLocaleString() + '<small>ดาเมจรวม</small></span>' +
          '<span>' + (me.correct || 0) + '/' + (me.answered || 0) + '<small>ถูกครบ</small></span>' +
          '<span>' + Math.round(100 * (me.acc || 0)) + '%<small>แม่นยำ</small></span></div>' +
      '</div>' +
      phoneCurveHtml(me) +
      '<div class="rpg-card pg-mistakes"><h3>🧠 จุดที่คุณควรระวัง</h3>' +
        (!(me.answered > 0)
          ? '<p style="color:var(--mute,#94a3b8);font-weight:600">ยังไม่ได้ส่งคำตอบในเกมนี้ ครั้งหน้าลองตอบดูนะ!</p>'
          : ((me.mistakes || []).length ? me.mistakes.map(function (m) {
              return '<div class="pg-mis"><b>⚠️ ' + esc(m.label) + '</b> <span class="su-chip">' + m.count + ' ครั้ง</span><div>💡 ' + esc(m.tip) + '</div></div>';
            }).join("") : '<p style="color:#86efac;font-weight:700">🌟 ไม่มีจุดผิดซ้ำเลย เยี่ยมมาก!</p>')) +
      '</div>' +
      '<div class="pg-tip">ครูอาจกดเล่นอีกรอบ รอที่หน้านี้ได้เลย</div>';
  }

  // ---------------------------------------------------------------- wiring per phase
  function afterDraw() {
    if (v.phase === "QUESTION" && $("pgBoard")) {
      if (draftQn !== v.qNum) { draft = {}; draftQn = v.qNum; }
      var q = JSON.parse(JSON.stringify(v.q));
      board = window.FBD.mount($("pgBoard"), q, Object.assign({
        biome: v.monster && v.monster.id,
        initialState: Object.keys(draft).length ? draft : undefined,
        onChange: function (st) { draft = st; }
      }, v.tac ? PT.boardOpts(v.tac, q) : {}));
      document.querySelectorAll("[data-card]").forEach(function (b) {
        b.onclick = function () { b.disabled = true; ctx.send({ t: "card", qn: v.qNum, idx: Number(b.dataset.card), cid: b.dataset.cid }); };
      });
      if ($("ptUlt")) $("ptUlt").onclick = function () { $("ptUlt").disabled = true; ctx.send({ t: "ult", qn: v.qNum }); };
      $("pgSubmit").onclick = function () {
        var place = board ? board.getState() : draft;
        var meta = (board && board.getMeta) ? board.getMeta() : ((place && place._meta) || {});
        sentQn = v.qNum;
        draft = place;      // a work scene may send it back for another try: keep the arrows
        ctx.send({ t: "answer", qn: v.qNum, place: place, edits: meta.edits || 0, firstMs: meta.firstMs != null ? meta.firstMs : null });
        if (navigator.vibrate) navigator.vibrate(30);
        draw();
      };
    }
    if ($("pgNext")) $("pgNext").onclick = function () { $("pgNext").disabled = true; ctx.send({ t: "next" }); };
    if (v.phase === "MON_DEFEAT") {
      document.querySelectorAll("[data-draft]").forEach(function (b) {
        b.onclick = function () {
          document.querySelectorAll("[data-draft]").forEach(function (x) { x.disabled = true; });
          ctx.send({ t: "draft", cid: b.dataset.draft });
        };
      });
    }
    if (v.phase === "REVEAL" && $("pgRevBoard")) {
      window.FBD.mount($("pgRevBoard"), v.q, {
        biome: v.monster && v.monster.id,
        readOnly: true,
        initialState: v.mine ? v.mine.place : {},
        revealData: { revealMode: "key" }
      });
    }
  }

  function draw() {
    var f = SCREENS[v.phase];
    if (!f) return;
    document.body.classList.remove("danger-edge");
    app().innerHTML = '<div class="pg">' + f() + '</div>';
    if (app().querySelector(".actors-row")) DH.PlayScene.after();
    afterDraw();
    clock();
  }

  function clock() {
    var bar = $("pgTbar"), sec = $("pgTsec"), wrap = $("pgAtkWrap"), bonus = $("pgAtkBonus");
    if (!bar || !v.timeTotal) { document.body.classList.remove("danger-edge"); return; }
    var s = left(v.endsAt);
    var rem = Math.max(0, Math.min(1, s / v.timeTotal));
    var fill = 1 - rem;
    var active = !(v.answered || sentQn === v.qNum);
    var danger = active && s <= 5 && s > 0;
    bar.style.width = (fill * 100).toFixed(1) + "%";
    if (wrap) wrap.classList.toggle("is-danger", danger);
    if (sec) sec.textContent = Math.ceil(s) + " วิ";
    if (bonus) {
      var maxSpd = (ctx && ctx.me && ctx.me().job === "archer") ? 60 : 50;
      bonus.textContent = (rem >= 0.6 ? "⚡CRIT " : "⚡") + "+" + Math.round(maxSpd * rem) + "%";
    }
    document.body.classList.toggle("danger-edge", danger);
  }

  function show(view, context) {
    ctx = context;
    if (view.now) skew = view.now - Date.now();
    var same = v && v.phase === view.phase && v.qNum === view.qNum;
    var wasAnswered = v && v.answered;
    var tacBefore = v && v.tac ? JSON.stringify([v.tac.armed, v.tac.ultArmed, v.tac.hint, v.tac.retry, v.tac.cards, v.tac.hearts]) : "";
    var tacNow = view.tac ? JSON.stringify([view.tac.armed, view.tac.ultArmed, view.tac.hint, view.tac.retry, view.tac.cards, view.tac.hearts]) : "";
    // Work scene: a wrong send comes back with a new try (and maybe a hint): open the question again.
    var retryNew = view.phase === "QUESTION" && !!view.retry && !view.retry.letGo && !view.answered &&
      !(same && v.retry && v.retry.tries === view.retry.tries);
    v = view;
    // Second chance: the server sent the answer back, so the question opens again.
    if (view.phase === "QUESTION" && view.tac && view.tac.retry && !view.answered && sentQn === view.qNum) sentQn = 0;
    if (retryNew && sentQn === view.qNum) sentQn = 0;
    // An open question is only redrawn when something about it changed (a card, the ultimate,
    // a second chance, or the server saying we answered); the arrows being placed are kept.
    if (same && view.phase === "QUESTION" && !(view.answered && !wasAnswered) && tacBefore === tacNow && !retryNew) { clock(); return; }
    if (view.phase === "QUESTION" && draftQn !== view.qNum && navigator.vibrate) navigator.vibrate([40, 60, 40]);
    draw();
    clearInterval(tick);
    if (view.phase === "QUESTION" && view.timeTotal) tick = setInterval(clock, 250);
  }

  function progress(m) {
    if (!v || v.phase !== "QUESTION") return;
    v.count = m.answered;
    var c = $("pgCount");
    if (c) c.textContent = m.answered + "/" + m.players;
  }

  DH.PlayGame = { show: show, progress: progress, active: function () { return !!v; }, reset: function () { v = null; clearInterval(tick); document.body.classList.remove("danger-edge"); } };
})();
