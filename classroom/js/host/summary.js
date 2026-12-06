// Teacher screen, SUMMARY: what the class got wrong most (with tips), accuracy per topic,
// how each question went, the results spreadsheet, and "play again" / "close room".
(function () {
  var DH = window.DH, K = DH.HostGame.kit;

  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function color(p) { return p >= 80 ? "var(--ok)" : (p >= 50 ? "var(--warn)" : "var(--bad)"); }

  function masteryHtml(s) {
    if (!DH.Mastery) return "";
    var topics = DH.Mastery.TOPICS;
    var curve = '<section class="lc-box" style="margin-bottom:0">' +
      '<div class="lc-head"><h3>📈 กราฟพัฒนาการทั้งห้อง</h3><span class="lc-key">เฉลี่ย 3 ข้อล่าสุด</span></div>' +
      DH.Mastery.chartSvg(s.classCurve || [], { classMode: true }) +
    '</section>';
    var rows = (s.studentGrid || []).map(function (st) {
      return '<tr><td title="' + K.esc(st.name) + '">' + K.esc(st.name) + '</td>' +
        topics.map(function (tp) {
          var tier = (st.topics && st.topics[tp]) || "unseen";
          var tm = DH.Mastery.TIER_META[tier] || DH.Mastery.TIER_META.unseen;
          return '<td><span class="hs-cell ' + tm.cls + '" title="' + K.esc(DH.Mastery.TOPIC_SHORT[tp] + ": " + tm.label) + '">' + tm.icon + '</span></td>';
        }).join("") +
      '</tr>';
    }).join("");
    var grid = '<section class="lc-box" style="margin-bottom:0">' +
      '<div class="lc-head"><h3>🎯 ระดับความเข้าใจรายคน × หัวข้อ</h3><span class="lc-key">🟢 คล่อง · 🔵 รอวัดซ้ำ · 🟡 ดีขึ้น · 🔴 ยังไม่นิ่ง · ⚪ ยังไม่เจอ</span></div>' +
      '<div class="hs-grid-wrap"><table class="hs-mgrid"><thead><tr><th>นักเรียน</th>' +
        topics.map(function (tp) { return '<th>' + K.esc(DH.Mastery.TOPIC_SHORT[tp]) + '</th>'; }).join("") +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '</section>';
    return '<div class="hs-mastery">' + curve + grid + '</div>';
  }

  DH.HostGame.scene("SUMMARY", {
    enter: function (v) {
      var s = v.summary, c = K.ctx();
      var L = K.layer();
      L.className = "hg-layer is-dim is-scroll";
      var csvUrl = "/api/room/" + c.room.code + "/results.csv?key=" + encodeURIComponent(c.room.hostToken);
      L.innerHTML =
        '<div class="hs-card">' +
          '<div class="hs-title">📊 สรุปผลทั้งห้อง <span>' + (v.self ? "🏃 ต่างคนต่างทำ · ปราบมังกรได้ " + v.selfWins + "/" + v.selfTotal + " คน" : (v.result === "days" ? "🌙 จบ " + (v.day ? v.day.of : "") + " วันของเควส" : v.result === "win" ? "🎉 ปราบมังกรสำเร็จ" : "🐉 ยังไม่ชนะมังกร")) + ' · ' + v.board.length + ' คน · ' + s.questions.length + ' ข้อ</span></div>' +
          masteryHtml(s) +
          '<div class="hs-grid">' +
            '<section><h3>🧠 จุดที่ห้องพลาดบ่อย</h3>' +
              (s.mistakes.length ? s.mistakes.map(function (m, i) {
                return '<div class="hs-mis' + (i === 0 ? " is-top" : "") + '"><b>⚠️ ' + K.esc(m.label) + '</b><span class="su-chip">' + m.count + ' ครั้ง</span><div>💡 ' + K.esc(m.tip) + '</div></div>';
              }).join("") : '<p class="hs-clean">🌟 แทบไม่มีจุดผิดซ้ำ ยอดเยี่ยมมาก!</p>') +
            '</section>' +
            '<section><h3>📚 ถูกครบแยกตามเรื่อง</h3>' +
              s.topics.map(function (t) {
                var p = pct(t.ok, t.total);
                return '<div class="hs-row"><span>' + K.esc(t.label) + '</span><span class="hs-track"><i style="width:' + p + '%;background:' + color(p) + '"></i></span><b>' + p + '%</b></div>';
              }).join("") +
              '<h3>📜 แต่ละข้อ</h3>' +
              s.questions.map(function (q) {
                var n = q.full + q.part + q.wrong + q.noAnswer, p = pct(q.full, n);
                return '<div class="hs-row hs-q" title="' + K.esc(q.t) + '"><span>ข้อ ' + q.qNum + ' · ' + K.esc(q.tg) + '</span><span class="hs-track"><i style="width:' + p + '%;background:' + color(p) + '"></i></span><b>' + p + '%</b></div>';
              }).join("") +
            '</section>' +
          '</div>' +
          (v.team === "party" && v.partyBoard && v.partyBoard.length
            ? '<div class="hs-parties"><h3>🛡️ อันดับปาร์ตี้ (คะแนนเฉลี่ยต่อคน)</h3><div class="hf-pt-row">' +
                v.partyBoard.map(function (pt) {
                  var m = pt.rank === 1 ? "🥇" : (pt.rank === 2 ? "🥈" : (pt.rank === 3 ? "🥉" : "#" + pt.rank));
                  return '<div class="hf-pt-card r' + Math.min(pt.rank, 4) + '"><b>' + m + ' ' + K.esc(pt.name) + '</b><span>' + pt.size + ' คน · เฉลี่ย ⚔️ ' + pt.avgScore.toLocaleString() + '</span></div>';
                }).join("") +
              '</div></div>'
            : '') +
          '<div class="hs-actions">' +
            '<a class="btn-pri" href="' + csvUrl + '" download>📥 ดาวน์โหลดผลทั้งห้อง (CSV)</a>' +
            '<button type="button" class="btn-sec" id="hsAgain">🔁 เล่นอีกรอบ (ห้องเดิม)</button>' +
            '<button type="button" class="btn-sec lb-danger" id="hsClose">🚪 ปิดห้อง</button>' +
          '</div>' +
        '</div>';
      K.setButtons("");
      document.getElementById("hsAgain").onclick = function () { K.send({ t: "host:lobby" }); };
      document.getElementById("hsClose").onclick = function () {
        if (confirm("ปิดห้องนี้? นักเรียนทุกคนจะออกจากห้อง (ดาวน์โหลดผลก่อนได้)")) K.send({ t: "host:close" });
      };
    }
  });
})();
