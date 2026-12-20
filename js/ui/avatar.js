(function (global) {
  var DH = global.DH = global.DH || {};

  // Where each job's hand grips its weapon on the 64x64 grid (used as the swing pivot).
  var GRIP = {
    warrior: "64% 62%",
    archer:  "66% 59%",
    mage:    "66% 62%",
    priest:  "66% 62%",
    knight:  "50% 60%"
  };

  // Melee jobs dash in; ranged jobs fire a projectile from where they stand.
  var ATTACK_STYLE = { warrior: "melee", knight: "melee", archer: "ranged", mage: "ranged", priest: "ranged" };

  function palette(look) {
    var A = DH.AVATAR;
    return {
      skin:  A.hexToRgb(look.skin),
      hair:  A.hexToRgb(look.hairColor),
      eye:   A.hexToRgb(look.eyeColor),
      mark:  A.hexToRgb(look.markColor),
      coat2: A.hexToRgb(look.coatColor2 || "#f5efe6"),
      coat3: A.hexToRgb(look.coatColor3 || "#242630"),
      main:  A.hexToRgb(look.main),
      trim:  A.hexToRgb(look.trim),
      hat:   A.hexToRgb(look.hatColor || look.main),
      acc:   A.hexToRgb(look.accColor || look.main)
    };
  }

  function palFor(pal, role) {
    if (role === "hat") return Object.assign({}, pal, { main: pal.hat || pal.main });
    if (role === "acc") return Object.assign({}, pal, { main: pal.acc || pal.main });
    if (role === "mark") return Object.assign({}, pal, { main: pal.mark || pal.main });
    if (role === "coat") return Object.assign({}, pal, { main: pal.coat2 || pal.main, trim: pal.coat3 || pal.trim });
    if (role === "coat2skin") return Object.assign({}, pal, { skin: pal.coat2 || pal.skin });
    return pal;
  }

  function pickSprite() {
    for (var i = 0; i < arguments.length; i++) {
      var n = arguments[i];
      if (n && DH.AvatarColor.has(n)) return n;
    }
    return "";
  }

  function earSprite(ears, back) {
    if (!ears) return "";
    if (back) {
      if (ears === "elf") return pickSprite("ears_elf_back", "ears_elf", "race_elf_ears");
      return pickSprite("ears_" + ears + "_back", "ears_" + ears, "race_beast_ears_" + ears);
    }
    if (ears === "elf") return pickSprite("ears_elf", "race_elf_ears");
    return pickSprite("ears_" + ears, "race_beast_ears_" + ears);
  }

  function tailSprite(tail, back) {
    if (!tail) return "";
    if (back) {
      if (tail === "demon") return pickSprite("tail_demon_back", "tail_demon", "race_demon_tail");
      return pickSprite("tail_" + tail + "_back", "tail_" + tail, "race_beast_tail_" + tail);
    }
    if (tail === "demon") return pickSprite("tail_demon", "race_demon_tail");
    return pickSprite("tail_" + tail, "race_beast_tail_" + tail);
  }

  function hornSprite(horns, back) {
    if (!horns) return "";
    if (back) return pickSprite("horns_" + horns + "_back", "horns_" + horns, "race_demon_horns_" + horns);
    return pickSprite("horns_" + horns, "race_demon_horns_" + horns);
  }

  function headSprite(head, back) {
    if (!head || head === "human") return "";
    return back ? pickSprite("head_" + head + "_back", "head_" + head) : pickSprite("head_" + head);
  }

  function markSprite(markings, back) {
    if (!markings) return "";
    return back ? pickSprite("mark_" + markings + "_back") : pickSprite("mark_" + markings);
  }

  function coatSprite(coat, back, body) {
    if (!coat || coat === "solid") return "";
    var base = "coat_" + coat + (body ? "_body" : "");
    return back ? pickSprite(base + "_back") : pickSprite(base);
  }

  function img(name, pal, cls, style, role, clearEyes) {
    if (!name || !DH.AvatarColor.has(name)) return "";
    return '<img class="px-layer ' + cls + '" src="' + DH.AvatarColor.url(name, palFor(pal, role), clearEyes ? { clearEyes: true } : null) + '" alt=""' + (style ? ' style="' + style + '"' : '') + '>';
  }

  function weaponKey(look, job) {
    var wList = DH.AVATAR.weapons && DH.AVATAR.weapons[job];
    var wId = (look.weapons && look.weapons[job]) || (wList && wList[0].id) || "";
    return (wId && DH.AvatarColor.has("weapon_" + job + "_" + wId)) ? ("weapon_" + job + "_" + wId) : ("weapon_" + job);
  }

  // Front-view layers, bottom to top (look already normalised). Shared by the DOM avatar and the
  // battle stage (js/stage/hero.js). walk: has walk frames; blink: the blink overlay; weapon: swings.
  // v4 heroes use the new hand-held weapon (hero_weapon_<job>_<id>, tools/heroes) when its picture exists.
  function heroWeaponKey(look, job) {
    var k = "hero_" + weaponKey(look, job);
    return DH.AvatarColor.has(k) ? k : "";
  }

  // Where a v4 hero's weapon swings from: the hand point of the new bodies (DH.HEROES.hand, 64x64 grid).
  function heroGrip(job) {
    var h = (DH.HEROES && DH.HEROES.hand) || [43.5, 43];
    return (h[0] / 64 * 100).toFixed(2) + "% " + (h[1] / 64 * 100).toFixed(2) + "%";
  }

  // Walking-sheet heroes (tools/heroes build_sheets): DH.HEROES.faces entry with sheet: true.
  function sheetFace(look) {
    var H = DH.HEROES;
    if (!H || look.v !== 4) return null;
    return (H.faces || []).filter(function (f) { return f.id === look.face && f.sheet; })[0] || null;
  }

  // The hand-held weapons are drawn with their grip on DH.HEROES.hand; a sheet base holds its fist elsewhere.
  function gripShift(face) {
    var h = (DH.HEROES && DH.HEROES.hand) || [43.5, 43], f = (face && face.hand) || h;
    return [Math.round(f[0] - h[0]), Math.round(f[1] - h[1])];
  }

  // Sheet hero layers for one direction ("f" front, "b" back, "r" right, "l" left), back to front. Every piece has
  // walk frames (<name>_s1 / _s2), so walkLayer() animates them all; the weapon is held in front, behind on "b".
  var SHEET_LAYERS = [["ab", "base", "lyr-hbody"], ["sb", "body", "lyr-hbody"], ["bd", "base", "lyr-hbody"],
    ["pt", "body", "lyr-hbody"], ["sh", "body", "lyr-hbody"], ["hr", "hair", "lyr-hhead"], ["af", "base", "lyr-hbody"],
    ["sf", "body", "lyr-hbody"]];
  function sheetLayers(look, job, face, dir) {
    var hw = heroWeaponKey(look, job), L = [], sh = gripShift(face);
    if (dir === "b") {
      // seen from behind the right hand is on the viewer's left: the weapon goes to the mirrored fist, flipped
      var h = (DH.HEROES && DH.HEROES.hand) || [43.5, 43], f = face.hand || h;
      sh = [Math.round(64 - f[0] - h[0]), sh[1]];
    }
    var weapon = hw ? { name: hw, cls: "px-bob lyr-weapon", weapon: true, offsetX: sh[0], offsetY: sh[1],
      style: "translate:" + (sh[0] / 64 * 100).toFixed(2) + "% " + (sh[1] / 64 * 100).toFixed(2) + "%" +
        (dir === "b" ? ";scale:-1 1" : "") } : null;
    // no hand-held picture for this job yet (mage, knight, priest): the old weapon, where the old heroes held it
    if (!weapon && DH.AvatarColor.has(weaponKey(look, job))) {
      weapon = { name: weaponKey(look, job), cls: "px-bob lyr-weapon", weapon: true, style: dir === "b" ? "scale:-1 1" : "" };
    }
    if (DH.AvatarColor.has("hero_shadow")) L.push({ name: "hero_shadow", cls: "lyr-shadow" });
    if (weapon && dir === "b") L.push(weapon);
    SHEET_LAYERS.forEach(function (s) {
      var id = s[1] === "base" ? look.face : (s[1] === "hair" ? look.hair : look.body);
      var name = "hero_s_" + s[0] + "_" + id + "_" + dir;
      if (id && DH.AvatarColor.has(name)) L.push({ name: name, cls: "px-bob " + s[2], walk: true });
    });
    if (weapon && dir === "f") L.push(weapon);
    return L;
  }

  // An action pose (tools/heroes SHEET_ACTIONS: pull_rope, push_crate, lift_up, ...) of a sheet hero: the same
  // pieces as the stand, from the pose's frames (hero_s_<layer>_<id>_<action>). Hands are busy: no weapon.
  function sheetAction(look, action) {
    var sf = action ? sheetFace(look) : null;
    return sf && sf.actions && sf.actions[action] ? sf.actions[action] : null;
  }
  function sheetActionLayers(look, action) {
    var L = [];
    if (DH.AvatarColor.has("hero_shadow")) L.push({ name: "hero_shadow", cls: "lyr-shadow" });
    SHEET_LAYERS.forEach(function (s) {
      var id = s[1] === "base" ? look.face : (s[1] === "hair" ? look.hair : look.body);
      var name = "hero_s_" + s[0] + "_" + id + "_" + action;
      if (id && DH.AvatarColor.has(name)) L.push({ name: name, cls: "px-bob " + s[2] });
    });
    return L;
  }
  // A pose that walks (tools/heroes WALK_ACTIONS: pushing forward, hauling backward): the side walk frames for the
  // legs, pants, shirt and hair, the pose's arms and sleeves (<action>_w) held still on top.
  function sheetWalkActionLayers(look, action) {
    var L = [];
    if (DH.AvatarColor.has("hero_shadow")) L.push({ name: "hero_shadow", cls: "lyr-shadow" });
    SHEET_LAYERS.forEach(function (s) {
      var id = s[1] === "base" ? look.face : (s[1] === "hair" ? look.hair : look.body);
      var arm = /^(ab|af|sb|sf)$/.test(s[0]);
      var name = "hero_s_" + s[0] + "_" + id + "_" + (arm ? action + "_w" : "r");
      if (id && DH.AvatarColor.has(name)) L.push(arm ? { name: name, cls: s[2] } : { name: name, cls: "px-bob " + s[2], walk: true });
    });
    return L;
  }
  // Something held in the pose's fist, drawn in the hero's own picture so it moves with every lean and mirror:
  //   "rope" a rope going forward from the fist, "rope-up" a rope going up from a raised fist.
  // .pose-fist: an empty marker on the fist, so a scene can measure where the hand really is (K.snapCrew).
  function heldHtml(hold, hand) {
    if (!hand) return "";
    var at = 'left:' + (hand[0] / 64 * 100).toFixed(2) + '%;top:' + (hand[1] / 64 * 100).toFixed(2) + '%';
    return '<b class="pose-fist" style="' + at + '"></b>' +
      (hold === "rope" || hold === "rope-up" ? '<i class="held-rope hold-' + (hold === "rope" ? "fwd" : "up") + '" style="' + at + '"></i>' : '') +
      (hold === "pole" ? '<i class="held-pole" style="' + at + '"></i>' : '');
  }

  // v4 heroes (face + hair + body pieces): shadow, hair back, [old weapon back], body, face, hair front, weapon. No walk frames or blink yet.
  function heroLayers(look, job, dir) {
    var sf = sheetFace(look);
    if (sf) return sheetLayers(look, job, sf, dir || "f");
    var hw = heroWeaponKey(look, job), wKey = hw || weaponKey(look, job), L = [];
    function add(name, cls, extra) {
      if (!name || !DH.AvatarColor.has(name)) return;
      L.push(Object.assign({ name: name, cls: cls }, extra || {}));
    }
    add("hero_shadow", "lyr-shadow");
    if (look.hair) add("hero_hairb_" + look.hair, "px-bob lyr-hhead");
    if (!hw) add(wKey + "_back", "px-bob lyr-torso");
    // own idle classes (css/anim-hero.css): the one-piece body breathes from the feet up, so the feet stay planted
    add("hero_body_" + look.body, "px-bob lyr-hbody");
    add("hero_face_" + look.face, "px-bob lyr-hhead");
    if (look.hair) add("hero_hairf_" + look.hair, "px-bob lyr-hhead");
    add(wKey, "px-bob lyr-weapon", { weapon: true });
    return L;
  }

  function frontLayers(look, job) {
    if (look.v === 4) return heroLayers(look, job);
    var wKey = weaponKey(look, job), L = [];
    var isAnimalHead = !!(look.head && look.head !== "human");
    var isFrog = look.head === "frog", isOwl = look.head === "owl";
    var isPoint = look.coat === "point";
    var overOutfit = look.markings === "belly" || look.markings === "socks" || look.markings === "chest_v";
    var eyeStyle = isFrog ? "margin-top:-6.5%" : "";
    function add(name, cls, extra) {
      if (!name || !DH.AvatarColor.has(name)) return;
      var o = { name: name, cls: cls };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      L.push(o);
    }
    if (look.acc === "cape") add("acc_cape", "px-bob lyr-cape", { palRole: "acc", walk: true });
    if (look.acc === "wings") add("acc_wings", "px-bob lyr-wings", { palRole: "acc", walk: true });
    add(tailSprite(look.tail, false), "px-bob lyr-tail", isPoint ? { walk: true, palRole: "coat2skin" } : { walk: true });
    add(wKey + "_back", "px-bob lyr-torso");
    if (look.hair) add("hair_" + look.hair + "_behind", "px-bob lyr-head");
    add("body", "px-bob lyr-head", { walk: true });
    add(coatSprite(look.coat, false, true), "px-bob lyr-torso", { palRole: "coat", walk: true });
    if (overOutfit) add(markSprite(look.markings, false), "px-bob lyr-torso", { palRole: "mark", walk: true });
    add("outfit_" + look.outfit, "px-bob lyr-torso", { walk: true });
    add(headSprite(look.head, false), "px-bob lyr-head", { walk: true });
    add(coatSprite(look.coat, false, false), "px-bob lyr-head", { palRole: "coat", walk: true });
    if (!overOutfit) add(markSprite(look.markings, false), "px-bob lyr-head", { palRole: "mark", walk: true });
    add("eyes_" + look.eyes, "px-bob lyr-head", eyeStyle ? { style: eyeStyle, offsetY: -4 } : null);
    add("eyes_" + look.eyes + "_blink", "lyr-blink", eyeStyle ? { blink: true, style: eyeStyle, offsetY: -4 } : { blink: true });
    if (!isFrog && !isOwl) add("mouth_" + look.mouth, "px-bob lyr-head");
    if (look.blush && !isFrog) add("blush", "px-bob lyr-head");
    if (look.beard) add("beard_" + look.beard, "px-bob lyr-head");
    if (look.acc === "scarf" || look.acc === "ribbon" || look.acc === "bell") add("acc_" + look.acc, "px-bob lyr-torso", { palRole: "acc", walk: true });
    if (look.acc === "cape") add("acc_cape_front", "px-bob lyr-torso", { palRole: "acc" });
    if (look.hair) add("hair_" + look.hair, "px-bob lyr-head", isAnimalHead ? { clearEyes: true } : null);
    if (look.ears === "elf") add(earSprite("elf", false), "px-bob lyr-head", isPoint ? { walk: true, palRole: "coat2skin" } : { walk: true });
    if (look.acc === "glasses" || look.acc === "eyepatch") add("acc_" + look.acc, "px-bob lyr-head", Object.assign({ palRole: "acc" }, eyeStyle ? { style: eyeStyle, offsetY: -4 } : {}));
    if (look.acc === "flower") add("acc_flower", "px-bob lyr-head", { palRole: "acc" });
    if (look.ears && look.ears !== "elf") add(earSprite(look.ears, false), "px-bob lyr-head", isPoint ? { walk: true, palRole: "coat2skin" } : { walk: true });
    add(hornSprite(look.horns, false), "px-bob lyr-head", { walk: true });
    if (look.hat) add("hat_" + look.hat, "px-bob lyr-hat", { palRole: "hat", walk: true });
    add(wKey, "px-bob lyr-weapon", { weapon: true });
    return L;
  }

  /**
   * look: the saved look (old v1/v2 looks are upgraded on the fly to v3)
   * opts.large / opts.xl  bigger stack
   * opts.walking          walk cycle (cutscenes, lobby patrol)
   * opts.backView         seen from behind
   * opts.facing           "r" / "l": side view (walking-sheet heroes only; others ignore it)
   * opts.still            no idle motion and no pet (thumbnails)
   * opts.noPet            hide the pet
   */
  function renderAvatar(look, job, opts) {
    opts = opts || {};
    job = job || "warrior";
    look = DH.AVATAR.normalize(look, job);
    var pal = palette(look);
    var mode = opts.walking ? " is-walking" : (opts.still ? "" : " is-idle");
    var race = look.race || "human";
    var wTier = (DH.Combat && opts.streak != null) ? (" wt-" + DH.Combat.weaponTier(opts.streak)) : "";
    var wCrack = opts.streakBroken ? " is-wt-crack" : "";
    var sheet = sheetFace(look);
    // opts.action: a pose (side poses face right; opts.mirror turns them left). Heroes without it just stand.
    var act = sheet && sheetAction(look, opts.action) ? opts.action : "";
    var cls = (act ? "is-action act-" + act + " " : "") + "avatar-stack race-" + race + (look.v === 4 ? " hero-v4" : "") + (sheet ? " hero-sheet" : "") + " job-" + job + (opts.xl ? " xl" : (opts.large ? " lg" : "")) + mode + wTier + wCrack;
    var hw = look.v === 4 ? heroWeaponKey(look, job) : "";
    var grip = "transform-origin:" + (hw ? heroGrip(job) : (GRIP[job] || "60% 70%"));
    var wKey = hw || weaponKey(look, job);

    function walkLayer(base, p, c, role) {
      if (!opts.walking || !DH.AvatarColor.has(base + "_s1")) return img(base, p, c, "", role);
      return img(base, p, c + " step-idle", "", role) +
        img(base + "_s1", p, c + " step-s1", "", role) +
        img(base + "_s2", p, c + " step-s2", "", role);
    }

    var html = '<div class="' + cls + '"><div class="av-scale"' + (act && opts.mirror ? ' style="scale:-1 1"' : '') + '>';
    if (act) {
      var aInfo = sheet.actions[act], walkAct = !!(opts.walking && aInfo.walk);
      (walkAct ? sheetWalkActionLayers(look, act) : sheetActionLayers(look, act)).forEach(function (l) {
        html += l.walk ? walkLayer(l.name, pal, l.cls) : img(l.name, pal, l.cls, "");
      });
      html += heldHtml(opts.hold, walkAct ? aInfo.walk : aInfo.hand);
    } else if (sheet) {
      // walking-sheet hero: a real back and side view (opts.facing "r" / "l"), every piece walks
      var dir = opts.backView ? "b" : ({ r: "r", l: "l", b: "b" }[opts.facing] || "f");
      sheetLayers(look, job, sheet, dir).forEach(function (l) {
        if (l.weapon) { if (!opts.noWeapon) html += img(l.name, pal, l.cls, grip + (l.style ? ";" + l.style : "")); }
        else if (l.walk) html += walkLayer(l.name, pal, l.cls);
        else html += img(l.name, pal, l.cls, "");
      });
    } else if (opts.backView && look.v === 4) {
      // No back pictures yet: the front pieces, weapon behind (spec: back view uses the front picture).
      if (!opts.noWeapon) html += img(wKey, pal, "px-bob lyr-weapon", grip);
      heroLayers(look, job).forEach(function (l) { if (!l.weapon && l.name !== wKey + "_back") html += img(l.name, pal, l.cls, ""); });
    } else if (opts.backView) {
      var isPointBack = look.coat === "point";
      var ptRole = isPointBack ? "coat2skin" : undefined;
      var overOutfitBack = look.markings === "belly" || look.markings === "socks" || look.markings === "chest_v";
      if (!opts.noWeapon) html += img(wKey, pal, "px-bob lyr-weapon", grip);
      html += walkLayer("body_back", pal, "px-bob lyr-torso");
      html += walkLayer(coatSprite(look.coat, true, true), pal, "px-bob lyr-torso", "coat");
      if (overOutfitBack) html += walkLayer(markSprite(look.markings, true), pal, "px-bob lyr-torso", "mark");
      html += walkLayer("outfit_" + look.outfit, pal, "px-bob lyr-torso");
      html += walkLayer(headSprite(look.head, true), pal, "px-bob lyr-head");
      html += walkLayer(coatSprite(look.coat, true, false), pal, "px-bob lyr-head", "coat");
      if (!overOutfitBack) html += walkLayer(markSprite(look.markings, true), pal, "px-bob lyr-head", "mark");
      html += walkLayer(tailSprite(look.tail, true), pal, "px-bob lyr-tail", ptRole);
      if (look.acc === "cape") html += walkLayer("acc_cape", pal, "px-bob lyr-cape", "acc");
      else if (look.acc === "wings") html += walkLayer("acc_wings", pal, "px-bob lyr-wings", "acc");
      else if (look.acc === "scarf" || look.acc === "ribbon" || look.acc === "bell") html += walkLayer(pickSprite("acc_" + look.acc + "_back", "acc_" + look.acc), pal, "px-bob lyr-torso", "acc");
      if (look.hair) html += img("hair_" + look.hair + "_back", pal, "px-bob lyr-head");
      if (look.ears === "elf") html += walkLayer(earSprite("elf", true), pal, "px-bob lyr-head", ptRole);
      if (look.ears && look.ears !== "elf") html += walkLayer(earSprite(look.ears, true), pal, "px-bob lyr-head", ptRole);
      html += walkLayer(hornSprite(look.horns, true), pal, "px-bob lyr-head");
      if (look.hat) html += walkLayer(pickSprite("hat_" + look.hat + "_back", "hat_" + look.hat), pal, "px-bob lyr-hat", "hat");
      if (!opts.noWeapon) html += img(wKey + "_back", pal, "px-bob lyr-torso");
    } else {
      frontLayers(look, job).forEach(function (l) {
        // opts.noWeapon: townsfolk in cutscenes and portraits carry no weapon
        if (opts.noWeapon && (l.weapon || l.name === wKey + "_back")) return;
        var st = l.weapon ? grip : (l.style || "");
        if (l.blink) { if (!opts.walking && !opts.still) html += img(l.name, pal, l.cls, st, l.palRole, l.clearEyes); }
        else if (l.walk) html += walkLayer(l.name, pal, l.cls, l.palRole);
        else html += img(l.name, pal, l.cls, st, l.palRole, l.clearEyes);
      });
    }
    html += '</div>';
    if (look.pet && !opts.still && !opts.noPet && DH.AvatarColor.has("pet_" + look.pet)) {
      html += '<img class="av-pet pet-' + look.pet + '" src="' + DH.AvatarColor.url("pet_" + look.pet, pal) + '" alt="">';
    }
    html += '</div>';
    return html;
  }

  DH.Avatar = {
    render: renderAvatar,
    // [{ name, cls, walk?, blink?, weapon?, palRole?, clearEyes?, offsetX?, offsetY? }] front view, bottom to top
    layers: function (look, job) { job = job || "warrior"; return frontLayers(DH.AVATAR.normalize(look, job), job); },
    palette: function (look, job) { return palette(DH.AVATAR.normalize(look, job)); },
    layerUrl: function (layer, pal) { return DH.AvatarColor.url(layer.name, palFor(pal, layer.palRole), layer.clearEyes ? { clearEyes: true } : null); },
    attackStyle: function (job) { return ATTACK_STYLE[job] || "melee"; },
    // the front fist of an action pose on the 64x64 grid ([x, y], pose facing as drawn), or null if the hero lacks it
    actionHand: function (look, action, walking) {
      var a = sheetAction(DH.AVATAR.normalize(look, "warrior"), action);
      var h = a && (walking && a.walk ? a.walk : a.hand);
      return h ? h.slice() : null;
    }
  };
})(window);
