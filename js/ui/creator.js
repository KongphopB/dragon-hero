(function (global) {
  var DH = global.DH = global.DH || {};

  // Character creator themed as filling in the Adventurer Card at the guild counter.
  // Built cleanly around Look v3 (free #rrggbb colours, independent part slots, coat patterns, breeds).
  var st = { tab: "race", back: false, breedFilter: "all", demoTimer: null, shuffleTimer: null, history: [] };

  // Steps in T37 order: tribe (+breeds) -> parts -> coat/markings -> hair -> face -> outfit -> hat/acc/pet -> weapon -> colours -> name -> job (last)
  var TABS = [
    ["race",   "🧬 เผ่า"],
    ["parts",  "🐾 ส่วนตัว"],
    ["marks",  "🎨 ลายขน"],
    ["hair",   "💇 ทรงผม"],
    ["face",   "🙂 หน้าตา"],
    ["outfit", "👕 ชุด"],
    ["extra",  "🎩 ของแต่ง"],
    ["weapon", "⚔️ อาวุธ"],
    ["colors", "🌈 สีสัน"],
    ["name",   "✍️ ชื่อ"],
    ["job",    "🧭 สไตล์เล่น"]
  ];

  var COAT_USES_3 = { tabby: 1, calico: 1, tortie: 1, saddle: 1 };

  // Single-player uses the defaults; the classroom phone page passes its own options.
  var DEFAULTS = {
    getChar: function () { return DH.Game.getChar(); },
    saveChar: function () { DH.Game.saveChar(); },
    title: "📜 บัตรประจำตัวนักผจญภัย",
    intro: "เคาน์เตอร์กิลด์ — แต่งตัว เลือกลายขน ผสมชิ้นส่วนได้อิสระ แล้วเลือกสไตล์การเล่นตอนท้าย",
    startLabel: "⛲ ยืนยันบัตร เข้าลานน้ำพุกลางเมือง ▶",
    assetBase: "",
    showResume: true,
    showTimed: true,
    showMute: true,
    onStart: function () { DH.SFX.join(); DH.Game.enterLobby(); }
  };
  var opt = DEFAULTS;
  function charDraft() { return opt.getChar(); }
  function saveChar() { opt.saveChar(); }

  function cloneState(cd) {
    return { name: cd.name, job: cd.job, look: JSON.parse(JSON.stringify(cd.look)) };
  }

  function pushUndo() {
    st.history.push(cloneState(charDraft()));
    if (st.history.length > 30) st.history.shift();
  }

  function popUndo() {
    if (!st.history.length) return false;
    var prev = st.history.pop();
    var cd = charDraft();
    cd.name = prev.name;
    cd.job = prev.job;
    cd.look = DH.AVATAR.normalize(prev.look, cd.job);
    saveChar();
    return true;
  }

  function lookWith(patch) {
    var l = {}, cd = charDraft(), cur = cd.look;
    Object.keys(cur).forEach(function (k) { l[k] = cur[k]; });
    Object.keys(patch).forEach(function (k) {
      if (k === "weapon") {
        var nextW = {};
        if (cur.weapons) Object.keys(cur.weapons).forEach(function (j) { nextW[j] = cur.weapons[j]; });
        nextW[cd.job] = patch.weapon;
        l.weapons = nextW;
      } else {
        l[k] = patch[k];
      }
    });
    return l;
  }

  function tabIndex(id) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i][0] === id) return i;
    return 0;
  }

  function locked(item) { return item.unlock && DH.Unlocks && !DH.Unlocks.has(item.unlock) ? item.unlock : null; }

  // ---------------------------------------------------------------- building blocks
  function thumb(field, value, lk, crop, label, lockId, forceOn) {
    var cd = charDraft();
    var curVal = field === "weapon"
      ? ((cd.look.weapons && cd.look.weapons[cd.job]) || (DH.AVATAR.weapons[cd.job] && DH.AVATAR.weapons[cd.job][0].id) || "")
      : cd.look[field];
    var on = forceOn !== undefined ? !!forceOn : (String(curVal) === String(value));
    var lockInfo = lockId ? DH.AVATAR.unlocks[lockId] : null;
    return '<button type="button" class="pick-thumb ' + crop + (on ? " on" : "") + (lockInfo ? " locked" : "") + '"' +
      (lockInfo ? ' disabled title="🔒 ' + DH.esc(lockInfo.how) + '"' : ' data-f="' + field + '" data-v="' + DH.esc(value) + '"') + '>' +
      '<span class="pick-art">' + DH.Avatar.render(lk, cd.job, { still: true }) + '</span>' +
      '<span class="pick-lbl">' + (lockInfo ? "🔒 " : "") + DH.esc(label) + '</span>' +
    '</button>';
  }

  // Preset swatches + free <input type="color"> picker for any colour slot (every control >= 40px)
  function colorPicker(field, list, label) {
    var cur = String(charDraft().look[field] || "#808080").toLowerCase();
    var sw = (list || []).map(function (c, i) {
      var hx = DH.AVATAR.rgbToHex(c);
      return '<button type="button" class="swatch' + (cur === hx ? " on" : "") + '" data-f="' + field + '" data-v="' + hx + '" style="background:' + hx + '" aria-label="' + DH.esc(label || field) + " " + (i + 1) + '"></button>';
    }).join("");
    var free = '<label class="swatch-free" title="เลือกสีอิสระ">' +
      '<input type="color" class="cc-color-inp" data-cf="' + field + '" value="' + DH.esc(cur) + '" aria-label="เลือกสีอิสระ ' + DH.esc(label || field) + '">' +
      '<span class="swatch-free-dot" style="background:' + DH.esc(cur) + '"></span>' +
      '<span class="swatch-free-ico">🎨</span>' +
    '</label>';
    return '<div class="swatch-row">' + free + sw + '</div>';
  }

  function chips(field, items) {
    var cur = charDraft().look[field];
    return '<div class="chip-row">' + items.map(function (it) {
      return '<button type="button" class="chip' + (cur === it.id ? " on" : "") + '" data-f="' + field + '" data-v="' + DH.esc(it.id) + '">' + DH.esc(it.name) + '</button>';
    }).join("") + '</div>';
  }

  function row(label, inner) {
    return '<div class="cc-row"><div class="cc-row-lbl">' + label + '</div>' + inner + '</div>';
  }

  function grid(items, cls) {
    return '<div class="pick-grid ' + (cls || "") + '">' + items.join("") + '</div>';
  }

  // ---------------------------------------------------------------- tabs
  function breedMatches(look, b) {
    var bl = b.look || {};
    return look.head === bl.head && look.ears === bl.ears && look.tail === bl.tail
      && look.coat === bl.coat && String(look.skin || "").toLowerCase() === String(bl.skin || "").toLowerCase();
  }

  function tabRace() {
    var A = DH.AVATAR, P = DH.AVATAR_PALETTES || {}, cd = charDraft();
    var race = A.races.filter(function (r) { return r.id === cd.look.race; })[0] || A.races[0];
    var breeds = A.breeds || [];
    var speciesGroups = [
      ["all", "ทั้งหมด (" + breeds.length + ")"],
      ["cat", "🐱 แมว"],
      ["dog", "🐶 สุนัข"],
      ["rabbit", "🐰 กระต่าย"],
      ["fox", "🦊 จิ้งจอก"],
      ["bear", "🐻 หมี"]
    ];
    var activeFilter = st.breedFilter;
    var filtered = activeFilter === "all" ? breeds : breeds.filter(function (b) { return b.species === activeFilter; });

    var breedChips = '<div class="chip-row cc-breed-filter">' + speciesGroups.map(function (g) {
      return '<button type="button" class="chip' + (activeFilter === g[0] ? " on" : "") + '" data-bf="' + g[0] + '">' + g[1] + '</button>';
    }).join("") + '</div>';

    var breedRow = '<div class="cc-breed-strip">' + filtered.map(function (b) {
      var lk = lookWith(Object.assign({ hat: "", acc: "" }, b.look));
      return thumb("breed", b.id, lk, "crop-head", b.name, null, breedMatches(cd.look, b));
    }).join("") + '</div>';

    return row("เลือกเผ่าเริ่มต้น (แก้ทุกส่วนแยกทีหลังได้)", grid(A.races.map(function (r) {
      var v = r.variants ? r.variants[0].id : "";
      var rp = A.racePreset(r.id, cd.look.race === r.id ? cd.look.raceVar : v);
      return thumb("race", r.id, lookWith(Object.assign({ hat: "" }, rp)), "crop-head", r.icon + " " + r.name);
    }), "cols-5")) +
      (race.variants ? row("แบบเขาประจำเผ่า", chips("raceVar", race.variants)) : "") +
      row("สายพันธุ์แนะนำ (แตะครั้งเดียวตั้งค่าให้ แล้วปรับแก้ต่อได้อิสระ)", breedChips + breedRow) +
      row("สีผิว / ขนหลัก", colorPicker("skin", P.skin, "สีผิว/ขนหลัก")) +
      '<div class="cc-note">เผ่าและสายพันธุ์เป็นชุดตั้งต้นเท่านั้น ไม่มีผลต่อพลังในเกม</div>';
  }

  function tabParts() {
    var A = DH.AVATAR;
    return row("หัว / โครงหน้า", grid(A.heads.map(function (h) {
      return thumb("head", h.id, lookWith({ head: h.id, hat: "" }), "crop-head", h.name);
    }), "cols-5")) +
      row("หู", grid(A.ears.map(function (e) {
        return thumb("ears", e.id, lookWith({ ears: e.id, hat: "" }), "crop-head", e.name);
      }), "cols-5")) +
      row("หาง", grid(A.tails.map(function (t) {
        return thumb("tail", t.id, lookWith({ tail: t.id }), "crop-body", t.name);
      }), "cols-5")) +
      row("เขา", grid(A.horns.map(function (h) {
        return thumb("horns", h.id, lookWith({ horns: h.id, hat: "" }), "crop-hat", h.name);
      }), "cols-5"));
  }

  function tabMarks() {
    var A = DH.AVATAR, P = DH.AVATAR_PALETTES || {}, cd = charDraft();
    var c = cd.look.coat || "solid";
    return row("ลายขน (Coat Pattern)", grid((A.coats || []).map(function (ct) {
      return thumb("coat", ct.id, lookWith({ coat: ct.id, hat: "" }), "crop-head", ct.name);
    }), "cols-5")) +
      (c !== "solid" ? row("สีขนที่ 2", colorPicker("coatColor2", P.skin, "สีขนที่ 2")) : "") +
      (COAT_USES_3[c] ? row("สีขนที่ 3", colorPicker("coatColor3", P.skin, "สีขนที่ 3")) : "") +
      row("ลวดลายเสริม (ซ้อนทับลายขนได้)", grid((A.markings || []).map(function (m) {
        return thumb("markings", m.id, lookWith({ markings: m.id, hat: "" }), "crop-head", m.name);
      }), "cols-4")) +
      (cd.look.markings ? row("สีลวดลายเสริม", colorPicker("markColor", P.skin, "สีลวดลายเสริม")) : "");
  }

  function tabHair() {
    var P = DH.AVATAR_PALETTES || {};
    return grid(DH.AVATAR.hair.map(function (h) {
      return thumb("hair", h.id, lookWith({ hair: h.id, hat: "" }), "crop-hair", h.name);
    }), "cols-5") +
      row("สีผม", colorPicker("hairColor", P.hair, "สีผม"));
  }

  function tabFace() {
    var A = DH.AVATAR, P = DH.AVATAR_PALETTES || {}, cd = charDraft();
    return row("ดวงตา", grid(A.eyes.map(function (e) {
      return thumb("eyes", e.id, lookWith({ eyes: e.id, hat: "", acc: "" }), "crop-face", e.name);
    }), "cols-6")) +
      row("สีตา", colorPicker("eyeColor", P.eye || [], "สีตา")) +
      row("ปาก", grid(A.mouths.map(function (m) {
        return thumb("mouth", m.id, lookWith({ mouth: m.id, hat: "", acc: "" }), "crop-face", m.name);
      }), "cols-5")) +
      row("แก้มแดง", '<div class="chip-row"><button type="button" class="chip' + (cd.look.blush ? " on" : "") + '" data-f="blush" data-v="1">มี</button>' +
        '<button type="button" class="chip' + (!cd.look.blush ? " on" : "") + '" data-f="blush" data-v="0">ไม่มี</button></div>') +
      row("หนวด / เครา", grid(A.beards.map(function (b) {
        return thumb("beard", b.id, lookWith({ beard: b.id, hat: "", acc: "" }), "crop-head", b.name);
      }), "cols-5"));
  }

  function tabOutfit() {
    var P = DH.AVATAR_PALETTES || {}, cd = charDraft();
    return grid(DH.AVATAR.outfits.map(function (o) {
      return thumb("outfit", o.id, lookWith({ outfit: o.id, acc: cd.look.acc === "cape" || cd.look.acc === "wings" ? "" : cd.look.acc }), "crop-body", o.name);
    }), "cols-5") +
      '<button type="button" class="btn-sec cc-preset" data-f="preset" data-v="1">✨ ใช้ชุดตามสไตล์เล่น (' + DH.esc(DH.JOBS[cd.job].name) + ')</button>' +
      row("สีชุดหลัก", colorPicker("main", P.cloth, "สีชุดหลัก")) +
      row("สีชุดรอง", colorPicker("trim", P.cloth, "สีชุดรอง"));
  }

  function tabExtra() {
    var A = DH.AVATAR, P = DH.AVATAR_PALETTES || {}, cd = charDraft();
    var pal = DH.Avatar.palette(cd.look, cd.job);
    var petGrid = grid(A.pets.map(function (p) {
      var lk = locked(p);
      var info = lk ? A.unlocks[lk] : null;
      var on = cd.look.pet === p.id;
      return '<button type="button" class="pet-pick' + (on ? " on" : "") + (info ? " locked" : "") + '"' +
        (info ? ' disabled title="🔒 ' + DH.esc(info.how) + '"' : ' data-f="pet" data-v="' + p.id + '"') + '>' +
        (p.id ? '<img src="' + DH.AvatarColor.url("pet_" + p.id, pal) + '" alt="">' : '<span class="pet-none">—</span>') +
        '<span class="pick-lbl">' + (info ? "🔒 " : "") + DH.esc(p.name) + '</span></button>';
    }), "cols-6");

    return row("หมวก", grid(A.hats.map(function (h) {
      return thumb("hat", h.id, lookWith({ hat: h.id }), "crop-hat", h.name, locked(h));
    }), "cols-4")) +
      (cd.look.hat ? row("สีหมวก", colorPicker("hatColor", P.cloth, "สีหมวก")) : "") +
      row("เครื่องประดับ", grid(A.accs.map(function (a) {
        return thumb("acc", a.id, lookWith({ acc: a.id }), a.id === "cape" || a.id === "wings" ? "crop-body" : "crop-head", a.name, locked(a));
      }), "cols-4")) +
      (cd.look.acc ? row("สีเครื่องประดับ", colorPicker("accColor", P.cloth, "สีเครื่องประดับ")) : "") +
      row("สัตว์เลี้ยงคู่ใจ", petGrid) +
      unlockHints();
  }

  function tabWeapon() {
    var cd = charDraft(), jb = DH.JOBS[cd.job] || DH.JOBS.warrior;
    var list = (DH.AVATAR.weapons && DH.AVATAR.weapons[cd.job]) || [];
    return row("อาวุธของสไตล์เล่นปัจจุบัน (" + jb.icon + " " + DH.esc(jb.name) + ")", grid(list.map(function (w) {
      return thumb("weapon", w.id, lookWith({ weapon: w.id }), "crop-body", w.name);
    }), "cols-4")) +
      '<div class="cc-note">ระบบจำแบบอาวุธแยกให้แต่ละสไตล์การเล่น สามารถไปเปลี่ยนสไตล์เล่นได้ในแท็บสุดท้าย</div>';
  }

  function tabColors() {
    var P = DH.AVATAR_PALETTES || {}, L = charDraft().look;
    var c = L.coat || "solid";
    var html = row("สีผิว / ขนหลัก", colorPicker("skin", P.skin, "สีผิว/ขนหลัก"));
    if (c !== "solid") html += row("สีขนที่ 2 (" + DH.esc(c) + ")", colorPicker("coatColor2", P.skin, "สีขนที่ 2"));
    if (COAT_USES_3[c]) html += row("สีขนที่ 3 (" + DH.esc(c) + ")", colorPicker("coatColor3", P.skin, "สีขนที่ 3"));
    html += row("สีลวดลายเสริม", colorPicker("markColor", P.skin, "สีลวดลายเสริม"));
    html += row("สีผม", colorPicker("hairColor", P.hair, "สีผม"));
    html += row("สีตา", colorPicker("eyeColor", P.eye || [], "สีตา"));
    html += row("สีชุดหลัก", colorPicker("main", P.cloth, "สีชุดหลัก"));
    html += row("สีชุดรอง", colorPicker("trim", P.cloth, "สีชุดรอง"));
    html += row("สีหมวก", colorPicker("hatColor", P.cloth, "สีหมวก"));
    html += row("สีเครื่องประดับ", colorPicker("accColor", P.cloth, "สีเครื่องประดับ"));
    return html;
  }

  function tabName() {
    var cd = charDraft();
    return '<div class="cc-name-step">' +
      '<label class="cc-row-lbl" for="inpNameTab">ลงชื่อบนบัตรประจำตัวนักผจญภัย</label>' +
      '<input id="inpNameTab" class="cc-name cc-name-big" value="' + DH.esc(cd.name) + '" maxlength="18" autocomplete="off" placeholder="พิมพ์ชื่อนักผจญภัยของคุณ…">' +
      '<div class="cc-note">ชื่อนี้จะแสดงบนบัตรกิลด์ ฉากต่อสู้ และกระดานคะแนน (ไม่เกิน 18 ตัวอักษร)</div>' +
    '</div>';
  }

  function tabJob() {
    var cd = charDraft();
    return '<div class="cc-note" style="margin-bottom:4px">เลือกสไตล์การเล่น (อาชีพ) — เปลี่ยนแล้ว <b>ไม่เปลี่ยนหน้าตา ขน หรือชุด</b> เปลี่ยนเฉพาะอาวุธและการ์ดติดตัว</div>' +
      '<div class="job-grid" id="ccJobs">' + Object.keys(DH.JOBS).map(function (jk) {
        var jb = DH.JOBS[jk];
        var u = DH.ULTIMATES && DH.ULTIMATES[jk];
        return '<button type="button" class="job-opt ' + (cd.job === jk ? "on" : "") + '" data-job="' + jk + '">' +
          '<span class="job-thumb">' + DH.Avatar.render(cd.look, jk, { still: true }) + '</span>' +
          '<span class="job-text"><b>' + jb.icon + ' ' + jb.name + '</b>' +
          '<span class="job-passive">' + DH.esc(jb.passive) + '</span>' +
          '<span class="job-card-mini">🃏 ' + DH.esc(DH.CARDS[jb.startCard].name) + (u ? ' · ⚡ ' + DH.esc(u.name) : '') + '</span></span>' +
        '</button>';
      }).join("") + '</div>';
  }

  function unlockHints() {
    if (!DH.Unlocks) return "";
    var U = DH.AVATAR.unlocks;
    var items = Object.keys(U).filter(function (id) { return !DH.Unlocks.has(id); });
    if (!items.length) return '<div class="cc-note">🌟 ปลดล็อกครบทุกชิ้นแล้ว!</div>';
    return '<div class="unlock-hints"><b>🔒 ของที่ยังล็อกอยู่</b>' + items.map(function (id) {
      return '<div>' + DH.esc(U[id].name) + ': ' + DH.esc(U[id].how) + '</div>';
    }).join("") + '</div>';
  }

  var TAB_FN = {
    race: tabRace, parts: tabParts, marks: tabMarks, hair: tabHair,
    face: tabFace, outfit: tabOutfit, extra: tabExtra, weapon: tabWeapon,
    colors: tabColors, name: tabName, job: tabJob
  };

  // ---------------------------------------------------------------- top area
  function previewHtml() {
    var cd = charDraft();
    return '<div class="cc-actor">' + DH.Avatar.render(cd.look, cd.job, { xl: true, backView: st.back }) + '</div>';
  }

  function jobInfoHtml() {
    var cd = charDraft();
    var j = DH.JOBS[cd.job] || DH.JOBS.warrior;
    var u = DH.ULTIMATES && DH.ULTIMATES[j.id];
    var raceObj = (DH.AVATAR.races || []).filter(function (r) { return r.id === cd.look.race; })[0];
    var coatObj = (DH.AVATAR.coats || []).filter(function (c) { return c.id === cd.look.coat; })[0];
    return '<div class="cc-guild-meta">' +
        '<span>' + (raceObj ? raceObj.icon + " " + DH.esc(raceObj.name) : "") + '</span>' +
        (coatObj && coatObj.id !== "solid" ? '<span>· ' + DH.esc(coatObj.name) + '</span>' : '') +
      '</div>' +
      '<div class="cc-job-name">' + j.icon + ' สไตล์: ' + j.name + '</div>' +
      '<div class="cc-job-passive">' + DH.esc(j.passive) + '</div>' +
      '<div class="cc-job-card">การ์ดติดตัว: ' + DH.CARDS[j.startCard].icon + ' ' + DH.CARDS[j.startCard].name + '</div>' +
      (u ? '<div class="cc-job-card">ท่าไม้ตาย: ' + u.icon + ' ' + u.name + '</div>' : '');
  }

  function tabsBarHtml() {
    return TABS.map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (st.tab === t[0] ? "true" : "false") + '" class="cc-tab' + (st.tab === t[0] ? " on" : "") + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join("");
  }

  function stepNavHtml() {
    var idx = tabIndex(st.tab);
    var prev = idx > 0 ? TABS[idx - 1] : null;
    var next = idx < TABS.length - 1 ? TABS[idx + 1] : null;
    return '<button type="button" class="btn-sec cc-step-btn" data-tab="' + (prev ? prev[0] : "") + '"' + (prev ? "" : " disabled") + '>◀ ' + (prev ? prev[1] : "เริ่มแรก") + '</button>' +
      '<span class="cc-step-idx">' + (idx + 1) + ' / ' + TABS.length + '</span>' +
      '<button type="button" class="btn-sec cc-step-btn" data-tab="' + (next ? next[0] : "") + '"' + (next ? "" : " disabled") + '>' + (next ? next[1] : "ครบแล้ว") + ' ▶</button>';
  }

  function refresh(what) {
    var $ = function (id) { return document.getElementById(id); };
    if (!$("ccPreview")) return;
    $("ccPreview").innerHTML = previewHtml();
    $("ccJobInfo").innerHTML = jobInfoHtml();
    $("ccTabs").innerHTML = tabsBarHtml();
    $("ccTabBody").innerHTML = TAB_FN[st.tab]();
    var nav = $("ccStepNav");
    if (nav) nav.innerHTML = stepNavHtml();
    var undoBtn = $("btnUndo");
    if (undoBtn) undoBtn.disabled = !st.history.length;
    var turnBtn = $("btnTurn");
    if (turnBtn) {
      turnBtn.textContent = st.back ? "🔄 หน้า" : "🔄 หลัง";
      turnBtn.setAttribute("aria-pressed", st.back ? "true" : "false");
    }
    var inpTop = $("inpName");
    if (inpTop && inpTop.value !== charDraft().name) inpTop.value = charDraft().name;
    var stage = $("ccStage");
    if (what !== "quiet") {
      stage.classList.remove("cc-pop");
      void stage.offsetWidth;
      stage.classList.add("cc-pop");
    }
    if (what === "job") playJobDemo(charDraft().job);
    // Keep active tab scrolled into view on narrow screens
    var onTab = $("ccTabs").querySelector(".cc-tab.on");
    if (onTab && onTab.scrollIntoView) {
      try { onTab.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" }); } catch (e) { /* ignore */ }
    }
  }

  function playJobDemo(job) {
    var actor = document.querySelector("#ccPreview .cc-actor");
    if (!actor) return;
    clearTimeout(st.demoTimer);
    actor.className = "cc-actor actor-unit anim-atk atk-" + DH.Avatar.attackStyle(job);
    st.demoTimer = setTimeout(function () {
      if (actor.isConnected) actor.className = "cc-actor";
    }, 1000);
  }

  function resumeBannerHtml() {
    var saved = opt.showResume && DH.Game && DH.Game.getSavedRun && DH.Game.getSavedRun();
    if (!saved) return "";
    var sg = saved.g;
    var stg = DH.STAGES[sg.stageIdx] || {};
    var mins = Math.max(1, Math.round((Date.now() - saved.savedAt) / 60000));
    var ago = mins < 60 ? mins + " นาทีที่แล้ว" : Math.round(mins / 60) + " ชั่วโมงที่แล้ว";
    return '<div class="resume-banner" id="ccResume">' +
      '<div><b>⏸ มีเกมที่เล่นค้างไว้</b><br><span>ด่าน ' + (sg.stageIdx + 1) + '/' + DH.STAGES.length + ' · ' + DH.esc((stg.name || "").split(" (")[0]) + ' · ⚔️ ' + sg.score + ' · ' + ago + '</span></div>' +
      '<div class="resume-actions">' +
        '<button type="button" class="btn-pri" id="btnResume">▶ เล่นต่อ</button>' +
        '<button type="button" class="btn-sec" id="btnDiscard">ทิ้ง</button>' +
      '</div>' +
    '</div>';
  }

  // ---------------------------------------------------------------- applying choices
  function randomizeColorsOnly(look) {
    var A = DH.AVATAR, P = DH.AVATAR_PALETTES || {};
    var pickHex = function (arr, fb) {
      if (!arr || !arr.length) return fb;
      return A.rgbToHex(arr[Math.floor(Math.random() * arr.length)]);
    };
    look.skin = pickHex(P.skin, "#f0be93");
    look.coatColor2 = pickHex(P.skin, "#f5efe6");
    look.coatColor3 = pickHex(P.skin, "#242630");
    look.markColor = pickHex(P.skin, "#f5efe6");
    look.hairColor = pickHex(P.hair, "#2c344a");
    look.eyeColor = pickHex(P.eye, "#385698");
    look.main = pickHex(P.cloth, "#d62c2c");
    look.trim = pickHex(P.cloth, "#e6b333");
    look.hatColor = pickHex(P.cloth, look.main);
    look.accColor = pickHex(P.cloth, look.trim);
    return look;
  }

  function applyChoice(field, raw) {
    var cd = charDraft();
    var L = cd.look;
    var A = DH.AVATAR, P = DH.AVATAR_PALETTES || {};
    if (field === "preset") {
      var pr = A.jobPreset[cd.job] || A.jobPreset.warrior;
      L.outfit = pr.outfit;
      L.main = A.palHex(P.cloth, pr.main, "#d62c2c");
      L.trim = A.palHex(P.cloth, pr.trim, "#e6b333");
      return;
    }
    if (field === "breed") {
      A.applyBreed(L, raw);
      return;
    }
    if (field === "blush") { L.blush = raw === "1"; return; }
    if (field === "weapon") { L.weapons = L.weapons || {}; L.weapons[cd.job] = raw; return; }
    if (field === "race") {
      var r = A.races.filter(function (x) { return x.id === raw; })[0];
      var rv = L.race !== raw ? (r && r.variants ? r.variants[0].id : "") : L.raceVar;
      A.applyRacePreset(L, raw, rv);
      if (["cat", "dog", "rabbit", "fox", "bear"].indexOf(raw) >= 0) st.breedFilter = raw;
      return;
    }
    if (field === "raceVar") {
      A.applyRacePreset(L, L.race, raw);
      return;
    }
    L[field] = raw;
  }

  function render(options) {
    opt = {};
    Object.keys(DEFAULTS).forEach(function (k) { opt[k] = options && options[k] !== undefined ? options[k] : DEFAULTS[k]; });
    var cd = charDraft();
    cd.look = DH.AVATAR.normalize(cd.look, cd.job);
    st.back = false;
    st.tab = "race";
    st.history = [];
    st.breedFilter = ["cat", "dog", "rabbit", "fox", "bear"].indexOf(cd.look.race) >= 0 ? cd.look.race : "all";

    var app = document.getElementById("app");
    app.innerHTML =
      '<div class="rpg-card cc-card cc-guild-card">' +
        '<div class="cc-head">' +
          '<div class="cc-head-title">' +
            '<span class="cc-guild-seal">🏰 เคาน์เตอร์กิลด์นักผจญภัย</span>' +
            '<h2>' + opt.title + '</h2>' +
          '</div>' +
          '<div class="cc-head-acts">' +
            '<button type="button" class="btn-sec cc-act-btn" id="btnRand" title="สุ่มตัวละครใหม่ทั้งหมด">🎲 สุ่มทั้งหมด</button>' +
            '<button type="button" class="btn-sec cc-act-btn" id="btnRandCol" title="สุ่มเฉพาะสี">🎨 สุ่มสี</button>' +
            '<button type="button" class="btn-sec cc-act-btn" id="btnUndo" disabled title="ย้อนกลับ 1 ขั้น">↩️ ย้อนกลับ</button>' +
            (opt.showMute && DH.Screens ? DH.Screens.muteButtonHtml() : '') +
          '</div>' +
        '</div>' +
        '<p class="cc-intro">' + opt.intro + '</p>' +
        resumeBannerHtml() +
        '<div class="cc-top">' +
          '<div class="cc-stage" id="ccStage">' +
            '<img class="cc-stage-bg" src="' + opt.assetBase + 'assets/bg/bg_plaza.webp" alt="">' +
            '<div class="cc-spot"></div>' +
            '<div id="ccPreview" style="--dash:34px"></div>' +
            '<button type="button" class="cc-turn" id="btnTurn" title="สลับมุมมองหน้า/หลัง">🔄 หลัง</button>' +
          '</div>' +
          '<div class="cc-side">' +
            '<label class="cc-lbl" for="inpName">ชื่อบนบัตรนักผจญภัย</label>' +
            '<input id="inpName" class="cc-name" value="' + DH.esc(cd.name) + '" maxlength="18" autocomplete="off" placeholder="พิมพ์ชื่อนักผจญภัย…">' +
            '<div id="ccJobInfo" class="cc-job-info"></div>' +
          '</div>' +
        '</div>' +
        '<div class="cc-tabs" id="ccTabs" role="tablist"></div>' +
        '<div class="cust-box cc-tab-body" id="ccTabBody"></div>' +
        '<div class="cc-step-nav" id="ccStepNav"></div>' +
        (opt.showTimed ? '<label class="cc-timed">' +
          '<input type="checkbox" id="chkTimed" ' + (cd.timed ? "checked" : "") + '> จับเวลาขณะทำโจทย์ (แนะนำ)' +
        '</label>' : '') +
        '<button type="button" class="btn-pri cc-start-btn" id="btnStartSolo" style="width:100%">' + opt.startLabel + '</button>' +
      '</div>';

    refresh("quiet");

    if (document.getElementById("btnResume")) {
      document.getElementById("btnResume").onclick = function () { DH.Game.resumeRun(); };
      document.getElementById("btnDiscard").onclick = function () {
        DH.Game.discardSavedRun();
        var b = document.getElementById("ccResume");
        if (b) b.remove();
      };
    }

    var card = app.querySelector(".cc-card");
    var colorUndoArmed = false;

    card.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || !card.contains(b) || b.disabled) return;
      var d = b.dataset;
      if (d.tab) { st.tab = d.tab; refresh("quiet"); return; }
      if (d.bf) { st.breedFilter = d.bf; refresh("quiet"); return; }
      if (d.job) {
        if (cd.job !== d.job) {
          pushUndo();
          cd.job = d.job; // changing job NEVER alters look (only weapon/style)
          saveChar();
        }
        refresh("job");
        return;
      }
      if (d.f) {
        pushUndo();
        applyChoice(d.f, d.v);
        saveChar();
        refresh();
      }
    });

    // Free <input type="color"> picker: live preview on input without closing dialog, full sync on change
    card.addEventListener("input", function (e) {
      var inp = e.target;
      if (inp.id === "inpNameTab") {
        cd.name = inp.value;
        var topInp = document.getElementById("inpName");
        if (topInp) topInp.value = inp.value;
        saveChar();
        return;
      }
      if (inp.dataset && inp.dataset.cf) {
        var f = inp.dataset.cf;
        if (!colorUndoArmed) { pushUndo(); colorUndoArmed = true; }
        cd.look[f] = inp.value.toLowerCase();
        var dot = inp.parentElement && inp.parentElement.querySelector(".swatch-free-dot");
        if (dot) dot.style.background = cd.look[f];
        var pv = document.getElementById("ccPreview");
        if (pv) pv.innerHTML = previewHtml();
        var undoBtn = document.getElementById("btnUndo");
        if (undoBtn) undoBtn.disabled = !st.history.length;
        saveChar();
      }
    });

    card.addEventListener("change", function (e) {
      var inp = e.target;
      if (inp.dataset && inp.dataset.cf) {
        colorUndoArmed = false;
        cd.look[inp.dataset.cf] = inp.value.toLowerCase();
        saveChar();
        refresh("quiet");
      }
    });

    document.getElementById("btnTurn").onclick = function () { st.back = !st.back; refresh(); };
    document.getElementById("inpName").oninput = function (e) {
      cd.name = e.target.value;
      var tabInp = document.getElementById("inpNameTab");
      if (tabInp) tabInp.value = e.target.value;
      saveChar();
    };
    if (opt.showTimed) document.getElementById("chkTimed").onchange = function (e) { cd.timed = e.target.checked; saveChar(); };

    document.getElementById("btnUndo").onclick = function () {
      clearInterval(st.shuffleTimer);
      if (popUndo()) refresh();
    };

    document.getElementById("btnRandCol").onclick = function () {
      clearInterval(st.shuffleTimer);
      pushUndo();
      randomizeColorsOnly(cd.look);
      saveChar();
      refresh();
    };

    document.getElementById("btnRand").onclick = function () {
      pushUndo();
      var jks = Object.keys(DH.JOBS);
      var ticks = 0;
      clearInterval(st.shuffleTimer);
      st.back = false;
      st.shuffleTimer = setInterval(function () {
        if (!document.getElementById("ccPreview")) { clearInterval(st.shuffleTimer); return; }
        cd.job = jks[Math.floor(Math.random() * jks.length)];
        cd.look = DH.AVATAR.random(cd.job, DH.Unlocks && DH.Unlocks.has);
        ticks++;
        if (ticks >= 7) {
          clearInterval(st.shuffleTimer);
          saveChar();
          refresh("job");
        } else {
          document.getElementById("ccPreview").innerHTML = previewHtml();
        }
      }, 75);
    };

    document.getElementById("btnStartSolo").onclick = function () {
      clearInterval(st.shuffleTimer);
      cd.name = (document.getElementById("inpName").value || "").trim() || "นักผจญภัย";
      saveChar();
      opt.onStart(cd);
    };
  }

  DH.Creator = { render: render, randomizeColorsOnly: randomizeColorsOnly };
})(window);
