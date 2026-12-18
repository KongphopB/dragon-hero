// Teacher screen, QUESTION and REVEAL:
//   QUESTION  centred question card with a big round red countdown ring filling the left column
//   REVEAL    answer key with correct count (x/y), common mistakes, and an interactive teacher FBD board
//             (switch between answer key, live teacher drawing, and anonymized class wrong answers).
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var lastBeatSec = -1;
  var CLOCK_R = 72;
  var CLOCK_C = 2 * Math.PI * CLOCK_R;

  function head(v, extra) {
    var q = v.q;
    return '<div class="hq-head">' +
      '<span class="hq-num">📜 ข้อ ' + v.qNum + '/' + v.qTotal + '</span>' +
      '<span class="su-chip">' + K.esc(q.lv) + '</span>' +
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

  // Big round red countdown ring filling the left column under the question text.
  // In untimed mode, shows how many students have sent inside the same ring (no right/wrong hint).
  function bigClockHtml(v) {
    var timed = !!(v.timeTotal && v.timeTotal > 0);
    var val = timed ? String(v.timeTotal) : (v.answered + '/' + v.players);
    var sub = timed ? 'วินาที' : 'ส่งแล้ว · ไม่จับเวลา';
    return '<div class="hq-clock-wrap' + (timed ? '' : ' is-untimed') + '" id="hqClockWrap">' +
      '<div class="hq-clock">' +
        '<svg viewBox="0 0 180 180" aria-hidden="true">' +
          '<circle class="hq-clock-bg" cx="90" cy="90" r="' + CLOCK_R + '"/>' +
          '<circle class="hq-clock-fg" id="hqClockFg" cx="90" cy="90" r="' + CLOCK_R + '"' +
            ' stroke-dasharray="' + CLOCK_C.toFixed(2) + '" stroke-dashoffset="0"/>' +
        '</svg>' +
        '<div class="hq-clock-center">' +
          '<b id="hqSec">' + val + '</b>' +
          '<small>' + sub + '</small>' +
        '</div>' +
      '</div>' +
      (timed ? sentHtml(v) : '') +
    '</div>';
  }

  // Timed mode: how many students have sent so far, as a line under the clock (count only, no right/wrong hint).
  function sentText(v) { return "📨 ส่งแล้ว " + (v.answered || 0) + "/" + (v.players || 0) + " คน"; }
  function sentHtml(v) {
    return '<div class="hq-sent" id="hqSent">' + sentText(v) + '</div>';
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
    if (!el) return null;
    return window.FBD.mount(el, q, Object.assign({ readOnly: true, biome: K.view().monster && K.view().monster.id, stage: K.view().monster && K.view().monster.stage }, opts || {}));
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
          head(v) +
          '<div class="hq-body">' +
            '<div class="hq-text">' +
              '<p>' + K.esc(v.q.t) + '</p>' +
              bigClockHtml(v) +
              sweepHtml(v) +
              intentHtml(v) +
            '</div>' +
            '<div class="hq-board" id="hqBoard"></div>' +
          '</div>' +
        '</div>';
      mountBoard(document.getElementById("hqBoard"), v.q);
      K.setButtons("⏹ หมดเวลา เฉลยเลย");
    },
    update: function (v) {
      var el = document.getElementById(v.timeTotal ? "hqSent" : "hqSec");
      if (el) el.textContent = v.timeTotal ? sentText(v) : (v.answered || 0) + "/" + (v.players || 0);
    },
    tick: function (v) {
      if (!v.timeTotal) { clearWindup(); return; }
      var raw = K.leftRaw ? K.leftRaw(v.endsAt) : K.left(v.endsAt);
      var s = Math.max(0, Math.ceil(raw));
      var rem = Math.max(0, Math.min(1, raw / v.timeTotal));
      var fill = 1 - rem;
      var danger = raw <= 5 && raw > 0;
      var sec = document.getElementById("hqSec");
      var fg = document.getElementById("hqClockFg");
      var wrap = document.getElementById("hqClockWrap");
      if (sec) sec.textContent = String(s);
      if (fg) fg.style.strokeDashoffset = (CLOCK_C * (1 - rem)).toFixed(2);
      // The ring fades from green (full time) through yellow to red (time up).
      if (wrap) wrap.style.setProperty("--clock-c", "hsl(" + Math.round(120 * rem) + " 85% 52%)");
      if (wrap) wrap.classList.toggle("is-danger", danger);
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
  function showCountsOn(v) {
    if (v && v.showCounts != null) return !!v.showCounts;
    if (v && v.settings && v.settings.opts) return !!v.settings.opts.showCounts;
    var c = K.ctx && K.ctx();
    return !!(c && c.room && c.room.settings && c.room.settings.opts && c.room.settings.opts.showCounts);
  }

  function statsHtml(v) {
    var r = v.reveal, counts = showCountsOn(v);
    var total = r.players || r.answered || 0;
    var seg = function (cls, k, label) { return k ? '<i class="' + cls + '" style="flex:' + k + '" title="' + label + ' ' + k + ' คน"></i>' : ''; };
    return (counts
      ? '<div class="hr-bar">' + seg("ok", r.full, "ถูกครบ") + seg("part", r.part, "ถูกบางส่วน") + seg("bad", r.wrong, "ผิด") + seg("none", r.noAnswer, "ไม่ได้ส่ง") + '</div>' +
        '<div class="hr-legend"><span class="ok">✓ ถูกครบ ' + r.full + '</span><span class="part">◐ บางส่วน ' + r.part + '</span><span class="bad">✗ ผิด ' + r.wrong + '</span>' +
          (r.crits ? '<span style="color:#fde047">⚡ CRIT ' + r.crits + '</span>' : '') +
          (r.noAnswer ? '<span class="none">… ไม่ได้ส่ง ' + r.noAnswer + '</span>' : '') + '</div>'
      : '') +
      '<div class="hr-correct"><span>ตอบถูก</span><b>' + r.full + ' / ' + total + '</b><span>คน</span></div>' +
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
    if (t.heartsLost) {
      var reason = v.sweep ? ' (ท่าใหญ่)' : (v.intent && v.intent.id === "heavy" ? ' (โจมตีหนัก −2)' : '');
      parts.push('<div class="ht-line is-bad">💥 ' + t.heartsLost + ' คนเสียหัวใจ' + reason + '</div>');
    }
    if (t.stolen) parts.push('<div class="ht-line is-bad">🫳 มอนขโมยการ์ดไป ' + t.stolen + ' ใบ</div>');
    if (t.meteor) parts.push('<div class="ht-line is-good">☄️ อุกกาบาตรวม ' + t.meteor.toLocaleString() + ' pt</div>');
    if (cards) parts.push('<div class="ht-chips"><small>การ์ดที่ใช้</small>' + cards + '</div>');
    if (ults) parts.push('<div class="ht-chips"><small>ท่าไม้ตาย</small>' + ults + '</div>');
    if (!parts.length) return "";
    return '<div class="ht-box">' + parts.join("") + '</div>';
  }

  // the reveal's next button: a work scene has no fight
  function goLabel(v) { return v.monster && v.monster.work ? "🛠️ ไปลงมือทำงาน" : "⚔️ ไปฉากต่อสู้"; }

  function cloneState(s) {
    try { return JSON.parse(JSON.stringify(s || {})); } catch (e) { return {}; }
  }

  DH.HostGame.scene("REVEAL", {
    enter: function (v) {
      var L = K.layer();
      L.className = "hg-layer is-dim";
      var classWin = v.reveal && (v.reveal.avgAcc >= 0.5);
      var storyOutcome = classWin ? v.q.win : v.q.lose;
      var wrongs = (v.reveal && v.reveal.wrongSamples) || [];
      var boardMode = "key";          // "key" | "draw" | "wrong"
      var wrongIdx = 0;
      var teacherState = {};

      L.innerHTML =
        '<div class="hq-card is-reveal" id="hqCard">' +
          head(v, '<span class="hq-num hq-key">✅ เฉลย</span>') +
          '<div class="hq-body">' +
            '<div class="hq-text">' +
              '<p>' + K.esc(v.q.t) + '</p>' +
              (storyOutcome ? '<div class="rev-story ' + (classWin ? "is-win" : "is-lose") + '">📖 ' + K.esc(storyOutcome) + '</div>' : '') +
              statsHtml(v) + tacticsHtml(v) +
            '</div>' +
            '<div class="hq-board-wrap">' +
              '<div class="hr-modes" id="hrModes">' +
                '<button type="button" class="hr-mbtn on" data-mode="key">✅ เฉลย</button>' +
                '<button type="button" class="hr-mbtn" data-mode="draw">✏️ ครูวาดเอง</button>' +
                (wrongs.length ? '<button type="button" class="hr-mbtn" data-mode="wrong">❌ คำตอบที่ผิด (' + wrongs.length + ')</button>' : '') +
              '</div>' +
              '<div class="hr-wrong-nav" id="hrWrongNav" hidden></div>' +
              '<div class="hq-board" id="hqBoard"></div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var boardEl = document.getElementById("hqBoard");
      var modesEl = document.getElementById("hrModes");
      var wrongNavEl = document.getElementById("hrWrongNav");

      function renderBoard() {
        if (modesEl) {
          modesEl.querySelectorAll(".hr-mbtn").forEach(function (b) {
            b.classList.toggle("on", b.dataset.mode === boardMode);
          });
        }
        if (wrongNavEl) wrongNavEl.hidden = boardMode !== "wrong" || !wrongs.length;

        if (boardMode === "key") {
          mountBoard(boardEl, v.q, {
            readOnly: true,
            initialState: {},
            revealData: { revealMode: "key" },
            hideToggle: true
          });
        } else if (boardMode === "draw") {
          mountBoard(boardEl, v.q, {
            readOnly: false,
            initialState: cloneState(teacherState),
            onChange: function (ns) {
              var clean = cloneState(ns);
              delete clean._meta;
              teacherState = clean;
            }
          });
        } else if (boardMode === "wrong" && wrongs.length) {
          var sample = wrongs[wrongIdx % wrongs.length];
          if (wrongNavEl) {
            wrongNavEl.innerHTML =
              '<button type="button" class="btn-sec hr-wnav-btn" data-wstep="-1">◀</button>' +
              '<span class="hr-wnav-info">แบบที่ <b>' + (wrongIdx + 1) + '/' + wrongs.length + '</b>' +
                ' · ตอบแบบนี้ ' + sample.count + ' คน' +
                (sample.labels && sample.labels.length ? ' <small>(' + K.esc(sample.labels.join(", ")) + ')</small>' : '') +
              '</span>' +
              '<button type="button" class="btn-sec hr-wnav-btn" data-wstep="1">▶</button>' +
              '<button type="button" class="btn-sec hr-wnav-edit" id="hrEditWrong">✏️ แก้บนกระดาน</button>';
          }
          mountBoard(boardEl, v.q, {
            readOnly: true,
            initialState: cloneState(sample.place),
            revealData: { revealMode: "mine" },
            hideToggle: true
          });
        }
      }

      if (modesEl) {
        modesEl.onclick = function (e) {
          var b = e.target.closest("[data-mode]");
          if (!b) return;
          boardMode = b.dataset.mode;
          renderBoard();
        };
      }
      if (wrongNavEl) {
        wrongNavEl.onclick = function (e) {
          var step = e.target.closest("[data-wstep]");
          if (step && wrongs.length) {
            wrongIdx = (wrongIdx + Number(step.dataset.wstep) + wrongs.length) % wrongs.length;
            renderBoard();
            return;
          }
          if (e.target.closest("#hrEditWrong") && wrongs.length) {
            teacherState = cloneState(wrongs[wrongIdx].place);
            boardMode = "draw";
            renderBoard();
          }
        };
      }

      renderBoard();
      K.setButtons(goLabel(v) + " ▶");
    },
    tick: function (v) {
      if (!v.autoAt) return;
      var b = K.$("hgNext");
      if (b) b.innerHTML = goLabel(v) + "ใน " + K.left(v.autoAt) + " ▶";
    },
    leave: function () {
      var c = document.getElementById("hqCard");
      if (c) c.classList.add("is-leaving");
    }
  });
})();
