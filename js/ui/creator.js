(function (global) {
  var DH = global.DH = global.DH || {};

  // Character creator: one big preview over the town square (info panel on the right), the name box under it,
  // then one horizontal card carousel per choice. New heroes (Look v4, art/heroes): job, face, hair, body, skin,
  // hair and clothes colour; an old saved look is turned into a new hero when the creator opens (DH.AVATAR.toV4).
  // Without hero pictures it falls back to the old six choices: tribe, play style, outfit, eyes, hat, skin.
  var st = { back: false, demoTimer: null, shuffleTimer: null, history: [], scroll: {} };

  // Single-player uses the defaults; the classroom phone page passes its own options.
  var DEFAULTS = {
    getChar: function () { return DH.Game.getChar(); },
    saveChar: function () { DH.Game.saveChar(); },
    title: "สร้างตัวละครของคุณ",
    intro: "",
    startLabel: "⛲ ยืนยันตัวละคร เข้าลานน้ำพุกลางเมือง ▶",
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

  function chips(field, items) {
    var cur = charDraft().look[field];
    return '<div class="chip-row">' + items.map(function (it) {
      return '<button type="button" class="chip' + (cur === it.id ? " on" : "") + '" data-f="' + field + '" data-v="' + DH.esc(it.id) + '">' + DH.esc(it.name) + '</button>';
    }).join("") + '</div>';
  }

  // ---------------------------------------------------------------- carousels (one row per choice)
  function carousel(id, label, cards, extra) {
    return '<div class="cc-crow" data-row="' + id + '">' +
      '<div class="cc-crow-lbl">' + label + '</div>' +
      '<div class="cc-crow-body">' +
        '<div class="cc-car">' +
          '<button type="button" class="cc-car-nav prev" data-scroll="-1" aria-label="เลื่อนไปทางซ้าย">‹</button>' +
          '<div class="cc-car-track">' + cards.join("") + '</div>' +
          '<button type="button" class="cc-car-nav next" data-scroll="1" aria-label="เลื่อนไปทางขวา">›</button>' +
        '</div>' + (extra || "") +
      '</div>' +
    '</div>';
  }

  function rowRace() {
    var A = DH.AVATAR, cd = charDraft();
    var race = A.races.filter(function (r) { return r.id === cd.look.race; })[0] || A.races[0];
    var cards = A.races.map(function (r) {
      var v = r.variants ? r.variants[0].id : "";
      var rp = A.racePreset(r.id, cd.look.race === r.id ? cd.look.raceVar : v);
      return thumb("race", r.id, lookWith(Object.assign({ hat: "" }, rp)), "crop-head", r.icon + " " + r.name);
    });
    return carousel("race", "เผ่า", cards, race.variants ? chips("raceVar", race.variants) : "");
  }

  function rowJob() {
    var cd = charDraft();
    var cards = Object.keys(DH.JOBS).map(function (jk) {
      var jb = DH.JOBS[jk];
      return '<button type="button" class="job-opt cc-job-opt' + (cd.job === jk ? " on" : "") + '" data-job="' + jk + '">' +
        '<span class="job-thumb">' + DH.Avatar.render(cd.look, jk, { still: true }) + '</span>' +
        '<span class="job-text"><b>' + jb.icon + ' ' + jb.name + '</b>' +
        '<span class="job-passive">' + DH.esc(jb.passive) + '</span></span>' +
      '</button>';
    });
    return carousel("job", "อาชีพ", cards);
  }

  function rowOutfit() {
    return carousel("outfit", "ชุด", DH.AVATAR.outfits.map(function (o) {
      return thumb("outfit", o.id, lookWith({ outfit: o.id }), "crop-body", o.name);
    }));
  }

  function rowEyes() {
    return carousel("eyes", "หน้าตา", DH.AVATAR.eyes.map(function (e) {
      return thumb("eyes", e.id, lookWith({ eyes: e.id, hat: "", acc: "" }), "crop-face", e.name);
    }));
  }

  function rowHat() {
    return carousel("hat", "หมวก", DH.AVATAR.hats.map(function (h) {
      return thumb("hat", h.id, lookWith({ hat: h.id }), "crop-hat", h.name, locked(h));
    }));
  }

  // One colour row: palette swatches plus a free colour picker (skin, hair, clothes).
  function rowColor(field, label, list) {
    var cur = String(charDraft().look[field] || "#808080").toLowerCase();
    var cards = (list || []).map(function (c, i) {
      var hx = DH.AVATAR.rgbToHex(c);
      return '<button type="button" class="swatch cc-skin' + (cur === hx ? " on" : "") + '" data-f="' + field + '" data-v="' + hx + '" style="background:' + hx + '" aria-label="' + label + ' ' + (i + 1) + '"></button>';
    });
    cards.unshift('<label class="swatch-free cc-skin" title="เลือกสีอิสระ">' +
      '<input type="color" class="cc-color-inp" data-cf="' + field + '" value="' + DH.esc(cur) + '" aria-label="เลือก' + label + 'อิสระ">' +
      '<span class="swatch-free-dot" style="background:' + DH.esc(cur) + '"></span>' +
      '<span class="swatch-free-ico">🎨</span>' +
    '</label>');
    return carousel(field, label, cards);
  }

  function rowSkin() { return rowColor("skin", "สีผิว", (DH.AVATAR_PALETTES || {}).skin); }

  // ---------------------------------------------------------------- new heroes (v4): face + hair + body pieces
  function rowFace() {
    return carousel("face", "หน้า", DH.HEROES.faces.map(function (f) {
      return thumb("face", f.id, lookWith({ face: f.id, hair: DH.AVATAR.hairFor(f.id)[0] || "" }), "crop-head", f.label || f.id);
    }));
  }

  function rowHair() {
    var list = DH.AVATAR.hairFor(charDraft().look.face);
    var cards = list.length ? list.map(function (h, i) {
      return thumb("hair", h, lookWith({ hair: h }), "crop-head", "แบบ " + (i + 1));
    }) : [thumb("hair", "", lookWith({ hair: "" }), "crop-head", "หัวโล้น")];
    return carousel("hair", "ทรงผม", cards);
  }

  function rowBody() {
    var wearable = DH.AVATAR.bodiesFor(charDraft().look.face);
    return carousel("body", "ชุด", DH.HEROES.bodies.filter(function (b) { return wearable.indexOf(b.id) >= 0; }).map(function (b, i) {
      var jb = DH.JOBS && DH.JOBS[b.job];
      return thumb("body", b.id, lookWith({ body: b.id }), "crop-body", (jb ? jb.icon + " " : "") + "ชุด " + (i + 1));
    }));
  }

  function rowsHtml() {
    var P = DH.AVATAR_PALETTES || {};
    if (charDraft().look.v === 4) {
      return rowJob() + rowFace() + rowHair() + rowBody() + rowSkin() + rowColor("hairColor", "สีผม", P.hair) + rowColor("main", "สีเสื้อ", P.cloth);
    }
    return rowRace() + rowJob() + rowOutfit() + rowEyes() + rowHat() + rowSkin();
  }

  // Keep each carousel where the player left it when the rows are redrawn after a pick.
  function saveScroll() {
    var rowsEl = document.querySelectorAll("#ccRows .cc-crow");
    for (var i = 0; i < rowsEl.length; i++) {
      var t = rowsEl[i].querySelector(".cc-car-track");
      if (t) st.scroll[rowsEl[i].dataset.row] = t.scrollLeft;
    }
  }

  function restoreScroll(centerPicked) {
    var rowsEl = document.querySelectorAll("#ccRows .cc-crow");
    for (var i = 0; i < rowsEl.length; i++) {
      var t = rowsEl[i].querySelector(".cc-car-track");
      if (!t) continue;
      var id = rowsEl[i].dataset.row;
      if (centerPicked || st.scroll[id] === undefined) {
        var on = t.querySelector(".on");
        if (on) t.scrollLeft = Math.max(0, on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2);
      } else {
        t.scrollLeft = st.scroll[id];
      }
    }
    updateNav();
  }

  // Arrow buttons slide the row with our own easing (smooth scrollBy is ignored by some browsers).
  function glide(t, dx) {
    var from = t.scrollLeft, to = Math.max(0, Math.min(t.scrollWidth - t.clientWidth, from + dx)), t0 = null;
    t.style.scrollSnapType = "none";
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 280);
      t.scrollLeft = from + (to - from) * (1 - Math.pow(1 - k, 3));
      if (k < 1) { requestAnimationFrame(step); return; }
      t.style.scrollSnapType = "";
      updateNav();
    }
    requestAnimationFrame(step);
  }

  function updateNav() {
    var cars = document.querySelectorAll("#ccRows .cc-car");
    for (var i = 0; i < cars.length; i++) {
      var t = cars[i].querySelector(".cc-car-track");
      var max = t.scrollWidth - t.clientWidth;
      cars[i].querySelector(".prev").disabled = t.scrollLeft <= 2;
      cars[i].querySelector(".next").disabled = t.scrollLeft >= max - 2;
    }
  }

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

  function refresh(what) {
    var $ = function (id) { return document.getElementById(id); };
    if (!$("ccPreview")) return;
    $("ccPreview").innerHTML = previewHtml();
    $("ccJobInfo").innerHTML = jobInfoHtml();
    saveScroll();
    $("ccRows").innerHTML = rowsHtml();
    restoreScroll(what === "all");
    var undoBtn = $("btnUndo");
    if (undoBtn) undoBtn.disabled = !st.history.length;
    var turnBtn = $("btnTurn");
    if (turnBtn) {
      turnBtn.hidden = charDraft().look.v === 4;   // no back pictures for the new heroes yet
      turnBtn.textContent = st.back ? "🔄 หน้า" : "🔄 หลัง";
      turnBtn.setAttribute("aria-pressed", st.back ? "true" : "false");
    }
    var inpTop = $("inpName");
    if (inpTop && inpTop.value !== charDraft().name) inpTop.value = charDraft().name;
    var stage = $("ccStage");
    if (what !== "quiet" && what !== "all") {
      stage.classList.remove("cc-pop");
      void stage.offsetWidth;
      stage.classList.add("cc-pop");
    }
    if (what === "job") playJobDemo(charDraft().job);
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

  function randomSkin(look) {
    var P = DH.AVATAR_PALETTES || {};
    if (P.skin && P.skin.length) look.skin = DH.AVATAR.rgbToHex(P.skin[Math.floor(Math.random() * P.skin.length)]);
    return look;
  }

  // "Random all" only rolls the six things the creator lets you pick.
  function randomHero(cd) {
    var A = DH.AVATAR;
    var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    var jks = Object.keys(DH.JOBS);
    cd.job = pick(jks);
    if (cd.look.v === 4) { cd.look = A.random(cd.job); return; }
    var L = cd.look;
    var r = pick(A.races);
    A.applyRacePreset(L, r.id, r.variants ? pick(r.variants).id : "");
    L.outfit = pick(A.outfits).id;
    L.eyes = pick(A.eyes).id;
    L.hat = Math.random() < 0.4 ? pick(A.hats.filter(function (h) { return !locked(h); })).id : "";
    if (Math.random() < 0.5) randomSkin(L);
    cd.look = A.normalize(L, cd.job);
  }

  function applyChoice(field, raw, target) {
    var cd = target || charDraft();
    var L = cd.look;
    var A = DH.AVATAR;
    if (field === "face") {
      L.face = raw;
      L.hair = A.hairFor(raw)[0] || "";
      var wear = A.bodiesFor(raw);
      if (wear.indexOf(L.body) < 0) {   // the other gender's uniform comes off: the job's own body instead
        L.body = (DH.HEROES.bodies.filter(function (b) { return b.job === cd.job && wear.indexOf(b.id) >= 0; })[0] || {}).id || wear[0] || "";
      }
      return;
    }
    if (field === "race") {
      var r = A.races.filter(function (x) { return x.id === raw; })[0];
      var rv = L.race !== raw ? (r && r.variants ? r.variants[0].id : "") : L.raceVar;
      A.applyRacePreset(L, raw, rv);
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
    cd.look = DH.AVATAR.toV4(cd.look, cd.job);
    st.back = false;
    st.history = [];
    st.scroll = {};

    var app = document.getElementById("app");
    var homeHref = !opt.assetBase ? "classroom/index.html" : "";
    app.innerHTML =
      '<div class="rpg-card cc-card">' +
        '<div class="cc-top-row" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">' +
          '<h1 class="cc-title" style="margin:0">' + opt.title + '</h1>' +
          (homeHref ? '<a class="btn-sec cc-home-btn" href="' + homeHref + '" style="flex:0 0 auto;padding:6px 12px;font-size:0.86rem;text-decoration:none">🏠 หน้าแรก</a>' : '') +
        '</div>' +
        (opt.intro ? '<p class="cc-intro">' + opt.intro + '</p>' : '') +
        resumeBannerHtml() +
        '<div class="cc-stage" id="ccStage">' +
          '<img class="cc-stage-bg" src="' + opt.assetBase + 'assets/bg/bg_plaza.webp" alt="">' +
          '<button type="button" class="cc-turn" id="btnTurn" title="สลับมุมมองหน้า/หลัง">🔄 หลัง</button>' +
          '<div class="cc-hero-spot">' +
            '<div class="cc-spot"></div>' +
            '<div id="ccPreview" style="--dash:34px"></div>' +
          '</div>' +
          '<div id="ccJobInfo" class="cc-job-info cc-info-ov"></div>' +
        '</div>' +
        '<div class="cc-under">' +
          '<div class="cc-name-row">' +
            '<label class="cc-crow-lbl" for="inpName">ชื่อ</label>' +
            '<input id="inpName" class="cc-name" value="' + DH.esc(cd.name) + '" maxlength="18" autocomplete="off" placeholder="พิมพ์ชื่อนักผจญภัย…">' +
          '</div>' +
          '<div class="cc-head-acts">' +
            '<button type="button" class="btn-sec cc-act-btn" id="btnRand" title="สุ่มตัวละครใหม่ทั้งหมด">🎲 สุ่มทั้งหมด</button>' +
            '<button type="button" class="btn-sec cc-act-btn" id="btnRandCol" title="สุ่มสีผิว">🎨 สุ่มสีผิว</button>' +
            '<button type="button" class="btn-sec cc-act-btn" id="btnUndo" disabled title="ย้อนกลับ 1 ขั้น">↩️ ย้อนกลับ</button>' +
            (opt.showMute && DH.Screens ? DH.Screens.muteButtonHtml() : '') +
          '</div>' +
        '</div>' +
        '<div class="cc-rows" id="ccRows"></div>' +
        (opt.showTimed ? '<label class="cc-timed">' +
          '<input type="checkbox" id="chkTimed" ' + (cd.timed ? "checked" : "") + '> จับเวลาขณะทำโจทย์ (แนะนำ)' +
        '</label>' : '') +
        '<button type="button" class="btn-pri cc-start-btn" id="btnStartSolo" style="width:100%">' + opt.startLabel + '</button>' +
      '</div>';

    refresh("all");
    var rowsBox = document.getElementById("ccRows");
    rowsBox.addEventListener("scroll", function () { updateNav(); }, true);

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
      if (d.scroll) {
        var t = b.parentElement.querySelector(".cc-car-track");
        if (t) glide(t, Number(d.scroll) * Math.max(120, t.clientWidth * 0.8));
        return;
      }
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
      randomSkin(cd.look);
      saveChar();
      refresh();
    };

    document.getElementById("btnRand").onclick = function () {
      pushUndo();
      var ticks = 0;
      clearInterval(st.shuffleTimer);
      st.back = false;
      st.shuffleTimer = setInterval(function () {
        if (!document.getElementById("ccPreview")) { clearInterval(st.shuffleTimer); return; }
        randomHero(cd);
        ticks++;
        if (ticks >= 7) {
          clearInterval(st.shuffleTimer);
          saveChar();
          refresh("all");
          playJobDemo(cd.job);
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

  // rowsFor(char): the choice rows for a character (tests).
  function rowsFor(cd) {
    var keep = opt;
    opt = Object.assign({}, DEFAULTS, { getChar: function () { return cd; } });
    try { return rowsHtml(); } finally { opt = keep; }
  }

  DH.Creator = { render: render, randomizeColorsOnly: randomizeColorsOnly, rowsFor: rowsFor, pick: function (cd, f, v) { applyChoice(f, v, cd); return cd.look; } };
})(window);
