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
          ob: s.ob || "", mon: s.mon || "", mini: !!s.mini, boss: !!s.boss, cont: !!(s.cont && si > 0), name: s.name || "", look: s.look || null,
          bg: qd.bg, place: s.place || qd.place || "", line: s.line, qids: s.q.slice(), texts: s.text || null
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

  // ---- work crews: who does the job on a work target, read from the question's own forces ----
  // A key row is [name, angle]; a split force comes as "F cos30°" + "F sin30°", so parts of one force are added back up.
  function forceVectors(ex, pick) {
    var groups = {}, order = [];
    ex.forEach(function (e) {
      if (!Array.isArray(e)) return;
      var name = String(e[0]), base = name.split(" ")[0];
      if (!pick(base)) return;
      var m = name.match(/(cos|sin)\s*(\d+(?:\.\d+)?)/), w = 1;
      if (m) { var r = Number(m[2]) * Math.PI / 180; w = m[1] === "cos" ? Math.cos(r) : Math.sin(r); }
      var a = Number(e[1]) * Math.PI / 180;
      if (!groups[base]) { groups[base] = { x: 0, y: 0 }; order.push(base); }
      groups[base].x += w * Math.cos(a);
      groups[base].y += w * Math.sin(a);
    });
    return order.map(function (k) { return groups[k]; });
  }

  // The crew (1 or 2 people, best answers first) for one question, so the picture never adds a force the answer doesn't have:
  //   F along the ground  -> one pulls in front, one pushes behind (front = where F points; "ดึง/ลาก" puts the puller first)
  //   F mostly upward     -> two lift, one on each side
  //   a rope and a surface -> one person hauls the rope (no extra push)
  //   ropes, no surface   -> one person on each rope, on the rope's side
  //   nothing applied, or several objects pressing on each other -> one person checks it, hands off
  // Each member: { pose: "pull"|"push"|"lift"|"rope"|"check", side: "L"|"R" of the prop, flip: true = faces left }.
  function crewFor(q) {
    var check = [{ pose: "check", side: "L", flip: false }];
    var ex = q && q.ex;
    if (!Array.isArray(ex)) return check;
    var hasN = ex.some(function (e) { return Array.isArray(e) && e[0] === "N"; });
    var F = forceVectors(ex, function (b) { return b === "F"; });
    var ropes = forceVectors(ex, function (b) { return /^[TU]/.test(b); });
    function along(v, pullFirst) {
      var fwd = v.x >= 0 ? "R" : "L", flip = v.x < 0;
      var pull = { pose: "pull", side: fwd, flip: flip }, push = { pose: "push", side: fwd === "R" ? "L" : "R", flip: flip };
      // a rope pulled upward at an angle: the puller holds it at that angle (degrees above the ground)
      var rise = Math.round(Math.atan2(v.y, Math.abs(v.x)) * 180 / Math.PI);
      if (rise > 3) pull.ang = Math.min(80, rise);
      return pullFirst ? [pull, push] : [push, pull];
    }
    // a load hung on a pulley (DH.hangOf): one person hauls the free end, drawn hanging on the pulley's right
    var hang = DH.hangOf ? DH.hangOf(q) : null;
    if (hang && hang.pulley) return [{ pose: "rope", side: "R", flip: true }];
    // a hung load pushed sideways: one person reaches it with a long stick from the side the push comes from
    // (nobody walks: the load stays hanging where it is)
    if (hang && F.length && Math.abs(F[0].x) >= 0.3 * Math.sqrt(F[0].x * F[0].x + F[0].y * F[0].y)) {
      return [{ pose: "pole", side: F[0].x >= 0 ? "L" : "R", flip: F[0].x < 0 }];
    }
    if (F.length) {
      var f = F[0];
      if (Math.abs(f.x) < 0.3 * Math.sqrt(f.x * f.x + f.y * f.y)) return [{ pose: "lift", side: "L", flip: false }, { pose: "lift", side: "R", flip: true }];
      // on a slope (q.ia) a level push is one person on the push side: a level rope from up the slope would miss
      if (Number(q.ia) > 0 && Math.abs(f.y) < 0.05 * Math.abs(f.x)) return [along(f, false)[0]];
      return along(f, /ดึง|ลาก/.test([q.st, q.tg, q.t].join(" ")));
    }
    // a rope straight up on something resting on the ground (over a pulley to a hanging weight): nobody pulls it
    if (ropes.length && hasN && Math.abs(ropes[0].x) < 0.3 * Math.sqrt(ropes[0].x * ropes[0].x + ropes[0].y * ropes[0].y)) return check;
    if (ropes.length && hasN) return [along(ropes[0], true)[0]];
    if (ropes.length) {
      var used = {};
      return ropes.slice(0, 2).map(function (v) {
        var side = v.x > 0.05 ? "R" : (v.x < -0.05 ? "L" : (used.L ? "R" : "L"));
        if (used[side]) side = side === "L" ? "R" : "L";
        used[side] = true;
        return { pose: "rope", side: side, flip: side === "R" };
      });
    }
    return check;
  }

  DH.QuestDays = { MAX_DAYS: MAX_DAYS, quest: quest, cleanDays: cleanDays, steps: steps, estimateSecs: estimateSecs, recordProgress: recordProgress, crewFor: crewFor };
})(typeof window !== "undefined" ? window : globalThis);
