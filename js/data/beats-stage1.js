// Battle-beat questions for the stage-1 lab sample (index.html?lab=1). Kept out of DH.QUESTIONS
// so the normal game and the classroom server never pick them.
// Physics fields (k, rp, two, fa, bt, ex, tol) are copied from the bank questions named in `from`;
// turn / scene / subject / actions are the battle beat (docs/superpowers/specs/2026-11-27-battle-beats-design.md §7).
window.DH = window.DH || {};

window.DH.BEAT_QUESTIONS = [
  {
    id: "beat_s1_1", from: "s1_hang_2_sym", stage: 1, type: "A", lv: "ง่าย", topic: "rope", tg: "เชือก 2 เส้น · ตัดเชือก", st: "สมดุล",
    k: "r", two: 1, rp: [45, 135], bt: ["W", "N", "T", "U"], ob: "boulder",
    ex: [["W", 270], ["T", 45], ["U", 135]],
    t: "หินก้อนใหญ่มวล 10 kg ห้อยด้วยเชือก 2 เส้นเหนือทางเดิน (เชือก 1 เฉียงขึ้นขวา 45° เชือก 2 เฉียงขึ้นซ้าย 45°) ราชาสไลม์ยืนอยู่ใต้หมุดของเชือก 1 ทางขวา",
    why: "เชือก 1 ดึงขึ้นขวา 45°, เชือก 2 ดึงขึ้นซ้าย (135°) และ W ลงตรง 270°",
    tm: 24, tol: 12,
    turn: "attack", scene: "hang_two_cut", sceneOpts: { target: "right" }, subject: "หิน",
    actions: [
      { id: "cut_left", kind: "cut", target: "เชือก 2 (เส้นซ้าย)", ok: true,
        why: "เหลือเชือก 1 ดึงหินเข้าหาหมุดขวา หินจึงแกว่งไปตกใส่ราชาสไลม์ที่อยู่ใต้หมุดนั้น" },
      { id: "cut_right", kind: "cut", target: "เชือก 1 (เส้นขวา)",
        why: "เหลือเชือก 2 ดึงหินเข้าหาหมุดซ้าย หินแกว่งออกห่างจากราชาสไลม์" },
      { id: "cut_both", kind: "cut", target: "เชือกทั้งสองเส้น",
        why: "ไม่เหลือแรงตึงเลย มีแค่ W หินจึงตกดิ่งลงตรงๆ ไม่โดนราชาสไลม์" }
    ]
  },
  {
    id: "beat_s1_2", from: "s1_flat_pull_smooth", stage: 1, type: "A", lv: "ง่าย", topic: "flat", tg: "พื้นลื่น มีแรงดึง", st: "ถูกดึง",
    k: "flat", fa: [0], bt: ["W", "N", "F", "f"], ob: "hero", sf: "goo",
    ex: [["W", 270], ["N", 90], ["F", 0]],
    t: "ราชาสไลม์ยิงเส้นเมือกพันตัวคุณ แล้วดึงไปทางขวาด้วยแรง F ในแนวราบ คุณยืนอยู่บนพื้นเมือกที่ลื่นมาก (ไม่คิดแรงเสียดทาน)",
    why: "พื้นลื่นจึงไม่มีแรงเสียดทาน f มีแค่ W ลง (270°), N ขึ้น (90°) และ F ของเส้นเมือกไปทางขวา (0°)",
    tm: 20, tol: 12,
    turn: "defend", scene: "pulled_on_slick", sceneOpts: {}, subject: "ตัวเรา",
    actions: [
      { id: "cut_thread", kind: "cut", target: "เส้นเมือก", ok: true,
        why: "ตัดเส้นเมือกแล้วแรง F หายไป คุณจึงไม่ถูกลากต่อ" },
      { id: "brace", kind: "move", label: "🧍 ยืนเกร็งไว้กับที่",
        why: "พื้นลื่นไม่มีแรงเสียดทานมาต้าน F ยืนเกร็งแค่ไหนก็ยังถูกลากไป" },
      { id: "jump", kind: "move", label: "🦘 กระโดดขึ้น",
        why: "ตอนลอยตัว F ยังดึงอยู่ และไม่มีพื้นให้ยันด้วยซ้ำ คุณจึงลอยเข้าหาราชาสไลม์" }
    ]
  },
  {
    id: "beat_s1_3", from: "s1_flat_push_left", stage: 1, type: "A", lv: "ง่าย", topic: "flat", tg: "พื้นฝืด ผลักไม่ขยับ", st: "สมดุล",
    k: "flat", fa: [180], bt: ["W", "N", "F", "f"], ob: "mon_slime",
    ex: [["W", 270], ["N", 90], ["F", 180], ["f", 0]],
    t: "ราชาสไลม์หนัก 300 N นั่งนิ่งอยู่ริมบ่อหนามทางซ้าย คุณผลักมันไปทางซ้ายด้วยแรง F ในแนวราบ แต่มันไม่ขยับเลย (พื้นหญ้าฝืด)",
    why: "ถูกผลักไปทางซ้าย (180°) แรงเสียดทานสถิต f จึงต้านไปทางขวา (0°) ร่วมกับ W ลง (270°) และ N ขึ้น (90°)",
    tm: 22, tol: 12,
    turn: "attack", scene: "push_block", sceneOpts: { pit: "left" }, subject: "ราชาสไลม์",
    actions: [
      { id: "slick_push", kind: "move", label: "🧪 ราดเมือกใต้ตัวมันแล้วผลัก", ok: true,
        why: "เมือกทำให้ไม่มีแรงเสียดทาน f มาต้าน F อีก ราชาสไลม์จึงไถลลงบ่อหนาม" },
      { id: "push_same", kind: "push", target: "ต่อด้วยแรงเท่าเดิม",
        why: "แรงเสียดทานสถิตต้าน F ได้พอดีอยู่แล้ว ผลักแรงเท่าเดิมมันก็ไม่ขยับ" },
      { id: "press_down", kind: "move", label: "⬇️ กดมันลงจากข้างบน",
        why: "กดลงทำให้ N มากขึ้น แรงเสียดทานก็มากขึ้นตาม มันยิ่งขยับยาก" }
    ]
  },
  {
    id: "beat_s1_4", from: "s1_hang_1", stage: 1, type: "A", lv: "ง่าย", topic: "rope", tg: "แขวนเชือก 1 เส้น · เชือกขาด", st: "สมดุล",
    k: "r", rp: [90], bt: ["W", "N", "T", "f"], ob: "slime_awake", rs: "goo",
    ex: [["W", 270], ["T", 90]],
    t: "ลูกสไลม์มวล 2 kg ห้อยลงมาจากกิ่งไม้ด้วยเส้นเมือกตรงเหนือหัวคุณพอดี แล้วเส้นเมือกเริ่มขาด!",
    why: "เส้นเมือกดึงขึ้นในแนวดิ่ง (90°) ส่วน W ดึงลง (270°) ไม่ได้วางบนพื้นจึงไม่มีแรง N",
    tm: 18, tol: 12,
    turn: "defend", scene: "drop_from_thread", sceneOpts: {}, subject: "ลูกสไลม์",
    actions: [
      { id: "guard_up", kind: "guard", target: "เหนือหัว", ok: true,
        why: "พอเส้นเมือกขาด แรงตึง T หายไป เหลือ W ชี้ลงอย่างเดียว ลูกสไลม์จึงตกตรงลงมาบนหัว" },
      { id: "guard_front", kind: "guard", target: "ด้านหน้า",
        why: "ลูกสไลม์ไม่ได้พุ่งมาจากข้างหน้า มันตกตรงลงมาตามแรง W" },
      { id: "step_under", kind: "move", label: "🌳 ถอยไปยืนใต้กิ่งไม้",
        why: "ใต้กิ่งไม้คือจุดที่ลูกสไลม์ห้อยอยู่ มันจะตกลงมาตรงนั้นพอดี" }
    ]
  }
];
