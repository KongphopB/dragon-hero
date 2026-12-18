// Question library (classroom/editor.html, "📚 คลังโจทย์"). Two tabs:
//   📚 โจทย์ทั้งหมด  every game question plus the teacher's own, with filters. Any question can be edited:
//                   a simple one-object question in the full question form (qform.js: scene and answer arrows too),
//                   the others in a light form (text, explanation, time, level). Edited game questions can be reset.
//   📦 ชุดโจทย์ของฉัน the teacher's packs (pick questions for a room), as before.
// Everything is kept in this browser (store.js) and travels with every room this browser hosts.
(function () {
  var DH = window.DH, S = DH.PackStore;
  var tab = "all";           // "all" | "packs"
  var cur = null;            // the pack open in the packs tab
  var busy = false;          // a question form is open (its own click handlers run)
  var filter = { stage: 0, topic: "", lv: "", kind: "", text: "" };
  var bankFilter = { stage: 0, topic: "" };
  var openId = null;         // the question whose picture is shown in the list

  function $(id) { return document.getElementById(id); }
  function esc(s) { return DH.esc(s); }
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.hidden = true; }, 2800);
  }
  function monsterName(stage) { var st = DH.STAGES[(stage || 1) - 1]; return st ? st.name.split(" (")[0] : "ด่าน " + stage; }
  function topicName(t) { return (DH.TOPIC_LABELS && DH.TOPIC_LABELS[t]) || t || ""; }

  // Every question the library shows: [{ id, q, mine, edited }]
  function allQuestions() {
    var edits = S.edits();
    return DH.QUESTIONS.filter(function (q) { return !q.draft; }).map(function (q) {
      return { id: q.id, q: S.applyEdit(q, edits[q.id]), mine: false, edited: !!edits[q.id] };
    }).concat(S.mine().map(function (m) { return { id: m.id, q: m.q, mine: true, edited: false }; }));
  }

  // ---------------------------------------------------------------- page frame
  function render() {
    if (busy) return;
    $("editor").innerHTML =
      '<header class="su-top">' +
        '<a class="cl-link" href="host.html">← สร้างห้อง</a>' +
        '<div><h1>📚 คลังโจทย์</h1><div class="su-sub">ที่แก้และที่แต่ง เก็บในเบราว์เซอร์เครื่องนี้ และใช้กับทุกห้องที่เปิดจากเครื่องนี้</div></div>' +
      '</header>' +
      '<div class="lib-tabs" role="tablist">' +
        '<button type="button" role="tab" class="lib-tab' + (tab === "all" ? " on" : "") + '" data-tab="all">📚 โจทย์ทั้งหมด <span>' + allQuestions().length + '</span></button>' +
        '<button type="button" role="tab" class="lib-tab' + (tab === "packs" ? " on" : "") + '" data-tab="packs">📦 ชุดโจทย์ของฉัน <span>' + S.list().length + '</span></button>' +
      '</div>' +
      '<div id="libBody"></div>';
    if (tab === "all") renderAll(); else renderPacks();
  }

  // ---------------------------------------------------------------- tab 1: every question
  function renderAll() {
    var stageOpts = '<option value="0">ทุกด่าน</option>' + DH.STAGES.map(function (st, i) {
      return '<option value="' + (i + 1) + '"' + (filter.stage === i + 1 ? " selected" : "") + '>ด่าน ' + (i + 1) + ' · ' + esc(st.name.split(" (")[0]) + '</option>';
    }).join("");
    var topicOpts = '<option value="">ทุกเรื่อง</option>' + Object.keys(DH.TOPIC_LABELS).map(function (t) {
      return '<option value="' + t + '"' + (filter.topic === t ? " selected" : "") + '>' + esc(DH.TOPIC_LABELS[t]) + '</option>';
    }).join("");
    var lvOpts = '<option value="">ทุกระดับ</option>' + S.LEVELS.map(function (l) { return '<option' + (filter.lv === l ? " selected" : "") + '>' + l + '</option>'; }).join("");
    var kindOpts = [["", "ทุกแบบ"], ["bank", "📚 ของเกม"], ["edited", "✏️ ที่แก้แล้ว"], ["mine", "🧑‍🏫 ที่ครูแต่ง"]].map(function (k) {
      return '<option value="' + k[0] + '"' + (filter.kind === k[0] ? " selected" : "") + '>' + k[1] + '</option>';
    }).join("");
    $("libBody").innerHTML =
      '<div class="rpg-card lib-bar">' +
        '<div class="ed-filters">' +
          '<select id="fStage">' + stageOpts + '</select><select id="fTopic">' + topicOpts + '</select>' +
          '<select id="fLv">' + lvOpts + '</select><select id="fKind">' + kindOpts + '</select>' +
          '<input id="fText" type="search" placeholder="🔎 ค้นหาในโจทย์" value="' + esc(filter.text) + '">' +
        '</div>' +
        '<button type="button" class="btn-pri" id="libNew">✏️ เขียนโจทย์ใหม่</button>' +
      '</div>' +
      '<div class="rpg-card ed-list" id="libList"></div>';
    renderList();
  }

  function shown() {
    var text = filter.text.trim().toLowerCase();
    return allQuestions().filter(function (it) {
      var q = it.q;
      if (filter.stage && q.stage !== filter.stage) return false;
      if (filter.topic && q.topic !== filter.topic) return false;
      if (filter.lv && q.lv !== filter.lv) return false;
      if (filter.kind === "bank" && it.mine) return false;
      if (filter.kind === "edited" && !it.edited) return false;
      if (filter.kind === "mine" && !it.mine) return false;
      if (text && (String(q.t) + " " + String(q.tg)).toLowerCase().indexOf(text) < 0) return false;
      return true;
    }).sort(function (a, b) { return (a.q.stage - b.q.stage) || (a.mine - b.mine); });
  }

  function renderList() {
    var list = shown();
    $("libList").innerHTML =
      '<div class="ed-h lib-list-head"><span>แสดง <b>' + list.length + '</b> ข้อ</span>' +
        '<span class="lib-list-tip">กด 👁 ดู เพื่อเปิดภาพและคำอธิบายเฉลย</span></div>' +
      (list.length ? list.map(rowHtml).join("") : '<p class="ed-empty">ไม่พบโจทย์ตามที่กรองไว้</p>');
  }

  function lvClass(lv) {
    if (lv === "ง่าย") return " is-easy";
    if (lv === "กลาง") return " is-mid";
    if (lv === "ยาก") return " is-hard";
    return "";
  }

  function badge(it) {
    if (it.mine) return '<span class="ed-src is-mine">🧑‍🏫 ครูแต่ง</span>';
    if (it.edited) return '<span class="ed-src is-edited">✏️ แก้แล้ว</span>';
    return '<span class="ed-src is-bank">📚 ของเกม</span>';
  }

  function rowHtml(it) {
    var q = it.q, open = openId === it.id;
    return '<div class="ed-item lib-item' + (open ? " is-open" : "") + '">' +
      '<div class="lib-row">' +
        '<span class="ed-stage" title="' + esc(monsterName(q.stage)) + '">ด่าน ' + q.stage + '</span>' +
        '<div class="ed-item-body"><div class="ed-item-top"><span class="su-chip' + lvClass(q.lv) + '">' + esc(q.lv) + '</span><span class="su-chip is-topic">' + esc(topicName(q.topic)) + '</span>' +
          '<b class="lib-tg">' + esc(q.tg) + '</b>' + badge(it) + '<span class="lib-tm">⏱ ' + (q.tm || 30) + ' วิ</span></div>' +
          '<div class="ed-item-text' + (open ? " is-full" : "") + '">' + esc(q.t) + '</div></div>' +
        '<div class="ed-item-btns">' +
          '<button type="button" class="btn-sec' + (open ? " is-active" : "") + '" data-peek="' + esc(it.id) + '" title="ดูภาพและเฉลย">' + (open ? "▲ ซ่อน" : "👁 ดู") + '</button>' +
          '<button type="button" class="btn-sec" data-edq="' + esc(it.id) + '">✏️ แก้</button>' +
          (it.edited ? '<button type="button" class="btn-sec lib-reset" data-reset="' + esc(it.id) + '" title="กลับไปเป็นโจทย์เดิมของเกม">↺ คืนค่าเดิม</button>' : '') +
          (it.mine ? '<button type="button" class="btn-sec lb-danger" data-delq="' + esc(it.id) + '" title="ลบโจทย์นี้">🗑</button>' : '') +
        '</div>' +
      '</div>' +
      (open ? peekHtml(q) : '') +
    '</div>';
  }

  // The scene with the answer arrows, and the explanation.
  function peekHtml(q) {
    var svg = "";
    try { svg = window.FBD.renderSceneSvg(q, { showReveal: true, revealMode: "key" }); } catch (e) { svg = ""; }
    return '<div class="lib-peek"><div class="lib-peek-board fbd-board">' + svg + '</div>' +
      '<div class="lib-peek-why"><b>📖 คำอธิบายเฉลย</b><p>' + esc(q.why || "-") + '</p></div></div>';
  }

  // ---------------------------------------------------------------- editing
  // Same question? (to drop an edit that changes nothing)
  function proj(q) {
    var rope = q.k === "r" || (q.rp || []).length;
    return JSON.stringify([String(q.t || "").trim(), String(q.why || "").trim(), Number(q.tm), q.lv, q.tg, q.stage, q.topic, q.k,
      (q.bt || []).slice().sort(), (q.ex || []).map(function (e) { return e[0] + ":" + e[1]; }).sort(),
      rope ? (q.rp || []) : [], q.k === "inc" ? q.ia : null, q.k === "inc" && !!q.dot, q.k === "r" && !!q.two,
      q.fa || [], q.ob || "", q.k !== "r" ? (q.sf || "") : "", (q.rp || []).length ? (q.rs || "") : ""]);
  }

  function back(msg) {
    busy = false;
    render();
    if (msg) toast(msg);
  }

  // Open the right form for a question. after(id) runs once a new question is saved.
  function editQuestion(id, after) {
    if (!id) {
      busy = true;
      return DH.QForm.open(null, function (q) {
        if (!q) return back();
        var nid = S.newQid();
        if (!S.saveMine(nid, q)) return back("บันทึกไม่สำเร็จ (พื้นที่ในเบราว์เซอร์เต็ม?)");
        if (after) after(nid);
        back("บันทึกโจทย์ใหม่แล้ว");
      });
    }
    if (S.isMineId(id)) {
      var m = S.getMine(id);
      if (!m) return;
      busy = true;
      return DH.QForm.open(m.q, function (q) {
        if (q) S.saveMine(id, q);
        back(q ? "บันทึกโจทย์แล้ว" : "");
      });
    }
    var base = S.bankBase(id);
    if (!base) return;
    if (S.canEdit(base)) {
      busy = true;
      return DH.QForm.open(S.bankById(id), function (q) {
        if (!q) return back();
        if (proj(q) === proj(base)) { S.clearEdit(id); return back("ไม่มีอะไรต่างจากโจทย์เดิม"); }
        S.setEdit(id, Object.assign({ full: 1 }, q));
        back("บันทึกการแก้แล้ว ใช้กับห้องที่เปิดจากเครื่องนี้");
      });
    }
    openLight(id);
  }

  // Questions the question form can't draw (two objects, a pulley, cos/sin parts): text, explanation, time and level only.
  function openLight(id) {
    var base = S.bankBase(id), q = S.bankById(id), lv = q.lv;
    busy = true;
    $("editor").innerHTML =
      '<header class="su-top">' +
        '<button type="button" class="cl-link" id="ltCancel">← กลับ</button>' +
        '<div><h1>✏️ แก้โจทย์ของเกม</h1><div class="su-sub">ข้อนี้มีหลายวัตถุ มีรอก หรือต้องแตกแรง จึงแก้ได้เฉพาะข้อความ คำอธิบายเฉลย เวลา และระดับ (ลูกศรเฉลยคงเดิม)</div></div>' +
      '</header>' +
      '<div class="qf-grid">' +
        '<div class="qf-form">' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">1</span><h2>โจทย์</h2></div>' +
            '<textarea id="ltT" rows="4" maxlength="400">' + esc(q.t) + '</textarea></section>' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">2</span><h2>เวลาและระดับ</h2></div>' +
            '<div class="qf-two"><label>เวลาทำ (วินาที)<input type="number" id="ltTm" min="8" max="120" value="' + (q.tm || 30) + '"></label>' +
            '<label>ระดับ<select id="ltLv">' + S.LEVELS.map(function (l) { return '<option' + (l === lv ? " selected" : "") + '>' + l + '</option>'; }).join("") + '</select></label></div>' +
            '<div class="qf-tol">เดิมของเกม: ' + (base.tm || 30) + ' วินาที · ' + esc(base.lv) + '</div></section>' +
          '<section class="rpg-card su-sec"><div class="su-sec-head"><span class="su-num">3</span><h2>คำอธิบายเฉลย</h2></div>' +
            '<textarea id="ltWhy" rows="4" maxlength="800">' + esc(q.why || "") + '</textarea></section>' +
        '</div>' +
        '<div class="qf-side">' +
          '<div class="rpg-card qf-board-card"><div class="qf-board-hint">🔑 เฉลยของข้อนี้ (คงเดิม)</div>' + peekHtml(q).replace(/<div class="lib-peek-why">[\s\S]*$/, "</div>") + '</div>' +
          '<div class="rpg-card qf-save"><button type="button" class="btn-pri" id="ltSave" style="width:100%">💾 บันทึกการแก้</button>' +
            '<div class="qf-save-note">เก็บไว้ในเบราว์เซอร์เครื่องนี้ ใช้กับทุกห้องที่เปิดจากเครื่องนี้</div></div>' +
        '</div>' +
      '</div>';
    $("ltCancel").onclick = function () { back(); };
    $("ltSave").onclick = function () {
      var e = {
        t: $("ltT").value.trim() || base.t,
        why: $("ltWhy").value.trim() || base.why,
        tm: Math.max(8, Math.min(120, Math.round(Number($("ltTm").value)) || base.tm || 30)),
        lv: $("ltLv").value
      };
      if (e.t === base.t && e.why === base.why && e.tm === base.tm && e.lv === base.lv) { S.clearEdit(id); return back("ไม่มีอะไรต่างจากโจทย์เดิม"); }
      S.setEdit(id, e);
      back("บันทึกการแก้แล้ว ใช้กับห้องที่เปิดจากเครื่องนี้");
    };
  }

  // ---------------------------------------------------------------- tab 2: packs
  function coverage(qs) {
    return DH.STAGES.map(function (st, i) {
      var n = qs.filter(function (q) { return q.stage === i + 1; }).length;
      return '<span class="ed-cov' + (n ? "" : " is-empty") + '" title="' + esc(st.name) + '">ด่าน ' + (i + 1) + ' · ' + n + '</span>';
    }).join("");
  }

  function renderPacks() {
    var packs = S.list();
    if (cur && !S.get(cur.id)) cur = null;
    var qs = cur ? S.resolve(cur) : [];
    $("libBody").innerHTML =
      '<div class="ed-grid">' +
        '<aside class="rpg-card ed-packs">' +
          '<div class="ed-h">ชุดของฉัน</div>' +
          (packs.length ? packs.map(function (p) {
            return '<button type="button" class="ed-pack' + (cur && cur.id === p.id ? " on" : "") + '" data-pack="' + esc(p.id) + '">' +
              '<b>' + esc(p.name) + '</b><span>' + p.items.length + ' ข้อ</span></button>';
          }).join("") : '<p class="ed-empty">ยังไม่มีชุดโจทย์ เริ่มสร้างชุดแรกได้เลย</p>') +
          '<button type="button" class="btn-pri" id="edNew" style="width:100%;margin-top:8px">＋ ชุดใหม่</button>' +
          '<button type="button" class="btn-sec" id="edImport" style="width:100%;margin-top:6px">📥 นำเข้าไฟล์ชุดโจทย์</button>' +
        '</aside>' +
        '<section class="ed-main">' + (cur ? packHtml(qs) : '<div class="rpg-card ed-hint"><b>เลือกชุดทางซ้าย หรือกด "＋ ชุดใหม่"</b><span>ชุดโจทย์คือโจทย์ที่เลือกมาจากคลัง (ของเกมและที่ครูแต่ง) ไว้ใช้เปิดห้อง</span></div>') + '</section>' +
      '</div>';
  }

  function packHtml(qs) {
    return '<div class="rpg-card ed-pack-head">' +
        '<div class="su-field"><label for="edName">ชื่อชุด</label><input id="edName" maxlength="60" value="' + esc(cur.name) + '"></div>' +
        '<div class="su-field"><label for="edDesc">คำอธิบายสั้นๆ (ไม่บังคับ)</label><input id="edDesc" maxlength="200" value="' + esc(cur.desc || "") + '" placeholder="เช่น ทบทวนพื้นเอียงก่อนสอบ"></div>' +
        '<div class="ed-covs">' + coverage(qs) + '</div>' +
        (DH.STAGES.some(function (st, i) { return !qs.some(function (q) { return q.stage === i + 1; }); }) && qs.length
          ? '<div class="ed-warn">⚠️ บางด่านยังไม่มีโจทย์ เกมจะหยิบโจทย์จากด่านที่ใกล้ที่สุดในชุดนี้มาใช้แทน</div>' : '') +
        '<div class="ed-actions">' +
          '<button type="button" class="btn-pri" id="edAddNew">✏️ แต่งข้อใหม่</button>' +
          '<button type="button" class="btn-sec" id="edAddBank">📚 เลือกจากคลังโจทย์</button>' +
          '<span class="ed-spacer"></span>' +
          '<button type="button" class="btn-sec" id="edExport"' + (qs.length ? "" : " disabled") + '>📤 ส่งออกไฟล์</button>' +
          '<button type="button" class="btn-sec lb-danger" id="edDelete">🗑 ลบชุด</button>' +
        '</div>' +
      '</div>' +
      '<div class="rpg-card ed-list">' +
        '<div class="ed-h">โจทย์ในชุดนี้ <span>' + cur.items.length + ' ข้อ</span></div>' +
        (cur.items.length ? cur.items.map(itemHtml).join("") : '<p class="ed-empty">ยังไม่มีโจทย์ กด "✏️ แต่งข้อใหม่" หรือ "📚 เลือกจากคลังโจทย์"</p>') +
      '</div>';
  }

  function itemHtml(it, i) {
    var q = it.ref ? S.byId(it.ref) : it.q;
    if (!q) return "";
    var info = { mine: S.isMineId(it.ref), edited: !!(it.ref && !S.isMineId(it.ref) && S.getEdit(it.ref)) };
    return '<div class="ed-item">' +
      '<span class="ed-stage" title="' + esc(monsterName(q.stage)) + '">ด่าน ' + q.stage + '</span>' +
      '<div class="ed-item-body"><div class="ed-item-top"><span class="su-chip' + lvClass(q.lv) + '">' + esc(q.lv) + '</span><span class="su-chip is-topic">' + esc(q.tg) + '</span>' +
        badge(info) + '<span class="lib-tm">⏱ ' + (q.tm || 30) + ' วิ</span></div>' +
        '<div class="ed-item-text">' + esc(q.t) + '</div></div>' +
      '<div class="ed-item-btns">' +
        (it.ref ? '<button type="button" class="btn-sec" data-edq="' + esc(it.ref) + '">✏️ แก้</button>' : '') +
        '<button type="button" class="btn-sec" data-del="' + i + '" title="เอาออกจากชุด">✕</button>' +
      '</div></div>';
  }

  // the library dialog: tick questions to put them in the pack
  function bankHtml() {
    var have = {};
    cur.items.forEach(function (it) { if (it.ref) have[it.ref] = 1; });
    var qs = allQuestions().filter(function (it) {
      return (!bankFilter.stage || it.q.stage === bankFilter.stage) && (!bankFilter.topic || it.q.topic === bankFilter.topic);
    });
    return '<div class="rpg-card ed-bank">' +
      '<div class="su-modal-head"><b>📚 คลังโจทย์ (' + allQuestions().length + ' ข้อ)</b><button type="button" class="btn-sec" data-closebank style="padding:6px 12px">✕ ปิด</button></div>' +
      '<div class="ed-filters">' +
        '<select id="bkStage"><option value="0">ทุกด่าน</option>' + DH.STAGES.map(function (st, i) { return '<option value="' + (i + 1) + '"' + (bankFilter.stage === i + 1 ? " selected" : "") + '>ด่าน ' + (i + 1) + ' · ' + esc(st.name.split(" (")[0]) + '</option>'; }).join("") + '</select>' +
        '<select id="bkTopic"><option value="">ทุกเรื่อง</option>' + Object.keys(DH.TOPIC_LABELS).map(function (t) { return '<option value="' + t + '"' + (bankFilter.topic === t ? " selected" : "") + '>' + esc(DH.TOPIC_LABELS[t]) + '</option>'; }).join("") + '</select>' +
        '<button type="button" class="btn-sec" id="bkAll">✓ เลือกทั้งหมดที่เห็น</button>' +
      '</div>' +
      '<div class="ed-bank-list">' + qs.map(function (it) {
        return '<label class="ed-bank-row' + (have[it.id] ? " on" : "") + '"><input type="checkbox" data-bank="' + esc(it.id) + '"' + (have[it.id] ? " checked" : "") + '>' +
          '<span class="ed-stage">ด่าน ' + it.q.stage + '</span><span class="su-chip">' + esc(it.q.lv) + '</span>' + (it.mine ? '<span class="ed-src is-mine">🧑‍🏫</span>' : '') +
          '<span class="ed-bank-text"><b>' + esc(it.q.tg) + '</b> · ' + esc(it.q.t) + '</span></label>';
      }).join("") + '</div>' +
      '<div class="ed-bank-foot">อยู่ในชุดแล้ว ' + Object.keys(have).length + ' ข้อ · ติ๊กเพื่อเพิ่ม เอาติ๊กออกเพื่อนำออก</div>' +
    '</div>';
  }
  function openBank() { $("bank").innerHTML = bankHtml(); $("bank").hidden = false; }
  function setBank(id, on) {
    var i = cur.items.findIndex(function (it) { return it.ref === id; });
    if (on && i < 0) cur.items.push({ ref: id });
    if (!on && i >= 0) cur.items.splice(i, 1);
  }

  function persist(msg) {
    if (!S.save(cur)) return toast("บันทึกไม่สำเร็จ (พื้นที่ในเบราว์เซอร์เต็ม?)");
    if (msg) toast(msg);
  }
  function newPack() {
    cur = { id: S.newId(), name: "ชุดโจทย์ใหม่ " + new Date().toLocaleDateString("th-TH"), desc: "", items: [] };
    S.save(cur);
    tab = "packs";
    location.hash = cur.id;
  }

  // ---------------------------------------------------------------- events
  document.addEventListener("click", function (e) {
    if (busy) return;
    var t = e.target.closest("button, [data-closebank]");
    if (!t) return;
    var d = t.dataset;
    if (d.tab) { tab = d.tab; location.hash = tab === "packs" ? (cur ? cur.id : "packs") : ""; return render(); }
    if (d.peek) { openId = openId === d.peek ? null : d.peek; return renderList(); }
    if (d.edq) return editQuestion(d.edq);
    if (d.reset) {
      if (confirm("คืนข้อนี้เป็นโจทย์เดิมของเกม? (การแก้ของข้อนี้จะหายไป)")) { S.clearEdit(d.reset); render(); toast("คืนค่าเดิมแล้ว"); }
      return;
    }
    if (d.delq) {
      var used = S.list().filter(function (p) { return p.items.some(function (it) { return it.ref === d.delq; }); }).length;
      if (confirm("ลบโจทย์ที่ครูแต่งข้อนี้?" + (used ? " (จะถูกเอาออกจาก " + used + " ชุดที่ใช้อยู่ด้วย)" : "") + " ลบแล้วกู้คืนไม่ได้")) { S.removeMine(d.delq); render(); toast("ลบโจทย์แล้ว"); }
      return;
    }
    if (t.id === "libNew") return editQuestion(null);
    if (d.pack) { cur = S.get(d.pack); location.hash = cur.id; return render(); }
    if (t.id === "edNew") {
      newPack(); render();
      var n = $("edName"); if (n) { n.focus(); n.select(); }
      return;
    }
    if (t.id === "edImport") return $("importFile").click();
    if (!cur) return;
    if (t.id === "edAddNew") { var pack = cur; return editQuestion(null, function (nid) { pack.items.push({ ref: nid }); S.save(pack); }); }
    if (t.id === "edAddBank") return openBank();
    if (t.id === "edExport") return S.exportFile(cur);
    if (t.id === "edDelete") {
      if (confirm('ลบชุด "' + cur.name + '"? ลบแล้วกู้คืนไม่ได้ (โจทย์ในคลังยังอยู่ ถ้าเคยส่งออกไฟล์ไว้ นำเข้าใหม่ได้)')) { S.remove(cur.id); cur = null; location.hash = "packs"; render(); toast("ลบชุดแล้ว"); }
      return;
    }
    if (d.del) { cur.items.splice(Number(d.del), 1); persist("เอาออกจากชุดแล้ว"); return render(); }
    if (t.hasAttribute("data-closebank")) { $("bank").hidden = true; persist(); return render(); }
    if (t.id === "bkAll") {
      document.querySelectorAll("[data-bank]").forEach(function (c) { setBank(c.dataset.bank, true); });
      persist(); openBank();
    }
  });
  document.addEventListener("change", function (e) {
    if (busy) return;
    var t = e.target;
    if (t.id === "fStage") { filter.stage = Number(t.value); return renderList(); }
    if (t.id === "fTopic") { filter.topic = t.value; return renderList(); }
    if (t.id === "fLv") { filter.lv = t.value; return renderList(); }
    if (t.id === "fKind") { filter.kind = t.value; return renderList(); }
    if (t.dataset && t.dataset.bank) { setBank(t.dataset.bank, t.checked); t.closest(".ed-bank-row").classList.toggle("on", t.checked); persist(); return; }
    if (t.id === "bkStage") { bankFilter.stage = Number(t.value); return openBank(); }
    if (t.id === "bkTopic") { bankFilter.topic = t.value; return openBank(); }
    if (t.id === "importFile" && t.files[0]) {
      S.importFile(t.files[0]).then(function (r) {
        cur = r.pack; tab = "packs"; location.hash = cur.id; render();
        toast("นำเข้าแล้ว " + r.pack.items.length + " ข้อ" + (r.skipped ? " (ข้าม " + r.skipped + " ข้อที่ใช้ไม่ได้)" : ""));
      }, function (err) { toast(err.message); });
      t.value = "";
    }
  });
  document.addEventListener("input", function (e) {
    if (busy) return;
    if (e.target.id === "fText") { filter.text = e.target.value; return renderList(); }
    if (!cur) return;
    if (e.target.id === "edName") { cur.name = e.target.value.slice(0, 60) || "ชุดโจทย์"; persist(); }
    if (e.target.id === "edDesc") { cur.desc = e.target.value.slice(0, 200); persist(); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("bank").hidden) { $("bank").hidden = true; render(); } });

  // editor.html#packs, #new (a new pack), #my:xxxx (that pack: the "edit" link in room setup); otherwise all questions
  var moved = S.migrate();
  var want = decodeURIComponent(location.hash.slice(1));
  if (want === "new") newPack();
  else if (want === "packs") tab = "packs";
  else if (want) { cur = S.get(want); if (cur) tab = "packs"; }
  render();
  if (moved) toast("ย้ายโจทย์ที่ครูแต่งไว้ในชุด " + moved + " ข้อ มาไว้ในคลังโจทย์แล้ว");
})();
