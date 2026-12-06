// Teacher screen, QUESTION and REVEAL: the question sits centred on top of the battlefield
// while students answer, then the same card flips to the answer key with every student's
// arrows drawn faintly underneath (feature 1). It leaves when the battle starts.
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var showClass = true;     // teacher can hide the class arrows to talk through the key alone
  var lastBeatSec = -1;

  function head(v, extra) {
    var q = v.q;
    return '<div class="hq-head">' +
      '<span class="hq-num">📜 ข้อ ' + v.qNum + '/' + v.qTotal + '</span>' +
      '<span class="su-chip">' + K.esc(q.lv) + '</span><span class="su-chip">' + K.esc(q.tg) + '</span>' +
      (v.focus && v.focus.label ? '<span class="hq-focus">🎯 ฝึกจุดที่ห้องพลาดบ่อย: ' + K.esc(v.focus.label) + '</span>' : '') +
      (extra || "") +
    '</div>';
  }

  // The monster's move for this question (tactics on).
  function intentHtml(v) {
    var it = v.intent;
    if (!it) return "";
    return '<div class="hq-intent ' + (it.good ? "is-good" : "is-bad") + '"><span class="hq-intent-ico">' + it.icon + '</span>' +
      '<span><b>มอนเตรียม: ' + K.esc(it.name) + '</b><br>' + K.esc(it.desc) + '</span></div>';
  }

  function sweepHtml(v) {
    if (!v.sweep) return "";
    return '<div class="hq-sweep"><span class="hq-sweep-ico">⚠️</span><span><b>มอนกำลังชาร์จท่าใหญ่!</b> วาด FBD ถูก = โดนน้อยลง</span></div>';
  }

  function progressHtml(v) {
    var pct = v.players ? Math.round(100 * v.answered / v.players) : 0;
    return '<div class="hq-progress"><div class="hq-ptrack"><i style="width:' + pct + '%"></i></div>' +
      '<b>ส่งแล้ว ' + v.answered + '/' + v.players + '</b></div>';
  }

  function timerHtml(v) {
    if (!v.timeTotal) return '<div class="hq-timer is-untimed">⏱ ไม่จับเวลา</div>';
    return '<div class="hq-timer is-compact"><b id="hqSec">' + v.timeTotal + ' วิ</b></div>';
  }

  function attackBarHtml(v) {
    if (!v.timeTotal) return "";
    var m = v.monster || {};
    var nm = m.name ? m.name.split(" (")[0] : "มอนสเตอร์";
    var cls = "hq-matk" + (v.sweep ? " is-sweep" : "");
    var lbl = m.work ? "⏱ เวลาทำงาน: " + K.esc(nm) : (v.sweep ? "⚠️ " + K.esc(nm) + " กำลังชาร์จท่าใหญ่!" : "⚔️ " + K.esc(nm) + " กำลังชาร์จโจมตี");
    return '<div class="' + cls + '" id="hqAtkWrap" style="--wind:0">' +
      (m.sprite && !m.work ? '<div class="hq-matk-ico-wrap"><img class="hq-matk-ico" src="../' + K.esc(m.sprite) + '" alt=""></div>' : '') +
      '<div class="hq-matk-mid">' +
        '<div class="hq-matk-head"><b id="hqAtkLbl">' + lbl + '</b><span class="hq-matk-bonus" id="hqAtkBonus">⚡ โบนัสไว +50%</span></div>' +
        '<div class="hq-matk-track"><i id="hqAtkBar" style="width:0%"></i><span class="matk-crit-mark" title="40% แรก: CRIT ×1.3"></span></div>' +
      '</div>' +
    '</div>';
  }

  function clearWindup() {
    document.body.classList.remove("danger-edge");
    var slot = document.querySelector("#hgWorld .monster-slot");
    if (slot) {
      slot.classList.remove("is-winding", "is-mon-glow");
      slot.style.removeProperty("--wind");
    }
  }

  function mountBoard(el, q, opts) {
    window.FBD.mount(el, q, Object.assign({ readOnly: true, biome: K.view().monster && K.view().monster.id }, opts || {}));
  }

  // ---------------------------------------------------------------- QUESTION
  DH.HostGame.scene("QUESTION", {
    enter: function (v) {
      lastBeatSec = -1;
      clearWindup();
      var L = K.layer();
      L.className = "hg-layer is-dim";
      L.innerHTML =
        '<div class="hq-card" id="hqCard">' +
          head(v, timerHtml(v)) +
          attackBarHtml(v) +
          '<div class="hq-body">' +
            '<div class="hq-text">' +
              '<p>' + K.esc(v.q.t) + '</p>' +
              (!v.timeTotal ? sweepHtml(v) : '') +
              intentHtml(v) +
              '<div id="hqProg">' + progressHtml(v) + '</div>' +
              '<div class="hq-hint">นักเรียนวาดแรงบนมือถือ · ครบทุกคนแล้วจะเฉลยเอง</div>' +
            '</div>' +
            '<div class="hq-board" id="hqBoard"></div>' +
          '</div>' +
        '</div>';
      mountBoard(document.getElementById("hqBoard"), v.q);
      K.setButtons("⏹ หมดเวลา เฉลยเลย");
    },
    update: function (v) {
      var p = document.getElementById("hqProg");
      if (p) p.innerHTML = progressHtml(v);
    },
    tick: function (v) {
      if (!v.timeTotal) { clearWindup(); return; }
      var raw = K.leftRaw ? K.leftRaw(v.endsAt) : K.left(v.endsAt);
      var s = Math.ceil(raw);
      var rem = Math.max(0, Math.min(1, raw / v.timeTotal));
      var fill = 1 - rem;
      var danger = raw <= 5 && raw > 0;
      var sec = document.getElementById("hqSec");
      var bar = document.getElementById("hqAtkBar");
      var wrap = document.getElementById("hqAtkWrap");
      var bonus = document.getElementById("hqAtkBonus");
      var lbl = document.getElementById("hqAtkLbl");
      if (sec) { sec.textContent = s + " วิ"; sec.classList.toggle("is-low", danger); }
      if (bar) bar.style.width = (fill * 100).toFixed(1) + "%";
      if (wrap) {
        wrap.style.setProperty("--wind", fill.toFixed(3));
        wrap.classList.toggle("is-danger", danger);
      }
      if (bonus) {
        var pct = Math.round(50 * rem);
        bonus.textContent = (rem >= 0.6 ? "⚡ CRIT · " : "⚡ ") + "โบนัสไว +" + pct + "%";
      }
      if (lbl && danger) lbl.textContent = v.monster && v.monster.work ? "⚠️ ใกล้หมดเวลาแล้ว! รีบส่ง!" : v.sweep ? "⚠️ ท่าใหญ่กำลังจะลงแล้ว! รีบส่ง!" : "⚠️ มอนพร้อมโจมตีแล้ว! รีบส่ง!";
      var slot = document.querySelector("#hgWorld .monster-slot");
      if (slot && !(v.monster && v.monster.work)) {     // a work target doesn't wind up to strike
        slot.classList.add("is-winding");
        slot.style.setProperty("--wind", fill.toFixed(3));
        slot.classList.toggle("is-mon-glow", danger);
      }
      document.body.classList.toggle("danger-edge", danger);
      if (danger && s !== lastBeatSec) {
        lastBeatSec = s;
        if (DH.SFX && DH.SFX.heartbeat) DH.SFX.heartbeat();
      }
    },
    leave: function () {
      clearWindup();
    }
  });

  // ---------------------------------------------------------------- REVEAL
  function classOverlay(v) {
    var arrows = v.reveal.arrows || {};
    var list = arrows.all || [];
    if (!list.length) return [];
    var max = list.reduce(function (a, x) { return Math.max(a, x.count); }, 1);
    return list.map(function (a) { return { force: a.force, angle: a.angle, opacity: 0.12 + 0.55 * a.count / max }; });
  }

  function showCountsOn(v) {
    if (v && v.showCounts != null) return !!v.showCounts;
    if (v && v.settings && v.settings.opts) return !!v.settings.opts.showCounts;
    var c = K.ctx && K.ctx();
    return !!(c && c.room && c.room.settings && c.room.settings.opts && c.room.settings.opts.showCounts);
  }

  function statsHtml(v) {
    var r = v.reveal, counts = showCountsOn(v);
    var seg = function (cls, k, label) { return k ? '<i class="' + cls + '" style="flex:' + k + '" title="' + label + ' ' + k + ' คน"></i>' : ''; };
    return (counts
      ? '<div class="hr-bar">' + seg("ok", r.full, "ถูกครบ") + seg("part", r.part, "ถูกบางส่วน") + seg("bad", r.wrong, "ผิด") + seg("none", r.noAnswer, "ไม่ได้ส่ง") + '</div>' +
        '<div class="hr-legend"><span class="ok">✓ ถูกครบ ' + r.full + '</span><span class="part">◐ บางส่วน ' + r.part + '</span><span class="bad">✗ ผิด ' + r.wrong + '</span>' +
          (r.crits ? '<span style="color:#fde047">⚡ CRIT ' + r.crits + '</span>' : '') +
          (r.noAnswer ? '<span class="none">… ไม่ได้ส่ง ' + r.noAnswer + '</span>' : '') + '</div>'
      : '') +
      (v.topStreaks && v.topStreaks.length ? '<div class="hg-streaks">' + v.topStreaks.map(function (s) {
        return '<span class="hg-st-chip">🔥 ' + K.esc(s.name) + ' ' + s.streak + ' (×' + (DH.Combat ? DH.Combat.streakMult(s.streak) : 1) + ')</span>';
      }).join("") + '</div>' : '') +
      '<div class="hr-big"><b>' + Math.round(100 * r.avgAcc) + '%</b><span>ความแม่นยำเฉลี่ยของห้อง</span><b class="dmg">⚔️ ' + r.damage.toLocaleString() + '</b><span>ดาเมจรวมรอบนี้</span></div>' +
      (r.mistakes.length ? '<div class="hr-mis"><div class="hr-mis-h">⚠️ จุดที่ห้องพลาดมากที่สุด</div>' + r.mistakes.map(function (m) {
        return '<div class="hr-mis-row"><b>' + K.esc(m.label) + '</b>' + (counts ? ' <span class="su-chip">' + m.count + ' คน</span>' : '') + '<div>💡 ' + K.esc(m.tip) + '</div></div>';
      }).join("") + '</div>' : '<div class="hr-mis is-clean">🌟 ไม่มีจุดผิดซ้ำเลย</div>');
  }

  // Cards, ultimates, and the monster's move, in one panel.
  function tacticsHtml(v) {
    var t = v.reveal.tactics;
    if (!t) return "";
    var cards = Object.keys(t.cards).map(function (c) { return '<span class="su-chip">' + DH.CARDS[c].icon + ' ' + DH.CARDS[c].name + ' ×' + t.cards[c] + '</span>'; }).join("");
    var ults = t.ults.map(function (u) { var d = DH.ULTIMATES[u.job]; return '<span class="su-chip">' + d.icon + ' ' + K.esc(u.name) + '</span>'; }).join("");
    var parts = [];
    if (t.effect && t.effect.type === "heal") parts.push('<div class="ht-line is-bad">💧 ' + K.esc(t.effect.why) + '! มอนจะฟื้นเลือด +' + t.effect.amount.toLocaleString() + '</div>');
    if (t.effect && t.effect.type === "blocked") parts.push('<div class="ht-line is-good">✨ ' + K.esc(t.effect.why) + '</div>');
    if (v.team !== "party" && t.heartsLost) {
      var reason = v.sweep ? ' (ท่าใหญ่)' : (v.intent && v.intent.id === "heavy" ? ' (โจมตีหนัก −2)' : '');
      parts.push('<div class="ht-line is-bad">💥 ' + t.heartsLost + ' คนเสียหัวใจ' + reason + '</div>');
    }
    if (t.stolen) parts.push('<div class="ht-line is-bad">🫳 มอนขโมยการ์ดไป ' + t.stolen + ' ใบ</div>');
    if (t.meteor) parts.push('<div class="ht-line is-good">☄️ อุกกาบาตรวม ' + t.meteor.toLocaleString() + ' ดาเมจ</div>');
    if (cards) parts.push('<div class="ht-chips"><small>การ์ดที่ใช้</small>' + cards + '</div>');
    if (ults) parts.push('<div class="ht-chips"><small>ท่าไม้ตาย</small>' + ults + '</div>');
    if (!parts.length) return "";
    return '<div class="ht-box">' + parts.join("") + '</div>';
  }

  function partyEventsHtml(v) {
    if (v.team !== "party" || !v.partyEvents || !v.partyEvents.length) return "";
    return '<div class="hp-events">' +
      '<div class="hp-ev-h">🛡️ สกิลปาร์ตี้รอบนี้</div>' +
      '<div class="hp-ev-list">' + v.partyEvents.map(function (e) {
        return '<span class="hp-ev is-' + K.esc(e.type || "info") + '">' + K.esc(e.text) + '</span>';
      }).join("") + '</div>' +
    '</div>';
  }

  function drawRevealBoard(v) {
    var multi = !Array.isArray(v.q.ex);
    mountBoard(document.getElementById("hqBoard"), v.q, {
      initialState: {},
      revealData: { revealMode: "key" },
      hideToggle: true,
      overlayArrows: showClass && !multi ? classOverlay(v) : []
    });
  }

  DH.HostGame.scene("REVEAL", {
    enter: function (v) {
      var L = K.layer();
      L.className = "hg-layer is-dim";
      var multi = !Array.isArray(v.q.ex);
      var classWin = v.reveal && (v.reveal.avgAcc >= 0.5);
      var storyOutcome = classWin ? v.q.win : v.q.lose;
      L.innerHTML =
        '<div class="hq-card is-reveal" id="hqCard">' +
          head(v, '<span class="hq-num hq-key">✅ เฉลย</span>') +
          '<div class="hq-body">' +
            '<div class="hq-text">' +
              (storyOutcome ? '<div class="rev-story ' + (classWin ? "is-win" : "is-lose") + '">📖 ' + K.esc(storyOutcome) + '</div>' : '') +
              statsHtml(v) + tacticsHtml(v) + partyEventsHtml(v) +
              '<div class="hr-why">' + K.esc(v.q.why).replace(/\n/g, "<br>") + '</div>' +
            '</div>' +
            '<div class="hq-board-wrap">' +
              '<div class="hq-board" id="hqBoard"></div>' +
              (multi ? '<div class="hq-note">โจทย์หลายวัตถุ: ลูกศรของห้องดูได้ในหน้ามือถือของแต่ละคน</div>'
                     : '<label class="hq-toggle"><input type="checkbox" id="hqShowClass"' + (showClass ? " checked" : "") + '> แสดงลูกศรที่ทั้งห้องวาด (จาง = มีคนวาดน้อย)</label>') +
            '</div>' +
          '</div>' +
        '</div>';
      drawRevealBoard(v);
      var t = document.getElementById("hqShowClass");
      if (t) t.onchange = function () { showClass = t.checked; drawRevealBoard(v); };
      K.setButtons("⚔️ ไปฉากต่อสู้ ▶");
    },
    tick: function (v) {
      if (!v.autoAt) return;
      var b = K.$("hgNext");
      if (b) b.innerHTML = "⚔️ ไปฉากต่อสู้ใน " + K.left(v.autoAt) + " ▶";
    },
    leave: function () {
      var c = document.getElementById("hqCard");
      if (c) c.classList.add("is-leaving");
    }
  });
})();
