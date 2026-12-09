// Mastery rules (T9): pure functions to prove real skill vs lucky guesses.
// Loaded in browser pages (file:// safe) and Node (server/shared.js) onto window.DH.Mastery.
(function (global) {
  var DH = global.DH = global.DH || {};

  var TOPICS = ["flat", "rope", "incline", "multi", "decompose"];
  var TOPIC_SHORT = {
    flat: "พื้นราบ",
    rope: "แรงตึงเชือก",
    incline: "พื้นเอียง",
    multi: "วัตถุซ้อน",
    decompose: "แตกแรง"
  };
  var TIER_META = {
    mastered:  { icon: "🟢", label: "คล่องแล้ว", cls: "t-mastered" },
    early:     { icon: "🔵", label: "ถูกแล้ว รอวัดซ้ำ", cls: "t-early" },
    improving: { icon: "🟡", label: "กำลังดีขึ้น", cls: "t-improving" },
    unstable:  { icon: "🔴", label: "ยังไม่นิ่ง", cls: "t-unstable" },
    unseen:    { icon: "⚪", label: "ยังไม่เจอ", cls: "t-unseen" }
  };
  var MIN_IMPROVING_RATE = 0.25;   // guards against "1 right of 10" being misclassified as improving

  // Parent missing-force codes: if a student omitted the force entirely, they didn't pass its direction test.
  var DIR_REQUIRES_PRESENT = {
    N_VERTICAL: "MISS_N",
    W_TILTED: "MISS_W",
    T_NOT_ROPE: "MISS_T",
    FRICTION_DIR: "MISS_F"
  };

  function distinctQids(list) {
    var seen = {}, n = 0;
    for (var i = 0; i < list.length; i++) {
      var id = list[i].qid || ("#" + i);
      if (!seen[id]) { seen[id] = true; n++; }
    }
    return n;
  }

  /**
   * Classify one concept's ordered attempts [{ qid, ok }] into:
   *   "unseen"    - 0 attempts
   *   "mastered"  - every attempt right, on >= 2 different questions (any miss blocks it)
   *   "early"     - no miss yet, all attempts right, but not yet mastered (e.g. 1 hit or same qid twice)
   *   "improving" - missed before, latest is right on a different question than the miss, and not a 1-in-10 fluke
   *   "unstable"  - patterns with a miss not meeting mastered/improving (incl. 1 right in 10, right then miss)
   */
  function classify(attempts) {
    if (!attempts || !attempts.length) return "unseen";
    var n = attempts.length;
    // Owner rule 2026-12-08: any miss in this topic blocks "mastered" (a late streak is only "improving").
    var noMiss = attempts.every(function (a) { return !!a.ok; });
    if (noMiss && distinctQids(attempts) >= 2) return "mastered";
    var latest = attempts[n - 1];
    if (!latest.ok) return "unstable";
    var lastMiss = null;
    var rightCount = 0;
    for (var i = 0; i < n; i++) {
      if (attempts[i].ok) rightCount++;
      else lastMiss = attempts[i];
    }
    if (!lastMiss) return "early";                         // all right so far, just needs re-testing on another question
    if (latest.qid && lastMiss.qid && latest.qid === lastMiss.qid) return "unstable";
    if (n >= 4 && (rightCount / n) < MIN_IMPROVING_RATE) return "unstable";
    return "improving";
  }

  /**
   * Compute mastery tiers per topic and per mistake code from an answer log.
   * Each entry: { n, qid, stage, topic, codes, acc, ok, ms, edits } (optional .q / .possibleCodes for custom tests).
   */
  function levels(log, questions) {
    log = Array.isArray(log) ? log : [];
    // Parked questions (js/data/questions.js) still count, so older logs that used them keep their meaning.
    var bank = questions || (DH.QUESTIONS || []).concat(DH.QUESTIONS_PARKED || []);
    var byId = {};
    for (var bi = 0; bi < bank.length; bi++) {
      if (bank[bi] && bank[bi].id) byId[bank[bi].id] = bank[bi];
    }

    var topicAtt = {};
    TOPICS.forEach(function (tp) { topicAtt[tp] = []; });

    var codeKeys = Object.keys((DH.Adaptive && DH.Adaptive.TRAINS) || DH.MISTAKE_META || {});
    var codeAtt = {};
    codeKeys.forEach(function (c) { codeAtt[c] = []; });

    log.forEach(function (e) {
      if (!e) return;
      var qid = e.qid || "";
      var tp = e.topic || (byId[qid] && byId[qid].topic) || null;
      if (tp) {
        topicAtt[tp] = topicAtt[tp] || [];
        // a topic counts only FULLY right answers (owner 2026-12-09): log.ok is "half or better", which let
        // a student who drew half the forces every time show as mastered
        topicAtt[tp].push({ qid: qid, ok: e.acc != null ? Number(e.acc) >= 0.999 : !!e.ok });
      }

      var q = e.q || byId[qid] || null;
      var codes = Array.isArray(e.codes) ? e.codes : [];
      var possible = Array.isArray(e.possibleCodes)
        ? e.possibleCodes.slice()
        : (q && DH.Adaptive && DH.Adaptive.possibleCodes ? DH.Adaptive.possibleCodes(q) : []);
      codes.forEach(function (c) { if (possible.indexOf(c) < 0) possible.push(c); });

      var answeredSomething = e.acc == null ? (!!e.ok || codes.length > 0) : e.acc > 0;
      possible.forEach(function (c) {
        codeAtt[c] = codeAtt[c] || [];
        var missed = codes.indexOf(c) >= 0;
        var parentMiss = DIR_REQUIRES_PRESENT[c] && codes.indexOf(DIR_REQUIRES_PRESENT[c]) >= 0;
        var codeOk = !missed && !parentMiss && (answeredSomething || !!e.ok);
        codeAtt[c].push({ qid: qid, ok: codeOk });
      });
    });

    var topics = {};
    Object.keys(topicAtt).forEach(function (tp) { topics[tp] = classify(topicAtt[tp]); });
    var codesOut = {};
    Object.keys(codeAtt).forEach(function (c) { codesOut[c] = classify(codeAtt[c]); });
    return { topics: topics, codes: codesOut };
  }

  // Rolling accuracy (default window 3) for the learning-curve chart.
  function rollingAccuracy(log, win) {
    log = Array.isArray(log) ? log : [];
    win = Math.max(1, win || 3);
    var out = [];
    for (var i = 0; i < log.length; i++) {
      var start = Math.max(0, i - win + 1);
      var sum = 0;
      for (var j = start; j <= i; j++) sum += Number(log[j].acc || 0);
      out.push({
        n: log[i].n || (i + 1),
        acc: Number(log[i].acc || 0),
        ok: !!log[i].ok,
        rolling: Math.round((sum / (i - start + 1)) * 1000) / 1000
      });
    }
    return out;
  }

  function telemetrySummary(log) {
    log = Array.isArray(log) ? log : [];
    if (!log.length) return { avgMs: 0, avgEdits: 0, count: 0 };
    var msSum = 0, edSum = 0;
    for (var i = 0; i < log.length; i++) {
      msSum += Number(log[i].ms || 0);
      edSum += Number(log[i].edits || 0);
    }
    return {
      avgMs: Math.round(msSum / log.length),
      avgEdits: Math.round((edSum / log.length) * 10) / 10,
      count: log.length
    };
  }

  function esc(s) {
    return DH.esc ? DH.esc(s) : String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  // Inline SVG rolling-accuracy line chart (window 3) with a green/red dot per answer.
  function chartSvg(points, opts) {
    points = Array.isArray(points) ? points : [];
    opts = opts || {};
    if (!points.length) return '<div class="lc-empty">ยังไม่มีข้อมูลคำตอบสำหรับสร้างกราฟ</div>';
    var W = 320, H = 122, padL = 32, padR = 14, padT = 12, padB = 22;
    var pw = W - padL - padR, ph = H - padT - padB;
    var n = points.length;
    var xOf = function (i) { return n === 1 ? padL + pw / 2 : padL + (i / (n - 1)) * pw; };
    var yOf = function (v) { return padT + (1 - Math.max(0, Math.min(1, v))) * ph; };

    var grid = [0, 0.5, 1].map(function (v) {
      var y = yOf(v).toFixed(1);
      return '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="#334155" stroke-width="1" stroke-dasharray="3 3"/>' +
        '<text x="' + (padL - 5) + '" y="' + (+y + 3.5).toFixed(1) + '" text-anchor="end" font-size="9" fill="#94a3b8">' + Math.round(v * 100) + '%</text>';
    }).join("");

    var coords = points.map(function (p, i) { return [xOf(i), yOf(p.rolling)]; });
    var poly = coords.map(function (c) { return c[0].toFixed(1) + "," + c[1].toFixed(1); }).join(" ");
    var area = coords.length > 1
      ? '<polygon points="' + padL + ',' + yOf(0).toFixed(1) + ' ' + poly + ' ' + coords[coords.length - 1][0].toFixed(1) + ',' + yOf(0).toFixed(1) + '" fill="rgba(56,189,248,0.12)"/>'
      : '';
    var line = coords.length > 1
      ? '<polyline fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="' + poly + '"/>'
      : '';

    var dots = points.map(function (p, i) {
      var cx = coords[i][0].toFixed(1), cy = coords[i][1].toFixed(1);
      var fill = opts.classMode
        ? (p.acc >= 0.7 ? "#4ade80" : (p.acc >= 0.5 ? "#fbbf24" : "#f87171"))
        : (p.ok ? "#4ade80" : "#f87171");
      var tip = "ข้อ " + (p.n || (i + 1)) + ": " + Math.round((p.acc || 0) * 100) + "% (เฉลี่ย 3 ข้อ " + Math.round((p.rolling || 0) * 100) + "%)";
      return '<circle cx="' + cx + '" cy="' + cy + '" r="4.2" fill="' + fill + '" stroke="#0f172a" stroke-width="1.4"><title>' + esc(tip) + '</title></circle>';
    }).join("");

    var xLabels = '<text x="' + xOf(0).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="9" fill="#94a3b8">ข้อ 1</text>';
    if (n > 2) {
      var mid = Math.floor((n - 1) / 2);
      xLabels += '<text x="' + xOf(mid).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="9" fill="#94a3b8">ข้อ ' + (mid + 1) + '</text>';
    }
    if (n > 1) {
      xLabels += '<text x="' + xOf(n - 1).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" font-size="9" fill="#94a3b8">ข้อ ' + n + '</text>';
    }

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="lc-svg" role="img" aria-label="กราฟพัฒนาการ">' +
      grid + area + line + dots + xLabels + '</svg>';
  }

  function topicBadgesHtml(topicsMap) {
    topicsMap = topicsMap || {};
    return '<div class="lc-topics">' + TOPICS.map(function (tp) {
      var tier = topicsMap[tp] || "unseen";
      var tm = TIER_META[tier] || TIER_META.unseen;
      return '<span class="lc-pill ' + tm.cls + '" title="' + esc(TOPIC_SHORT[tp] + ": " + tm.label) + '">' +
        '<i>' + tm.icon + '</i>' + esc(TOPIC_SHORT[tp]) + '</span>';
    }).join("") + '</div>';
  }

  DH.Mastery = {
    TOPICS: TOPICS,
    TOPIC_SHORT: TOPIC_SHORT,
    TIER_META: TIER_META,
    classify: classify,
    levels: levels,
    rollingAccuracy: rollingAccuracy,
    telemetrySummary: telemetrySummary,
    chartSvg: chartSvg,
    topicBadgesHtml: topicBadgesHtml
  };
})(window);
