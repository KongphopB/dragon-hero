// OUTCOME (battle-beat lab): the chosen action plays out on the stage, then the reveal.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  DH.Screens.scene("OUTCOME", {
    html: function (g) {
      var r = g.lastRes;
      var attack = r.turn === "attack";
      var title = r.actionOk
        ? (attack ? "💥 ถล่มเข้าเป้า!" : "🛡️ รับมือได้!")
        : (attack ? "😖 พลาดจังหวะ!" : "💢 โดนเต็มๆ!");
      var lines = [];
      if (r.dmg > 0) lines.push('<span style="color:var(--ok)">⚔️ +' + r.dmg + ' ดาเมจ' + (!attack ? " (สวนกลับ)" : "") + '</span>');
      if (r.dmg < 0) lines.push('<span style="color:var(--bad)">' + r.dmg + ' ดาเมจ</span>');
      if (r.heartsLost) lines.push('<span style="color:var(--bad)">❤ -' + r.heartsLost + ' หัวใจ</span>');
      if (r.protectedBy) lines.push('<span style="color:#7dd3fc">🛡️ ป้องกันไว้ได้</span>');
      lines.push('<span>✍️ วาดแรงถูก ' + Math.round(r.acc * 100) + '%</span>');
      return '<div class="tbar"><i id="sTimerBar" style="width:100%"></i></div>' +
        K.monsterMiniHud(g.monster) +
        '<div id="beatStage" class="beat-stage"></div>' +
        '<div class="rpg-card beat-result" style="border-color:' + (r.actionOk ? "var(--ok)" : "var(--bad)") + '">' +
          '<b>' + (r.timedOut && !r.actionId ? "⏰ หมดเวลา · " : "") + title + '</b>' +
          '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:6px">' + lines.join("") + '</div>' +
          '<button type="button" class="btn-pri" id="btnOutcomeNext" style="width:100%;margin-top:10px" disabled>ดูเฉลย ▶</button>' +
        '</div>';
    },

    bind: function (g) {
      var q = g.lastRes.q, id = g.lastRes.actionId;
      var btn = document.getElementById("btnOutcomeNext");
      btn.onclick = DH.Game.enterReveal;
      K.mountBeat("beatStage", function (env) { return DH.StageTemplates[q.scene].build(q, env).outcome(id); }, {
        onDone: function () { var b = document.getElementById("btnOutcomeNext"); if (b) b.disabled = false; }
      });
    },

    timer: function (g, charDraft, txt) { txt.textContent = g.lastRes.actionOk ? "✅ ท่าถูก" : "❌ ท่าพลาด"; }
  });
})(window);
