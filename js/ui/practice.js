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
      '<div class="pr-pick">' +
        '<div class="pr-top hud-strip">' +
          '<a class="btn-link pr-home" href="classroom/index.html">← หน้าแรก</a>' +
          '<span class="pr-top-mid">Dragon Hero</span>' +
          muteBtn() +
        '</div>' +
        '<section class="pr-hero">' +
          '<img class="scene-bg" src="assets/bg/bg_plaza.webp" alt="">' +
          '<div class="scene-scrim pr-hero-scrim"></div>' +
          '<div class="pr-hero-body">' +
            '<h1 class="pr-title">🎮 เล่นคนเดียว</h1>' +
            '<p class="pr-sub">เลือกโหมดที่อยากเล่น</p>' +
          '</div>' +
        '</section>' +
        '<div class="pr-modes">' +
          '<button type="button" class="rpg-card pr-mode is-story" id="prStory">' +
            '<div class="pr-mode-top"><span class="pr-mode-ico">📖</span><span class="pr-mode-tag">ผจญภัย 5 ด่าน</span></div>' +
            '<b>โหมดเนื้อเรื่อง</b>' +
            '<span class="pr-mode-desc">สร้างฮีโร่ของคุณ ออกผจญภัย วาด FBD ปราบมอนสเตอร์ 5 ด่านจนถึงมังกร</span>' +
            (saved ? '<span class="pr-mode-note">⏸ มีเกมที่เล่นค้างไว้ เข้าไปเล่นต่อได้</span>' : '') +
            '<span class="pr-mode-go">ออกเดินทาง ▶</span>' +
          '</button>' +
          '<button type="button" class="rpg-card pr-mode is-practice" id="prPractice">' +
            '<div class="pr-mode-top"><span class="pr-mode-ico">🎯</span><span class="pr-mode-tag">สุ่มทุกบท · ไม่จับเวลา</span></div>' +
            '<b>โหมดฝึกโจทย์</b>' +
            '<span class="pr-mode-desc">สุ่มโจทย์ทุกแบบมาให้ฝึก ไม่ต้องสร้างตัวละคร ไม่จับเวลา เรื่องที่ทำผิดจะเจอบ่อยขึ้น</span>' +
            '<span class="pr-mode-go">เริ่มฝึกโจทย์ ▶</span>' +
          '</button>' +
        '</div>' +
      '</div>';
    document.getElementById("prStory").onclick = function () { chosen = true; DH.Screens.render(); };
    document.getElementById("prPractice").onclick = renderSetup;
  }

  // ---------------------------------------------------------------- practice: how many
  function renderSetup() {
    s = null;
    open = true;
    app().innerHTML =
      '<div class="pr-wrap">' +
        '<div class="pr-top hud-strip">' +
          '<button type="button" class="btn-link pr-home" id="prBack">← เลือกโหมด</button>' +
          '<span class="pr-top-mid">ฝึกวาด FBD</span>' +
          muteBtn() +
        '</div>' +
        '<div class="rpg-card tut-card pr-setup">' +
          '<div class="pr-setup-head">' +
            '<span class="pr-setup-ico">🎯</span>' +
            '<div><h2>โหมดฝึกโจทย์</h2><div class="pr-setup-sub">ฝึกวาดแรง FBD ตามจังหวะตัวเอง</div></div>' +
          '</div>' +
          '<p>โจทย์จะสุ่มมาเรื่อยๆ จากทุกเรื่อง (พื้นราบ เชือก พื้นเอียง หลายวัตถุ แตกแรง) ตอบได้ข้อละครั้ง แล้วดูเฉลยกับคำอธิบาย</p>' +
          '<p class="tut-soft pr-tip-box">💡 เรื่องที่ตอบผิด จะสุ่มเจอบ่อยขึ้นจนกว่าจะตอบถูก</p>' +
          '<div class="pr-label">ฝึกกี่ข้อ</div>' +
          '<div class="pr-counts">' + P.COUNTS.map(function (n) {
            return '<button type="button" class="pr-count' + (n === countPick ? " on" : "") + '" data-count="' + n + '">' + (n ? n + " ข้อ" : "ไม่จำกัด") + '</button>';
          }).join("") + '</div>' +
          '<button type="button" class="btn-pri pr-go-btn" id="prGo">เริ่มฝึก ▶</button>' +
        '</div>' +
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
    var pctDone = s.count ? Math.min(100, Math.round((s.asked / s.count) * 100)) : 0;
    app().innerHTML =
      '<div class="pr-wrap">' +
        '<div class="pr-top hud-strip pr-hud">' +
          '<div class="pr-hud-row">' +
            '<div class="pr-hud-stats">' +
              '<span class="pr-count-now">🎯 ข้อ <b>' + (s.asked + 1) + '</b>' + (s.count ? '<small>/' + s.count + '</small>' : '') + '</span>' +
              '<span class="pr-ok-pill" id="prRightCount">✓ ถูก ' + s.right + '</span>' +
            '</div>' +
            '<div class="pr-hud-acts"><button type="button" class="btn-sec pr-stop-btn" id="prStop">⏹ หยุดและดูสรุป</button>' + muteBtn() + '</div>' +
          '</div>' +
          (s.count ? '<div class="pr-prog"><i style="width:' + pctDone + '%"></i></div>' : '') +
        '</div>' +
        '<div class="rpg-card tut-card pr-qcard">' +
          '<div class="pr-chips"><span class="pr-chip is-topic">' + esc(topicName(q.topic)) + '</span><span class="pr-chip">' + esc(q.lv) + '</span>' +
            (stage ? '<span class="pr-chip is-stage">ด่าน ' + q.stage + '</span>' : '') + '</div>' +
          '<div class="tut-q pr-qtext">📜 ' + esc(q.t) + '</div>' +
          '<div id="prBoard"></div>' +
          '<div id="prResult"></div>' +
          '<button type="button" class="btn-pri pr-go-btn" id="prSubmit">✅ ส่งคำตอบ</button>' +
        '</div>' +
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
    var rc = document.getElementById("prRightCount");
    if (rc) rc.textContent = "✓ ถูก " + s.right;
    if (DH.SFX) { if (ok) DH.SFX.hit(); else DH.SFX.hurt(); }
    // the board now shows the key (with a toggle to see the player's own arrows)
    heroThen(q, function (heroSrc) {
      var el = document.getElementById("prBoard");
      if (!el || !cur || cur.q !== q) return;
      global.FBD.mount(el, q, { heroSrc: heroSrc, readOnly: true, initialState: cur.place, revealData: { revealMode: "key" } });
    });
    var rows = '<ul class="fb-list pr-fb-list">' + res.rows.map(function (row) {
      if (row.header) return '<li class="pr-row-head">' + esc(row.header) + '</li>';
      var fn = (DH.FORCES[row.force] && DH.FORCES[row.force].n) || row.force;
      var good = row.status === "ok";
      return '<li class="pr-fb-row ' + (good ? "is-ok" : "is-err") + '">' +
        '<span class="pr-fb-mark">' + (good ? "✓" : "✗") + '</span>' +
        '<span><b>' + esc(fn) + '</b> — ' + esc(row.msg) + '</span>' +
      '</li>';
    }).join("") + "</ul>";
    var pct = Math.round(res.acc * 100);
    var tone = ok ? "ok" : (pct >= 50 ? "bad is-part" : "bad");
    var head = ok ? '✅ <b>ถูกต้องครบ!</b>'
      : (pct >= 50 ? '🟡 <b>ถูกบางส่วน (' + pct + '%)</b>' : '❌ <b>ยังไม่ถูก (' + pct + '%)</b>');
    document.getElementById("prResult").innerHTML =
      '<div class="tut-result pr-res ' + tone + '">' +
        '<div class="pr-res-head">' + head +
          (ok ? '' : '<span class="tut-soft pr-res-note">เรื่อง' + esc(topicName(q.topic)) + 'จะสุ่มมาบ่อยขึ้น</span>') +
        '</div>' +
        rows +
        '<div class="tut-why pr-why"><span class="pr-why-lbl">📖 คำอธิบายเฉลย</span><div>' + esc(q.why || "").replace(/\n/g, "<br>") + '</div></div>' +
      '</div>';
    var btn = document.getElementById("prSubmit");
    btn.textContent = P.isDone(s) ? "ดูสรุป ▶" : "ข้อต่อไป ▶";
    btn.onclick = function () { if (P.isDone(s)) renderSummary(); else nextQuestion(); };
    document.getElementById("prResult").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------------------------------------------------------------- practice: summary
  function renderSummary() {
    var sm = P.summary(s);
    var totalPct = sm.asked ? Math.round(sm.rate * 100) : 0;
    var grade = !sm.asked ? "none" : (sm.rate >= 0.8 ? "great" : (sm.rate >= 0.5 ? "mid" : "low"));
    var ico = !sm.asked ? "🎯" : (sm.rate >= 0.8 ? "🏆" : (sm.rate >= 0.5 ? "💪" : "📘"));
    var headline = sm.asked ? (sm.rate >= 0.8 ? "เก่งมาก!" : (sm.rate >= 0.5 ? "ดีขึ้นเรื่อยๆ" : "ฝึกต่ออีกนิด")) : "สรุปการฝึก";
    var list = sm.topics.length ? '<div class="pr-topics">' + sm.topics.map(function (r) {
      var pct = Math.round(r.rate * 100);
      var col = r.rate >= 0.7 ? "var(--ok)" : (r.rate >= 0.4 ? "var(--gold)" : "var(--bad)");
      return '<div class="pr-topic">' +
        '<span class="pr-topic-name">' + esc(r.label) + '</span>' +
        '<span class="pr-bar"><i style="width:' + pct + '%;background:' + col + '"></i></span>' +
        '<span class="pr-topic-n"><b>' + r.right + '/' + r.asked + '</b> <small>' + pct + '%</small></span>' +
      '</div>';
    }).join("") + '</div>' : '<p class="tut-soft">ยังไม่ได้ตอบข้อไหน</p>';
    var weak = sm.weak.map(function (t) { return '<span class="pr-weak-chip">' + esc(topicName(t)) + '</span>'; }).join(" ");
    app().innerHTML =
      '<div class="pr-wrap">' +
        '<div class="pr-top hud-strip"><span class="pr-count-now">🎯 สรุปการฝึก</span>' + muteBtn() + '</div>' +
        '<div class="rpg-card tut-card pr-sum">' +
          '<div class="pr-sum-hero is-' + grade + '">' +
            '<span class="pr-sum-ico">' + ico + '</span>' +
            '<div class="pr-sum-txt">' +
              '<h2>' + headline + '</h2>' +
              '<p>ตอบถูกครบ <b>' + sm.right + '</b> จาก ' + sm.asked + ' ข้อ</p>' +
            '</div>' +
            (sm.asked ? '<div class="pr-score-box"><b>' + totalPct + '%</b><span>ความแม่นยำ</span></div>' : '') +
          '</div>' +
          '<div class="pr-label">ถูก/ทำ แยกตามเรื่อง</div>' + list +
          (weak ? '<div class="pr-weak"><span>🎯 ควรฝึกเพิ่ม:</span> ' + weak + '</div>'
            : (sm.asked ? '<div class="pr-weak ok">🎉 ทุกเรื่องถูก 70% ขึ้นไปแล้ว เก่งมาก!</div>' : '')) +
          '<div class="pr-sum-acts">' +
            '<button type="button" class="btn-sec" id="prModes">← เลือกโหมด</button>' +
            '<button type="button" class="btn-pri" id="prAgain">🎯 ฝึกอีกรอบ</button>' +
          '</div>' +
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
