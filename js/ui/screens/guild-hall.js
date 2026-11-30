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

        '<div class="gh-board-head">' +
          '<b>📋 บอร์ดเควสกิลด์ — ด่านต่อไป: ' + DH.esc(nextSt.name.split(" (")[0]) + '</b>' +
          '<span>เลือก 1 จาก 3 ใบเควส (โจทย์ด่านหน้าเหมือนกัน ต่างกันที่เรื่องย่อยและของรางวัล)</span>' +
        '</div>' +
        '<div class="gh-quests">' + notes.map(function (q, i) {
          var meta = DH.QUESTS && DH.QUESTS.rewards[q.reward];
          return '<button type="button" class="gh-quest-note" data-quest="' + DH.esc(q.id) + '" style="animation-delay:' + (i * 0.08) + 's">' +
            '<div class="gh-q-top">' +
              (DH.NPCS ? DH.NPCS.portraitHtml(q.who, { size: "sm" }) : '') +
              '<div class="gh-q-head">' +
                '<div class="gh-q-title">' + q.icon + ' ' + DH.esc(q.title) + '</div>' +
                rewardTag(q.reward) +
              '</div>' +
            '</div>' +
            '<div class="gh-q-flav">' + DH.esc(q.flavour) + '</div>' +
            (meta ? '<div class="gh-q-desc">' + DH.esc(meta.desc) + '</div>' : '') +
          '</button>';
        }).join("") + '</div>' +
      '</div>';
    },

    bind: function () {
      document.querySelectorAll("[data-quest]").forEach(function (b) {
        b.onclick = function () { DH.Game.pickQuest(b.dataset.quest); };
      });
    }
  });
})(window);
