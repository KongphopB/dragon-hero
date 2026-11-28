// Battle stage: one 320x180 pixel canvas, scaled up crisp, redrawn every frame.
//   DH.Stage.mount(host, scene, { onDone }) -> { destroy() }
// scene = { dur: seconds, draw(ctx, t) }. draw() gets the real elapsed t (never clamped) so idle
// loops keep breathing; a scene holds its scripted action at the frozen moment with Math.min(t, dur).
// onDone fires once when t reaches dur. The loop stops by itself when the canvas leaves the page.
(function (global) {
  var DH = global.DH = global.DH || {};
  var W = 320, H = 180;
  var bgCache = {};

  function mount(host, scene, opts) {
    opts = opts || {};
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    canvas.className = "beat-canvas";
    canvas.style.width = "100%";
    canvas.style.imageRendering = "pixelated";
    host.innerHTML = "";
    host.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    var start = null, raf = 0, done = false, alive = true;

    function frame(now) {
      if (!alive) return;
      if (!canvas.isConnected) { alive = false; return; }
      if (start === null) start = now;
      var t = (now - start) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;
      scene.draw(ctx, t);
      if (!done && t >= (scene.dur || 0)) {
        done = true;
        if (opts.onDone) opts.onDone();
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return { canvas: canvas, destroy: function () { alive = false; cancelAnimationFrame(raf); if (canvas.parentNode) canvas.parentNode.removeChild(canvas); } };
  }

  // Hand-crafted 16-bit pixel-art palettes per stage biome (slime matches assets/bg/bg_slime.webp).
  var SCENES = {
    slime: {
      sky: ["#2762a8", "#3d86cf", "#62b0e4", "#98d6ef", "#d8ecbc", "#f7efc4"],
      sun: ["#fffef2", "#fdf4b8", "#e8edb6"],
      cloudHi: "#fdfef8", cloudMid: "#e2eef7", cloudSh: "#a4c2dc",
      mtnLit: "#7095ad", mtnSh: "#4b6f8a", mtnBase: "#9cc0bd",
      treeLine: "#366c49",
      pineHi: "#7cb83e", pineMid: "#3f7d3d", pineDark: "#244e32", trunk: "#4f3122",
      hillFarHi: "#86c446", hillFar: "#62a63b", hillFarSh: "#4a8733",
      hillNearHi: "#5da63e", hillNear: "#3c7e38", hillNearSh: "#295d2f",
      bushHi: "#64b342", bushMid: "#397a36", bushDark: "#1f4a29",
      mote: "#fef08a", mote2: "#ffffff", kind: "meadow"
    },
    goblin: {
      sky: ["#221338", "#3d1e4d", "#6b2d52", "#9c4648", "#cc6b49", "#eba160"],
      sun: ["#fef08a", "#fb923c", "#c2410c"],
      cloudHi: "#f4b982", cloudMid: "#b55d59", cloudSh: "#66304c",
      mtnLit: "#4d324d", mtnSh: "#2d1d36", mtnBase: "#63384a",
      treeLine: "#233329",
      pineHi: "#658f32", pineMid: "#34592c", pineDark: "#1b3322", trunk: "#3b2318",
      hillFarHi: "#587d32", hillFar: "#3c5c2b", hillFarSh: "#294022",
      hillNearHi: "#486e2d", hillNear: "#2c4a24", hillNearSh: "#1d331a",
      bushHi: "#5c8c32", bushMid: "#315426", bushDark: "#1b3319",
      mote: "#fde68a", mote2: "#fb923c", kind: "forest"
    },
    fenrir: {
      sky: ["#081224", "#0e223b", "#14354f", "#1b4a5e", "#22636d", "#2c7c7d"],
      sun: ["#e0f2fe", "#7dd3fc", "#38bdf8"],
      cloudHi: "#8fd4e8", cloudMid: "#3a788f", cloudSh: "#1d455e",
      mtnLit: "#27546b", mtnSh: "#153247", mtnBase: "#245966",
      treeLine: "#143b42",
      pineHi: "#2dd4bf", pineMid: "#147a75", pineDark: "#0c454a", trunk: "#1e2e3b",
      hillFarHi: "#1f7a73", hillFar: "#145959", hillFarSh: "#0e3d42",
      hillNearHi: "#1b6966", hillNear: "#11474a", hillNearSh: "#0b3036",
      bushHi: "#2dd4bf", bushMid: "#126e6b", bushDark: "#0a3d40",
      mote: "#5eead4", mote2: "#c084fc", kind: "spore"
    },
    orc: {
      sky: ["#1a111a", "#331c26", "#542a2e", "#783c34", "#9e533c", "#bd6d46"],
      sun: ["#fed7aa", "#fb923c", "#9a3412"],
      cloudHi: "#c2866b", cloudMid: "#7d4b44", cloudSh: "#4a2c30",
      mtnLit: "#59484d", mtnSh: "#34282e", mtnBase: "#61423e",
      treeLine: "#2e2429",
      pineHi: "#64748b", pineMid: "#475569", pineDark: "#27303d", trunk: "#2e2624",
      hillFarHi: "#5c5357", hillFar: "#423b3f", hillFarSh: "#2d282c",
      hillNearHi: "#524c52", hillNear: "#363238", hillNearSh: "#242126",
      bushHi: "#64748b", bushMid: "#3f4959", bushDark: "#242a36",
      mote: "#cbd5e1", mote2: "#fb923c", kind: "crag"
    },
    dragon: {
      sky: ["#14060b", "#2b0c12", "#4f1416", "#7a2018", "#ab341b", "#d95621"],
      sun: ["#fef08a", "#fb923c", "#dc2626"],
      cloudHi: "#f59e0b", cloudMid: "#991b1b", cloudSh: "#450a0a",
      mtnLit: "#572320", mtnSh: "#2b0f12", mtnBase: "#7c2d12",
      treeLine: "#291012",
      pineHi: "#ea580c", pineMid: "#572619", pineDark: "#261010", trunk: "#1c1212",
      hillFarHi: "#5c241d", hillFar: "#3b1715", hillFarSh: "#240d0e",
      hillNearHi: "#4f211a", hillNear: "#301312", hillNearSh: "#1c0b0c",
      bushHi: "#ea580c", bushMid: "#522219", bushDark: "#24100e",
      mote: "#fb923c", mote2: "#fde047", kind: "lava"
    }
  };

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  // Smooth dithered pixel sky (2x2 Bayer transitions between palette bands).
  function drawSky(ctx, pal) {
    var skyH = 122, cols = pal.sky, n = cols.length - 1;
    for (var y = 0; y < skyH; y++) {
      var pos = (y / (skyH - 1)) * n;
      var i = Math.min(n - 1, Math.floor(pos));
      var f = pos - i;
      ctx.fillStyle = cols[i];
      ctx.fillRect(0, y, W, 1);
      if (f > 0.18) {
        ctx.fillStyle = cols[i + 1];
        if (f > 0.82) {
          ctx.fillRect(0, y, W, 1);
        } else if (f > 0.56) {
          for (var x = (y % 2); x < W; x += 2) ctx.fillRect(x, y, 1, 1);
          if (f > 0.7) for (var x2 = ((y + 1) % 2); x2 < W; x2 += 4) ctx.fillRect(x2, y, 1, 1);
        } else {
          var step = f > 0.36 ? 2 : 4;
          for (var x3 = (y % 2) * (step / 2); x3 < W; x3 += step) ctx.fillRect(x3, y, 1, 1);
        }
      }
    }
    // Warm horizon sun glow peeking in the center valley
    var sx = 162, sy = 96;
    function disc(r, col, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = col;
      for (var dy = -r; dy <= r; dy++) {
        var span = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillRect(sx - span, sy + dy, span * 2 + 1, 1);
      }
      ctx.restore();
    }
    disc(48, pal.sun[2], 0.22);
    disc(32, pal.sun[1], 0.32);
    disc(18, pal.sun[0], 0.55);
    disc(10, pal.sun[0], 0.85);
  }

  // Pixel cloud bank / puffy clouds.
  function drawCloud(ctx, cx, cy, puffs, pal) {
    // Underside shadow
    ctx.fillStyle = pal.cloudSh;
    puffs.forEach(function (p) {
      var rx = p[2], ry = p[3];
      for (var dy = -ry; dy <= ry; dy++) {
        var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
        ctx.fillRect(Math.round(cx + p[0] - w), Math.round(cy + p[1] + dy + 2), w * 2, 1);
      }
    });
    // Mid body
    ctx.fillStyle = pal.cloudMid;
    puffs.forEach(function (p) {
      var rx = p[2], ry = p[3];
      for (var dy = -ry; dy <= ry; dy++) {
        var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
        ctx.fillRect(Math.round(cx + p[0] - w), Math.round(cy + p[1] + dy), w * 2, 1);
      }
    });
    // Bright sunlit upper puffs
    ctx.fillStyle = pal.cloudHi;
    puffs.forEach(function (p) {
      var rx = Math.max(2, p[2] - 1), ry = Math.max(2, p[3] - 1);
      for (var dy = -ry; dy <= Math.floor(ry * 0.15); dy++) {
        var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
        ctx.fillRect(Math.round(cx + p[0] - w), Math.round(cy + p[1] + dy - 1), w * 2, 1);
      }
    });
  }

  // Natural overlapping asymmetrical pixel mountain ranges framing the sunlit central valley.
  function drawMountains(ctx, pal) {
    // 1. Far misty range (soft silhouette framing left & right, dipping gently into center valley)
    for (var x = 0; x < W; x++) {
      var farY = 98
        - 26 * Math.exp(-Math.pow((x - 42) / 48, 2))
        - 16 * Math.exp(-Math.pow((x - 104) / 36, 2))
        - 12 * Math.exp(-Math.pow((x - 188) / 38, 2))
        - 24 * Math.exp(-Math.pow((x - 266) / 50, 2))
        - 10 * Math.exp(-Math.pow((x - 314) / 28, 2))
        + Math.sin(x * 0.09) * 2.2 + Math.cos(x * 0.21) * 1.1;
      farY = Math.round(farY);
      ctx.fillStyle = pal.mtnLit;
      ctx.fillRect(x, farY, 1, 126 - farY);
    }
    // Soft pale atmospheric veil over the far range
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = pal.mtnBase;
    ctx.fillRect(0, 74, W, 52);
    ctx.restore();

    // 2. Closer sculpted mountain ridges with sunlit left slopes and cool shaded right slopes
    var ridges = [
      // [peakX, peakY, leftSpan, rightSpan, ridgeSkew]
      [26,  72, 58, 66,  4],
      [96,  86, 46, 52, -3],
      [212, 85, 54, 48,  3],
      [284, 70, 68, 56, -4]
    ];
    ridges.forEach(function (rg) {
      var px0 = rg[0], topY = rg[1], lw = rg[2], rw = rg[3], skew = rg[4], baseY = 126;
      for (var y = topY; y <= baseY; y++) {
        var u = (y - topY) / (baseY - topY);
        var cragL = Math.round(Math.sin(u * 6.5 + px0) * 2.5 * u);
        var cragR = Math.round(Math.cos(u * 5.8 + px0) * 2.5 * u);
        var xL = Math.round(px0 - lw * Math.pow(u, 0.92) + cragL);
        var xR = Math.round(px0 + rw * Math.pow(u, 0.92) + cragR);
        var split = Math.round(px0 + skew * u + Math.sin(u * 4.2 + px0 * 0.2) * 4 * u);
        if (split > xL) {
          ctx.fillStyle = pal.mtnLit;
          ctx.fillRect(xL, y, split - xL, 1);
        }
        if (xR > split) {
          ctx.fillStyle = pal.mtnSh;
          ctx.fillRect(split, y, xR - split, 1);
        }
      }
    });
    // Subtle sunlit mist band hugging the valley floor
    ctx.save();
    ctx.globalAlpha = 0.30;
    ctx.fillStyle = pal.mtnBase;
    ctx.fillRect(0, 106, W, 18);
    ctx.restore();
  }

  // Stylized 16-bit pixel conifer tree (sunlit left boughs, deep right boughs).
  function drawPine(ctx, cx, baseY, h, pal, shadeOnly) {
    var w = Math.round(h * 0.44);
    if (!shadeOnly) {
      // Trunk
      px(ctx, cx - 2, baseY - 5, 4, 7, pal.trunk);
      px(ctx, cx - 2, baseY - 5, 1, 7, "#6e4733");
    }
    var tiers = 4;
    for (var ti = 0; ti < tiers; ti++) {
      var t0 = ti / tiers;
      var ty = Math.round(baseY - h + t0 * (h - 6));
      var th = Math.round(h / tiers) + 4;
      var tw = Math.round(w * (0.36 + 0.68 * t0));
      for (var dy = 0; dy < th; dy++) {
        var rw = Math.max(1, Math.round(tw * (dy / th)));
        if (shadeOnly) {
          ctx.fillStyle = pal.treeLine;
          ctx.fillRect(cx - rw, ty + dy, rw * 2 + 1, 1);
        } else {
          // Dark outline silhouette
          ctx.fillStyle = pal.pineDark;
          ctx.fillRect(cx - rw - 1, ty + dy, rw * 2 + 3, 1);
          // Midtone body
          ctx.fillStyle = pal.pineMid;
          ctx.fillRect(cx - rw, ty + dy, rw + Math.max(1, Math.floor(rw * 0.5)), 1);
          // Sunlit left edge
          if (rw >= 2) {
            ctx.fillStyle = pal.pineHi;
            ctx.fillRect(cx - rw, ty + dy, Math.max(1, Math.floor(rw * 0.48)), 1);
          }
        }
      }
    }
  }

  // Layered pixel bush cluster.
  function drawBush(ctx, cx, baseY, r, pal) {
    var blobs = [[-r * 0.7, -r * 0.35, r * 0.72], [r * 0.7, -r * 0.32, r * 0.68], [0, -r * 0.65, r * 0.85]];
    // Dark outline
    ctx.fillStyle = pal.bushDark;
    blobs.forEach(function (b) {
      var br = Math.round(b[2]) + 1;
      for (var dy = -br; dy <= br; dy++) {
        var span = Math.floor(Math.sqrt(br * br - dy * dy));
        if (baseY + b[1] + dy <= baseY + 2) ctx.fillRect(Math.round(cx + b[0] - span), Math.round(baseY + b[1] + dy), span * 2 + 1, 1);
      }
    });
    // Mid fill
    ctx.fillStyle = pal.bushMid;
    blobs.forEach(function (b) {
      var br = Math.round(b[2]);
      for (var dy = -br; dy <= br; dy++) {
        var span = Math.floor(Math.sqrt(br * br - dy * dy));
        if (baseY + b[1] + dy <= baseY + 1) ctx.fillRect(Math.round(cx + b[0] - span), Math.round(baseY + b[1] + dy), span * 2 + 1, 1);
      }
    });
    // Sunlit top leaf tufts
    ctx.fillStyle = pal.bushHi;
    blobs.forEach(function (b) {
      var br = Math.max(2, Math.round(b[2] * 0.75));
      for (var dy = -br; dy <= -1; dy++) {
        var span = Math.floor(Math.sqrt(br * br - dy * dy));
        ctx.fillRect(Math.round(cx + b[0] - span - 1), Math.round(baseY + b[1] + dy - 1), Math.max(2, Math.round(span * 1.4)), 1);
      }
    });
  }

  // Rolling pixel hill with bright top turf highlight and dappled grass patches.
  function drawHill(ctx, base, amp, freq, phase, amp2, freq2, hiCol, midCol, shCol) {
    for (var x = 0; x < W; x++) {
      var y = Math.round(base - amp * (0.5 + 0.5 * Math.sin(x * freq + phase)) - amp2 * Math.sin(x * freq2 + phase * 1.7));
      ctx.fillStyle = midCol;
      ctx.fillRect(x, y, 1, H - y);
      // Sunlit crest rim
      ctx.fillStyle = hiCol;
      ctx.fillRect(x, y, 1, 2);
      if ((x % 3) === 0) ctx.fillRect(x, y + 2, 1, 1);
      // Lower shadow band with gentle pixel dither
      var sy = y + 11 + Math.round(Math.sin(x * 0.08 + phase) * 2);
      ctx.fillStyle = shCol;
      ctx.fillRect(x, sy, 1, H - sy);
      if ((x + sy) % 2 === 0) ctx.fillRect(x, sy - 1, 1, 1);
    }
  }

  function renderStaticBg(ctx, monsterId) {
    var pal = SCENES[monsterId] || SCENES.slime;
    drawSky(ctx, pal);

    // Distant horizon clouds peeking behind mountains
    drawCloud(ctx, 26, 76, [[-18, 4, 18, 8], [0, 0, 22, 11], [22, 4, 18, 8]], pal);
    drawCloud(ctx, 286, 74, [[-22, 5, 18, 8], [0, 0, 24, 11], [20, 4, 18, 9]], pal);

    drawMountains(ctx, pal);

    // Far forest silhouette treeline across the horizon
    for (var tx = 6; tx < W; tx += 14) {
      var inGap = tx > 112 && tx < 208;
      var th = inGap ? 10 + ((tx * 7) % 5) : 16 + ((tx * 11) % 10);
      drawPine(ctx, tx, 122, th, pal, true);
    }

    // Far rolling sunlit meadow
    drawHill(ctx, 124, 10, 0.022, 0.8, 3, 0.055, pal.hillFarHi, pal.hillFar, pal.hillFarSh);

    // Detailed flanking conifer trees (framing the meadow like bg_slime.webp)
    if (pal.kind === "meadow" || pal.kind === "forest") {
      drawPine(ctx, 10, 127, 46, pal, false);
      drawPine(ctx, 32, 125, 36, pal, false);
      drawPine(ctx, 50, 124, 24, pal, false);
      drawPine(ctx, 288, 125, 34, pal, false);
      drawPine(ctx, 310, 128, 48, pal, false);
    }

    // Near meadow ridge
    drawHill(ctx, 138, 9, 0.028, 2.3, 2, 0.07, pal.hillNearHi, pal.hillNear, pal.hillNearSh);

    // Subtle sunlit mist across the valley floor
    if (pal.kind === "meadow") {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = "#f7fee7";
      ctx.fillRect(60, 128, 190, 6);
      ctx.fillRect(90, 134, 140, 4);
      ctx.restore();
    }

    // Soft side bushes anchored just behind the foreground path (keeps center battle arena clean)
    drawBush(ctx, 12, 150, 11, pal);
    drawBush(ctx, 306, 150, 12, pal);
    drawBush(ctx, 288, 151, 7, pal);

    // Distant meadow flowers / ground specks on near hill
    if (pal.kind === "meadow") {
      var fl = [[86, 136, "#fef08a"], [144, 141, "#f9a8d4"], [198, 138, "#fef08a"], [252, 142, "#c4b5fd"]];
      fl.forEach(function (f) { px(ctx, f[0], f[1], 2, 1, f[2]); });
    }
  }

  function getStaticBg(monsterId) {
    var key = SCENES[monsterId] ? monsterId : "slime";
    if (bgCache[key]) return bgCache[key];
    if (typeof document === "undefined") return null;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var cctx = c.getContext("2d");
    cctx.imageSmoothingEnabled = false;
    renderStaticBg(cctx, key);
    bgCache[key] = c;
    return c;
  }

  // Layered 16-bit pixel-art background with slow drifting clouds & ambient light motes.
  function bg(ctx, monsterId, t) {
    t = t || 0;
    var pal = SCENES[monsterId] || SCENES.slime;
    var cached = getStaticBg(monsterId);
    if (cached) ctx.drawImage(cached, 0, 0);
    else renderStaticBg(ctx, monsterId);

    // Slow drifting high sky clouds (two distinct fluffy pixel silhouettes)
    var drift1 = (t * 2.0) % (W + 90);
    var drift2 = (t * 1.3 + 165) % (W + 90);
    drawCloud(ctx, ((64 + drift1) % (W + 80)) - 40, 29, [[-14, 3, 10, 4], [-3, -1, 13, 7], [9, 1, 12, 5], [18, 4, 8, 3]], pal);
    drawCloud(ctx, ((224 + drift2) % (W + 80)) - 40, 22, [[-17, 4, 11, 4], [-5, 1, 14, 6], [6, -1, 15, 8], [19, 3, 10, 5]], pal);

    // Gentle floating golden sunlit pollen / biome motes
    for (var i = 0; i < 9; i++) {
      var mx = Math.round(((i * 39 + 19) + Math.sin(t * 0.7 + i * 1.9) * 8 + W) % W);
      var my = Math.round(96 + ((i * 17) % 48) - (t * (2.5 + (i % 3)) + i * 7) % 24);
      var blink = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.2 + i * 2.3));
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.fillStyle = i % 2 ? pal.mote : pal.mote2;
      ctx.fillRect(mx, my, 1, 1);
      if (blink > 0.78) {
        ctx.globalAlpha = blink * 0.35;
        ctx.fillRect(mx - 1, my, 3, 1);
        ctx.fillRect(mx, my - 1, 1, 3);
      }
      ctx.restore();
    }
  }

  DH.Stage = { W: W, H: H, mount: mount, bg: bg };
})(window);
