// Teacher screen, SUMMARY:
//   Top: Podium (1-2-3) + full class ranking (pt) side-by-side
//   Scroll down: Dashboard — class overview first (learning curve, student×topic mastery, mistakes, topics),
//   then per question: rendered answer FBD diagram + how many students got each expected force right.
(function () {
  var DH = window.DH, K = DH.HostGame.kit;

  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function color(p) { return p >= 80 ? "var(--ok)" : (p >= 50 ? "var(--warn)" : "var(--bad)"); }

  function podiumAndRankHtml(v) {
    var b = v.board || [];
    var topScore = (b[0] && b[0].score) || 1;
    var order = [
      { place: 2, r: b[1], medal: "🥈" },
      { place: 1, r: b[0], medal: "🥇" },
      { place: 3, r: b[2], medal: "🥉" }
    ];
    var podium = '<div class="hs-podium-box">' +
      '<div class="hs-podium">' + order.map(function (slot) {
        var r = slot.r;
        if (!r) return '<div class="hs-pslot p' + slot.place + ' is-empty"></div>';
        return '<div class="hs-pslot p' + slot.place + '">' +
          '<div class="hf-hero rank-frame-' + slot.place + '">' + DH.Avatar.render(r.look, r.job, { large: slot.place === 1 }) + '</div>' +
          '<div class="hs-pname" title="' + K.esc(r.name) + '">' + K.esc(r.name) + '</div>' +
          '<div class="hs-pscore">' + r.score.toLocaleString() + ' pt</div>' +
          '<div class="hs-pblock"><span>' + slot.medal + '</span><small>' + slot.place + '</small></div>' +
        '</div>';
      }).join("") + '</div>' +
    '</div>';

    var ranking = '<div class="hs-rank-box">' +
      '<h3>🏆 อันดับรวม (' + b.length + ' คน)</h3>' +
      '<ol class="hs-rank-list">' + b.map(function (r, i) {
        return '<li class="hs-rrow' + (i < 3 ? " r" + (i + 1) : "") + '">' +
          '<span class="hs-rrank">' + (r.rank || i + 1) + '</span>' +
          '<span class="hb-head">' + DH.Avatar.render(r.look, r.job, { still: true }) + '</span>' +
          '<span class="hs-rname" title="' + K.esc(r.name) + '">' + K.esc(r.name) + '</span>' +
          '<span class="hs-rtrack"><i style="width:' + Math.round(100 * Math.max(0, r.score) / Math.max(1, topScore)) + '%"></i></span>' +
          '<span class="hs-rscore">' + r.score.toLocaleString() + ' pt</span>' +
        '</li>';
      }).join("") + '</ol>' +
    '</div>';

    return '<div class="hs-hero-row">' + podium + ranking + '</div>';
  }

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

  function perQuestionHtml(s) {
    var qs = s.questions || [];
    if (!qs.length) return "";
    return '<div class="hs-qsec">' +
      '<h3 class="hs-sec-title">📜 วิเคราะห์แต่ละข้อ (รูปเฉลย &amp; ความถูกต้องรายแรง)</h3>' +
      '<div class="hs-qcards">' + qs.map(function (q, idx) {
        var n = q.players || (q.full + q.part + q.wrong + q.noAnswer);
        var p = pct(q.full, n);
        var forces = q.forces || [];
        return '<article class="hs-qcard">' +
          '<div class="hs-qcard-head">' +
            '<span class="hs-qnum">ข้อ ' + q.qNum + '</span>' +
            '<span class="hs-qtxt">' + K.esc(q.t) + '</span>' +
            '<span class="hs-qbadge" style="border-color:' + color(p) + ';color:' + color(p) + '">ถูกครบ ' + q.full + '/' + n + ' คน (' + p + '%)</span>' +
          '</div>' +
          '<div class="hs-qcard-body">' +
            '<div class="hs-qcard-fbd" id="hsQFbd' + idx + '"></div>' +
            '<div class="hs-qcard-forces">' +
              '<h4>ความถูกต้องแต่ละแรง</h4>' +
              (forces.length
                ? forces.map(function (f) {
                    var fp = pct(f.ok, f.total);
                    return '<div class="hs-frow">' +
                      '<span class="hs-flab">' + K.esc(f.label) + '</span>' +
                      '<span class="hs-track"><i style="width:' + fp + '%;background:' + color(fp) + '"></i></span>' +
                      '<b class="hs-fval">' + f.ok + '/' + f.total + ' คน <small>(' + fp + '%)</small></b>' +
                    '</div>';
                  }).join("")
                : '<p class="hs-clean">ไม่มีข้อมูลแยกตามแรง</p>') +
            '</div>' +
          '</div>' +
        '</article>';
      }).join("") + '</div>' +
    '</div>';
  }

  DH.HostGame.scene("SUMMARY", {
    enter: function (v) {
      var s = v.summary, c = K.ctx();
      // quest days: this class has played these days (counted once per game, even if the page reloads here)
      var rs = c.room && c.room.settings;
      if (rs && rs.days && rs.days.length && DH.ClassProgress) DH.ClassProgress.save(rs.cls, rs.days, c.room.code + ":" + (v.gameId || ""));
      var L = K.layer();
      L.className = "hg-layer is-dim is-scroll";
      var csvUrl = "/api/room/" + c.room.code + "/results.csv?key=" + encodeURIComponent(c.room.hostToken);
      var sub = (v.self
        ? "🏃 ต่างคนต่างทำ · ปราบมังกรได้ " + v.selfWins + "/" + v.selfTotal + " คน"
        : (v.result === "stopped" ? "⏹ ครูจบเกมก่อนเล่นครบ"
          : v.result === "days" ? "🌙 จบ " + (v.day ? v.day.of : "") + " วันของเควส"
          : v.result === "win" ? "🎉 ปราบมังกรสำเร็จ" : "🐉 ยังไม่ชนะมังกร")) +
        " · " + v.board.length + " คน · " + s.questions.length + " ข้อ";

      L.innerHTML =
        '<div class="hs-card">' +
          '<div class="hs-title">🏆 สรุปผลการผจญภัย <span>' + sub + '</span></div>' +
          podiumAndRankHtml(v) +
          '<div class="hs-dash-div"><span>⬇ Dashboard วิเคราะห์ผลทั้งห้อง</span></div>' +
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
            '</section>' +
          '</div>' +
          perQuestionHtml(s) +
          '<div class="hs-actions">' +
            '<a class="btn-pri" href="' + csvUrl + '" download>📥 ดาวน์โหลดผลทั้งห้อง (CSV)</a>' +
            '<button type="button" class="btn-sec" id="hsAgain">🔁 เล่นอีกรอบ (ห้องเดิม)</button>' +
            '<button type="button" class="btn-sec lb-danger" id="hsClose">🚪 ปิดห้อง</button>' +
          '</div>' +
        '</div>';

      // Mount answer-key FBD diagrams for every question in the breakdown
      if (window.FBD && s.questions) {
        s.questions.forEach(function (q, idx) {
          var el = document.getElementById("hsQFbd" + idx);
          if (!el) return;
          var qObj = q.q || (DH.QUESTIONS && DH.QUESTIONS.filter(function (x) { return x.id === q.id; })[0]);
          if (!qObj) { el.innerHTML = '<div class="hs-clean">ไม่มีรูปเฉลย</div>'; return; }
          var st = DH.STAGES && DH.STAGES[Math.max(0, (q.stage || qObj.stage || 1) - 1)];
          window.FBD.mount(el, qObj, {
            readOnly: true,
            initialState: {},
            revealData: { revealMode: "key" },
            hideToggle: true,
            biome: st && st.monsterId
          });
        });
      }

      K.setButtons("");
      document.getElementById("hsAgain").onclick = function () { K.send({ t: "host:lobby" }); };
      document.getElementById("hsClose").onclick = function () {
        DH.Ask("ปิดห้องนี้? นักเรียนทุกคนจะออกจากห้อง (ดาวน์โหลดผลก่อนได้)", "ปิดห้อง").then(function (ok) {
          if (ok) K.send({ t: "host:close" });
        });
      };
    }
  });
})();
