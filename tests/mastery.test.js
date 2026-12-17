// Unit tests for T9 (DH.Mastery rules + cross-scenario transfer in DH.Adaptive).
"use strict";
const { DH } = require("../server/shared");

let fail = 0;
function ok(cond, msg) {
  if (cond) console.log("  ✓ " + msg);
  else { fail++; console.log("  ✗ " + msg); }
}

console.log("Mastery rules");
const M = DH.Mastery;

// 1. Unseen
const empty = M.levels([]);
ok(M.TOPICS.every((t) => empty.topics[t] === "unseen"), "empty log -> all 5 topics unseen");
ok(empty.codes.N_VERTICAL === "unseen" && empty.codes.MISS_N === "unseen", "empty log -> mistake codes unseen");

// 2. Mastered (latest 2 right on 2 different questions)
const mast2 = M.levels([
  { n: 1, qid: "s1_flat_rest", topic: "flat", codes: [], acc: 1, ok: true },
  { n: 2, qid: "s1_flat_pull_smooth", topic: "flat", codes: [], acc: 1, ok: true }
]);
ok(mast2.topics.flat === "mastered", "latest 2 right on 2 different questions -> mastered (green)");
ok(mast2.codes.MISS_N === "mastered", "code-level MISS_N mastered across 2 different flat questions");
ok(mast2.codes.N_VERTICAL === "unseen", "irrelevant incline code N_VERTICAL stays unseen on flat questions");
const halves = M.levels([
  { n: 1, qid: "s1_flat_rest", topic: "flat", codes: ["MISS_N"], acc: 0.5, ok: true },
  { n: 2, qid: "s1_flat_pull_smooth", topic: "flat", codes: ["MISS_F"], acc: 0.5, ok: true },
  { n: 3, qid: "s1_flat_slide_stop", topic: "flat", codes: ["MISS_W"], acc: 0.67, ok: true }
]);
ok(halves.topics.flat === "unstable", "half-right answers (log ok = acc >= 0.5) never count as mastered: " + halves.topics.flat);

// 3. Single right answer & right twice on the SAME question -> early (blue, not red and != mastered)
const oneRight = M.levels([
  { n: 1, qid: "s1_flat_rest", topic: "flat", codes: [], acc: 1, ok: true }
]);
ok(oneRight.topics.flat === "early" && oneRight.codes.MISS_N === "early", "1 right answer -> early (blue, waiting for re-test)");

const sameQ = M.levels([
  { n: 1, qid: "s1_flat_rest", topic: "flat", codes: [], acc: 1, ok: true },
  { n: 2, qid: "s1_flat_rest", topic: "flat", codes: [], acc: 1, ok: true }
]);
ok(sameQ.topics.flat === "early", "right twice on the same question -> early (!= mastered, not red)");
ok(sameQ.codes.MISS_N === "early", "code-level right twice on the same question -> early");

// 4. Improving (wrong before, latest right on a DIFFERENT question)
const imp = M.levels([
  { n: 1, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: ["N_VERTICAL"], acc: 0.33, ok: false },
  { n: 2, qid: "s2_inc_37_friction_rest", topic: "incline", codes: [], acc: 1, ok: true }
]);
ok(imp.topics.incline === "improving", "wrong then right on a different question -> improving (yellow)");
ok(imp.codes.N_VERTICAL === "improving", "code-level N_VERTICAL wrong then right on different incline -> improving");

// 5. Wrong then right on the SAME question != improving (unstable)
const impSame = M.levels([
  { n: 1, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: ["N_VERTICAL"], acc: 0.33, ok: false },
  { n: 2, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: [], acc: 1, ok: true }
]);
ok(impSame.topics.incline === "unstable" && impSame.codes.N_VERTICAL === "unstable", "wrong then right on same question -> unstable (no transfer)");

// 6. 1 right of 10 = unstable (even if the 1 right is the 10th question on a different id!)
const oneOfTen = [];
for (let i = 1; i <= 9; i++) {
  oneOfTen.push({ n: i, qid: "q_" + i, topic: "flat", codes: ["MISS_N"], acc: 0, ok: false, possibleCodes: ["MISS_N"] });
}
oneOfTen.push({ n: 10, qid: "q_10", topic: "flat", codes: [], acc: 1, ok: true, possibleCodes: ["MISS_N"] });
const r10 = M.levels(oneOfTen);
ok(r10.topics.flat === "unstable", "1 right of 10 (even on latest different question) -> unstable (red)");
ok(r10.codes.MISS_N === "unstable", "code-level 1 right of 10 -> unstable (red)");

// 7. Right once then same mistake again -> unstable
const relapse = M.levels([
  { n: 1, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: [], acc: 1, ok: true },
  { n: 2, qid: "s2_inc_37_friction_rest", topic: "incline", codes: ["N_VERTICAL"], acc: 0.33, ok: false }
]);
ok(relapse.topics.incline === "unstable" && relapse.codes.N_VERTICAL === "unstable", "right once then miss -> unstable (red)");

// 8. Attempted >= 5 times requires latest 3 right (latest 2 right is only improving!)
const fiveOnly2 = M.levels([
  { n: 1, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: ["N_VERTICAL"], acc: 0.3, ok: false },
  { n: 2, qid: "s2_inc_37_friction_rest", topic: "incline", codes: ["N_VERTICAL"], acc: 0.3, ok: false },
  { n: 3, qid: "s2_inc_45_rope_15", topic: "incline", codes: ["N_VERTICAL"], acc: 0.3, ok: false },
  { n: 4, qid: "s3_inc_30_horiz_push", topic: "incline", codes: [], acc: 1, ok: true },
  { n: 5, qid: "s3_inc_53_pull_down", topic: "incline", codes: [], acc: 1, ok: true }
]);
ok(fiveOnly2.topics.incline === "improving" && fiveOnly2.codes.N_VERTICAL === "improving", "5 attempts with only latest 2 right -> improving (needs 3 for mastered)");

const fiveWith3 = M.levels([
  { n: 1, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: ["N_VERTICAL"], acc: 0.3, ok: false },
  { n: 2, qid: "s2_inc_37_friction_rest", topic: "incline", codes: ["N_VERTICAL"], acc: 0.3, ok: false },
  { n: 3, qid: "s2_inc_45_rope_15", topic: "incline", codes: [], acc: 1, ok: true },
  { n: 4, qid: "s3_inc_30_horiz_push", topic: "incline", codes: [], acc: 1, ok: true },
  { n: 5, qid: "s3_inc_53_pull_down", topic: "incline", codes: [], acc: 1, ok: true }
]);
ok(fiveWith3.topics.incline === "improving" && fiveWith3.codes.N_VERTICAL === "improving", "earlier misses block mastered even with latest 3 right -> improving");

// 9. Rolling accuracy & telemetry summary helpers
const roll = M.rollingAccuracy([
  { n: 1, acc: 0, ok: false },
  { n: 2, acc: 0.6, ok: true },
  { n: 3, acc: 1, ok: true },
  { n: 4, acc: 1, ok: true }
], 3);
ok(roll.length === 4 && roll[0].rolling === 0 && Math.abs(roll[2].rolling - 0.533) < 0.01 && Math.abs(roll[3].rolling - 0.867) < 0.01, "rollingAccuracy(window=3) computes sliding mean");

// 10. Adaptive transfer preference (single-player / self-paced)
console.log("Adaptive transfer");
// the 10 original stage-2 questions (a mix of rope, flat, incline), so the check measures the picker, not the bank size
const NEW_S2 = ["s2_pulley_crate_rest", "s2_pulley_crate_up", "s2_pulley_crate_floor", "s2_vine_sack_low", "s2_vine_sack_45", "s2_vine_sack_pushed"];
const s2Pool = DH.QUESTIONS.filter((q) => q.stage === 2 && NEW_S2.indexOf(q.id) < 0);
const usedIds = ["s2_inc_30_smooth_rope"];
const logMiss = [{ n: 1, qid: "s2_inc_30_smooth_rope", topic: "incline", codes: ["N_VERTICAL"], acc: 0.33, ok: false }];
let transferHits = 0, repeated = 0;
for (let i = 0; i < 200; i++) {
  const picked = DH.Adaptive.pick(s2Pool, usedIds, { N_VERTICAL: 1 }, { transfer: true, log: logMiss });
  if (picked.q.id === "s2_inc_30_smooth_rope") repeated++;
  if (DH.Adaptive.trains("N_VERTICAL", picked.q) >= 1 && picked.q.id !== "s2_inc_30_smooth_rope") transferHits++;
}
ok(repeated === 0, "transfer pick never repeats an already-used question while unused remain");
ok(transferHits > 140, `transfer strongly prefers a different question testing missed code (${transferHits}/200)`);

if (fail) { console.log("\n" + fail + " FAILED"); process.exit(1); }
console.log("\nall passed");
