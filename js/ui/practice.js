// Solo start: pick a mode (owner 2026-12-13), then the random practice screens.
//   📖 โหมดเนื้อเรื่อง  the story run as before (character creator -> lobby -> run)
//   🎯 โหมดฝึกโจทย์    random questions from every topic, no character, no timer, one try each, key + explanation after
// Rules live in js/core/practice.js. While practice is open it owns #app (like the tutorial); DH.Screens.render()
// leaves it alone. index.html?mode=story (and ?lab=1) skip the picker.
(function (global) {
  var DH = global.DH = global.DH || {};
  var P = DH.Practice;
  var chosen = /[?&]mode=story\b/.test(location.search);
  var s = null;           // practice session while open
  var cur = null;         // { q, place, res } the question on screen
  var countPick = 10;
  var open = false;       // practice screens are on (setup, questions, summary)

  function app() { return document.getElementById("app"); }
  function esc(x) { return DH.esc(x); }
  function muteBtn() {
    var on = !DH.SFX || DH.SFX.isEnabled();
    return '<button type="button" class="btn-link pr-mute" data-mute title="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '">' + (on ? "🔊" : "🔇") + '</button>';
  }
  function topicName(t) { return (DH.TOPIC_LABELS && DH.TOPIC_LABELS[t]) || t; }

  // ---------------------------------------------------------------- mode picker
  function wanted() { return !chosen && !DH.LAB && !open; }
  function close() { open = false; s = null; cur = null; DH.Screens.render(); }

  function renderPick() {
    var saved = DH.Game.getSavedRun && DH.Game.getSavedRun();
    app().innerHTML =
      '<div class="pr-top"><a class="btn-link" href="classroom/index.html">← หน้าแรก</a>' + muteBtn() + '</div>' +
      '<h1 class="pr-title">🎮 เล่นคนเดียว</h1>' +
      '<p class="pr-sub">เลือกโหมดที่อยากเล่น</p>' +
      '<div class="pr-modes">' +
        '<button type="button" class="rpg-card pr-mode" id="prStory">' +
          '<span class="pr-mode-ico">📖</span><b>โหมดเนื้อเรื่อง</b>' +
          '<span>สร้างฮีโร่ของคุณ ออกผจญภัย วาด FBD ปราบมอนสเตอร์ 5 ด่านจนถึงมังกร</span>' +
          (saved ? '<span class="pr-mode-note">⏸ มีเกมที่เล่นค้างไว้ เข้าไปเล่นต่อได้</span>' : '') +
        '</button>' +
        '<button type="button" class="rpg-card pr-mode" id="prPractice">' +
          '<span class="pr-mode-ico">🎯</span><b>โหมดฝึกโจทย์</b>' +
          '<span>สุ่มโจทย์ทุกแบบมาให้ฝึก ไม่ต้องสร้างตัวละคร ไม่จับเวลา เรื่องที่ทำผิดจะเจอบ่อยขึ้น</span>' +
        '</button>' +
      '</div>';
    document.getElementById("prStory").onclick = function () { chosen = true; DH.Screens.render(); };
    document.getElementById("prPractice").onclick = renderSetup;
  }

  // ---------------------------------------------------------------- practice: how many
  function renderSetup() {
    s = null;
    open = true;
    app().innerHTML =
      '<div class="pr-top"><button type="button" class="btn-link" id="prBack">← เลือกโหมด</button>' + muteBtn() + '</div>' +
      '<div class="rpg-card tut-card pr-setup">' +
        '<h2>🎯 โหมดฝึกโจทย์</h2>' +
        '<p>โจทย์จะสุ่มมาเรื่อยๆ จากทุกเรื่อง (พื้นราบ เชือก พื้นเอียง หลายวัตถุ แตกแรง) ตอบได้ข้อละครั้ง แล้วดูเฉลยกับคำอธิบาย</p>' +
        '<p class="tut-soft">เรื่องที่ตอบผิด จะสุ่มเจอบ่อยขึ้นจนกว่าจะตอบถูก</p>' +
        '<div class="pr-label">ฝึกกี่ข้อ</div>' +
        '<div class="pr-counts">' + P.COUNTS.map(function (n) {
          return '<button type="button" class="pr-count' + (n === countPick ? " on" : "") + '" data-count="' + n + '">' + (n ? n + " ข้อ" : "ไม่จำกัด") + '</button>';
        }).join("") + '</div>' +
        '<button type="button" class="btn-pri" id="prGo" style="width:100%;margin-top:12px">เริ่มฝึก ▶</button>' +
      '</div>';
    document.getElementById("prBack").onclick = close;
    document.querySelectorAll("[data-count]").forEach(function (b) {
      b.onclick = function () {
        countPick = Number(b.dataset.count);
        document.querySelectorAll("[data-count]").forEach(function (x) { x.classList.toggle("on", x === b); });
      };
    });
    document.getElementById("prGo").onclick = function () { s = P.newSession(countPick); nextQuestion(); };
  }

  // ---------------------------------------------------------------- practice: one question
  function heroThen(q, fn) {
    if (q.ob === "hero" && DH.Screens.kit.beatEnv) DH.Screens.kit.beatEnv().then(function (env) { fn(env.hero.url); });
    else fn(undefined);
  }

  function nextQuestion() {
    var q = P.next(s);
    cur = { q: q, place: {}, res: null };
    var stage = DH.STAGES[(q.stage || 1) - 1];
    app().innerHTML =
      '<div class="pr-top">' +
        '<span class="pr-count-now">🎯 ข้อ ' + (s.asked + 1) + (s.count ? "/" + s.count : "") + ' · ถูก ' + s.right + '</span>' +
        '<span><button type="button" class="btn-link" id="prStop">⏹ หยุดและดูสรุป</button>' + muteBtn() + '</span>' +
      '</div>' +
      '<div class="rpg-card tut-card">' +
        '<div class="pr-chips"><span class="pr-chip">' + esc(topicName(q.topic)) + '</span><span class="pr-chip">' + esc(q.lv) + '</span>' +
          (stage ? '<span class="pr-chip">ด่าน ' + q.stage + '</span>' : '') + '</div>' +
        '<div class="tut-q">📜 ' + esc(q.t) + '</div>' +
        '<div id="prBoard"></div>' +
        '<div id="prResult"></div>' +
        '<button type="button" class="btn-pri" id="prSubmit" style="width:100%;margin-top:10px">✅ ส่งคำตอบ</button>' +
      '</div>';
    document.getElementById("prStop").onclick = renderSummary;
    heroThen(q, function (heroSrc) {
      var el = document.getElementById("prBoard");
      if (!el || !cur || cur.q !== q || cur.res) return;
      global.FBD.mount(el, q, { heroSrc: heroSrc, onChange: function (st) { cur.place = st; } });
    });
    document.getElementById("prSubmit").onclick = submit;
    global.scrollTo(0, 0);
  }

  function submit() {
    var q = cur.q;
    var res = DH.Grading.gradeAnswer(q, cur.place);
    cur.res = res;
    var ok = P.record(s, q, res);
    if (DH.SFX) { if (ok) DH.SFX.hit(); else DH.SFX.hurt(); }
    // the board now shows the key (with a toggle to see the player's own arrows)
    heroThen(q, function (heroSrc) {
      var el = document.getElementById("prBoard");
      if (!el || !cur || cur.q !== q) return;
      global.FBD.mount(el, q, { heroSrc: heroSrc, readOnly: true, initialState: cur.place, revealData: { revealMode: "key" } });
    });
    var rows = '<ul class="fb-list">' + res.rows.map(function (row) {
      if (row.header) return '<li class="pr-row-head">' + esc(row.header) + '</li>';
      var fn = (DH.FORCES[row.force] && DH.FORCES[row.force].n) || row.force;
      var good = row.status === "ok";
      return '<li style="color:' + (good ? "#4ade80" : "#f87171") + '">' + (good ? "✓ " : "✗ ") + esc(fn) + " — " + esc(row.msg) + "</li>";
    }).join("") + "</ul>";
    var pct = Math.round(res.acc * 100);
    document.getElementById("prResult").innerHTML =
      '<div class="tut-result ' + (ok ? "ok" : "bad") + '">' +
        (ok ? '✅ <b>ถูกต้องครบ!</b>' : (pct >= 50 ? '🟡 <b>ถูกบางส่วน (' + pct + '%)</b>' : '❌ <b>ยังไม่ถูก (' + pct + '%)</b>')) +
        (ok ? '' : ' <span class="tut-soft">เรื่อง' + esc(topicName(q.topic)) + 'จะสุ่มมาบ่อยขึ้น</span>') +
        rows +
        '<p class="tut-why">📖 ' + esc(q.why || "").replace(/\n/g, "<br>") + '</p>' +
      '</div>';
    var btn = document.getElementById("prSubmit");
    btn.textContent = P.isDone(s) ? "ดูสรุป ▶" : "ข้อต่อไป ▶";
    btn.onclick = function () { if (P.isDone(s)) renderSummary(); else nextQuestion(); };
    document.getElementById("prResult").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------------------------------------------------------------- practice: summary
  function renderSummary() {
    var sm = P.summary(s);
    var list = sm.topics.length ? sm.topics.map(function (r) {
      var pct = Math.round(r.rate * 100);
      return '<div class="pr-topic"><span class="pr-topic-name">' + esc(r.label) + '</span>' +
        '<span class="pr-bar"><i style="width:' + pct + '%;background:' + (r.rate >= 0.7 ? "var(--ok)" : (r.rate >= 0.4 ? "var(--gold)" : "var(--bad)")) + '"></i></span>' +
        '<span class="pr-topic-n">' + r.right + '/' + r.asked + '</span></div>';
    }).join("") : '<p class="tut-soft">ยังไม่ได้ตอบข้อไหน</p>';
    var weak = sm.weak.map(function (t) { return "<b>" + esc(topicName(t)) + "</b>"; }).join(", ");
    app().innerHTML =
      '<div class="pr-top"><span class="pr-count-now">🎯 สรุปการฝึก</span>' + muteBtn() + '</div>' +
      '<div class="rpg-card tut-card">' +
        '<h2>' + (sm.asked ? (sm.rate >= 0.8 ? "🏆 เก่งมาก!" : (sm.rate >= 0.5 ? "💪 ดีขึ้นเรื่อยๆ" : "📘 ฝึกต่ออีกนิด")) : "🎯 สรุปการฝึก") + '</h2>' +
        '<p>ตอบถูกครบ <b>' + sm.right + '</b> จาก ' + sm.asked + ' ข้อ' + (sm.asked ? ' (' + Math.round(sm.rate * 100) + '%)' : '') + '</p>' +
        '<div class="pr-label">ถูก/ทำ แยกตามเรื่อง</div>' + list +
        (weak ? '<p class="pr-weak">ควรฝึกเพิ่ม: ' + weak + '</p>' : (sm.asked ? '<p class="pr-weak ok">ทุกเรื่องถูก 70% ขึ้นไปแล้ว 🎉</p>' : '')) +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
          '<button type="button" class="btn-sec" id="prModes" style="flex:0 0 auto">← เลือกโหมด</button>' +
          '<button type="button" class="btn-pri" id="prAgain" style="flex:1">🎯 ฝึกอีกรอบ</button>' +
        '</div>' +
      '</div>';
    document.getElementById("prAgain").onclick = renderSetup;
    document.getElementById("prModes").onclick = close;
    global.scrollTo(0, 0);
  }

  DH.PracticeUI = {
    wanted: wanted,
    isOpen: function () { return open; },
    renderPick: renderPick,
    open: renderSetup
  };
})(window);
