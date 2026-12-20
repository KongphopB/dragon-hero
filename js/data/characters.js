window.DH = window.DH || {};

window.DH.FORCES = {
  W: { n: "น้ำหนัก W (mg)", short: "W", c: "#3b82f6" },
  N: { n: "แรงตั้งฉาก N", short: "N", c: "#22c55e" },
  R: { n: "แรงจากผนัง R", short: "R", c: "#f97316" },
  S: { n: "แรงจากผนัง R", short: "R", c: "#f97316" },
  P: { n: "แรงสัมผัสวัตถุ P", short: "P", c: "#ec4899" },
  Q: { n: "แรงสัมผัสวัตถุ P", short: "P", c: "#ec4899" },
  T: { n: "แรงตึงเชือก T", short: "T", c: "#a855f7" },
  U: { n: "แรงตึงเชือก 2 (T₂)", short: "T₂", c: "#06b6d4" },
  f: { n: "แรงเสียดทาน f", short: "f", c: "#eab308" },
  F: { n: "แรงดึง/ผลัก F", short: "F", c: "#ef4444" }
};

// Does a work scene's object hang? From the scene's first question: a rope question ("r"/"hang") with at least one
// rope going up. Returns { ropes: the question's rope angles (0 = right, 90 = up, 180 = left), pulley, rs: rope look } or null.
// The teacher screen and the zone board use it to hang the prop from ropes instead of standing it on the ground.
window.DH.hangOf = function (q) {
  if (!q || (q.k !== "r" && q.k !== "hang")) return null;
  var rp = q.rp || [];
  if (!rp.some(function (a) { return a > 0 && a < 180; })) return null;
  var rs = q.rs || (q.ob === "sack" && /กิ่ง/.test(q.t || "") ? "vine" : "rope");
  return { ropes: rp.slice(), pulley: !!q.pl, rs: rs };
};

// Is a work scene's object on a slope? From the scene's first question: q.ia = the slope's angle in degrees.
// Every slope in the bank rises to the right ("เอียงสูงขึ้นทางขวา"). Returns { deg, up: "R" } or null (also for a hung load).
window.DH.slopeOf = function (q) {
  if (!q || window.DH.hangOf(q)) return null;
  var deg = Number(q.ia);
  return deg > 0 && deg < 80 ? { deg: deg, up: "R" } : null;
};

// A force's full name for result lists. With two ropes (q.two) the first rope's T is "T₁", as on the board's button.
window.DH.forceName = function (key, q) {
  if (key === "T" && q && q.two) return "แรงตึงเชือก 1 (T₁)";
  return (window.DH.FORCES[key] && window.DH.FORCES[key].n) || key;
};

window.DH.JOBS = {
  warrior: { id: "warrior", name: "นักรบ",  icon: "⚔️", passive: "ตอบถูก 3 ข้อติดกัน → ดาเมจ +15%", startCard: "double" },
  archer:  { id: "archer",  name: "นักธนู", icon: "🏹", passive: "โบนัสความเร็วสูงสุด ×1.6 (คนอื่น ×1.5)", startCard: "freeze" },
  mage:    { id: "mage",    name: "นักเวท", icon: "🔮", passive: "เลือกการ์ดรางวัลจาก 4 ใบ (คนอื่น 3 ใบ)", startCard: "protractor" },
  knight:  { id: "knight",  name: "อัศวิน", icon: "🛡️", passive: "ข้อแรกที่ผิดของแต่ละด่าน ไม่เสียหัวใจ", startCard: "shield" },
  priest:  { id: "priest",  name: "นักบวช", icon: "✨", passive: "การ์ดฟื้นฟูฟื้น 2 หัวใจ (คนอื่น 1)", startCard: "heal" }
};

// Cards, intents and ultimates: js/data/tactics.js

window.DH.SKIN_TONES   = ["#fde2c8", "#f0be93", "#d18f5e", "#945a38"];
window.DH.HAIR_COLORS  = ["#1e293b", "#78350f", "#eab308", "#dc2626", "#4f46e5", "#e2e8f0"];
window.DH.OUTFIT_COLORS = ["#dc2626", "#2563eb", "#16a34a", "#7c3aed", "#d97706", "#0891b2", "#db2777", "#475569"];
window.DH.HATS         = ["ไม่มี", "หมวกแม่มด", "มงกุฎเล็ก", "ผ้าคาดหัว", "ฮู้ดนักเดินทาง", "หมวกเหล็ก"];

window.DH.esc = function (s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
};
