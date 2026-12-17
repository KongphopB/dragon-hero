// Teacher room setup: pick a question pack, a play mode, game length and options, then create the room.
// Choices are remembered on this computer (localStorage "dh_host_setup") for next lesson.
(function () {
  var DH = window.DH;
  var KEY = "dh_host_setup";

  // Questions per stage (slime, goblin, fenrir, orc, dragon) for each game length.
  var LENGTHS = {
    short:  { name: "สั้น", perStage: [1, 1, 1, 2, 3] },
    medium: { name: "กลาง", perStage: DH.STAGES.map(function (s) { return s.count; }) },
    long:   { name: "ยาว", perStage: [3, 3, 3, 4, 5] }
  };
  var PACES = {
    normal:  { name: "ปกติ", note: "ตามที่โจทย์กำหนด", mult: 1 },
    slow:    { name: "ให้เวลาเพิ่ม", note: "×1.5 สำหรับห้องที่ช้า", mult: 1.5 },
    untimed: { name: "ไม่จับเวลา", note: "", mult: 1.3 }
  };
  var MODES = {
    sync: {
      name: "ทั้งห้องโจทย์เดียวกัน",
      desc: "โจทย์ขึ้นกลางจอครู ทุกคนตอบพร้อมกัน ครูกดไปข้อถัดไป",
      fit: "เหมาะกับสอนในคาบ เฉลยและอธิบายไปด้วยกัน"
    },
    self: {
      name: "ต่างคนต่างทำ",
      desc: "แต่ละคนได้โจทย์ของตัวเองตามจุดอ่อน ทำเสร็จไปข้อต่อเองไม่ต้องรอ",
      fit: "เหมาะกับฝึกท้ายคาบ ห้องที่เร็วช้าต่างกัน"
    }
  };
  // How the lesson is built: quest days first (default), or the whole zone run (classic).
  var PLANS = {
    days:  { name: "📅 เควสรายวัน", note: "1–5 วัน วันละ 1 เควสตามบทเรียน" },
    zones: { name: "🗺️ ไล่ครบทุกเขต", note: "5 ด่าน จบที่บอสมังกร" }
  };
  var DAY_COUNTS = { 1: { name: "1 วัน" }, 2: { name: "2 วัน" }, 3: { name: "3 วัน" }, 4: { name: "4 วัน" }, 5: { name: "5 วัน" } };
  var TOGGLES = [
    { id: "cards", name: "การ์ดกลยุทธ์ & ท่าไม้ตาย", note: "นักเรียนใช้การ์ดบนมือถือ มอนประกาศท่าก่อนทุกข้อ" },
    { id: "noHp", name: "โหมดไม่ใช้เลือด", note: "ไม่มีหลอดเลือดมอนและหัวใจ แข่งกันเก็บ pt อย่างเดียว ทุกฉากเล่นครบทุกข้อ", syncOnly: true },
    { id: "hideWrong", name: "ซ่อนชื่อคนที่ตอบผิด", note: "ฉากตีมอนบนจอครูไม่โชว์ชื่อคนที่ตอบผิด" },
    { id: "showCounts", name: "โชว์จำนวนคนถูก/ผิดตอนเฉลย", note: "ปิดไว้ = เห็นแค่ลูกศรของทั้งห้องกับจุดที่ควรระวัง" },
    { id: "autoNext", name: "เฉลยแล้วไปต่อเองใน 10 วิ", note: "ปิดไว้ = ครูกดไปต่อเอง (มีเวลาอธิบายเฉลย)", syncOnly: true },
    { id: "sound", name: "เสียงบนจอครู", note: "เสียงเอฟเฟกต์ตอนตีมอนและนับเวลา" }
  ];

  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
  var st = {
    cls: saved.cls || "",
    pack: DH.allPacks().some(function (p) { return p.id === saved.pack; }) ? saved.pack : DH.PACKS[0].id,
    mode: MODES[saved.mode] ? saved.mode : "sync",
    length: LENGTHS[saved.length] ? saved.length : "medium",
    pace: PACES[saved.pace] ? saved.pace : "normal",
    opts: Object.assign({ cards: true, noHp: false, hideWrong: true, showCounts: false, autoNext: false, sound: true }, saved.opts || {}),
    plan: PLANS[saved.plan] ? saved.plan : "days",
    ndays: DAY_COUNTS[saved.ndays] ? String(saved.ndays) : "1",      // days in this lesson (a string, like the other choices)
    // one quest id per day ("" = not picked yet); only quests that can still be played are kept
    dayPlan: (Array.isArray(saved.dayPlan) ? saved.dayPlan : []).map(function (id) { return playable(id) ? id : ""; }),
    advOpen: false
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        cls: st.cls, pack: st.pack, mode: st.mode, length: st.length, pace: st.pace, opts: st.opts,
        plan: st.plan, ndays: st.ndays, dayPlan: st.dayPlan
      }));
    } catch (e) { /* ignore */ }
  }

  // ---------- quest days ----------
  function playable(id) { return !!id && DH.QuestDays && DH.QuestDays.cleanDays([id], DH.QUESTIONS).length === 1; }
  function questList() { return ((DH.QUEST_DAYS && DH.QUEST_DAYS.quests) || []).filter(function (q) { return playable(q.id); }); }
  function topicLabel(id) {
    var t = ((DH.QUEST_DAYS && DH.QUEST_DAYS.topics) || []).filter(function (x) { return x.id === id; })[0];
    return t ? t.label : id;
  }
  function days() { var out = []; for (var i = 0; i < Number(st.ndays); i++) out.push(st.dayPlan[i] || ""); return out; }
  function pickedDays() { return days().filter(Boolean); }
  function daysReady() { return days().every(Boolean); }
  function progress() { return DH.ClassProgress ? DH.ClassProgress.get(st.cls) : null; }
  function dayStart() { var p = progress(); return (p ? p.day : 0) + 1; }
  function hasFight(q) { return q.scenes.some(function (s) { return s.kind === "fight"; }); }
  function questCount(ids) {
    return ids.reduce(function (n, id) { var q = DH.QuestDays.quest(id); return n + (q ? q.scenes.reduce(function (a, s) { return a + s.q.length; }, 0) : 0); }, 0);
  }
  function questChips(q, doneIds) {
    var qCount = (q.scenes || []).reduce(function (a, s) { return a + ((s.q && s.q.length) || 0); }, 0);
    return '<span class="su-chip">' + qCount + ' ข้อ</span>' +
      (doneIds.indexOf(q.id) >= 0 ? '<span class="su-chip is-done">✓ เล่นแล้ว</span>' : '');
  }

  // The day slots, the class's progress line and the day count (redrawn when the class name changes).
  function daysHtml() {
    var p = progress(), start = dayStart(), done = p ? p.done : [];
    var progLine = !st.cls.trim()
      ? ''
      : (p ? '<div class="su-prog-note is-active"><span>📅 ห้อง <b>' + esc(st.cls.trim()) + '</b> เล่นไปแล้ว ' + p.day + ' วัน · คาบนี้เริ่มที่ <b>วันที่ ' + start + '</b></span>' +
            '<button type="button" class="su-peek" id="suReset">↺ เริ่มนับวันใหม่</button></div>'
         : '<div class="su-prog-note">📅 ห้อง <b>' + esc(st.cls.trim()) + '</b> ยังไม่เคยเล่นเควสรายวัน · เริ่มที่ <b>วันที่ 1</b></div>');
    return progLine +
      '<div class="su-row"><label>จำนวนวันในคาบนี้</label>' + seg("ndays", DAY_COUNTS, function (k, d) { return d.name; }) + '</div>' +
      '<div class="su-opts packs su-day-grid" aria-label="เควสแต่ละวัน">' + days().map(function (id, i) {
        var q = id ? DH.QuestDays.quest(id) : null;
        return '<div class="su-opt su-day-card' + (q ? " on" : " is-empty") + '" role="button" tabindex="0" data-slot="' + i + '">' +
          '<span class="su-rec su-day-num">วันที่ ' + (start + i) + '</span>' +
          (q ? '<div class="su-day-head"><span class="su-day-ico">' + esc(q.icon || "📋") + '</span><b class="su-name">' + esc(q.title) + '</b></div>' +
               '<div class="su-meta">' + questChips(q, done) + '</div>' +
               '<span class="su-desc">แตะเพื่อเปลี่ยนเควส</span>'
             : '<div class="su-day-head"><span class="su-day-ico is-plus">＋</span><b class="su-name">เลือกเควส</b></div>' +
               '<span class="su-desc">แตะเพื่อเลือกเควสของวันนี้</span>') +
        '</div>';
      }).join("") + '</div>';
  }

  // Quest library sheet for one day slot, grouped by topic.
  var sheetSlot = -1;
  function openSheet(i) {
    sheetSlot = i;
    var p = progress(), done = p ? p.done : [], plan = days();
    var el = document.getElementById("qSheet");
    if (!el) {
      document.body.insertAdjacentHTML("beforeend", '<div class="su-modal" id="qSheet" hidden role="dialog" aria-modal="true" aria-label="เลือกเควส"><div class="rpg-card" id="qSheetCard"></div></div>');
      el = document.getElementById("qSheet");
    }
    var list = questList();
    document.getElementById("qSheetCard").innerHTML =
      '<div class="su-modal-head su-qhead"><b>📋 เลือกเควสของวันที่ ' + (dayStart() + i) + '</b><button type="button" class="btn-sec" data-qclose style="padding:6px 12px">✕ ปิด</button></div>' +
      DH.QUEST_DAYS.topics.map(function (t) {
        var qs = list.filter(function (q) { return q.topic === t.id; });
        if (!qs.length) return "";
        return '<div class="su-qgroup"><div class="su-qtopic"><b>' + esc(t.label) + '</b><span>' + qs.length + ' เควส</span></div>' +
          '<div class="su-opts su-qgrid">' + qs.map(function (q) {
            var other = plan.indexOf(q.id);
            var used = other >= 0 && other !== i;
            return '<div class="su-opt su-qcard' + (plan[i] === q.id ? " on" : "") + (used ? " is-off" : "") + '" role="button" tabindex="0"' +
              (used ? ' aria-disabled="true"' : ' data-quest="' + esc(q.id) + '"') + '>' +
              '<div class="su-day-head"><span class="su-day-ico">' + esc(q.icon || "📋") + '</span><b class="su-name">' + esc(q.title) + '</b></div>' +
              '<div class="su-meta">' + questChips(q, done) + (used ? '<span class="su-chip is-used">อยู่ในวันที่ ' + (dayStart() + other) + ' แล้ว</span>' : '') + '</div>' +
            '</div>';
          }).join("") + '</div></div>';
      }).join("");
    el.hidden = false;
  }
  function closeSheet() { var el = document.getElementById("qSheet"); if (el) el.hidden = true; sheetSlot = -1; }
  function pack() { return DH.allPacks().filter(function (p) { return p.id === st.pack; })[0] || DH.PACKS[0]; }
  function total(len) { return LENGTHS[len].perStage.reduce(function (a, b) { return a + b; }, 0); }

  // Rough lesson length: answer time + answer key + battle per question, plus stage transitions and the ending.
  // Quest days use the same time per question (the whole bank's average, played together).
  function minutes() {
    var isDays = st.plan === "days";
    var p = isDays ? DH.PACKS[0] : pack(), n = total(st.length), pace = PACES[st.pace];
    var sync = isDays || st.mode === "sync";
    var answer = p.avgTime * pace.mult * (sync ? 0.85 : 0.7);
    var reveal = sync ? (st.opts.autoNext ? 10 : 20) : 6;
    var perQ = answer + reveal + 7;
    if (isDays) return Math.max(1, Math.round((DH.QuestDays.estimateSecs(pickedDays(), perQ) + 90) / 60));
    var secs = 10 + n * perQ + 5 * 13 + 90;
    return Math.max(5, Math.round(secs / 60));
  }

  function esc(s) { return DH.esc(s); }

  function levelBar(p) {
    var t = Math.max(1, p.count);
    return '<div class="su-lv" title="ง่าย ' + p.levels["ง่าย"] + ' · กลาง ' + p.levels["กลาง"] + ' · ยาก ' + p.levels["ยาก"] + '">' +
      '<i class="e" style="width:' + (100 * p.levels["ง่าย"] / t) + '%"></i>' +
      '<i class="m" style="width:' + (100 * p.levels["กลาง"] / t) + '%"></i>' +
      '<i class="h" style="width:' + (100 * p.levels["ยาก"] / t) + '%"></i></div>' +
      '<div class="su-lv-key"><span class="e">ง่าย ' + p.levels["ง่าย"] + '</span><span class="m">กลาง ' + p.levels["กลาง"] + '</span><span class="h">ยาก ' + p.levels["ยาก"] + '</span></div>';
  }

  function packCard(p) {
    return '<div class="su-opt' + (p.id === st.pack ? " on" : "") + '" role="radio" tabindex="0" aria-checked="' + (p.id === st.pack) + '" data-pack="' + p.id + '">' +
      (p.recommended ? '<span class="su-rec">แนะนำ</span>' : '') +
      (p.mine ? '<span class="su-rec su-mine">ของฉัน</span>' : '') +
      '<b class="su-name">' + esc(p.name) + '</b>' +
      '<span class="su-desc">' + esc(p.desc) + '</span>' +
      '<div class="su-meta"><span class="su-chip">📝 ' + p.count + ' ข้อ</span>' +
        p.topics.map(function (t) { return '<span class="su-chip">' + esc(DH.TOPIC_LABELS[t] || t) + '</span>'; }).join("") + '</div>' +
      levelBar(p) +
      '<span class="su-peek-row"><button type="button" class="su-peek" data-peek="' + p.id + '">👁 ดูตัวอย่างโจทย์</button>' +
        (p.mine ? '<a class="su-peek su-edit" href="editor.html#' + encodeURIComponent(p.id) + '">✏️ แก้ชุดนี้</a>' : '') + '</span>' +
    '</div>';
  }

  // Little pictures of the two modes: one projector question for all phones vs. each phone on its own question.
  function modeArt(mode) {
    var phone = function (x, fill, mark) {
      return '<rect x="' + x + '" y="54" width="26" height="38" rx="5" fill="#1e293b" stroke="#64748b" stroke-width="2"/>' +
        '<rect x="' + (x + 4) + '" y="60" width="18" height="20" rx="2" fill="' + fill + '"/>' +
        '<text x="' + (x + 13) + '" y="75" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">' + mark + '</text>';
    };
    if (mode === "sync") {
      return '<svg viewBox="0 0 240 96" aria-hidden="true">' +
        '<rect x="62" y="6" width="116" height="40" rx="4" fill="#0f172a" stroke="#fbbf24" stroke-width="2"/>' +
        '<rect x="96" y="12" width="48" height="28" rx="3" fill="#fde68a"/>' +
        '<text x="120" y="31" text-anchor="middle" font-size="15" font-weight="800" fill="#0f172a">ข้อ 3</text>' +
        '<path d="M120 46 L76 54 M120 46 L120 54 M120 46 L164 54" stroke="#fbbf24" stroke-dasharray="3 3" stroke-width="1.5" fill="none"/>' +
        phone(63, "#fde68a", "3") + phone(107, "#fde68a", "3") + phone(151, "#fde68a", "3") +
      '</svg>';
    }
    return '<svg viewBox="0 0 240 96" aria-hidden="true">' +
      '<rect x="62" y="6" width="116" height="40" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>' +
      '<rect x="72" y="16" width="96" height="7" rx="3" fill="#334155"/><rect x="72" y="16" width="70" height="7" rx="3" fill="#ef4444"/>' +
      '<rect x="72" y="29" width="30" height="6" rx="3" fill="#4ade80"/><rect x="72" y="37" width="52" height="4" rx="2" fill="#38bdf8"/>' +
      phone(63, "#86efac", "2") + phone(107, "#7dd3fc", "5") + phone(151, "#fca5a5", "4") +
      '<text x="208" y="78" font-size="16" fill="#94a3b8">⟳</text>' +
    '</svg>';
  }

  function modeCard(id) {
    var m = MODES[id];
    return '<div class="su-opt' + (id === st.mode ? " on" : "") + '" role="radio" tabindex="0" aria-checked="' + (id === st.mode) + '" data-mode="' + id + '">' +
      '<div class="su-illu">' + modeArt(id) + '</div>' +
      '<b class="su-name">' + (id === "sync" ? "👩‍🏫 " : "🏃 ") + m.name + '</b>' +
      '<span class="su-desc">' + m.desc + '</span>' +
      '<span class="su-fit">✦ ' + m.fit + '</span>' +
    '</div>';
  }

  function seg(field, defs, labelFn) {
    return '<div class="su-seg" role="radiogroup">' + Object.keys(defs).map(function (k) {
      return '<button type="button" role="radio" aria-checked="' + (st[field] === k) + '" class="' + (st[field] === k ? "on" : "") + '" data-' + field + '="' + k + '">' + labelFn(k, defs[k]) + '</button>';
    }).join("") + '</div>';
  }

  function render() {
    var p = pack(), n = total(st.length);
    var isDays = st.plan === "days";
    var short = !isDays && p.count < n;
    var mode = isDays ? "sync" : st.mode;      // quest days are played together
    var dN = pickedDays().length;
    var paceNote = function (k, d) {
      var note = k === "untimed" ? (st.mode === "sync" ? "ครูกดหมดเวลาเอง" : "ทำจนเสร็จทีละข้อ") : d.note;
      return d.name + '<small>' + note + '</small>';
    };
    document.getElementById("setup").innerHTML =
      '<header class="su-top">' +
        '<a class="cl-link" href="index.html">← กลับ</a>' +
        '<div><h1>🏰 สร้างห้องเรียน</h1><div class="su-sub">ตั้งค่า 3 อย่าง แล้วรับรหัสห้องให้นักเรียน</div></div>' +
      '</header>' +
      '<div class="su-grid">' +
        '<div class="su-main">' +
          '<section class="rpg-card su-sec">' +
            '<div class="su-sec-head"><span class="su-num">1</span><h2>' + (isDays ? 'เควสรายวัน' : 'ชุดโจทย์') + '</h2><span>' + (isDays ? 'เลือกเควสให้ตรงบทเรียน' : 'เลือก 1 ชุด') + '</span></div>' +
            '<div class="su-plan-block"><label>รูปแบบบทเรียน</label>' + seg("plan", PLANS, function (k, d) { return d.name + '<small>' + d.note + '</small>'; }) + '</div>' +
            '<div class="su-field"><label for="clsName">ชื่อห้อง / ชั้นเรียน <span style="color:var(--mute);font-weight:400">(ไม่บังคับ · ขึ้นบนจอและไฟล์ผลคะแนน)</span></label>' +
              '<input id="clsName" maxlength="30" placeholder="เช่น ม.4/2 คาบ 3" value="' + esc(st.cls) + '"></div>' +
            (isDays
              ? '<div id="suDays">' + daysHtml() + '</div>'
              : '<div class="su-opts packs" role="radiogroup" aria-label="ชุดโจทย์">' + DH.allPacks().map(packCard).join("") +
                  '<a class="su-opt su-new" href="editor.html#new"><span class="su-plus">＋</span><b>คลังโจทย์ & ชุดของครู</b><span class="su-desc">ดู แก้ หรือเขียนโจทย์เพิ่ม แล้วจัดเป็นชุด กลับมาเลือกที่นี่</span></a>' +
                '</div>') +
          '</section>' +
          '<section class="rpg-card su-sec">' +
            '<div class="su-sec-head"><span class="su-num">2</span><h2>โหมดการเล่น</h2></div>' +
            (isDays
              ? '<div class="su-note">📅 เควสรายวันเล่นแบบทั้งห้องโจทย์เดียวกัน (โจทย์ขึ้นจอครู ทุกคนตอบพร้อมกัน)</div>'
              : '<div class="su-opts modes" role="radiogroup" aria-label="โหมดการเล่น">' + modeCard("sync") + modeCard("self") + '</div>') +
          '</section>' +
          '<section class="rpg-card su-sec">' +
            '<div class="su-sec-head"><span class="su-num">3</span><h2>' + (isDays ? 'เวลาต่อข้อ' : 'ความยาวเกม') + '</h2><span>' + (isDays ? 'จำนวนข้อตามเควสที่เลือก' : '5 ด่าน จบที่บอสมังกร') + '</span></div>' +
            (isDays ? '' : '<div class="su-row"><label>จำนวนโจทย์</label>' + seg("length", LENGTHS, function (k, d) { return d.name + '<small>' + total(k) + ' ข้อ</small>'; }) + '</div>') +
            (short ? '<div class="su-warn">⚠️ ชุดนี้มี ' + p.count + ' ข้อ น้อยกว่า ' + n + ' ข้อ บางข้อจะวนมาซ้ำ</div>' : '') +
            '<div class="su-row"><label>เวลาต่อข้อ</label>' + seg("pace", PACES, paceNote) + '</div>' +
          '</section>' +
          '<section class="rpg-card su-sec su-adv-open">' +
            '<div class="su-sec-head"><span class="su-num">4</span><h2>⚙️ ตั้งค่าเพิ่มเติม</h2><span>ค่าเริ่มต้นใช้ได้เลย</span></div>' +
            '<div class="su-toggles">' + TOGGLES.map(function (t) {
              var off = t.syncOnly && mode !== "sync";
              return '<label class="su-tog' + (off ? " is-off" : "") + '"><span class="su-tog-txt"><b>' + t.name + '</b><span>' + (off ? "ใช้เฉพาะโหมดทั้งห้องโจทย์เดียวกัน" : t.note) + '</span></span>' +
                '<input type="checkbox" data-opt="' + t.id + '"' + (st.opts[t.id] ? " checked" : "") + (off ? " disabled" : "") + '><span class="su-switch"></span></label>';
            }).join("") + '</div>' +
          '</section>' +
        '</div>' +
        '<aside class="su-side">' +
          '<div class="rpg-card su-sum">' +
            '<h3>สรุปห้องนี้</h3>' +
            '<dl>' +
              '<dt>ห้อง</dt><dd>' + (st.cls ? esc(st.cls) : '<span style="color:var(--mute);font-weight:400">ไม่ได้ตั้งชื่อ</span>') + '</dd>' +
              (isDays
                ? '<dt>เควส</dt><dd>' + st.ndays + ' วัน · เลือกแล้ว ' + dN + '/' + st.ndays + '</dd>'
                : '<dt>ชุดโจทย์</dt><dd>' + esc(p.name) + '</dd>') +
              '<dt>โหมด</dt><dd>' + MODES[mode].name + '</dd>' +
              '<dt>โจทย์</dt><dd>' + (isDays ? questCount(pickedDays()) + ' ข้อ' : n + ' ข้อ · ' + LENGTHS[st.length].name) + '</dd>' +
              '<dt>เวลาต่อข้อ</dt><dd>' + PACES[st.pace].name + '</dd>' +
              '<dt>การ์ดกลยุทธ์</dt><dd>' + (st.opts.cards ? "เปิด" : "ปิด") + '</dd>' +
              (mode === "sync" && st.opts.noHp ? '<dt>โหมดไม่ใช้เลือด</dt><dd>เปิด</dd>' : '') +
            '</dl>' +
            '<div class="su-sum-row">' +
              '<div class="su-time"><b>≈ ' + minutes() + ' นาที</b><span>เวลาเล่นโดยประมาณ</span></div>' +
              '<button type="button" class="btn-pri" id="btnCreate"' + (isDays && !daysReady() ? ' disabled' : '') + '>สร้างห้อง &amp; รับรหัส ▶</button>' +
            '</div>' +
            '<div class="su-note">' + (isDays && !daysReady() ? 'เลือกเควสให้ครบทุกวันก่อนสร้างห้อง' : 'ยังแก้การตั้งค่าได้ในหน้ารอนักเรียน') + '</div>' +
          '</div>' +
        '</aside>' +
      '</div>';
  }

  function set(field, val) { st[field] = val; save(); render(); }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-peek],[data-pack],[data-mode],[data-length],[data-pace],[data-plan],[data-ndays],[data-slot],[data-quest],[data-qclose],#suReset,#btnCreate,[data-close],#peekPrev,#peekNext");
    if (!el) return;
    if (el.dataset.plan) return set("plan", el.dataset.plan);
    if (el.dataset.ndays) return set("ndays", el.dataset.ndays);
    if (el.dataset.slot) return openSheet(Number(el.dataset.slot));
    if (el.dataset.quest) {
      var plan = days();
      plan[sheetSlot] = el.dataset.quest;
      st.dayPlan = plan.concat(st.dayPlan.slice(plan.length));
      closeSheet();
      save();
      return render();
    }
    if (el.hasAttribute("data-qclose")) return closeSheet();
    if (el.id === "suReset") {
      var cls = st.cls;
      DH.Ask("เริ่มนับวันของห้อง " + cls.trim() + " ใหม่ตั้งแต่วันที่ 1? (เครื่องหมาย ✓ เควสที่เล่นแล้วจะหายด้วย)", "เริ่มใหม่").then(function (ok) {
        if (ok) { DH.ClassProgress.reset(cls); render(); }
      });
      return;
    }
    if (el.dataset.peek) { e.stopPropagation(); openPeek(el.dataset.peek); return; }
    if (el.dataset.pack) return set("pack", el.dataset.pack);
    if (el.dataset.mode) return set("mode", el.dataset.mode);
    if (el.dataset.length) return set("length", el.dataset.length);
    if (el.dataset.pace) return set("pace", el.dataset.pace);
    if (el.id === "btnCreate") {
      save();
      if (st.plan === "days") {
        if (!daysReady()) return;
        return DH.Lobby.open({
          cls: st.cls, pack: DH.PACKS[0].id, mode: "sync", length: st.length, pace: st.pace, opts: st.opts,
          days: days(), dayStart: dayStart(), edits: DH.PackStore ? DH.PackStore.edits() : {}
        });
      }
      var settings = { cls: st.cls, pack: st.pack, mode: st.mode, length: st.length, pace: st.pace, opts: st.opts };
      // a teacher pack lives in this browser, so it travels to the server with the new room
      if (/^my:/.test(st.pack)) { var mine = DH.PackStore.get(st.pack); if (mine) settings.customPack = { name: mine.name, items: DH.PackStore.portable(mine) }; }
      // so are the teacher's edits of the game's questions (คลังโจทย์): they apply to every room this browser hosts
      if (DH.PackStore) settings.edits = DH.PackStore.edits();
      return DH.Lobby.open(settings);
    }
    if (el.hasAttribute("data-close")) return closePeek();
    if (el.id === "peekPrev") return showPeek(-1);
    if (el.id === "peekNext") return showPeek(1);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closePeek(); closeSheet(); }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".su-opt[role=radio], .su-opt[role=button]")) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener("change", function (e) {
    if (e.target.dataset.opt) { st.opts[e.target.dataset.opt] = e.target.checked; save(); render(); }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "clsName") {
      st.cls = e.target.value;
      save();
      var dd = document.querySelector(".su-sum dd");
      if (dd) dd.innerHTML = st.cls ? esc(st.cls) : '<span style="color:var(--mute);font-weight:400">ไม่ได้ตั้งชื่อ</span>';
      // the day numbers and ✓ marks follow the class name (redrawn without touching the input being typed in)
      var dz = document.getElementById("suDays");
      if (dz) dz.innerHTML = daysHtml();
    }
  });
  document.addEventListener("toggle", function (e) {
    if (e.target.classList && e.target.classList.contains("su-adv")) st.advOpen = e.target.open;
  }, true);

  // ---------- sample question viewer ----------
  var peekPack = null, peekIdx = 0;
  function openPeek(id) {
    peekPack = DH.allPacks().filter(function (p) { return p.id === id; })[0];
    peekIdx = 0;
    document.getElementById("peek").hidden = false;
    showPeek(0);
  }
  function showPeek(step) {
    var qs = peekPack.questions;
    peekIdx = (peekIdx + step + qs.length) % qs.length;
    var q = qs[peekIdx];
    document.getElementById("peekTitle").textContent = "ตัวอย่างโจทย์ · " + peekPack.name;
    document.getElementById("peekMeta").innerHTML = ['<span class="su-chip">' + esc(q.lv) + '</span>', '<span class="su-chip">' + esc(q.tg) + '</span>', '<span class="su-chip">⏱ ' + q.tm + ' วิ</span>'].join("");
    document.getElementById("peekQ").textContent = q.t;
    document.getElementById("peekPos").textContent = (peekIdx + 1) + " / " + qs.length;
    window.FBD.mount(document.getElementById("peekBoard"), q, { readOnly: true, biome: DH.STAGES[(q.stage || 1) - 1] && DH.STAGES[(q.stage || 1) - 1].monsterId });
  }
  function closePeek() { document.getElementById("peek").hidden = true; }

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.hidden = true; }, 2800);
  }

  render();
})();
