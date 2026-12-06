// Quest days for the classroom (design: docs/superpowers/specs/2026-12-06-quest-days-design.md).
// One in-game day = one quest = a short journey of scenes; the teacher picks how many days a lesson plays and
// which quest each day is. Helpers live in js/core/quest-days.js.
//   topic   one of the bank's topics (flat, rope, multi, incline, decompose); groups the quest in room setup
//   bg      a monster id of js/data/stages.js: the damage scale, and the background when there is no `place`
//   place   (quest or scene) a background file in assets/bg/ without extension, e.g. "bg_guild_side". The server uses
//           it once the file exists (.webp or .png), else `placeFallback[place]`, else the zone background.
//           The list of pictures to make: docs/art/bg-requests.md
//   who     the quest giver (js/data/npcs.js); `open` is their morning line, `win` / `fail` close the day
//   scenes  in story order. kind "work" = no monster, `ob` is the object on stage (prop sprite id);
//           kind "fight" = `mon` (a stage monster id), `mini` = a smaller minion (`look` recolours it), `boss` = full boss
//   q       question ids (js/data/questions.js), asked in this order. A scene `line` sets the scene, never the answer.
//   draft   true = not playable yet (new questions waiting for the owner's physics check)
// This first library reuses only questions already in the bank; add quests at any time.
window.DH = window.DH || {};

window.DH.QUEST_DAYS = {
  topics: [
    { id: "flat", label: "พื้นราบ & แรงเสียดทาน" },
    { id: "rope", label: "เชือก & การแขวน" },
    { id: "multi", label: "หลายวัตถุ & แรงภายใน" },
    { id: "incline", label: "พื้นเอียง" },
    { id: "decompose", label: "แตกแรง cos/sin" }
  ],

  // a stand-in while a place's own picture isn't made yet (it must be an existing file)
  placeFallback: { bg_guild_side: "bg_plaza", bg_guild_store: "bg_plaza" },

  quests: [
    // ------------------------------------------------------------ ทุ่งหญ้าริมหมู่บ้าน (slime)
    { id: "d_veg_cart", topic: "flat", bg: "slime", place: "bg_farm_goo", who: "uncle_goat", icon: "🥬", title: "ส่งเกวียนผักเข้าเมือง",
      open: "ผักชุดนี้ต้องถึงตลาดในเมืองก่อนเที่ยง ช่วยข้าพาเกวียนไปส่งที ทางมันไม่ค่อยดีนะ",
      win: "เกวียนผักถึงตลาดทันเวลา ลุงแพะยิ้มจนหนวดกระดิก",
      fail: "เกวียนไปถึงช้าไปหน่อย แต่ผักส่วนใหญ่ยังสดอยู่",
      scenes: [
        { kind: "work", ob: "veg_cart", line: "ล้อเกวียนติดแอ่งเมือกตั้งแต่หน้าฟาร์ม ต้องเอาออกมาให้ได้", q: ["s1_cart_goo_pull"] },
        { kind: "work", ob: "veg_cart", line: "พ้นแอ่งเมือกแล้ว เข็นเกวียนต่อไปตามถนนดิน", q: ["s1_cart_dirt_push"] },
        { place: "bg_depart_crane", kind: "fight", mon: "slime", mini: true, name: "ลูกสไลม์ขวางทาง", look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
          line: "ลูกสไลม์กลิ้งออกมาขวางทางเข้าเมือง", q: ["s1_flat_rest", "s1_flat_slide_stop"] }
      ] },

    { id: "d_shop_sign", topic: "rope", bg: "slime", place: "bg_guild_side", who: "mew", icon: "🪧", title: "ป้ายร้านเบี้ยวหน้ากิลด์",
      open: "ป้ายร้านแถวกิลด์ห้อยเบี้ยวหลายร้านเลยจ้ะ ช่วยป้าแขวนให้เรียบร้อยก่อนลูกค้ามานะ",
      win: "ป้ายทุกร้านห้อยตรงเป๊ะ ป้ามิวแอบยัดขนมใส่กระเป๋าให้หนึ่งห่อ",
      fail: "ป้ายยังเอียงนิด ๆ แต่ป้ามิวบอกว่า \"เดี๋ยวป้าจัดการต่อเองจ้ะ\"",
      scenes: [
        { kind: "work", ob: "shop_sign", line: "ร้านแรก: ป้ายเก่าห้อยอยู่ใต้คานหน้าร้าน", q: ["s1_sign_1rope"] },
        { kind: "work", ob: "shop_sign", line: "ร้านของป้ามิวเอง: ป้ายใหม่ต้องแขวนให้สวยกว่าเดิม", q: ["s1_sign_2rope_sym"] },
        { kind: "work", ob: "shop_sign", line: "ร้านสุดท้าย: ลูกสไลม์ตัวหนึ่งแอบมาห้อยเล่นแทนป้าย!", q: ["s1_hang_2_sym"] }
      ] },

    { id: "d_slime_swarm", topic: "rope", bg: "slime", place: "bg_farm_veg", who: "uncle_goat", icon: "🟢", title: "ไล่ฝูงลูกสไลม์ออกจากแปลงผัก",
      open: "ลูกสไลม์ฝูงใหญ่กำลังกินแปลงผักกาดของข้า! ไล่พวกมันออกไปที",
      win: "ลูกสไลม์แตกฝูงหนีเข้าทุ่ง แปลงผักรอดแล้ว",
      fail: "ลูกสไลม์กลิ้งหนีไปเอง แต่ก็กินผักไปเกือบครึ่งแปลง",
      scenes: [
        { kind: "fight", mon: "slime", mini: true, name: "ฝูงลูกสไลม์", look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
          line: "ลูกสไลม์ตัวแรกนอนกินผักอยู่กลางแปลง", q: ["s1_flat_rest", "s1_flat_slide_stop"] },
        { kind: "fight", mon: "slime", mini: true, name: "ฝูงลูกสไลม์", look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
          line: "ที่เหลือหนีขึ้นไปห้อยตัวอยู่บนกิ่งไม้ข้างแปลง", q: ["s1_hang_1", "s1_hang_2_horiz", "s1_hang_2_sym"] }
      ] },

    { id: "d_boss_slime", topic: "flat", bg: "slime", place: "bg_farm_veg", who: "brun", icon: "👑", title: "ปราบราชาสไลม์",
      open: "ราชาสไลม์ออกมาจากบึงเองแล้ว! ถ้าเราไม่หยุดมัน ทุ่งทั้งทุ่งจะกลายเป็นแอ่งเมือก",
      win: "ราชาสไลม์ถอยกลับลงบึง ทุ่งหญ้ากลับมาสงบอีกครั้ง",
      fail: "ราชาสไลม์ไหลกลับบึงไปเอง แต่ทิ้งแอ่งเมือกไว้ทั่วทุ่ง",
      scenes: [
        { kind: "fight", mon: "slime", boss: true, line: "ราชาสไลม์ใช้มือเมือกปัดลูกสไลม์ไปมาเป็นโล่", q: ["s1_flat_push_smooth_left", "s1_flat_pull_smooth"] },
        { kind: "fight", mon: "slime", boss: true, line: "มันลากลูกสไลม์มาแขวนบนกิ่งไม้เป็นกับดัก", q: ["s1_flat_pull_right_f", "s1_hang_wall_push"] },
        { kind: "fight", mon: "slime", boss: true, line: "ราชาสไลม์โกรธจัด พ่นก้อนเมือกใส่ทุกคน!", q: ["s1_hang_pull_left", "s1_move_spit"] }
      ] },

    { id: "d_guild_storehouse", topic: "flat", bg: "slime", place: "bg_guild_store", who: "mew", icon: "📦", title: "จัดโกดังกิลด์",
      open: "ของในโกดังกิลด์รกไปหมดแล้วจ้ะ วันนี้ช่วยป้าขนหีบกับเลื่อนไปเข้าที่ทีนะ",
      win: "โกดังเป็นระเบียบ ป้ามิวหาของเจอทุกชิ้นในครั้งเดียว",
      fail: "ขนได้เกือบหมด เหลือหีบอีกใบที่ป้ามิวบอกว่าพรุ่งนี้ค่อยว่ากัน",
      scenes: [
        { kind: "work", ob: "chest", line: "หีบใบใหญ่ขวางประตูโกดังอยู่", q: ["s2_chest_push_const"] },
        { kind: "work", ob: "chest", line: "หีบอีกใบต้องลากออกไปทางหลังโกดัง", q: ["s2_flat_angled_pull"] },
        { kind: "work", ob: "trunk", line: "พื้นโกดังส่วนหลังเป็นน้ำแข็งจากห้องเก็บของเย็น หีบเดินทางไถลออกไปเอง", q: ["s3_trunk_ice_slide"] }
      ] },

    // ------------------------------------------------------------ ป่าสนยามอัสดง (goblin)
    { id: "d_squirrel_lift", topic: "rope", bg: "goblin", place: "bg_tree_village", who: "squirrel_chief", icon: "🐿️", title: "ซ่อมลิฟต์หมู่บ้านกระรอก",
      open: "ก๊อบลินตัดเชือกลิฟต์ของหมู่บ้านเรา ชาวบ้านลงจากต้นไม้ไม่ได้เลย ช่วยพวกเราด้วย",
      win: "ลิฟต์ลังผักขึ้นลงได้อีกครั้ง ลูกกระรอกกระโดดโลดเต้นรอบตัวคุณ",
      fail: "ลิฟต์ใช้ได้แต่ยังโคลงเคลง ชาวบ้านกระรอกค่อย ๆ ปีนลงมาเอง",
      scenes: [
        { kind: "work", ob: "veg_crate", line: "ต่อเชือกลิฟต์ลังผักกลับเข้าที่", q: ["s2_crate_2rope_45"] },
        { kind: "work", ob: "cage_wood", line: "ข้างลิฟต์มีกรงที่ก๊อบลินขังลูกกระรอกไว้", q: ["s2_cage_2rope_60_30"] }
      ] },

    { id: "d_stolen_goods", topic: "rope", bg: "goblin", place: "bg_forest_branch", who: "cheche", icon: "🎒", title: "ทวงของที่ก๊อบลินขโมย",
      open: "ก๊อบลินฉกกระสอบเสบียงกับหีบของข้าไป! เอาคืนมาได้ ข้ามีของตอบแทน",
      win: "ของของเชเชกลับมาครบ เชเชนับแล้วนับอีกด้วยรอยยิ้ม",
      fail: "ได้ของคืนมาบางส่วน เชเชถอนหายใจแต่ก็ยังขอบคุณ",
      scenes: [
        { kind: "work", ob: "sack", line: "กระสอบเสบียงถูกแขวนไว้บนกิ่งสน", q: ["s2_sack_branch"] },
        { kind: "work", ob: "chest", line: "หีบของเชเชซ่อนอยู่หลังพุ่มไม้ ต้องเอาออกมา", q: ["s2_chest_push_const"] },
        { kind: "work", ob: "veg_cart", line: "ขากลับ ก๊อบลินราดน้ำมันบนทางลาดดักไว้", q: ["s2_cart_ramp_oil_rope"] }
      ] },

    { id: "d_goblin_scout", topic: "incline", bg: "goblin", who: "mew", icon: "👺", title: "ไล่ก๊อบลินสอดแนม",
      open: "ก๊อบลินสอดแนมวางกับดักไว้ตามทางเต็มไปหมดจ้ะ ระวังตัวด้วยนะ",
      win: "ก๊อบลินสอดแนมวิ่งหนีกลับรัง ทิ้งกับดักไว้ให้คุณรื้อ",
      fail: "ก๊อบลินสอดแนมปีนหนีขึ้นยอดไม้ กับดักบางอันยังอยู่",
      scenes: [
        { kind: "work", ob: "wooden_beam", line: "คานไม้กับดักวางอยู่บนเนินข้างทาง", q: ["s2_beam_rest_rough"] },
        { kind: "fight", mon: "goblin", mini: true, name: "ก๊อบลินสอดแนม", look: { size: 0.62, filter: "hue-rotate(35deg) saturate(.9)" },
          line: "ก๊อบลินสอดแนมโผล่มาพร้อมหีบที่ขโมยมา", q: ["s2_flat_angled_pull", "s2_inc_30_smooth_rope"] }
      ] },

    { id: "d_boss_goblin", topic: "incline", bg: "goblin", who: "brun", icon: "🗡️", title: "บุกรังราชาก๊อบลิน",
      open: "ราชาก๊อบลินขังชาวบ้านไว้ในรังกลางป่าสน วันนี้เราจะบุกเข้าไปช่วยพวกเขา",
      win: "ราชาก๊อบลินหนีหัวซุกหัวซุน ชาวบ้านทุกคนได้ออกจากกรง",
      fail: "ราชาก๊อบลินหนีไปได้ แต่ทิ้งกรงชาวบ้านไว้ให้ปลดทีละกรง",
      scenes: [
        { kind: "fight", mon: "goblin", boss: true, line: "ราชาก๊อบลินแขวนกรงชาวบ้านไว้เหนือหลุมกับดัก", q: ["s2_rope_vert_wall", "s2_inc_45_rope_15"] },
        { kind: "fight", mon: "goblin", boss: true, line: "มันกลิ้งหินลงมาจากทางลาดหน้ารัง", q: ["s2_inc_30_smooth_rope"] }
      ] },

    // ------------------------------------------------------------ เทือกเขาหิมะ (fenrir)
    { id: "d_supply_sled", topic: "incline", bg: "fenrir", place: "bg_snow_path", who: "cheche", icon: "🛷", title: "ส่งเสบียงขึ้นเขา",
      open: "เลื่อนเสบียงเลื่อนนี้ต้องถึงจุดพักบนเขาก่อนพายุมา ข้าจ่ายงามแน่ ช่วยลากขึ้นไปที",
      win: "เลื่อนเสบียงถึงจุดพักทันก่อนพายุ ไฟในกองไฟลุกโชน",
      fail: "เลื่อนไปถึงช้าไปหน่อย เสบียงบางส่วนเปียกหิมะ",
      scenes: [
        { kind: "work", ob: "sled", line: "ลากเลื่อนออกจากหมู่บ้านข้ามลานหิมะ", q: ["s3_sled_snow_pull_30"] },
        { kind: "work", ob: "sled", line: "ถึงลาดน้ำแข็ง ต้องพักเลื่อนไว้ก่อนให้เพื่อนตามมาทัน", q: ["s3_sled_ice_rope"] }
      ] },

    { id: "d_silver_trail", topic: "flat", bg: "fenrir", who: "mew", icon: "🏮", title: "ตามรอยปาร์ตี้ดาบเงิน",
      open: "ป้าเป็นห่วงปาร์ตี้ดาบเงินจ้ะ ตามรอยพวกเขาขึ้นไป ถ้าเจอของตกหล่นก็เก็บมาด้วยนะ",
      win: "เจอหีบเดินทางของปาร์ตี้ดาบเงิน และแขวนตะเกียงนำทางไว้ตลอดทาง",
      fail: "ตามรอยได้บางส่วน หิมะกลบรอยเท้าไปเกือบหมด",
      scenes: [
        { place: "bg_ice_lake", kind: "work", ob: "trunk", line: "หีบเดินทางของปาร์ตี้ดาบเงินกำลังไถลอยู่บนทะเลสาบน้ำแข็ง", q: ["s3_trunk_ice_slide"] },
        { kind: "work", ob: "trunk", line: "อีกใบค้างอยู่บนลาดหินมีมอส", q: ["s3_trunk_rough_rest"] },
        { kind: "work", ob: "lantern", line: "แขวนตะเกียงไว้ให้คนที่ตามมาเห็นทาง", q: ["s3_lantern_hang"] }
      ] },

    { id: "d_snow_wolves", topic: "incline", bg: "fenrir", place: "bg_ice_lake", who: "brun", icon: "🐺", title: "ฝูงหมาป่าหิมะ",
      open: "ฝูงหมาป่าหิมะลงมาป่วนเชิงเขา มันดูหวาดกลัวพอ ๆ กับดุร้าย ไล่มันไปแต่อย่าทำร้ายเกินจำเป็น",
      win: "ฝูงหมาป่าหิมะถอยหนีขึ้นเขา เหมือนกำลังหนีอะไรบางอย่าง",
      fail: "หมาป่าหิมะวิ่งหนีกระเจิงไปเอง ทิ้งรอยเท้าขึ้นไปทางยอดเขา",
      scenes: [
        { kind: "work", ob: "stone_block", line: "หมาป่าเตะก้อนหินลงมาจากลาดน้ำแข็ง", q: ["s3_block_ice_slide_down"] },
        { kind: "fight", mon: "fenrir", mini: true, name: "ฝูงหมาป่าหิมะ", look: { size: 0.58, filter: "saturate(.25) brightness(1.2)" },
          line: "หมาป่าตัวจ่าฝูงพุ่งเข้าหาเลื่อนเสบียง", q: ["s3_sled_wolf_push_ice"] }
      ] },

    { id: "d_ice_balls", topic: "multi", bg: "fenrir", who: "silver_owl", icon: "🧊", title: "เคลียร์ลูกบอลน้ำแข็งบนทางขึ้นเขา",
      open: "ลูกบอลน้ำแข็งที่เฟนริลพ่นไว้ค้างอยู่เต็มทางขึ้นเขา ช่วยข้าดูทีว่าก้อนไหนกดก้อนไหนอยู่ ก่อนจะเปิดทาง",
      win: "ทางขึ้นเขาโล่ง นักเวทดาบเงินจดบันทึกการค้ำกันของน้ำแข็งไว้ทั้งเล่ม",
      fail: "เปิดทางได้บางช่วง ที่เหลือต้องเดินอ้อมกองน้ำแข็ง",
      scenes: [
        { kind: "work", ob: "boulder", line: "กองแรก: ลูกบอลน้ำแข็งสองลูกพิงผนังหิน", q: ["s3_ws_30_vert"] },
        { kind: "work", ob: "boulder", line: "กองที่สอง: ผนังน้ำแข็งที่เฟนริลเสกขึ้น", q: ["s3_ws_30_perp"] },
        { kind: "work", ob: "boulder", line: "กองสุดท้าย: ก้อนหิมะยักษ์สองก้อนค้างอยู่บนลาด", q: ["s3_ws_37_sw"] }
      ] },

    { id: "d_boss_fenrir", topic: "multi", bg: "fenrir", place: "bg_ice_lake", who: "brun", icon: "❄️", title: "เผชิญหน้าหมาป่าเฟนริล",
      open: "เฟนริลขวางทางขึ้นยอดเขาอยู่ มันไม่ได้อยากสู้หรอก มันกำลังหนีอะไรบางอย่าง แต่เราต้องผ่านไปให้ได้",
      win: "เฟนริลยอมถอยให้ แล้วเหลียวมองไปทางเหนืออย่างหวาดกลัว",
      fail: "เฟนริลกระโจนหนีไปเอง ทิ้งพายุหิมะไว้ข้างหลัง",
      scenes: [
        { kind: "fight", mon: "fenrir", boss: true, line: "เฟนริลพ่นลูกบอลน้ำแข็งกองขวางทาง", q: ["s3_ws_30_vert", "s3_ws_30_perp"] },
        { kind: "fight", mon: "fenrir", boss: true, line: "หิมะถล่มลงมา เพื่อนร่วมทางบาดเจ็บ ต้องพาหนีขึ้นลาด", q: ["s3_ws_37_sw", "s3_inc_37_pull_up_f"] }
      ] },

    { id: "d_mountain_lanterns", topic: "rope", bg: "fenrir", who: "cheche", icon: "🏮", title: "แขวนของตามทางเขา",
      open: "ข้าจะเปิดจุดพักขายของบนเขา ช่วยข้าแขวนตะเกียง กระสอบ กับป้ายร้านให้ทีสิ",
      win: "จุดพักของเชเชสว่างไสว นักเดินทางแวะซื้อของกันไม่ขาดสาย",
      fail: "แขวนได้ไม่ครบ แต่เชเชบอกว่าแค่นี้ก็ขายได้แล้ว",
      scenes: [
        { kind: "work", ob: "lantern", line: "ตะเกียงดวงแรกแขวนใต้ชะง่อนหิน", q: ["s3_lantern_hang"] },
        { kind: "work", ob: "sack", line: "กระสอบเสบียงต้องแขวนให้พ้นมือหมาป่า", q: ["s2_sack_branch"] },
        { kind: "work", ob: "shop_sign", line: "ป้ายร้านของเชเชต้องเห็นได้แต่ไกล", q: ["s1_sign_2rope_sym"] }
      ] },

    // ------------------------------------------------------------ ป้อมออร์ค (orc)
    { id: "d_mine_cart", topic: "decompose", bg: "orc", place: "bg_mine_rails", who: "cheche", icon: "⛏️", title: "หยุดรถเหมืองขนอาวุธ",
      open: "รถเหมืองของออร์คขนอาวุธเข้าป้อมทุกคืน ข้ารู้ทางลัดไปดัก ไปด้วยกันไหม",
      win: "รถเหมืองขนอาวุธพังขวางราง ออร์คส่งอาวุธเข้าป้อมไม่ได้แล้ว",
      fail: "หยุดได้แค่บางคัน อาวุธบางส่วนยังหลุดเข้าป้อมไป",
      scenes: [
        { kind: "work", ob: "mine_cart", line: "ดันรถเหมืองคันแรกออกนอกราง", q: ["s4_dec_cart_push_down_30"] },
        { kind: "work", ob: "wooden_beam", line: "ลากคานไม้มาขวางรางไว้กันคันต่อไป", q: ["s4_dec_beam_steel_pull_53"] }
      ] },

    { id: "d_fort_traps", topic: "decompose", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "🔔", title: "ปลดกับดักในป้อม",
      open: "ในป้อมมีระฆังเตือนภัยกับลูกตุ้มกับดักเต็มไปหมด ปลดมันก่อน แล้วพวกเราจะบุกได้",
      win: "ระฆังเงียบ ลูกตุ้มถูกรั้งไว้ ทางในป้อมเปิดโล่ง",
      fail: "ปลดกับดักได้ไม่หมด ต้องเดินอ้อมกันวุ่นวาย",
      scenes: [
        { kind: "work", ob: "bell", line: "ระฆังเตือนภัยแขวนอยู่เหนือประตูป้อม", q: ["s4_dec_bell_chain_53_37"] },
        { kind: "work", ob: "spiked_ball", line: "ลูกตุ้มหนามถูกรั้งไว้ข้างกำแพง", q: ["s4_dec_spiked_wall_45"] },
        { kind: "work", ob: "anvil", line: "ทั่งตีเหล็กวางขวางทางลาดขึ้นหอคอย", q: ["s4_dec_anvil_inc_30"] }
      ] },

    { id: "d_orc_guard", topic: "decompose", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "👹", title: "ทหารยามออร์ค",
      open: "ทหารยามออร์คเฝ้าลานเครื่องยิงหินอยู่ ผ่านพวกมันไปให้ได้ก่อนมืด!",
      win: "ทหารยามออร์คล้มลง ประตูห้องจอมทัพแง้มออก",
      fail: "ทหารยามออร์ควิ่งเข้าไปรายงาน แต่ทิ้งลานไว้ไม่มีคนเฝ้า",
      scenes: [
        { kind: "fight", mon: "orc", mini: true, name: "ทหารยามออร์ค", look: { size: 0.62, filter: "hue-rotate(60deg) saturate(.8)" },
          line: "ทหารยามลากหินกระสุนมาเตรียมยิง", q: ["s4_dec_pull_37"] },
        { kind: "fight", mon: "orc", mini: true, name: "ทหารยามออร์ค", look: { size: 0.62, filter: "hue-rotate(60deg) saturate(.8)" },
          line: "อีกตัวแกว่งลูกตุ้มเหล็กยักษ์ขู่", q: ["s4_dec_rope_60_30"] }
      ] },

    { id: "d_siege_yard", topic: "multi", bg: "orc", who: "silver_fox", icon: "🪵", title: "ป่วนลานเตรียมศึกของออร์ค",
      open: "ออร์คกำลังเตรียมลูกปืนใหญ่กับซุงกระทุ้งประตู แอบเข้าไปดูว่ามันซ้อนกันยังไง แล้วทำให้ใช้การไม่ได้",
      win: "กองกระสุนกับซุงพังระเนระนาด ออร์คต้องเริ่มเตรียมศึกใหม่หมด",
      fail: "ป่วนได้บางกอง ออร์คเริ่มรู้ตัวต้องรีบถอยออกมา",
      scenes: [
        { kind: "work", ob: "iron_ball", line: "ลังลูกปืนใหญ่ที่ออร์คเพิ่งบรรจุ", q: ["s4_b2_spheres"] },
        { kind: "work", ob: "wooden_beam", line: "กองซุงกระทุ้งประตูที่มัดไว้บนพื้นเหล็ก", q: ["s4_b3_cyl_rope"] },
        { kind: "work", ob: "iron_ball", line: "รางเหล็กที่ซ้อนถังดินปืนไว้", q: ["s4_b3_cyl_box"] }
      ] },

    { id: "d_boss_orc", topic: "multi", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "⚔️", title: "ดวลจอมทัพออร์ค",
      open: "จอมทัพออร์คอยู่ในลานศึกแล้ว มันคือคนที่ขโมยไข่มังกรไป วันนี้เราจะหยุดมัน",
      win: "จอมทัพออร์คล้มลง และยอมบอกว่าไข่มังกรอยู่ที่ไหน",
      fail: "จอมทัพออร์คหนีลงทางลับ ทิ้งร่องรอยไปทางภูเขาไฟ",
      scenes: [
        { kind: "fight", mon: "orc", boss: true, line: "จอมทัพออร์คสั่งบรรจุกระสุนเต็มกำลัง", q: ["s4_b2_spheres", "s4_b3_cyl_rope"] },
        { kind: "fight", mon: "orc", boss: true, line: "มันลากถังดินปืนกับลูกตุ้มเหล็กออกมาเอง", q: ["s4_b3_cyl_box", "s4_dec_rope_60_30"] }
      ] },

    // ------------------------------------------------------------ ภูเขาไฟ (dragon)
    { id: "d_open_path", topic: "decompose", bg: "dragon", who: "silver_rhino", icon: "🛡️", title: "เปิดทางกับปาร์ตี้ดาบเงิน",
      open: "ลาวาเริ่มทะลักแล้ว ช่วยพวกข้าขนคนเจ็บกับก้อนหินออกจากทางลงรังที",
      win: "ทางลงรังโล่ง ปาร์ตี้ดาบเงินพยักหน้าให้คุณอย่างนับถือ",
      fail: "ทางเปิดได้แคบ ๆ พอให้เดินเบียดลงไปได้",
      scenes: [
        { kind: "work", ob: "shield_sled", line: "เพื่อนบาดเจ็บนอนอยู่บนแผ่นโล่ ต้องพาขึ้นจากหุบลาวา", q: ["s5_boss_inc_pull_53_f"] },
        { kind: "work", ob: "lava_rock", line: "หินลาวาก้อนใหญ่ขวางทางลงรัง", q: ["s5_lava_rock_push_up"] }
      ] },

    { id: "d_hoard", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "cheche", icon: "💎", title: "ขนสมบัติออกจากรัง",
      open: "สมบัติกับคริสตัลพวกนี้ต้องออกไปก่อนลาวาจะกลืน… ข้าไม่ได้โลภนะ ข้าห่วงสมบัติ!",
      win: "สมบัติปลอดภัยพ้นลาวา เชเชสัญญาว่าจะคืนให้แม่มังกรครึ่งหนึ่ง",
      fail: "ขนออกมาได้บางส่วน ที่เหลือจมหายไปในลาวา",
      scenes: [
        { kind: "work", ob: "chest_gold", line: "หีบสมบัติใบใหญ่ต้องขึ้นจากรัง", q: ["s5_dec_chest_pull_53"] },
        { kind: "work", ob: "crystal_shard", line: "คริสตัลก้อนยักษ์ไถลลงมาจากลาดออบซิเดียน", q: ["s5_dec_crystal_obsidian_53"] }
      ] },

    { id: "d_egg_carrier", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "brun", icon: "🥚", title: "หยุดออร์คหอบไข่มังกร",
      open: "ลูกน้องจอมทัพออร์คหอบกรงไข่มังกรวิ่งลงไปทางบ่อลาวา หยุดมันก่อนแม่มังกรจะคลั่งไปมากกว่านี้!",
      win: "ออร์คล้มลง แต่กรงไข่กลิ้งตกลงไปค้างเหนือบ่อลาวาพอดี…",
      fail: "ออร์คโยนกรงไข่ไปแขวนไว้เหนือบ่อลาวาแล้ววิ่งหนี",
      scenes: [
        { kind: "fight", mon: "orc", mini: true, name: "ออร์คหอบไข่มังกร", look: { size: 0.72, filter: "hue-rotate(60deg) saturate(.8)" },
          line: "ออร์คแขวนกรงไข่ไว้เหนือบ่อลาวา", q: ["s5_egg_cage_2chain_60", "s5_boss_dec_rope_vert"] },
        { kind: "work", ob: "dragon_egg", line: "ไข่มังกรหลุดจากกรง ค้างอยู่บนลาดหินพรุน", q: ["s5_egg_obsidian_push_horiz"] }
      ] },

    { id: "d_boss_dragon", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "silver_fox", icon: "🐉", title: "ทำให้แม่มังกรสงบ",
      open: "แม่มังกรตื่นเต็มตัวแล้ว เราไม่ได้มาฆ่ามัน เรามาคืนไข่ให้ แต่ต้องรอดจากไฟของมันให้ได้ก่อน",
      win: "แม่มังกรได้ไข่คืน ไฟในดวงตาของมันค่อย ๆ มอดลง ภูเขาไฟกลับมาเงียบสงบ",
      fail: "แม่มังกรยังไม่ไว้ใจ แต่ยอมถอยกลับเข้ารังพร้อมไข่",
      scenes: [
        { kind: "fight", mon: "dragon", boss: true, line: "หางมังกรฟาดหินออบซิเดียนลงมาใส่", q: ["s5_boss_eq_incline_push", "s5_boss_fbd_inc_rope_vert"] },
        { kind: "fight", mon: "dragon", boss: true, line: "มังกรสูดลมหายใจเตรียมพ่นไฟ!", q: ["s5_boss_eq_pull_30", "s5_egg_obsidian_push_horiz"] },
        { kind: "fight", mon: "dragon", boss: true, line: "ไข่มังกรยังห้อยอยู่เหนือบ่อลาวา", q: ["s5_boss_dec_rope_vert"] }
      ] }
  ]
};
