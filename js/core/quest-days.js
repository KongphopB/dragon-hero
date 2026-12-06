// Quest days (classroom): one in-game day = one quest = a short journey of scenes (js/data/quest-days.js).
// Pure helpers shared by the room setup page, the server (server/shared.js) and the tests.
(function (global) {
  var DH = global.DH = global.DH || {};
  var MAX_DAYS = 5;

  function quests() { return (DH.QUEST_DAYS && DH.QUEST_DAYS.quests) || []; }

  function quest(id) {
    var list = quests();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // The day plan a teacher sent, made safe: known, non-draft quests whose questions all exist and aren't drafts;
  // no repeats; at most MAX_DAYS.
  function cleanDays(ids, questions) {
    var ok = {};
    (questions || []).forEach(function (q) { if (q && !q.draft) ok[q.id] = true; });
    var out = [];
    (Array.isArray(ids) ? ids : []).forEach(function (id) {
      var qd = quest(String(id));
      if (!qd || qd.draft || out.indexOf(qd.id) >= 0 || out.length >= MAX_DAYS) return;
      var usable = qd.scenes.length > 0 && qd.scenes.every(function (s) {
        return s.q.length > 0 && s.q.every(function (qid) { return ok[qid]; });
      });
      if (usable) out.push(qd.id);
    });
    return out;
  }

  // Days -> one flat list of scenes, in play order.
  function steps(dayIds) {
    var out = [];
    (dayIds || []).forEach(function (id, di) {
      var qd = quest(id);
      if (!qd) return;
      qd.scenes.forEach(function (s, si) {
        out.push({
          day: di + 1, questId: qd.id, sceneIdx: si, sceneTotal: qd.scenes.length, kind: s.kind,
          ob: s.ob || "", mon: s.mon || "", mini: !!s.mini, boss: !!s.boss, name: s.name || "", look: s.look || null,
          bg: qd.bg, line: s.line, qids: s.q.slice()
        });
      });
    });
    return out;
  }

  function estimateSecs(dayIds, secsPerQuestion) {
    var total = 0;
    (dayIds || []).forEach(function (id) {
      var qd = quest(id);
      if (!qd) return;
      total += 20;
      qd.scenes.forEach(function (s) { total += 25 + s.q.length * secsPerQuestion; });
    });
    return total;
  }

  function recordProgress(prev, dayIds) {
    var p = prev || { day: 0, done: [] };
    var done = (p.done || []).slice();
    (dayIds || []).forEach(function (id) { if (done.indexOf(id) < 0) done.push(id); });
    return { day: (p.day || 0) + (dayIds || []).length, done: done };
  }

  DH.QuestDays = { MAX_DAYS: MAX_DAYS, quest: quest, cleanDays: cleanDays, steps: steps, estimateSecs: estimateSecs, recordProgress: recordProgress };
})(typeof window !== "undefined" ? window : globalThis);
