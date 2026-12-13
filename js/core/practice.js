// Random practice (โหมดฝึกโจทย์, owner 2026-12-13): solo, outside the story, no character needed.
// Questions keep coming at random from the whole bank; the player picks how many (10/20/30 or no limit).
// A topic the player gets wrong comes up more often: each miss in a topic adds MISS_BOOST to its weight (one miss
// = 3x as likely as an untouched topic), a fully right answer in it takes one miss back off. Within a topic the
// question is picked by DH.Adaptive (mistake codes), never repeating until the topic's questions are used up.
// Pure rules here; the screens are js/ui/practice.js. Nothing here touches the story run or its mastery.
(function (global) {
  var DH = global.DH = global.DH || {};

  var COUNTS = [10, 20, 30, 0];   // 0 = no limit (stop any time)
  var MISS_BOOST = 2;
  var MAX_MISSES = 3;             // weight tops out at 1 + 2*3 = 7

  function topicOf(q) { return q.topic || "flat"; }

  function pool() {
    return (DH.QUESTIONS || []).filter(function (q) { return !q.draft; });
  }

  function newSession(count) {
    return {
      count: COUNTS.indexOf(count) >= 0 ? count : 10,
      asked: 0,
      right: 0,
      misses: {},        // topic -> misses still counting toward its weight
      stats: {},         // topic -> { asked, right }
      used: [],          // question ids asked this session
      mistakes: {},      // mistake code -> count (for DH.Adaptive)
      log: [],           // { qid, topic, acc, ok, codes }
      lastId: null
    };
  }

  function weightOf(s, topic) {
    return 1 + MISS_BOOST * Math.min(MAX_MISSES, s.misses[topic] || 0);
  }

  // { topic: weight } for the topics that have questions.
  function topicWeights(s, qs) {
    var w = {};
    (qs || pool()).forEach(function (q) { w[topicOf(q)] = weightOf(s, topicOf(q)); });
    return w;
  }

  // A topic, at random by weight. rnd() in [0, 1).
  function pickTopic(s, qs, rnd) {
    rnd = rnd || Math.random;
    var w = topicWeights(s, qs), keys = Object.keys(w).sort();
    var total = keys.reduce(function (a, k) { return a + w[k]; }, 0);
    var r = rnd() * total;
    for (var i = 0; i < keys.length; i++) {
      r -= w[keys[i]];
      if (r < 0) return keys[i];
    }
    return keys[keys.length - 1];
  }

  // The next question.
  function next(s, qs, rnd) {
    qs = qs || pool();
    var topic = pickTopic(s, qs, rnd);
    var inTopic = qs.filter(function (q) { return topicOf(q) === topic; });
    var fresh = inTopic.filter(function (q) { return s.used.indexOf(q.id) < 0; });
    if (!fresh.length) {
      // every question of this topic was asked: start the topic over, but not with the one just asked
      fresh = inTopic.filter(function (q) { return q.id !== s.lastId; });
      if (!fresh.length) fresh = inTopic;
      var ids = inTopic.map(function (q) { return q.id; });
      s.used = s.used.filter(function (id) { return ids.indexOf(id) < 0; });
    }
    var q = DH.Adaptive ? DH.Adaptive.pick(fresh, s.used, s.mistakes).q : fresh[Math.floor((rnd || Math.random)() * fresh.length)];
    s.lastId = q.id;
    return q;
  }

  // Count one graded answer (res from DH.Grading.gradeAnswer).
  function record(s, q, res) {
    var t = topicOf(q), ok = res.acc >= 0.999;
    s.asked++;
    s.used.push(q.id);
    var st = s.stats[t] = s.stats[t] || { asked: 0, right: 0 };
    st.asked++;
    if (ok) {
      s.right++;
      st.right++;
      s.misses[t] = Math.max(0, (s.misses[t] || 0) - 1);
    } else {
      s.misses[t] = (s.misses[t] || 0) + 1;
    }
    (res.codes || []).forEach(function (c) { s.mistakes[c] = (s.mistakes[c] || 0) + 1; });
    s.log.push({ qid: q.id, topic: t, acc: res.acc, ok: ok, codes: (res.codes || []).slice() });
    return ok;
  }

  function isDone(s) { return !!s.count && s.asked >= s.count; }

  // Per-topic results, and the topics worth more practice (below 70% right), weakest first.
  function summary(s) {
    var rows = Object.keys(s.stats).map(function (t) {
      var st = s.stats[t];
      return { topic: t, label: (DH.TOPIC_LABELS && DH.TOPIC_LABELS[t]) || t, asked: st.asked, right: st.right, rate: st.asked ? st.right / st.asked : 0 };
    }).sort(function (a, b) { return a.rate - b.rate || b.asked - a.asked; });
    return {
      asked: s.asked, right: s.right, rate: s.asked ? s.right / s.asked : 0,
      topics: rows,
      weak: rows.filter(function (r) { return r.rate < 0.7; }).map(function (r) { return r.topic; })
    };
  }

  DH.Practice = {
    COUNTS: COUNTS, MISS_BOOST: MISS_BOOST, MAX_MISSES: MAX_MISSES,
    newSession: newSession, topicWeights: topicWeights, pickTopic: pickTopic, next: next, record: record,
    isDone: isDone, summary: summary, pool: pool
  };
})(window);
