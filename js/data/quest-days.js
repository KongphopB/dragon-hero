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
//           `cont` true = the same monster as the scene before keeps fighting (owner 2026-12-09): its HP carries
//           over and is sized for every question of the chain; if it falls early, the chain's later scenes are skipped
//   q       question ids (js/data/questions.js), asked in this order. A scene `line` sets the scene, never the answer.
//   text    optional { questionId: "..." or { t, win, lose } }: this quest's own wording of a shared question, so
//           the story fits the quest (a question written for another place). The server swaps only these story
//           fields. Same physics only: keep every angle, direction, surface (rough/smooth), motion state and mass
//           exactly as in questions.js.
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
  // a slope scene's own picture (docs/art/bg-requests.md, "Slopes") falls back to the quest's picture meanwhile
  placeFallback: { bg_guild_side: "bg_plaza", bg_guild_store: "bg_plaza",
    bg_slope_gob_wood_37: "bg_forest_branch", bg_slope_ice_30: "bg_snow_path", bg_slope_ice_37: "bg_ice_lake",
    bg_slope_fort_30: "bg_fort_hall", bg_slope_lava_30: "bg_lava_nest", bg_slope_obsidian_53: "bg_lava_nest" },
  // Backdrops with the slope painted in them (K.rampFit puts the work object and the crew on it): where the flat floor
  // meets the slope (toe: fractions of the picture's width and height) and the painted angle. Made from the layout
  // guides (handoff/bg-slopes/guide_<deg>.png: toe at 60% / 82.6%); re-measure each picture once it is in.
  slopeBgs: {
    bg_slope_gob_wood_37: { toe: [0.600, 0.825], deg: 37 } /* measured 12-20 (T80 _d) */, bg_slope_gob_hill_30: { toe: [0.606, 0.831], deg: 30 } /* measured 12-20 (T80 _a) */,
    bg_slope_ice_30: { toe: [0.600, 0.825], deg: 30 } /* measured 12-20 (T80 _d, pixelized) */, bg_slope_ice_37: { toe: [0.600, 0.825], deg: 37 } /* measured 12-20 (T80 _d, pixelized) */,
    bg_slope_moss_37: { toe: [0.600, 0.825], deg: 37 } /* measured 12-20 (T80 _d, pixelized) */, bg_slope_fort_30: { toe: [0.582, 0.799], deg: 30 } /* measured 12-20 (T80 _a) */,
    bg_slope_lava_30: { toe: [0.588, 0.778], deg: 30 } /* measured 12-20 (T79 _b) */, bg_slope_lava_37: { toe: [0.600, 0.794], deg: 37 } /* measured 12-20 (T80 _d) */,
    bg_slope_lava_53: { toe: [0.600, 0.804], deg: 53 } /* measured 12-20 (T80 _d) */, bg_slope_obsidian_53: { toe: [0.600, 0.825], deg: 53 } /* measured 12-20 (T80 _d) */,
    bg_slope_cliff_15: { toe: [0.600, 0.799], deg: 15 } /* measured 12-20 (T80 _e) */
  },
  // Backdrops with something painted to hang a load from (K.hangFit): `at` = where the ropes are tied (the underside of
  // the beam / branch, fractions of the picture's width and height), `ring` = how high the load's hang point hangs,
  // `span` = the beam's ends (x): a load on slanted ropes hangs higher so they still end on the beam.
  // `hooks` = painted chain ends ([x, y] each): one rope hangs straight down from one of them, two ropes go to them
  // (angles bent a little), the load hanging `drop` (default 0.07 of the picture's height) below. Without hooks a load
  // on one rope swings from `at` at its angle, its hang point `ring` - at[1] below it.
  hangBgs: {
    bg_guild_side: { at: [0.659, 0.272], span: [0.605, 0.745], ring: 0.365, hooks: [[0.633, 0.362], [0.685, 0.362]] } /* measured 12-20 */
  },

  quests: [
    // ------------------------------------------------------------ ทุ่งหญ้าริมหมู่บ้าน (slime)
    { id: "d_veg_cart", topic: "flat", bg: "slime", place: "bg_farm_goo", who: "uncle_goat", icon: "🥬", title: "ส่งเกวียนผักเข้าเมือง",
      open: "ผักชุดนี้ต้องถึงตลาดในเมืองก่อนเที่ยง ช่วยข้าพาเกวียนไปส่งที ทางมันไม่ค่อยดีนะ",
      win: "เกวียนผักถึงตลาดทันเวลา ลุงแพะยิ้มจนหนวดกระดิก",
      fail: "เกวียนไปถึงช้าไปหน่อย แต่ผักส่วนใหญ่ยังสดอยู่",
      scenes: [
        { kind: "work", ob: "veg_cart", line: "ล้อเกวียนติดแอ่งเมือกตั้งแต่หน้าฟาร์ม ต้องเอาออกมาให้ได้", q: ["s1_cart_goo_pull"] },
        { kind: "work", ob: "veg_cart", line: "พ้นแอ่งเมือกแล้ว เข็นเกวียนต่อไปตามถนนดิน", q: ["s1_cart_dirt_push"],
          text: { s1_cart_dirt_push: { win: "อ่านแรงขาด! ดันเกวียนผักพ้นถนนดินเข้าใกล้เขตเมือง" } } },
        { place: "bg_depart_crane", kind: "fight", mon: "slime", mini: true, name: "ลูกสไลม์ขวางทาง", look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
          line: "ลูกสไลม์กลิ้งออกมาขวางทางเข้าเมือง", q: ["s1_flat_rest", "s1_flat_slide_stop"],
          text: { s1_flat_rest: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณก่อน" }, s1_flat_slide_stop: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณก่อน" } } }
      ] },

    { id: "d_shop_sign", topic: "rope", bg: "slime", place: "bg_guild_side", who: "mew", icon: "🪧", title: "ป้ายร้านเบี้ยวหน้ากิลด์",
      open: "ป้ายร้านแถวกิลด์ห้อยเบี้ยวหลายร้านเลยจ้ะ ช่วยป้าแขวนให้เรียบร้อยก่อนลูกค้ามานะ",
      win: "ป้ายทุกร้านห้อยตรงเป๊ะ ป้ามิวแอบยัดขนมใส่กระเป๋าให้หนึ่งห่อ",
      fail: "ป้ายยังเอียงนิด ๆ แต่ป้ามิวบอกว่า \"เดี๋ยวป้าจัดการต่อเองจ้ะ\"",
      scenes: [
        { kind: "work", ob: "shop_sign", line: "ร้านแรก: ป้ายเก่าห้อยอยู่ใต้คานหน้าร้าน", q: ["s1_sign_1rope"] },
        { kind: "work", ob: "shop_sign", line: "ร้านของป้ามิวเอง: ป้ายใหม่ต้องแขวนให้สวยกว่าเดิม", q: ["s1_sign_2rope_sym"] },
        { kind: "work", ob: "shop_sign", line: "ร้านสุดท้าย: ลูกสไลม์ตัวหนึ่งแอบมาห้อยเล่นแทนป้าย!", q: ["s1_hang_2_sym"],
          text: { s1_hang_2_sym: { t: "ลูกสไลม์มวล 10 kg แอบมาห้อยเล่นแทนป้ายร้านสุดท้าย ด้วยเส้นเมือก 2 เส้นที่ผูกคานหน้าร้านด้านบน เฉียงขึ้นขวา 45° และเฉียงขึ้นซ้าย 45° (มุม 135°) ห้อยนิ่งไม่แตะพื้น จงวาดแรงที่กระทำต่อลูกสไลม์",
            win: "อ่านแรงขาด! จับลูกสไลม์ลงมาแล้วแขวนป้ายจริงกลับที่เดิม", lose: "อ่านแรงพลาด! ลูกสไลม์แกว่งตัวหนีไปห้อยอีกร้าน ป้ามิวหัวเราะคิกคัก" } } }
      ] },

    { id: "d_slime_swarm", topic: "rope", bg: "slime", place: "bg_farm_veg", who: "uncle_goat", icon: "🟢", title: "ไล่ฝูงลูกสไลม์ออกจากแปลงผัก",
      open: "ลูกสไลม์ฝูงใหญ่กำลังกินแปลงผักกาดของข้า! ไล่พวกมันออกไปที",
      win: "ลูกสไลม์แตกฝูงหนีเข้าทุ่ง แปลงผักรอดแล้ว",
      fail: "ลูกสไลม์กลิ้งหนีไปเอง แต่ก็กินผักไปเกือบครึ่งแปลง",
      scenes: [
        { kind: "fight", mon: "slime", mini: true, name: "ฝูงลูกสไลม์", look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
          line: "ลูกสไลม์ตัวแรกนอนกินผักอยู่กลางแปลง", q: ["s1_flat_rest", "s1_flat_slide_stop"],
          text: { s1_flat_rest: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ออกจากแปลงได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณแล้วกลิ้งกลับไปกินผักต่อ" }, s1_flat_slide_stop: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ออกจากแปลงได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณแล้วกลิ้งกลับไปกินผักต่อ" } } },
        { kind: "fight", mon: "slime", mini: true, name: "ฝูงลูกสไลม์", look: { size: 0.55, filter: "hue-rotate(-95deg) saturate(1.15)", hide: ["crown"] },
          line: "ที่เหลือหนีขึ้นไปห้อยตัวอยู่บนกิ่งไม้ข้างแปลง", q: ["s1_hang_1", "s1_hang_2_horiz", "s1_hang_2_sym"],
          text: { s1_hang_1: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ออกจากแปลงได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณแล้วกลิ้งกลับไปกินผักต่อ" }, s1_hang_2_horiz: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ออกจากแปลงได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณแล้วกลิ้งกลับไปกินผักต่อ" }, s1_hang_2_sym: { win: "อ่านแรงขาด! คุณชิงจังหวะไล่ลูกสไลม์ออกจากแปลงได้ก่อน", lose: "อ่านแรงพลาด! ลูกสไลม์กระโดดหยุ๋งใส่คุณแล้วกลิ้งกลับไปกินผักต่อ" } } }
      ] },

    { id: "d_boss_slime", topic: "flat", bg: "slime", place: "bg_farm_veg", who: "brun", icon: "👑", title: "ปราบราชาสไลม์",
      open: "ราชาสไลม์ออกมาจากบึงเองแล้ว! ถ้าเราไม่หยุดมัน ทุ่งทั้งทุ่งจะกลายเป็นแอ่งเมือก",
      win: "ราชาสไลม์ถอยกลับลงบึง ทุ่งหญ้ากลับมาสงบอีกครั้ง",
      fail: "ราชาสไลม์ไหลกลับบึงไปเอง แต่ทิ้งแอ่งเมือกไว้ทั่วทุ่ง",
      scenes: [
        { kind: "fight", mon: "slime", boss: true, line: "ราชาสไลม์ใช้มือเมือกปัดลูกสไลม์ไปมาเป็นโล่", q: ["s1_flat_push_smooth_left", "s1_flat_pull_smooth"] },
        { kind: "fight", mon: "slime", boss: true, line: "มันลากลูกสไลม์มาแขวนบนกิ่งไม้เป็นกับดัก", q: ["s1_flat_pull_right_f", "s1_hang_wall_push"] },
        { kind: "fight", mon: "slime", boss: true, line: "ราชาสไลม์โกรธจัด ทั้งเหวี่ยงลูกสไลม์มารั้งเป็นโล่และพ่นก้อนเมือกใส่ทุกคน!", q: ["s1_hang_pull_left", "s1_move_spit"],
          text: { s1_hang_pull_left: { t: "ราชาสไลม์แขวนลูกสไลม์จากกิ่งไม้ด้วยเส้นเมือกเฉียงขึ้นขวา 60° (มุม 60°) แล้วดึงรั้งไปทางซ้ายในแนวราบด้วยแรง F (180°) จนหยุดนิ่งกลางอากาศ ไม่แตะพื้น จงวาดแรงที่กระทำต่อลูกสไลม์" } } }
      ] },

    { id: "d_guild_storehouse", topic: "flat", bg: "slime", place: "bg_guild_store", who: "mew", icon: "📦", title: "จัดโกดังกิลด์",
      open: "ของในโกดังกิลด์รกไปหมดแล้วจ้ะ วันนี้ช่วยป้าขนหีบไปเข้าที่ทีนะ",
      win: "โกดังเป็นระเบียบ ป้ามิวหาของเจอทุกชิ้นในครั้งเดียว",
      fail: "ขนได้เกือบหมด เหลือหีบอีกใบที่ป้ามิวบอกว่าพรุ่งนี้ค่อยว่ากัน",
      scenes: [
        { kind: "work", ob: "chest", line: "หีบใบใหญ่ขวางประตูโกดังอยู่", q: ["s2_chest_push_const"],
          text: { s2_chest_push_const: { t: "คุณดันหีบใบใหญ่ที่ขวางประตูโกดังกิลด์ด้วยแรง F ในแนวราบไปทางขวา บนพื้นดินในโกดังที่ฝืด หีบเลื่อนไปทางขวาด้วยความเร็วคงตัว จงวาดแรงที่กระทำต่อหีบ",
            win: "อ่านแรงขาด! ดันหีบพ้นประตูโกดังได้สบาย", lose: "อ่านแรงพลาด! หีบติดธรณีประตู ต้องออกแรงดันใหม่" } } },
        { kind: "work", ob: "chest", line: "หีบอีกใบต้องลากออกไปทางหลังโกดัง", q: ["s2_flat_angled_pull"],
          text: { s2_flat_angled_pull: { t: "คุณใช้เชือกดึงหีบเก็บของของกิลด์ (มวล 10 kg) ด้วยแรง F เฉียงขึ้นขวา 37° กับแนวระดับ เพื่อลากออกไปทางหลังโกดัง หีบกำลังจะไถลไปทางขวาบนพื้นดินในโกดังที่ฝืด จงวาดแรงที่กระทำต่อหีบ",
            win: "อ่านแรงขาด! ลากหีบไปเข้าที่หลังโกดังได้เรียบร้อย", lose: "อ่านแรงพลาด! เชือกหลุดมือ หีบกระแทกชั้นวางของจนฝุ่นฟุ้ง" } } },
        { kind: "work", ob: "trunk", line: "พื้นโกดังส่วนหลังเป็นน้ำแข็งจากห้องเก็บของเย็น หีบเดินทางไถลออกไปเอง", q: ["s3_trunk_ice_slide"],
          text: { s3_trunk_ice_slide: { t: "หีบเดินทางของกิลด์ไถลไปทางขวาบนพื้นน้ำแข็งหน้าห้องเก็บของเย็นที่ลื่นสนิท ไม่มีใครดันหรือดึงมันแล้ว จงวาดแรงที่กระทำต่อหีบ" } } }
      ] },

    // new quests (2026-12-17, the same stories as the zone quests in js/data/zones.js)
    { id: "d_crate_row", topic: "multi", bg: "slime", place: "bg_farm_goo", who: "uncle_goat", icon: "📦", title: "ลังผักต่อแถว",
      open: "ฝูงสไลม์ไหลมาทางโรงเก็บผักแล้ว! ช่วยข้าดันลังผักสองใบนี้หนีเมือกที",
      win: "ลังผักทั้งสองใบถึงโรงเก็บ ลุงแพะปิดประตูกันเมือกได้ทัน",
      fail: "ลังผักไปถึงช้า ผักกาดใบนอกโดนเมือกไปนิดหน่อย",
      scenes: [
        { kind: "work", ob: "veg_crate", line: "ลังสองใบวางชิดกันบนแอ่งเมือก ดูแรงที่ลังใบหน้าได้รับ", q: ["s1_crates_b_goo"] },
        { kind: "work", ob: "veg_crate", line: "ทีนี้ดูลังใบหลังที่ลุงแพะดันอยู่", q: ["s1_crates_a_goo"] },
        { kind: "work", ob: "veg_crate", line: "พ้นแอ่งเมือกแล้ว ดันต่อบนดินแห้งไปจนถึงโรงเก็บ", q: ["s1_crates_b_dirt"] }
      ] },
    { id: "d_slime_swing", topic: "rope", bg: "slime", place: "bg_guild_side", who: "mew", icon: "🪢", title: "ชิงช้าลูกสไลม์",
      open: "ลูกสไลม์ตัวน้อยขึ้นไปเกาะชิงช้าหน้ากิลด์ แกว่งไม่ยอมลงเลยจ้ะ ช่วยดูจังหวะจับให้ป้าหน่อย",
      win: "ป้ามิวอุ้มลูกสไลม์ลงจากชิงช้าได้ แล้วปล่อยมันกลับทุ่งอย่างนุ่มนวล",
      fail: "ลูกสไลม์กระโดดลงเองแล้วกลิ้งหนีไป ป้ามิวหัวเราะ \"ช่างมันเถอะจ้ะ\"",
      scenes: [
        { kind: "work", ob: "slime_swing", line: "ลูกสไลม์แกว่งผ่านจุดต่ำสุดหน้ากิลด์", q: ["s1_swing_low"] },
        { kind: "work", ob: "slime_swing", line: "มันแกว่งขึ้นไปทางซ้าย เชือกเริ่มเอียง", q: ["s1_swing_30"] },
        { kind: "work", ob: "slime_swing", line: "ถึงจุดสูงสุดแล้ว! นี่แหละจังหวะจับ", q: ["s1_swing_top_37"] }
      ] },
    // ------------------------------------------------------------ ป่าสนยามอัสดง (goblin)
    { id: "d_squirrel_lift", topic: "rope", bg: "goblin", place: "bg_tree_village", who: "squirrel_chief", icon: "🐿️", title: "ซ่อมลิฟต์หมู่บ้านกระรอก",
      open: "ก๊อบลินตัดเชือกลิฟต์ของหมู่บ้านเรา ชาวบ้านลงจากต้นไม้ไม่ได้เลย ช่วยพวกเราด้วย",
      win: "ลิฟต์ลังผักขึ้นลงได้อีกครั้ง ลูกกระรอกกระโดดโลดเต้นรอบตัวคุณ",
      fail: "ลิฟต์ใช้ได้แต่ยังโคลงเคลง ชาวบ้านกระรอกค่อย ๆ ปีนลงมาเอง",
      scenes: [
        { kind: "work", ob: "veg_crate", line: "ต่อเชือกลิฟต์ลังผักกลับเข้าที่", q: ["s2_crate_2rope_45"],
          text: { s2_crate_2rope_45: { lose: "อ่านแรงเชือกพลาด! ลังผักแกว่งไปมา ชาวบ้านกระรอกยังลงมาไม่ได้" } } },
        { kind: "work", ob: "cage_wood", line: "ข้างลิฟต์มีกรงที่ก๊อบลินขังลูกกระรอกไว้", q: ["s2_cage_2rope_60_30"],
          text: { s2_cage_2rope_60_30: { t: "กรงไม้ขังลูกกระรอกห้อยนิ่งอยู่ข้างลิฟต์ของหมู่บ้านกระรอก เชือก 1 เฉียงขึ้นขวา 60° และเชือก 2 เฉียงขึ้นซ้าย 30° จากแนวราบ จงวาดแรงที่กระทำต่อกรง" } } }
      ] },

    { id: "d_stolen_goods", topic: "rope", bg: "goblin", place: "bg_forest_branch", who: "cheche", icon: "🎒", title: "ทวงของที่ก๊อบลินขโมย",
      open: "ก๊อบลินฉกกระสอบเสบียงกับหีบของข้าไป! เอาคืนมาได้ ข้ามีของตอบแทน",
      win: "ของของเชเชกลับมาครบ เชเชนับแล้วนับอีกด้วยรอยยิ้ม",
      fail: "ได้ของคืนมาบางส่วน เชเชถอนหายใจแต่ก็ยังขอบคุณ",
      scenes: [
        { kind: "work", ob: "sack", line: "กระสอบเสบียงถูกแขวนไว้บนกิ่งสน", q: ["s2_sack_branch"],
          text: { s2_sack_branch: { win: "อ่านแรงขาด! ปลดกระสอบเสบียงลงมาคืนเชเชได้เรียบร้อย", lose: "อ่านแรงพลาด! เชือกกระตุก กระสอบเสบียงแกว่งมาชนคุณจนเซ" } } },
        { kind: "work", ob: "chest", line: "หีบของเชเชซ่อนอยู่หลังพุ่มไม้ ต้องเอาออกมา", q: ["s2_chest_push_const"],
          text: { s2_chest_push_const: { t: "คุณดันหีบของเชเชที่ก๊อบลินซ่อนไว้หลังพุ่มไม้ด้วยแรง F ในแนวราบไปทางขวา บนพื้นดินป่าที่ฝืด หีบเลื่อนไปทางขวาด้วยความเร็วคงตัว จงวาดแรงที่กระทำต่อหีบ",
            win: "อ่านแรงขาด! ดันหีบของเชเชออกมาได้สบาย", lose: "อ่านแรงพลาด! หีบติดรากไม้ ดันไม่ออกต้องตั้งหลักใหม่" } } },
        { kind: "work", place: "bg_slope_gob_wood_37", ob: "veg_cart", line: "ขนของขึ้นรถเข็นขากลับ แต่ก๊อบลินราดน้ำมันบนทางลาดดักไว้", q: ["s2_cart_ramp_oil_rope"],
          text: { s2_cart_ramp_oil_rope: { t: "ก๊อบลินราดน้ำมันบนทางลาดไม้ 37° จนลื่น (เอียงสูงขึ้นทางขวา) คุณใช้เชือกขนานทางลาดรั้งรถเข็นเสบียงของเชเชไว้ให้นิ่ง จงวาดแรงที่กระทำต่อรถเข็น" } } }
      ] },

    { id: "d_goblin_scout", topic: "incline", bg: "goblin", who: "mew", icon: "👺", title: "ไล่ก๊อบลินสอดแนม",
      open: "ก๊อบลินสอดแนมวางกับดักไว้ตามทางเต็มไปหมดจ้ะ ระวังตัวด้วยนะ",
      win: "ก๊อบลินสอดแนมวิ่งหนีกลับรัง ทิ้งกับดักไว้ให้คุณรื้อ",
      fail: "ก๊อบลินสอดแนมปีนหนีขึ้นยอดไม้ กับดักบางอันยังอยู่",
      scenes: [
        { kind: "work", place: "bg_slope_gob_hill_30", ob: "wooden_beam", line: "คานไม้กับดักวางอยู่บนเนินข้างทาง", q: ["s2_beam_rest_rough"] },
        { kind: "fight", mon: "goblin", mini: true, name: "ก๊อบลินสอดแนม", look: { size: 0.62, filter: "hue-rotate(35deg) saturate(.9)" },
          line: "ก๊อบลินสอดแนมโผล่มาพร้อมหีบที่ขโมยมา แถมผูกหินบนทางลาดเตรียมปล่อยใส่คุณ!", q: ["s2_flat_angled_pull", "s2_inc_30_smooth_rope"],
          text: { s2_flat_angled_pull: { t: "ก๊อบลินสอดแนมใช้เชือกดึงหีบสมบัติที่ขโมยมา (มวล 10 kg) ด้วยแรง F เฉียงขึ้นขวา 37° กับแนวระดับ หีบกำลังจะไถลไปทางขวาบนพื้นดินป่าที่ฝืด จงวาดแรงที่กระทำต่อหีบเพื่อหยุดมัน!",
            win: "สกัดก๊อบลินสอดแนมทันควัน! แย่งหีบสมบัติคืนมาได้สำเร็จ", lose: "ก๊อบลินสอดแนมลากหีบหนีไปพร้อมหันมาแลบลิ้นเยาะเย้ย!" },
            s2_inc_30_smooth_rope: { t: "ก๊อบลินสอดแนมผูกหินกลมมวล 6 kg ไว้บนทางลาด 30° ที่ราดน้ำมันจนลื่น (เอียงสูงขึ้นทางขวา) ด้วยเชือกขนานทางลาด พร้อมตัดเชือกปล่อยหินใส่คุณ!",
            win: "อ่านทิศ N กับทางลาดออก! กระโดดหลบหินกลิ้งแล้วตีสวนก๊อบลินสอดแนม" } } }
      ] },

    { id: "d_boss_goblin", topic: "incline", bg: "goblin", who: "brun", icon: "🗡️", title: "บุกรังราชาก๊อบลิน",
      open: "ราชาก๊อบลินขังชาวบ้านไว้ในรังกลางป่าสน วันนี้เราจะบุกเข้าไปช่วยพวกเขา",
      win: "ราชาก๊อบลินหนีหัวซุกหัวซุน ชาวบ้านทุกคนได้ออกจากกรง",
      fail: "ราชาก๊อบลินหนีไปได้ แต่ทิ้งกรงชาวบ้านไว้ให้ปลดทีละกรง",
      scenes: [
        { kind: "fight", mon: "goblin", boss: true, line: "ราชาก๊อบลินแขวนกรงชาวบ้านไว้เหนือหลุมกับดัก พร้อมตั้งลูกตุ้มหนามขวางไว้!", q: ["s2_rope_vert_wall", "s2_inc_45_rope_15"],
          text: { s2_inc_45_rope_15: { t: "ลูกตุ้มหนามหนัก 20 N อยู่บนแผ่นไม้ราดน้ำมันเอียง 45° (ลื่นมาก เอียงสูงขึ้นทางขวา) ราชาก๊อบลินรั้งไว้ด้วยเชือกที่ผูกไปยังยอดทางลาด ทำมุม 15° กับผิวทางลาด",
            win: "คำนวณมุม 60° เป๊ะ! ปัดลูกตุ้มหนามกระเด็นกลับใส่ราชาก๊อบลิน" } } },
        { kind: "fight", mon: "goblin", boss: true, line: "ราชาก๊อบลินถอยขึ้นไปบนทางลาดด้านในรัง แล้วเตรียมปล่อยหินกลมลงมา!", q: ["s2_inc_30_smooth_rope"],
          text: { s2_inc_30_smooth_rope: { t: "ราชาก๊อบลินผูกหินกลมมวล 6 kg ไว้บนทางลาด 30° ที่ราดน้ำมันจนลื่น (เอียงสูงขึ้นทางขวา) ด้วยเชือกขนานทางลาด พร้อมตัดเชือกปล่อยหินใส่คุณ!",
            win: "อ่านทิศ N กับทางลาดออก! กระโดดหลบหินกลิ้งแล้วตีสวนราชาก๊อบลิน" } } }
      ] },

    // new quests (2026-12-17, the same stories as the zone quests in js/data/zones.js)
    { id: "d_pulley_lift", topic: "rope", bg: "goblin", place: "bg_tree_village", who: "squirrel_chief", icon: "🛗", title: "ลิฟต์รอกของหมู่บ้านกระรอก",
      open: "เราสร้างลิฟต์ใหม่เป็นรอกแล้ว ลังผลไม้ข้างหนึ่ง กระสอบทรายอีกข้าง ช่วยดูทีว่ามันทำงานยังไง",
      win: "ลิฟต์รอกขนผลไม้ขึ้นยอดไม้ได้ทั้งวัน ชาวกระรอกปรบมือกันใหญ่",
      fail: "ลิฟต์ยังกระตุกอยู่บ้าง แต่ชาวกระรอกบอกว่าจะค่อย ๆ ปรับกันเอง",
      scenes: [
        { kind: "work", ob: "fruit_crate", line: "ลองลิฟต์ครั้งแรก: ลังผลไม้กับกระสอบทรายหนักเท่ากัน", q: ["s2_pulley_crate_rest"] },
        { kind: "work", ob: "fruit_crate", line: "หัวหน้ากระรอกเปลี่ยนกระสอบทรายใบที่หนักกว่า", q: ["s2_pulley_crate_up"] },
        { kind: "work", ob: "fruit_crate", line: "ลังใบใหญ่บนชานไม้ หนักเกินกว่ากระสอบจะยกไหว", q: ["s2_pulley_crate_floor"] }
      ] },
    { id: "d_vine_sack", topic: "rope", bg: "goblin", place: "bg_forest_branch", who: "cheche", icon: "🌿", title: "กระสอบบนเถาวัลย์",
      open: "ก๊อบลินผูกกระสอบของข้ากับเถาวัลย์แล้วเหวี่ยงไปมาเหนือลำธาร! ช่วยคว้ามันกลับมาที",
      win: "กระสอบกลับถึงมือเชเช ของข้างในครบทุกชิ้น",
      fail: "ได้กระสอบคืนมา แต่ของบางชิ้นหล่นลงลำธารไปแล้ว",
      scenes: [
        { kind: "work", ob: "sack", line: "กระสอบแกว่งผ่านจุดต่ำสุดเหนือลำธาร", q: ["s2_vine_sack_low"] },
        { kind: "work", ob: "sack", line: "กระสอบแกว่งต่อไปทางขวา เถาวัลย์เอียงมากขึ้น", q: ["s2_vine_sack_45"] },
        { kind: "work", ob: "sack", line: "เอาไม้ยาวดันกระสอบเข้าหาฝั่ง", q: ["s2_vine_sack_pushed"] }
      ] },
    // ------------------------------------------------------------ เทือกเขาหิมะ (fenrir)
    { id: "d_supply_sled", topic: "incline", bg: "fenrir", place: "bg_snow_path", who: "cheche", icon: "🛷", title: "ส่งเสบียงขึ้นเขา",
      open: "เลื่อนเสบียงเลื่อนนี้ต้องถึงจุดพักบนเขาก่อนพายุมา ข้าจ่ายงามแน่ ช่วยลากขึ้นไปที",
      win: "เลื่อนเสบียงถึงจุดพักทันก่อนพายุ ไฟในกองไฟลุกโชน",
      fail: "เลื่อนไปถึงช้าไปหน่อย เสบียงบางส่วนเปียกหิมะ",
      scenes: [
        { kind: "work", ob: "sled", line: "ลากเลื่อนออกจากหมู่บ้านข้ามลานหิมะ", q: ["s3_sled_snow_pull_30"] },
        { kind: "work", place: "bg_slope_ice_30", ob: "sled", line: "ถึงลาดน้ำแข็ง ต้องพักเลื่อนไว้ก่อนให้เพื่อนตามมาทัน", q: ["s3_sled_ice_rope"] }
      ] },

    { id: "d_silver_trail", topic: "flat", bg: "fenrir", who: "mew", icon: "🏮", title: "ตามรอยปาร์ตี้ดาบเงิน",
      open: "ป้าเป็นห่วงปาร์ตี้ดาบเงินจ้ะ ตามรอยพวกเขาขึ้นไป ถ้าเจอของตกหล่นก็เก็บมาด้วยนะ",
      win: "เจอหีบเดินทางของปาร์ตี้ดาบเงิน และแขวนตะเกียงนำทางไว้ตลอดทาง",
      fail: "ตามรอยได้บางส่วน หิมะกลบรอยเท้าไปเกือบหมด",
      scenes: [
        { place: "bg_ice_lake", kind: "work", ob: "trunk", line: "หีบเดินทางของปาร์ตี้ดาบเงินกำลังไถลอยู่บนทะเลสาบน้ำแข็ง", q: ["s3_trunk_ice_slide"] },
        { kind: "work", place: "bg_slope_moss_37", ob: "trunk", line: "อีกใบค้างอยู่บนลาดหินมีมอส", q: ["s3_trunk_rough_rest"],
          text: { s3_trunk_rough_rest: { win: "อ่านแรงออก! เก็บหีบของปาร์ตี้ดาบเงินขึ้นมาได้อย่างปลอดภัย" } } },
        { kind: "work", ob: "lantern", line: "แขวนตะเกียงไว้ให้คนที่ตามมาเห็นทาง", q: ["s3_lantern_hang"],
          text: { s3_lantern_hang: { win: "จุดตะเกียงนำทางได้! แสงไฟส่องทางขึ้นเขาให้คนที่ตามมาเห็นชัด" } } }
      ] },

    { id: "d_snow_wolves", topic: "incline", bg: "fenrir", place: "bg_ice_lake", who: "brun", icon: "🐺", title: "ฝูงหมาป่าหิมะ",
      open: "ฝูงหมาป่าหิมะลงมาป่วนแถวเลื่อนเสบียงริมทะเลสาบน้ำแข็ง มันดูหวาดกลัวพอ ๆ กับดุร้าย ไล่มันไปแต่อย่าทำร้ายเกินจำเป็น",
      win: "ฝูงหมาป่าหิมะถอยหนีขึ้นเขา เหมือนกำลังหนีอะไรบางอย่าง",
      fail: "หมาป่าหิมะวิ่งหนีกระเจิงไปเอง ทิ้งรอยเท้าขึ้นไปทางยอดเขา",
      scenes: [
        { kind: "work", place: "bg_slope_ice_37", ob: "stone_block", line: "หมาป่าเตะก้อนหินลงมาจากลาดน้ำแข็ง", q: ["s3_block_ice_slide_down"],
          text: { s3_block_ice_slide_down: { win: "อ่านแรงขาด! กระโดดหลบหินที่ไถลลงมาได้ทัน" } } },
        { kind: "fight", mon: "fenrir", mini: true, name: "ฝูงหมาป่าหิมะ", look: { size: 0.58, filter: "saturate(.25) brightness(1.2)" },
          line: "หมาป่าตัวจ่าฝูงพุ่งเข้าหาเลื่อนเสบียง", q: ["s3_sled_wolf_push_ice"],
          text: { s3_sled_wolf_push_ice: { win: "อ่านแรงขาด! คว้าเชือกเลื่อนไว้ทันแล้วไล่ต้อนจ่าฝูงหมาป่าถอยไป", lose: "อ่านแรงพลาด! เลื่อนไถลไปไกล จ่าฝูงหมาป่ากระโจนขู่ใส่คุณ" } } }
      ] },

    { id: "d_ice_balls", topic: "multi", bg: "fenrir", who: "silver_owl", icon: "🧊", title: "เคลียร์ลูกบอลน้ำแข็งบนทางขึ้นเขา",
      open: "ลูกบอลน้ำแข็งที่เฟนริลพ่นไว้ค้างอยู่เต็มทางขึ้นเขา ช่วยข้าดูทีว่าก้อนไหนกดก้อนไหนอยู่ ก่อนจะเปิดทาง",
      win: "ทางขึ้นเขาโล่ง นักเวทดาบเงินจดบันทึกการค้ำกันของน้ำแข็งไว้ทั้งเล่ม",
      fail: "เปิดทางได้บางช่วง ที่เหลือต้องเดินอ้อมกองน้ำแข็ง",
      scenes: [
        { kind: "work", place: "bg_slope_ice_30", ob: "boulder", line: "กองแรก: ลูกบอลน้ำแข็งสองลูกพิงผนังหิน", q: ["s3_ws_30_vert"],
          text: { s3_ws_30_vert: { t: "ลูกบอลน้ำแข็ง A (2 kg) และ B (3 kg) ที่เฟนริลพ่นทิ้งไว้ ค้างอยู่บนลาดน้ำแข็ง 30° (ลื่นทุกจุด) B พิงผนังหินที่ตั้งตรงตามแนวดิ่งและแตะ A เลือกมุมมองด้านบนเพื่อวาดแรงของ A และ B ก่อนลงมือเปิดทาง",
            win: "มองแรงสัมผัส P ทะลุ! เคาะจุดเชื่อมจนลูกบอลน้ำแข็งแตกเปิดทาง", lose: "เคาะผิดจุด! ลูกบอลน้ำแข็งพังครืนลงมาขวางทางยิ่งกว่าเดิม" } } },
        { kind: "work", place: "bg_slope_ice_30", ob: "boulder", line: "กองที่สอง: ผนังน้ำแข็งที่เฟนริลเสกขึ้น", q: ["s3_ws_30_perp"],
          text: { s3_ws_30_perp: { t: "ลูกบอลน้ำแข็ง A และ B มวล 3 kg เท่ากัน ค้างบนลาดน้ำแข็ง 30° (ลื่นทุกจุด) B พิงกำแพงน้ำแข็งที่เฟนริลเสกทิ้งไว้ตั้งฉากกับผิวลาด และแตะ A จงวิเคราะห์แรงเพื่อเปิดทาง",
            win: "จับทางแรงกำแพง R ที่มุม 30° ได้เป๊ะ! ทลายกำแพงน้ำแข็งเปิดทางต่อ", lose: "พลาดจังหวะ! เศษน้ำแข็งถล่มลงมาปิดทาง นักเวทดาบเงินต้องช่วยกันรื้อใหม่" } } },
        { kind: "work", place: "bg_slope_ice_37", ob: "boulder", line: "กองสุดท้าย: ก้อนหิมะยักษ์สองก้อนค้างอยู่บนลาด", q: ["s3_ws_37_sw"],
          text: { s3_ws_37_sw: { t: "ก้อนหิมะยักษ์ A (ล่าง ชิดผนัง) และ B (บน) มวล 10 kg เท่ากัน ค้างบนลาดน้ำแข็ง 37° (ลื่นทุกจุด) ผนังตั้งตรงตามแนวดิ่ง ขวางทางขึ้นเขาช่วงสุดท้าย จงวาดแรงของ A และ B",
            win: "หาจุดสมดุลของก้อนล่าง A เจอ! เคลียร์ก้อนหิมะยักษ์พ้นทางขึ้นเขาได้สำเร็จ", lose: "ตูม! ก้อนหิมะยักษ์กลิ้งถล่มลงมา จนต้องรีบกระโดดหลบกันจ้าละหวั่น" } } }
      ] },

    { id: "d_boss_fenrir", topic: "multi", bg: "fenrir", place: "bg_ice_lake", who: "brun", icon: "❄️", title: "เผชิญหน้าหมาป่าเฟนริล",
      open: "เฟนริลขวางทางขึ้นยอดเขาอยู่ มันไม่ได้อยากสู้หรอก มันกำลังหนีอะไรบางอย่าง แต่เราต้องผ่านไปให้ได้",
      win: "เฟนริลยอมถอยให้ แล้วเหลียวมองไปทางเหนืออย่างหวาดกลัว",
      fail: "เฟนริลกระโจนหนีไปเอง ทิ้งพายุหิมะไว้ข้างหลัง",
      scenes: [
        { kind: "fight", mon: "fenrir", boss: true, line: "เฟนริลพ่นลูกบอลน้ำแข็งกองขวางทาง", q: ["s3_ws_30_vert", "s3_ws_30_perp"] },
        { kind: "fight", mon: "fenrir", boss: true, line: "แรงหิมะถล่มทำให้เพื่อนร่วมทางบาดเจ็บ แถมเฟนริลยังเตรียมซัดหิมะซ้ำ!", q: ["s3_ws_37_sw", "s3_inc_37_pull_up_f"] }
      ] },

    { id: "d_mountain_lanterns", topic: "rope", bg: "fenrir", who: "cheche", icon: "🏮", title: "แขวนของตามทางเขา",
      open: "ข้าจะเปิดจุดพักขายของบนเขา ช่วยข้าแขวนตะเกียง กระสอบ กับป้ายร้านให้ทีสิ",
      win: "จุดพักของเชเชสว่างไสว นักเดินทางแวะซื้อของกันไม่ขาดสาย",
      fail: "แขวนได้ไม่ครบ แต่เชเชบอกว่าแค่นี้ก็ขายได้แล้ว",
      scenes: [
        { kind: "work", ob: "lantern", line: "ตะเกียงดวงแรกแขวนใต้ชะง่อนหิน", q: ["s3_lantern_hang"],
          text: { s3_lantern_hang: { t: "ตะเกียงของจุดพักเชเชแขวนนิ่งอยู่ใต้ชะง่อนหินด้วยเชือกเส้นเดียวในแนวดิ่ง ท่ามกลางหิมะ จงวาดแรงที่กระทำต่อตะเกียง",
            win: "จุดตะเกียงได้! แสงไฟส่องให้นักเดินทางเห็นจุดพักแต่ไกล", lose: "อ่านแรงพลาด! ตะเกียงแกว่งจนไฟดับ จุดพักมืดสนิท" } } },
        { kind: "work", ob: "sack", line: "กระสอบเสบียงต้องแขวนให้พ้นมือหมาป่า", q: ["s2_sack_branch"],
          text: { s2_sack_branch: { t: "คุณแขวนกระสอบเสบียงของเชเชไว้กับกิ่งสนให้พ้นมือหมาป่า ด้วยเชือกเส้นเดียวในแนวดิ่ง กระสอบห้อยนิ่ง จงวาดแรงที่กระทำต่อกระสอบ",
            win: "อ่านแรงขาด! กระสอบเสบียงห้อยสูงพ้นมือหมาป่า", lose: "อ่านแรงพลาด! กระสอบหล่นตุ้บ หมาป่าวิ่งมาดมทันที" } } },
        { kind: "work", ob: "shop_sign", line: "ป้ายร้านของเชเชต้องเห็นได้แต่ไกล", q: ["s1_sign_2rope_sym"],
          text: { s1_sign_2rope_sym: { t: "เชเชแขวนป้ายร้านของจุดพักด้วยเชือก 2 เส้น เส้นหนึ่งเฉียงขึ้นขวา 60° อีกเส้นเฉียงขึ้นซ้าย 60° จากแนวราบ ป้ายห้อยนิ่ง จงวาดแรงที่กระทำต่อป้าย",
            win: "อ่านแรงขาด! ป้ายร้านของเชเชห้อยตรง เห็นได้แต่ไกล", lose: "อ่านแรงคลาดเคลื่อน! ป้ายเอียงกระเท่เร่ เชเชกุมขมับ" } } }
      ] },

    // new quests (2026-12-17, the same stories as the zone quests in js/data/zones.js)
    { id: "d_cliff_pulley", topic: "multi", bg: "fenrir", place: "bg_snow_path", who: "cheche", icon: "🧗", title: "ส่งลังเสบียงลงหุบ",
      open: "หมู่บ้านในหุบข้างล่างขาดเสบียง ข้าผูกลังเข้ากับเลื่อนแล้วพาดเชือกผ่านรอกที่ขอบผา ช่วยข้าหย่อนลงไปที",
      win: "ลังเสบียงลงถึงหมู่บ้านในหุบครบทุกใบ",
      fail: "ลังเสบียงลงถึงหุบ แต่ใบหนึ่งกระแทกหินจนบุบ",
      scenes: [
        { kind: "work", ob: "sled", line: "เลื่อนจอดบนหิมะฝืดใกล้ขอบผา ลังห้อยอยู่ในหุบ", q: ["s3_cliff_sled_rest"] },
        { kind: "work", ob: "sled", line: "เลื่อนอีกคันจอดบนลานน้ำแข็ง", q: ["s3_cliff_sled_ice"] },
        { kind: "work", ob: "sled", line: "รั้งเชือกอีกเส้นไว้ก่อนเลื่อนจะไถลตกผา", q: ["s3_cliff_sled_held"] }
      ] },
    { id: "d_sled_train", topic: "multi", bg: "fenrir", place: "bg_ice_lake", who: "brun", icon: "🛷", title: "ลากเลื่อนพาดาบเงินลงเขา",
      open: "ปาร์ตี้ดาบเงินบาดเจ็บเดินไม่ไหว ผูกเลื่อนสองคันต่อกันแล้วลากพวกเขาลงเขา ระวังลานน้ำแข็งด้วย",
      win: "ปาร์ตี้ดาบเงินถึงที่พักตีนเขาอย่างปลอดภัย",
      fail: "ถึงที่พักช้าไปหน่อย แต่ปาร์ตี้ดาบเงินยังปลอดภัยดี",
      scenes: [
        { kind: "work", ob: "sled", line: "ลากเลื่อนสองคันข้ามลานน้ำแข็ง ดูเลื่อนคันหลัง", q: ["s3_sled_train_back_ice"] },
        { kind: "work", ob: "sled", line: "ทีนี้ดูเลื่อนคันหน้าที่คุณลากอยู่", q: ["s3_sled_train_front_ice"] },
        { kind: "work", ob: "sled", line: "พ้นลานน้ำแข็ง เข้าทางหิมะฝืด", q: ["s3_sled_train_back_snow"] }
      ] },
    // ------------------------------------------------------------ ป้อมออร์ค (orc)
    { id: "d_mine_cart", topic: "decompose", bg: "orc", place: "bg_mine_rails", who: "cheche", icon: "⛏️", title: "หยุดรถเหมืองขนอาวุธ",
      open: "รถเหมืองของออร์คขนอาวุธเข้าป้อมทุกคืน ข้ารู้ทางลัดไปดัก ไปด้วยกันไหม",
      win: "รถเหมืองขนอาวุธพังขวางราง ออร์คส่งอาวุธเข้าป้อมไม่ได้แล้ว",
      fail: "หยุดได้แค่บางคัน อาวุธบางส่วนยังหลุดเข้าป้อมไป",
      scenes: [
        { kind: "work", ob: "mine_cart", line: "ดันรถเหมืองคันแรกออกนอกราง", q: ["s4_dec_cart_push_down_30"],
          text: { s4_dec_cart_push_down_30: { win: "แตกแรงเป๊ะ! ดันรถเหมืองขนอาวุธตกรางพังขวางทางได้สำเร็จ", lose: "แตกแรงพลาด! รถเหมืองติดราง ต้องรีบดันออกก่อนคันต่อไปจะมา" } } },
        { kind: "work", ob: "wooden_beam", line: "ลากคานไม้มาขวางรางไว้กันคันต่อไป", q: ["s4_dec_beam_steel_pull_53"],
          text: { s4_dec_beam_steel_pull_53: { t: "คุณใช้เชือกลากคานไม้ไปทางขวาบนพื้นเหล็กขัดมันที่ลื่นสนิทข้างรางรถเหมือง เชือกดึงเฉียงขึ้นขวา 53° กับแนวราบ จงวางแรงและองค์ประกอบ cos/sin ให้ถูกทิศ",
            win: "แตกแรงขาด! ลากคานมาขวางรางรถเหมืองได้ทัน", lose: "แตกแรงพลาด! คานไถลขวางผิดมุม ต้องจัดแนวใหม่" } } }
      ] },

    { id: "d_fort_traps", topic: "decompose", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "🔔", title: "ปลดกับดักในป้อม",
      open: "ในป้อมมีระฆังเตือนภัยกับลูกตุ้มกับดักเต็มไปหมด ปลดมันก่อน แล้วพวกเราจะบุกได้",
      win: "ระฆังเงียบ ลูกตุ้มถูกรั้งไว้ ทางในป้อมเปิดโล่ง",
      fail: "ปลดกับดักได้ไม่หมด ต้องเดินอ้อมกันวุ่นวาย",
      scenes: [
        { kind: "work", ob: "bell", line: "ระฆังเตือนภัยแขวนอยู่เหนือประตูป้อม", q: ["s4_dec_bell_chain_53_37"] },
        { kind: "work", ob: "spiked_ball", line: "ลูกตุ้มหนามถูกรั้งไว้ข้างกำแพง", q: ["s4_dec_spiked_wall_45"],
          text: { s4_dec_spiked_wall_45: { win: "แตกแรงได้ครบ! ปลดสลักรั้งลูกตุ้มหนามลงวางนิ่งอย่างปลอดภัย ไม่ส่งเสียงดัง" } } },
        { kind: "work", place: "bg_slope_fort_30", ob: "anvil", line: "ทั่งตีเหล็กวางขวางทางลาดขึ้นหอคอย", q: ["s4_dec_anvil_inc_30"] }
      ] },

    { id: "d_orc_guard", topic: "decompose", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "👹", title: "ทหารยามออร์ค",
      open: "ทหารยามออร์คเฝ้าลานเครื่องยิงหินอยู่ ผ่านพวกมันไปให้ได้ก่อนมืด!",
      win: "ทหารยามออร์คล้มลง ประตูห้องจอมทัพแง้มออก",
      fail: "ทหารยามออร์ควิ่งเข้าไปรายงาน แต่ทิ้งลานไว้ไม่มีคนเฝ้า",
      scenes: [
        { kind: "fight", mon: "orc", mini: true, name: "ทหารยามออร์ค", look: { size: 0.62, filter: "hue-rotate(60deg) saturate(.8)" },
          line: "ทหารยามลากหินกระสุนมาเตรียมยิง", q: ["s4_dec_pull_37"],
          text: { s4_dec_pull_37: { t: "ทหารยามออร์คใช้โซ่ลากหินกระสุนของเครื่องยิงหินด้วยแรง F เฉียงขึ้นขวา 37° กับแนวระดับ ให้ไถลไปทางขวาด้วยความเร็วคงตัวบนลานกรวดฝืด จงลากแรงและองค์ประกอบ cos/sin วางให้ถูกทิศ" } } },
        { kind: "fight", mon: "orc", mini: true, name: "ทหารยามออร์ค", look: { size: 0.62, filter: "hue-rotate(60deg) saturate(.8)" },
          line: "อีกตัวแกว่งลูกตุ้มเหล็กยักษ์ขู่", q: ["s4_dec_rope_60_30"],
          text: { s4_dec_rope_60_30: { win: "แตกแรงโซ่ทั้งสองเส้นแม่นยำ! เบี่ยงลูกตุ้มเหล็กกลับไปชนทหารยามออร์ค" } } }
      ] },

    { id: "d_siege_yard", topic: "multi", bg: "orc", who: "silver_fox", icon: "🪵", title: "ป่วนลานเตรียมศึกของออร์ค",
      open: "ออร์คกำลังเตรียมลูกปืนใหญ่กับซุงกระทุ้งประตู แอบเข้าไปดูว่ามันซ้อนกันยังไง แล้วทำให้ใช้การไม่ได้",
      win: "กองกระสุนกับซุงพังระเนระนาด ออร์คต้องเริ่มเตรียมศึกใหม่หมด",
      fail: "ป่วนได้บางกอง ออร์คเริ่มรู้ตัวต้องรีบถอยออกมา",
      scenes: [
        { kind: "work", ob: "iron_ball", line: "ลังลูกปืนใหญ่ที่ออร์คเพิ่งบรรจุ", q: ["s4_b2_spheres"],
          text: { s4_b2_spheres: { t: "ออร์คจัดเรียงลูกปืนใหญ่ 2 ลูก (มวล 1 kg เท่ากัน รัศมี 2.5 cm) ไว้ในลังกระสุนกว้าง 8 cm ผนังลื่น (ลูก A ล่างชิดซ้าย ลูก B บนชิดขวาพิง A) จงมองแรงของแต่ละลูกให้ออกก่อนพังลัง!",
            win: "จับมุมสัมผัส 53° ได้แม่น! สะกิดลังกระสุนจนลูกปืนใหญ่พังกระจาย ออร์คต้องเก็บใหม่หมด", lose: "พลาดจังหวะ! ลังลูกปืนใหญ่หนักเกินไป ขยับไม่ออก" } } },
        { kind: "work", ob: "wooden_beam", line: "กองซุงกระทุ้งประตูที่มัดไว้บนพื้นเหล็ก", q: ["s4_b3_cyl_rope"],
          text: { s4_b3_cyl_rope: { t: "กองช่างออร์คซ้อนท่อนซุงเครื่องกระทุ้งประตู 3 ท่อน (มวล 4 kg เท่ากัน รัศมี 10 cm) บนพื้นเหล็กลื่น มัดท่อนล่างสองท่อนด้วยเชือกยาว 32 cm (A อยู่บน B อยู่ล่างซ้าย) จงวิเคราะห์แรงก่อนตัดเชือกป่วน!",
            win: "เจอแรงตึง T ที่ท่อนล่าง! ตัดเชือกรั้งจนกองซุงกลิ้งกระจายทั่วลาน", lose: "โครม! ตัดผิดจังหวะ กองซุงกลิ้งเฉียดเท้าต้องรีบหลบ" } } },
        { kind: "work", ob: "iron_ball", line: "รางเหล็กที่ซ้อนถังดินปืนไว้", q: ["s4_b3_cyl_box"],
          text: { s4_b3_cyl_box: { t: "ออร์คซ้อนถังดินปืน 3 ถังในรางเหล็กลื่น (มวล 3 kg เท่ากัน รัศมี 0.5 m ศูนย์กลางถังล่างห่างกัน 1.6 m; A อยู่บน B อยู่ล่างซ้าย) เพื่อเตรียมใช้งาน จงวิเคราะห์แรงของแต่ละถังก่อนสะกิดพัง!",
            win: "อ่านแรง P ระหว่างถังเป๊ะ! สะกิดรางจนถังดินปืนกลิ้งกระจัดกระจายใช้การไม่ได้", lose: "พลาด! ถังดินปืนขยับนิดเดียวแล้วค้างอยู่ที่เดิม ออร์คเดินตรวจผ่านมาพอดี" } } }
      ] },

    { id: "d_boss_orc", topic: "multi", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "⚔️", title: "ดวลจอมทัพออร์ค",
      open: "จอมทัพออร์คอยู่ในลานศึกแล้ว มันคือคนที่ขโมยไข่มังกรไป วันนี้เราจะหยุดมัน",
      win: "จอมทัพออร์คล้มลง และยอมบอกว่าไข่มังกรอยู่ที่ไหน",
      fail: "จอมทัพออร์คหนีลงทางลับ ทิ้งร่องรอยไปทางภูเขาไฟ",
      scenes: [
        { kind: "fight", mon: "orc", boss: true, line: "จอมทัพออร์คสั่งบรรจุลูกปืนใหญ่และเตรียมซุงกระทุ้งประตูเข้าใส่เต็มกำลัง", q: ["s4_b2_spheres", "s4_b3_cyl_rope"],
          text: { s4_b3_cyl_rope: { win: "เจอแรงตึง T ที่ท่อนล่าง! ตัดเชือกรั้งจนกองซุงกลิ้งทับจอมทัพออร์คเอง" } } },
        { kind: "fight", mon: "orc", boss: true, line: "มันลากถังดินปืนกับลูกตุ้มเหล็กออกมาเอง", q: ["s4_b3_cyl_box", "s4_dec_rope_60_30"],
          text: { s4_b3_cyl_box: { t: "จอมทัพออร์คซ้อนถังดินปืน 3 ถังในรางเหล็กลื่น (มวล 3 kg เท่ากัน รัศมี 0.5 m ศูนย์กลางถังล่างห่างกัน 1.6 m; A อยู่บน B อยู่ล่างซ้าย) เตรียมจุดระเบิดใส่คุณกลางลานศึก!",
            win: "อ่านแรง P ระหว่างถังเป๊ะ! สะกิดถังระเบิดกระแทกใส่จอมทัพออร์คเต็มแรง" },
            s4_dec_rope_60_30: { t: "ลูกตุ้มเหล็กยักษ์ของจอมทัพออร์คแขวนนิ่งด้วยโซ่ T₁ (เฉียงขึ้นขวา 60° กับแนวราบ) และโซ่ T₂ (เฉียงขึ้นซ้าย 30° กับแนวราบ) เตรียมปล่อยลงมาทุบคุณ จงลากองค์ประกอบ cos/sin เข้าสู่แกน X-Y",
            win: "แตกแรงโซ่ทั้งสองเส้นแม่นยำ! เบี่ยงลูกตุ้มเหล็กกลับไปกระแทกจอมทัพออร์ค" } } }
      ] },

    // new quests (2026-12-17, the same stories as the zone quests in js/data/zones.js)
    { id: "d_lift_cage", topic: "multi", bg: "orc", place: "bg_fort_hall", who: "brun", icon: "⛓️", title: "แอบขึ้นลิฟต์ขนอาวุธ",
      open: "ลิฟต์กรงเหล็กของออร์คพาของขึ้นไปในป้อม ซ่อนตัวข้างถังเสบียงแล้วขึ้นไปกับมัน",
      win: "ลิฟต์พาคุณเข้าป้อมได้โดยไม่มีทหารคนไหนรู้ตัว",
      fail: "เข้าป้อมได้ แต่ทหารยามได้ยินเสียงกรงกระแทก ต้องรีบหลบ",
      scenes: [
        { kind: "work", ob: "barrel", line: "ซ่อนตัวข้างถังเสบียงในกรงลิฟต์ที่กำลังขึ้น", q: ["s4_lift_barrel_up"] },
        { kind: "work", ob: "lift_cage", line: "มองขึ้นไปที่โซ่ที่ดึงกรงทั้งกรง", q: ["s4_lift_cage_chain"] },
        { kind: "work", ob: "barrel", line: "โซ่ขาด! กรงร่วงลงมา", q: ["s4_lift_barrel_free"] }
      ] },
    { id: "d_prison_gate", topic: "rope", bg: "orc", place: "bg_fort_hall", who: "cheche", icon: "🗝️", title: "เปิดประตูคุกช่วยหางไฟ",
      open: "จิ้งจอกแฝดของปาร์ตี้หางไฟถูกขังอยู่หลังประตูซี่กรงที่ห้อยด้วยโซ่ ข้ารู้ทางเปิดมัน ตามข้ามา",
      win: "จิ้งจอกแฝดหนีออกจากคุกได้ทั้งคู่ แล้วโค้งขอบคุณอย่างงก ๆ เงิ่น ๆ",
      fail: "เปิดประตูได้ แต่เสียงโซ่ดังจนต้องวิ่งหนีกันหัวซุกหัวซุน",
      scenes: [
        { kind: "work", ob: "fort_gate", line: "หมุนรอกยกประตูบานแรกขึ้น", q: ["s4_gate_pulley_up"] },
        { kind: "work", ob: "fort_gate", line: "ประตูบานที่สองห้อยด้วยโซ่สองเส้น", q: ["s4_gate_2chain"] },
        { kind: "work", ob: "fort_gate", line: "แตกแรงตึงโซ่ทั้งสองเส้นก่อนปลดสลัก", q: ["s4_gate_2chain_dec"] }
      ] },
    // ------------------------------------------------------------ ภูเขาไฟ (dragon)
    { id: "d_open_path", topic: "decompose", bg: "dragon", who: "silver_rhino", icon: "🛡️", title: "เปิดทางกับปาร์ตี้ดาบเงิน",
      open: "ลาวาเริ่มทะลักแล้ว ช่วยพวกข้าขนคนเจ็บกับก้อนหินออกจากทางลงรังที",
      win: "ทางลงรังโล่ง ปาร์ตี้ดาบเงินพยักหน้าให้คุณอย่างนับถือ",
      fail: "ทางเปิดได้แคบ ๆ พอให้เดินเบียดลงไปได้",
      scenes: [
        { kind: "work", place: "bg_slope_lava_53", ob: "shield_sled", line: "เพื่อนบาดเจ็บนอนอยู่บนแผ่นโล่ ต้องพาขึ้นจากหุบลาวา", q: ["s5_boss_inc_pull_53_f"],
          text: { s5_boss_inc_pull_53_f: { lose: "ลาวาทะลักไล่หลัง! ต้องรีบดึงแผ่นโล่หลบขึ้นโขดหินกันจ้าละหวั่น" } } },
        { kind: "work", place: "bg_slope_lava_37", ob: "lava_rock", line: "หินลาวาก้อนใหญ่ขวางทางลงรัง ต้องดันขึ้นไปให้พ้นทาง", q: ["s5_lava_rock_push_up"],
          text: { s5_lava_rock_push_up: { win: "แตกแรงขาด! ดันหินลาวาขึ้นไปพ้นทางลงรังได้สำเร็จ" } } }
      ] },

    { id: "d_hoard", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "cheche", icon: "💎", title: "ขนสมบัติออกจากรัง",
      open: "สมบัติกับคริสตัลพวกนี้ต้องออกไปก่อนลาวาจะกลืน… ข้าไม่ได้โลภนะ ข้าห่วงสมบัติ!",
      win: "สมบัติปลอดภัยพ้นลาวา เชเชสัญญาว่าจะคืนให้แม่มังกรครึ่งหนึ่ง",
      fail: "ขนออกมาได้บางส่วน ที่เหลือจมหายไปในลาวา",
      scenes: [
        { kind: "work", place: "bg_slope_lava_30", ob: "chest_gold", line: "หีบสมบัติใบใหญ่ต้องขึ้นจากรัง", q: ["s5_dec_chest_pull_53"] },
        { kind: "work", place: "bg_slope_obsidian_53", ob: "crystal_shard", line: "คริสตัลก้อนยักษ์ไถลลงมาจากลาดออบซิเดียน", q: ["s5_dec_crystal_obsidian_53"],
          text: { s5_dec_crystal_obsidian_53: { win: "แตกแรงขาด! คุณรู้ว่าคริสตัลจะไถลเร็วแค่ไหน จึงดักเก็บไว้ทันก่อนร่วงลงลาวา" } } }
      ] },

    { id: "d_egg_carrier", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "brun", icon: "🥚", title: "หยุดออร์คหอบไข่มังกร",
      open: "ลูกน้องจอมทัพออร์คหอบกรงไข่มังกรวิ่งลงไปทางบ่อลาวา หยุดมันก่อนแม่มังกรจะคลั่งไปมากกว่านี้!",
      win: "ออร์คล้มลงและไข่มังกรปลอดภัย! เหลือเพียงนำไปคืนแม่มังกรในรัง",
      fail: "ออร์คหนีไปได้ แต่เราก็ประคองไข่มังกรไว้ทันก่อนตกลงบ่อลาวา",
      scenes: [
        { kind: "fight", mon: "orc", mini: true, name: "ออร์คหอบไข่มังกร", look: { size: 0.72, filter: "hue-rotate(60deg) saturate(.8)" },
          line: "ออร์คแขวนกรงไข่ไว้เหนือบ่อลาวา แล้วหันมาขวางทาง", q: ["s5_egg_cage_2chain_60", "s5_boss_dec_rope_vert"],
          text: { s5_egg_cage_2chain_60: { win: "ไม่หลงกลมุมแนวดิ่ง! แตกแรงโซ่ได้ครบ กดดันออร์คให้ถอยจากโซ่รั้งกรงไข่",
            lose: "สลับ sin กับ cos! โซ่กระตุก กรงไข่แกว่งเฉียดบ่อลาวา แถมออร์คพุ่งเข้าซัด" },
            s5_boss_dec_rope_vert: { win: "ไม่หลงกลมุมแนวดิ่ง! ปลดโซ่ช่วยกรงไข่ลงจากเหนือบ่อลาวาได้สำเร็จ!",
            lose: "สลับ sin/cos! โซ่กระตุกจนกรงแกว่งเฉียดลาวา โดนลูกน้องออร์คฟาดซ้ำ" } } },
        { kind: "work", place: "bg_slope_lava_30", ob: "dragon_egg", line: "ระหว่างลดกรงลง ไข่มังกรฟองหนึ่งกลิ้งหลุดออกมา ค้างอยู่บนลาดหินพรุน", q: ["s5_egg_obsidian_push_horiz"],
          text: { s5_egg_obsidian_push_horiz: { lose: "อ่านแรงพลาด! คุณประคองผิดท่า ไข่เกือบกลิ้งลงบ่อลาวา" } } }
      ] },

    { id: "d_boss_dragon", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "silver_fox", icon: "🐉", title: "ทำให้แม่มังกรสงบ",
      open: "แม่มังกรตื่นเต็มตัวแล้ว เราไม่ได้มาฆ่ามัน เรามาคืนไข่ให้ แต่ต้องรอดจากไฟของมันให้ได้ก่อน",
      win: "แม่มังกรได้ไข่คืน ไฟในดวงตาของมันค่อย ๆ มอดลง ภูเขาไฟกลับมาเงียบสงบ",
      fail: "แม่มังกรยังไม่ไว้ใจ แต่ยอมถอยกลับเข้ารังพร้อมไข่",
      scenes: [
        { kind: "fight", mon: "dragon", boss: true, line: "หางมังกรฟาดผลึกหินออบซิเดียนและหินลาวายักษ์ลงมาใส่", q: ["s5_boss_eq_incline_push", "s5_boss_fbd_inc_rope_vert"],
          text: { s5_boss_eq_incline_push: { t: "🐉 หางมังกรฟาดผลึกหินออบซิเดียนก้อนใหญ่ให้ไถลลงลาดออบซิเดียน 37° (ลื่นเหมือนกระจก) คุณกระโดดเข้าไปดันด้วยแรง F แนวระดับไปทางขวาให้มันนิ่งก่อนตกลงลาวา จงลากองค์ประกอบ cos/sin และแรง N วางให้ถูกทิศ" } } },
        { kind: "fight", mon: "dragon", boss: true, cont: true, line: "มังกรสูดลมหายใจเตรียมพ่นไฟ! ไข่ฟองหนึ่งกลิ้งหลุดออกมาค้างบนลาด", q: ["s5_boss_eq_pull_30", "s5_egg_obsidian_push_horiz"],
          text: { s5_boss_eq_pull_30: { lose: "ลากหีบช้าไปครึ่งก้าว! โดนเปลวไฟมังกรเฉี่ยวเข้าเต็มๆ ร้อนแทบไหม้" } } },
        { kind: "fight", mon: "dragon", boss: true, cont: true, line: "ไข่ฟองสุดท้ายยังห้อยอยู่ในกรงเหนือบ่อลาวา", q: ["s5_boss_dec_rope_vert"] }
      ] },

    // new quests (2026-12-17, the same stories as the zone quests in js/data/zones.js)
    { id: "d_egg_basket", topic: "decompose", bg: "dragon", place: "bg_lava_nest", who: "brun", icon: "🧺", title: "ตะกร้าไข่เหนือลาวา",
      open: "ออร์คแขวนไข่มังกรใบหนึ่งไว้ในตะกร้าเหนือบ่อลาวา อ่านแรงให้ดีก่อนตัดเชือก พลาดนิดเดียวไข่ตกลาวา",
      win: "ไข่มังกรอยู่ในอ้อมแขนของคุณแล้ว อุ่น ๆ และยังปลอดภัย",
      fail: "คว้าไข่ไว้ได้หวุดหวิด ตะกร้าตกลงไปไหม้ในลาวาแทน",
      scenes: [
        { kind: "work", ob: "egg_basket", line: "ตะกร้าห้อยเหนือลาวาด้วยเชือกสองเส้น", q: ["s5_egg_basket_held"] },
        { kind: "work", ob: "egg_basket", line: "ตัดเชือกเส้นที่รั้งแนวราบ", q: ["s5_egg_basket_swing"] },
        { kind: "work", ob: "egg_basket", line: "แตกน้ำหนักตามแนวเชือกก่อนคว้าตะกร้า", q: ["s5_egg_basket_dec"] }
      ] },
    { id: "d_bank_cart", topic: "incline", bg: "dragon", who: "silver_rhino", icon: "🛞", title: "เกวียนเลี้ยวโค้งหน้าผา",
      open: "ขึ้นเกวียนเร็ว! ทางลงเขามีแต่โค้งเอียงริมหน้าผา ข้าจะบังคับ เจ้าคอยอ่านแรงบอกข้า",
      win: "เกวียนพ้นโค้งสุดท้ายพร้อมไข่มังกร ปาร์ตี้ดาบเงินโห่ร้องกันลั่น",
      fail: "เกวียนผ่านโค้งมาได้ แต่ล้อหลุดไปหนึ่งล้อ ต้องเดินต่ออีกไกล",
      scenes: [
        { kind: "work", place: "bg_slope_cliff_15", ob: "cart_back", line: "โค้งแรก: ความเร็วพอดี", q: ["s5_bank_cart_ideal"] },
        { kind: "work", place: "bg_slope_cliff_15", ob: "cart_back", line: "ทางแคบ ต้องชะลอ", q: ["s5_bank_cart_slow"] },
        { kind: "work", place: "bg_slope_cliff_15", ob: "cart_back", line: "แม่มังกรไล่มา! เร่งเต็มที่", q: ["s5_bank_cart_fast"] }
      ] }
  ]
};
