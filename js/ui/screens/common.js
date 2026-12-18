// Building blocks shared by several scenes: top HUD strip, monster rig, monster HP panel, dash maths.
// Scenes reach them as DH.Screens.kit.<name>.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  K.bgFilterStyle = function (m) {
    if (!m || !m.isBoss) return "";
    if (m.phase === 2) return "filter:sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
    if (m.phase === 3) return "filter:brightness(0.62) contrast(1.15) saturate(1.25)";
    return "";
  };

  var HANG_RING_Y = {
    lift_cage: 11, lantern: 11, fort_gate: 11,
    bell: 12, egg_basket: 12, cage_wood: 12,
    shop_sign: 14, slime_swing: 15, sack: 21,
    fruit_crate: 22, veg_crate: 22, spiked_ball: 27
  };
  var TWIN_RING_OB = { shop_sign: true, fort_gate: true };
  var HANG_LOOK = {
    rope:  { out: "#291506", core: "#d97706", hi: "#fde68a", dash: "5 5" },
    vine:  { out: "#052e16", core: "#16a34a", hi: "#4ade80", dash: "6 7" },
    chain: { out: "#0f172a", core: "#94a3b8", hi: "#e2e8f0", dash: "8 4", inner: "#1e293b" },
    goo:   { out: "#134e4a", core: "#2dd4bf", hi: "#ccfbf1", dash: "4 8" }
  };

  function hangLineSvg(x1, y1, x2, y2, style, leaves) {
    var lk = HANG_LOOK[style] || HANG_LOOK.rope;
    var cap = style === "chain" ? "round" : "butt";
    var line = function (w, col, dash) {
      return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
        '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="' + cap + '"' +
        (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    };
    var out = style === "chain"
      ? line(7.5, lk.out, "8 4") + line(4.6, lk.core, "8 4") + line(2.0, lk.inner, "4 8") + line(1.4, lk.hi, "3 9")
      : line(6.8, lk.out) + line(4.0, lk.core) + line(2.0, lk.hi, lk.dash);
    if (style === "vine" && leaves) {
      var dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      var ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
      [34, 78, 126, 178].forEach(function (dist, i) {
        if (dist >= d) return;
        var s = i % 2 ? 1 : -1;
        var lx = x1 + ux * dist + nx * s * 4.8;
        var ly = y1 + uy * dist + ny * s * 4.8;
        var ang = Math.atan2(uy, ux) * 180 / Math.PI + s * 45;
        out += '<ellipse cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" rx="4.2" ry="2.2" transform="rotate(' +
          ang.toFixed(0) + ' ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')" fill="#22c55e" stroke="#052e16" stroke-width="1.3"/>';
      });
    }
    return out;
  }

  function hangArcSvg(dPath, style) {
    var lk = HANG_LOOK[style] || HANG_LOOK.rope;
    var p = function (w, col, dash) {
      return '<path d="' + dPath + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' +
        (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    };
    return style === "chain"
      ? p(7.5, lk.out, "8 4") + p(4.6, lk.core, "8 4") + p(2.0, lk.inner, "4 8")
      : p(6.8, lk.out) + p(4.0, lk.core) + p(2.0, lk.hi, lk.dash);
  }

  function hangSvgHtml(m, h, rs) {
    var ringY = HANG_RING_Y[m.ob] || 14;
    var twin = !!TWIN_RING_OB[m.ob];
    var out = "";
    if (h.pulley) {
      var py = -44, px = 59, pr = 11;
      if (twin) {
        out += hangLineSvg(27, ringY, 48, -12, rs, false) + hangLineSvg(69, ringY, 48, -12, rs, false);
        out += '<circle cx="48" cy="-12" r="3.6" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>';
      }
      out += hangLineSvg(48, twin ? -12 : ringY, 48, py, rs, true);
      out += '<g class="hang-free-rope">' + hangLineSvg(70, py, 100, 130, rs, true) + '</g>';
      out += hangArcSvg("M 48 " + py + " A " + pr + " " + pr + " 0 0 1 70 " + py, rs);
      // Ceiling hanger bracket + grooved pulley wheel sitting neatly on top of the rope turn
      out += '<line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="-460" stroke="#0f172a" stroke-width="7"/>' +
        '<line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="-460" stroke="#64748b" stroke-width="3.6"/>' +
        '<circle cx="' + px + '" cy="' + py + '" r="13.5" fill="#78350f" stroke="#0f172a" stroke-width="2.4"/>' +
        '<circle cx="' + px + '" cy="' + py + '" r="8.2" fill="#451a03" stroke="#d97706" stroke-width="1.4"/>' +
        '<path d="M ' + (px - 3.5) + ' ' + py + ' L ' + (px - 3.5) + ' ' + (py - 17) + ' L ' + (px + 3.5) + ' ' + (py - 17) + ' L ' + (px + 3.5) + ' ' + py + ' Z" fill="#94a3b8" stroke="#0f172a" stroke-width="1.8"/>' +
        '<circle cx="' + px + '" cy="' + py + '" r="3.4" fill="#fbbf24" stroke="#0f172a" stroke-width="1.4"/>';
    } else {
      var up = [], side = [];
      (h.ropes || []).forEach(function (a) {
        if (a > 0 && a < 180) up.push(a);
        else side.push(a);
      });
      side.forEach(function (a) {
        var sx = a === 180 ? 22 : 74;
        var sStyle = (rs === "chain" && m.ob === "spiked_ball") ? "rope" : rs;
        out += hangLineSvg(sx, 66, a === 180 ? sx - 680 : sx + 680, 66, sStyle, false);
      });
      if (twin && up.length === 1) {
        out += hangLineSvg(27, ringY, 48, -12, rs, false) + hangLineSvg(69, ringY, 48, -12, rs, false);
        out += '<circle cx="48" cy="-12" r="3.6" fill="#92400e" stroke="#1c1917" stroke-width="1.6"/>';
      }
      up.forEach(function (a, idx) {
        var rad = a * Math.PI / 180;
        var c = Math.cos(rad), s = Math.sin(rad);
        var ax = (twin && up.length >= 2) ? (c > 0.01 ? 69 : (c < -0.01 ? 27 : (idx ? 69 : 27))) : 48;
        var ay = (twin && up.length === 1) ? -12 : ringY;
        out += hangLineSvg(ax, ay, ax + c * 580, ay - s * 580, rs, true);
      });
    }
    return '<svg class="work-hang-svg" viewBox="0 0 96 96" overflow="visible" aria-hidden="true">' + out + '</svg>';
  }

  // Monster = action wrapper (enter / lunge / hurt / dead) > rig with its own idle loop > overlapping layered parts.
  // workInner: extra markup inside a work target's slot (the classroom's work crew, K.workCrewHtml).
  K.monsterHtml = function (m, animClass, extraStyle, workInner) {
    if (m.work) {
      var h = m.hang && Array.isArray(m.hang.ropes) && m.hang.ropes.length ? m.hang : null;
      if (!h) {
        return '<div class="monster-slot work-slot ' + (animClass || "anim-mon-idle") + '" style="' + (extraStyle || "") + '">' +
          '<img class="work-prop" src="' + DH.esc(m.sprite) + '" alt="' + DH.esc(m.name) + '">' +
          (workInner || "") +
          '<div class="monster-shadow"></div></div>';
      }
      var rs = h.rs || ((m.ob === "lift_cage" || m.ob === "fort_gate" || m.ob === "bell" || m.ob === "spiked_ball")
        ? "chain"
        : (m.ob === "sack" && (m.zoneId === "goblin" || /gob|tree|branch/i.test(m.bg || "")) ? "vine" : "rope"));
      var hasSide = h.ropes.some(function (a) { return a === 0 || a === 180; });
      var isLava = /lava|dragon/i.test(m.bg || "") || m.zoneId === "dragon" || m.stage === 5;
      var cls = "monster-slot work-slot is-hanging" + (h.pulley ? " is-pulley" : "") + (hasSide ? " has-side-rope" : "") +
        (isLava ? " is-lava" : "") + " " + (animClass || "anim-mon-idle");
      return '<div class="' + cls + '" style="' + (extraStyle || "") + '">' +
        '<div class="work-hang-unit">' +
          hangSvgHtml(m, h, rs) +
          '<img class="work-prop" src="' + DH.esc(m.sprite) + '" alt="' + DH.esc(m.name) + '">' +
        '</div>' +
        (workInner || "") +
        '<div class="monster-shadow"></div></div>';
    }
    var rig = (DH.MONSTER_RIGS && DH.MONSTER_RIGS[m.id]) || { parts: [], fx: [] };
    var fallbackSrc = DH.esc(m.sprite);
    var baseSrc = rig.baseSrc ? DH.esc(rig.baseSrc) : fallbackSrc;
    var baseClip = rig.base ? (' style="clip-path:' + rig.base + '"') : "";
    var mini = m.mini && m.look ? m.look : null;
    var hidden = (mini && mini.hide) || [];
    var parts = (rig.parts || []).filter(function (p) { return hidden.indexOf(p.name) < 0; }).map(function (p) {
      var pSrc = p.src ? DH.esc(p.src) : fallbackSrc;
      var st = "transform-origin:" + (p.pivot || "50% 50%") + ";z-index:" + (p.z || 3) + (p.clip ? ";clip-path:" + p.clip : "");
      return '<img class="mon-part part-' + p.name + '" src="' + pSrc + '" alt="" style="' + st + '">';
    }).join("");
    var fx = (rig.fx || []).map(function (f) {
      return '<span class="mon-fx fx-' + f.name + '" style="left:' + f.left + ';top:' + f.top + '"></span>';
    }).join("");
    var atkSeq = rig.atkSeq || [];
    var seqTag = atkSeq.length ? (" seq-" + atkSeq.length + "f") : "";
    var atkHtml = atkSeq.map(function (src, idx) {
      return '<img class="mon-atk-frame atk-f-' + idx + '" src="' + DH.esc(src) + '?v=9" alt="">';
    }).join("");
    var miniAct = mini ? ' style="scale:' + (Number(mini.size) || 0.6) + ';transform-origin:50% 100%"' : '';
    var miniObj = mini && mini.filter ? ' style="filter:' + DH.esc(mini.filter) + '"' : '';
    return '<div class="monster-slot mon-' + DH.esc(m.id) + seqTag + (mini ? " is-mini" : "") + ' ' + (animClass || "anim-mon-idle") + '" style="' + (extraStyle || "") + '">' +
      '<div class="mon-act"' + miniAct + '>' +
        '<div class="monster-obj mon-rig rig-' + DH.esc(m.id) + (m.isBoss ? " is-boss phase-" + (m.phase || 1) : "") + '" role="img" aria-label="' + DH.esc(m.name) + '"' + miniObj + '>' +
          '<div class="mon-idle-layer"><img class="mon-base" src="' + baseSrc + '" alt=""' + baseClip + '>' + parts + fx + '</div>' +
          atkHtml +
        '</div>' +
      '</div>' +
      '<div class="monster-shadow shadow-' + DH.esc(m.id) + '"' + (mini ? ' style="scale:' + (Number(mini.size) || 0.6) + ';transform-origin:50% 50%"' : '') + '></div>' +
    '</div>';
  };

  // Classroom quest days: the people doing the job around a work target, each at the spot and in the pose
  // the question's forces call for (DH.QuestDays.crewFor). Goes inside the work slot (K.monsterHtml's workInner).
  //   crew: [{ id, name, job, look, pose, side: "L"|"R", flip }]   opts.pulley: the load hangs on a pulley
  // Each job is the hero's own action pose (DH.Avatar opts.action), facing the prop: side poses are drawn facing
  // right, so a person right of the prop turns left (mirror, inside the stack where the crew's scale animations
  // can't undo it); is-posed stops is-flip mirroring the stack again. lift_up is a front pose: as before.
  var CREW_ACTION = { pull: "pull_rope", push: "push_crate", lift: "lift_up" };
  // Pull / push walk with the cart (is-walkpose, go-R / go-L: the way the load goes, so the crew travels with it);
  // the puller's rope and the pulley hauler's rope are held in the hero's own fists (DH.Avatar opts.hold).
  K.workCrewHtml = function (crew, opts) {
    var count = {};
    return (crew || []).map(function (c) {
      var n = count[c.side] = (count[c.side] || 0) + 1;
      var hauler = c.pose === "rope" && !!(opts && opts.pulley);
      var action = CREW_ACTION[c.pose] || (hauler ? "lift_up" : "");
      var posed = !!action && (DH.Avatar.actionHand ? !!DH.Avatar.actionHand(c.look, action) : true);
      var sidePose = posed && action !== "lift_up";
      var walkPose = posed && (c.pose === "pull" || c.pose === "push");
      var go = c.pose === "pull" ? c.side : (c.side === "L" ? "R" : "L");
      var av = { noWeapon: true };                                        // weapons away: hands free for the job
      if (action) { av.action = action; av.mirror = sidePose ? c.side === "R" : false; }
      if (walkPose) av.walking = true;
      if (posed && c.pose === "pull") av.hold = "rope";
      if (posed && hauler) av.hold = "rope-up";
      return '<div class="work-crew side-' + DH.esc(c.side) + ' pose-' + DH.esc(c.pose) + (c.flip ? ' is-flip' : '') + (n > 1 ? ' is-outer' : '') + (sidePose ? ' is-posed' : '') +
        (walkPose ? ' is-walkpose go-' + go : '') + (posed && hauler ? ' is-hauler' : '') +
        '" data-id="' + DH.esc(c.id || "") + '">' +
        (c.pose === "pull" && !posed ? '<i class="crew-rope"></i>' : '') +
        DH.Avatar.render(c.look, c.job, av) +
        (c.name ? '<div class="actor-tag">' + DH.esc(c.name) + '</div>' : '') +
      '</div>';
    }).join("");
  };

  // After a work crew is on the page: stand everyone on one ground line and fit each posed hero to the prop,
  // measuring the drawn pixels (sprites have transparent margins, so boxes alone leave people floating).
  //   ground: the prop's drawn bottom (its shadow moves there); a hanging prop's ground is its floor shadow.
  //   Heights are read from the layout (offsets inside the slot), so entrance / walk animations can't skew them.
  //   pusher: steps in until its fists touch the prop's drawn edge; puller: its held rope runs to the prop;
  //   pulley hauler: stands under the wheel, the rope hangs straight down from the wheel into its raised fist.
  // Works in screen pixels divided by the stage's own scale. Safe to call again (it measures from scratch).
  K.snapCrew = function (root) {
    var slot = root && (root.classList && root.classList.contains("work-slot") ? root : root.querySelector(".work-slot"));
    if (!slot) return;
    var k = slot.getBoundingClientRect().width / (slot.offsetWidth || 1) || 1;
    var prop = slot.querySelector(".work-prop");
    // pictures still loading (the prop, or a hero's layers) can't be measured yet: measure again when each arrives
    slot.querySelectorAll(".work-prop, .work-crew img.px-layer").forEach(function (im) {
      if (!im.complete && !im._snapWait) {
        im._snapWait = true;
        im.addEventListener("load", function () { im._snapWait = false; K.snapCrew(slot); }, { once: true });
      }
    });
    var edge = prop ? K.drawnBox(prop) : null;
    var shadow = slot.querySelector(".monster-shadow");
    var sl = shadow ? inSlot(shadow, slot) : null, shadowMid = sl ? sl.y + sl.h / 2 : null;
    var pf = prop ? K.drawnFrac(prop) : null, pl = prop ? inSlot(prop, slot) : null;
    var ground = slot.classList.contains("is-hanging") || !pf || pf.none || !pl ? shadowMid : pl.y + pf.b * pl.h;
    if (shadow) shadow.style.transform = ground != null && shadowMid != null && ground !== shadowMid
      ? "translateY(" + (ground - shadowMid).toFixed(1) + "px)" : "";
    slot.querySelectorAll(".work-crew").forEach(function (c) {
      c.style.transform = "";
      var dy = 0;
      if (ground != null) {
        var feet = K.feetY(c, slot);
        if (feet != null) dy = ground - feet;
      }
      var dx = 0, fist = c.querySelector(".pose-fist");
      var f = fist ? fist.getBoundingClientRect() : null;
      if (f && c.classList.contains("is-hauler")) {
        var line = slot.querySelector(".hang-free-rope line");
        var rope = c.querySelector(".held-rope");
        if (line && rope) {
          var m = line.getScreenCTM(), p = line.getPointAtLength(0);
          var tx = m.a * p.x + m.c * p.y + m.e, ty = m.b * p.x + m.d * p.y + m.f;
          dx = (tx - f.left) / k;
          rope.style.setProperty("--rope-h", Math.max(0, (f.top - ty) / k + dy).toFixed(1) + "px");
          slot.classList.add("has-hauler");
        }
      } else if (f && edge) {
        var at = K.drawnEdgesAt(prop, f.top + dy * k);   // the prop's edge at the hands' height
        var target = c.classList.contains("side-L") ? at.left : at.right;
        if (c.classList.contains("pose-push")) dx = (target - f.left) / k;
        else if (c.classList.contains("pose-pull")) {
          var held = c.querySelector(".held-rope");
          if (held) held.style.width = Math.max(0, Math.abs(f.left - target) / k + 4).toFixed(1) + "px";
        }
      }
      if (dx || dy) c.style.transform = "translate(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px)";
    });
  };
  // An element's layout box inside the slot (offsets, unscaled, no transforms or animations); null if not inside.
  function inSlot(el, slot) {
    var x = 0, y = 0, e = el;
    while (e && e !== slot) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return e === slot ? { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight } : null;
  }
  // A crew hero's lowest drawn pixel (its feet) as a layout y inside the slot, from the sprite layers
  // (not its own shadow); null until its pictures have loaded.
  K.feetY = function (crew, slot) {
    var best = null;
    crew.querySelectorAll(".avatar-stack img.px-layer:not(.lyr-shadow)").forEach(function (im) {
      var f = K.drawnFrac(im), b = f && !f.none ? inSlot(im, slot) : null;
      if (b && (best == null || b.y + f.b * b.h > best)) best = b.y + f.b * b.h;
    });
    return best;
  };
  // A picture's drawn (non-transparent) left / right / bottom on screen; its box if it can't be read
  // (none: true when it has no drawn pixel). The pixel scan is cached per picture.
  var DRAWN = {};
  // The drawn part of a picture as fractions of its size {l, r, b} ({none} if blank); null until it loads.
  K.drawnFrac = function (img) {
    if (!img.complete || !img.naturalWidth) return null;
    var key = img.currentSrc || img.src;
    if (DRAWN[key]) return DRAWN[key];
    try {
      var w = img.naturalWidth, h = img.naturalHeight, cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      var cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
      var d = cx.getImageData(0, 0, w, h).data, lo = w, hi = -1, bot = -1, rows = [];
      for (var y = 0; y < h; y++) {
        var rl = -1, rr = -1;
        for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (rl < 0) rl = x; rr = x; }
        rows.push(rl < 0 ? null : [rl / w, (rr + 1) / w]);
        if (rl >= 0) { if (rl < lo) lo = rl; if (rr > hi) hi = rr; bot = y; }
      }
      return (DRAWN[key] = hi < 0 ? { none: true } : { l: lo / w, r: (hi + 1) / w, b: (bot + 1) / h, rows: rows });
    } catch (e) { return null; }
  };
  // The picture's drawn left / right on screen near one screen height (a few rows around it), e.g. where a hand
  // meets a cart, not the tip of its handle; the whole picture's edges if nothing is drawn there.
  K.drawnEdgesAt = function (img, yScreen) {
    var r = img.getBoundingClientRect(), f = K.drawnFrac(img);
    if (!f || f.none) return K.drawnBox(img);
    var n = f.rows.length, row = Math.floor((yScreen - r.top) / r.height * n), lo = 2, hi = -1;
    for (var i = Math.max(0, row - 2); i <= Math.min(n - 1, row + 2); i++) {
      var e = f.rows[i];
      if (e) { if (e[0] < lo) lo = e[0]; if (e[1] > hi) hi = e[1]; }
    }
    if (hi < 0) return K.drawnBox(img);
    return { left: r.left + lo * r.width, right: r.left + hi * r.width };
  };
  K.drawnBox = function (img) {
    var r = img.getBoundingClientRect(), f = K.drawnFrac(img);
    if (!f || f.none) return { left: r.left, right: r.right, bottom: r.bottom, none: !!f };
    // the pictures fill their box (pixelated square sprites)
    return { left: r.left + f.l * r.width, right: r.left + f.r * r.width, bottom: r.top + f.b * r.height };
  };

  // Top strip on every in-run screen: hero, hearts, stage / timer text, score, home, mute.
  K.hudBar = function (g, charDraft) {
    var jb = DH.JOBS[charDraft.job] || DH.JOBS.warrior;
    var hs = "";
    for (var i = 0; i < g.maxHearts; i++) hs += i < g.hearts ? "❤️" : "🖤";
    var tired = g.hearts <= 0 && g.phase !== "LOBBY";
    return '<div class="hud-strip">' +
      '<span>' + jb.icon + ' ' + DH.esc(charDraft.name) + ' ' + hs +
        (tired ? ' <b class="hud-tired" title="หัวใจหมด: ดาเมจ ×0.5 จนกว่าจะฟื้น">😵 หมดแรง</b>' : '') +
      '</span>' +
      '<span id="sTimerTxt" style="color:var(--gold)">ด่าน ' + (g.stageIdx + 1) + '/' + DH.STAGES.length + '</span>' +
      '<span style="color:var(--gold)">⚔️ ' + g.score + (g.streak >= 2 ? ' ' + (DH.Combat ? DH.Combat.streakBadge(g.streak) : '· 🔥' + g.streak) : '') + K.homeButtonHtml(g) + K.muteButtonHtml() + '</span>' +
    '</div>';
  };

  K.homeButtonHtml = function (g) {
    var inRun = g && g.phase !== "LOBBY" && g.phase !== "SUMMARY";
    return '<button type="button" class="mute-btn" data-home="' + (inRun ? "run" : "lobby") + '" aria-label="หน้าแรก" title="กลับหน้าแรก">🏠</button>';
  };

  if (global.document && !DH._soloHomeBound) {
    DH._soloHomeBound = true;
    global.document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("[data-home]");
      if (!b) return;
      var msg = b.dataset.home === "run"
        ? "ออกไปหน้าแรก? ความคืบหน้าของรอบนี้ถูกบันทึกไว้แล้ว กลับมาเล่นต่อได้"
        : "ออกไปหน้าแรก?";
      if (global.confirm(msg)) {
        if (DH.Game && DH.Game.saveRun) DH.Game.saveRun(true);
        global.location.href = "classroom/index.html";
      }
    });
  }

  K.muteButtonHtml = function () {
    var on = DH.SFX.isEnabled();
    return '<button type="button" class="mute-btn" data-mute="1" aria-label="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '" title="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '">' + (on ? "🔊" : "🔇") + '</button>';
  };

  // Compact monster HP panel above the question / answer key.
  K.monsterMiniHud = function (m) {
    if (m.work) {
      var done = Math.max(0, Math.min(100, Math.round(100 * (1 - m.hp / Math.max(1, m.maxHp)))));
      return '<div class="mon-mini">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<b style="font-size:0.95rem;color:#fef08a">' + DH.esc(m.subtitle) + '</b>' +
          '<span style="font-size:0.8rem;color:#cbd5e1;font-weight:700">งานเสร็จ ' + done + '%</span>' +
        '</div>' +
        '<div class="hp-track"><div class="hp-fill work-fill" style="width:' + done + '%"></div></div>' +
        K.targetLine(DH.Game.getState()) +
      '</div>';
    }
    var pct = Math.max(0, Math.min(100, 100 * m.hp / Math.max(1, m.maxHp)));
    var bonusHp = (DH.Game.getState() || {}).bossBonusHp || 0;
    return '<div class="mon-mini">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<b style="font-size:0.95rem;color:#fef08a">' + DH.esc(m.name) + (m.isBoss ? ' (เฟส ' + m.phase + '/3)' : '') + (m.isBoss && bonusHp > 0 ? ' <span style="color:#fb923c;font-size:0.78rem">(+' + bonusHp + ' HP)</span>' : '') + '</b>' +
        '<span style="font-size:0.8rem;color:#cbd5e1;font-weight:700">HP ' + m.hp + ' / ' + m.maxHp + '</span>' +
      '</div>' +
      '<div class="hp-track"><div class="hp-fill" style="width:' + pct + '%"></div></div>' +
      K.targetLine(DH.Game.getState()) +
    '</div>';
  };

  // How much damage is still needed to finish this monster, and how hard that is.
  K.targetLine = function (g) {
    if (!g || !g.monster) return "";
    var m = g.monster;
    var unit = m.work ? "แต้มงาน" : "ดาเมจ";
    var left = Math.max(0, m.count - g.qInStage + (g.phase === "QUESTION" ? 1 : 0));
    var cls, txt;
    if (m.hp <= 0) {
      cls = "ok";
      txt = (m.work ? "✅ งานเสร็จแล้ว!" : "🎯 โค่นได้แล้ว!");
    } else if (left === 0) {
      cls = "bad";
      txt = "🎯 ไม่เหลือข้อให้โจมตีแล้ว (ขาดอีก " + m.hp + " " + unit + ")";
    } else {
      var per = Math.ceil(m.hp / left);
      var hint;
      if (per <= m.baseDmg) { cls = "ok"; hint = "ตอบถูกครบก็พอ"; }
      else if (per <= Math.round(m.baseDmg * 1.5)) { cls = "warn"; hint = "ต้องตอบถูกและเร็ว"; }
      else { cls = "bad"; hint = "ต้องตอบถูกเร็ว + ใช้การ์ดดาบคู่"; }
      txt = "🎯 " + (m.isBoss ? "เป้าโค่นมังกร: " : "") + "ขาดอีก " + m.hp + " " + unit + " ใน " + left + " ข้อ (≈" + per + "/ข้อ · " + hint + ")";
    }
    return '<div class="target-line t-' + cls + '">' + txt + '</div>';
  };

  K.hitStop = function (stageEl, delayMs, durMs) {
    if (!stageEl) return;
    var wait = delayMs == null ? 460 : delayMs;
    var hold = durMs == null ? 80 : durMs;
    setTimeout(function () {
      if (!stageEl || !stageEl.isConnected) return;
      stageEl.classList.add("is-hitstop");
      setTimeout(function () {
        if (stageEl) stageEl.classList.remove("is-hitstop");
      }, hold);
    }, wait);
  };

  // Melee dashes and monster lunges should close the actual gap between the two, whatever the screen width.
  K.setDashDistance = function () {
    var stage = document.querySelector(".scene-stage");
    var row = document.querySelector(".actors-row");
    var hero = row && row.querySelector(".avatar-stack");
    var mon = row && row.querySelector(".monster-obj");
    if (!hero || !mon || !stage) return;
    var stR = stage.getBoundingClientRect();
    var rowR = row.getBoundingClientRect();
    var hR = hero.getBoundingClientRect();
    var mR = mon.getBoundingClientRect();
    var gap = mR.left - hR.right;
    var dashY = Math.round((mR.top + mR.height * 0.55) - (hR.top + hR.height * 0.50));
    stage.style.setProperty("--dash", Math.max(30, Math.round(gap + 12)) + "px");
    stage.style.setProperty("--dash-y", dashY + "px");
    stage.style.setProperty("--hero-fx-x", Math.round(hR.left + hR.width * 0.55 - stR.left) + "px");
    stage.style.setProperty("--hero-fx-y", Math.round(hR.top + hR.height * 0.50 - stR.top) + "px");
    stage.style.setProperty("--mon-fx-x", Math.round(mR.left + mR.width * 0.42 - stR.left) + "px");
    stage.style.setProperty("--mon-fx-y", Math.round(mR.top + mR.height * 0.50 - stR.top) + "px");

    var mouth = mon.querySelector(".fx-fire-glow");
    var mPt = mouth ? mouth.getBoundingClientRect() : null;
    var mx = mPt ? (mPt.left + mPt.width / 2 - rowR.left - 8) : (mR.left + mR.width * 0.16 - rowR.left);
    var my = mPt ? (mPt.top + mPt.height / 2 - rowR.top + 4) : (mR.top + mR.height * 0.70 - rowR.top);
    var hx = hR.left + hR.width * 0.52 - rowR.left;
    var hy = hR.top + hR.height * 0.50 - rowR.top;
    var dx = hx - mx;
    var dy = hy - my;
    row.style.setProperty("--mouth-x", Math.round(mx) + "px");
    row.style.setProperty("--mouth-y", Math.round(my) + "px");
    row.style.setProperty("--fire-dx", Math.round(dx) + "px");
    row.style.setProperty("--fire-dy", Math.round(dy) + "px");
    row.style.setProperty("--fire-dist", Math.round(Math.hypot(dx, dy)) + "px");
    row.style.setProperty("--fire-ang", (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + "deg");
  };

  // ---------------------------------------------------------------- story (js/data/story.js)
  function storyOf(m) { return (DH.STORY && DH.STORY.stages[m.zoneId || m.id]) || null; }

  // Chapter opening on the ENCOUNTER card: title, active side-quest, scene, the boss's line, ป้ามิว's quest note.
  K.chapterHtml = function (m, bonusHp, activeQuest, rewardMsg) {
    var S = storyOf(m);
    if (!S) return "";
    var tipWho = (DH.STORY.who && DH.STORY.who.tip) || "🐱 ป้ามิว";
    var tipPic = DH.NPCS ? DH.NPCS.portraitHtml(tipWho, { size: "sm" }) : "";
    var qHtml = "";
    if (activeQuest) {
      var qPic = DH.NPCS ? DH.NPCS.portraitHtml(activeQuest.who, { size: "sm" }) : "";
      qHtml = '<div class="npc-line story-side-quest">' + qPic +
        '<div class="npc-line-body"><b>📋 เควสกิลด์: ' + DH.esc(activeQuest.title) + '</b> — ' + DH.esc(activeQuest.flavour) +
          (rewardMsg ? '<div class="story-q-rew">' + DH.esc(rewardMsg) + '</div>' : '') +
        '</div></div>';
    }
    var tipHtml = '<div class="npc-line story-hooky">' + tipPic +
        '<div class="npc-line-body"><b>' + DH.esc(tipWho) + ':</b> ' + DH.esc(S.hooky) + '</div>' +
      '</div>';
    // Zones (js/data/zones.js): a quest card shows only its own story; the zone boss shows the boss line + tip.
    if (m.questId) {
      var npc = DH.NPCS ? DH.NPCS.resolve(m.who) : null;
      var npcPic = DH.NPCS ? DH.NPCS.portraitHtml(m.who, { size: "sm" }) : "";
      return '<div class="story-chapter">' +
        '<div class="story-title">' + DH.esc(m.subtitle) + ' <span class="story-step">' + (m.work ? "งานเควส" : "เควสล่า") + '</span></div>' +
        '<div class="npc-line story-trail">' + npcPic +
          '<div class="npc-line-body">' + (npc ? '<b>' + DH.esc(npc.name) + ':</b> ' : '') + DH.esc(m.open) + '</div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="story-chapter">' +
      '<div class="story-title">📖 ' + DH.esc(S.title) + (m.zoneBoss ? ' <span class="story-step">บอสประจำเขต</span>' : '') + '</div>' +
      (m.zoneBoss ? '' : qHtml) +
      (m.zoneBoss ? (bonusHp > 0 && S.openBonus ? '<div class="story-open">' + DH.esc(S.openBonus) + '</div>' : '')
             : '<div class="story-open">' + DH.esc(S.open) + (bonusHp > 0 && S.openBonus ? " " + DH.esc(S.openBonus) : "") + '</div>') +
      '<div class="story-boss">💬 "' + DH.esc(S.boss) + '"</div>' +
      tipHtml +
    '</div>';
  };

  // One story line after a monster falls ("win") or runs away ("escape").
  K.storyLine = function (m, kind) {
    var S = storyOf(m);
    return S && S[kind] ? '<div class="story-line">' + DH.esc(S[kind]) + '</div>' : "";
  };

  // The ending: "win", "eat" or "burn" — with speaker NPC portrait (T40).
  K.endingHtml = function (kind) {
    var E = DH.STORY && DH.STORY.endings;
    if (!E || !E[kind]) return "";
    var isWin = kind === "win";
    var who = isWin ? ((DH.STORY.who && DH.STORY.who.sage) || "🐻 หัวหน้าบรุน") : ((DH.STORY.who && DH.STORY.who.retry) || "🐱 ป้ามิว");
    var pic = DH.NPCS ? DH.NPCS.portraitHtml(who, { size: "md" }) : "";
    var line = isWin ? E.sage : E.retry;
    return '<div class="story-line">' + DH.esc(E[kind]) + '</div>' +
      '<div class="npc-line story-ending-npc">' + pic +
        '<div class="npc-line-body"><b>' + DH.esc(who) + ':</b> "' + DH.esc(line) + '"</div>' +
      '</div>';
  };

  // ---------------------------------------------------------------- battle-beat lab (index.html?lab=1)
  var beatEnvP = null, beatEnvKey = "";

  // Hero sprite + monster puppets for the battle stage, built once per look/job.
  K.beatEnv = function () {
    var ch = DH.Game.getChar(), key = ch.job + "|" + JSON.stringify(ch.look);
    if (!beatEnvP || key !== beatEnvKey) {
      beatEnvKey = key;
      var puppets = {};
      beatEnvP = Promise.all([DH.Stage.hero(ch.look, ch.job)].concat(Object.keys(DH.MONSTERS).map(function (id) {
        return DH.Puppet.load(DH.MONSTERS[id]).then(function (p) { puppets[id] = p; });
      }))).then(function (r) { return { hero: r[0], job: ch.job, puppets: puppets }; });
    }
    return beatEnvP;
  };

  // Mount the scene make(env) in #hostId once the stage is ready (ignored if the screen moved on).
  K.mountBeat = function (hostId, make, opts) {
    K.beatEnv().then(function (env) {
      var host = document.getElementById(hostId);
      if (host) DH.Stage.mount(host, make(env), opts);
    });
  };

  // Reveal: the 3 actions with right/wrong, the player's pick, and Hooky's reason for each.
  K.actionsReviewHtml = function (q, chosenId, job) {
    return '<div class="beat-review"><div class="beat-review-head">🦉 ฮูกี้: ทำไมท่านี้ถึงได้ผล?</div>' +
      q.actions.map(function (a) {
        var mine = a.id === chosenId;
        return '<div class="beat-review-row ' + (a.ok ? "is-ok" : "is-bad") + (mine ? " is-mine" : "") + '">' +
          '<b>' + (a.ok ? "✔" : "✘") + ' ' + DH.esc(DH.Beats.actionLabel(a, job)) + (mine ? ' <span>← ที่คุณเลือก</span>' : '') + '</b>' +
          '<div>' + DH.esc(a.why) + '</div></div>';
      }).join("") +
      (chosenId ? '' : '<div class="beat-review-row is-bad is-mine"><b>⏰ ไม่ได้เลือกท่า</b><div>หมดเวลาก่อนเลือก นับเป็นท่าที่พลาด</div></div>') +
    '</div>';
  };

  // Used outside the scene files (creator, preview.html).
  DH.Screens.monsterHtml = K.monsterHtml;
  DH.Screens.muteButtonHtml = K.muteButtonHtml;
  DH.Screens.setDashDistance = K.setDashDistance;
})(window);
