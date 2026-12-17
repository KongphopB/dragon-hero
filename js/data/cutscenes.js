// Cutscene scripts (lead 2026-11-30): the opening film and, for every zone quest, the scene where the quest giver
// meets the hero on site and shows the problem, and the scene after the quest (the job done or failed, thanks, report).
// Played by js/ui/cutscene.js. Lines are in each speaker's own voice; "narr" is the narrator.
// Every line has a voice id (vo) so a recorded file can replace the browser voice later (DH.VOICE_FILES[vo]).
window.DH = window.DH || {};

(function () {
  var DH = window.DH;
  function mini(zq, zone, extra) {
    var st = DH.STAGES.filter(function (s) { return s.monsterId === zone; })[0];
    var monId = zq.mon || zone;
    var src = DH.STAGES.filter(function (s) { return s.monsterId === monId; })[0];
    return Object.assign({ id: monId, name: zq.name || zq.title, sprite: (src || st).sprite, look: zq.look, mini: true }, extra || {});
  }

  // ---------------------------------------------------------------- opening film
  function prologue(ctx) {
    var n = ctx.name || "นักผจญภัย";
    return [
      { title: "Dragon Hero", sub: "FBD Quest · ตำนานกิลด์นักผจญภัย", ms: 2600 },
      { bg: "plaza" },
      { cam: { zoom: 1.08, x: 0 } },
      { narr: "เมืองลมอุ่น… เมืองท่าเล็ก ๆ ของเหล่าเผ่าสัตว์ ที่ซึ่งทุกการผจญภัยเริ่มต้นขึ้น", vo: "pro_01" },
      { narr: "ข้างลานน้ำพุ คือกิลด์นักผจญภัยเก่าแก่ ที่รับงานจากชาวบ้านทั่วทั้งแดน", vo: "pro_02" },
      { add: "hero", kind: "hero", x: -8 },
      { walk: "hero", to: 46, ms: 2600 },
      { narr: "และวันนี้… นักผจญภัยหน้าใหม่คนหนึ่งก็มาถึง", vo: "pro_03" },
      { emote: "hero", icon: "✨", wait: 600 },
      { remove: "hero" },
      { cam: { zoom: 1, x: 0 } },
      { bg: "guild_hall" },
      { add: "mew", kind: "npc", ref: "mew", x: 74, face: "l" },
      { add: "hero", kind: "hero", x: -8 },
      { walk: "hero", to: 54, ms: 2000 },
      { emote: "mew", icon: "😺", wait: 300 },
      { say: "mew", text: "มือใหม่ใช่ไหมจ๊ะ? ยินดีต้อนรับสู่กิลด์นักผจญภัย!", vo: "pro_mew_01" },
      { say: "mew", text: "ป้าชื่อมิว เป็นนายทะเบียนที่นี่ ขอดูบัตรหน่อยนะ… อ้อ " + n + " สินะ", vo: "pro_mew_02" },
      { fx: "card", text: "🪪 บัตรนักผจญภัย · " + n + " · แรงก์ F", x: 50, y: 46, ms: 2600, wait: 1200 },
      { say: "mew", text: "เริ่มจากแรงก์ F ก่อนนะจ๊ะ ทำเควสเยอะ ๆ แล้วจะได้เลื่อนแรงก์", vo: "pro_mew_03" },
      { add: "silver_rhino", kind: "npc", ref: "silver_rhino", x: 112, face: "l" },
      { add: "silver_owl", kind: "npc", ref: "silver_owl", x: 124, face: "l" },
      { add: "silver_fox", kind: "npc", ref: "silver_fox", x: 100, face: "l" },
      { par: [
        { walk: "silver_fox", to: 30, ms: 2400 },
        { walk: "silver_owl", to: 42, ms: 2600 },
        { walk: "silver_rhino", to: 86, ms: 1800 }
      ] },
      { say: "silver_fox", text: "ป้ามิว พวกเราจะขึ้นเหนือไปเช็กข่าวลือนิดหน่อย ไม่นานก็กลับ", vo: "pro_fox_01" },
      { say: "mew", text: "ระวังตัวด้วยนะ ดาบเงิน! กลับมาให้ครบทุกคนล่ะ", vo: "pro_mew_04" },
      { par: [
        { walk: "silver_fox", to: -12, ms: 2000 },
        { walk: "silver_owl", to: -12, ms: 2400 },
        { walk: "silver_rhino", to: -12, ms: 3000 }
      ] },
      { narr: "นั่นคือปาร์ตี้ดาบเงิน แรงก์ S ที่เก่งที่สุดของกิลด์… และนั่นคือครั้งสุดท้ายที่มีคนเห็นพวกเขา", vo: "pro_04" },
      { add: "brun", kind: "npc", ref: "brun", x: 112, face: "l" },
      { walk: "brun", to: 84, ms: 2000 },
      { say: "brun", text: "เจ้าคือมือใหม่คนนั้นสินะ", vo: "pro_brun_01" },
      { say: "brun", text: "จำไว้ นักผจญภัยไม่ได้ชนะเพราะแรงเยอะ แต่เพราะมองออกว่าแรงไหนกระทำกับอะไร", vo: "pro_brun_02" },
      { say: "brun", text: "วาดแรงให้ถูก แล้วค่อยลงมือ", vo: "pro_brun_03" },
      { emote: "hero", icon: "❗", wait: 500 },
      { walk: "mew", to: 30, ms: 1800 },
      { say: "mew", text: "เควสแรกอยู่บนบอร์ดนี้แหละจ้ะ เลือกงานที่อยากทำได้เลย", vo: "pro_mew_05" }
    ];
  }

  // ---------------------------------------------------------------- quests (T47 re-staged)
  // Per quest: where it happens, transparent set overlays, on-site NPC, props [id, x, y, rot?],
  // ropes [[propIdx, [ax, ay], kind]], mini-monsters [[x, size]], per-quest act, and lines.
  var Q = {
    z1_veg_cart: { scene: "farm", sets: ["goo_pond"], meet: "uncle_goat", props: [["veg_cart", 60, 12]],
      intro: [["uncle_goat", "โอ้ มาแล้วหรือ นักผจญภัยจากกิลด์!"], ["uncle_goat", "เกวียนผักของข้าติดอยู่กลางแอ่งเมือกนี่แหละ ลื่นจนล้อหมุนฟรี"], ["uncle_goat", "ช่วยลากมันออกมาที ผักจะเน่าหมดแล้ว!"]],
      introAct: "cart_spin", act: "pull_goo",
      thanks: "ฮ่า ๆ ออกมาแล้ว! ผักรอดทั้งคัน ขอบใจมากนะ นักผจญภัย!", sorry: "ขยับได้นิดเดียว… ไม่เป็นไร เดี๋ยวข้าไปตามเพื่อนบ้านมาช่วยลากต่อ" },
    z1_shop_sign: { scene: "guild_front", sets: ["wood_beam"], meet: "mew",
      props: [["shop_sign", 59, 38, 16]], ropes: [[0, [52, 69], "rope"], [0, [66, 69], "rope"]],
      intro: [["mew", "มาทางนี้จ้ะ ตรงข้างกิลด์นี่เอง"], ["mew", "ป้ายร้านอันนี้ห้อยเบี้ยวมาสามวันแล้ว ลูกค้าบ่นกันใหญ่"], ["mew", "ช่วยดูหน่อยว่าเชือกดึงไปทางไหน แล้วจัดให้ตรงที"]],
      introAct: "sway", act: "level_sign",
      thanks: "ตรงเป๊ะเลย! เก่งมากจ้ะ ป้าแถมขนมให้หนึ่งห่อ", sorry: "ยังเอียงนิด ๆ แต่ไม่เป็นไรจ้ะ เดี๋ยวป้าจัดการต่อเอง" },
    z1_slime_swarm: { scene: "farm", sets: ["veg_rows", { key: "veg_rows_front", front: true }], meet: "uncle_goat",
      mons: [[58, 0.9], [72, 0.85], [84, 0.95]],
      intro: [["uncle_goat", "ดูนั่นสิ! ฝูงลูกสไลม์กำลังกินแปลงผักกาดของข้า!"], ["uncle_goat", "ปีนี้มันมาเยอะผิดปกติ ไล่พวกมันออกไปที!"]],
      introAct: "munch", act: "chase_munch",
      thanks: "แปลงผักรอดแล้ว! เจ้านี่ใช้ได้เลยนะ", sorry: "มันกินไปเกือบครึ่งแปลง… แต่ก็ยังดีกว่าไม่เหลือ" },

    z2_squirrel_lift: { scene: "forest", sets: ["tree_lift"], meet: "squirrel_chief",
      props: [["veg_crate", 58, 36]], ropes: [[0, [52, 59], "rope"], [0, [64, 59], "rope"]],
      intro: [["squirrel_chief", "นักผจญภัยจากกิลด์! ขอบคุณที่มานะ"], ["squirrel_chief", "ก๊อบลินตัดเชือกลิฟต์ ชาวบ้านติดอยู่บนต้นไม้ลงมาไม่ได้เลย"], ["squirrel_chief", "ช่วยต่อเชือกลิฟต์ลังนี้ให้ทีเถอะ"]],
      introAct: "sway", act: "lower_crate",
      thanks: "ลิฟต์กลับมาใช้ได้แล้ว! ทั้งหมู่บ้านขอบคุณเจ้ามาก", sorry: "ใช้ได้แต่ยังโคลงเคลง… เดี๋ยวพวกเราค่อย ๆ ปีนลงเองก็ได้" },
    z2_stolen_goods: { scene: "forest", sets: ["branch"], meet: "cheche",
      props: [["sack", 68, 42], ["chest", 50, 12]], ropes: [[0, [68, 67], "rope"]],
      intro: [["cheche", "ดูสิ! ก๊อบลินเอากระสอบเสบียงของข้าไปแขวนไว้บนกิ่งไม้"], ["cheche", "หีบสินค้าก็ถูกลากมาทิ้งไว้ตรงนั้นอีกใบ"], ["cheche", "เอาคืนมาให้ข้าที แล้วข้าจะตอบแทนอย่างงาม"]],
      introAct: "sway", act: "cut_and_push",
      thanks: "ของครบ! ข้าไม่ลืมบุญคุณเจ้าแน่", sorry: "ได้คืนมาบางส่วน… ช่างเถอะ ยังดีกว่าเสียหมด" },
    z2_goblin_scout: { scene: "forest", sets: [], meet: "squirrel_chief", mons: [[72, 0.95], [86, 0.88]],
      intro: [["squirrel_chief", "ระวัง! ก๊อบลินสอดแนมซุ่มอยู่ตรงนั้น"], ["squirrel_chief", "พวกมันวางกับดักไว้ตามทางเต็มไปหมด ไล่มันไปที!"]],
      introAct: "bounce", act: "chase_bounce",
      thanks: "มันหนีไปแล้ว! ตอนนี้ชาวบ้านเดินป่าได้อย่างปลอดภัย", sorry: "มันปีนหนีขึ้นยอดไม้ไป แต่กับดักบางอันยังอยู่ ระวังด้วยนะ" },

    z3_supply_sled: { scene: "mountain", sets: [], meet: "cheche", props: [["sled", 40, 12]],
      intro: [["cheche", "เลื่อนเสบียงนี้ต้องถึงจุดพักบนเขาก่อนพายุจะมา"], ["cheche", "ทางขึ้นมีทั้งลานหิมะกับลาดน้ำแข็ง ระวังลื่นนะ"]],
      introAct: "rope_hero", act: "pull_sled",
      thanks: "ทันพายุพอดี! นี่ค่าจ้างของเจ้า ข้าจ่ายเต็ม", sorry: "ไปถึงช้าไปหน่อย เสบียงเปียกหิมะไปบางส่วน" },
    z3_silver_trail: { scene: "mountain", sets: ["ice_lake", "rock_ledge"], meet: "",
      props: [["trunk", 56, 12], ["lantern", 34, 42]], ropes: [[1, [34, 62], "rope"]],
      intro: [["narr", "รอยเท้าของปาร์ตี้ดาบเงินพาขึ้นไปบนเขา แล้วหายไปในหิมะ"], ["narr", "บนทะเลสาบน้ำแข็งข้างหน้า… มีหีบเดินทางของพวกเขาค้างอยู่"]],
      introAct: "ice_slide", act: "ice_trunk",
      thanks: "เจอหีบของปาร์ตี้ดาบเงินแล้ว แต่ไม่เจอตัวพวกเขา… รอยเท้ามุ่งขึ้นไปทางยอดเขา", sorry: "หิมะกลบรอยเท้าไปเกือบหมด แต่ยังพอเห็นทางขึ้นเขาอยู่" },
    z3_snow_wolves: { scene: "mountain", sets: ["ice_lake"], meet: "",
      props: [["sled", 56, 12]], mons: [[72, 0.95], [86, 0.88]],
      intro: [["narr", "ฝูงหมาป่าหิมะลงมาจากยอดเขา"], ["narr", "ดวงตาของพวกมันไม่ได้ดุร้าย… แต่หวาดกลัวอะไรบางอย่าง"]],
      introAct: "wolf_nudge", act: "wolves_ice",
      thanks: "ฝูงหมาป่าหิมะถอยหนีขึ้นเขา เหมือนกำลังหนีอะไรที่น่ากลัวกว่า", sorry: "หมาป่าหิมะวิ่งหนีกระเจิงไปเอง ทิ้งรอยเท้าขึ้นไปทางยอดเขา" },

    z4_mine_cart: { scene: "fortress", sets: ["rails"], meet: "cheche", props: [["mine_cart", 44, 12]],
      intro: [["cheche", "ชู่ว์… รถเหมืองขนอาวุธของออร์คกำลังมาแล้ว"], ["cheche", "ดันมันออกนอกรางให้พัง แล้วออร์คจะส่งอาวุธเข้าป้อมไม่ได้"]],
      introAct: "rail_roll", act: "push_rails",
      thanks: "สำเร็จ! รีบไปเถอะ ก่อนออร์คจะรู้ตัว", sorry: "หยุดได้แค่บางคัน… อาวุธบางส่วนหลุดเข้าป้อมไปแล้ว" },
    z4_fort_traps: { scene: "fortress", sets: ["fort_hall"], meet: "brun",
      props: [["bell", 56, 42]], ropes: [[0, [49, 69], "chain"], [0, [63, 69], "chain"]],
      intro: [["brun", "ในป้อมมีระฆังเตือนภัยกับลูกตุ้มกับดักเต็มไปหมด"], ["brun", "ปลดให้หมด อย่าให้มันส่งเสียงแม้แต่นิดเดียว"]],
      introAct: "sway", act: "hold_bell",
      thanks: "ดีมาก เงียบกริบ ตอนนี้พวกเราบุกได้แล้ว", sorry: "ยังเหลือกับดักอีกบางจุด ไม่เป็นไร เดินอ้อมเอา" },
    z4_orc_guard: { scene: "fortress", sets: ["fort_hall"], meet: "brun", mons: [[72, 0.95], [86, 0.88]],
      intro: [["brun", "ทหารยามออร์คเฝ้าลานเครื่องยิงหินอยู่สองตัว"], ["brun", "เตรียมตัวให้ดี ผ่านพวกมันไปให้ได้ก่อนมืด!"]],
      introAct: "bounce", act: "chase_bounce",
      thanks: "ฝีมือไม่เลว ประตูห้องจอมทัพเปิดแล้ว", sorry: "พวกมันวิ่งไปรายงาน ต้องรีบหน่อยแล้ว" },

    z5_open_path: { scene: "volcano", sets: [], meet: "silver_rhino",
      props: [["shield_sled", 40, 12], ["lava_rock", 74, 12]],
      intro: [["silver_rhino", "ลาวาเริ่มทะลักแล้ว!"], ["silver_rhino", "ช่วยข้าลากคนเจ็บขึ้นไปก่อน แล้วค่อยดันหินที่ขวางทางลงรังออก"]],
      introAct: "chain_hero", act: "chain_and_rock",
      thanks: "ขอบใจ… เจ้าแข็งแกร่งขึ้นมากจริง ๆ นะ มือใหม่", sorry: "ทางเปิดได้แคบ ๆ พอเดินเบียดลงไปได้ ไปกันเถอะ" },
    z5_hoard: { scene: "volcano", sets: [], meet: "cheche",
      props: [["chest_gold", 48, 12], ["crystal_shard", 76, 18]],
      intro: [["cheche", "สมบัติกับคริสตัลพวกนี้ต้องออกไปก่อนลาวาจะกลืน"], ["cheche", "ข้าไม่ได้โลภนะ! ข้าห่วงสมบัติ… แค่นั้นเอง"]],
      introAct: "crystal_slide", act: "chain_hoard",
      thanks: "ปลอดภัยแล้ว! ครึ่งหนึ่งข้าจะคืนให้แม่มังกร… สัญญา", sorry: "ขนออกมาได้บางส่วน ที่เหลือจมหายไปในลาวาแล้ว" },
    z5_egg_carrier: { scene: "volcano", sets: ["lava_pit"], meet: "brun",
      mons: [[78, 0.95]], props: [["cage", 54, 38]], ropes: [[0, [47, 67], "chain"], [0, [61, 67], "chain"]],
      intro: [["brun", "นั่นไง! ลูกน้องออร์คหอบกรงไข่มังกรวิ่งลงไปทางบ่อลาวา!"], ["brun", "หยุดมันก่อนแม่มังกรจะคลั่งไปมากกว่านี้!"]],
      introAct: "bounce", act: "chase_egg",
      thanks: "หยุดมันได้แล้ว… แต่กรงไข่ไปค้างอยู่เหนือบ่อลาวา", sorry: "มันโยนกรงไข่ไปแขวนไว้เหนือบ่อลาวาแล้วหนีไป" },
    // New quests (2026-12-17, docs/story/new-quests-draft.md): T73 props, sets, and choreographed motion.
    z1_crate_row: { scene: "farm", sets: ["goo_pond"], meet: "uncle_goat", props: [["veg_crate", 52, 12], ["veg_crate", 63, 12]],
      intro: [["uncle_goat", "ฝูงสไลม์ไหลมาทางนี้แล้ว!"], ["uncle_goat", "ลังผักสองใบนี้ต้องเข้าโรงเก็บก่อนโดนเมือก"], ["uncle_goat", "ข้าดันลังหลัง ลังหลังจะดันลังหน้าไปเอง ช่วยดูทีว่าแต่ละลังโดนแรงอะไร"]],
      introAct: "crate_goo", act: "push_pair",
      thanks: "เข้าโรงเก็บครบสองลัง! ปิดประตูทันพอดี", sorry: "ช้าไปนิด ผักกาดใบนอกโดนเมือกไปบ้าง ไม่เป็นไรหรอก" },
    z1_slime_swing: { scene: "guild_front", sets: ["wood_beam"], meet: "mew",
      props: [["slime_swing", 52, 36]], ropes: [[0, [52, 69], "rope"]],
      intro: [["mew", "ดูนั่นสิจ๊ะ ลูกสไลม์ขึ้นไปเกาะชิงช้าหน้ากิลด์"], ["mew", "มันแกว่งไปมาไม่ยอมลงเลย"], ["mew", "ช่วยดูหน่อยว่าตอนแกว่งมันโดนแรงอะไรบ้าง ป้าจะได้จับถูกจังหวะ"]],
      introAct: "swing", act: "catch_swing",
      thanks: "จับได้แล้วจ้ะ! เดี๋ยวป้าพามันกลับทุ่งเอง", sorry: "มันกระโดดหนีไปเองซะแล้ว ฮ่า ๆ ไม่เป็นไรจ้ะ" },
    z2_pulley_lift: { scene: "forest", sets: ["tree_lift"], meet: "squirrel_chief",
      props: [["fruit_crate", 54, 18], ["sandbag", 63, 44]], ropes: [[0, [56, 59], "rope"], [1, [60, 59], "rope"]],
      intro: [["squirrel_chief", "ลิฟต์ใหม่ของเราใช้รอกแล้วนะ!"], ["squirrel_chief", "ลังผลไม้ข้างหนึ่ง กระสอบทรายถ่วงอีกข้าง เชือกเส้นเดียวกัน"], ["squirrel_chief", "ช่วยดูทีว่าลังโดนแรงอะไร เราจะได้ใส่กระสอบให้พอดี"]],
      introAct: "pulley_teeter", act: "pulley_lift",
      thanks: "ลิฟต์รอกใช้ได้ดีมาก! ขอบคุณนะนักผจญภัย", sorry: "ยังกระตุกนิดหน่อย เดี๋ยวพวกเราปรับกระสอบกันเอง" },
    z2_vine_sack: { scene: "forest", sets: ["branch"], meet: "cheche",
      props: [["sack", 68, 40]], ropes: [[0, [68, 67], "vine"]],
      intro: [["cheche", "เจ้าก๊อบลินผูกกระสอบของข้ากับเถาวัลย์ แล้วเหวี่ยงมันไปมาเหนือลำธาร!"], ["cheche", "อ่านแรงให้ดีแล้วคว้ามันกลับมาที"]],
      introAct: "swing", act: "grab_vine",
      thanks: "กระสอบของข้ากลับมาแล้ว! ของครบทุกชิ้น", sorry: "ได้คืนมาแต่ของบางชิ้นหล่นน้ำไป… ช่างเถอะ" },
    z3_cliff_pulley: { scene: "mountain", sets: ["rock_ledge", "cliff_pulley"], meet: "cheche",
      props: [["sled", 46, 12], ["veg_crate", 76, 20]], ropes: [[0, [72.5, 22], "rope"], [1, [72.5, 22], "rope"]],
      intro: [["cheche", "หมู่บ้านในหุบข้างล่างขาดเสบียง"], ["cheche", "ข้าผูกลังเข้ากับเลื่อน แล้วพาดเชือกผ่านรอกที่ขอบผา"], ["cheche", "เลื่อนอยู่บนหิมะ ลังห้อยอยู่ในหุบ ช่วยดูแรงให้ทีก่อนหย่อน"]],
      introAct: "cliff_tug", act: "cliff_pulley",
      thanks: "ลังเสบียงถึงหมู่บ้านครบ! ค่าจ้างเต็มจำนวน", sorry: "ถึงหุบแล้ว แต่ลังใบหนึ่งบุบนิดหน่อย" },
    z3_sled_train: { scene: "mountain", sets: ["ice_lake"], meet: "brun",
      props: [["sled", 38, 12], ["shield_sled", 22, 12]], ropes: [[1, "p0", "rope"]],
      intro: [["brun", "ปาร์ตี้ดาบเงินบาดเจ็บเดินไม่ไหว"], ["brun", "ผูกเลื่อนสองคันต่อกันแล้วลากพวกเขาลงเขา"], ["brun", "เลื่อนหน้ากับเลื่อนหลังโดนแรงไม่เหมือนกัน ดูให้ดี"]],
      introAct: "rope_hero", act: "pull_sled_train",
      thanks: "ถึงที่พักแล้ว ทำได้ดีมาก นักผจญภัย", sorry: "ช้าไปหน่อย แต่ทุกคนยังปลอดภัย นั่นสำคัญที่สุด" },
    z4_lift_cage: { scene: "fortress", sets: ["fort_hall"], meet: "brun",
      props: [["lift_cage", 58, 12]], ropes: [[0, [58, 69], "chain"]],
      intro: [["brun", "ลิฟต์กรงเหล็กนั่นพาเสบียงขึ้นไปในป้อม"], ["brun", "ซ่อนตัวข้างถังเสบียงแล้วขึ้นไปกับมัน"], ["brun", "ระวังด้วย โซ่ของออร์คไม่ค่อยแข็งแรงนัก"]],
      introAct: "sway", act: "hoist_lift",
      thanks: "เข้ามาในป้อมได้เงียบ ๆ ดีมาก", sorry: "ทหารยามได้ยินเสียง รีบหลบก่อน!" },
    z4_prison_gate: { scene: "fortress", sets: ["fort_hall"], meet: "cheche",
      props: [["fort_gate", 58, 12]], ropes: [[0, [48, 69], "chain"], [0, [68, 69], "chain"]],
      intro: [["cheche", "จิ้งจอกแฝดของปาร์ตี้หางไฟถูกขังอยู่หลังประตูนี้"], ["cheche", "ประตูห้อยด้วยโซ่ ข้ารู้ว่าโซ่เส้นไหนเปิดมัน"], ["cheche", "อ่านแรงก่อน ถ้าตัดผิดเส้นประตูจะติดกรอบ"]],
      introAct: "sway", act: "open_gate",
      thanks: "เปิดได้แล้ว! จิ้งจอกแฝดออกมาครบทั้งคู่", sorry: "เปิดได้ แต่เสียงดังจนต้องวิ่งหนีกัน" },
    z5_egg_basket: { scene: "volcano", sets: ["lava_pit"], meet: "brun",
      props: [["egg_basket", 44, 38]], ropes: [[0, [60, 67], "rope"], [0, [74, 38], "rope"]],
      intro: [["brun", "ไข่มังกรใบนั้นห้อยอยู่ในตะกร้าเหนือบ่อลาวา"], ["brun", "อ่านแรงให้ขาดก่อนตัดเชือก พลาดนิดเดียวไข่ตกลาวา"]],
      introAct: "swing", act: "rescue_basket",
      thanks: "ได้ไข่มาแล้ว… ยังอุ่นอยู่เลย", sorry: "หวุดหวิดจริง ๆ แต่ไข่ยังปลอดภัย" },
    z5_bank_cart: { scene: "volcano", sets: ["bank_road"], meet: "silver_rhino", props: [["cart_back", 52, 16, -12]],
      intro: [["silver_rhino", "ขึ้นเกวียนเร็ว! แม่มังกรใกล้มาแล้ว"], ["silver_rhino", "ทางลงมีแต่โค้งเอียงริมหน้าผา"], ["silver_rhino", "ข้าบังคับเอง เจ้าคอยอ่านแรงบอกข้า"]],
      introAct: "cart_spin", act: "drive_bank",
      thanks: "พ้นโค้งสุดท้ายแล้ว! ไข่ปลอดภัย", sorry: "ล้อหลุดไปล้อหนึ่ง… เดินกันต่ออีกหน่อยนะ" },
  };

  function pushSets(steps, sets) {
    (sets || []).forEach(function (st) {
      if (typeof st === "string") steps.push({ set: st });
      else if (st && st.key) steps.push({ set: st.key, front: !!st.front });
    });
  }

  function pushStageActors(steps, zone, zq, d, npcX) {
    pushSets(steps, d.sets);
    if (d.meet) steps.push({ add: "npc", kind: "npc", ref: d.meet, x: npcX, face: "r" });
    (d.props || []).forEach(function (p, i) {
      var st = { add: "p" + i, kind: "prop", ref: p[0], x: p[1], y: p[2] };
      if (p[3] != null) st.rot = p[3];
      steps.push(st);
    });
    // Mini-monsters natively face left, so face:"r" keeps them facing the hero on the left.
    (d.mons || []).forEach(function (m, i) {
      steps.push({ add: "m" + i, kind: "mon", ref: mini(zq, zone), x: m[0], y: 12, size: m[1], face: "r" });
    });
    (d.ropes || []).forEach(function (rp, i) {
      steps.push({ rope: "r" + i, from: "p" + rp[0], to: rp[1], kind: rp[2] || "rope" });
    });
  }

  function questIntro(zone, zq, ctx) {
    var d = Q[zq.id];
    if (!d) return [];
    var steps = [{ bg: d.scene }];
    pushStageActors(steps, zone, zq, d, 24);
    var heroStartTo = d.meet ? 38 : 30;
    if (d.introAct === "rope_hero" || d.introAct === "chain_hero") heroStartTo = 54;
    steps.push({ add: "hero", kind: "hero", x: -8 }, { walk: "hero", to: heroStartTo, ms: 1600 });
    if (d.meet) steps.push({ face: "npc", dir: "r" }, { emote: "npc", icon: d.mons ? "😨" : "👋", wait: 300 });
    if (d.introAct === "rope_hero") steps.push({ rope: "r_hero", from: "hero", to: "p0", kind: "rope" });
    if (d.introAct === "chain_hero") steps.push({ rope: "r_hero", from: "hero", to: "p0", kind: "chain" });

    d.intro.forEach(function (l, i) {
      var who = l[0] === "narr" ? "narr" : (l[0] === d.meet ? "npc" : l[0]);
      // Before the last line, stage the quest's signature on-site action
      if (i === d.intro.length - 1) {
        if (d.props && d.props[0] && d.meet && d.introAct !== "rope_hero" && d.introAct !== "chain_hero") {
          var px = d.props[0][1];
          steps.push({ par: [
            { walk: "npc", to: Math.max(12, px - 24), ms: 1100, thenFace: "r" },
            { walk: "hero", to: Math.max(22, px - 14), ms: 1200, thenFace: "r" }
          ] }, { emote: "npc", icon: "👉", wait: 350 });
        }
        if (d.introAct === "cart_spin") steps.push({ anim: "p0", name: "shiver", ms: 900 });
        else if (d.introAct === "crate_goo") steps.push({ fx: "goo", x: 46, y: 24, ms: 1600, wait: 350 }, { anim: "p0", name: "shiver", ms: 650 });
        else if (d.introAct === "sway") steps.push({ anim: "p0", name: "wiggle", ms: 900 });
        else if (d.introAct === "swing" && d.props && d.props[0]) {
          var sx = d.props[0][1], sy = d.props[0][2];
          steps.push(
            { par: [{ move: "p0", to: sx - 7, y: sy + 3, ms: 480 }, { rot: "p0", to: -16, ms: 480 }] },
            { par: [{ move: "p0", to: sx + 7, y: sy + 3, ms: 760 }, { rot: "p0", to: 16, ms: 760 }] },
            { par: [{ move: "p0", to: sx, y: sy, ms: 480 }, { rot: "p0", to: 0, ms: 480 }] }
          );
        } else if (d.introAct === "pulley_teeter") {
          steps.push(
            { par: [{ move: "p0", to: 54, y: 24, ms: 550 }, { move: "p1", to: 63, y: 38, ms: 550 }] },
            { par: [{ move: "p0", to: 54, y: 18, ms: 550 }, { move: "p1", to: 63, y: 44, ms: 550 }] }
          );
        } else if (d.introAct === "cliff_tug") {
          steps.push({ anim: "p1", name: "wiggle", ms: 850 });
        } else if (d.introAct === "munch" && d.mons) {
          steps.push({ par: d.mons.map(function (m, j) { return { anim: "m" + j, name: "munch", ms: 1200 }; }) });
        } else if (d.introAct === "bounce" && d.mons) {
          steps.push({ par: d.mons.map(function (m, j) { return { anim: "m" + j, name: "bounce", ms: 720 }; }) });
        } else if (d.introAct === "ice_slide") {
          steps.push({ move: "p0", to: 74, ms: 1500 });
        } else if (d.introAct === "wolf_nudge") {
          steps.push({ par: d.mons.map(function (m, j) { return { anim: "m" + j, name: "bounce", ms: 700 }; }) });
          steps.push({ move: "m0", to: 62, ms: 550 }, { move: "p0", to: 46, ms: 850 });
        } else if (d.introAct === "rail_roll") {
          steps.push({ move: "p0", to: 58, ms: 1300 });
        } else if (d.introAct === "crystal_slide") {
          steps.push({ move: "p1", to: 88, y: 12, ms: 1100 });
        }
      }
      steps.push(who === "narr" ? { narr: l[1], vo: zq.id + "_in_" + i } : { say: who, text: l[1], vo: zq.id + "_in_" + i });
    });
    steps.push({ emote: "hero", icon: "💪", wait: 650 });
    return steps;
  }

  function questOutro(zone, zq, won, rewardMsg, ctx) {
    var d = Q[zq.id];
    if (!d) return [];
    var steps = [{ bg: d.scene }];
    pushStageActors(steps, zone, zq, d, 18);
    // Hero always walks into position from the left (never teleports next to the object)
    steps.push({ add: "hero", kind: "hero", x: -8, face: "r" });

    var act = d.act;
    if (act === "pull_goo") {
      steps.push({ walk: "hero", to: 76, ms: 1300, thenFace: "l" });
      steps.push({ rope: "r_pull", from: "hero", to: "p0", kind: "rope" });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 80, ms: 1600, drag: "hero", pose: "pull" },
          { fx: "goo", x: 60, y: 24, ms: 1600 }
        ] }, { unrope: "r_pull" }, { fx: "sparkle", x: 80, y: 34 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "pull", ms: 1100 }, { anim: "p0", name: "shiver", ms: 1100 }] },
          { unrope: "r_pull" });
      }
    } else if (act === "level_sign") {
      steps.push({ walk: "hero", to: 45, ms: 1100, thenFace: "r" }, { emote: "hero", icon: "🔧", wait: 450 });
      if (won) {
        steps.push({ anim: "p0", name: "wiggle", ms: 500 }, { rot: "p0", to: 0, ms: 700 }, { fx: "sparkle", x: 59, y: 46 });
      } else {
        steps.push({ anim: "p0", name: "shiver", ms: 900 }, { rot: "p0", to: 10, ms: 400 });
      }
    } else if (act === "chase_munch") {
      steps.push({ par: [{ walk: "hero", to: 44, ms: 950 }].concat((d.mons || []).map(function (m, j) {
        return { anim: "m" + j, name: "munch", ms: 950 };
      })) });
      if (won) {
        steps.push({ par: (d.mons || []).map(function (m, j) { return { anim: "m" + j, name: "flinch", ms: 480 }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { face: "m" + j, dir: "l" }; }) });
        steps.push({ par: [{ anim: "hero", name: "hop", ms: 600 }].concat((d.mons || []).map(function (m, j) {
          return { move: "m" + j, to: 120 + j * 8, ms: 1300 + j * 180 };
        })) }, { fx: "dust", x: 76, y: 14 });
      } else {
        steps.push({ par: (d.mons || []).map(function (m, j) { return { face: "m" + j, dir: "l" }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { move: "m" + j, to: 120 + j * 6, ms: 2200 }; }) });
      }
    } else if (act === "lower_crate") {
      steps.push({ walk: "hero", to: 42, ms: 1100, thenFace: "r" }, { emote: "hero", icon: "🔧", wait: 500 });
      if (won) {
        steps.push({ move: "p0", to: 58, y: 12, ms: 1600 }, { fx: "sparkle", x: 58, y: 26 });
      } else {
        steps.push({ anim: "p0", name: "wiggle", ms: 1100 });
      }
    } else if (act === "cut_and_push") {
      if (won) {
        steps.push({ walk: "hero", to: 56, ms: 1100, thenFace: "r" }, { emote: "hero", icon: "✂️", wait: 400 },
          { unrope: "r0" }, { move: "p0", to: 68, y: 12, ms: 850 },
          { walk: "hero", to: 36, ms: 800, thenFace: "r" },
          { move: "p1", to: 60, ms: 1350, drag: "hero", pose: "lean" },
          { fx: "sparkle", x: 64, y: 26 });
      } else {
        steps.push({ walk: "hero", to: 36, ms: 1000, thenFace: "r" },
          { par: [{ anim: "hero", name: "lean", ms: 1000 }, { anim: "p1", name: "shiver", ms: 1000 }, { anim: "p0", name: "wiggle", ms: 1000 }] });
      }
    } else if (act === "chase_bounce" || act === "chase_egg") {
      steps.push({ walk: "hero", to: 46, ms: 950, thenFace: "r" });
      if (won) {
        steps.push({ par: (d.mons || []).map(function (m, j) { return { anim: "m" + j, name: "flinch", ms: 480 }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { face: "m" + j, dir: "l" }; }) });
        steps.push({ par: [{ anim: "hero", name: "hop", ms: 600 }].concat((d.mons || []).map(function (m, j) {
          return { move: "m" + j, to: 122 + j * 8, ms: 1300 + j * 180 };
        })) }, { fx: "dust", x: 78, y: 14 });
        if (act === "chase_egg") steps.push({ anim: "p0", name: "wiggle", ms: 600 });
      } else {
        steps.push({ par: (d.mons || []).map(function (m, j) { return { anim: "m" + j, name: "bounce", ms: 650 }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { face: "m" + j, dir: "l" }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { move: "m" + j, to: 122 + j * 6, ms: 2100 }; }) });
        if (act === "chase_egg") steps.push({ anim: "p0", name: "wiggle", ms: 750 });
      }
    } else if (act === "pull_sled") {
      steps.push({ walk: "hero", to: 54, ms: 1100, thenFace: "l" },
        { rope: "r_sled", from: "hero", to: "p0", kind: "rope" });
      if (won) {
        steps.push({ move: "p0", to: 76, y: 18, ms: 1700, drag: "hero", pose: "pull" },
          { unrope: "r_sled" }, { fx: "sparkle", x: 76, y: 34 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "pull", ms: 1100 }, { anim: "p0", name: "shiver", ms: 1100 }] },
          { unrope: "r_sled" });
      }
    } else if (act === "ice_trunk") {
      steps.push({ walk: "hero", to: 42, ms: 1000, thenFace: "r" });
      if (won) {
        steps.push({ walk: "hero", to: 68, ms: 900, thenFace: "l" },
          { rope: "r_trunk", from: "hero", to: "p0", kind: "rope" },
          { move: "p0", to: 78, ms: 1400, drag: "hero", pose: "pull" },
          { unrope: "r_trunk" }, { fx: "sparkle", x: 78, y: 30 });
      } else {
        steps.push({ move: "p0", to: 84, ms: 1500 });
      }
    } else if (act === "wolves_ice") {
      steps.push({ walk: "hero", to: 42, ms: 950, thenFace: "r" });
      if (won) {
        steps.push({ par: (d.mons || []).map(function (m, j) { return { anim: "m" + j, name: "flinch", ms: 480 }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { face: "m" + j, dir: "l" }; }) });
        steps.push({ par: [{ anim: "hero", name: "hop", ms: 600 }].concat((d.mons || []).map(function (m, j) {
          return { move: "m" + j, to: 122 + j * 8, y: 28, ms: 1400 + j * 180 };
        })) }, { fx: "dust", x: 78, y: 18 });
      } else {
        steps.push({ par: (d.mons || []).map(function (m, j) { return { anim: "m" + j, name: "bounce", ms: 650 }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { face: "m" + j, dir: "l" }; }) });
        steps.push({ par: (d.mons || []).map(function (m, j) { return { move: "m" + j, to: 122 + j * 6, y: 26, ms: 2000 }; }) });
      }
    } else if (act === "push_rails") {
      steps.push({ walk: "hero", to: 32, ms: 1000, thenFace: "r" });
      if (won) {
        steps.push({ move: "p0", to: 86, ms: 1600, drag: "hero", pose: "lean" },
          { par: [{ rot: "p0", to: 22, ms: 350 }, { shake: 650 }, { fx: "dust", x: 86, y: 14 }] },
          { fx: "sparkle", x: 86, y: 32 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "lean", ms: 900 }, { anim: "p0", name: "shiver", ms: 900 }] },
          { move: "p0", to: 54, ms: 700 });
      }
    } else if (act === "hold_bell") {
      steps.push({ walk: "hero", to: 44, ms: 1050, thenFace: "r" });
      if (won) {
        steps.push({ anim: "p0", name: "wiggle", ms: 650 }, { emote: "hero", icon: "✋", wait: 450 },
          { rot: "p0", to: 0, ms: 350 }, { fx: "sparkle", x: 56, y: 50 });
      } else {
        steps.push({ emote: "hero", icon: "✋", wait: 350 }, { anim: "p0", name: "wiggle", ms: 1200 });
      }
    } else if (act === "chain_and_rock") {
      steps.push({ walk: "hero", to: 54, ms: 1100, thenFace: "l" },
        { rope: "r_sled", from: "hero", to: "p0", kind: "chain" });
      if (won) {
        steps.push({ move: "p0", to: 56, y: 18, ms: 1400, drag: "hero", pose: "pull" },
          { unrope: "r_sled" },
          { walk: "hero", to: 62, ms: 700, thenFace: "r" },
          { move: "p1", to: 92, ms: 1100, drag: "hero", pose: "lean" },
          { fx: "sparkle", x: 86, y: 28 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "pull", ms: 1050 }, { anim: "p0", name: "shiver", ms: 1050 }] },
          { unrope: "r_sled" });
      }
    } else if (act === "push_pair") {
      steps.push({ walk: "hero", to: 41, ms: 1100, thenFace: "r" });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 70, ms: 1600, drag: "hero", pose: "lean" },
          { move: "p1", to: 81, ms: 1600 }
        ] }, { fx: "sparkle", x: 76, y: 30 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "lean", ms: 1000 }, { anim: "p0", name: "shiver", ms: 1000 }, { anim: "p1", name: "shiver", ms: 1000 }, { fx: "goo", x: 58, y: 24, ms: 1400 }] });
      }
    } else if (act === "catch_swing") {
      steps.push({ walk: "hero", to: 42, ms: 1100, thenFace: "r" });
      if (won) {
        steps.push({ emote: "hero", icon: "🙌", wait: 350 },
          { walk: "hero", to: 45, ms: 400, thenFace: "r" },
          { move: "p0", to: 52, y: 12, ms: 950 }, { fx: "sparkle", x: 52, y: 28 });
      } else {
        steps.push({ emote: "hero", icon: "❗", wait: 300 },
          { anim: "p0", name: "hop", ms: 400 }, { unrope: "r0" },
          { move: "p0", to: 112, y: 28, ms: 1100 });
      }
    } else if (act === "pulley_lift") {
      steps.push({ walk: "hero", to: 42, ms: 1100, thenFace: "r" }, { emote: "hero", icon: "🔧", wait: 400 });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 54, y: 46, ms: 1700 },
          { move: "p1", to: 63, y: 14, ms: 1700 }
        ] }, { fx: "sparkle", x: 54, y: 58 });
      } else {
        steps.push({ par: [{ anim: "p0", name: "wiggle", ms: 1000 }, { anim: "p1", name: "shiver", ms: 1000 }] });
      }
    } else if (act === "grab_vine") {
      steps.push({ walk: "hero", to: 52, ms: 1100, thenFace: "r" });
      if (won) {
        steps.push(
          { par: [{ move: "p0", to: 62, y: 32, ms: 650 }, { rot: "p0", to: -12, ms: 650 }] },
          { emote: "hero", icon: "✂️", wait: 350 }, { unrope: "r0" },
          { par: [{ move: "p0", to: 64, y: 12, ms: 700 }, { rot: "p0", to: 0, ms: 700 }] },
          { fx: "sparkle", x: 64, y: 26 });
      } else {
        steps.push({ anim: "hero", name: "lean", ms: 450 },
          { par: [{ move: "p0", to: 76, y: 44, ms: 650 }, { rot: "p0", to: 18, ms: 650 }] },
          { fx: "dust", x: 70, y: 24 });
      }
    } else if (act === "cliff_pulley") {
      steps.push({ walk: "hero", to: 34, ms: 1050, thenFace: "r" });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 58, ms: 1600, drag: "hero", pose: "lean" },
          { move: "p1", to: 76, y: 2, ms: 1600 }
        ] }, { fx: "sparkle", x: 76, y: 18 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "lean", ms: 900 }, { anim: "p0", name: "shiver", ms: 900 }, { anim: "p1", name: "wiggle", ms: 900 }] },
          { fx: "dust", x: 76, y: 26 });
      }
    } else if (act === "pull_sled_train") {
      steps.push({ walk: "hero", to: 54, ms: 1100, thenFace: "l" },
        { rope: "r_sled", from: "hero", to: "p0", kind: "rope" });
      if (won) {
        steps.push({ move: "p0", to: 70, ms: 1700, drag: ["hero", "p1"], pose: "pull" },
          { unrope: "r_sled" }, { fx: "sparkle", x: 70, y: 28 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "pull", ms: 1100 }, { anim: "p0", name: "shiver", ms: 1100 }, { anim: "p1", name: "shiver", ms: 1100 }] },
          { unrope: "r_sled" });
      }
    } else if (act === "hoist_lift") {
      steps.push({ walk: "hero", to: 58, ms: 1100, thenFace: "r" });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 58, y: 40, ms: 1700 },
          { move: "hero", to: 58, y: 40, ms: 1700 }
        ] }, { fx: "sparkle", x: 58, y: 54 });
      } else {
        steps.push({ par: [{ anim: "p0", name: "shiver", ms: 850 }, { anim: "hero", name: "flinch", ms: 480 }] },
          { walk: "hero", to: 34, ms: 700, thenFace: "r" });
      }
    } else if (act === "open_gate") {
      steps.push({ walk: "hero", to: 42, ms: 1100, thenFace: "r" }, { emote: "hero", icon: "🔧", wait: 400 });
      if (won) {
        steps.push({ move: "p0", to: 58, y: 40, ms: 1500 }, { fx: "sparkle", x: 58, y: 30 });
      } else {
        steps.push({ par: [{ rot: "p0", to: 14, ms: 400 }, { shake: 450 }, { anim: "p0", name: "shiver", ms: 900 }] });
      }
    } else if (act === "rescue_basket") {
      steps.push({ walk: "hero", to: 28, ms: 1100, thenFace: "r" },
        { emote: "hero", icon: "✂️", wait: 350 }, { unrope: "r1" });
      if (won) {
        steps.push(
          { par: [{ move: "p0", to: 36, y: 26, ms: 850 }, { rot: "p0", to: -14, ms: 850 }] },
          { unrope: "r0" },
          { par: [{ move: "p0", to: 36, y: 12, ms: 550 }, { rot: "p0", to: 0, ms: 550 }] },
          { fx: "sparkle", x: 36, y: 28 });
      } else {
        steps.push(
          { par: [{ move: "p0", to: 52, y: 24, ms: 650 }, { rot: "p0", to: 14, ms: 650 }] },
          { par: [{ move: "p0", to: 40, y: 32, ms: 550 }, { rot: "p0", to: -8, ms: 550 }] },
          { fx: "dust", x: 46, y: 28 });
      }
    } else if (act === "drive_bank") {
      steps.push({ walk: "hero", to: 42, ms: 950, thenFace: "r" });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 84, y: 24, ms: 1600 },
          { move: "hero", to: 74, y: 20, ms: 1600 },
          { anim: "hero", name: "lean", ms: 1600 },
          { rot: "p0", to: -15, ms: 1600 }
        ] }, { fx: "sparkle", x: 84, y: 38 });
      } else {
        steps.push({ par: [{ anim: "hero", name: "lean", ms: 700 }, { rot: "p0", to: 10, ms: 400 }, { shake: 450 }] },
          { anim: "p0", name: "shiver", ms: 700 }, { fx: "dust", x: 52, y: 20 });
      }
    } else if (act === "chain_hoard") {
      steps.push({ walk: "hero", to: 62, ms: 1100, thenFace: "l" },
        { rope: "r_chest", from: "hero", to: "p0", kind: "chain" });
      if (won) {
        steps.push({ par: [
          { move: "p0", to: 68, ms: 1400, drag: "hero", pose: "pull" },
          { move: "p1", to: 90, y: 12, ms: 1200 }
        ] }, { unrope: "r_chest" }, { fx: "sparkle", x: 68, y: 30 });
      } else {
        steps.push({ par: [
          { anim: "hero", name: "pull", ms: 1050 },
          { anim: "p0", name: "shiver", ms: 1050 },
          { move: "p1", to: 94, y: 10, ms: 1200 }
        ] }, { unrope: "r_chest" });
      }
    }

    if (won) {
      if (d.meet) steps.push({ anim: "npc", name: "hop", ms: 600 }, { say: "npc", text: d.thanks, vo: zq.id + "_win" });
      else steps.push({ narr: d.thanks, vo: zq.id + "_win" });
    } else {
      if (d.meet) steps.push({ say: "npc", text: d.sorry, vo: zq.id + "_fail" });
      else steps.push({ narr: d.sorry, vo: zq.id + "_fail" });
    }
    // report: the guild counter for the town zones, the guild's messenger pigeon further away
    var near = zone === "slime" || zone === "goblin";
    if (near) {
      steps.push({ bg: "guild_hall" }, { remove: "hero" }, { remove: "npc" });
      (d.props || []).forEach(function (p, i) { steps.push({ remove: "p" + i }); });
      (d.mons || []).forEach(function (m, i) { steps.push({ remove: "m" + i }); });
      steps.push({ add: "mew", kind: "npc", ref: "mew", x: 74, face: "l" }, { add: "hero", kind: "hero", x: -8 }, { walk: "hero", to: 56, ms: 1600 });
      if (won) {
        steps.push({ say: "mew", text: "เควส \"" + zq.title + "\" เสร็จเรียบร้อยจ้ะ!", vo: zq.id + "_report" },
          { fx: "stamp", text: "สำเร็จ", x: 64, y: 66, ms: 2200, wait: 900 });
        if (rewardMsg) steps.push({ fx: "card", text: rewardMsg, x: 50, y: 66, ms: 2600 }, { say: "mew", text: "นี่รางวัลของเจ้าจ้ะ เก่งมาก!", vo: "report_reward" });
      } else {
        steps.push({ say: "mew", text: "ไม่เป็นไรจ้ะ เควสนี้พลาดไปนิด คราวหน้าเอาใหม่นะ", vo: "report_fail" });
      }
    } else {
      steps.push({ narr: won ? "นกพิราบสื่อสารของกิลด์บินมารับรายงานเควส" : "นกพิราบสื่อสารของกิลด์บินมารับรายงาน…", vo: won ? "report_bird" : "report_bird_fail" });
      if (won) {
        steps.push({ fx: "stamp", text: "สำเร็จ", x: 64, y: 66, ms: 2200, wait: 900 });
        if (rewardMsg) steps.push({ fx: "card", text: rewardMsg, x: 50, y: 66, ms: 2600, wait: 1800 });
      }
    }
    return steps;
  }

  // Back at the guild after a zone boss: Chief Brun stamps the new rank.
  var BOSS_NAME = { slime: "ราชาสไลม์", goblin: "ราชาก๊อบลิน", fenrir: "เฟนริล", orc: "จอมทัพออร์ค", dragon: "แม่มังกร" };
  var ZONE_BG = { slime: "farm", goblin: "forest", fenrir: "mountain", orc: "fortress", dragon: "volcano" };
  var ZONE_SET = { slime: ["veg_rows"], goblin: [], fenrir: ["ice_lake"], orc: ["fort_hall"], dragon: ["lava_pit"] };
  var BOSS_SIZE = { slime: 1.48, goblin: 1.48, fenrir: 1.55, orc: 1.55, dragon: 1.65 };

  function bossRef(zone) {
    var st = (DH.STAGES || []).filter(function (s) { return s.monsterId === zone; })[0] || (DH.STAGES && DH.STAGES[0]) || { monsterId: zone, sprite: "" };
    return Object.assign({ id: st.monsterId || zone }, st, { name: BOSS_NAME[zone] || st.name });
  }

  function zoneNpcList(zone, flee) {
    if (flee && zone === "fenrir") return ["cheche"];
    var info = DH.NPCS && DH.NPCS.forStage ? DH.NPCS.forStage(zone) : null;
    if (!info || !info.members || !info.members.length) return ["mew"];
    return info.members.map(function (m) { return m.id; });
  }

  // ---------------------------------------------------------------- zone boss intro (all 5 zones)
  function bossIntro(zone, ctx) {
    var n = (ctx && ctx.name) || "นักผจญภัย";
    var bg = ZONE_BG[zone] || "farm";
    var bName = BOSS_NAME[zone] || "บอสเขต";
    var sz = BOSS_SIZE[zone] || 1.6;
    var isDragon = zone === "dragon";
    var D = {
      slime: {
        npc: "uncle_goat",
        narr: "กลางทุ่งเมือกท้ายฟาร์ม พื้นดินสั่นสะเทือนอย่างรุนแรง!",
        boss: ["ป่าทางเหนือไหม้หมดแล้ว… ฝูงข้าหิวโซ ข้าไม่ยอมถอยจากแปลงผักนี้!"],
        reply: ["npc", "นั่นไงหัวโจกตัวใหญ่! ช่วยไล่มันไปจากฟาร์มที นักผจญภัย!"]
      },
      goblin: {
        npc: "squirrel_chief",
        narr: "ลึกเข้าไปในป่ากับดัก เสียงหัวเราะแหลมดังก้องลงมาจากยอดสน",
        boss: ["ฮิฮิ! เกล็ดแดงจากทางเหนือขายได้ราคาดี ใครขวางข้าจะจับแขวนให้หมด!"],
        reply: ["npc", "เจ้านั่นแหละที่ตัดเชือกหมู่บ้านเรา ระวังกับดักของมันด้วยนะ!"]
      },
      fenrir: {
        npc: "",
        narr: "ลมหิมะพัดกระหน่ำหน้าทางขึ้นยอดเขา เสียงคำรามก้องสะท้อนไปทั่วหุบผา",
        boss: ["แกร๊วว… กลับไปซะ! ทางเหนือมีแต่เปลวไฟ ข้าจะไม่ให้ใครผ่านไปตาย!"],
        reply: ["narr", "ดวงตาของเฟนริลเต็มไปด้วยความกลัว แต่ต้องผ่านไปช่วยปาร์ตี้ดาบเงินให้ได้!"]
      },
      orc: {
        npc: "brun",
        narr: "ประตูเหล็กกลางป้อมทุ่งเถ้าเปิดออก เสียงเครื่องจักรศึกดังสนั่น",
        boss: ["ไข่มังกรใบนี้คือกุญแจของข้า! ตราบใดที่ข้าถือมันไว้ มังกรก็ต้องฟังข้า!"],
        reply: ["npc", "ออร์คโง่เอ๊ย… เจ้าขโมยไข่มาทำลายทั้งเมือง! ลุยเลย " + n + "!"]
      },
      dragon: {
        npc: "brun",
        narr: "เหนือบ่อลาวา กรงไข่มังกรห้อยต่องแต่งท่ามกลางเปลวไฟร้อนระอุ",
        boss: [
          "คืนลูกข้ามา!! ใครก็ตามที่เข้าใกล้ จะถูกเผาเป็นเถ้า!",
          "โฮกกก!! พวกเจ้าเอาไข่ของข้าไปซ่อนไว้ที่ไหน!!"
        ],
        reply: ["npc", "นางคลั่งจนไม่ฟังใครแล้ว! ทำให้แม่มังกรสงบลง แล้วเราค่อยคืนไข่ให้!"]
      }
    }[zone] || {};

    var s = [{ bg: bg }];
    pushSets(s, ZONE_SET[zone]);
    if (isDragon) {
      s.push({ add: "cage", kind: "prop", ref: "cage", x: 54, y: 38 },
        { rope: "c1", from: "cage", to: [47, 67], kind: "chain" },
        { rope: "c2", from: "cage", to: [61, 67], kind: "chain" });
    }
    if (D.npc) s.push({ add: "npc", kind: "npc", ref: D.npc, x: 16, face: "r" });
    var heroX = D.npc ? 31 : 28;
    s.push({ add: "hero", kind: "hero", x: -8 }, { walk: "hero", to: heroX, ms: 1600 });
    if (D.narr) s.push({ narr: D.narr, vo: "boss_" + zone + "_in_0" });
    if (isDragon) {
      s.push({ par: [{ shake: 1200 }, { cam: { zoom: 1.1, x: -4 }, ms: 1200 }] });
    } else {
      s.push({ shake: 700 });
    }
    // Monster sprites already face left natively, so face:"r" keeps them facing the hero without mirroring.
    s.push({
      par: [
        { add: "boss", kind: "mon", ref: bossRef(zone), name: bName, x: isDragon ? 72 : 74, y: 12, size: sz, face: "r" },
        { fx: "dust", x: isDragon ? 72 : 74, y: 14 }
      ]
    });
    s.push({ par: [
      { anim: "boss", name: "bounce", ms: 720 },
      { anim: "hero", name: "flinch", ms: 500 },
      { move: "hero", to: heroX - 4, ms: 420 }
    ] });
    s.push({ title: isDragon ? "บอสใหญ่ · สอบแรงก์ S" : "บอสเขต", sub: bName, ms: isDragon ? 2400 : 2000 });
    (D.boss || []).forEach(function (line, i) {
      s.push({ say: "boss", text: line, vo: "boss_" + zone + "_in_" + (i + 1) });
    });
    if (isDragon) s.push({ cam: { zoom: 1, x: 0 }, ms: 600 });
    if (D.reply) {
      var rVo = "boss_" + zone + "_in_" + ((D.boss || []).length + 1);
      s.push(D.reply[0] === "narr"
        ? { narr: D.reply[1], vo: rVo }
        : { say: D.reply[0], text: D.reply[1], vo: rVo });
    }
    s.push({ par: [{ walk: "hero", to: D.npc ? 42 : 39, ms: 850 }, { emote: "hero", icon: isDragon ? "🔥" : "⚔️", wait: 400 }] });
    return s;
  }

  // ---------------------------------------------------------------- after-boss film (zones 1-4; dragon uses ending)
  function bossDown(zone, ctx) {
    ctx = ctx || {};
    var bg = ZONE_BG[zone] || "farm";
    var bName = BOSS_NAME[zone] || "บอสเขต";
    var sz = BOSS_SIZE[zone] || 1.6;
    var npcs = zoneNpcList(zone, false);
    var LINES = {
      slime: [
        "ราชาสไลม์ยอมพาฝูงถอยไปกินหญ้าที่ทุ่งร้างแล้ว!",
        "ฟาร์มของข้ารอดแล้ว ขอบใจเจ้ามาก กิลด์ต้องเลื่อนแรงก์ให้เจ้าแน่!"
      ],
      goblin: [
        "ราชาก๊อบลินร่วงจากกับดักตัวเอง ชาวบ้านกระรอกปลอดภัยทุกคน!",
        "เกล็ดแดงที่ตกอยู่นี่ทั้งอุ่นทั้งใหญ่… มันต้องมาจากทางเหนือแน่ ๆ"
      ],
      fenrir: [
        "เฟนริลสงบลงแล้วพาเจ้ามาเจอพวกเราในซอกหิน… ขอบใจที่ช่วยลากลงเขา",
        "รีบกลับไปบอกหัวหน้าบรุนเถอะ… แม่มังกรเพลิงทางเหนือตื่นแล้ว!"
      ],
      orc: [
        "เครื่องจักรสงครามพังหมดแล้ว จอมทัพออร์คทรุดลงต่อหน้าเจ้า!",
        "แต่ลูกน้องมันหอบไข่มังกรหนีไปทางภูเขาไฟแล้ว รีบตามไป!"
      ],
      dragon: [
        "แม่มังกรสงบลงและได้ไข่คืนแล้ว สันติสุขกลับคืนสู่เมืองลมอุ่น!"
      ]
    }[zone] || ["จัดการบอสได้สำเร็จแล้ว!"];

    var s = [{ bg: bg }];
    pushSets(s, ZONE_SET[zone]);
    s.push(
      { add: "hero", kind: "hero", x: 34, face: "r" },
      { add: "boss", kind: "mon", ref: bossRef(zone), name: bName, x: 74, y: 12, size: sz, face: "r" },
      { par: [{ anim: "boss", name: "shiver", ms: 800 }, { shake: 450 }] },
      { par: [{ fx: "dust", x: 74, y: 14 }, { fx: "sparkle", x: 72, y: 34 }] },
      { remove: "boss" },
      { wait: 350 }
    );
    if (npcs.length === 1) {
      s.push({ add: "npc", kind: "npc", ref: npcs[0], x: 108, face: "l" },
        { walk: "npc", to: 66, ms: 1500, thenFace: "l" },
        { anim: "npc", name: "hop", ms: 550 });
    } else {
      var walkSteps = [];
      npcs.forEach(function (ref, i) {
        var id = i === 0 ? "npc" : "npc" + i;
        s.push({ add: id, kind: "npc", ref: ref, x: 106 + i * 12, face: "l" });
        walkSteps.push({ walk: id, to: 62 + i * 12, ms: 1500 + i * 200, thenFace: "l" });
      });
      s.push({ par: walkSteps });
    }
    LINES.forEach(function (line, i) {
      s.push({ say: "npc", text: line, vo: "boss_" + zone + "_down_" + (i + 1) });
    });
    if (ctx.heal) {
      s.push({ par: [
        { fx: "card", text: "❤️ หัวใจ +1 (" + (ctx.hearts || 0) + "/" + (ctx.max || 3) + ")", x: 50, y: 62, ms: 2600, wait: 2000 },
        { fx: "sparkle", x: 34, y: 38, ms: 1600 }
      ] });
    }
    return s;
  }

  // ---------------------------------------------------------------- boss escapes film (zones 1-4)
  function bossFlee(zone, ctx) {
    var bg = ZONE_BG[zone] || "farm";
    var bName = BOSS_NAME[zone] || "บอสเขต";
    var sz = BOSS_SIZE[zone] || 1.6;
    var npcRef = zoneNpcList(zone, true)[0];
    var LINES = {
      slime: [
        "ราชาสไลม์ไหลหนีไปพร้อมฝูง ทิ้งทางเมือกยาวเหยียดเลย!",
        "มันขู่ว่าจะกลับมากินใหม่… รีบกลับกิลด์ไปตั้งหลักกันเถอะ"
      ],
      goblin: [
        "ราชาก๊อบลินโหนเชือกหนีขึ้นยอดไม้พร้อมถุงเกล็ดแดงไปแล้ว!",
        "มันบอกทางเหนือยังมีอีกเพียบ… เรื่องนี้ไม่ธรรมดาแน่ ๆ"
      ],
      fenrir: [
        "เฟนริลกระโจนหนีขึ้นเขาไปแล้ว! ดูไกล ๆ สิ มีควันดำจากป่าที่ไหม้!",
        "ต้องมีใครสักคนรู้ว่าเกิดอะไรขึ้น รีบกลับไปรายงานกิลด์เถอะ"
      ],
      orc: [
        "จอมทัพออร์คขี่เครื่องจักรที่เหลือหนีไปทางภูเขาไฟพร้อมไข่มังกรแล้ว!",
        "รีบตามมันไปที่รังมังกร อย่าให้มันใช้ไข่บังคับแม่มังกรได้เด็ดขาด!"
      ],
      dragon: [
        "แม่มังกรบินกลับเข้าถ้ำลาวาไปแล้ว ต้องเตรียมตัวให้พร้อมกว่านี้!"
      ]
    }[zone] || ["บอสหนีไปได้แล้ว รีบกลับกิลด์ไปตั้งหลักกันเถอะ!"];

    var s = [{ bg: bg }];
    pushSets(s, ZONE_SET[zone]);
    s.push(
      { add: "hero", kind: "hero", x: 34, face: "r" },
      { add: "boss", kind: "mon", ref: bossRef(zone), name: bName, x: 72, y: 12, size: sz, face: "r" },
      { par: [{ shake: 500 }, { anim: "boss", name: "shiver", ms: 500 }] },
      { face: "boss", dir: "l" },
      { par: [{ move: "boss", to: 122, ms: 1300 }, { fx: "dust", x: 74, y: 14 }] },
      { remove: "boss" },
      { add: "npc", kind: "npc", ref: npcRef, x: -8, face: "r" },
      { walk: "npc", to: 18, ms: 1200, thenFace: "r" },
      { emote: "npc", icon: "😰", wait: 350 }
    );
    LINES.forEach(function (line, i) {
      s.push({ say: "npc", text: line, vo: "boss_" + zone + "_flee_" + (i + 1) });
    });
    return s;
  }

  function rankUp(zone, from, to, ctx) {
    var promoted = from !== to;
    var s = [
      { bg: "guild_hall" },
      { add: "brun", kind: "npc", ref: "brun", x: 72, face: "l" },
      { add: "mew", kind: "npc", ref: "mew", x: 86, face: "l" },
      { add: "hero", kind: "hero", x: -8 },
      { walk: "hero", to: 52, ms: 1800 }
    ];
    if (promoted) {
      s.push({ say: "brun", text: "ได้ข่าวแล้ว เจ้าจัดการ" + (BOSS_NAME[zone] || "บอส") + "ได้สำเร็จ", vo: "rank_" + to + "_1" },
        { say: "brun", text: "ตั้งแต่วันนี้ เจ้าคือนักผจญภัยแรงก์ " + to, vo: "rank_" + to + "_2" },
        { fx: "card", text: "🪪 " + (ctx.name || "นักผจญภัย") + " · แรงก์ " + from + " → " + to, x: 50, y: 66, ms: 3000, wait: 400 },
        { fx: "stamp", text: "แรงก์ " + to, x: 66, y: 58, ms: 2400, wait: 900 },
        { anim: "mew", name: "hop", ms: 600 },
        { say: "mew", text: "ยินดีด้วยจ้ะ! เควสของเขตถัดไปรออยู่บนบอร์ดแล้วนะ", vo: "rank_mew" });
    } else {
      s.push({ say: "brun", text: "บอสหนีไปได้… แต่เจ้ากลับมาอย่างปลอดภัย นั่นสำคัญที่สุด", vo: "rank_same_1" },
        { say: "mew", text: "พักให้หายเหนื่อยก่อนนะจ๊ะ แล้วค่อยไปเขตถัดไป", vo: "rank_same_2" });
    }
    return s;
  }

  // ---------------------------------------------------------------- ending film after calming the dragon (T44)
  function ending(ctx) {
    ctx = ctx || {};
    var n = ctx.name || "นักผจญภัย";
    var rf = ctx.rankFrom || "B";
    var props = DH.PROP_SPRITES || {};
    var eggProp = props.egg ? "egg" : (props.dragon_egg ? "dragon_egg" : null);
    var npcList = (DH.NPCS && DH.NPCS.list) || {};
    var crowd = [
      { id: "uncle_goat", x: 11, face: "r" },
      { id: "squirrel_chief", x: 21, face: "r" },
      { id: "cheche", x: 31, face: "r" },
      { id: "brun", x: 64, face: "l" },
      { id: "mew", x: 76, face: "l" },
      { id: "silver_fox", x: 88, face: "l" }
    ].filter(function (c) { return !!npcList[c.id]; });

    var openCage = [{ unrope: "c1" }, { unrope: "c2" }, { remove: "cage" }, { fx: "sparkle", x: 54, y: 38 }];
    if (eggProp) openCage.push({ add: "egg", kind: "prop", ref: eggProp, x: 54, y: 12, size: 0.9 });

    var flyAway = [
      { face: "dragon", dir: "l" },
      { move: "dragon", to: 124, y: 74, ms: 1600 },
      { fx: "sparkle", x: 64, y: 38 }
    ];
    if (eggProp) flyAway.push({ move: "egg", to: 114, y: 66, ms: 1600 });

    var clearVolcano = [{ bg: "guild_hall" }, { remove: "dragon" }, { remove: "hero" }];
    if (eggProp) clearVolcano.push({ remove: "egg" });

    var addCrowd = crowd.map(function (c) {
      return { add: c.id, kind: "npc", ref: c.id, x: c.x, face: c.face };
    });
    addCrowd.push({ add: "hero", kind: "hero", x: -8, face: "r" });

    var cheer = crowd.map(function (c) { return { anim: c.id, name: "hop", ms: 650 }; });
    cheer.push({ fx: "sparkle", x: 45, y: 46 });

    return [
      { bg: "volcano" },
      { set: "lava_pit" },
      { par: [
        { add: "hero", kind: "hero", x: 26, face: "r" },
        { add: "dragon", kind: "mon", ref: bossRef("dragon"), name: BOSS_NAME.dragon, x: 74, y: 12, size: BOSS_SIZE.dragon, face: "r" },
        { add: "cage", kind: "prop", ref: "cage", x: 54, y: 38 }
      ] },
      { par: [
        { rope: "c1", from: "cage", to: [47, 67], kind: "chain" },
        { rope: "c2", from: "cage", to: [61, 67], kind: "chain" }
      ] },
      { anim: "dragon", name: "shiver", ms: 850 },
      { narr: "แม่มังกรหมดแรงสู้ ลมหายใจเพลิงค่อย ๆ สงบลง…", vo: "ending_1" },
      { par: [{ walk: "hero", to: 43, ms: 850 }, { emote: "hero", icon: "🔓", wait: 400 }] },
      { par: openCage },
      { par: [{ move: "dragon", to: 62, ms: 800 }, { emote: "dragon", icon: "❤️", wait: 400 }] },
      { narr: "เจ้าปลดกรงวางไข่คืนตรงหน้า แม่มังกรโอบลูกไว้แนบอกอย่างแผ่วเบา", vo: "ending_2" },
      { par: flyAway },
      { narr: "แม่มังกรคาบไข่บินกลับรัง ป่าทางเหนือเริ่มงอกใหม่ และฝูงสไลม์ก็ค่อย ๆ ไหลกลับบ้าน", vo: "ending_3" },
      { par: clearVolcano },
      { par: addCrowd },
      { walk: "hero", to: 45, ms: 1300 },
      { par: cheer },
      { say: "mew", text: "ยินดีต้อนรับกลับกิลด์จ้ะ! ทุกคนมารอแสดงความยินดีกันเต็มเลย!", vo: "ending_4" },
      { say: "brun", text: "เจ้าไม่ได้ชนะเพราะดาบ แต่เพราะมองออกว่าแรงไหนกระทำกับอะไร", vo: "ending_5" },
      { say: "brun", text: "ยินดีด้วย " + n + " — นักผจญภัยแรงก์ S ของเมืองลมอุ่น!", vo: "ending_6" },
      { fx: "card", text: "🪪 " + n + " · แรงก์ " + rf + " → S", x: 50, y: 66, ms: 3200, wait: 600 },
      { fx: "stamp", text: "แรงก์ S", x: 66, y: 58, ms: 2600, wait: 1500 },
      { title: "จบภาคที่ 1", sub: "ตำนานกิลด์นักผจญภัย · ยังมีต่อ…", ms: 3400 }
    ];
  }

  DH.CUTSCENES = {
    prologue: prologue, questIntro: questIntro, questOutro: questOutro,
    bossIntro: bossIntro, bossDown: bossDown, bossFlee: bossFlee,
    rankUp: rankUp, ending: ending, quests: Q
  };
})();
