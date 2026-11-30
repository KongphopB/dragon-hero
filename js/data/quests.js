// Guild ranks (F -> E -> D -> C -> B -> S) and side-quest notes for the guild board (T41).
// Every quest note for a stage uses the same stage & questions; it changes only the flavour line and bonus reward.
(function (global) {
  var DH = global.DH = global.DH || {};

  var RANKS = ["F", "E", "D", "C", "B", "S"];

  var REWARDS = {
    card:  { id: "card",  icon: "🃏", label: "+1 การ์ดกลยุทธ์",  desc: "สุ่มรับการ์ดกลยุทธ์เข้ามือเพิ่มทันที 1 ใบ" },
    heart: { id: "heart", icon: "❤️", label: "ฟื้นหัวใจ +1 ดวง", desc: "ฟื้นหัวใจ +1 ดวง (ถ้าเต็มอยู่แล้ว เพิ่มหัวใจสูงสุดเป็น 4)" },
    draft: { id: "draft", icon: "🎁", label: "ตัวเลือกการ์ด +1",  desc: "หลังจบด่านหน้า เลือกการ์ดรางวัลจากหีบได้มากขึ้น +1 ใบ" }
  };

  // 3 quest notes per stage (keyed by monster id). Classroom auto-picks index 0.
  var BY_STAGE = {
    slime: [
      { id: "q_slime_1", icon: "🥬", who: "uncle_goat", title: "เกวียนผักติดเมือก",
        flavour: "ลุงแพะขอให้ช่วยลากเกวียนผักที่ลื่นไถลกลางทุ่งเมือกกลับเข้าฟาร์ม", reward: "card" },
      { id: "q_slime_2", icon: "🪧", who: "mew", title: "ป้ายร้านเบี้ยวหน้ากิลด์",
        flavour: "เชือกแขวนป้ายร้านข้างกิลด์หย่อน ป้ามิวฝากแวะช่วยจัดสมดุลก่อนออกฟาร์ม", reward: "heart" },
      { id: "q_slime_3", icon: "🐐", who: "uncle_goat", title: "แพะของลุงหาย",
        flavour: "เจ้าแพะดื้อหนีเข้าทุ่งหญ้าหลังฟาร์ม ลุงแพะให้ช่วยสอดส่องระหว่างไล่สไลม์", reward: "draft" }
    ],
    goblin: [
      { id: "q_goblin_1", icon: "🐿️", who: "mew", title: "ซ่อมลิฟต์ต้นไม้หมู่บ้านกระรอก",
        flavour: "ก็อบลินตัดเชือกลิฟต์จนชาวบ้านลงไม่ได้ ป้ามิวฝากไปช่วยต่อรอกเชือกให้ที", reward: "card" },
      { id: "q_goblin_2", icon: "🍯", who: "cheche", title: "ก็อบลินขโมยลังเสบียง",
        flavour: "เชเชถูกก็อบลินฉกลังเสบียงห้อยไว้บนกิ่งไม้ ถ้าเอาคืนมาได้มีรางวัลตอบแทน", reward: "heart" },
      { id: "q_goblin_3", icon: "📦", who: "mew", title: "ไปรษณีย์ด่วนป่าต้นสน",
        flavour: "ส่งพัสดุของชาวบ้านผ่านเส้นทางป่ากับดัก ป้ามิวแอบแถมสิทธิ์เลือกของรางวัลเพิ่มให้", reward: "draft" }
    ],
    fenrir: [
      { id: "q_fenrir_1", icon: "🛷", who: "brun", title: "ตามรอยปาร์ตี้ดาบเงิน",
        flavour: "หัวหน้าบรุนให้รีบขึ้นลาดน้ำแข็งตามหาปาร์ตี้ดาบเงินที่ขาดการติดต่อ", reward: "card" },
      { id: "q_fenrir_2", icon: "🌉", who: "cheche", title: "ซ่อมเชือกทางลาดน้ำแข็ง",
        flavour: "เชเชฝากเชือกกับเสบียงอุ่น ๆ ขึ้นไปเสริมจุดพักบนทางลาดลื่นก่อนถึงยอดเขา", reward: "heart" },
      { id: "q_fenrir_3", icon: "🏮", who: "mew", title: "จุดตะเกียงนำทางกลางหิมะ",
        flavour: "ป้ามิวฝากแขวนตะเกียงตามแนวหินเพื่อให้นักผจญภัยรุ่นหลังไม่หลงทาง", reward: "draft" }
    ],
    orc: [
      { id: "q_orc_1", icon: "⚙️", who: "brun", title: "ตัดกำลังเครื่องยิงหินออร์ค",
        flavour: "หัวหน้าบรุนสั่งบุกป้อมเครื่องจักร หาแนวแรงอ่อนที่สุดเพื่อล้มเครื่องยิงหิน", reward: "card" },
      { id: "q_orc_2", icon: "🦊", who: "silver_fox", title: "ช่วยพ่อค้าและตัวประกันในป้อม",
        flavour: "ปาร์ตี้ดาบเงินส่งข่าวว่าออร์คจับชาวบ้านและเสบียงขังไว้ข้างกำแพงป้อม", reward: "heart" },
      { id: "q_orc_3", icon: "⛏️", who: "cheche", title: "หยุดรถรางขนแร่ของออร์ค",
        flavour: "เชเชชี้ทางลัดไปดักรถรางขนอาวุธของออร์ค มีหีบสมบัติพิเศษซ่อนอยู่ข้างราง", reward: "draft" }
    ],
    dragon: [
      { id: "q_dragon_1", icon: "🥚", who: "brun", title: "ภารกิจสอบแรงก์ S: คืนไข่มังกร",
        flavour: "หัวหน้าบรุนมอบภารกิจสูงสุด — ปลดกรงเหนือบ่อลาวาและคืนไข่ให้แม่มังกรอย่างปลอดภัย", reward: "card" },
      { id: "q_dragon_2", icon: "🛡️", who: "silver_rhino", title: "แนวหน้าคุ้มกันปากปล่องภูเขาไฟ",
        flavour: "ปาร์ตี้ดาบเงินช่วยเปิดทางหินพรุนและเตรียมยาฟื้นพลังให้ก่อนเผชิญหน้าแม่มังกร", reward: "heart" },
      { id: "q_dragon_3", icon: "📜", who: "mew", title: "คำอวยพรจากทั้งกิลด์เมืองลมอุ่น",
        flavour: "ป้ามิวและชาวเมืองเตรียมอุปกรณ์ช่วยคิดอย่างดีที่สุดให้สำหรับการสอบแรงก์ S", reward: "draft" }
    ]
  };

  function forStage(monsterId) {
    return (BY_STAGE[monsterId] || BY_STAGE.slime).slice();
  }

  // Rank held while playing stage stageIdx (0-based): F at stage 1 … B at stage 5 (S only after the dragon).
  function rankForStage(stageIdx) {
    return RANKS[Math.max(0, Math.min(4, stageIdx || 0))];
  }

  function rankAfterStage(stageIdx, defeated) {
    var fromIdx = Math.max(0, Math.min(4, stageIdx || 0));
    var from = RANKS[fromIdx];
    if (!defeated) return { from: from, to: from };
    var toIdx = Math.min(RANKS.length - 1, fromIdx + 1);
    return { from: from, to: RANKS[toIdx] };
  }

  DH.QUESTS = {
    RANKS: RANKS,
    rewards: REWARDS,
    byStage: BY_STAGE,
    forStage: forStage,
    rankForStage: rankForStage,
    rankAfterStage: rankAfterStage
  };
})(window);
