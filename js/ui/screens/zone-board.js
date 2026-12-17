// ZONE_BOARD: the zone's quest board (js/data/zones.js). Pick 2 of 3 quests; then the zone boss unlocks.
(function (global) {
  var DH = global.DH;

  function rewardTag(kind) {
    var m = DH.QUESTS && DH.QUESTS.rewards && DH.QUESTS.rewards[kind];
    return m ? '<span class="gh-reward kind-' + DH.esc(kind) + '">' + m.icon + ' ' + DH.esc(m.label) + '</span>' : '';
  }

  DH.Screens.scene("ZONE_BOARD", {
    html: function (g, charDraft) {
      var st = DH.STAGES[g.stageIdx];
      var z = DH.ZONES[st.monsterId];
      var S = DH.STORY && DH.STORY.stages[st.monsterId];
      var done = g.zoneDone || [];
      var need = z.pick || 2;
      var bossReady = done.length >= need;
      var first = done.length === 0;

      var cards = z.quests.map(function (q, i) {
        var isDone = done.indexOf(q.id) >= 0;
        var locked = !isDone && bossReady;
        var npc = DH.NPCS ? DH.NPCS.resolve(q.who) : null;
        return '<button type="button" class="gh-quest-note zb-quest' + (isDone ? " is-done" : "") + (locked ? " is-locked" : "") + '" data-zq="' + DH.esc(q.id) + '"' +
            (isDone || locked ? " disabled" : "") + ' style="animation-delay:' + (i * 0.08) + 's">' +
          '<div class="gh-q-top">' +
            (DH.NPCS ? DH.NPCS.portraitHtml(q.who, { size: "sm" }) : '') +
            '<div class="gh-q-head">' +
              '<div class="gh-q-title">' + q.icon + ' ' + DH.esc(q.title) + '</div>' +
              '<div class="zb-badges"><span class="zb-type is-' + q.type + '">' + (q.type === "work" ? "🛠️ งาน · ไม่มีมอน" : "⚔️ ล่ามอน") + '</span>' + rewardTag(q.reward) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="gh-q-flav">' + (npc ? '<b>' + DH.esc(npc.name) + ':</b> ' : '') + DH.esc(q.open) + '</div>' +
          (isDone ? '<div class="zb-stamp">✔ ทำแล้ว</div>' : '') +
        '</button>';
      }).join("");

      return '<div class="rpg-card gh-card zb-card">' +
        '<div class="gh-banner">' +
          '<span class="gh-seal">📋 บอร์ดเควส · แรงก์ ' + DH.esc(g.rank || "F") + '</span>' +
          '<h3>' + DH.esc(S ? S.title : st.name) + '</h3>' +
        '</div>' +
        (first && S ? '<div class="story-open zb-open">' + DH.esc(S.open) + '</div>' : '') +
        '<div class="zb-progress">เลือกทำ ' + need + ' จาก ' + z.quests.length + ' เควส · ทำแล้ว <b>' + done.length + '/' + need + '</b>' +
          (bossReady ? ' · <b style="color:var(--gold)">บอสปลดล็อกแล้ว!</b>' : ' · ครบแล้วบอสประจำเขตจะปรากฏ') + '</div>' +
        '<div class="gh-quests zb-quests">' + cards + '</div>' +
        (g.stageIdx === 0 && DH.Cutscene ? '<button type="button" class="btn-sec" id="btnReplayFilm" style="width:100%;margin-top:10px">🎬 ดูเรื่องเล่าตอนต้นอีกครั้ง</button>' : '') +
        '<button type="button" class="btn-pri" id="btnZoneBoss" style="width:100%;margin-top:12px"' + (bossReady ? '' : ' disabled') + '>' +
          (bossReady ? '🔥 ไปเผชิญ ' + DH.esc(st.name.split(" (")[0]) + ' ▶' : '🔒 บอส: ทำเควสอีก ' + (need - done.length) + ' อัน') + '</button>' +
      '</div>';
    },

    bind: function () {
      document.querySelectorAll("[data-zq]").forEach(function (b) {
        b.onclick = function () {
          var id = b.dataset.zq, g = DH.Game.getState(), zone = DH.STAGES[g.stageIdx].monsterId;
          var zq = DH.ZONES[zone].quests.filter(function (q) { return q.id === id; })[0];
          function go() { DH.Game.startZoneQuest(id); if (DH.Game.getState().phase === "ENCOUNTER") DH.Game.startQuestion(); }
          if (!DH.Cutscene || !DH.CUTSCENES || !zq) return go();
          var c = DH.Game.getChar();
          DH.Cutscene.play(DH.CUTSCENES.questIntro(zone, zq, { name: c.name }), { hero: { look: c.look, job: c.job, name: c.name }, onDone: go });
        };
      });
      var film = document.getElementById("btnReplayFilm");
      if (film) film.onclick = function () {
        if (DH.Cutscene.playing) return;
        var c = DH.Game.getChar();
        DH.Cutscene.play(DH.CUTSCENES.prologue({ name: c.name }), { hero: { look: c.look, job: c.job, name: c.name } });
      };
      var boss = document.getElementById("btnZoneBoss");
      if (boss) boss.onclick = function () {
        var g = DH.Game.getState();
        var zone = DH.STAGES[g.stageIdx].monsterId;
        function go() {
          DH.Game.startZoneBoss();
          if (DH.Game.getState() && DH.Game.getState().phase === "ENCOUNTER") DH.Game.startQuestion();
        }
        if (!DH.Cutscene || !DH.CUTSCENES || !DH.CUTSCENES.bossIntro || DH.Cutscene.playing) return go();
        var c = DH.Game.getChar();
        DH.Cutscene.play(DH.CUTSCENES.bossIntro(zone, { name: c.name }), { hero: { look: c.look, job: c.job, name: c.name }, onDone: go });
      };
    }
  });
})(window);
