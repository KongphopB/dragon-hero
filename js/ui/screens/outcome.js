// OUTCOME: plays the stage ending clip in battle-beat lab (?lab=1), then the reveal.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  DH.Screens.scene("OUTCOME", {
    html: function (g) {
      var r = g.lastRes;
      var attack = r.turn === "attack";
      var titleL = r.actionOk
        ? (attack ? "💥 ถล่มเข้าเป้า!" : "🛡️ รับมือได้!")
        : (attack ? "😖 พลาดจังหวะ!" : "💢 โดนเต็มๆ!");
      var linesL = [];
      if (r.dmg > 0) linesL.push('<span style="color:var(--ok)">⚔️ +' + r.dmg + ' ดาเมจ' + (!attack ? " (สวนกลับ)" : "") + '</span>');
      if (r.dmg < 0) linesL.push('<span style="color:var(--bad)">' + r.dmg + ' ดาเมจ</span>');
      if (r.heartsLost) linesL.push('<span style="color:var(--bad)">❤ -' + r.heartsLost + ' หัวใจ</span>');
      if (r.protectedBy) linesL.push('<span style="color:#7dd3fc">🛡️ ป้องกันไว้ได้</span>');
      linesL.push('<span>✍️ วาดแรงถูก ' + Math.round(r.acc * 100) + '%</span>');
      return '<div class="tbar"><i id="sTimerBar" style="width:100%"></i></div>' +
        K.monsterMiniHud(g.monster) +
        '<div id="beatStage" class="beat-stage"></div>' +
        '<div class="rpg-card beat-result" style="border-color:' + (r.actionOk ? "var(--ok)" : "var(--bad)") + '">' +
          '<b>' + (r.timedOut && !r.actionId ? "⏰ หมดเวลา · " : "") + titleL + '</b>' +
          '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:6px">' + linesL.join("") + '</div>' +
          '<button type="button" class="btn-pri" id="btnOutcomeNext" style="width:100%;margin-top:10px" disabled>ดูเฉลย ▶</button>' +
        '</div>';
    },

    bind: function (g) {
      var r = g.lastRes;
      var q = r.q;
      var btn = document.getElementById("btnOutcomeNext");
      btn.onclick = DH.Game.enterReveal;
      var id = r.actionId;
      K.mountBeat("beatStage", function (env) { return DH.StageTemplates[q.scene].build(q, env).outcome(id); }, {
        onDone: function () { var b = document.getElementById("btnOutcomeNext"); if (b) b.disabled = false; }
      });
    },

    timer: function (g, charDraft, txt) {
      var r = g.lastRes;
      txt.textContent = r.actionOk ? "✅ ท่าถูก" : "❌ ท่าพลาด";
    }
  });
})(window);
