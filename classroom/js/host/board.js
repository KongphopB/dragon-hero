// Teacher screen, damage rankings:
//   BOARD   top 10 by total damage after each battle, with how many places each moved
//   FINAL   the podium: top 5 with gold / silver / bronze frames, then the full class list
(function () {
  var DH = window.DH, K = DH.HostGame.kit;

  function move(r) {
    if (!r.move) return '<span class="hb-move">–</span>';
    return r.move > 0 ? '<span class="hb-move up">▲' + r.move + '</span>' : '<span class="hb-move down">▼' + (-r.move) + '</span>';
  }

  function head(look, job) {
    return '<span class="hb-head">' + DH.Avatar.render(look, job, { still: true }) + '</span>';
  }

  function nameWithBadge(r) {
    return (r.loneWolf ? '<span class="hp-wolf-badge" title="ฉายเดี่ยว">🐺</span> ' : '') + K.esc(r.name);
  }

  function partyBoardHtml(v) {
    var pb = v.partyBoard || [];
    if (v.team !== "party" || !pb.length) return "";
    var top = (pb[0] && pb[0].avgScore) || 1;
    return '<div class="hb-card hb-party-card">' +
      '<div class="hb-title">🛡️ อันดับปาร์ตี้ <span>คะแนนเฉลี่ยต่อคน</span></div>' +
      '<ol class="hb-list">' + pb.map(function (pt, i) {
        var medal = pt.rank === 1 ? "🥇" : (pt.rank === 2 ? "🥈" : (pt.rank === 3 ? "🥉" : pt.rank));
        return '<li class="hb-row hb-pt-row' + (i < 3 ? " r" + (i + 1) : "") + (pt.downed ? " is-down" : "") + '" style="animation-delay:' + (i * 0.08) + 's">' +
          '<span class="hb-rank">' + medal + '</span>' +
          '<span class="hb-name"><b>' + K.esc(pt.name) + '</b><small>' + pt.size + ' คน · ❤️ ' + pt.hp + '/' + pt.maxHp + (pt.downed ? ' 💥×0.5' : '') + (pt.mageBuff ? ' 🔮×1.15' : '') + '</small></span>' +
          '<span class="hb-track"><i style="width:' + Math.round(100 * pt.avgScore / top) + '%"></i></span>' +
          '<span class="hb-score">' + pt.avgScore.toLocaleString() + '<small>เฉลี่ย/คน</small></span>' +
          move(pt) +
        '</li>';
      }).join("") + '</ol>' +
      '<div class="hb-pt-note">🐺 ผู้เล่นฉายเดี่ยวจัดอันดับในตารางเดี่ยว 1v1</div>' +
    '</div>';
  }

  DH.HostGame.scene("BOARD", {
    enter: function (v) {
      var L = K.layer();
      L.className = "hg-layer is-dim";
      var top = (v.board[0] && v.board[0].score) || 1;
      var indiv =
        '<div class="hb-card">' +
          '<div class="hb-title">🏆 อันดับดาเมจสะสม <span>หลังข้อ ' + v.qNum + '/' + v.qTotal + '</span></div>' +
          '<ol class="hb-list">' + v.board.map(function (r, i) {
            return '<li class="hb-row' + (i < 3 ? " r" + (i + 1) : "") + '" style="animation-delay:' + (i * 0.06) + 's">' +
              '<span class="hb-rank">' + r.rank + '</span>' + head(r.look, r.job) +
              '<span class="hb-name">' + nameWithBadge(r) + (r.partyName ? '<small class="hb-pt-sub">' + K.esc(r.partyName) + '</small>' : '') + '</span>' +
              '<span class="hb-track"><i style="width:' + Math.round(100 * r.score / top) + '%"></i></span>' +
              '<span class="hb-score">' + r.score.toLocaleString() + (r.lastDmg ? '<small>+' + r.lastDmg.toLocaleString() + '</small>' : '') + '</span>' +
              move(r) +
            '</li>';
          }).join("") + '</ol>' +
        '</div>';
      var pb = partyBoardHtml(v);
      L.innerHTML = pb ? '<div class="hb-split">' + indiv + pb + '</div>' : indiv;
      K.setButtons("▶ ข้อถัดไป (" + (v.qNum + 1) + "/" + v.qTotal + ")");
    }
  });

  DH.HostGame.scene("FINAL", {
    enter: function (v) {
      var L = K.layer();
      L.className = "hg-layer is-dim is-final";
      var b = v.board;
      var podium = [b[3], b[1], b[0], b[2], b[4]];         // 4 2 1 3 5 from left to right
      var places = [4, 2, 1, 3, 5];
      var pb = v.team === "party" && v.partyBoard && v.partyBoard.length ? v.partyBoard : null;
      L.innerHTML =
        '<div class="hf-wrap">' +
          '<div class="hf-title">' + (v.self
            ? '🏁 จบการผจญภัย! ปราบมังกรได้ ' + v.selfWins + '/' + v.selfTotal + ' คน · นักสู้ที่ทำดาเมจสูงสุดคือ…'
            : v.result === "days" ? '🌙 จบ ' + (v.day ? v.day.of : '') + ' วันของเควสแล้ว! นักผจญภัยที่เก่งที่สุดของห้องคือ…'
            : (v.result === "win" ? '🎉 ปราบมังกรสำเร็จ! ฮีโร่ของห้องนี้คือ…' : '🐉 มังกรยังไม่ล้ม แต่นี่คือนักสู้ที่เก่งที่สุดของห้อง')) + '</div>' +
          '<div class="hf-podium">' + podium.map(function (r, i) {
            if (!r) return '<div class="hf-slot is-empty"></div>';
            var place = places[i];
            return '<div class="hf-slot p' + place + '" style="animation-delay:' + ((5 - place) * 0.35) + 's">' +
              '<div class="hf-hero rank-frame-' + Math.min(place, 4) + '">' + DH.Avatar.render(r.look, r.job, { large: place <= 3 }) + '</div>' +
              '<div class="hf-name">' + nameWithBadge(r) + '</div>' +
              '<div class="hf-score">⚔️ ' + r.score.toLocaleString() + '</div>' +
              '<div class="hf-block"><span>' + (place === 1 ? "🥇" : place === 2 ? "🥈" : place === 3 ? "🥉" : place) + '</span></div>' +
            '</div>';
          }).join("") + '</div>' +
          (pb ? '<div class="hf-parties"><div class="hf-pt-title">🛡️ อันดับปาร์ตี้ (คะแนนเฉลี่ยต่อคน)</div><div class="hf-pt-row">' + pb.map(function (pt) {
            var m = pt.rank === 1 ? "🥇" : (pt.rank === 2 ? "🥈" : (pt.rank === 3 ? "🥉" : "#" + pt.rank));
            return '<div class="hf-pt-card r' + Math.min(pt.rank, 4) + '"><b>' + m + ' ' + K.esc(pt.name) + '</b><span>' + pt.size + ' คน · เฉลี่ย ⚔️ ' + pt.avgScore.toLocaleString() + '</span></div>';
          }).join("") + '</div></div>' : '') +
          (b.length > 5 ? '<div class="hf-rest">' + b.slice(5).map(function (r) {
            return '<span><b>' + r.rank + '</b> ' + nameWithBadge(r) + ' · ' + r.score.toLocaleString() + '</span>';
          }).join("") + '</div>' : '') +
        '</div>';
      K.setButtons("📊 สรุปจุดที่ห้องพลาด ▶");
    }
  });
})();
