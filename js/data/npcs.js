// Guild story NPCs built from Look v3 creator parts and colours (T40).
// Every portrait renders through DH.Avatar.render(..., { still: true, noPet: true }) in a head-and-shoulders crop.
(function (global) {
  var DH = global.DH = global.DH || {};

  function v3(patch) {
    return Object.assign({
      v: 3, raceVar: "", horns: "", coat: "solid", coatColor2: "#f5efe6", coatColor3: "#242630",
      markings: "", markColor: "#f5efe6", eyes: "normal", mouth: "smile", beard: "", blush: false,
      hair: "", hairColor: "#2c344a", hat: "", acc: "", pet: "", weapons: {}
    }, patch);
  }

  var LIST = {
    // ป้ามิว: tabby cat with glasses and an apron-like bright cream outfit
    mew: {
      id: "mew", name: "ป้ามิว", role: "นายทะเบียนกิลด์", job: "priest",
      look: v3({
        race: "cat", head: "cat", ears: "cat", tail: "cat", coat: "tabby",
        skin: "#e8984c", coatColor2: "#944c1a", coatColor3: "#fae8ce",
        eyes: "happy", eyeColor: "#38a056", mouth: "cat",
        acc: "glasses", accColor: "#d8a832",
        outfit: "priest", main: "#f4efe6", trim: "#4d8a62", hatColor: "#4d8a62"
      })
    },
    // หัวหน้าบรุน: old brown bear with an eyepatch and heavy knight armour
    brun: {
      id: "brun", armed: true, name: "หัวหน้าบรุน", role: "หัวหน้ากิลด์", job: "knight",
      look: v3({
        race: "bear", head: "bear", ears: "bear", tail: "bear",
        skin: "#7a5036", eyes: "sharp", eyeColor: "#483020", mouth: "flat",
        beard: "short", hairColor: "#cbd5e1",
        acc: "eyepatch", accColor: "#222430",
        outfit: "knight", main: "#475569", trim: "#eab308", hatColor: "#475569"
      })
    },
    // ปาร์ตี้ดาบเงิน: silver fox, owl, and rhino-like grey bear
    silver_fox: {
      id: "silver_fox", armed: true, name: "หัวหน้าดาบเงิน", role: "ปาร์ตี้ดาบเงิน (แรงก์ S)", job: "archer",
      look: v3({
        race: "fox", head: "fox", ears: "fox", tail: "fox",
        skin: "#b8c6d8", eyes: "sharp", eyeColor: "#38a8f0", mouth: "smile",
        outfit: "archer", main: "#334e78", trim: "#e2e8f0", hatColor: "#334e78", accColor: "#e2e8f0"
      })
    },
    silver_owl: {
      id: "silver_owl", armed: true, name: "นักเวทดาบเงิน", role: "ปาร์ตี้ดาบเงิน (แรงก์ S)", job: "mage",
      look: v3({
        race: "owl", head: "owl", ears: "owl", tail: "owl",
        skin: "#8c6244", eyes: "normal", eyeColor: "#e8b024", mouth: "smile",
        outfit: "mage", main: "#2c4668", trim: "#e2e8f0", hatColor: "#2c4668", accColor: "#e2e8f0"
      })
    },
    silver_rhino: {
      id: "silver_rhino", armed: true, name: "อัศวินดาบเงิน", role: "ปาร์ตี้ดาบเงิน (แรงก์ S)", job: "knight",
      look: v3({
        race: "bear", head: "bear", ears: "bear", tail: "bear", horns: "small",
        skin: "#788290", eyes: "sharp", eyeColor: "#384252", mouth: "flat",
        outfit: "knight", main: "#4c586c", trim: "#e2e8f0", hatColor: "#4c586c", accColor: "#e2e8f0"
      })
    },
    // ลุงแพะ: goat farmer
    uncle_goat: {
      id: "uncle_goat", name: "ลุงแพะ", role: "ชาวไร่เมืองลมอุ่น", job: "warrior",
      look: v3({
        race: "goat", head: "goat", ears: "goat", tail: "goat", horns: "ram",
        skin: "#f0e6d2", eyes: "happy", eyeColor: "#8c6428", mouth: "smile",
        beard: "goatee", hairColor: "#dcd2be",
        hat: "leaf", hatColor: "#5e8c48",
        outfit: "tunic", main: "#5e8c48", trim: "#c89b52", accColor: "#c89b52"
      })
    },
    // ผู้ใหญ่บ้านกระรอก: squirrel village chief (mouse face + big fluffy tail, ginger fur) — on-site NPC in the forest
    squirrel_chief: {
      id: "squirrel_chief", name: "ผู้ใหญ่บ้านกระรอก", role: "หมู่บ้านกระรอกบนต้นสน", job: "archer",
      look: v3({
        race: "mouse", head: "mouse", ears: "mouse", tail: "fluff",
        skin: "#c8743a", coat: "urajiro", coatColor2: "#f6e3c6", eyes: "big", eyeColor: "#3b2412", mouth: "cat",
        beard: "mustache", hairColor: "#e8d8c0",
        hat: "leaf", hatColor: "#4d7c3a",
        outfit: "bard", main: "#6b8e3d", trim: "#d9a441", accColor: "#d9a441"
      })
    },
    // เชเช: lizard/dragonkin merchant
    cheche: {
      id: "cheche", name: "เชเช", role: "พ่อค้าเร่", job: "archer",
      look: v3({
        race: "dragonkin", head: "dragonkin", ears: "dragonkin", tail: "dragonkin", horns: "small",
        skin: "#449a5c", eyes: "sharp", eyeColor: "#e8a820", mouth: "grin",
        acc: "scarf", accColor: "#eab308",
        outfit: "bard", main: "#b8443c", trim: "#eab308", hatColor: "#b8443c"
      })
    }
  };

  var PARTIES = {
    silver: { id: "silver", name: "ปาร์ตี้ดาบเงิน", members: ["silver_fox", "silver_owl", "silver_rhino"] }
  };

  // Which NPC speaks / celebrates in each stage's after-boss scene
  var STAGE_WIN_NPC = {
    slime: "uncle_goat",
    goblin: "cheche",
    fenrir: "silver",
    orc: "brun",
    dragon: "brun"
  };

  function resolve(whoOrId) {
    if (!whoOrId) return null;
    var s = String(whoOrId).trim();
    if (LIST[s]) return { id: s, name: LIST[s].name, members: [LIST[s]] };
    if (PARTIES[s]) return { id: s, name: PARTIES[s].name, members: PARTIES[s].members.map(function (k) { return LIST[k]; }) };
    if (s.indexOf("ป้ามิว") >= 0) return resolve("mew");
    if (s.indexOf("บรุน") >= 0) return resolve("brun");
    if (s.indexOf("ดาบเงิน") >= 0) return resolve("silver");
    if (s.indexOf("ลุงแพะ") >= 0) return resolve("uncle_goat");
    if (s.indexOf("เชเช") >= 0) return resolve("cheche");
    return null;
  }

  function onePortrait(npc, cls) {
    if (!npc || !DH.Avatar) return "";
    return '<span class="npc-portrait ' + (cls || "") + '" title="' + DH.esc(npc.name) + '">' +
      DH.Avatar.render(npc.look, npc.job, { still: true, noPet: true, noWeapon: !npc.armed }) +
    '</span>';
  }

  function portraitHtml(whoOrId, opts) {
    var r = resolve(whoOrId);
    if (!r || !r.members.length) return "";
    opts = opts || {};
    var sz = opts.size ? (" is-" + opts.size) : "";
    if (r.members.length === 1) return onePortrait(r.members[0], sz);
    return '<span class="npc-portrait-trio' + sz + '" title="' + DH.esc(r.name) + '">' +
      r.members.map(function (m) { return onePortrait(m, sz); }).join("") +
    '</span>';
  }

  function forStage(monsterId) {
    return resolve(STAGE_WIN_NPC[monsterId] || "mew");
  }

  DH.NPCS = {
    list: LIST,
    parties: PARTIES,
    stageWinNpc: STAGE_WIN_NPC,
    resolve: resolve,
    forStage: forStage,
    portraitHtml: portraitHtml
  };
})(window);
