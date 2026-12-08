// Teacher screen, quest days (the day frame around the scenes; data in js/data/quest-days.js):
//   DAY_START    morning card: day number, the day's quest and who asks for it
//   SCENE_DONE   a work scene (or an unfinished fight) is over, the story goes on
//   DAY_END      evening card: how the quest went, then the next day or the ranking
// The server sends v.day = { n, of, no, quest: { icon, title, who, open, win, fail }, scene: { idx, total, kind, line }, result }.
// The polished look is a design task; these use the shared caption card.
(function () {
  var DH = window.DH, K = DH.HostGame.kit;

  function speaker(who) {
    var r = who && DH.NPCS && DH.NPCS.resolve ? DH.NPCS.resolve(who) : null;
    return r ? r.name : "";
  }

  // "who: "line"" with the giver's portrait when there is one
  function giverLine(who, text) {
    var nm = speaker(who);
    var body = (nm ? '<b>' + K.esc(nm) + ':</b> ' : '') + '"' + K.esc(text) + '"';
    var pic = DH.NPCS && DH.NPCS.portraitHtml ? DH.NPCS.portraitHtml(who, { size: "md" }) : "";
    return pic ? '<span class="hg-cap-npc hg-day-npc">' + pic + '<span class="hg-cap-npc-txt">' + body + '</span></span>'
               : '<span class="hg-day-quote">' + body + '</span>';
  }

  function questTitle(d) { return K.esc(d.quest.icon || "📋") + ' <b>' + K.esc(d.quest.title) + '</b>'; }

  DH.HostGame.scene("DAY_START", {
    ownWorld: true,
    enter: function (v) {
      var d = v.day;
      if (v.monster) K.world(v.monster, v.party || [], "anim-mon-enter");
      K.caption(
        '<div class="hg-day-top">' +
          '<span class="hg-day-pill is-sun">☀️ <b>วันที่ ' + d.no + '</b></span>' +
        '</div>' +
        '<div class="hg-day-title">' + questTitle(d) + '</div>' +
        giverLine(d.quest.who, d.quest.open),
        "is-big is-day is-morning"
      );
      K.setButtons("ออกเดินทาง ▶");
    }
  });

  DH.HostGame.scene("SCENE_DONE", {
    enter: function (v) {
      var d = v.day, done = v.sceneResult === "done", m = v.monster;
      if (m) K.setMonsterAnim(m.work ? (done ? "anim-mon-idle work-done" : "anim-mon-idle work-fail") : "anim-mon-idle");
      // the next scene's line stays hidden until it starts
      K.caption(
        '<div class="hg-day-status">' + (done ? '✅ <b>เรียบร้อยแล้ว!</b>' : '😅 <b>ทำได้บางส่วน ไปต่อกันเถอะ</b>') + '</div>' +
        '<div class="hg-day-sub">' + questTitle(d) + '</div>',
        (done ? "is-good" : "is-warn") + " is-day is-scene"
      );
      K.setButtons("ไปต่อ ▶");
    }
  });

  DH.HostGame.scene("DAY_END", {
    enter: function (v) {
      var d = v.day, win = d.result === "win", more = d.n < d.of;
      K.caption(
        '<div class="hg-day-top">' +
          '<span class="hg-day-pill is-moon">🌙 <b>จบวันที่ ' + d.no + '</b></span>' +
          '<span class="hg-day-scene">' + (win ? '🏆 ภารกิจสำเร็จ' : '📝 จบวันแล้ว') + '</span>' +
        '</div>' +
        '<div class="hg-day-title">' + questTitle(d) + '</div>' +
        giverLine(d.quest.who, win ? d.quest.win : d.quest.fail) +
        '<div class="hg-day-foot">' + (more ? 'พรุ่งนี้มีเควสใหม่รออยู่' : 'จบคาบนี้แล้ว') + '</div>',
        (win ? "is-good" : "is-warn") + " is-big is-day is-evening"
      );
      K.setButtons(more ? "☀️ วันถัดไป ▶" : "🏆 ดูผลอันดับ ▶");
    }
  });
})();
