// Zones for single-player (owner 2026-11-30): each zone has a quest board with 3 quests; the player picks 2, then
// the zone boss unlocks. "What you take is what you meet": a quest's questions are about that quest's own story.
//   type    "work" = a job with no monster (the scene shows the quest's object `ob`)
//           "hunt" = a fight with a minion (`mon` rig, drawn smaller and recoloured with `look`)
//   pool    question ids for this quest (js/data/questions.js); `n` of them are asked
//   reward  "card" | "heart" | "draft" (js/data/quests.js REWARDS), given only when the quest succeeds
//   who     NPC who gives the quest (js/data/npcs.js); `open` is their line in their own voice
//   win / fail   narration after the quest
// boss.pool: questions about what the boss itself does; the rest of the zone's questions are the fallback.
// The classroom keeps one boss per stage (js/data/quests.js notes) and never loads this file.
window.DH = window.DH || {};

window.DH.ZONES = {
  slime: {
    pick: 2,
    quests: [
      { id: "z1_veg_cart", type: "work", icon: "🥬", title: "เกวียนผักติดเมือก", who: "uncle_goat", ob: "veg_cart", reward: "card", n: 2,
        pool: ["s1_cart_goo_pull", "s1_cart_dirt_push"],
        open: "เกวียนผักของข้าติดอยู่กลางแอ่งเมือก ช่วยลากมันออกมาที ผักจะเน่าหมดแล้ว!",
        win: "เกวียนผักพ้นแอ่งเมือกกลับถึงฟาร์ม ลุงแพะยิ้มจนหนวดกระดิก",
        fail: "เกวียนขยับได้นิดเดียว ลุงแพะต้องไปตามเพื่อนบ้านมาช่วยลากต่อ" },
      { id: "z1_shop_sign", type: "work", icon: "🪧", title: "ป้ายร้านเบี้ยวหน้ากิลด์", who: "mew", ob: "shop_sign", reward: "heart", n: 2,
        pool: ["s1_sign_1rope", "s1_sign_2rope_sym"],
        open: "ป้ายร้านข้างกิลด์ห้อยเบี้ยวจ้ะ ช่วยดูหน่อยว่าเชือกดึงไปทางไหน ก่อนออกไปฟาร์มนะ",
        win: "ป้ายร้านห้อยตรงเป๊ะ ป้ามิวแอบยัดขนมใส่กระเป๋าให้หนึ่งห่อ",
        fail: "ป้ายยังเอียงนิด ๆ แต่ป้ามิวบอกว่า \"เดี๋ยวป้าจัดการต่อเองจ้ะ\"" },
      { id: "z1_slime_swarm", type: "hunt", icon: "🟢", title: "ไล่ฝูงลูกสไลม์ออกจากแปลงผัก", who: "uncle_goat", reward: "draft", n: 2,
        look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] }, name: "ฝูงลูกสไลม์",
        pool: ["s1_flat_rest", "s1_flat_slide_stop", "s1_hang_1", "s1_hang_2_horiz", "s1_hang_2_sym"],
        open: "ลูกสไลม์ฝูงใหญ่กำลังกินแปลงผักกาดของข้า! ไล่พวกมันออกไปที",
        win: "ลูกสไลม์แตกฝูงหนีเข้าทุ่ง แปลงผักรอดแล้ว",
        fail: "ลูกสไลม์กลิ้งหนีไปเอง แต่ก็กินผักไปเกือบครึ่งแปลง" }
    ],
    boss: { pool: ["s1_flat_push_smooth_left", "s1_flat_pull_smooth", "s1_flat_pull_right_f", "s1_hang_wall_push", "s1_hang_pull_left", "s1_move_spit"] }
  },

  goblin: {
    pick: 2,
    quests: [
      { id: "z2_squirrel_lift", type: "work", icon: "🐿️", title: "ซ่อมลิฟต์หมู่บ้านกระรอก", who: "mew", ob: "veg_crate", reward: "card", n: 2,
        pool: ["s2_crate_2rope_45", "s2_cage_2rope_60_30"],
        open: "ก๊อบลินตัดเชือกลิฟต์ของหมู่บ้านกระรอกจ้ะ ชาวบ้านลงจากต้นไม้ไม่ได้เลย ไปช่วยต่อเชือกให้ทีนะ",
        win: "ลิฟต์ลังผักขึ้นลงได้อีกครั้ง ลูกกระรอกกระโดดโลดเต้นรอบตัวคุณ",
        fail: "ลิฟต์ใช้ได้แต่ยังโคลงเคลง ชาวบ้านกระรอกค่อย ๆ ปีนลงมาเอง" },
      { id: "z2_stolen_goods", type: "work", icon: "🎒", title: "ทวงของที่ก๊อบลินขโมย", who: "cheche", ob: "sack", reward: "heart", n: 2,
        pool: ["s2_sack_branch", "s2_chest_push_const", "s2_cart_ramp_oil_rope"],
        open: "ก๊อบลินฉกกระสอบเสบียงกับหีบของข้าไปแขวนไว้บนต้นไม้! เอาคืนมาได้ ข้ามีของตอบแทน",
        win: "ของของเชเชกลับมาครบ เชเชนับแล้วนับอีกด้วยรอยยิ้ม",
        fail: "ได้ของคืนมาบางส่วน เชเชถอนหายใจแต่ก็ยังขอบคุณ" },
      { id: "z2_goblin_scout", type: "hunt", icon: "👺", title: "ไล่ก๊อบลินสอดแนม", who: "mew", reward: "draft", n: 2,
        look: { size: 0.62, filter: "hue-rotate(35deg) saturate(.9)" }, name: "ก๊อบลินสอดแนม",
        pool: ["s2_beam_rest_rough", "s2_flat_angled_pull", "s2_inc_30_smooth_rope"],
        open: "ก๊อบลินสอดแนมวางกับดักไว้ตามทางเต็มไปหมดจ้ะ ระวังตัวด้วยนะ",
        win: "ก๊อบลินสอดแนมวิ่งหนีกลับรัง ทิ้งกับดักไว้ให้คุณรื้อ",
        fail: "ก๊อบลินสอดแนมปีนหนีขึ้นยอดไม้ กับดักบางอันยังอยู่" }
    ],
    boss: { pool: ["s2_rope_vert_wall", "s2_inc_45_rope_15", "s2_inc_30_smooth_rope"] }
  },

  fenrir: {
    pick: 2,
    quests: [
      { id: "z3_supply_sled", type: "work", icon: "🛷", title: "ส่งเสบียงขึ้นเขา", who: "cheche", ob: "sled", reward: "card", n: 2,
        pool: ["s3_sled_snow_pull_30", "s3_sled_ice_rope"],
        open: "เลื่อนเสบียงเลื่อนนี้ต้องถึงจุดพักบนเขาก่อนพายุมา ข้าจ่ายงามแน่ ช่วยลากขึ้นไปที",
        win: "เลื่อนเสบียงถึงจุดพักทันก่อนพายุ ไฟในกองไฟลุกโชน",
        fail: "เลื่อนไปถึงช้าไปหน่อย เสบียงบางส่วนเปียกหิมะ" },
      { id: "z3_silver_trail", type: "work", icon: "🏮", title: "ตามรอยปาร์ตี้ดาบเงิน", who: "mew", ob: "trunk", reward: "heart", n: 2,
        pool: ["s3_trunk_ice_slide", "s3_trunk_rough_rest", "s3_lantern_hang"],
        open: "ป้าเป็นห่วงปาร์ตี้ดาบเงินจ้ะ ตามรอยพวกเขาขึ้นไป ถ้าเจอของตกหล่นก็เก็บมาด้วยนะ",
        win: "เจอหีบเดินทางของปาร์ตี้ดาบเงิน และแขวนตะเกียงนำทางไว้ตลอดทาง",
        fail: "ตามรอยได้บางส่วน หิมะกลบรอยเท้าไปเกือบหมด" },
      { id: "z3_snow_wolves", type: "hunt", icon: "🐺", title: "ฝูงหมาป่าหิมะ", who: "brun", reward: "draft", n: 2,
        look: { size: 0.58, filter: "saturate(.25) brightness(1.2)" }, name: "ฝูงหมาป่าหิมะ",
        pool: ["s3_block_ice_slide_down", "s3_sled_wolf_push_ice"],
        open: "ฝูงหมาป่าหิมะลงมาป่วนเชิงเขา มันดูหวาดกลัวพอ ๆ กับดุร้าย ไล่มันไปแต่อย่าทำร้ายเกินจำเป็น",
        win: "ฝูงหมาป่าหิมะถอยหนีขึ้นเขา เหมือนกำลังหนีอะไรบางอย่าง",
        fail: "หมาป่าหิมะวิ่งหนีกระเจิงไปเอง ทิ้งรอยเท้าขึ้นไปทางยอดเขา" }
    ],
    boss: { pool: ["s3_ws_30_vert", "s3_ws_30_perp", "s3_ws_37_sw", "s3_inc_37_pull_up_f"] }
  },

  orc: {
    pick: 2,
    quests: [
      { id: "z4_mine_cart", type: "work", icon: "⛏️", title: "หยุดรถเหมืองขนอาวุธ", who: "cheche", ob: "mine_cart", reward: "card", n: 2,
        pool: ["s4_dec_cart_push_down_30", "s4_dec_beam_steel_pull_53"],
        open: "รถเหมืองของออร์คขนอาวุธเข้าป้อมทุกคืน ข้ารู้ทางลัดไปดัก ไปด้วยกันไหม",
        win: "รถเหมืองขนอาวุธพังขวางราง ออร์คส่งอาวุธเข้าป้อมไม่ได้แล้ว",
        fail: "หยุดได้แค่บางคัน อาวุธบางส่วนยังหลุดเข้าป้อมไป" },
      { id: "z4_fort_traps", type: "work", icon: "🔔", title: "ปลดกับดักในป้อม", who: "brun", ob: "bell", reward: "heart", n: 2,
        pool: ["s4_dec_bell_chain_53_37", "s4_dec_spiked_wall_45", "s4_dec_anvil_inc_30"],
        open: "ในป้อมมีระฆังเตือนภัยกับลูกตุ้มกับดักเต็มไปหมด ปลดมันก่อน แล้วพวกเราจะบุกได้",
        win: "ระฆังเงียบ ลูกตุ้มถูกรั้งไว้ ทางในป้อมเปิดโล่ง",
        fail: "ปลดกับดักได้ไม่หมด ต้องเดินอ้อมกันวุ่นวาย" },
      { id: "z4_orc_guard", type: "hunt", icon: "👹", title: "ทหารยามออร์ค", who: "brun", reward: "draft", n: 2,
        mon: "orc", look: { size: 0.62, filter: "hue-rotate(60deg) saturate(.8)" }, name: "ทหารยามออร์ค",
        pool: ["s4_dec_pull_37", "s4_dec_rope_60_30"],
        open: "ทหารยามออร์คเฝ้าลานเครื่องยิงหินอยู่ ผ่านพวกมันไปให้ได้ก่อนมืด!",
        win: "ทหารยามออร์คล้มลง ประตูห้องจอมทัพแง้มออก",
        fail: "ทหารยามออร์ควิ่งเข้าไปรายงาน แต่ทิ้งลานไว้ไม่มีคนเฝ้า" }
    ],
    boss: { pool: ["s4_b2_spheres", "s4_b3_cyl_rope", "s4_b3_cyl_box", "s4_dec_rope_60_30"] }
  },

  dragon: {
    pick: 2,
    quests: [
      { id: "z5_open_path", type: "work", icon: "🛡️", title: "เปิดทางกับปาร์ตี้ดาบเงิน", who: "silver_rhino", ob: "shield_sled", reward: "card", n: 2,
        pool: ["s5_boss_inc_pull_53_f", "s5_lava_rock_push_up"],
        open: "ลาวาเริ่มทะลักแล้ว ช่วยพวกข้าขนคนเจ็บกับก้อนหินออกจากทางลงรังที",
        win: "ทางลงรังโล่ง ปาร์ตี้ดาบเงินพยักหน้าให้คุณอย่างนับถือ",
        fail: "ทางเปิดได้แคบ ๆ พอให้เดินเบียดลงไปได้" },
      { id: "z5_hoard", type: "work", icon: "💎", title: "ขนสมบัติออกจากรัง", who: "cheche", ob: "chest_gold", reward: "heart", n: 2,
        pool: ["s5_dec_chest_pull_53", "s5_dec_crystal_obsidian_53"],
        open: "สมบัติกับคริสตัลพวกนี้ต้องออกไปก่อนลาวาจะกลืน… ข้าไม่ได้โลภนะ ข้าห่วงสมบัติ!",
        win: "สมบัติปลอดภัยพ้นลาวา เชเชสัญญาว่าจะคืนให้แม่มังกรครึ่งหนึ่ง",
        fail: "ขนออกมาได้บางส่วน ที่เหลือจมหายไปในลาวา" },
      { id: "z5_egg_carrier", type: "hunt", icon: "🥚", title: "หยุดออร์คหอบไข่มังกร", who: "brun", reward: "draft", n: 2,
        mon: "orc", look: { size: 0.72, filter: "hue-rotate(60deg) saturate(.8)" }, name: "ออร์คหอบไข่มังกร",
        pool: ["s5_egg_cage_2chain_60", "s5_boss_dec_rope_vert", "s5_egg_obsidian_push_horiz"],
        open: "ลูกน้องจอมทัพออร์คหอบกรงไข่มังกรวิ่งลงไปทางบ่อลาวา หยุดมันก่อนแม่มังกรจะคลั่งไปมากกว่านี้!",
        win: "ออร์คล้มลง แต่กรงไข่กลิ้งตกลงไปค้างเหนือบ่อลาวาพอดี…",
        fail: "ออร์คโยนกรงไข่ไปแขวนไว้เหนือบ่อลาวาแล้ววิ่งหนี" }
    ],
    boss: { pool: ["s5_boss_eq_incline_push", "s5_boss_fbd_inc_rope_vert", "s5_boss_eq_pull_30", "s5_egg_obsidian_push_horiz", "s5_boss_dec_rope_vert"] }
  }
};
