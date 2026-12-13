// Question form for the pack editor: the teacher picks a scene, writes the question, chooses which
// force buttons students get, and places the answer arrows on the same FBD board students use.
// "ลองทำเป็นนักเรียน" grades a try with the game's own grading.
//   DH.QForm.open(question or null, done(questionOrNull))
(function () {
  var DH = window.DH, S = DH.PackStore;
  var q = null, done = null, mode = "key", tryState = null;

  var SCENES = [["flat", "🟫 พื้นราบ"], ["inc", "⛰️ พื้นเอียง"], ["r", "🪢 แขวนด้วยเชือก"]];
  // Themed look (sprites in js/data/prop-sprites.js, ground/rope looks in js/ui/fbd-board.js).
  // [id, name, stages it belongs to, words in the question text that suggest it]. "" = plain box (last resort).
  // No monster pictures (mon_*): the owner found them odd as FBD objects (2026-11-30).
  var OBJECTS = [
    ["slime_awake", "ลูกสไลม์", [1], ["ลูกสไลม์", "สไลม์"]],
    ["slime", "ลูกสไลม์ (หลับ)", [1], ["สไลม์หลับ", "หลับ"]],
    ["slime_ko", "ลูกสไลม์ (สลบ)", [1], ["สลบ"]],
    ["goo_ball", "ก้อนเมือก", [1], ["ก้อนเมือก", "ลูกเมือก"]],
    ["cart", "รถเข็น / เกวียน", [1, 2], ["เกวียน", "รถเข็น", "รถลาก"]],
    ["chest", "หีบสมบัติ", [2], ["หีบ", "สมบัติ"]],
    ["cage_wood", "กรงไม้", [2], ["กรงไม้", "กรง"]],
    ["boulder", "หินกลม", [2, 3], ["หินกลม", "ก้อนหิน", "หิน"]],
    ["spiked_ball", "ลูกตุ้มหนาม", [2, 4], ["ลูกตุ้มหนาม", "หนาม"]],
    ["sled", "เลื่อน", [3], ["เลื่อนหิมะ", "รถเลื่อน"]],
    ["stone_block", "หินเหลี่ยม", [3, 4], ["หินเหลี่ยม", "ก้อนหินเหลี่ยม", "บล็อก", "แท่งหิน"]],
    ["iron_ball", "ลูกตุ้มเหล็ก", [4], ["ลูกตุ้มเหล็ก", "ลูกตุ้ม", "ลูกเหล็ก"]],
    ["cage", "กรงเหล็ก", [5], ["กรงเหล็ก"]],
    ["chest_gold", "หีบสมบัติมังกร", [5], ["หีบทอง", "สมบัติมังกร"]],
    ["lava_rock", "หินลาวา", [5], ["หินลาวา", "ก้อนลาวา"]],
    ["crystal_shard", "คริสตัล", [5], ["คริสตัล", "ผลึก", "อัญมณี"]],
    ["shield_sled", "เพื่อนบนโล่", [5], ["บนโล่"]],
    ["veg_crate", "ลังผัก", [1], ["ลังผัก", "ผัก"]],
    ["hay_bale", "ฟาง", [1], ["ฟาง"]],
    ["shop_sign", "ป้ายร้าน", [1], ["ป้ายร้าน", "ป้าย"]],
    ["sack", "กระสอบ", [1, 2], ["กระสอบ"]],
    ["water_bucket", "ถังน้ำ", [1, 3], ["ถังน้ำ", "ถัง"]],
    ["wooden_beam", "คานไม้", [2, 4], ["คานไม้", "ท่อนไม้", "คาน"]],
    ["bell", "ระฆัง", [2, 4], ["ระฆัง"]],
    ["lantern", "ตะเกียง", [3], ["ตะเกียง", "โคมไฟ"]],
    ["trunk", "หีบเดินทาง", [3], ["หีบเดินทาง", "กระเป๋าเดินทาง"]],
    ["mine_cart", "รถเหมือง", [4], ["รถเหมือง", "รถราง", "รถแร่"]],
    ["anvil", "ทั่งตีเหล็ก", [4], ["ทั่ง"]],
    ["dragon_egg", "ไข่มังกร", [5], ["ไข่มังกร", "ไข่"]],
    ["", "กล่องธรรมดา", [], ["กล่อง"]]];
  // What a new question starts with in each stage (before the text suggests something better).
  var STAGE_DEFAULT = { 1: "slime_awake", 2: "chest", 3: "sled", 4: "stone_block", 5: "lava_rock" };
  var SURFACES = [["", "ตามด่าน (ฝืด)"], ["ice", "น้ำแข็ง (ลื่น)"], ["goo", "เมือกสไลม์ (ลื่น)"], ["oil", "น้ำมัน (ลื่น)"],
    ["steel", "เหล็กขัดมัน (ลื่น)"], ["obsidian", "ออบซิเดียน (ลื่น)"]];
  var ROPES = [["", "เชือก"], ["vine", "เถาวัลย์"], ["chain", "โซ่"], ["goo", "เส้นเมือก"]];
  var LEVELS = ["ง่าย", "กลาง", "ยาก"];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return DH.esc(s); }

  function blank() {
    return { k: "flat", stage: 1, lv: "ง่าย", topic: "flat", tg: "", t: "", why: "", tm: 25,
      bt: ["W", "N", "F", "f"], ex: [], rp: [], fa: [], ia: 30, dot: 0, two: 0 };
  }

  // The question exactly as the game will see it (what the board and the grading get).
  function asGame() {
    var o = {
      id: "preview", stage: q.stage, type: q.k === "inc" ? "B" : "A", lv: q.lv, topic: q.topic, tg: q.tg || "โจทย์ของครู", st: "สมดุล",
      k: q.k, rp: (q.rp || []).slice(), bt: q.bt.slice(), t: q.t, ex: q.ex.map(function (e) { return e.slice(); }), why: q.why, tm: q.tm
    };
    if (q.k === "inc") { o.ia = q.ia; if (q.dot) o.dot = 1; }
    if (q.k === "r" && q.two) o.two = 1;
    if (q.fa && q.fa.length) o.fa = q.fa.slice();
    if (q.ob) o.ob = q.ob;
    if (q.sf && q.k !== "r") o.sf = q.sf;
    if (q.rs && (q.rp || []).length) o.rs = q.rs;
    return o;
  }

  function placeFromEx(ex) {
    var all = {};
    ex.forEach(function (e) { all[e[0]] = all[e[0]] === undefined ? e[1] : [].concat(all[e[0]], e[1]); });
    return { all: all, A: {}, B: {} };
  }
  function exFromPlace(st) {
    var out = [], all = (st && st.all) || {};
    // answers are graded exactly, so a key arrow dropped between lock angles moves onto the nearest one
    Object.keys(all).forEach(function (k) { [].concat(all[k]).forEach(function (a) { out.push([k, DH.Grading.nearestLock(a)]); }); });
    return out;
  }

  // ---------------------------------------------------------------- form
  function seg(name, items, val) {
    return '<div class="su-seg">' + items.map(function (it) {
      return '<button type="button" class="' + (String(val) === String(it[0]) ? "on" : "") + '" data-set="' + name + '" data-val="' + it[0] + '">' + it[1] + '</button>';
    }).join("") + '</div>';
  }
  function pick(id, items, val) {
    return '<select id="' + id + '">' + items.map(function (it) {
      return '<option value="' + it[0] + '"' + ((val || "") === it[0] ? " selected" : "") + '>' + esc(it[1]) + '</option>';
    }).join("") + '</select>';
  }
  function num(id, val, min, max, suffix) {
    return '<span class="qf-num"><input type="number" id="' + id + '" value="' + val + '" min="' + min + '" max="' + max + '">' + (suffix || "") + '</span>';
  }

  // ---------------------------------------------------------------- themed object (picture picker)
  // Longest word first, so "หินลาวา" wins over "หิน" and "ราชาสไลม์" over "สไลม์".
  var OB_WORDS = [];
  OBJECTS.forEach(function (o) { o[3].forEach(function (w) { OB_WORDS.push([w, o[0]]); }); });
  OB_WORDS.sort(function (a, b) { return b[0].length - a[0].length; });

  function obGuess(text) {
    text = String(text || "");
    for (var i = 0; i < OB_WORDS.length; i++) if (text.indexOf(OB_WORDS[i][0]) >= 0) return OB_WORDS[i][1];
    return null;
  }
  // While the teacher hasn't picked a picture, the object follows the question text, then the stage.
  function autoOb() {
    if (!q.__obAuto) return false;
    var g = obGuess(q.t);
    var next = g !== null ? g : (STAGE_DEFAULT[q.stage] || "");
    if (next === (q.ob || "")) return false;
    q.ob = next;
    return true;
  }
  function obThumb(id) {
    var src = id && DH.PROP_SPRITES && DH.PROP_SPRITES[id];
    return src ? '<img src="' + src + '" alt="">' : '<span class="qf-ob-box">📦</span>';
  }
  function obButton(o) {
    return '<button type="button" class="qf-ob' + ((q.ob || "") === o[0] ? " on" : "") + '" data-ob="' + o[0] + '" title="' + esc(o[1]) + '">' +
      obThumb(o[0]) + '<span>' + esc(o[1]) + '</span></button>';
  }
  function obPickerHtml() {
    var mine = OBJECTS.filter(function (o) { return o[2].indexOf(q.stage) >= 0; });
    var rest = OBJECTS.filter(function (o) { return o[2].indexOf(q.stage) < 0; });
    return '<div class="qf-label">วัตถุในฉาก <small>' + (q.__obAuto ? "(เลือกให้อัตโนมัติจากด่านและโจทย์ · แตะรูปเพื่อเปลี่ยน)" : "(แตะรูปเพื่อเปลี่ยน)") + '</small></div>' +
      '<div class="qf-obs-head">ของในด่าน ' + q.stage + '</div>' +
      '<div class="qf-obs">' + mine.map(obButton).join("") + '</div>' +
      '<details class="qf-obs-more"' + (mine.some(function (o) { return o[0] === (q.ob || ""); }) ? "" : " open") + '><summary>ของด่านอื่น ๆ (' + rest.length + ')</summary>' +
      '<div class="qf-obs">' + rest.map(obButton).join("") + '</div></details>';
  }
  function refreshObPicker() {
    var el = $("qfObWrap");
    if (el) el.innerHTML = obPickerHtml();
  }

  function sceneHtml() {
    var h = seg("k", SCENES, q.k) +
      '<div id="qfObWrap">' + obPickerHtml() + '</div>';
    if (q.k !== "r") h += '<div class="qf-row"><label>พื้น <small>(ลื่น = ไม่มี f)</small></label>' + pick("qfSf", SURFACES, q.sf) + '</div>';
    if (q.k === "inc") {
      h += '<div class="qf-row"><label>มุมพื้นเอียง θ</label>' + num("qfIa", q.ia, 5, 80, "°") + '</div>' +
        '<div class="qf-row"><label>วัตถุ</label>' + seg("dot", [[0, "📦 กล่อง"], [1, "⚪ ทรงกลม"]], q.dot ? 1 : 0) + '</div>';
    }
    if (q.k === "r" || q.k === "inc") {
      var ropes = q.k === "r" ? (q.two ? 2 : 1) : (q.rp.length ? 1 : 0);
      h += '<div class="qf-row"><label>เชือก</label>' + (q.k === "r" ? seg("two", [[0, "1 เส้น"], [1, "2 เส้น"]], q.two ? 1 : 0) : seg("rope", [[0, "ไม่มี"], [1, "มีเชือกผูก"]], ropes)) + '</div>';
      if (ropes) h += '<div class="qf-row"><label>หน้าตาเชือก</label>' + pick("qfRs", ROPES, q.rs) + '</div>';
      for (var i = 0; i < ropes; i++) h += '<div class="qf-row"><label>ทิศเชือก ' + (ropes > 1 ? (i + 1) : "") + '</label>' + num("qfRp" + i, q.rp[i] != null ? q.rp[i] : (i ? 30 : 150), 0, 359, "° <small>(0°=ขวา 90°=ขึ้น)</small>") + '</div>';
    }
    h += '<div class="qf-row"><label>แรงที่โจทย์ให้มา</label>' + seg("fa", [["", "ไม่มี"], ["on", "มีลูกศร F ในฉาก"]], q.fa && q.fa.length ? "on" : "") + '</div>';
    if (q.fa && q.fa.length) h += '<div class="qf-row"><label>ทิศของ F</label>' + num("qfFa", q.fa[0], 0, 359, "°") + '</div>';
    return h;
  }

  function formHtml() {
    var stageOpts = DH.STAGES.map(function (st, i) { return '<option value="' + (i + 1) + '"' + (q.stage === i + 1 ? " selected" : "") + '>ด่าน ' + (i + 1) + ' · ' + esc(st.name.split(" (")[0]) + '</option>'; }).join("");
    var topicOpts = Object.keys(DH.TOPIC_LABELS).filter(function (t) { return t !== "multi" && t !== "decompose"; })
      .map(function (t) { return '<option value="' + t + '"' + (q.topic === t ? " selected" : "") + '>' + esc(DH.TOPIC_LABELS[t]) + '</option>'; }).join("");
    return '<header class="su-top">' +
        '<button type="button" class="cl-link" id="qfCancel">← กลับไปที่ชุด</button>' +
        '<div><h1>✏️ ' + (q.__new ? "แต่งโจทย์ใหม่" : "แก้โจทย์") + '</h1><div class="su-sub">โจทย์วัตถุเดียว: พื้นราบ พื้นเอียง หรือแขวนด้วยเชือก</div></div>' +
      '</header>' +
      '<div class="qf-grid">' +
        '<div class="qf-form">' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">1</span><h2>ฉาก</h2></div>' + sceneHtml() + '</section>' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">2</span><h2>โจทย์</h2></div>' +
            '<textarea id="qfT" rows="3" maxlength="400" placeholder="เช่น กล่องมวล 5 kg วางนิ่งบนพื้นเอียง 30° ที่ฝืด">' + esc(q.t) + '</textarea>' +
            '<div class="qf-label">ปุ่มแรงที่ให้นักเรียนเลือก <small>(ใส่ตัวหลอกได้)</small></div>' +
            '<div class="qf-forces">' + S.FORCES.map(function (f) {
              return '<label class="qf-force"><input type="checkbox" data-force="' + f + '"' + (q.bt.indexOf(f) >= 0 ? " checked" : "") + '><span style="--fc:' + DH.FORCES[f].c + '">' + esc(DH.FORCES[f].n) + '</span></label>';
            }).join("") + '</div>' +
          '</section>' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">3</span><h2>ใช้ตอนไหน</h2></div>' +
            '<div class="qf-two"><label>ด่าน (มอนสเตอร์)<select id="qfStage">' + stageOpts + '</select></label>' +
            '<label>เรื่อง<select id="qfTopic">' + topicOpts + '</select></label></div>' +
            '<div class="qf-row"><label>ระดับ</label>' + seg("lv", LEVELS.map(function (l) { return [l, l]; }), q.lv) + '</div>' +
            '<div class="qf-two"><label>หัวข้อสั้นๆ<input id="qfTg" maxlength="40" value="' + esc(q.tg) + '" placeholder="เช่น พื้นเอียงฝืด"></label>' +
            '<label>เวลาทำ (วินาที)<input type="number" id="qfTm" min="8" max="120" value="' + q.tm + '"></label></div>' +
          '</section>' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">4</span><h2>คำอธิบายเฉลย</h2></div>' +
            '<textarea id="qfWhy" rows="3" maxlength="800" placeholder="อธิบายว่าทำไมแต่ละแรงชี้ทิศนั้น (นักเรียนเห็นหลังตอบ)">' + esc(q.why) + '</textarea>' +
          '</section>' +
        '</div>' +
        '<div class="qf-side">' +
          '<div class="rpg-card qf-board-card">' +
            seg("mode", [["key", "🎯 วางลูกศรเฉลย"], ["try", "🧑‍🎓 ลองทำเป็นนักเรียน"]], mode) +
            '<div class="qf-board-hint" id="qfHint"></div>' +
            '<div id="qfBoard"></div>' +
            '<div id="qfUnder"></div>' +
          '</div>' +
          '<div class="rpg-card qf-save"><div id="qfProblems"></div>' +
            '<button type="button" class="btn-pri" id="qfSave" style="width:100%">💾 บันทึกโจทย์</button></div>' +
        '</div>' +
      '</div>';
  }

  function keyList() {
    if (!q.ex.length) return '<p class="qf-empty">ลากปุ่มแรงขึ้นไปวางรอบวัตถุเพื่อทำเฉลย</p>';
    return '<div class="qf-keys">' + q.ex.map(function (e, i) {
      return '<span class="qf-key" style="--fc:' + (DH.FORCES[e[0]] || {}).c + '"><b>' + esc((DH.FORCES[e[0]] || {}).short || e[0]) + '</b>' +
        '<select data-angle="' + i + '" title="มุมของลูกศรเฉลย">' + DH.Grading.LOCK_ANGLES.map(function (a) {
          return '<option value="' + a + '"' + (a === e[1] ? " selected" : "") + '>' + a + '°</option>';
        }).join("") + '</select></span>';
    }).join("") + '</div><div class="qf-tol">นักเรียนต้องวางลูกศรให้ตรงมุมเป๊ะ (เลือกได้เฉพาะมุมที่ลูกศรล็อกได้)</div>';
  }

  function drawBoard() {
    var g = asGame();
    $("qfHint").textContent = mode === "key"
      ? "วางลูกศรของแรงที่ถูกต้องทุกแรง นี่คือเฉลยของข้อนี้"
      : "ลองตอบเหมือนนักเรียน แล้วกดตรวจ เพื่อดูว่าเกมตรวจตามที่คิดไว้ไหม";
    if (mode === "key") {
      window.FBD.mount($("qfBoard"), g, { initialState: placeFromEx(q.ex), onChange: function (st) {
        q.ex = exFromPlace(st);
        // an arrow that was moved onto a lock angle is redrawn there, so the board shows the real key
        var moved = JSON.stringify(placeFromEx(q.ex).all) !== JSON.stringify(st.all || {});
        $("qfUnder").innerHTML = keyList(); checks();
        if (moved) setTimeout(drawBoard, 0);
      } });
      $("qfUnder").innerHTML = keyList();
    } else {
      tryState = null;
      var ctrl = window.FBD.mount($("qfBoard"), g, { onChange: function (st) { tryState = st; } });
      $("qfUnder").innerHTML = '<button type="button" class="btn-sec" id="qfCheck" style="width:100%;margin-top:8px">✔️ ตรวจคำตอบนี้</button><div id="qfResult"></div>';
      $("qfCheck").onclick = function () {
        var r = DH.Grading.gradeAnswer(g, tryState || ctrl.getState());
        var pct = Math.round(r.acc * 100);
        $("qfResult").innerHTML = '<div class="qf-res ' + (pct >= 100 ? "ok" : (pct >= 50 ? "part" : "bad")) + '"><b>ได้ ' + pct + '%</b>' +
          '<ul class="fb-list">' + r.rows.map(function (row) {
            if (row.header) return '<li>' + esc(row.header) + '</li>';
            var ok = row.status === "ok";
            return '<li style="color:' + (ok ? "#4ade80" : "#f87171") + '">' + (ok ? "✓" : "✗") + ' ' + esc((DH.FORCES[row.force] || {}).n || row.force) + ' — ' + esc(row.msg) + '</li>';
          }).join("") + '</ul></div>';
      };
    }
  }

  function checks() {
    var list = S.problems(asGame());
    $("qfProblems").innerHTML = list.length ? '<ul class="qf-problems">' + list.map(function (p) { return '<li>⚠️ ' + esc(p) + '</li>'; }).join("") + '</ul>' : '<div class="qf-ok">✅ พร้อมบันทึก</div>';
    $("qfSave").disabled = list.length > 0;
  }

  function draw() {
    document.getElementById("editor").innerHTML = formHtml();
    drawBoard();
    checks();
  }

  // ---------------------------------------------------------------- events (only while the form is open)
  function onClick(e) {
    if (!q) return;
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.ob !== undefined) {
      q.ob = b.dataset.ob;
      q.__obAuto = false;
      q.__dirty = true;
      refreshObPicker();
      drawBoard();
      return;
    }
    if (b.dataset.set) {
      var name = b.dataset.set, val = b.dataset.val;
      if (name === "mode") { mode = val; return draw(); }
      if (name === "k") {
        q.k = val;
        q.rp = val === "r" ? [90] : [];
        q.two = 0;
        if (val === "inc" && q.topic === "flat") q.topic = "incline";
        if (val === "r" && q.topic === "flat") q.topic = "rope";
        if (val === "flat") q.topic = "flat";
        if (val === "r" && q.bt.indexOf("T") < 0) q.bt.push("T");
      }
      if (name === "dot") q.dot = Number(val);
      if (name === "two") {
        q.two = Number(val);
        q.rp = q.two ? [150, 30] : [90];
        if (q.two && q.bt.indexOf("U") < 0) q.bt.push("U");
      }
      if (name === "rope") { q.rp = Number(val) ? [30] : []; if (Number(val) && q.bt.indexOf("T") < 0) q.bt.push("T"); }
      if (name === "fa") q.fa = val ? [0] : [];
      if (name === "lv") q.lv = val;
      return draw();
    }
    if (b.id === "qfCancel") {
      if (!q.__dirty || confirm("ออกโดยไม่บันทึก?")) { var d = done; close(); d(null); }
      return;
    }
    if (b.id === "qfSave") {
      var g = asGame();
      delete g.id;
      var d2 = done; close(); d2(g);
    }
  }

  function onInput(e) {
    if (!q) return;
    var t = e.target, id = t.id, v = t.value;
    q.__dirty = true;
    if (id === "qfSf" || id === "qfRs") {
      q[{ qfSf: "sf", qfRs: "rs" }[id]] = v;
      drawBoard();
      return;
    }
    if (id === "qfT" || id === "qfStage") {
      if (id === "qfT") q.t = v; else q.stage = Number(v);
      if (autoOb() || id === "qfStage") {
        refreshObPicker();
        clearTimeout(onInput.obTimer);
        onInput.obTimer = setTimeout(drawBoard, 300);
      }
      checks();
      return;
    }
    if (id === "qfWhy") q.why = v;
    else if (id === "qfTg") q.tg = v;
    else if (id === "qfTm") q.tm = Math.max(8, Math.min(120, Number(v) || 25));
    else if (id === "qfTopic") q.topic = v;
    else if (id === "qfIa" || id === "qfFa" || /^qfRp\d$/.test(id)) {
      // scene numbers redraw the board once the teacher stops typing
      var n = ((Math.round(Number(v)) % 360) + 360) % 360;
      if (id === "qfIa") q.ia = Math.max(5, Math.min(80, Math.round(Number(v)) || 30));
      else if (id === "qfFa") q.fa = [n];
      else q.rp[Number(id.slice(4))] = n;
      clearTimeout(onInput.timer);
      onInput.timer = setTimeout(drawBoard, 400);
      return;
    } else if (t.dataset.force) {
      var f = t.dataset.force;
      if (t.checked && q.bt.indexOf(f) < 0) q.bt.push(f);
      if (!t.checked) q.bt = q.bt.filter(function (x) { return x !== f; });
      drawBoard();
    } else if (t.dataset.angle) {
      q.ex[Number(t.dataset.angle)][1] = DH.Grading.nearestLock(v);
      clearTimeout(onInput.timer);
      onInput.timer = setTimeout(drawBoard, 400);
    }
    checks();
  }

  function close() {
    document.removeEventListener("click", onClick);
    document.removeEventListener("input", onInput);
    document.removeEventListener("change", onInput);
    q = null; done = null;
  }

  DH.QForm = {
    open: function (question, cb) {
      q = Object.assign(blank(), question ? JSON.parse(JSON.stringify(question)) : { __new: true });
      q.bt = (q.bt || []).filter(function (f) { return S.FORCES.indexOf(f) >= 0; });
      q.rp = q.rp || [];
      q.fa = q.fa || [];
      // a question saved in the ±12° days may have an answer between lock angles
      q.ex = (q.ex || []).map(function (e) { return [e[0], DH.Grading.nearestLock(e[1])]; });
      delete q.tol;
      // New questions (and old ones still showing the plain box) pick a themed object automatically.
      q.__obAuto = !q.ob;
      autoOb();
      done = cb;
      mode = "key";
      document.addEventListener("click", onClick);
      document.addEventListener("input", onInput);
      document.addEventListener("change", onInput);
      draw();
    }
  };
})();
