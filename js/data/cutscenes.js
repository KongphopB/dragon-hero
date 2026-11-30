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

  // ---------------------------------------------------------------- quests
  // Per quest: where it happens, who meets the hero there, the props, what the hero does, and the lines.
  //   meet: on-site NPC (may differ from the board poster)   props: [[id, x, y]]   act: what plays after a success
  var Q = {
    z1_veg_cart: { scene: "farm", meet: "uncle_goat", props: [["cart", 62, 12]], puddle: 62,
      intro: [["uncle_goat", "โอ้ มาแล้วหรือ นักผจญภัยจากกิลด์!"], ["uncle_goat", "เกวียนผักของข้าติดอยู่กลางแอ่งเมือกนี่แหละ ลื่นจนล้อหมุนฟรี"], ["uncle_goat", "ช่วยลากมันออกมาที ผักจะเน่าหมดแล้ว!"]],
      act: "push", thanks: "ฮ่า ๆ ออกมาแล้ว! ผักรอดทั้งคัน ขอบใจมากนะ นักผจญภัย!", sorry: "ขยับได้นิดเดียว… ไม่เป็นไร เดี๋ยวข้าไปตามเพื่อนบ้านมาช่วยลากต่อ" },
    z1_shop_sign: { scene: "guild_front", meet: "mew", props: [["shop_sign", 74, 44]],
      intro: [["mew", "มาทางนี้จ้ะ ตรงข้างกิลด์นี่เอง"], ["mew", "ป้ายร้านอันนี้ห้อยเบี้ยวมาสามวันแล้ว ลูกค้าบ่นกันใหญ่"], ["mew", "ช่วยดูหน่อยว่าเชือกดึงไปทางไหน แล้วจัดให้ตรงที"]],
      act: "fix", thanks: "ตรงเป๊ะเลย! เก่งมากจ้ะ ป้าแถมขนมให้หนึ่งห่อ", sorry: "ยังเอียงนิด ๆ แต่ไม่เป็นไรจ้ะ เดี๋ยวป้าจัดการต่อเอง" },
    z1_slime_swarm: { scene: "farm", meet: "uncle_goat", mons: [[72, 1], [82, 0.9], [90, 1]],
      intro: [["uncle_goat", "ดูนั่นสิ! ฝูงลูกสไลม์กำลังกินแปลงผักกาดของข้า!"], ["uncle_goat", "ปีนี้มันมาเยอะผิดปกติ ไล่พวกมันออกไปที!"]],
      act: "chase", thanks: "แปลงผักรอดแล้ว! เจ้านี่ใช้ได้เลยนะ", sorry: "มันกินไปเกือบครึ่งแปลง… แต่ก็ยังดีกว่าไม่เหลือ" },

    z2_squirrel_lift: { scene: "forest", meet: "squirrel_chief", props: [["veg_crate", 80, 46]],
      intro: [["squirrel_chief", "นักผจญภัยจากกิลด์! ขอบคุณที่มานะ"], ["squirrel_chief", "ก๊อบลินตัดเชือกลิฟต์ ชาวบ้านติดอยู่บนต้นไม้ลงมาไม่ได้เลย"], ["squirrel_chief", "ช่วยต่อเชือกลิฟต์ลังนี้ให้ทีเถอะ"]],
      act: "lower", thanks: "ลิฟต์กลับมาใช้ได้แล้ว! ทั้งหมู่บ้านขอบคุณเจ้ามาก", sorry: "ใช้ได้แต่ยังโคลงเคลง… เดี๋ยวพวกเราค่อย ๆ ปีนลงเองก็ได้" },
    z2_stolen_goods: { scene: "forest", meet: "cheche", props: [["sack", 74, 48], ["chest", 88, 12]],
      intro: [["cheche", "ดูสิ! ก๊อบลินเอากระสอบเสบียงของข้าไปแขวนไว้บนกิ่งไม้"], ["cheche", "หีบสินค้าก็ถูกลากมาทิ้งไว้ตรงนั้นอีกใบ"], ["cheche", "เอาคืนมาให้ข้าที แล้วข้าจะตอบแทนอย่างงาม"]],
      act: "lower", thanks: "ของครบ! ข้าไม่ลืมบุญคุณเจ้าแน่", sorry: "ได้คืนมาบางส่วน… ช่างเถอะ ยังดีกว่าเสียหมด" },
    z2_goblin_scout: { scene: "forest", meet: "squirrel_chief", mons: [[76, 1], [88, 0.9]],
      intro: [["squirrel_chief", "ระวัง! ก๊อบลินสอดแนมซุ่มอยู่ตรงนั้น"], ["squirrel_chief", "พวกมันวางกับดักไว้ตามทางเต็มไปหมด ไล่มันไปที!"]],
      act: "chase", thanks: "มันหนีไปแล้ว! ตอนนี้ชาวบ้านเดินป่าได้อย่างปลอดภัย", sorry: "มันปีนหนีขึ้นยอดไม้ไป แต่กับดักบางอันยังอยู่ ระวังด้วยนะ" },

    z3_supply_sled: { scene: "mountain", meet: "cheche", props: [["sled", 42, 12]],
      intro: [["cheche", "เลื่อนเสบียงนี้ต้องถึงจุดพักบนเขาก่อนพายุจะมา"], ["cheche", "ทางขึ้นมีทั้งลานหิมะกับลาดน้ำแข็ง ระวังลื่นนะ"]],
      act: "haul", thanks: "ทันพายุพอดี! นี่ค่าจ้างของเจ้า ข้าจ่ายเต็ม", sorry: "ไปถึงช้าไปหน่อย เสบียงเปียกหิมะไปบางส่วน" },
    z3_silver_trail: { scene: "mountain", meet: "", props: [["trunk", 70, 12], ["lantern", 30, 50]],
      intro: [["narr", "รอยเท้าของปาร์ตี้ดาบเงินพาขึ้นไปบนเขา แล้วหายไปในหิมะ"], ["narr", "บนทะเลสาบน้ำแข็งข้างหน้า… มีหีบเดินทางของพวกเขาค้างอยู่"]],
      act: "haul", thanks: "เจอหีบของปาร์ตี้ดาบเงินแล้ว แต่ไม่เจอตัวพวกเขา… รอยเท้ามุ่งขึ้นไปทางยอดเขา", sorry: "หิมะกลบรอยเท้าไปเกือบหมด แต่ยังพอเห็นทางขึ้นเขาอยู่" },
    z3_snow_wolves: { scene: "mountain", meet: "", mons: [[74, 1], [86, 0.9]],
      intro: [["narr", "ฝูงหมาป่าหิมะลงมาจากยอดเขา"], ["narr", "ดวงตาของพวกมันไม่ได้ดุร้าย… แต่หวาดกลัวอะไรบางอย่าง"]],
      act: "chase", thanks: "ฝูงหมาป่าหิมะถอยหนีขึ้นเขา เหมือนกำลังหนีอะไรที่น่ากลัวกว่า", sorry: "หมาป่าหิมะวิ่งหนีกระเจิงไปเอง ทิ้งรอยเท้าขึ้นไปทางยอดเขา" },

    z4_mine_cart: { scene: "fortress", meet: "cheche", props: [["mine_cart", 64, 12]],
      intro: [["cheche", "ชู่ว์… รถเหมืองขนอาวุธของออร์คกำลังมาแล้ว"], ["cheche", "ดันมันออกนอกรางให้พัง แล้วออร์คจะส่งอาวุธเข้าป้อมไม่ได้"]],
      act: "push", thanks: "สำเร็จ! รีบไปเถอะ ก่อนออร์คจะรู้ตัว", sorry: "หยุดได้แค่บางคัน… อาวุธบางส่วนหลุดเข้าป้อมไปแล้ว" },
    z4_fort_traps: { scene: "fortress", meet: "brun", props: [["bell", 70, 50]],
      intro: [["brun", "ในป้อมมีระฆังเตือนภัยกับลูกตุ้มกับดักเต็มไปหมด"], ["brun", "ปลดให้หมด อย่าให้มันส่งเสียงแม้แต่นิดเดียว"]],
      act: "fix", thanks: "ดีมาก เงียบกริบ ตอนนี้พวกเราบุกได้แล้ว", sorry: "ยังเหลือกับดักอีกบางจุด ไม่เป็นไร เดินอ้อมเอา" },
    z4_orc_guard: { scene: "fortress", meet: "brun", mons: [[76, 1], [88, 0.9]],
      intro: [["brun", "ทหารยามออร์คเฝ้าลานเครื่องยิงหินอยู่สองตัว"], ["brun", "เตรียมตัวให้ดี ผ่านพวกมันไปให้ได้ก่อนมืด!"]],
      act: "chase", thanks: "ฝีมือไม่เลว ประตูห้องจอมทัพเปิดแล้ว", sorry: "พวกมันวิ่งไปรายงาน ต้องรีบหน่อยแล้ว" },

    z5_open_path: { scene: "volcano", meet: "silver_rhino", props: [["shield_sled", 40, 12], ["lava_rock", 76, 12]],
      intro: [["silver_rhino", "ลาวาเริ่มทะลักแล้ว!"], ["silver_rhino", "ช่วยข้าลากคนเจ็บขึ้นไปก่อน แล้วค่อยดันหินที่ขวางทางลงรังออก"]],
      act: "haul", thanks: "ขอบใจ… เจ้าแข็งแกร่งขึ้นมากจริง ๆ นะ มือใหม่", sorry: "ทางเปิดได้แคบ ๆ พอเดินเบียดลงไปได้ ไปกันเถอะ" },
    z5_hoard: { scene: "volcano", meet: "cheche", props: [["chest_gold", 62, 12], ["crystal_shard", 80, 12]],
      intro: [["cheche", "สมบัติกับคริสตัลพวกนี้ต้องออกไปก่อนลาวาจะกลืน"], ["cheche", "ข้าไม่ได้โลภนะ! ข้าห่วงสมบัติ… แค่นั้นเอง"]],
      act: "haul", thanks: "ปลอดภัยแล้ว! ครึ่งหนึ่งข้าจะคืนให้แม่มังกร… สัญญา", sorry: "ขนออกมาได้บางส่วน ที่เหลือจมหายไปในลาวาแล้ว" },
    z5_egg_carrier: { scene: "volcano", meet: "brun", mons: [[80, 1]], props: [["cage", 66, 40]],
      intro: [["brun", "นั่นไง! ลูกน้องออร์คหอบกรงไข่มังกรวิ่งลงไปทางบ่อลาวา!"], ["brun", "หยุดมันก่อนแม่มังกรจะคลั่งไปมากกว่านี้!"]],
      act: "chase", thanks: "หยุดมันได้แล้ว… แต่กรงไข่ไปค้างอยู่เหนือบ่อลาวา", sorry: "มันโยนกรงไข่ไปแขวนไว้เหนือบ่อลาวาแล้วหนีไป" }
  };

  function questIntro(zone, zq, ctx) {
    var d = Q[zq.id];
    if (!d) return [];
    var steps = [{ bg: d.scene }];
    if (d.meet) steps.push({ add: "npc", kind: "npc", ref: d.meet, x: 30, face: "r" });
    if (d.puddle != null) steps.push({ fx: "goo", x: d.puddle, y: 25, ms: 600000 });
    (d.props || []).forEach(function (p, i) { steps.push({ add: "p" + i, kind: "prop", ref: p[0], x: p[1], y: p[2] }); });
    (d.mons || []).forEach(function (m, i) { steps.push({ add: "m" + i, kind: "mon", ref: mini(zq, zone), x: m[0], y: 19, size: m[1], face: "l" }); });
    steps.push({ add: "hero", kind: "hero", x: -8 }, { walk: "hero", to: d.meet ? 46 : 38, ms: 1800 });
    if (d.meet) steps.push({ face: "npc", dir: "r" }, { emote: "npc", icon: d.mons ? "😨" : "👋", wait: 300 });
    d.intro.forEach(function (l, i) {
      var who = l[0] === "narr" ? "narr" : (l[0] === d.meet ? "npc" : l[0]);
      // before the last line the quest giver leads the hero to the problem
      if (i === d.intro.length - 1 && d.props && d.props[0] && d.meet) {
        var px = d.props[0][1];
        steps.push({ par: [{ walk: "npc", to: Math.max(14, px - 16), ms: 1400, thenFace: "r" }, { walk: "hero", to: Math.max(6, px - 30), ms: 1600, thenFace: "r" }] },
          { emote: "npc", icon: "👉", wait: 400 });
      }
      if (i === d.intro.length - 1 && d.mons) steps.push({ par: (d.mons || []).map(function (m, j) { return { anim: "m" + j, name: "hop", ms: 600 }; }) });
      steps.push(who === "narr" ? { narr: l[1], vo: zq.id + "_in_" + i } : { say: who, text: l[1], vo: zq.id + "_in_" + i });
    });
    steps.push({ emote: "hero", icon: "💪", wait: 700 });
    return steps;
  }

  function questOutro(zone, zq, won, rewardMsg, ctx) {
    var d = Q[zq.id];
    if (!d) return [];
    var steps = [{ bg: d.scene }];
    if (d.meet) steps.push({ add: "npc", kind: "npc", ref: d.meet, x: 22, face: "r" });
    (d.props || []).forEach(function (p, i) { steps.push({ add: "p" + i, kind: "prop", ref: p[0], x: p[1], y: p[2] }); });
    (d.mons || []).forEach(function (m, i) { steps.push({ add: "m" + i, kind: "mon", ref: mini(zq, zone), x: m[0], y: 19, size: m[1], face: "l" }); });
    if (d.puddle != null) steps.push({ fx: "goo", x: d.puddle, y: 25, ms: 600000 });
    var p0 = d.props && d.props[0];
    steps.push({ add: "hero", kind: "hero", x: p0 ? Math.max(8, p0[1] - 16) : 44 });
    if (won) {
      if (d.act === "push" && p0) {
        steps.push({ par: [{ anim: "hero", name: "push", ms: 1600 }, { move: "p0", to: p0[1] + 22, ms: 1600 }, { fx: "dust", x: p0[1], y: 10 }] },
          { fx: "sparkle", x: p0[1] + 22, y: 30 });
      } else if (d.act === "haul" && p0) {
        steps.push({ par: [{ walk: "hero", to: 92, ms: 2200 }, { move: "p0", to: 80, ms: 2200 }] }, { fx: "sparkle", x: 80, y: 30 });
      } else if (d.act === "lower" && p0) {
        steps.push({ emote: "hero", icon: "🔧", wait: 700 }, { move: "p0", to: p0[1], y: 12, ms: 1600 }, { fx: "sparkle", x: p0[1], y: 25 });
      } else if (d.act === "fix" && p0) {
        steps.push({ emote: "hero", icon: "🔧", wait: 600 }, { anim: "p0", name: "wiggle", ms: 900 }, { fx: "sparkle", x: p0[1], y: (p0[2] || 12) + 10 });
      } else if (d.act === "chase") {
        steps.push({ par: [{ anim: "hero", name: "hop", ms: 600 }].concat((d.mons || []).map(function (m, j) { return { move: "m" + j, to: 120 + j * 8, ms: 1400 + j * 200 }; })) },
          { fx: "dust", x: 80, y: 10 });
      }
      if (d.meet) steps.push({ anim: "npc", name: "hop", ms: 600 }, { say: "npc", text: d.thanks, vo: zq.id + "_win" });
      else steps.push({ narr: d.thanks, vo: zq.id + "_win" });
    } else {
      if (p0) steps.push({ par: [{ anim: "hero", name: "push", ms: 1200 }, { anim: "p0", name: "shiver", ms: 1200 }] });
      if (d.mons) steps.push({ par: (d.mons || []).map(function (m, j) { return { move: "m" + j, to: 120, ms: 2600 }; }) });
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

  DH.CUTSCENES = { prologue: prologue, questIntro: questIntro, questOutro: questOutro, rankUp: rankUp, quests: Q };
})();
