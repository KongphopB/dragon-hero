// VICTORY / DEFEAT: the dragon boss ending — it falls, or the hero is eaten / burned (g.defeatFate).
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  DH.Screens.scene(["VICTORY", "DEFEAT"], {
    html: function (g, charDraft) {
      var win = g.phase === "VICTORY";
      var m4 = g.monster;
      return '<div class="scene-stage stage-dragon">' +
        '<img class="scene-bg" src="assets/bg/bg_dragon.webp" style="' + (win ? "filter:brightness(0.95)" : "filter:brightness(0.65) saturate(1.3)") + '">' +
        (!win ? '<div class="' + (g.defeatFate === "eat" ? "dragon-eat-overlay" : "dragon-fire-overlay") + '"></div>' : '') +
        '<div class="actors-row">' +
          '<div class="actor-unit ' + (win ? "anim-walk" : "anim-hurt") + '">' + DH.Avatar.render(charDraft.look, charDraft.job) + '<div class="actor-tag">' + DH.esc(charDraft.name) + '</div></div>' +
          K.monsterHtml(m4, win ? "anim-mon-dead" : "anim-mon-lunge") +
        '</div>' +
      '</div>' +
      '<div class="rpg-card" style="text-align:center;margin-top:10px;border-color:' + (win ? "#4ade80" : "#ef4444") + '">' +
        '<div>' + (win ? '🎉 <b>ชัยชนะอันยิ่งใหญ่!</b> คุณทำให้แม่มังกรสงบและคืนไข่สำเร็จแล้ว!' : (g.defeatFate === "eat" ? '🐉 <b>พ่ายแพ้...</b> ดาเมจไม่พอโค่นมังกร คุณถูกมังกรกลืนลงท้อง!' : '🔥 <b>พ่ายแพ้...</b> ดาเมจไม่พอโค่นมังกร คุณถูกเปลวไฟมังกรเผาวอด!')) + '</div>' +
        (win ? '<div class="gh-rank-box is-rankup" style="margin:10px 0">' +
          '<div class="gh-hero-card">' +
            '<div class="gh-hero-art">' + DH.Avatar.render(charDraft.look, charDraft.job, { still: true, noPet: true }) + '</div>' +
            '<div class="gh-hero-meta"><div class="gh-hero-name">' + DH.esc(charDraft.name) + '</div><div class="gh-hero-sub">🏅 เลื่อนเป็นนักผจญภัยแรงก์ S!</div></div>' +
            '<div class="gh-rank-flip do-flip is-rank-s">' +
              '<div class="gh-rank-face is-front"><small>แรงก์</small><b>' + DH.esc(g.rankFrom || "B") + '</b></div>' +
              '<div class="gh-rank-face is-back"><small>แรงก์สูงสุด</small><b>S</b></div>' +
            '</div>' +
          '</div>' +
        '</div>' : '') +
        K.endingHtml(win ? "win" : g.defeatFate) +
        '<button class="btn-pri" id="btnNext" style="margin-top:10px;width:100%">ดูผลสรุป &amp; จุดที่พลาด ▶</button>' +
      '</div>';
    },

    bind: function (g) {
      var el = document.getElementById("btnNext");
      if (el) el.onclick = DH.Game.goSummary;
      if (g.phase === "DEFEAT") K.setDashDistance();
      if (g.phase === "VICTORY" && !g.lab && !g.endingFilm && DH.Cutscene && DH.CUTSCENES && DH.CUTSCENES.ending && !DH.Cutscene.playing) {
        var c = DH.Game.getChar();
        g.endingFilm = true;
        DH.Game.saveRun(true);
        DH.Cutscene.play(
          DH.CUTSCENES.ending({ name: c.name, rankFrom: g.rankFrom || "B" }),
          { hero: { look: c.look, job: c.job, name: c.name } }
        );
      }
    }
  });
})(window);
