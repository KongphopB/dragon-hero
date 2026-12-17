// The teacher's question library, kept in this browser (localStorage) and used by the rooms this browser hosts:
//   "dh_q_edits"  the teacher's edits of the game's own questions: { bankId: edit }. A light edit changes the text,
//                 explanation, time or level; a full edit ({ full: 1, ... }) also changes the scene and the answer
//                 key (only for the simple one-object questions the question form can draw).
//   "dh_my_qs"    questions the teacher wrote: [{ id: "myq:...", q, updatedAt }]
//   "dh_packs"    question packs: { id: "my:...", name, desc, updatedAt, items: [{ ref: bankId | myqId }] }
//                 (packs from before the library kept written questions inside: { q }. migrate() moves them out.)
// Packs move between computers as .json files with written questions inside them.
// The server cleans everything again (server/packs.js): the edits travel with every room (settings.edits).
(function () {
  var DH = window.DH = window.DH || {};
  var KEY = "dh_packs", EDITS = "dh_q_edits", MINE = "dh_my_qs";
  var SCENES = ["flat", "inc", "r"];
  var FORCES = ["W", "N", "T", "U", "f", "F"];
  var LEVELS = ["ง่าย", "กลาง", "ยาก"];
  // fields a full edit replaces (scene, answer key, where it is used)
  var PHYS = ["k", "type", "rp", "bt", "ex", "ia", "dot", "two", "fa", "ob", "sf", "rs", "stage", "topic", "tg"];

  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function load() { var a = read(KEY, []); return Array.isArray(a) ? a : []; }
  function store(list) { return write(KEY, list); }
  function newId() { return "my:" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function newQid() { return "myq:" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function isMineId(id) { return /^myq:/.test(String(id || "")); }

  // ---------------------------------------------------------------- the game's questions, with the teacher's edits
  function bankBase(id) {
    for (var i = 0; i < DH.QUESTIONS.length; i++) if (DH.QUESTIONS[i].id === id) return DH.QUESTIONS[i];
    return null;
  }
  function edits() { var e = read(EDITS, {}); return e && typeof e === "object" && !Array.isArray(e) ? e : {}; }
  function getEdit(id) { return edits()[id] || null; }
  function setEdit(id, e) { var all = edits(); all[id] = e; return write(EDITS, all); }
  function clearEdit(id) { var all = edits(); delete all[id]; return write(EDITS, all); }

  // A bank question as this teacher's rooms will use it (the server applies the same rule, server/packs.js).
  function applyEdit(q, e) {
    if (!q || !e) return q;
    var o = Object.assign({}, q);
    if (e.full && canEdit(q)) {
      PHYS.forEach(function (k) { delete o[k]; });
      PHYS.forEach(function (k) { if (e[k] !== undefined && e[k] !== null && e[k] !== "") o[k] = e[k]; });
    }
    if (String(e.t || "").trim()) o.t = e.t;
    if (String(e.why || "").trim()) o.why = e.why;
    if (e.tm != null && isFinite(Number(e.tm))) o.tm = Math.max(8, Math.min(120, Math.round(Number(e.tm))));
    if (LEVELS.indexOf(e.lv) >= 0) o.lv = e.lv;
    return o;
  }
  function bankById(id) { var q = bankBase(id); return q ? applyEdit(q, getEdit(id)) : null; }

  // ---------------------------------------------------------------- the teacher's own questions
  function mine() { var a = read(MINE, []); return Array.isArray(a) ? a.filter(function (m) { return m && m.id && m.q; }) : []; }
  function getMine(id) { return mine().filter(function (m) { return m.id === id; })[0] || null; }
  function saveMine(id, q) {
    var all = mine().filter(function (m) { return m.id !== id; });
    var copy = Object.assign({}, q, { id: id });
    all.push({ id: id, q: copy, updatedAt: Date.now() });
    return write(MINE, all);
  }
  // Also takes the question out of every pack that used it.
  function removeMine(id) {
    write(MINE, mine().filter(function (m) { return m.id !== id; }));
    store(load().map(function (p) {
      p.items = (p.items || []).filter(function (it) { return it.ref !== id; });
      return p;
    }));
  }

  // Any question by id: the game's (with edits) or the teacher's own.
  function byId(id) {
    if (isMineId(id)) { var m = getMine(id); return m ? m.q : null; }
    return bankById(id);
  }

  // Packs from before the library kept written questions inside them ({ q }): move those into "my questions".
  function migrate() {
    var packs = load(), moved = 0;
    packs.forEach(function (p) {
      p.items = (p.items || []).map(function (it) {
        if (!it || !it.q || it.ref) return it;
        var id = newQid() + moved;
        saveMine(id, it.q);
        moved++;
        return { ref: id };
      });
    });
    if (moved) store(packs);
    return moved;
  }

  // The questions of a pack as the game sees them.
  function resolve(pack) {
    return (pack.items || []).map(function (it) { return it.ref ? byId(it.ref) : it.q; }).filter(Boolean);
  }

  // A pack as it travels (to the server or into a file): game questions by reference, written ones inside.
  function portable(pack) {
    return (pack.items || []).map(function (it) {
      if (it.q) return { q: it.q };
      if (isMineId(it.ref)) { var m = getMine(it.ref); return m ? { q: stripId(m.q) } : null; }
      return bankBase(it.ref) ? { ref: it.ref } : null;
    }).filter(Boolean);
  }
  function stripId(q) { var o = Object.assign({}, q); delete o.id; return o; }

  // What the question form can write: one object, the simple scenes, the usual forces.
  function canEdit(q) {
    // a pulley, a second object beside it, or two ropes on the ground are drawn by the game but not by the form
    return SCENES.indexOf(q.k) >= 0 && (q.type === "A" || q.type === "B") && !q.btComp && !q.pl && !q.nb &&
      !(q.two && q.k !== "r") && (q.bt || []).every(function (f) { return FORCES.indexOf(f) >= 0; });
  }

  // Basic checks before saving / after importing (the server checks again).
  function problems(q) {
    var out = [];
    if (!String(q.t || "").trim()) out.push("ยังไม่มีข้อความโจทย์");
    if (!q.ex || !q.ex.length) out.push("ยังไม่ได้วางลูกศรเฉลยบนกระดาน");
    if (!q.bt || q.bt.length < 2) out.push("เลือกปุ่มแรงให้นักเรียนอย่างน้อย 2 ปุ่ม");
    (q.ex || []).forEach(function (e) { if ((q.bt || []).indexOf(e[0]) < 0) out.push("เฉลยมีแรง " + e[0] + " แต่ไม่ได้เปิดปุ่มแรงนี้ให้นักเรียน"); });
    return out;
  }

  function list() { return load().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }); }
  function get(id) { return load().filter(function (p) { return p.id === id; })[0] || null; }
  function save(pack) {
    var all = load().filter(function (p) { return p.id !== pack.id; });
    pack.updatedAt = Date.now();
    all.push(pack);
    return store(all);
  }
  function remove(id) { store(load().filter(function (p) { return p.id !== id; })); }

  function exportFile(pack) {
    var data = { kind: "dragon-hero-pack", version: 1, name: pack.name, desc: pack.desc || "", items: portable(pack) };
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ชุดโจทย์-" + String(pack.name || "dragon-hero").replace(/[\\/:*?"<>|]+/g, "_") + ".json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // Read a pack file; keeps only items this version understands. Written questions join "my questions".
  function importFile(file) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () {
        var data;
        try { data = JSON.parse(r.result); } catch (e) { return fail(new Error("ไฟล์นี้ไม่ใช่ชุดโจทย์ (อ่าน JSON ไม่ได้)")); }
        if (!data || data.kind !== "dragon-hero-pack" || !Array.isArray(data.items)) return fail(new Error("ไฟล์นี้ไม่ใช่ชุดโจทย์ของ Dragon Hero"));
        var items = data.items.filter(function (it) {
          if (it && it.ref) return !!bankBase(it.ref);
          return it && it.q && canEdit(it.q) && !problems(it.q).length;
        }).slice(0, 80).map(function (it) { return it.ref ? { ref: it.ref } : { q: it.q }; });
        if (!items.length) return fail(new Error("ไม่พบโจทย์ที่ใช้ได้ในไฟล์นี้"));
        var pack = { id: newId(), name: String(data.name || "ชุดที่นำเข้า").slice(0, 60), desc: String(data.desc || "").slice(0, 200), items: items };
        save(pack);
        migrate();
        ok({ pack: get(pack.id), skipped: data.items.length - items.length });
      };
      r.onerror = function () { fail(new Error("อ่านไฟล์ไม่ได้")); };
      r.readAsText(file);
    });
  }

  DH.PackStore = {
    list: list, get: get, save: save, remove: remove, newId: newId, resolve: resolve, portable: portable, migrate: migrate,
    bankById: bankById, bankBase: bankBase, byId: byId, applyEdit: applyEdit,
    edits: edits, getEdit: getEdit, setEdit: setEdit, clearEdit: clearEdit,
    mine: mine, getMine: getMine, saveMine: saveMine, removeMine: removeMine, newQid: newQid, isMineId: isMineId,
    canEdit: canEdit, problems: problems, exportFile: exportFile, importFile: importFile, FORCES: FORCES, LEVELS: LEVELS
  };
})();
