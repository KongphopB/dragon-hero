// GUILD_HALL: between single-player stages — rank-up ceremony on the hero's adventurer card (F->E->D->C->B)
// and the guild quest board where the player picks 1 of 3 quest notes for the next stage.
(function (global) {
  var DH = global.DH;

  function rewardTag(rKey) {
    var m = DH.QUESTS && DH.QUESTS.rewards[rKey];
    if (!m) return "";
    return '<span class="gh-reward kind-' + DH.esc(rKey) + '">' + m.icon + ' ' + DH.esc(m.label) + '</span>';
  }

  DH.Screens.scene("GUILD_HALL", {
    html: function (g, charDraft) {
      var nextSt = DH.STAGES[g.stageIdx + 1] || DH.STAGES[DH.STAGES.length - 1];
      var promoted = g.rankFrom && g.rankTo && g.rankFrom !== g.rankTo;
      var notes = g.questNotes || (DH.QUESTS ? DH.QUESTS.forStage(nextSt.monsterId) : []);
      var cerNpc = promoted ? "brun" : "mew";
      var cerLine = promoted
        ? 'ทำได้ดีมาก! กิลด์เลื่อนบัตรนักผจญภัยของเจ้าจากแรงก์ ' + g.rankFrom + ' เป็นแรงก์ ' + g.rankTo + ' แล้ว'
        : 'พักหายใจก่อนนะจ๊ะ เตรียมตัวให้พร้อมแล้วเลือกใบเควสด่านต่อไปได้เลย!';
      var cerWho = promoted ? "หัวหน้าบรุน" : "ป้ามิว";

      return '<div class="rpg-card gh-card">' +
        '<div class="gh-banner">' +
          '<span class="gh-seal">🏛️ ห้องโถงกิลด์เมืองลมอุ่น</span>' +
          '<h3>' + (promoted ? '🏅 พิธีเลื่อนแรงก์นักผจญภัย!' : '📋 เตรียมพร้อมก่อนออกเดินทางต่อ') + '</h3>' +
        '</div>' +

        '<div class="gh-rank-box' + (promoted ? ' is-rankup' : '') + '">' +
          '<div class="gh-hero-card">' +
            '<div class="gh-hero-art">' + DH.Avatar.render(charDraft.look, charDraft.job, { still: true, noPet: true }) + '</div>' +
            '<div class="gh-hero-meta">' +
              '<div class="gh-hero-name">' + DH.esc(charDraft.name) + '</div>' +
              '<div class="gh-hero-sub">บัตรประจำตัวนักผจญภัย</div>' +
            '</div>' +
            '<div class="gh-rank-flip' + (promoted ? ' do-flip' : '') + '" aria-label="แรงก์ ' + DH.esc(g.rankTo || g.rank || "F") + '">' +
              '<div class="gh-rank-face is-front"><small>แรงก์</small><b>' + DH.esc(g.rankFrom || g.rank || "F") + '</b></div>' +
              '<div class="gh-rank-face is-back"><small>แรงก์ใหม่</small><b>' + DH.esc(g.rankTo || g.rank || "F") + '</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="npc-line gh-npc-line">' +
            (DH.NPCS ? DH.NPCS.portraitHtml(cerNpc, { size: "sm" }) : '') +
            '<div class="npc-line-body"><b>' + DH.esc(cerWho) + ':</b> "' + DH.esc(cerLine) + '"</div>' +
          '</div>' +
        '</div>' +

        '<button type="button" class="btn-pri" id="btnLeaveGuild" style="width:100%;margin-top:12px">🗺️ ออกเดินทางสู่เขตถัดไป: ' + DH.esc(nextSt.subtitle.split(" · ")[0]) + ' ▶</button>' +
      '</div>';
    },

    bind: function (g) {
      var b = document.getElementById("btnLeaveGuild");
      if (b) b.onclick = function () { DH.Game.leaveGuild(); };
      // the rank-up scene plays once per visit to the guild
      if (!g || g.rankScene === g.stageIdx || !DH.Cutscene || !DH.CUTSCENES || DH.Cutscene.playing) return;
      g.rankScene = g.stageIdx;
      var c = DH.Game.getChar();
      DH.Cutscene.play(DH.CUTSCENES.rankUp(DH.STAGES[g.stageIdx].monsterId, g.rankFrom || g.rank, g.rankTo || g.rank, { name: c.name }),
        { hero: { look: c.look, job: c.job, name: c.name } });
    }
  });
})(window);
