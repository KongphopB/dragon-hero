// Teacher screen, BATTLE:
// - Solo team mode: up to 5 students strike / take counter-attacks one by one.
// - Party v2 mode: teamWaves animate as clustered party waves under a team banner (~1.1 s each,
//   total BATTLE <= 9 s) with combined damage & golden COMBO burst, Lone Wolf wave last.
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var timers = [];
  var rafs = [];
  var fireSprites = null;
  var hexSeq = 0;
  var STEP_HIT = 850, STEP_MISS = 1450;
  // the thing the blows land on: a monster rig, or a work target's prop picture (quest days)
  var MON_SEL = ".monster-obj, .work-prop";

  // Work scene (quest days): a miss is a hero who couldn't help this time. A prop never lunges at anyone.
  function workMiss(heroes, delay) {
    later(delay, function () { (heroes || []).forEach(function (h) { if (h) K.pop(h, "😅 ยังช่วยไม่ได้", "is-miss"); }); });
  }
  var meteorImgs = (function () {
    var out = { head: null, comet: null };
    if (typeof Image === "undefined") return out;
    // The pictures have a solid black background. "lighter" only hides black where something is already
    // drawn under it, and the meteor canvas is empty, so turn the black into transparency once at load:
    // alpha = brightest channel, colour un-premultiplied. Half size: the picture is never drawn bigger.
    function keyBlack(img) {
      try {
        var w = Math.max(1, Math.round(img.naturalWidth / 2)), h = Math.max(1, Math.round(img.naturalHeight / 2));
        var c = document.createElement("canvas");
        c.width = w; c.height = h;
        var x = c.getContext("2d");
        x.drawImage(img, 0, 0, w, h);
        var im = x.getImageData(0, 0, w, h), d = im.data;
        for (var i = 0; i < d.length; i += 4) {
          var m = Math.max(d[i], d[i + 1], d[i + 2]);
          if (m < 6) { d[i + 3] = 0; continue; }
          d[i] = d[i] * 255 / m; d[i + 1] = d[i + 1] * 255 / m; d[i + 2] = d[i + 2] * 255 / m;
          d[i + 3] = m * d[i + 3] / 255;
        }
        x.putImageData(im, 0, 0);
        return c;
      } catch (e) { return null; }
    }
    function load(src) {
      var img = new Image();
      img._ok = false;
      img.onload = function () {
        img._keyed = keyBlack(img);
        img._ok = img.naturalWidth > 0 && !!img._keyed;
      };
      img.onerror = function () { img._ok = false; };
      img.src = src;
      return img;
    }
    out.head = load("../assets/fx/meteor_head.png");
    out.comet = load("../assets/fx/meteor_comet.png");
    return out;
  })();
  function meteorImgReady(img) {
    return !!(img && img._ok && img.complete && img.naturalWidth > 0);
  }

  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function stopRafs() {
    rafs.forEach(function (id) { if (window.cancelAnimationFrame) cancelAnimationFrame(id); });
    rafs = [];
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function hitFxCls(job) {
    if (job === "knight") return "fx-slam";
    if (job === "mage") return "fx-magic";
    if (job === "priest") return "fx-magic fx-holy";
    if (job === "archer") return "fx-ranged";
    return "fx-" + DH.Avatar.attackStyle(job);
  }
  function makeSparks(n) {
    var out = '<span class="flash"></span>';
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      var dist = 54 + Math.random() * 64;
      var dx = Math.round(Math.cos(ang) * dist);
      var dy = Math.round(Math.sin(ang) * dist);
      var sz = Math.round(8 + Math.random() * 7);
      var rot = Math.round((Math.random() - 0.5) * 360);
      var del = (Math.random() * 0.08).toFixed(2);
      out += '<i class="spark" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--sz:' + sz + 'px;--rot:' + rot + 'deg;--del:' + del + 's"></i>';
    }
    return out;
  }
  function makeStyleFx(cls) {
    var html = "";
    if (cls.indexOf("fx-ranged") >= 0) {
      var rows = [[-30, -26, 11], [-14, -20, 8], [2, -14, 5], [16, -24, 10], [-22, -18, 7]];
      rows.forEach(function (r, idx) {
        html += '<span class="volley-arrow" style="--ay:' + r[0] + 'px;--asy:' + r[1] + 'px;--arot:' + r[2] + 'deg;--adel:' + (idx * 0.045).toFixed(3) + 's"></span>';
      });
    } else if (cls.indexOf("fx-magic") >= 0) {
      html += '<span class="magic-circle"></span><span class="magic-burst"></span>';
    } else if (cls.indexOf("fx-slam") >= 0) {
      html += '<span class="slash"></span>';
      for (var j = 0; j < 6; j++) {
        var dx = Math.round((j < 3 ? -1 : 1) * (42 + Math.random() * 68));
        var dy = Math.round(-16 - Math.random() * 34);
        var sz = Math.round(8 + Math.random() * 7);
        var rot = Math.round((j < 3 ? -1 : 1) * (120 + Math.random() * 180));
        html += '<span class="debris" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--sz:' + sz + 'px;--rot:' + rot + 'deg"></span>';
      }
    } else {
      html += '<span class="slash"></span><span class="slash slash-2"></span><span class="slash slash-3"></span>';
    }
    return html;
  }

  function monFx() {
    var w = K.$("hgWorld"), mon = w && w.querySelector(MON_SEL);
    if (!mon) return;
    var k = Math.max(0.25, K.scale()), wr = w.getBoundingClientRect(), r = mon.getBoundingClientRect();
    w.style.setProperty("--mon-fx-x", Math.round((r.left + r.width * 0.42 - wr.left) / k) + "px");
    w.style.setProperty("--mon-fx-y", Math.round((r.top + r.height * 0.5 - wr.top) / k) + "px");
    w.style.setProperty("--mon-fx-b", Math.round((r.bottom - wr.top) / k) + "px");
    var monH = r.height / k;
    w.style.setProperty("--mon-fx-s", Math.max(0.85, Math.min(1.45, monH / 165)).toFixed(2));
  }
  function partyFx() {
    var w = K.$("hgWorld"), party = K.$("hgParty");
    if (!w || !party) return { x: 140, y: 310, w: 180, h: 120, heroes: [] };
    var k = Math.max(0.25, K.scale()), wr = w.getBoundingClientRect(), pr = party.getBoundingClientRect();
    var heroes = [];
    party.querySelectorAll(".hg-hero").forEach(function (h) {
      var av = h.querySelector(".avatar-stack") || h;
      var hr = av.getBoundingClientRect();
      heroes.push({
        x: Math.round((hr.left + hr.width * 0.5 - wr.left) / k),
        y: Math.round((hr.top + hr.height * 0.35 - wr.top) / k),
        b: Math.round((hr.bottom - wr.top) / k)
      });
    });
    var cx = pr.width ? Math.round((pr.left + pr.width * 0.5 - wr.left) / k) : 140;
    var cy = pr.height ? Math.round((pr.top + pr.height * 0.55 - wr.top) / k) : 310;
    var pw = Math.max(96, Math.round(pr.width / k));
    var ph = Math.max(96, Math.round(pr.height / k));
    w.style.setProperty("--party-fx-x", cx + "px");
    w.style.setProperty("--party-fx-y", cy + "px");
    w.style.setProperty("--party-fx-w", pw + "px");
    w.style.setProperty("--party-fx-h", ph + "px");
    return { x: cx, y: cy, w: pw, h: ph, heroes: heroes };
  }
  function heroFx(hero) {
    var w = K.$("hgWorld"), k = K.scale(), wr = w.getBoundingClientRect(), r = hero.querySelector(".avatar-stack").getBoundingClientRect();
    w.style.setProperty("--hero-fx-x", Math.round((r.left + r.width * 0.55 - wr.left) / k) + "px");
    w.style.setProperty("--hero-fx-y", Math.round((r.top + r.height * 0.5 - wr.top) / k) + "px");
  }
  function shakeCritWorld() {
    if (reducedMotion()) return;
    var w = K.$("hgWorld");
    if (!w) return;
    w.classList.remove("shake-crit");
    void w.offsetWidth;
    w.classList.add("shake-crit");
  }
  function clearFx() {
    stopRafs();
    var root = K.$("hgRoot");
    if (root) {
      root.querySelectorAll(".ult-cutin, .crit-screen-flash, .hurt-vignette").forEach(function (el) { el.remove(); });
      var wrap = root.querySelector(".hg-world-wrap");
      if (wrap) wrap.classList.remove("crit-zoom-punch");
    }
    var fx = K.$("hgFx");
    if (fx) {
      fx.querySelectorAll(".meteor-fx, .hg-ult-fx, .ult-fx-warrior, .ult-fx-archer, .ult-fx-knight, .ult-fx-priest, .impact-fx, .hg-combo-wrap, .phase-up-flash, .phase-up-banner").forEach(function (el) { el.remove(); });
    }
    var w = K.$("hgWorld");
    if (w) {
      w.classList.remove("shake-crit");
      w.querySelectorAll(".kni-dome, .arch-bow-arc").forEach(function (el) { el.remove(); });
      w.querySelectorAll(".hg-hero.is-bow-draw").forEach(function (el) { el.classList.remove("is-bow-draw"); });
      var slot = w.querySelector(".monster-slot");
      if (slot) slot.classList.remove("is-mon-flash");
    }
  }
  function flashMonster(delayMs) {
    if (reducedMotion()) return;
    later(delayMs, function () {
      var slot = K.$("hgWorld") && K.$("hgWorld").querySelector(".monster-slot");
      if (!slot) return;
      slot.classList.add("is-mon-flash");
      later(60, function () { if (slot) slot.classList.remove("is-mon-flash"); });
    });
  }
  function critPunch(delayMs) {
    if (reducedMotion()) return;
    later(delayMs, function () {
      var root = K.$("hgRoot");
      if (root) {
        var fl = document.createElement("div");
        fl.className = "crit-screen-flash";
        root.appendChild(fl);
        later(100, function () { fl.remove(); });
        var wrap = root.querySelector(".hg-world-wrap");
        if (wrap) {
          wrap.classList.remove("crit-zoom-punch");
          void wrap.offsetWidth;
          wrap.classList.add("crit-zoom-punch");
          later(200, function () { wrap.classList.remove("crit-zoom-punch"); });
        }
      }
    });
  }
  function hurtScreen(delayMs, heroEls) {
    if (reducedMotion()) return;
    later(delayMs, function () {
      var root = K.$("hgRoot");
      if (root) {
        var vig = document.createElement("div");
        vig.className = "hurt-vignette";
        root.appendChild(vig);
        later(320, function () { vig.remove(); });
      }
      (heroEls || []).forEach(function (h) {
        if (!h) return;
        h.classList.remove("is-flinch");
        void h.offsetWidth;
        h.classList.add("is-flinch");
        later(460, function () { h.classList.remove("is-flinch"); });
      });
    });
  }
  function impact(cls) {
    var fx = K.$("hgFx");
    if (!fx) return;
    var d = document.createElement("div");
    d.className = "impact-fx " + cls;
    if (cls.indexOf("on-mon") >= 0) d.style.setProperty("--fx-s", "var(--mon-fx-s, 1)");
    d.innerHTML = makeStyleFx(cls) + '<span class="ring"></span><span class="ring ring-2"></span>' + makeSparks(14);
    fx.appendChild(d);
    later(1800, function () { d.remove(); });
  }
  function getFireSprites() {
    if (fireSprites) return fireSprites;
    function makeGlow(stops) {
      var c = document.createElement("canvas");
      c.width = 64; c.height = 64;
      var g = c.getContext("2d");
      var rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      stops.forEach(function (s) { rg.addColorStop(s[0], s[1]); });
      g.fillStyle = rg;
      g.fillRect(0, 0, 64, 64);
      return c;
    }
    fireSprites = {
      white: makeGlow([[0, "rgba(255,255,255,1)"], [0.24, "rgba(255,251,214,0.92)"], [0.55, "rgba(253,224,71,0.38)"], [1, "rgba(253,224,71,0)"]]),
      yellow: makeGlow([[0, "rgba(255,251,235,0.96)"], [0.28, "rgba(254,240,138,0.88)"], [0.62, "rgba(251,146,60,0.34)"], [1, "rgba(251,146,60,0)"]]),
      orange: makeGlow([[0, "rgba(254,240,138,0.88)"], [0.30, "rgba(249,115,22,0.86)"], [0.68, "rgba(220,38,38,0.32)"], [1, "rgba(220,38,38,0)"]]),
      orangeWisp: makeGlow([[0, "rgba(251,146,60,0.92)"], [0.38, "rgba(234,88,12,0.78)"], [0.74, "rgba(185,28,28,0.30)"], [1, "rgba(185,28,28,0)"]]),
      red: makeGlow([[0, "rgba(249,115,22,0.78)"], [0.36, "rgba(220,38,38,0.78)"], [0.74, "rgba(127,29,29,0.28)"], [1, "rgba(127,29,29,0)"]]),
      smoke: makeGlow([[0, "rgba(32,22,18,0.72)"], [0.42, "rgba(24,19,18,0.44)"], [0.78, "rgba(18,16,18,0.14)"], [1, "rgba(18,16,18,0)"]])
    };
    return fireSprites;
  }
  function drawFireballCore(ctx, x, y, r, dirX, dirY, sec, alpha) {
    var pulse = 1 + Math.sin(sec * 46) * 0.045 + Math.cos(sec * 73) * 0.03;
    var pr = r * pulse;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Soft ambient orange glow lighting the air around the fireball
    var aura = ctx.createRadialGradient(x, y, pr * 0.15, x, y, pr * 2.55);
    aura.addColorStop(0, "rgba(251, 146, 60, " + (0.48 * alpha).toFixed(3) + ")");
    aura.addColorStop(0.45, "rgba(234, 88, 12, " + (0.22 * alpha).toFixed(3) + ")");
    aura.addColorStop(1, "rgba(234, 88, 12, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(x, y, pr * 2.55, 0, Math.PI * 2); ctx.fill();

    // Stacked radial gradients: outer deep orange-red shell -> golden body -> white-yellow hot core
    var shell = ctx.createRadialGradient(x, y, pr * 0.2, x, y, pr * 1.18);
    shell.addColorStop(0, "rgba(253, 224, 71, " + (0.75 * alpha).toFixed(3) + ")");
    shell.addColorStop(0.55, "rgba(249, 115, 22, " + (0.85 * alpha).toFixed(3) + ")");
    shell.addColorStop(0.84, "rgba(220, 38, 38, " + (0.58 * alpha).toFixed(3) + ")");
    shell.addColorStop(1, "rgba(185, 28, 28, 0)");
    ctx.fillStyle = shell;
    ctx.beginPath(); ctx.arc(x, y, pr * 1.18, 0, Math.PI * 2); ctx.fill();

    var midX = x + dirX * pr * 0.12, midY = y + dirY * pr * 0.12;
    var mid = ctx.createRadialGradient(midX, midY, pr * 0.08, midX, midY, pr * 0.88);
    mid.addColorStop(0, "rgba(255, 255, 255, " + (0.95 * alpha).toFixed(3) + ")");
    mid.addColorStop(0.38, "rgba(254, 240, 138, " + (0.88 * alpha).toFixed(3) + ")");
    mid.addColorStop(0.75, "rgba(249, 115, 22, " + (0.55 * alpha).toFixed(3) + ")");
    mid.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = mid;
    ctx.beginPath(); ctx.arc(midX, midY, pr * 0.88, 0, Math.PI * 2); ctx.fill();

    var hotX = x + dirX * pr * 0.18, hotY = y + dirY * pr * 0.18;
    var hot = ctx.createRadialGradient(hotX, hotY, 0, hotX, hotY, pr * 0.54);
    hot.addColorStop(0, "rgba(255, 255, 255, " + alpha.toFixed(3) + ")");
    hot.addColorStop(0.5, "rgba(254, 249, 195, " + (0.86 * alpha).toFixed(3) + ")");
    hot.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = hot;
    ctx.beginPath(); ctx.arc(hotX, hotY, pr * 0.54, 0, Math.PI * 2); ctx.fill();

    // Flickering flame arcs hugging the sphere surface
    var baseAng = Math.atan2(dirY, dirX);
    ctx.lineCap = "round";
    for (var i = 0; i < 4; i++) {
      var a0 = baseAng + (i - 1.5) * 0.92 + Math.sin(sec * 24 + i * 2.1) * 0.24;
      var span = 0.85 + Math.cos(sec * 31 + i) * 0.25;
      var rr = pr * (0.76 + (i % 2) * 0.16);
      ctx.strokeStyle = i % 2 === 0
        ? "rgba(255, 251, 214, " + (0.68 * alpha).toFixed(3) + ")"
        : "rgba(251, 146, 60, " + (0.62 * alpha).toFixed(3) + ")";
      ctx.lineWidth = Math.max(2, pr * (0.09 + (i % 2) * 0.04));
      ctx.beginPath();
      ctx.arc(x, y, rr, a0, a0 + span);
      ctx.stroke();
    }
    ctx.restore();
  }
  function playMeteor(amount) {
    var fx = K.$("hgFx");
    if (!fx) return;
    monFx();
    var w = K.$("hgWorld");
    var monX = parseFloat(w && w.style.getPropertyValue("--mon-fx-x")) || 450;
    var monY = parseFloat(w && w.style.getPropertyValue("--mon-fx-y")) || 270;
    var monS = parseFloat(w && w.style.getPropertyValue("--mon-fx-s")) || 1;
    var el = document.createElement("div");
    el.className = "meteor-fx";
    var chunks = "";
    for (var i = 0; i < 12; i++) {
      var ang = -Math.PI + (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      var dist = 78 + Math.random() * 115;
      var dx = Math.round(Math.cos(ang) * dist);
      var dy = Math.round(Math.sin(ang) * dist - 22);
      var sz = Math.round(10 + Math.random() * 12);
      var rot = Math.round((Math.random() < 0.5 ? -1 : 1) * (140 + Math.random() * 240));
      var del = (Math.random() * 0.08).toFixed(2);
      var cls = i % 2 === 0 ? "meteor-chunk is-fire" : "meteor-chunk is-rock";
      chunks += '<i class="' + cls + '" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--sz:' + sz + 'px;--rot:' + rot + 'deg;--del:' + del + 's"></i>';
    }
    el.innerHTML =
      '<div class="meteor-shadow"></div>' +
      '<div class="meteor-impact">' +
        '<div class="meteor-flash"></div>' +
        '<div class="meteor-ring"></div>' +
        '<div class="meteor-ring meteor-ring-2"></div>' +
        chunks +
      '</div>';
    var canvas = document.createElement("canvas");
    canvas.className = "meteor-canvas";
    canvas.width = 640;
    canvas.height = 480;
    el.insertBefore(canvas, el.querySelector(".meteor-impact"));
    fx.appendChild(el);

    var ctx = canvas.getContext && canvas.getContext("2d");
    var rafId = 0;
    var stopped = false;
    function stopLoop() {
      stopped = true;
      if (rafId && window.cancelAnimationFrame) {
        cancelAnimationFrame(rafId);
        var idx = rafs.indexOf(rafId);
        if (idx >= 0) rafs.splice(idx, 1);
      }
      rafId = 0;
    }

    if (ctx) {
      var sprites = getFireSprites();
      var startX = Math.max(46, monX - 230 * monS);
      var startY = Math.max(42, monY - 200 * monS);
      var ddx = monX - startX, ddy = monY - startY;
      var dLen = Math.hypot(ddx, ddy) || 1;
      var dirX = ddx / dLen, dirY = ddy / dLen;
      var perpX = -dirY, perpY = dirX;
      var FALL_MS = 620;
      var MAX_P = 280;
      var parts = [];
      var impacted = false;

      function pushPart(p) {
        if (parts.length >= MAX_P) parts.shift();
        parts.push(p);
      }
      function spawnRim(cx, cy, rad, count) {
        for (var j = 0; j < count; j++) {
          var a = Math.random() * Math.PI * 2;
          var distR = rad * (0.76 + Math.random() * 0.28);
          var spd = (70 + Math.random() * 105) * monS;
          pushPart({
            kind: "rim",
            x: cx + Math.cos(a) * distR,
            y: cy + Math.sin(a) * distR,
            vx: -dirX * spd + Math.cos(a) * 34 * monS,
            vy: -dirY * spd + Math.sin(a) * 34 * monS,
            r0: (11 + Math.random() * 13) * monS,
            age: 0,
            life: 0.14 + Math.random() * 0.12,
            stretch: 1.5 + Math.random() * 0.9,
            wobble: (Math.random() - 0.5) * 45,
            phase: Math.random() * 6.28
          });
        }
      }
      function spawnTail(cx, cy, rad, count) {
        for (var j = 0; j < count; j++) {
          var spread = (Math.random() - 0.5) * 1.45;
          var back = Math.random() * 0.55;
          var spd = (155 + Math.random() * 175) * monS;
          var lat = (Math.random() - 0.5) * 95 * monS;
          pushPart({
            kind: "tail",
            x: cx - dirX * rad * back + perpX * spread * rad * 0.72,
            y: cy - dirY * rad * back + perpY * spread * rad * 0.72,
            vx: -dirX * spd + perpX * lat,
            vy: -dirY * spd + perpY * lat,
            r0: (16 + Math.random() * 19) * monS,
            age: 0,
            life: 0.24 + Math.random() * 0.24,
            stretch: 1.9 + Math.random() * 1.3,
            wobble: (Math.random() - 0.5) * 85,
            phase: Math.random() * 6.28
          });
        }
      }
      function spawnSmoke(cx, cy, rad, count) {
        for (var j = 0; j < count; j++) {
          var back = 0.65 + Math.random() * 0.95;
          var spread = (Math.random() - 0.5) * 1.3;
          var spd = (105 + Math.random() * 105) * monS;
          pushPart({
            kind: "smoke",
            x: cx - dirX * rad * back + perpX * spread * rad * 0.7,
            y: cy - dirY * rad * back + perpY * spread * rad * 0.7,
            vx: -dirX * spd + perpX * (Math.random() - 0.5) * 58 * monS,
            vy: -dirY * spd + perpY * (Math.random() - 0.5) * 58 * monS - 18 * monS,
            r0: (22 + Math.random() * 18) * monS,
            age: 0,
            life: 0.36 + Math.random() * 0.26,
            stretch: 1.25 + Math.random() * 0.45,
            wobble: (Math.random() - 0.5) * 32,
            phase: Math.random() * 6.28
          });
        }
      }
      function spawnEmbers(cx, cy, rad, count) {
        for (var j = 0; j < count; j++) {
          var side = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.9);
          var spd = (95 + Math.random() * 155) * monS;
          pushPart({
            kind: "ember",
            x: cx - dirX * rad * (0.25 + Math.random() * 1.1) + perpX * side * rad * 0.85,
            y: cy - dirY * rad * (0.25 + Math.random() * 1.1) + perpY * side * rad * 0.85,
            vx: -dirX * spd + perpX * side * (55 + Math.random() * 75) * monS,
            vy: -dirY * spd + perpY * side * (55 + Math.random() * 75) * monS,
            r0: (2.2 + Math.random() * 2.4) * monS,
            age: 0,
            life: 0.32 + Math.random() * 0.28,
            stretch: 1,
            wobble: 0,
            phase: 0
          });
        }
      }
      function spawnImpactBurst() {
        // Trim oldest tail particles if needed so all 52 burst fire particles spawn within MAX_P
        while (parts.length > MAX_P - 74) parts.shift();
        for (var j = 0; j < 52; j++) {
          var a = Math.random() * Math.PI * 2;
          var spd = (115 + Math.random() * 275) * monS;
          pushPart({
            kind: "burst",
            x: monX + (Math.random() - 0.5) * 18 * monS,
            y: monY + (Math.random() - 0.5) * 18 * monS,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 35 * monS,
            r0: (14 + Math.random() * 20) * monS,
            age: 0,
            life: 0.30 + Math.random() * 0.24,
            stretch: 1.5 + Math.random() * 1.1,
            wobble: (Math.random() - 0.5) * 40,
            phase: Math.random() * 6.28
          });
        }
        for (var k = 0; k < 10; k++) {
          var sa = Math.random() * Math.PI * 2;
          var sspd = (50 + Math.random() * 95) * monS;
          pushPart({
            kind: "smoke",
            x: monX + Math.cos(sa) * 18 * monS,
            y: monY + Math.sin(sa) * 18 * monS,
            vx: Math.cos(sa) * sspd,
            vy: Math.sin(sa) * sspd - 42 * monS,
            r0: (26 + Math.random() * 18) * monS,
            age: 0,
            life: 0.42 + Math.random() * 0.26,
            stretch: 1.15,
            wobble: 0,
            phase: 0
          });
        }
        for (var e = 0; e < 12; e++) {
          var ea = Math.random() * Math.PI * 2;
          var espd = (140 + Math.random() * 240) * monS;
          pushPart({
            kind: "ember",
            x: monX, y: monY,
            vx: Math.cos(ea) * espd,
            vy: Math.sin(ea) * espd - 65 * monS,
            r0: (2.4 + Math.random() * 2.4) * monS,
            age: 0,
            life: 0.36 + Math.random() * 0.26,
            stretch: 1, wobble: 0, phase: 0
          });
        }
      }
      function activePic() {
        if (meteorImgReady(meteorImgs.comet)) return { kind: "comet", img: meteorImgs.comet };
        if (meteorImgReady(meteorImgs.head)) return { kind: "head", img: meteorImgs.head };
        return null;
      }
      function drawMeteorPicture(pic, x, y, r, sec, alpha, still) {
        var flickScale = still ? 1 : (1 + Math.sin(sec * 52) * 0.04 + Math.cos(sec * 83) * 0.02);
        var flickAlpha = (still ? 1 : (0.9 + 0.1 * (0.5 + 0.5 * Math.sin(sec * 61)))) * alpha;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(0, Math.min(1, flickAlpha));
        ctx.translate(x, y);
        if (pic.kind === "comet") {
          var drawH = r * 3.85;
          var drawW = drawH * (pic.img.naturalWidth / Math.max(1, pic.img.naturalHeight));
          ctx.rotate(Math.atan2(dirY, dirX) - 0.513);
          ctx.scale(flickScale, flickScale);
          ctx.drawImage(pic.img._keyed, -drawW * 0.79, -drawH * 0.72, drawW, drawH);
        } else {
          var size = r * 2.2;
          ctx.rotate(still ? 0 : sec * Math.PI * 2);
          ctx.scale(flickScale, flickScale);
          ctx.drawImage(pic.img._keyed, -size * 0.5, -size * 0.5, size, size);
        }
        ctx.restore();
      }
      function countTail() {
        var n = 0;
        for (var i = 0; i < parts.length; i++) if (parts[i].kind === "tail") n++;
        return n;
      }
      function fireSpriteFor(frac) {
        if (frac < 0.22) return sprites.white;
        if (frac < 0.48) return sprites.yellow;
        if (frac < 0.76) return sprites.orange;
        return sprites.red;
      }
      function drawParticles(dt, nowSec, curX, curY, curR, fadeIn, still) {
        var pic = activePic();
        ctx.clearRect(0, 0, 640, 480);
        // Step physics & prune dead
        for (var pIdx = parts.length - 1; pIdx >= 0; pIdx--) {
          var p = parts[pIdx];
          p.age += dt;
          if (p.age >= p.life) { parts.splice(pIdx, 1); continue; }
          if (p.kind === "ember") {
            p.vy += 280 * dt;
            p.vx *= Math.pow(0.96, dt * 60);
          } else if (p.kind === "burst") {
            var drag = Math.pow(0.92, dt * 60);
            p.vx *= drag; p.vy *= drag;
          } else if (p.wobble) {
            var wForce = Math.sin(nowSec * 22 + p.phase) * p.wobble * dt;
            p.vx += perpX * wForce;
            p.vy += perpY * wForce;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }

        // 1. Dark smoke (normal blend, alpha <= 0.35)
        ctx.globalCompositeOperation = "source-over";
        for (var sIdx = 0; sIdx < parts.length; sIdx++) {
          var sp = parts[sIdx];
          if (sp.kind !== "smoke") continue;
          var st = sp.age / sp.life;
          var sAlpha = Math.sin(st * Math.PI) * 0.33 * fadeIn;
          if (sAlpha <= 0.005) continue;
          var sr = sp.r0 * (0.9 + st * 0.95);
          ctx.globalAlpha = Math.min(0.35, sAlpha);
          ctx.drawImage(sprites.smoke, sp.x - sr, sp.y - sr, sr * 2, sr * 2);
        }

        // 2. Fire tail, burst, picture/core, rim tongues & embers (additive "lighter" blend)
        ctx.globalCompositeOperation = "lighter";
        for (var fIdx = 0; fIdx < parts.length; fIdx++) {
          var fp = parts[fIdx];
          if (fp.kind !== "tail" && fp.kind !== "burst") continue;
          var ft = fp.age / fp.life;
          var isPicTail = fp.kind === "tail" && !!pic;
          var fAlpha = isPicTail
            ? Math.min(0.35, (ft < 0.12 ? ft / 0.12 : Math.pow(1 - ft, 1.3)) * 0.35 * fadeIn)
            : (ft < 0.12 ? ft / 0.12 : Math.pow(1 - ft, 1.25)) * (fp.kind === "burst" ? 0.92 : 0.85 * fadeIn);
          if (fAlpha <= 0.01) continue;
          var fr = fp.r0 * (1 - ft * 0.68);
          var img = isPicTail ? (ft < 0.45 ? sprites.orangeWisp : sprites.red) : fireSpriteFor(ft);
          var vAng = Math.atan2(fp.vy, fp.vx);
          ctx.save();
          ctx.globalAlpha = Math.min(1, fAlpha);
          ctx.translate(fp.x, fp.y);
          ctx.rotate(vAng);
          ctx.scale(fp.stretch, 1);
          ctx.drawImage(img, -fr, -fr, fr * 2, fr * 2);
          ctx.restore();
        }

        if (!impacted) {
          if (pic) drawMeteorPicture(pic, curX, curY, curR, nowSec, fadeIn, !!still);
          else drawFireballCore(ctx, curX, curY, curR, dirX, dirY, nowSec, fadeIn);
        }

        if (!pic) {
          for (var rIdx = 0; rIdx < parts.length; rIdx++) {
            var rp = parts[rIdx];
            if (rp.kind !== "rim") continue;
            var rt = rp.age / rp.life;
            var rAlpha = Math.pow(1 - rt, 1.15) * 0.88 * fadeIn;
            if (rAlpha <= 0.01) continue;
            var rr = rp.r0 * (1 - rt * 0.72);
            var rImg = fireSpriteFor(rt * 0.85);
            var rAng = Math.atan2(rp.vy, rp.vx);
            ctx.save();
            ctx.globalAlpha = Math.min(1, rAlpha);
            ctx.translate(rp.x, rp.y);
            ctx.rotate(rAng);
            ctx.scale(rp.stretch, 1);
            ctx.drawImage(rImg, -rr, -rr, rr * 2, rr * 2);
            ctx.restore();
          }
        }

        for (var eIdx = 0; eIdx < parts.length; eIdx++) {
          var ep = parts[eIdx];
          if (ep.kind !== "ember") continue;
          var et = ep.age / ep.life;
          var eAlpha = (1 - et) * 0.95;
          if (eAlpha <= 0.02) continue;
          var er = ep.r0 * (1 - et * 0.45);
          ctx.globalAlpha = eAlpha;
          ctx.strokeStyle = "rgba(253, 224, 71, 0.85)";
          ctx.lineWidth = Math.max(1.2, er * 0.7);
          ctx.beginPath();
          ctx.moveTo(ep.x, ep.y);
          ctx.lineTo(ep.x - ep.vx * 0.026, ep.y - ep.vy * 0.026);
          ctx.stroke();
          ctx.drawImage(sprites.white, ep.x - er * 2.4, ep.y - er * 2.4, er * 4.8, er * 4.8);
        }

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }

      if (reducedMotion()) {
        // Reduced motion: single still frame of the fireball mid-fall, no rAF loop
        var sx = startX + ddx * 0.55, sy = startY + ddy * 0.55, sr0 = 46 * monS;
        var stillPic = activePic();
        for (var step = 0; step < 12; step++) {
          var frac = step / 11;
          var backD = step * 15 * monS;
          var px = sx - dirX * backD, py = sy - dirY * backD;
          if (step >= 4) {
            spawnSmoke(px, py, sr0 * (0.75 + frac * 0.4), 1);
            parts[parts.length - 1].age = parts[parts.length - 1].life * (0.25 + frac * 0.5);
          }
          var beforeN = parts.length;
          spawnTail(px, py, sr0 * Math.max(0.32, 1 - frac * 0.65), stillPic ? 1 : 3);
          for (var ti = beforeN; ti < parts.length; ti++) {
            parts[ti].age = parts[ti].life * Math.min(0.88, frac * 0.85);
          }
        }
        if (!stillPic) spawnRim(sx, sy, sr0, 22);
        spawnEmbers(sx, sy, sr0, 12);
        drawParticles(0.02, 0.3, sx, sy, sr0, 1, true);
      } else {
        // Pre-warm initial tail/rim so the fireball enters already blazing
        var initR = 36 * monS;
        var initPic = activePic();
        spawnSmoke(startX, startY, initR, 4);
        spawnTail(startX, startY, initR, initPic ? 8 : 18);
        if (!initPic) spawnRim(startX, startY, initR, 18);
        spawnEmbers(startX, startY, initR, 5);

        var t0 = performance.now();
        var lastT = t0;
        function tick(nowMs) {
          if (rafId) {
            var oldIdx = rafs.indexOf(rafId);
            if (oldIdx >= 0) rafs.splice(oldIdx, 1);
            rafId = 0;
          }
          if (stopped) return;
          var elapsed = nowMs - t0;
          var dt = Math.min(0.05, Math.max(0.001, (nowMs - lastT) / 1000));
          lastT = nowMs;
          var u = Math.min(1, elapsed / FALL_MS);
          // Gentler accelerating curve (~cubic-bezier(0.45, 0, 0.9, 0.6)), visible across full fall
          var ease = u * (0.32 + 0.68 * u);
          var curX = startX + ddx * ease;
          var curY = startY + ddy * ease;
          var curR = (36 + 24 * ease) * monS;
          var fadeIn = Math.min(1, u / 0.06);

          if (elapsed < FALL_MS) {
            var frameScale = Math.min(2, dt * 60);
            var picNow = activePic();
            if (picNow) {
              var wantTail = Math.max(1, Math.round(2.5 * frameScale));
              var roomTail = Math.max(0, 60 - countTail());
              if (roomTail > 0) spawnTail(curX, curY, curR, Math.min(wantTail, roomTail));
            } else {
              spawnRim(curX, curY, curR, Math.max(2, Math.round(4 * frameScale)));
              spawnTail(curX, curY, curR, Math.max(4, Math.round(9 * frameScale)));
            }
            spawnSmoke(curX, curY, curR, Math.max(1, Math.round(2 * frameScale)));
            if (Math.random() < 0.75 * frameScale) spawnEmbers(curX, curY, curR, 1);
          } else if (!impacted) {
            impacted = true;
            spawnImpactBurst();
          }

          drawParticles(dt, elapsed / 1000, curX, curY, curR, fadeIn, false);

          if (elapsed < 1660 && (!impacted || parts.length > 0)) {
            rafId = requestAnimationFrame(tick);
            rafs.push(rafId);
          } else {
            stopLoop();
          }
        }
        if (window.requestAnimationFrame) {
          rafId = requestAnimationFrame(tick);
          rafs.push(rafId);
        }
      }
    }

    later(620, function () {
      shakeCritWorld();
      critPunch(0);
      flashMonster(0);
      if (DH.SFX && DH.SFX.hit) DH.SFX.hit();
      K.restartMonsterAnim("anim-mon-crit");
      var mon = K.$("hgWorld") && K.$("hgWorld").querySelector(MON_SEL);
      if (mon && amount > 0) K.pop(mon, "☄️ +" + amount.toLocaleString(), "is-hit is-crit is-meteor");
    });
    later(1720, function () { stopLoop(); el.remove(); });
  }
  function playUltFx(job, heroEl) {
    var fx = K.$("hgFx");
    if (!fx || !job || job === "mage") return;
    monFx();
    var pInfo = partyFx();
    var w = K.$("hgWorld");
    var monX = parseFloat(w && w.style.getPropertyValue("--mon-fx-x")) || 480;
    var monY = parseFloat(w && w.style.getPropertyValue("--mon-fx-y")) || 280;
    var monB = parseFloat(w && w.style.getPropertyValue("--mon-fx-b")) || 390;
    var monS = parseFloat(w && w.style.getPropertyValue("--mon-fx-s")) || 1;
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    var hx = clamp(pInfo.x, 48, 592), hy = clamp(pInfo.y, 120, 420), hTop = Math.max(40, hy - 42), hBot = Math.min(440, hy + 36);
    var avHtml = "";
    if (heroEl && w) {
      var av = heroEl.querySelector(".avatar-stack");
      if (av) {
        var k = Math.max(0.25, K.scale()), wr = w.getBoundingClientRect(), hr = av.getBoundingClientRect();
        hx = clamp(Math.round((hr.left + hr.width * 0.5 - wr.left) / k), 48, 592);
        hy = clamp(Math.round((hr.top + hr.height * 0.5 - wr.top) / k), 80, 420);
        hTop = clamp(Math.round((hr.top - wr.top) / k), 24, 380);
        hBot = clamp(Math.round((hr.bottom - wr.top) / k), 90, 448);
        avHtml = av.outerHTML;
      }
    }
    var el = document.createElement("div");
    el.className = "hg-ult-fx ult-fx-" + job;

    if (job === "warrior") {
      var ghosts = "";
      [0.24, 0.52, 0.78].forEach(function (frac, gi) {
        var gx = clamp(Math.round(hx + (monX - 40 - hx) * frac), 44, 596);
        var gy = clamp(Math.round(hy + (monY - hy) * frac * 0.35), 70, 420);
        ghosts += '<div class="war-ghost" style="--gx:' + gx + 'px;--gy:' + gy + 'px;--gdel:' + (0.04 + gi * 0.07).toFixed(2) + 's">' +
          (avHtml || '<span class="war-ghost-orb"></span>') + '</div>';
      });
      var shards = "";
      for (var si = 0; si < 7; si++) {
        var ang = (Math.PI * 2 * si) / 7 + (Math.random() - 0.5) * 0.4;
        var dist = 74 + Math.random() * 76;
        var dx = Math.round(Math.cos(ang) * dist);
        var dy = Math.round(Math.sin(ang) * dist);
        var rot = Math.round((si % 2 ? 1 : -1) * (120 + Math.random() * 200));
        shards += '<i class="war-shard" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--rot:' + rot + 'deg;--del:' + (0.42 + si * 0.02).toFixed(2) + 's"></i>';
      }
      el.innerHTML = ghosts +
        '<div class="war-x-wrap">' +
          '<div class="war-x-flash"></div>' +
          '<div class="war-x-blade war-x-1"></div>' +
          '<div class="war-x-blade war-x-2"></div>' +
          '<div class="war-x-line war-x-line-1"></div>' +
          '<div class="war-x-line war-x-line-2"></div>' +
          shards +
        '</div>';
      later(420, function () { shakeCritWorld(); flashMonster(0); });
    } else if (job === "archer") {
      // Hero bow-draw pose (pull-back + release recoil) + glowing draw arc
      if (heroEl) {
        heroEl.classList.remove("is-bow-draw");
        void heroEl.offsetWidth;
        heroEl.classList.add("is-bow-draw");
        var bowArc = document.createElement("div");
        bowArc.className = "arch-bow-arc";
        heroEl.appendChild(bowArc);
        later(520, function () {
          heroEl.classList.remove("is-bow-draw");
          bowArc.remove();
        });
      }
      // 3 waves of 10 arrows each (30 total) so 8+ arrows are visible together at the peak
      var arrows = "", waves = 3, perWave = 10, nArrows = waves * perWave;
      for (var wi = 0; wi < waves; wi++) {
        var waveBase = 0.12 + wi * 0.14;
        for (var ai = 0; ai < perWave; ai++) {
          var tx = clamp(Math.round(monX + ((ai - 4.5) * 16 + (Math.random() - 0.5) * 18) * monS), 140, 616);
          var ty = clamp(Math.round(monY + ((ai % 3 - 1) * 32 + (Math.random() - 0.5) * 20) * monS), 96, 432);
          var del = (waveBase + ai * 0.015).toFixed(3);
          arrows +=
            '<div class="arch-rain-arrow" style="--tx:' + tx + 'px;--ty:' + ty + 'px;--adel:' + del + 's"></div>' +
            '<div class="arch-hit-spark" style="--tx:' + tx + 'px;--ty:' + ty + 'px;--adel:' + (parseFloat(del) + 0.30).toFixed(3) + 's"></div>';
        }
      }
      var rays = "";
      for (var ri = 0; ri < 8; ri++) {
        var rAng = Math.round((360 * ri) / 8 + 18);
        rays += '<i class="arch-burst-ray" style="--rang:' + rAng + 'deg"></i>';
      }
      el.innerHTML = arrows +
        '<div class="arch-ult-burst">' +
          '<div class="arch-burst-flash"></div>' +
          '<div class="arch-burst-ring"></div>' +
          '<div class="arch-burst-ring arch-burst-ring-2"></div>' +
          rays +
        '</div>';
      later(420, function () { shakeCritWorld(); flashMonster(0); });
    } else if (job === "knight") {
      // Hex shield dome attached to heroEl so it moves with the knight's dash and stays inside the world above the name tag
      var patId = "kniHexPat" + (++hexSeq);
      var hexSvg =
        '<svg class="kni-hex-svg" viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true">' +
          '<defs><pattern id="' + patId + '" width="22" height="19" patternUnits="userSpaceOnUse">' +
            '<polygon points="11,1 21,5.5 21,13.5 11,18 1,13.5 1,5.5" fill="none" stroke="rgba(147,197,253,0.78)" stroke-width="1.3"/>' +
          '</pattern></defs>' +
          '<rect width="120" height="120" fill="url(#' + patId + ')"/>' +
        '</svg>';
      var dome = document.createElement("div");
      dome.className = "kni-dome";
      dome.innerHTML = hexSvg + '<div class="kni-shimmer"></div>';
      // the dash animates .avatar-stack, not .hg-hero, so the dome must live inside it to move with the knight
      var domeHost = heroEl && (heroEl.querySelector(".avatar-stack") || heroEl);
      if (domeHost) {
        domeHost.appendChild(dome);
        later(1120, function () { dome.remove(); });
      } else {
        dome.classList.add("is-world-fallback");
        dome.style.setProperty("--kx", hx + "px");
        dome.style.setProperty("--ky", hy + "px");
        el.appendChild(dome);
      }
      // Heavy downward shield-crest smash + ground crack shockwave (monster stays readable)
      var crestSvg =
        '<svg class="kni-crest-svg" viewBox="0 0 96 108" aria-hidden="true">' +
          '<path d="M48 6 L88 22 L82 64 C78 84 64 96 48 104 C32 96 18 84 14 64 L8 22 Z" fill="rgba(59,130,246,0.34)" stroke="#93c5fd" stroke-width="5"/>' +
          '<path d="M48 16 L76 28 L72 60 C68 74 58 84 48 90 C38 84 28 74 24 60 L20 28 Z" fill="none" stroke="#ffffff" stroke-width="2.5"/>' +
          '<path d="M48 22 L48 84 M24 44 L72 44" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>' +
        '</svg>';
      var cracksSvg =
        '<svg class="kni-cracks-svg" viewBox="0 0 260 66" aria-hidden="true">' +
          '<path d="M130 33 L82 18 L44 26 L12 16 M130 33 L94 46 L52 56 M130 33 L180 16 L222 24 L250 14 M130 33 L172 48 L216 58 M130 33 L124 60" fill="none" stroke="#93c5fd" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M130 33 L82 18 L44 26 M130 33 L180 16 L222 24 M130 33 L172 48" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>' +
        '</svg>';
      var chunks = "";
      for (var ki = 0; ki < 8; ki++) {
        var kdx = Math.round((ki < 4 ? -1 : 1) * (54 + Math.random() * 88));
        var kdy = Math.round(-26 - Math.random() * 52);
        var ksz = Math.round(10 + Math.random() * 9);
        var krot = Math.round((ki < 4 ? -1 : 1) * (140 + Math.random() * 200));
        chunks += '<i class="kni-chunk" style="--dx:' + kdx + 'px;--dy:' + kdy + 'px;--sz:' + ksz + 'px;--rot:' + krot + 'deg"></i>';
      }
      var slam = document.createElement("div");
      slam.className = "kni-slam";
      slam.innerHTML =
        '<div class="kni-strike-crest">' + crestSvg + '</div>' +
        '<div class="kni-cracks">' + cracksSvg + '</div>' +
        '<div class="kni-ring"></div>' +
        '<div class="kni-ring kni-ring-2"></div>' +
        chunks;
      el.appendChild(slam);
      later(420, function () { shakeCritWorld(); flashMonster(0); });
    } else if (job === "priest") {
      // Halo + ground aura + rising sparkles framing the hero inside the world (never covering the hero or name tag)
      var hList = pInfo.heroes.length ? pInfo.heroes : [{ x: hx, y: hy, b: hBot }];
      var auraX = clamp(hx, 52, 588);
      var haloY = clamp(hTop - 10, 18, 360);
      var footY = clamp(hBot - 4, 96, 444);
      var sparkles = "";
      for (var sp = 0; sp < 10; sp++) {
        var side = sp % 2 === 0 ? -1 : 1;
        var sx = clamp(Math.round(auraX + side * (26 + (sp % 3) * 11)), 16, 624);
        var sy = clamp(Math.round(footY - 8 - (sp % 4) * 16), 36, 444);
        sparkles += '<i class="pri-sparkle" style="--sx:' + sx + 'px;--sy:' + sy + 'px;--sdel:' + (0.04 + sp * 0.05).toFixed(2) + 's"></i>';
      }
      var hearts = "";
      hList.forEach(function (hp, hi) {
        var hpx = clamp(hp.x, 28, 612);
        // hp.y is ~35% down the hero: start the hearts above the head so they never cover the face
        var hpy = clamp(hp.y - 56, 24, 400);
        hearts += '<span class="pri-heart" style="--hx:' + hpx + 'px;--hy:' + hpy + 'px;--hdel:' + (0.06 + hi * 0.06).toFixed(2) + 's">❤️</span>';
        hearts += '<span class="pri-heart is-small" style="--hx:' + clamp(hpx + (hi % 2 ? 18 : -18), 24, 616) + 'px;--hy:' + clamp(hpy - 12, 16, 390) + 'px;--hdel:' + (0.20 + hi * 0.06).toFixed(2) + 's">❤️</span>';
      });
      var feathers = "";
      for (var fi = 0; fi < 8; fi++) {
        var fxX = clamp(Math.round(monX + ((fi - 3.5) * 20) * monS), 40, 600);
        var fxY = clamp(Math.round(monY - 70 * monS + (fi % 3) * 26), 24, 340);
        var fCls = fi % 2 === 0 ? "pri-feather" : "pri-mote";
        feathers += '<i class="' + fCls + '" style="--fx:' + fxX + 'px;--fy:' + fxY + 'px;--fdel:' + (0.36 + fi * 0.045).toFixed(3) + 's;--fdrift:' + (fi % 2 ? 18 : -18) + 'px"></i>';
      }
      el.innerHTML =
        '<div class="pri-halo" style="--ax:' + auraX + 'px;--ay:' + haloY + 'px"></div>' +
        '<div class="pri-ground-aura" style="--ax:' + auraX + 'px;--ay:' + footY + 'px"></div>' +
        sparkles +
        hearts +
        '<div class="pri-beam" style="--bx:' + clamp(monX, 56, 584) + 'px;--bh:' + clamp(monB, 140, 468) + 'px"><div class="pri-beam-core"></div></div>' +
        '<div class="pri-beam-flash"></div>' +
        '<div class="pri-beam-ring"></div>' +
        feathers;
      later(420, function () { flashMonster(0); });
    } else {
      return;
    }

    fx.appendChild(el);
    later(1180, function () { el.remove(); });
  }
  function ultCutIn(ult, extraCount, fallbackLook) {
    var root = K.$("hgRoot");
    var uDef = ult && DH.ULTIMATES[ult.job];
    if (!root || !uDef) return;
    var look = ult.look || fallbackLook || (DH.AVATAR && DH.AVATAR.normalize ? DH.AVATAR.normalize({}, ult.job) : null);
    var heroHtml = (look && DH.Avatar) ? DH.Avatar.render(look, ult.job, { xl: true, still: true }) : "";
    var wrap = document.createElement("div");
    wrap.className = "ult-cutin";
    wrap.style.setProperty("--ult", uDef.color);
    wrap.innerHTML =
      '<div class="ult-dim"></div>' +
      '<div class="ult-band">' +
        '<div class="ult-speed"></div>' +
        '<div class="ult-hero">' + heroHtml + '</div>' +
        '<div class="ult-label">' +
          (ult.name ? '<div class="ult-who">' + K.esc(ult.name) + (extraCount > 0 ? ' +' + extraCount : '') + '</div>' : '') +
          '<div class="ult-name">' + uDef.icon + ' ' + K.esc(uDef.name) + '!</div>' +
        '</div>' +
      '</div>' +
      '<div class="ult-white"></div>';
    root.appendChild(wrap);
    later(1140, function () { wrap.remove(); });
  }
  function comboBurst(mult) {
    var fx = K.$("hgFx");
    if (!fx) return;
    var n = Math.max(1, Number(mult) || 1);
    var sc = (1 + Math.min(n - 1, 5) * 0.14).toFixed(2);
    var hot = n >= 4 ? " is-c4" : (n >= 3 ? " is-c3" : "");
    var wrap = document.createElement("div");
    wrap.className = "hg-combo-wrap";
    wrap.innerHTML = '<div class="hg-combo-flash"></div><div class="hg-combo-burst is-combo-scaled' + hot + '" style="--combo-s:' + sc + '">⚡ COMBO ×' + mult + '!</div>';
    fx.appendChild(wrap);
    later(1000, function () { wrap.remove(); });
  }
  function monImpactCls(m) {
    if (m.id === "dragon") return " fx-dragon-fire";
    if (m.id === "goblin" || m.id === "fenrir") return " fx-mon-slash";
    return " fx-slam";
  }

  // HP bar shows the monster's health before this round until the blows land.
  function barWithHp(v, hp) {
    var m = v.monster;
    if (!m) return;
    K.bar(Object.assign({}, v, { monster: Object.assign({}, m, { hp: hp }) }));
  }
  function barBefore(v) {
    var b = v.battle, m = v.monster;
    var hp = (b && b.hpBefore != null) ? b.hpBefore : Math.min(m.maxHp, m.hp + (b ? b.total : 0));
    barWithHp(v, hp);
  }

  function renderWave(party, w) {
    var members = (w.members || []).map(function (m) {
      return Object.assign({}, m, { loneWolf: !!w.loneWolf });
    });
    var title = w.loneWolf ? "🐺 ฉายเดี่ยว" : "🛡️ " + K.esc(w.name);
    var bannerCls = "hg-wave-banner" + (w.loneWolf ? " is-wolf" : "") + (w.combo ? " is-combo" : "");
    party.classList.add("is-wave-cluster");
    party.innerHTML = '<div class="' + bannerCls + '">' + title + (w.combo ? ' <b>×' + w.combo + '</b>' : '') + '</div>' +
      K.partyHtml(members);
    var heroes = party.querySelectorAll(".hg-hero");
    heroes.forEach(function (h) { h.style.setProperty("--dash", K.gapTo(h) + "px"); });
    return heroes;
  }

  DH.HostGame.scene("BATTLE", {
    enter: function (v) {
      timers.forEach(clearTimeout);
      timers = [];
      clearFx();
      var b = v.battle, m = v.monster;
      var useWaves = v.team === "party" && b.teamWaves && b.teamWaves.length > 0;
      barBefore(v);
      K.setMonsterAnim("anim-mon-idle");
      var party = K.$("hgParty");
      party.classList.remove("is-wave-cluster");
      K.setButtons("ถัดไป ▶");
      if (v.team === "party" && v.partyEvents && v.partyEvents.length) {
        var L = K.layer();
        L.className = "hg-layer hg-battle-ev";
        L.innerHTML = '<div class="hp-callouts">' + v.partyEvents.map(function (e, idx) {
          return '<div class="hp-ev is-' + K.esc(e.type || "info") + '" style="animation-delay:' + (idx * 0.12) + 's">' + K.esc(e.text) + '</div>';
        }).join("") + '</div>';
      }

      var t = useWaves ? 350 : 450;
      var lastMonPop = 0;
      var ultList = (b.ults || []).slice();
      var playedUlts = {};
      function ultKey(u) { return u.id || (u.name + ":" + u.job); }
      function findUlt(member) {
        if (member && member.ult) return { key: member.id || (member.name + ":" + member.ult), job: member.ult };
        if (!member) return null;
        for (var ui = 0; ui < ultList.length; ui++) {
          var u = ultList[ui];
          if ((member.id && u.id === member.id) || (!member.id && u.name && u.name === member.name)) {
            return { key: ultKey(u), job: u.job };
          }
        }
        return null;
      }

      // an ultimate in this round: anime cut-in across the whole screen (1.1 s)
      if (ultList.length) {
        var u0 = ultList[0];
        var match = (b.attackers || []).concat(v.party || []).filter(function (p) { return p && (p.id === u0.id || p.name === u0.name); })[0];
        ultCutIn(u0, ultList.length - 1, match && match.look);
        t += 1100;
      }
      if (b.meteor) {
        var meteorAt = ultList.length ? 1120 : 120;
        later(meteorAt, function () { playMeteor(b.meteor); });
        ultList.forEach(function (u) { if (u.job === "mage") playedUlts[ultKey(u)] = true; });
        lastMonPop = Math.max(lastMonPop, meteorAt + 620);
        t = Math.max(t, meteorAt + 730);
      }

      if (useWaves) {
        // Pre-mount first wave so the battlefield is populated immediately before the first dash.
        renderWave(party, b.teamWaves[0]);
        monFx();
        var waveStep = b.teamWaves.length <= 4 ? 1150 : 1050;
        b.teamWaves.forEach(function (w, wi) {
          var waveUlts = [];
          var seenJobs = {};
          (w.members || []).forEach(function (mem, mi) {
            var u = findUlt(mem);
            if (!u || u.job === "mage" || playedUlts[u.key] || seenJobs[u.job]) return;
            if (w.dmg > 0 || u.job === "knight" || u.job === "priest") {
              playedUlts[u.key] = true;
              seenJobs[u.job] = true;
              waveUlts.push({ job: u.job, mi: mi });
            }
          });
          later(t, function () {
            var heroes = wi === 0 ? party.querySelectorAll(".hg-hero") : renderWave(party, w);
            monFx();
            waveUlts.forEach(function (wu, wui) {
              if (wui === 0) playUltFx(wu.job, heroes[wu.mi]);
              else later(wui * 120, function () { playUltFx(wu.job, heroes[wu.mi]); });
            });
            if (w.dmg > 0) {
              var firstHitCls = null;
              (w.members || []).forEach(function (mem, mi) {
                var h = heroes[mi];
                if (!h || mem.hit === false) return;
                var style = DH.Avatar.attackStyle(mem.job);
                if (!firstHitCls) firstHitCls = hitFxCls(mem.job);
                h.classList.add("anim-atk", "atk-" + style, "is-acting");
              });
              var isWaveCrit = (w.crits || 0) > 0;
              K.restartMonsterAnim(isWaveCrit ? "anim-mon-crit" : "anim-mon-hurt");
              var ww = K.$("hgWorld");
              if (ww) {
                if (isWaveCrit) { shakeCritWorld(); critPunch(420); }
                if (DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww, 420, 80);
              }
              flashMonster(420);
              later(420, function () { if (DH.SFX && DH.SFX.hit) DH.SFX.hit(); });
              impact("on-mon " + (firstHitCls || "fx-melee"));
              if (w.combo > 0) comboBurst(w.combo);
              later(440, function () {
                var mon = K.$("hgWorld").querySelector(MON_SEL);
                var lbl = (isWaveCrit ? '<span class="crit-tag">⚡ CRIT!</span> ' : "") + "+" + w.dmg.toLocaleString() + (w.combo ? " ⚡" : "");
                K.pop(mon, lbl, isWaveCrit ? "is-hit is-crit" : (w.combo ? "is-hit is-combo-pop" : "is-hit"));
              });
            } else if (heroes.length && m.work) {
              workMiss([heroes[0]], 300);
            } else if (heroes.length) {
              var slot = K.$("hgWorld").querySelector(".monster-slot");
              slot.style.setProperty("--dash", K.gapTo(heroes[0]) + "px");
              heroFx(heroes[0]);
              heroes.forEach(function (h) { h.classList.add("anim-hurt", "is-acting"); });
              K.restartMonsterAnim("anim-mon-lunge");
              var wwMiss = K.$("hgWorld");
              if (wwMiss && DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(wwMiss, 520, 80);
              hurtScreen(520, Array.prototype.slice.call(heroes));
              later(520, function () { if (DH.SFX && DH.SFX.hurt) DH.SFX.hurt(); });
              impact("on-hero" + monImpactCls(m));
              later(500, function () { K.pop(heroes[0], "💥 พลาด", "is-miss"); });
            }
          });
          if (w.dmg > 0) lastMonPop = Math.max(lastMonPop, t + 440);
          t += waveStep;
        });
      } else {
        party.innerHTML = K.partyHtml(b.attackers);
        if (!b.attackers.length) {
          K.caption(m.work ? '😶 ไม่มีใครส่งคำตอบทัน<span>งานยังไม่คืบหน้า</span>' : '😶 ไม่มีใครส่งคำตอบทัน<span>มอนสเตอร์ยังไม่เสียเลือด</span>', "is-warn");
        }
        var heroes = party.querySelectorAll(".hg-hero");
        // each hero dashes exactly to the monster
        heroes.forEach(function (h) { h.style.setProperty("--dash", K.gapTo(h) + "px"); });
        monFx();
        b.attackers.forEach(function (a, i) {
          var h = heroes[i];
          var u = findUlt(a);
          var fireUlt = null;
          if (u && u.job !== "mage" && !playedUlts[u.key] && (a.hit || u.job === "knight" || u.job === "priest")) {
            playedUlts[u.key] = true;
            fireUlt = u.job;
          }
          if (a.hit) {
            later(t, function () {
              if (fireUlt) playUltFx(fireUlt, h);
              var style = DH.Avatar.attackStyle(a.job);
              h.classList.add("anim-atk", "atk-" + style, "is-acting");
              K.restartMonsterAnim(a.crit ? "anim-mon-crit" : "anim-mon-hurt");
              var ww2 = K.$("hgWorld");
              if (ww2) {
                if (a.crit) { shakeCritWorld(); critPunch(460); }
                if (DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww2, 460, 80);
              }
              flashMonster(460);
              later(460, function () { if (DH.SFX && DH.SFX.hit) DH.SFX.hit(); });
              impact("on-mon " + hitFxCls(a.job));
              if (a.card) K.pop(h, DH.CARDS[a.card].icon, "is-card");
              later(520, function () {
                var mon = K.$("hgWorld").querySelector(MON_SEL);
                K.pop(mon, (a.crit ? '<span class="crit-tag">⚡ CRIT!</span> ' : "") + "+" + a.dmg.toLocaleString(), a.crit ? "is-hit is-crit" : "is-hit");
                K.pop(h, "⚡ " + a.secs + " วิ", "is-fast");
              });
            });
            lastMonPop = Math.max(lastMonPop, t + 520);
            t += STEP_HIT;
          } else if (m.work) {
            workMiss([h], t);
            t += STEP_HIT;
          } else {
            later(t, function () {
              if (fireUlt) playUltFx(fireUlt, h);
              var slot = K.$("hgWorld").querySelector(".monster-slot");
              slot.style.setProperty("--dash", K.gapTo(h) + "px");
              heroFx(h);
              h.classList.add("anim-hurt", "is-acting");
              K.restartMonsterAnim("anim-mon-lunge");
              var ww3 = K.$("hgWorld");
              if (ww3 && DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww3, 560, 80);
              hurtScreen(560, [h]);
              later(560, function () { if (DH.SFX && DH.SFX.hurt) DH.SFX.hurt(); });
              impact("on-hero" + monImpactCls(m));
              later(650, function () { K.pop(h, "💥 พลาด" + (a.streakBroken ? " 💔🔥" + a.streakBroken : ""), "is-miss"); });
            });
            t += STEP_MISS;
          }
        });
      }

      // Any non-mage ult from a player outside the displayed top attackers/waves still plays once after the cut-in.
      var extraJobs = {};
      var extraIdx = 0;
      ultList.forEach(function (u) {
        var key = ultKey(u);
        if (u.job === "mage" || playedUlts[key] || extraJobs[u.job]) return;
        playedUlts[key] = true;
        extraJobs[u.job] = true;
        var at = (ultList.length ? 1150 : 250) + extraIdx * 160;
        extraIdx++;
        later(at, function () { playUltFx(u.job, null); });
      });

      // total damage goes in the middle, bigger, after the per-hero pops fade
      var totalAt = Math.max(t + 150, lastMonPop ? lastMonPop + 1050 : 0);
      if (b.total > 0) {
        later(totalAt, function () {
          var mon = K.$("hgWorld").querySelector(MON_SEL);
          K.pop(mon, "-" + b.total.toLocaleString(), "is-total");
        });
      }
      later(t + 150, function () {
        var mon = K.$("hgWorld").querySelector(MON_SEL);
        var healAmt = (b.healed != null) ? b.healed : (b.effect && b.effect.type === "heal" ? b.effect.amount : 0);
        var hasHeal = !!(b.effect && b.effect.type === "heal" && m.hp > 0 && healAmt > 0);
        if (hasHeal && b.hpAfterHit != null) barWithHp(v, b.hpAfterHit);
        else K.bar(v);
        if (m.work) K.setMonsterAnim(m.hp <= 0 ? "anim-mon-idle work-done" : "anim-mon-idle");
        else if (m.hp <= 0) K.setMonsterAnim("anim-mon-dead");
        else K.setMonsterAnim("anim-mon-idle");
        if (b.phaseUp) {
          var fxBox = K.$("hgFx");
          if (fxBox) {
            var pf = document.createElement("div");
            pf.className = "phase-up-flash";
            var pb = document.createElement("div");
            pb.className = "phase-up-banner";
            pb.innerHTML = '🔥 มังกรโกรธจัด! <b>เข้าสู่เฟส ' + b.phaseUp + '</b><span>' +
              (b.phaseUp === 3 ? 'เกล็ดลุกเป็นไฟ ใกล้ล้มแล้ว สู้ต่อ!' : 'มังกรเริ่มเคลื่อนไหวเร็วขึ้น!') + '</span>';
            fxBox.appendChild(pf);
            fxBox.appendChild(pb);
            later(900, function () { pf.remove(); });
            later(2400, function () { pb.remove(); });
          }
          var bg = K.$("hgWorld").querySelector(".scene-bg");
          if (bg) bg.style.filter = m.phase === 3 ? "brightness(0.62) contrast(1.15) saturate(1.25)" : "sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
        }
        if (m.work) {
          K.caption('🛠️ ทั้งห้องทำงานได้ <b>' + b.total.toLocaleString() + '</b> แต้ม' +
            '<span>' + (m.hp <= 0 ? 'งานเสร็จแล้ว!' : 'เหลือแต้มงาน ' + m.hp.toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อในฉากนี้') + '</span>',
            m.hp <= 0 ? "is-good" : "");
          return;
        }
        K.caption('⚔️ ทั้งห้องสร้างดาเมจรวม <b>' + b.total.toLocaleString() + '</b>' +
          '<span>' + (m.hp <= 0 ? 'มอนสเตอร์ล้มแล้ว!' : 'มอนสเตอร์เหลือ HP ' + (hasHeal && b.hpAfterHit != null ? b.hpAfterHit : m.hp).toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อในด่านนี้') + '</span>',
          m.hp <= 0 ? "is-good" : "");
        if (hasHeal) {
          later(700, function () {
            var monNow = K.$("hgWorld") && K.$("hgWorld").querySelector(MON_SEL);
            if (monNow) K.pop(monNow, "+" + healAmt.toLocaleString() + " 💧", "is-heal");
            var fill = K.$("hgHp") && K.$("hgHp").querySelector(".hg-hp-track i");
            if (fill) {
              fill.classList.add("is-heal-flash");
              later(800, function () { if (fill) fill.classList.remove("is-heal-flash"); });
            }
            K.bar(v);
            var whyNote = b.effect.why === "ฟื้นตัว" ? "ทั้งห้องตอบถูกครบไม่ถึงครึ่ง" : "ทั้งห้องทำดาเมจไม่ถึงเป้า";
            K.caption('💧 <b>' + K.esc(b.effect.why || "ฟื้นตัว") + '!</b> ' + whyNote + ' · มอนฟื้น +' + healAmt.toLocaleString() + ' HP' +
              '<span>มอนสเตอร์เหลือ HP ' + m.hp.toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อในด่านนี้</span>',
              "is-warn");
          });
        }
      });
    },
    leave: function () {
      timers.forEach(clearTimeout);
      timers = [];
      clearFx();
      var fill = K.$("hgHp") && K.$("hgHp").querySelector(".hg-hp-track i");
      if (fill) fill.classList.remove("is-heal-flash");
      var party = K.$("hgParty");
      if (party) party.classList.remove("is-wave-cluster");
    }
  });
})();
