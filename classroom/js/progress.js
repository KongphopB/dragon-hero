// Quest days: how far each class has got, kept in this teacher's browser (no login, no server).
//   DH.ClassProgress.get(cls)                 -> { day, done } | null    day = days played so far, done = quest ids played
//   DH.ClassProgress.save(cls, days, gameKey) -> { day, done } | null    after a lesson; the same gameKey counts once
//   DH.ClassProgress.reset(cls)                                          start the class's day count again
// Storage: localStorage "dh_class_progress" = { [class name]: { day, done, last } }. An empty class name keeps nothing.
(function (global) {
  var DH = global.DH = global.DH || {};
  var KEY = "dh_class_progress";

  function key(cls) { return String(cls == null ? "" : cls).trim(); }

  function readAll() {
    try {
      var o = JSON.parse(global.localStorage.getItem(KEY) || "{}");
      return o && typeof o === "object" && !Array.isArray(o) ? o : {};
    } catch (e) { return {}; }
  }
  function writeAll(all) {
    try { global.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage full or off: progress is a nicety */ }
  }

  function get(cls) {
    var k = key(cls);
    if (!k) return null;
    var r = readAll()[k];
    if (!r || !(r.day > 0)) return null;
    return { day: r.day, done: Array.isArray(r.done) ? r.done.slice() : [] };
  }

  function save(cls, days, gameKey) {
    var k = key(cls);
    if (!k) return null;
    var all = readAll(), prev = all[k] || null;
    if (gameKey && prev && prev.last === gameKey) return get(k);
    var next = DH.QuestDays.recordProgress(prev && prev.day > 0 ? { day: prev.day, done: prev.done || [] } : null, days || []);
    if (gameKey) next.last = gameKey;
    all[k] = next;
    writeAll(all);
    return get(k);
  }

  function reset(cls) {
    var k = key(cls);
    if (!k) return;
    var all = readAll();
    delete all[k];
    writeAll(all);
  }

  DH.ClassProgress = { get: get, save: save, reset: reset };
})(typeof window !== "undefined" ? window : globalThis);
