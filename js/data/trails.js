// Sub-stages on the way to each zone's boss (single-player only; the classroom keeps one boss per stage).
// Owner 2026-11-30: "the game feels too fast — beat the slime and you are rank E already". Each zone is now
// minion 1 -> minion 2 -> boss, and the rank only goes up after the boss.
//   mon     monster rig to draw (js/data/monster-rigs.js); defaults to the zone's own monster
//   look    how the minion differs from the boss: size (0-1) and a CSS filter; `hide` = rig parts to hide
//   count   questions before it runs away (HP uses the same formula as the boss: count x baseDmg x hpFactor)
//   who     NPC id (js/data/npcs.js) who speaks the opening line in their own voice ("" = narration)
// Minions never add HP to the dragon when they run away, and they don't give a card draft.
window.DH = window.DH || {};

window.DH.TRAILS = {
  slime: [
    { key: "slime_swarm", name: "ฝูงลูกสไลม์", sub: "แปลงผักลุงแพะ · พื้นราบ", count: 2, who: "uncle_goat",
      look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
      open: "ลูกสไลม์ฝูงแรกกำลังกินแปลงผักกาดของข้า! ไล่พวกมันออกไปก่อนเถอะ ผักจะหมดแล้ว!",
      win: "ลูกสไลม์แตกฝูงหนีเข้าทุ่ง ลุงแพะโบกมือขอบคุณแล้วชี้ทางเข้ากลางทุ่ง",
      escape: "ลูกสไลม์กลิ้งหนีเข้าพงหญ้าไปเอง อย่างน้อยแปลงผักก็รอดแล้ว" },
    { key: "slime_mud", name: "สไลม์โคลน", sub: "กลางทุ่งเมือก · ลื่นปนฝืด", count: 2, who: "mew",
      look: { size: 0.72, filter: "sepia(.85) hue-rotate(-20deg) saturate(1.4) brightness(.85)", hide: ["crown"] },
      open: "ทางเข้ากลางทุ่งมีสไลม์โคลนตัวโตขวางอยู่จ้ะ ทางเมือกลื่นปนกับดินแห้งเต็มไปหมด จำที่ป้าจดไว้ให้นะ",
      win: "สไลม์โคลนยุบตัวลงเป็นแอ่งดิน ข้างหน้าคือรังของราชาสไลม์",
      escape: "สไลม์โคลนไหลหนีลงคูน้ำ ทางข้างหน้าเปิดแล้ว" }
  ],
  goblin: [
    { key: "goblin_scout", name: "ก๊อบลินสอดแนม", sub: "ลิฟต์เชือกหมู่บ้านกระรอก", count: 2, who: "mew",
      look: { size: 0.62, filter: "hue-rotate(35deg) saturate(.9)" },
      open: "ก๊อบลินสอดแนมเฝ้าเชือกลิฟต์ของหมู่บ้านกระรอกอยู่จ้ะ ชาวบ้านติดอยู่บนต้นไม้ลงมาไม่ได้เลย",
      win: "ก๊อบลินสอดแนมวิ่งหนีกลับรัง ชาวบ้านกระรอกช่วยกันต่อเชือกลิฟต์",
      escape: "ก๊อบลินสอดแนมปีนหนีขึ้นยอดไม้ แต่ทิ้งเชือกลิฟต์ไว้ให้ซ่อม" },
    { key: "goblin_archer", name: "ก๊อบลินพลธนู", sub: "ทางลาดในป่าสน", count: 2, who: "cheche",
      look: { size: 0.72, filter: "hue-rotate(-30deg) brightness(.9)" },
      open: "ก๊อบลินพลธนูซุ่มอยู่ริมทางไปรังราชาก๊อบลิน ถุงเกล็ดแดงที่ข้าเห็นก็อยู่กับมันนั่นแหละ",
      win: "ก๊อบลินพลธนูทิ้งถุงเกล็ดแดงไว้ เกล็ดยังอุ่นอยู่เลย…",
      escape: "ก๊อบลินพลธนูหิ้วถุงเกล็ดแดงหนีเข้าไปในรัง" }
  ],
  fenrir: [
    { key: "snow_wolf", name: "ฝูงหมาป่าหิมะ", sub: "เชิงลาดน้ำแข็ง", count: 2, who: "brun",
      look: { size: 0.58, filter: "saturate(.25) brightness(1.2)" },
      open: "เชิงลาดน้ำแข็งมีฝูงหมาป่าหิมะวนเวียนอยู่ พวกมันดูหวาดกลัวพอ ๆ กับดุร้าย",
      win: "ฝูงหมาป่าหิมะถอยหนีขึ้นเขา เหมือนกำลังหนีอะไรบางอย่าง",
      escape: "หมาป่าหิมะวิ่งหนีกระเจิง ทิ้งรอยเท้าขึ้นไปทางยอดเขา" },
    { key: "wolf_alpha", name: "หมาป่าจ่าฝูง", sub: "กลางลาดน้ำแข็ง", count: 2, who: "",
      look: { size: 0.75, filter: "saturate(.5) hue-rotate(160deg) brightness(.95)" },
      open: "หมาป่าจ่าฝูงยืนขวางทางกลางลาดน้ำแข็ง ใต้เท้ามันมีผ้าคลุมสีเงินขาด ๆ ของปาร์ตี้ดาบเงินติดอยู่",
      win: "จ่าฝูงหมอบลงแล้วหลีกทางให้ ผ้าคลุมสีเงินชี้ทางขึ้นไปหาเฟนริล",
      escape: "จ่าฝูงกระโจนหนีขึ้นเขา ผ้าคลุมสีเงินปลิวตามลมไปทางเดียวกัน" }
  ],
  orc: [
    { key: "orc_guard", name: "ทหารยามออร์ค", sub: "ประตูป้อมเครื่องจักร", count: 2, who: "brun",
      look: { size: 0.62, filter: "hue-rotate(60deg) saturate(.8)" },
      open: "ทหารยามออร์คเฝ้าประตูป้อมกลางทุ่งเถ้าอยู่ ผ่านประตูนี้ไปให้ได้ก่อนมืด!",
      win: "ทหารยามออร์คล้มลง ประตูป้อมแง้มออก",
      escape: "ทหารยามออร์ควิ่งเข้าไปรายงาน ประตูถูกทิ้งไว้ไม่มีคนเฝ้า" },
    { key: "orc_gunner", name: "ออร์คคุมเครื่องยิงหิน", sub: "ลานเครื่องจักร", count: 2, who: "cheche",
      look: { size: 0.74, filter: "hue-rotate(-40deg) brightness(.85)" },
      open: "ออร์คคุมเครื่องยิงหินเล็งมาที่ทางเดิน ห้องของจอมทัพอยู่หลังลานนี้แหละ ข้าเคยแอบมาขายของ",
      win: "เครื่องยิงหินพังลง เสียงจอมทัพออร์คคำรามมาจากห้องข้างใน",
      escape: "ออร์คทิ้งเครื่องยิงหินแล้ววิ่งไปหาจอมทัพ" }
  ],
  dragon: [
    { key: "dragon_whelp", name: "ลูกสมุนมังกร", sub: "ปากปล่องภูเขาไฟ", count: 2, who: "silver_rhino",
      look: { size: 0.5, filter: "hue-rotate(25deg) saturate(1.2) brightness(1.1)" },
      open: "ลูกสมุนมังกรบินวนเฝ้าปากปล่องอยู่ พวกข้าจะเปิดทางหินพรุนให้ เจ้าจัดการพวกมันเลย!",
      win: "ลูกสมุนมังกรบินหนีเข้าปล่องควัน ทางลงรังเปิดแล้ว",
      escape: "ลูกสมุนมังกรบินหนีไปส่งข่าวให้แม่มังกร" },
    { key: "orc_egg_carrier", mon: "orc", name: "ออร์คหอบไข่มังกร", sub: "ทางลงรังมังกร", count: 2, who: "brun",
      look: { size: 0.72, filter: "hue-rotate(60deg) saturate(.8)" },
      open: "ลูกน้องจอมทัพออร์คหอบกรงไข่มังกรวิ่งลงไปทางบ่อลาวา ต้องหยุดมันก่อนแม่มังกรจะคลั่งไปมากกว่านี้!",
      win: "ออร์คล้มลง แต่กรงไข่กลิ้งตกลงไปค้างเหนือบ่อลาวาพอดี…",
      escape: "ออร์คโยนกรงไข่ลงไปแขวนไว้เหนือบ่อลาวาแล้ววิ่งหนี" }
  ]
};
