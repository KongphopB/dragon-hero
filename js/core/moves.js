// Stage-1 scene layout derivation (Milestone H, T27): derive the picture type for any question
// (bank or teacher-made) directly from its physics fields (k, rp, fa, ex) — never stored on q.
(function (global) {
  var DH = global.DH = global.DH || {};

  // Stages that show the magic-eye scene (scope: stage 1; stages 2-5 play as before).
  DH.MOVES_STAGES = [1];

  var VALID = ["throw", "slide", "shove", "swing", "drop", "slope", "stack"];

  var LABELS = {
    throw: "ลอยกลางอากาศ",
    slide: "วาง / ไถลบนพื้น",
    shove: "มีแรงผลัก / ดึง",
    swing: "ห้อยเชือกเฉียง",
    drop: "แขวนแนวดิ่ง",
    slope: "บนพื้นเอียง",
    stack: "หลายวัตถุ"
  };

  function angDiff(a, b) {
    var d = Math.abs(Number(a) - Number(b)) % 360;
    return Math.min(d, 360 - d);
  }

  // True when the answer key contains ONLY weight W (no N, T, U, F, f, P, R...).
  function isFreeFlightKey(q) {
    if (!q || !Array.isArray(q.ex) || !q.ex.length) return false;
    var hasW = false;
    for (var i = 0; i < q.ex.length; i++) {
      var k = String(q.ex[i][0] || "");
      if (k === "W" || k === "mg") hasW = true;
      else return false;
    }
    return hasW;
  }

  // Always derived from physics fields (no explicit move override).
  function deriveMove(q) {
    if (!q || typeof q !== "object") return "slide";
    var k = String(q.k || "flat");
    // 1. Multi-body scenes (ws, b2, b3)
    if (k === "ws" || k[0] === "b") return "stack";
    // 2. Incline
    if (k === "inc") return "slope";
    // 3. Rope / air scenes (no rope -> throw even if ex was stripped by publicQuestion; single vertical rope without F -> drop; else swing)
    if (k === "r") {
      var rp = Array.isArray(q.rp) ? q.rp : [];
      var fa = Array.isArray(q.fa) ? q.fa : [];
      if (!rp.length) return "throw";
      if (rp.length === 1 && angDiff(rp[0], 90) <= 10 && !fa.length) return "drop";
      return "swing";
    }
    // 4. Flat with applied force F
    if (Array.isArray(q.fa) && q.fa.length > 0) return "shove";
    // 5. Flat whose answer key is ONLY W (free flight authored in flat mode)
    if (isFreeFlightKey(q)) return "throw";
    // 6. Default flat (W+N or W+N+f)
    return "slide";
  }

  function isMoveStage(stage) {
    var n = Number(stage);
    return (DH.MOVES_STAGES || []).indexOf(n) >= 0;
  }

  DH.Moves = {
    VALID: VALID,
    LABELS: LABELS,
    deriveMove: deriveMove,
    isFreeFlightKey: isFreeFlightKey,
    isMoveStage: isMoveStage
  };
})(window);
