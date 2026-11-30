// Battle clash clip (Milestone E, T17): 320x180 pixel-art clip played after answers lock.
//   DH.StageTemplates.clash.build(env)  or  build(q, env)
//   env = { biome, monster, job, look, hero, puppets, win, caption, monsterImg, assetPrefix }
//   - win:  monster lunges -> hero dodges -> distinct job attack -> monster hurt + flash (<= 2.8 s)
//   - lose: monster slam attack hits hero -> hero knock-back + red flash (<= 2.8 s)
//   Holds the final frame once t >= dur. Pure canvas, file:// safe.
//   Stages without a puppet fall back cleanly to the monster's static sprite (never crashes).
(function (global) {
  var DH = global.DH = global.DH || {};
  DH.StageTemplates = DH.StageTemplates || {};

  // Alias requested by Milestone E spec (hero.js defines DH.Stage.hero).
  if (DH.Stage && DH.Stage.hero && !DH.StageHero) DH.StageHero = DH.Stage.hero;

  var WIN_DUR = 2.6;
  var LOSE_DUR = 2.4;
  var HERO_X = 68;
  var MON_X = 236;
  var spriteCache = {};

  var PUPPET_FOR = {
    slime: "king_slime",
    king_slime: "king_slime",
    mini_slime: "mini_slime"
  };

  function resolveEnv(q, env) {
    if (!env && q && (typeof q.win === "boolean" || q.job || q.biome || q.monster)) return q;
    return env || {};
  }

  function monsterIdOf(m) {
    if (!m) return "slime";
    if (typeof m === "string") return m === "king_slime" ? "slime" : m;
    return m.monsterId || m.id || "slime";
  }

  function spritePathOf(env, monId) {
    if (env.monster && typeof env.monster === "object" && env.monster.sprite) return env.monster.sprite;
    if (env.sprite) return env.sprite;
    var stages = DH.STAGES || [];
    for (var i = 0; i < stages.length; i++) {
      if (stages[i].monsterId === monId) return stages[i].sprite;
    }
    return null;
  }

  function loadSprite(src) {
    if (!src || typeof Image === "undefined") return null;
    if (spriteCache[src]) return spriteCache[src];
    var entry = { img: null, ready: false };
    var im = new Image();
    im.onload = function () { entry.img = im; entry.ready = true; };
    im.onerror = function () { entry.ready = true; };
    im.src = src;
    spriteCache[src] = entry;
    return entry;
  }

  // Pixel helpers (crisp 16-bit look on 320x180)
  function px(ctx, x, y, s, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); }
  function rect(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function spark4(ctx, x, y, r, col) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = col;
    ctx.fillRect(x - r, y, r * 2 + 1, 1);
    ctx.fillRect(x, y - r, 1, r * 2 + 1);
  }
  function drawRing(ctx, cx, cy, rx, ry, col, size, step) {
    cx = Math.round(cx); cy = Math.round(cy);
    var s = size || 1, st = step || 0.22;
    ctx.fillStyle = col;
    for (var a = 0; a < Math.PI * 2; a += st) {
      ctx.fillRect(Math.round(cx + Math.cos(a) * rx - s / 2), Math.round(cy + Math.sin(a) * ry - s / 2), s, s);
    }
  }

  // ---------------------------------------------------------------- 5 distinct job attacks (t in 0..1)
  // 1. Warrior: sweeping giant pixel crescent blade slash right through the monster
  function drawWarriorSlash(ctx, at, u) {
    if (u <= 0 || u >= 1) return;
    var P = DH.StagePhys;
    var a0 = -2.25, span = 3.55 * P.ease("out", Math.min(1, u * 1.35));
    var tail = a0 + Math.max(0, span - 2.05);
    var r = 24, pts = [];
    for (var a = tail; a <= a0 + span; a += 0.065) {
      var frac = (a - tail) / Math.max(0.01, a0 + span - tail);
      pts.push([a, frac > 0.2 ? (frac > 0.85 ? 3 : 4) : 2]);
    }
    ctx.save();
    ctx.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
    // Dark outline
    pts.forEach(function (it) {
      var a = it[0], th = it[1];
      px(ctx, at[0] + Math.cos(a) * r - th / 2 - 1, at[1] + Math.sin(a) * r - th / 2 - 1, th + 2, "#0f172a");
    });
    // Cyan -> gold -> white blade edge
    pts.forEach(function (it) {
      var a = it[0], th = it[1];
      px(ctx, at[0] + Math.cos(a) * (r - 3) - 1, at[1] + Math.sin(a) * (r - 3) - 1, th, "#38bdf8");
      px(ctx, at[0] + Math.cos(a) * (r - 1) - 1, at[1] + Math.sin(a) * (r - 1) - 1, th, "#fde047");
      px(ctx, at[0] + Math.cos(a) * (r + 1) - 1, at[1] + Math.sin(a) * (r + 1) - 1, Math.max(1, th - 1), "#ffffff");
    });
    // Leading blade star & slash sparks
    var tipA = a0 + span;
    spark4(ctx, at[0] + Math.cos(tipA) * r, at[1] + Math.sin(tipA) * r, 6, "#ffffff");
    for (var k = 0; k < 6; k++) {
      var sa = tail + (a0 + span - tail) * (k + 0.5) / 6;
      var sr = r + 4 + (k % 2) * 5 * u;
      px(ctx, at[0] + Math.cos(sa) * sr, at[1] + Math.sin(sa) * sr, 2, k % 2 ? "#ffffff" : "#fde047");
    }
    ctx.restore();
  }

  // 2. Archer: curved arrow flying in a clear parabolic arc with dotted wind trail
  function drawArcherArc(ctx, from, to, u) {
    if (u <= 0 || u >= 1) return;
    var F = DH.StageFx;
    var arcH = 54;
    function posAt(s) {
      return [
        from[0] + (to[0] - from[0]) * s,
        from[1] + (to[1] - from[1]) * s - 4 * arcH * s * (1 - s)
      ];
    }
    // Dotted wind arc trail behind the arrow so the parabolic curve pops at 320x180
    ctx.save();
    for (var k = 1; k <= 8; k++) {
      var ts = u - k * 0.045;
      if (ts <= 0) continue;
      var tp = posAt(ts);
      ctx.globalAlpha = 0.72 * (1 - k / 9);
      px(ctx, tp[0] - 1, tp[1] - 1, k <= 3 ? 2 : 1, k % 2 ? "#ffffff" : "#bae6fd");
    }
    ctx.restore();

    var p = posAt(u);
    var p0 = posAt(Math.max(0, u - 0.03));
    var dx = p[0] - p0[0], dy = p[1] - p0[1];
    var len = Math.hypot(dx, dy) || 1;
    var dir = [dx / len, dy / len];
    var perp = [-dir[1], dir[0]];
    var tail = [p[0] - dir[0] * 16, p[1] - dir[1] * 16];
    var mid = [p[0] - dir[0] * 6, p[1] - dir[1] * 6];
    // Shaft outline + oak core
    F.line(ctx, tail, p, "#291408", 3);
    F.line(ctx, tail, p, "#f59e0b", 1);
    // Crimson/white fletching feathers
    var f1 = [tail[0] + dir[0] * 2 + perp[0] * 3.5, tail[1] + dir[1] * 2 + perp[1] * 3.5];
    var f2 = [tail[0] + dir[0] * 2 - perp[0] * 3.5, tail[1] + dir[1] * 2 - perp[1] * 3.5];
    F.line(ctx, tail, f1, "#7f1d1d", 2);
    F.line(ctx, tail, f2, "#7f1d1d", 2);
    F.line(ctx, [tail[0] + dir[0], tail[1] + dir[1]], f1, "#f8fafc", 1);
    F.line(ctx, [tail[0] + dir[0], tail[1] + dir[1]], f2, "#ef4444", 1);
    // Steel arrowhead
    var tip = [p[0] + dir[0] * 3, p[1] + dir[1] * 3];
    var b1 = [mid[0] + dir[0] * 2 + perp[0] * 3.5, mid[1] + dir[1] * 2 + perp[1] * 3.5];
    var b2 = [mid[0] + dir[0] * 2 - perp[0] * 3.5, mid[1] + dir[1] * 2 - perp[1] * 3.5];
    F.line(ctx, b1, tip, "#0f172a", 3);
    F.line(ctx, b2, tip, "#0f172a", 3);
    F.line(ctx, b1, tip, "#ffffff", 1);
    F.line(ctx, b2, tip, "#cbd5e1", 1);
    spark4(ctx, tip[0], tip[1], 3, "#fef08a");
  }

  // 3. Mage: blazing pixel fireball + multi-ring explosion burst
  function drawMageFireball(ctx, from, to, u, t) {
    if (u <= 0 || u >= 1) return;
    var F = DH.StageFx, P = DH.StagePhys;
    var eu = P.ease("in", u);
    var p = [from[0] + (to[0] - from[0]) * eu, from[1] + (to[1] - from[1]) * eu - Math.sin(u * Math.PI) * 8];
    var dir = [1, 0];
    // Billowing flame tail
    for (var i = 6; i >= 1; i--) {
      var wob = Math.sin(t * 30 + i * 1.8) * (1.2 + i * 0.4);
      var tx = p[0] - i * 4.2, ty = p[1] + wob;
      var rr = Math.max(2, 6 - Math.floor(i * 0.65));
      F.disc(ctx, tx, ty, rr + 1, "#450a0a");
      F.disc(ctx, tx, ty, rr, i > 4 ? "#b91c1c" : (i > 2 ? "#ea580c" : "#f97316"));
      if (i <= 2) F.disc(ctx, tx, ty, Math.max(1, rr - 2), "#fde047");
    }
    // Blazing core
    F.disc(ctx, p[0], p[1], 8, "#450a0a");
    F.disc(ctx, p[0], p[1], 7, "#dc2626");
    F.disc(ctx, p[0] + 1, p[1], 5, "#f97316");
    F.disc(ctx, p[0] + 2, p[1], 3, "#fde047");
    px(ctx, p[0] + 1, p[1] - 1, 2, "#ffffff");
  }

  function drawMageBurst(ctx, at, u) {
    if (u <= 0 || u >= 1) return;
    var F = DH.StageFx, P = DH.StagePhys;
    var eu = P.ease("out", u);
    var r = Math.round(7 + 22 * eu);
    ctx.save();
    ctx.globalAlpha = u > 0.6 ? Math.max(0, (1 - u) / 0.4) : 1;
    // Layered fire bloom
    if (u < 0.65) {
      F.disc(ctx, at[0], at[1], Math.round(r * 0.92) + 1, "#450a0a");
      F.disc(ctx, at[0], at[1], Math.round(r * 0.92), "#dc2626");
      F.disc(ctx, at[0], at[1], Math.round(r * 0.68), "#f97316");
      F.disc(ctx, at[0], at[1], Math.round(r * 0.42), "#fde047");
      if (u < 0.35) F.disc(ctx, at[0], at[1], Math.round(r * 0.26), "#ffffff");
    }
    // Outer ember shock ring + flying fireballs
    drawRing(ctx, at[0], at[1], r + 4, r + 4, "#fb923c", 2, 0.32);
    for (var k = 0; k < 10; k++) {
      var ang = k * (Math.PI * 2 / 10) + 0.2;
      var d = 8 + 26 * eu;
      var ex = at[0] + Math.cos(ang) * d;
      var ey = at[1] + Math.sin(ang) * d - 6 * u;
      var sz = u < 0.55 ? 3 : 2;
      px(ctx, ex - 1, ey - 1, sz + 1, "#450a0a");
      px(ctx, ex, ey, sz - 1, k % 2 ? "#fde047" : "#f97316");
    }
    ctx.restore();
  }

  // 4. Knight: shield bash spark ring (expanding blue-gold shockwave)
  function drawKnightRing(ctx, at, u) {
    if (u <= 0 || u >= 1) return;
    var P = DH.StagePhys;
    var eu = P.ease("out", u);
    var r = 6 + 28 * eu;
    ctx.save();
    ctx.globalAlpha = u > 0.55 ? Math.max(0, (1 - u) / 0.45) : 1;
    // Outer dark navy outline ring -> bright cobalt -> white-gold inner shockwave
    drawRing(ctx, at[0], at[1], r + 2, r + 2, "#0f172a", 4, 0.16);
    drawRing(ctx, at[0], at[1], r, r, "#3b82f6", 3, 0.16);
    drawRing(ctx, at[0], at[1], Math.max(2, r - 2), Math.max(2, r - 2), "#93c5fd", 2, 0.18);
    drawRing(ctx, at[0], at[1], Math.max(2, r * 0.65), Math.max(2, r * 0.65), "#fde047", 2, 0.25);
    // 8 diamond gold/white sparks bursting outward
    for (var k = 0; k < 8; k++) {
      var ang = k * (Math.PI / 4) + u * 0.5;
      var sx = at[0] + Math.cos(ang) * (r + 3);
      var sy = at[1] + Math.sin(ang) * (r + 3);
      spark4(ctx, sx, sy, u < 0.5 ? 3 : 2, k % 2 ? "#fde047" : "#ffffff");
    }
    ctx.restore();
  }

  // 5. Priest: radiant holy light beam descending from above onto the monster
  function drawPriestBeam(ctx, x, groundY, u, t) {
    if (u <= 0 || u >= 1) return;
    var P = DH.StagePhys;
    var drop = P.ease("out", Math.min(1, u / 0.28));
    var fade = u > 0.72 ? Math.max(0, (1 - u) / 0.28) : 1;
    var beamBottom = Math.round(groundY * drop);
    var pulse = Math.round(Math.sin(t * 28) * 2);
    var wOuter = Math.max(6, Math.round((28 + pulse) * fade));
    var wMid = Math.max(4, Math.round((16 + pulse * 0.5) * fade));
    var wCore = Math.max(2, Math.round(8 * fade));

    ctx.save();
    // Sky halo sigil at top
    ctx.globalAlpha = 0.85 * fade;
    drawRing(ctx, x, 10, 18 * fade, 5 * fade, "#fde047", 2, 0.26);
    spark4(ctx, x, 10, Math.round(8 * fade), "#ffffff");
    // Descending vertical light column
    ctx.globalAlpha = 0.34 * fade;
    rect(ctx, x - wOuter / 2, 0, wOuter, beamBottom, "#f59e0b");
    ctx.globalAlpha = 0.68 * fade;
    rect(ctx, x - wMid / 2, 0, wMid, beamBottom, "#fde047");
    ctx.globalAlpha = 0.96 * fade;
    rect(ctx, x - wCore / 2, 0, wCore, beamBottom, "#fffbeb");
    // Ground sacred ring + rising holy cross sparkles once beam reaches monster
    if (drop >= 0.85) {
      var ringR = 14 + 14 * P.ease("out", (u - 0.24) / 0.76);
      ctx.globalAlpha = 0.9 * fade;
      drawRing(ctx, x, groundY - 2, ringR, ringR * 0.32, "#fde047", 2, 0.22);
      drawRing(ctx, x, groundY - 2, ringR * 0.65, ringR * 0.2, "#ffffff", 1, 0.28);
      for (var k = 0; k < 8; k++) {
        var sx = x + Math.sin(k * 2.1 + t * 5) * (14 + (k % 3) * 4);
        var sy = groundY - 8 - ((u * 130 + k * 21) % 120);
        spark4(ctx, sx, sy, k % 2 ? 3 : 2, k % 2 ? "#ffffff" : "#fef08a");
      }
    }
    ctx.restore();
  }

  // Draw monster (Stage 1 puppet OR fallback static sprite for stages 2-5).
  function drawMonster(ctx, env, monId, spriteEntry, pose, poseT, x, y, opts) {
    var K = DH.StageKit;
    var puppetId = PUPPET_FOR[monId];
    if (puppetId && env.puppets && env.puppets[puppetId]) {
      K.mon(ctx, env, puppetId, pose, poseT, x, y, opts);
      return;
    }
    // Fallback for stages 2-5: static sprite with grounded shadow + squash/stretch + hurt flash
    opts = opts || {};
    var gy = K.GROUND;
    var lift = Math.max(0, gy - y);
    var sc = Math.max(0.4, 1 - lift / 130);
    K.shadow(ctx, x, gy + 1, 24 * sc, 0.36 * sc);
    var im = env.monsterImg || (spriteEntry && spriteEntry.img);
    var sx = 1, sy = 1;
    if (pose === "hurt") { sx = 0.88; sy = 1.12; }
    else if (pose === "slam") { sx = 1.12; sy = 0.90; }
    else { var b = Math.sin(poseT * 4.5) * 0.04; sx = 1 + b; sy = 1 - b; }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(sx, sy);
    if (im && im.width && im.height) {
      var targetH = monId === "dragon" ? 84 : 68;
      var targetW = Math.round(targetH * (im.width / im.height));
      ctx.drawImage(im, -Math.round(targetW / 2), -targetH, targetW, targetH);
    } else {
      // Safe canvas-only fallback silhouette when no image is loaded (e.g. headless Node unit tests)
      DH.StageFx.disc(ctx, 0, -28, 22, "#334155");
      DH.StageFx.disc(ctx, 0, -28, 19, "#64748b");
      px(ctx, -9, -34, 4, 4, "#fef08a");
      px(ctx, 4, -34, 4, 4, "#fef08a");
    }
    ctx.restore();
  }

  DH.StageTemplates.clash = {
    build: function (q, rawEnv) {
      var env = resolveEnv(q, rawEnv);
      var K = DH.StageKit, P = DH.StagePhys, F = DH.StageFx;
      var monId = monsterIdOf(env.monster || env.biome || "slime");
      var biome = env.biome || monId || "slime";
      var job = env.job || "warrior";
      var win = !!env.win;
      var dur = win ? WIN_DUR : LOSE_DUR;

      // Support either pre-built env.hero OR lazy-building from env.look when DH.Stage.hero is available.
      var heroHolder = { hero: env.hero || null };
      if (!heroHolder.hero && env.look && DH.Stage && DH.Stage.hero && typeof document !== "undefined") {
        DH.Stage.hero(env.look, job).then(function (h) { heroHolder.hero = h; });
      }
      var prefix = env.assetPrefix || "";
      var sp = spritePathOf(env, monId);
      var spriteEntry = (!PUPPET_FOR[monId] || !(env.puppets && env.puppets[PUPPET_FOR[monId]])) && sp
        ? loadSprite(prefix + sp)
        : null;

      function drawHero(ctx, x, y, t, opts) {
        if (heroHolder.hero && heroHolder.hero.img) {
          K.hero(ctx, heroHolder, x, y, t, opts);
        } else if (env.hero && env.hero.img) {
          K.hero(ctx, env, x, y, t, opts);
        }
      }

      function draw(ctx, rawT) {
        // Hold the final frame cleanly once t reaches dur.
        var t = Math.min(Math.max(0, rawT || 0), dur);
        var shake = 0;
        if (win && t >= 1.58 && t <= 1.88) shake = (1 - (t - 1.58) / 0.30) * 3.0;
        if (!win && t >= 0.86 && t <= 1.22) shake = (1 - (t - 0.86) / 0.36) * 3.5;

        ctx.save();
        if (shake > 0) {
          ctx.translate(Math.round(Math.sin(t * 82) * shake), Math.round(Math.cos(t * 64) * shake * 0.7));
        }

        // Background + textured ground
        DH.Stage.bg(ctx, biome, t);
        F.ground(ctx, K.GROUND, biome, null);

        if (win) {
          // ------------------------------ WIN: lunge -> dodge -> job attack -> hurt + flash
          var mx = MON_X, my = K.GROUND, mPose = "idle", mPoseT = t;
          if (t < 0.70) {
            var lu = K.phase(t, 0.16, 0.64);
            mPose = "slam"; mPoseT = t * 1.1;
            mx = P.lerp(MON_X, 148, P.ease("out", lu));
            my = K.GROUND - Math.sin(lu * Math.PI) * 24;
          } else if (t < 1.05) {
            var ru = K.phase(t, 0.70, 1.05);
            mx = P.lerp(148, MON_X, P.ease("inOut", ru));
            my = K.GROUND - Math.sin(ru * Math.PI) * 10;
            mPose = "idle"; mPoseT = t;
          } else if (t >= 1.58) {
            mPose = "hurt"; mPoseT = t - 1.58;
            var kb = K.phase(t, 1.58, 2.02);
            mx = MON_X + Math.sin(kb * Math.PI) * 14;
          }

          // Hero dodge + job positioning
          var hx = HERO_X, hy = K.GROUND, hTilt = 0;
          var showDodgeGhost = false;
          if (t >= 0.36 && t < 0.76) {
            var du = K.phase(t, 0.36, 0.72);
            hx = P.lerp(HERO_X, 36, P.ease("out", du));
            hy = K.GROUND - Math.sin(du * Math.PI) * 16;
            hTilt = -12 * Math.sin(du * Math.PI);
            showDodgeGhost = du > 0.08 && du < 0.85;
          } else if (t >= 0.76 && t < 1.02) {
            var su = K.phase(t, 0.76, 1.00);
            hx = P.lerp(36, 74, P.ease("out", su));
            hy = K.GROUND - Math.sin(su * Math.PI) * 4;
          } else if (t >= 1.02) {
            hx = 74;
            if (job === "warrior") {
              if (t < 1.46) {
                var wu = K.phase(t, 1.02, 1.42);
                hx = P.lerp(74, 188, P.ease("out", wu));
                hy = K.GROUND - Math.sin(wu * Math.PI) * 10;
                hTilt = 12 * wu;
              } else if (t < 1.92) {
                hx = 188; hTilt = 8;
              } else {
                var wRet = K.phase(t, 1.92, 2.38);
                hx = P.lerp(188, 92, P.ease("out", wRet));
                hy = K.GROUND - Math.sin(wRet * Math.PI) * 10;
              }
            } else if (job === "knight") {
              if (t < 1.62) {
                var ku = K.phase(t, 1.02, 1.58);
                hx = P.lerp(74, 192, P.ease("in", ku));
                hTilt = 10 * ku;
              } else if (t < 1.88) {
                hx = 192; hTilt = 6;
              } else {
                var kRet = K.phase(t, 1.88, 2.34);
                hx = P.lerp(192, 96, P.ease("out", kRet));
                hy = K.GROUND - Math.sin(kRet * Math.PI) * 10;
              }
            } else if (job === "archer") {
              var au = K.phase(t, 1.02, 1.30);
              hx = P.lerp(74, 64, Math.sin(au * Math.PI));
              hTilt = -6 * Math.sin(au * Math.PI);
            }
          }

          // Landing dust from monster's missed lunge & hero's dodge
          if (t >= 0.58 && t <= 0.96) F.dust(ctx, [154, K.GROUND], K.phase(t, 0.58, 0.96));
          if (t >= 0.36 && t <= 0.72) F.dust(ctx, [HERO_X, K.GROUND], K.phase(t, 0.36, 0.72));
          if ((job === "warrior" || job === "knight") && t >= 1.04 && t <= 1.54) {
            F.dust(ctx, [hx - 8, K.GROUND], ((t - 1.04) * 3.5) % 1);
          }

          // Draw monster (with white/gold damage flash pulse on hit)
          var flashOn = t >= 1.58 && t <= 1.86 && (Math.floor((t - 1.58) / 0.055) % 2 === 0);
          drawMonster(ctx, env, monId, spriteEntry, mPose, mPoseT, mx, my, { alpha: flashOn ? 0.55 : 1 });
          if (flashOn) {
            ctx.save();
            ctx.globalAlpha = 0.52;
            F.disc(ctx, mx, my - 26, 26, "#ffffff");
            ctx.restore();
          }

          // Dodge afterimage trails
          if (showDodgeGhost) {
            drawHero(ctx, hx + 16, hy, t, { alpha: 0.24, shadow: false, bob: false });
            drawHero(ctx, hx + 8, hy, t, { alpha: 0.38, shadow: false, bob: false });
          }
          if ((job === "warrior" || job === "knight") && t >= 1.06 && t <= 1.48) {
            drawHero(ctx, hx - 16, hy, t, { alpha: 0.28, shadow: false, bob: false, tilt: hTilt });
          }

          // Draw hero
          drawHero(ctx, hx, hy, t, { tilt: hTilt, bob: t < 0.36 || t > 2.38 });

          // Job-specific attack VFX
          var monHit = [mx - 6, K.GROUND - 28];
          if (job === "warrior") {
            if (t >= 1.40 && t <= 1.98) drawWarriorSlash(ctx, [mx - 10, K.GROUND - 30], K.phase(t, 1.40, 1.98));
          } else if (job === "archer") {
            if (t >= 1.02 && t <= 1.28) {
              var glint = K.phase(t, 1.02, 1.28);
              drawRing(ctx, hx + 12, K.GROUND - 28, 4 + 8 * glint, 4 + 8 * glint, "#86efac", 1, 0.35);
              spark4(ctx, hx + 12, K.GROUND - 28, 4, "#ffffff");
            }
            if (t >= 1.20 && t <= 1.62) drawArcherArc(ctx, [hx + 12, K.GROUND - 28], monHit, K.phase(t, 1.20, 1.62));
          } else if (job === "mage") {
            if (t >= 1.00 && t <= 1.26) {
              var cu = K.phase(t, 1.00, 1.26);
              F.disc(ctx, hx + 14, K.GROUND - 30, Math.round(3 + 4 * cu), "#f97316");
              F.disc(ctx, hx + 14, K.GROUND - 30, Math.round(2 + 2 * cu), "#fef08a");
              spark4(ctx, hx + 14, K.GROUND - 30, 6, "#ffffff");
            }
            if (t >= 1.20 && t <= 1.60) drawMageFireball(ctx, [hx + 14, K.GROUND - 30], monHit, K.phase(t, 1.20, 1.60), t);
            if (t >= 1.56 && t <= 2.26) drawMageBurst(ctx, monHit, K.phase(t, 1.56, 2.26));
          } else if (job === "knight") {
            if (t >= 1.02 && t <= 1.88) F.act(ctx, "guard", "knight", [hx, K.GROUND - 26], [hx + 16, K.GROUND - 26], K.phase(t, 1.02, 1.88));
            if (t >= 1.56 && t <= 2.22) drawKnightRing(ctx, [mx - 12, K.GROUND - 28], K.phase(t, 1.56, 2.22));
          } else if (job === "priest") {
            if (t >= 1.00 && t <= 1.48) {
              var pu = K.phase(t, 1.00, 1.48);
              drawRing(ctx, hx, K.GROUND - 2, 10 + 10 * pu, 4 + 3 * pu, "#fde047", 2, 0.25);
              spark4(ctx, hx, K.GROUND - 44, 5, "#fef08a");
            }
            if (t >= 1.24 && t <= 2.22) drawPriestBeam(ctx, mx, K.GROUND, K.phase(t, 1.24, 2.22), t);
          }

          // Shared hit impact + splash on monster
          if (t >= 1.58 && t <= 2.12) F.impact(ctx, monHit, K.phase(t, 1.58, 2.12));
          if (t >= 1.60 && t <= 2.24) F.splash(ctx, monHit, K.phase(t, 1.60, 2.24), monId === "slime" ? "#38bdf8" : "#fde047");
          if (t >= 1.60 && t <= 2.50) F.pop(ctx, "HIT!", mx, K.GROUND - 54, K.phase(t, 1.60, 2.50), "#fde047");
        } else {
          // ------------------------------ LOSE: monster slam hits hero -> knock-back + red flash
          var lmx = MON_X, lmy = K.GROUND, lmPose = "idle", lmPoseT = t;
          if (t < 0.96) {
            var alu = K.phase(t, 0.22, 0.88);
            lmPose = "slam"; lmPoseT = t * 0.95;
            lmx = P.lerp(MON_X, 104, P.ease("inOut", alu));
            lmy = K.GROUND - Math.sin(alu * Math.PI) * 36;
          } else if (t < 1.28) {
            lmx = 104; lmy = K.GROUND; lmPose = "slam"; lmPoseT = 0.85;
          } else if (t < 1.92) {
            var retU = K.phase(t, 1.28, 1.92);
            lmx = P.lerp(104, MON_X, P.ease("inOut", retU));
            lmy = K.GROUND - Math.sin(retU * Math.PI) * 14;
            lmPose = "idle"; lmPoseT = t;
          }

          var lhx = HERO_X, lhy = K.GROUND, lhTilt = 0;
          if (t >= 0.86 && t < 1.52) {
            var kbu = K.phase(t, 0.86, 1.48);
            lhx = P.lerp(HERO_X, 28, P.ease("out", kbu));
            lhy = K.GROUND - Math.sin(kbu * Math.PI) * 16;
            lhTilt = -24 * Math.sin(kbu * Math.PI) - 8 * kbu;
          } else if (t >= 1.52) {
            lhx = 28; lhy = K.GROUND; lhTilt = -8;
          }

          // Dust & slam shockwave
          if (t >= 0.86 && t <= 1.38) {
            F.dust(ctx, [lhx + 10, K.GROUND], K.phase(t, 0.86, 1.38));
            var swu = K.phase(t, 0.86, 1.34);
            drawRing(ctx, 94, K.GROUND - 2, 10 + 28 * swu, 4 + 8 * swu, "#fca5a5", 2, 0.22);
          }

          // Hero with hurt blink + crimson hit flash
          var hFlash = t >= 0.86 && t <= 1.26 && (Math.floor((t - 0.86) / 0.06) % 2 === 0);
          drawHero(ctx, lhx, lhy, t, { tilt: lhTilt, alpha: hFlash ? 0.55 : 1, bob: t < 0.86 });
          drawMonster(ctx, env, monId, spriteEntry, lmPose, lmPoseT, lmx, lmy);

          if (t >= 0.86 && t <= 1.42) F.impact(ctx, [lhx + 12, K.GROUND - 26], K.phase(t, 0.86, 1.42));
          if (t >= 0.88 && t <= 1.54) F.splash(ctx, [lhx + 14, K.GROUND - 22], K.phase(t, 0.88, 1.54), monId === "slime" ? "#2dd4bf" : "#f87171");
          if (t >= 0.90 && t <= 1.85) F.pop(ctx, "โดน!", lhx + 6, K.GROUND - 52, K.phase(t, 0.90, 1.85), "#f87171");

          // Red damage flash vignette on hero hit
          if (t >= 0.86 && t <= 1.34) {
            var rf = (1 - K.phase(t, 0.86, 1.34));
            ctx.save();
            ctx.fillStyle = "#dc2626";
            ctx.globalAlpha = 0.34 * rf;
            ctx.fillRect(0, 0, DH.Stage.W, DH.Stage.H);
            ctx.globalAlpha = 0.55 * rf;
            rect(ctx, 0, 0, DH.Stage.W, 6, "#ef4444");
            rect(ctx, 0, DH.Stage.H - 6, DH.Stage.W, 6, "#ef4444");
            rect(ctx, 0, 6, 6, DH.Stage.H - 12, "#ef4444");
            rect(ctx, DH.Stage.W - 6, 6, 6, DH.Stage.H - 12, "#ef4444");
            ctx.restore();
          }
        }

        if (env.caption) K.caption(ctx, env.caption, win ? "#86efac" : "#fca5a5");
        ctx.restore();
      }

      return { dur: dur, ok: win, draw: draw };
    }
  };
})(window);
