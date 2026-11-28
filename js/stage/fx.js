// Drawing helpers for the battle stage: job attack effects, guard glyphs, damage pops, ropes,
// textured ground, impacts, dust, and goo splashes. All crisp 16-bit pixel-art canvas calls
// on the 320x180 stage so effects stay razor-sharp and easy to tune.
(function (global) {
  var DH = global.DH = global.DH || {};
  var P = function () { return DH.StagePhys; };

  function px(ctx, x, y, s, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); }
  function rect(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function disc(ctx, cx, cy, r, col) {
    ctx.fillStyle = col;
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    for (var dy = -r; dy <= r; dy++) {
      var span = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
      ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  }
  function line(ctx, a, b, col, s) {
    var n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, s * 0.75)));
    for (var i = 0; i <= n; i++) px(ctx, a[0] + (b[0] - a[0]) * i / n - s / 2, a[1] + (b[1] - a[1]) * i / n - s / 2, s, col);
  }
  function lerp2(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
  function spark4(ctx, x, y, r, col) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = col;
    ctx.fillRect(x - r, y, r * 2 + 1, 1);
    ctx.fillRect(x, y - r, 1, r * 2 + 1);
  }

  // ---------------------------------------------------------------- job attack effects (t: 0..1)
  var PROJ = {
    // Archer: crisp outlined wooden arrow, steel broadhead, crimson-white fletching, wind streaks
    archer: function (ctx, p, dir, t) {
      var perp = [-dir[1], dir[0]];
      var tail = [p[0] - dir[0] * 13, p[1] - dir[1] * 13];
      var mid = [p[0] - dir[0] * 5, p[1] - dir[1] * 5];
      // Crisp wind-streak motion trails
      ctx.save();
      ctx.globalAlpha = 0.55;
      line(ctx, [tail[0] - dir[0] * 9 + perp[0] * 2, tail[1] - dir[1] * 9 + perp[1] * 2], [tail[0] + perp[0] * 2, tail[1] + perp[1] * 2], "#e0f2fe", 1);
      line(ctx, [tail[0] - dir[0] * 6 - perp[0] * 2, tail[1] - dir[1] * 6 - perp[1] * 2], [tail[0] - perp[0] * 2, tail[1] - perp[1] * 2], "#ffffff", 1);
      ctx.restore();
      // Shaft outline + warm wood core
      line(ctx, tail, p, "#291408", 3);
      line(ctx, tail, p, "#d97706", 1);
      // Fletching feathers (crimson + white tips)
      var f1 = [tail[0] + dir[0] * 2 + perp[0] * 3, tail[1] + dir[1] * 2 + perp[1] * 3];
      var f2 = [tail[0] + dir[0] * 2 - perp[0] * 3, tail[1] + dir[1] * 2 - perp[1] * 3];
      line(ctx, tail, f1, "#7f1d1d", 2);
      line(ctx, tail, f2, "#7f1d1d", 2);
      line(ctx, [tail[0] + dir[0], tail[1] + dir[1]], f1, "#f8fafc", 1);
      line(ctx, [tail[0] + dir[0], tail[1] + dir[1]], f2, "#ef4444", 1);
      // Broadhead steel tip
      var tip = [p[0] + dir[0] * 2, p[1] + dir[1] * 2];
      var b1 = [mid[0] + dir[0] * 2 + perp[0] * 3, mid[1] + dir[1] * 2 + perp[1] * 3];
      var b2 = [mid[0] + dir[0] * 2 - perp[0] * 3, mid[1] + dir[1] * 2 - perp[1] * 3];
      line(ctx, b1, tip, "#0f172a", 3);
      line(ctx, b2, tip, "#0f172a", 3);
      line(ctx, b1, tip, "#f8fafc", 1);
      line(ctx, b2, tip, "#94a3b8", 1);
      px(ctx, p[0] - 1, p[1] - 1, 2, "#ffffff");
    },

    // Mage: blazing multi-tone pixel fireball with flickering flame trail & embers
    mage: function (ctx, p, dir, t) {
      var perp = [-dir[1], dir[0]];
      // Flickering ember tail puffs
      for (var i = 5; i >= 1; i--) {
        var wob = Math.sin(t * 28 + i * 1.9) * (1.2 + i * 0.35);
        var tx = p[0] - dir[0] * i * 3.4 + perp[0] * wob;
        var ty = p[1] - dir[1] * i * 3.4 + perp[1] * wob;
        var rr = Math.max(1, 5 - Math.floor(i * 0.7));
        disc(ctx, tx, ty, rr + 1, "#450a0a");
        disc(ctx, tx, ty, rr, i > 3 ? "#b91c1c" : (i > 1 ? "#ea580c" : "#f97316"));
        if (i <= 2) disc(ctx, tx, ty, Math.max(1, rr - 1), "#fde047");
      }
      // Core fireball orb (dark rim -> crimson -> orange -> gold -> white-hot flicker)
      disc(ctx, p[0], p[1], 6, "#450a0a");
      disc(ctx, p[0], p[1], 5, "#dc2626");
      disc(ctx, p[0] + dir[0] * 0.5, p[1] + dir[1] * 0.5, 4, "#f97316");
      disc(ctx, p[0] + dir[0], p[1] + dir[1], 2, "#fde047");
      px(ctx, p[0] + dir[0] - 1, p[1] + dir[1] - 1, 2, (Math.floor(t * 24) % 2) ? "#ffffff" : "#fef08a");
      // Tiny detached embers
      for (var e = 0; e < 3; e++) {
        var ex = p[0] - dir[0] * (7 + e * 5) + perp[0] * (Math.sin(t * 20 + e * 2.7) * 5);
        var ey = p[1] - dir[1] * (7 + e * 5) + perp[1] * (Math.sin(t * 20 + e * 2.7) * 5);
        px(ctx, ex, ey, 1, e === 0 ? "#fef08a" : "#fb923c");
      }
    },

    // Knight: spinning pixel kite shield with glowing metallic whirl arcs
    knight: function (ctx, p, dir, t) {
      var a = t * 24;
      // Circular motion-blur whoosh arc
      ctx.save();
      for (var s = 0; s < 10; s++) {
        var ang = a - s * 0.24;
        ctx.globalAlpha = 0.7 * (1 - s / 10);
        px(ctx, p[0] + Math.cos(ang) * 8 - 1, p[1] + Math.sin(ang) * 8 - 1, 2, s < 4 ? "#f8fafc" : "#60a5fa");
      }
      ctx.restore();
      // Spinning heraldic shield disc
      disc(ctx, p[0], p[1], 7, "#0f172a");
      disc(ctx, p[0], p[1], 6, "#cbd5e1");
      disc(ctx, p[0], p[1], 5, "#1d4ed8");
      disc(ctx, p[0] - 1, p[1] - 1, 3, "#3b82f6");
      // Rotating golden cross emblem
      var c = Math.cos(a), sn = Math.sin(a);
      line(ctx, [p[0] - c * 4, p[1] - sn * 4], [p[0] + c * 4, p[1] + sn * 4], "#facc15", 2);
      line(ctx, [p[0] + sn * 4, p[1] - c * 4], [p[0] - sn * 4, p[1] + c * 4], "#facc15", 2);
      px(ctx, p[0] - 1, p[1] - 1, 2, "#fef9c3");
    },

    // Priest: radiant sacred light lance with star flares & floating holy sparkles
    priest: function (ctx, p, dir, t, from) {
      var perp = [-dir[1], dir[0]];
      // Outer warm gold halo
      ctx.save();
      ctx.globalAlpha = 0.42;
      line(ctx, from, p, "#f59e0b", 7);
      ctx.globalAlpha = 0.82;
      line(ctx, from, p, "#fde047", 4);
      ctx.restore();
      // Blazing pure-white core
      line(ctx, from, p, "#fffbeb", 2);
      // Diamond star flare at beam head & gentle halo at cast origin
      var pulse = 4 + Math.round(Math.sin(t * 30) * 1.5);
      disc(ctx, p[0], p[1], 4, "#f59e0b");
      disc(ctx, p[0], p[1], 3, "#fef08a");
      spark4(ctx, p[0], p[1], pulse + 2, "#fde047");
      spark4(ctx, p[0], p[1], pulse, "#ffffff");
      spark4(ctx, from[0], from[1], 3, "#fef08a");
      // Orbiting holy motes along the shaft
      for (var k = 1; k <= 4; k++) {
        var u = k / 5;
        var off = Math.sin(t * 18 + k * 2.1) * 4;
        var mp = lerp2(from, p, u);
        px(ctx, mp[0] + perp[0] * off, mp[1] + perp[1] * off, 2, k % 2 ? "#ffffff" : "#fde047");
      }
    }
  };

  // Warrior: dramatic sweeping pixel crescent blade slash with tapered edge & sparks
  function slash(ctx, at, t) {
    var u = Math.max(0, Math.min(1, t));
    var a0 = -2.15, span = 3.25 * P().ease("out", Math.min(1, u * 1.35));
    var tail = a0 + Math.max(0, span - 1.85);
    var r = 15, pts = [];
    for (var a = tail; a <= a0 + span; a += 0.08) {
      var frac = (a - tail) / Math.max(0.01, a0 + span - tail);
      pts.push([a, frac, frac > 0.25 ? (frac > 0.85 ? 2 : 3) : 1]);
    }
    ctx.save();
    ctx.globalAlpha = u > 0.72 ? (1 - u) / 0.28 : 1;
    // Pass 1: crisp dark-navy contrast border behind the whole crescent
    pts.forEach(function (it) {
      var a = it[0], thick = it[2];
      var bx = at[0] + Math.cos(a) * r, by = at[1] + Math.sin(a) * r;
      px(ctx, bx - thick / 2 - 1, by - thick / 2 - 1, thick + 2, "#0f172a");
    });
    // Pass 2: inner glowing cyan -> gold -> pure white crescent edge
    pts.forEach(function (it) {
      var a = it[0], thick = it[2];
      px(ctx, at[0] + Math.cos(a) * (r - 2) - 1, at[1] + Math.sin(a) * (r - 2) - 1, thick, "#38bdf8");
      px(ctx, at[0] + Math.cos(a) * (r - 1) - 1, at[1] + Math.sin(a) * (r - 1) - 1, thick, "#fde047");
      px(ctx, at[0] + Math.cos(a) * r - 1, at[1] + Math.sin(a) * r - 1, Math.max(1, thick - 1), "#ffffff");
    });
    // Bright leading tip glint & flying sparks
    var tipA = a0 + span;
    spark4(ctx, at[0] + Math.cos(tipA) * r, at[1] + Math.sin(tipA) * r, 4, "#ffffff");
    for (var k = 0; k < 4; k++) {
      var sa = tail + (a0 + span - tail) * (k + 0.5) / 4;
      var sr = r + 3 + (k % 2) * 3 * u;
      px(ctx, at[0] + Math.cos(sa) * sr, at[1] + Math.sin(sa) * sr, 1, k % 2 ? "#ffffff" : "#fde047");
    }
    ctx.restore();
  }

  // Soft rounded puffy pixel dust clouds (for footsteps, pushing, bracing)
  function dust(ctx, at, t) {
    var u = Math.max(0, Math.min(1, t));
    for (var k = 0; k < 4; k++) {
      var ku = Math.max(0, Math.min(1, u * 1.35 - k * 0.12));
      if (ku <= 0 || ku >= 1) continue;
      var x = at[0] - (3 + k * 5.5) * ku - k * 1.5;
      var y = at[1] - 2 - Math.sin(ku * Math.PI) * (4 + (k % 2) * 3);
      var r = Math.max(1, Math.round((3.4 - k * 0.4) * (1 - ku * 0.55)));
      ctx.save();
      ctx.globalAlpha = (1 - ku) * 0.9;
      disc(ctx, x, y, r + 1, "#57534e");
      disc(ctx, x, y, r, "#e7e5e4");
      if (r >= 2) px(ctx, x - 1, y - 1, 2, "#fafaf9");
      ctx.restore();
    }
  }

  // Bouncing pixel goo/liquid droplets (thread snap, slime hit, pouring goo)
  function splash(ctx, at, t, col) {
    if (t <= 0 || t >= 1) return;
    var main = col || "#2dd4bf", hi = "#ccfbf1", dark = "#064e3b";
    for (var k = 0; k < 7; k++) {
      var ang = -Math.PI * (0.15 + 0.7 * (k / 6));
      var spd = 12 + (k % 3) * 8;
      var x = at[0] + Math.cos(ang) * spd * t;
      var y = at[1] + Math.sin(ang) * spd * t + 26 * t * t;
      var sz = t < 0.65 ? (k % 2 ? 3 : 2) : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * 1.05);
      px(ctx, x - 1, y - 1, sz + 2, dark);
      px(ctx, x, y, sz, main);
      if (sz >= 2) px(ctx, x, y, 1, hi);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- job guard effects (crisp pixel icons/barriers)
  function drawBarrierDome(ctx, at, t, darkRim, mainCol, hiCol, fillRgba) {
    var cx = Math.round(at[0]), cy = Math.round(at[1] + 2);
    var rx = 15, ry = 8;
    var pulse = 0.22 + 0.1 * Math.sin(t * 10);
    // Translucent curved dome interior (never a flat box!)
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = fillRgba;
    for (var dy = -ry; dy <= 2; dy++) {
      var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
      ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
    ctx.restore();
    // Curved crisp pixel arch: Pass 1 dark contrast rim, Pass 2 glowing core + bright inner highlight
    var arcPts = [];
    for (var a = Math.PI * 1.06; a <= Math.PI * 1.94; a += 0.06) {
      arcPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    arcPts.forEach(function (pt) { px(ctx, pt[0] - 2, pt[1] - 2, 4, darkRim); });
    arcPts.forEach(function (pt) { px(ctx, pt[0] - 1, pt[1] - 1, 2, mainCol); });
    arcPts.forEach(function (pt, idx) { if (idx > 2 && idx < arcPts.length - 3) px(ctx, pt[0], pt[1] - 1, 1, hiCol); });
    // Soft bottom base shimmer line
    rect(ctx, cx - rx + 1, cy + 1, (rx - 1) * 2, 1, mainCol);
    // Orbiting arcane / sacred sparkles
    for (var k = 0; k < 3; k++) {
      var sa = Math.PI * 1.15 + ((t * 1.8 + k * 0.33) % 0.72) * Math.PI;
      var sx = cx + Math.cos(sa) * (rx + 1), sy = cy + Math.sin(sa) * (ry + 1);
      spark4(ctx, sx, sy, 2, hiCol);
    }
  }

  var GUARD = {
    // Warrior: detailed outlined steel broadsword in overhead/front parry stance + glint arc
    warrior: function (ctx, at, t) {
      var cx = Math.round(at[0]), cy = Math.round(at[1]);
      // Subtle steel parry arc above blade
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 12);
      for (var a = -2.35; a <= -0.8; a += 0.14) px(ctx, cx + Math.cos(a) * 15, cy + 6 + Math.sin(a) * 10, 1, "#e0f2fe");
      ctx.restore();
      // Sword outline
      rect(ctx, cx - 15, cy - 2, 30, 5, "#0f172a");
      rect(ctx, cx - 8, cy - 5, 4, 11, "#0f172a");
      // Pommel & leather grip (left)
      rect(ctx, cx - 14, cy - 1, 2, 3, "#facc15");
      rect(ctx, cx - 12, cy - 1, 4, 3, "#78350f");
      rect(ctx, cx - 12, cy - 1, 4, 1, "#b45309");
      // Golden crossguard
      rect(ctx, cx - 7, cy - 4, 2, 9, "#facc15");
      rect(ctx, cx - 7, cy - 4, 1, 4, "#fef9c3");
      rect(ctx, cx - 6, cy + 1, 1, 4, "#b45309");
      // Steel blade (two-tone bevel + pointed tip)
      rect(ctx, cx - 5, cy - 1, 18, 1, "#ffffff");
      rect(ctx, cx - 5, cy, 19, 1, "#cbd5e1");
      rect(ctx, cx - 5, cy + 1, 17, 1, "#64748b");
      px(ctx, cx + 14, cy, 1, "#ffffff");
      // Travelling shine glint along blade
      var gx = cx - 4 + Math.floor(((t * 18) % 16));
      px(ctx, gx, cy - 1, 2, "#fef9c3");
    },

    // Archer: curved recurve bow braced defensively with emerald-white wind deflection arc
    archer: function (ctx, at, t) {
      var cx = Math.round(at[0]), cy = Math.round(at[1]);
      // Wind-deflect ripple outside the bow
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 11);
      for (var a = -1.25; a <= 1.25; a += 0.14) {
        px(ctx, cx + Math.sin(a) * 14, cy - Math.cos(a) * 8 + 2, 1, "#bbf7d0");
      }
      ctx.restore();
      // Taut bowstring
      rect(ctx, cx - 11, cy + 2, 22, 1, "#e2e8f0");
      // Curved wooden bow limbs (dark outline + warm oak + lit edge)
      for (var b = -1.2; b <= 1.2; b += 0.09) {
        var bx = cx + Math.sin(b) * 12, by = cy - Math.cos(b) * 6 + 3;
        px(ctx, bx - 1, by - 1, 3, "#291408");
        px(ctx, bx, by, 2, "#92400e");
        px(ctx, bx, by - 1, 1, "#d97706");
      }
      // Center leather grip
      rect(ctx, cx - 2, cy - 4, 4, 3, "#451a03");
      rect(ctx, cx - 1, cy - 4, 2, 2, "#f59e0b");
    },

    // Mage: translucent glowing cyan arcane barrier dome
    mage: function (ctx, at, t) {
      drawBarrierDome(ctx, at, t, "#1e3a8a", "#38bdf8", "#e0f2fe", "#38bdf8");
    },

    // Knight: detailed heraldic heater/kite shield with gold emblem & steel rim
    knight: function (ctx, at, t) {
      var cx = Math.round(at[0]), cy = Math.round(at[1]);
      // Shield rows: width tapers nicely toward a classic heater shield point
      var widths = [9, 9, 9, 9, 8, 8, 7, 6, 5, 3, 1];
      var y0 = cy - 6;
      // Dark outline silhouette
      for (var i = 0; i < widths.length; i++) {
        rect(ctx, cx - widths[i] - 1, y0 + i, widths[i] * 2 + 3, 1, "#0f172a");
      }
      rect(ctx, cx - widths[0], y0 - 1, widths[0] * 2 + 1, 1, "#0f172a");
      rect(ctx, cx - 1, y0 + widths.length, 3, 1, "#0f172a");
      // Metallic steel rim
      for (var j = 0; j < widths.length; j++) {
        rect(ctx, cx - widths[j], y0 + j, widths[j] * 2 + 1, 1, j < 4 ? "#e2e8f0" : "#94a3b8");
      }
      // Royal blue heraldic interior
      for (var k = 1; k < widths.length - 1; k++) {
        var iw = Math.max(0, widths[k] - 2);
        if (iw > 0) {
          rect(ctx, cx - iw, y0 + k, iw * 2 + 1, 1, "#1d4ed8");
          rect(ctx, cx - iw, y0 + k, Math.max(1, iw), 1, "#2563eb");
        }
      }
      // Golden cross emblem + glint
      rect(ctx, cx - 1, y0 + 1, 3, widths.length - 3, "#eab308");
      rect(ctx, cx - 6, y0 + 3, 13, 2, "#eab308");
      rect(ctx, cx - 1, y0 + 1, 1, widths.length - 4, "#fef08a");
      rect(ctx, cx - 5, y0 + 3, 10, 1, "#fef08a");
      // Specular metallic sparkle on top-left rim
      if (Math.sin(t * 9) > 0) spark4(ctx, cx - 7, y0 + 1, 2, "#ffffff");
    },

    // Priest: radiant golden sacred halo dome
    priest: function (ctx, at, t) {
      drawBarrierDome(ctx, at, t, "#78350f", "#facc15", "#fffbeb", "#fde047");
    }
  };

  // An action's effect between the hero (from) and its target (to). kind: cut | strike | push | guard | move
  function act(ctx, kind, job, from, to, t) {
    t = Math.max(0, Math.min(1, t));
    if (kind === "guard") { (GUARD[job] || GUARD.knight)(ctx, to, t); return; }
    if (kind === "push") { dust(ctx, from, t); return; }
    if (kind !== "cut" && kind !== "strike") return;
    if (t >= 1) return;
    if (job === "warrior") { if (t > 0.25) slash(ctx, to, (t - 0.25) / 0.75); return; }
    var d = [to[0] - from[0], to[1] - from[1]], len = Math.hypot(d[0], d[1]) || 1;
    var dir = [d[0] / len, d[1] / len];
    var p = lerp2(from, to, P().ease("out", t));
    (PROJ[job] || PROJ.archer)(ctx, p, dir, t, from);
  }

  // Rising RPG number / callout with crisp 8-direction dark pixel outline & bounce lift.
  function pop(ctx, text, x, y, t, colour) {
    t = Math.max(0, Math.min(1, t));
    var lift = 18 * P().ease("out", Math.min(1, t * 1.15));
    var alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
    var rx = Math.round(x), ry = Math.round(y - lift);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "800 10px 'Noto Sans Thai', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#0f172a";
    for (var ox = -1; ox <= 1; ox++) {
      for (var oy = -1; oy <= 1; oy++) {
        if (ox || oy) ctx.fillText(text, rx + ox, ry + oy);
      }
    }
    ctx.fillStyle = colour || "#fde047";
    ctx.fillText(text, rx, ry);
    ctx.restore();
  }

  // Punchy 16-bit hit burst: flash core, expanding ring, and directional outlined sparks.
  function impact(ctx, at, t) {
    if (t <= 0 || t >= 1) return;
    var cx = Math.round(at[0]), cy = Math.round(at[1]);
    ctx.save();
    // Initial white-gold star flash
    if (t < 0.35) {
      var fu = 1 - t / 0.35;
      ctx.globalAlpha = fu;
      disc(ctx, cx, cy, Math.round(4 + 5 * (1 - fu)), "#f59e0b");
      disc(ctx, cx, cy, Math.round(2 + 4 * (1 - fu)), "#ffffff");
      spark4(ctx, cx, cy, Math.round(7 + 6 * (1 - fu)), "#fef9c3");
    }
    // Crisp expanding shock ring
    var ringR = 4 + 14 * P().ease("out", t);
    ctx.globalAlpha = (1 - t) * 0.85;
    for (var a = 0; a < Math.PI * 2; a += 0.35) {
      px(ctx, cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR, 1, "#fef08a");
    }
    // 8 flying outlined sparks
    ctx.globalAlpha = 1 - t * t;
    for (var k = 0; k < 8; k++) {
      var ang = k * 0.785 + 0.2;
      var dist = (5 + (k % 2) * 3) + 16 * P().ease("out", t);
      var sx = cx + Math.cos(ang) * dist, sy = cy + Math.sin(ang) * dist;
      var sz = t < 0.55 ? 3 : 2;
      px(ctx, sx - 1, sy - 1, sz + 1, "#0f172a");
      px(ctx, sx, sy, sz - 1, k % 2 ? "#fde047" : "#ffffff");
    }
    ctx.restore();
  }

  // Detailed pixel ropes / goo threads / chains / vines.
  var ROPE = {
    rope:  { out: "#3b1f0d", dark: "#92400e", mid: "#d97706", hi: "#fbbf24" },
    goo:   { out: "#064e3b", dark: "#0d9488", mid: "#2dd4bf", hi: "#ccfbf1" },
    chain: { out: "#0f172a", dark: "#475569", mid: "#94a3b8", hi: "#f1f5f9" },
    vine:  { out: "#052e16", dark: "#15803d", mid: "#22c55e", hi: "#86efac" }
  };
  function rope(ctx, a, b, look, sag) {
    var c = ROPE[look] || ROPE.rope;
    var dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    var n = Math.max(2, Math.ceil(dist / 1.5));
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var u = i / n;
      pts.push([
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u + (sag || 0) * 4 * u * (1 - u)
      ]);
    }
    // Pass 1: crisp dark pixel outline so ropes & goo threads read cleanly against bright skies
    for (var j = 0; j < pts.length; j++) {
      px(ctx, pts[j][0] - 2, pts[j][1] - 2, 4, c.out);
    }
    // Pass 2: inner textured core
    for (var k = 0; k < pts.length; k++) {
      var p = pts[k];
      if (look === "goo") {
        px(ctx, p[0] - 1, p[1] - 1, 2, k % 3 === 0 ? c.dark : c.mid);
        if (k % 2 === 0) px(ctx, p[0] - 1, p[1] - 1, 1, c.hi);
        // Periodic glistening goo beads/drips along the stretched strand
        if (k > 3 && k < pts.length - 3 && k % 11 === 0) {
          px(ctx, p[0] - 2, p[1] + 1, 4, c.out);
          px(ctx, p[0] - 1, p[1] + 1, 2, c.mid);
          px(ctx, p[0] - 1, p[1] + 1, 1, c.hi);
        }
      } else if (look === "chain") {
        px(ctx, p[0] - 1, p[1] - 1, 2, k % 4 < 2 ? c.hi : c.dark);
      } else {
        // Braided hemp rope twist
        var col = (k % 4 === 0) ? c.hi : ((k % 4 === 2) ? c.dark : c.mid);
        px(ctx, p[0] - 1, p[1] - 1, 2, col);
      }
    }
  }

  // Lush 16-bit cross-section RPG ground with overhanging turf, grass blades, wildflowers, pebbles, and goo/ice slicks.
  var GROUND_PAL = {
    slime:  { out: "#183d1f", turfHi: "#9be34e", turfMid: "#47a83c", turfSh: "#2b7330", soilTop: "#7c4e29", soilMid: "#633c20", soilDark: "#432615", peb: "#94653d", pebSh: "#341c0f", flowers: ["#f87171", "#fde047", "#c084fc", "#fb923c"] },
    goblin: { out: "#1f3016", turfHi: "#a3e635", turfMid: "#65a30d", turfSh: "#3f6212", soilTop: "#633e22", soilMid: "#4d2f1a", soilDark: "#331e10", peb: "#7c5231", pebSh: "#26150a", flowers: ["#fde047", "#fb923c"] },
    fenrir: { out: "#0a2e30", turfHi: "#5eead4", turfMid: "#14b8a6", turfSh: "#0f766e", soilTop: "#243b4a", soilMid: "#1b2e3b", soilDark: "#121f29", peb: "#385669", pebSh: "#0b141c", flowers: ["#c084fc", "#67e8f9"] },
    orc:    { out: "#1e242e", turfHi: "#cbd5e1", turfMid: "#64748b", turfSh: "#475569", soilTop: "#3f4959", soilMid: "#2e3642", soilDark: "#1e232b", peb: "#64748b", pebSh: "#14181f", flowers: [] },
    dragon: { out: "#1c1312", turfHi: "#fb923c", turfMid: "#57534e", turfSh: "#44403c", soilTop: "#362825", soilMid: "#291e1c", soilDark: "#1c1312", peb: "#ea580c", pebSh: "#120a0a", flowers: [] }
  };
  var SLICK = {
    goo:      { out: "#064e3b", body: "#14b8a6", mid: "#2dd4bf", hi: "#ccfbf1", glint: "#ffffff" },
    ice:      { out: "#0c4a6e", body: "#0284c7", mid: "#38bdf8", hi: "#e0f2fe", glint: "#ffffff" },
    oil:      { out: "#431407", body: "#9a3412", mid: "#ea580c", hi: "#fde68a", glint: "#ffffff" },
    steel:    { out: "#1e293b", body: "#64748b", mid: "#cbd5e1", hi: "#f8fafc", glint: "#ffffff" },
    obsidian: { out: "#1e1b4b", body: "#4338ca", mid: "#818cf8", hi: "#e0e7ff", glint: "#ffffff" }
  };

  function ground(ctx, y, monsterId, slick, x0, x1) {
    var p = GROUND_PAL[monsterId] || GROUND_PAL.slime;
    x0 = Math.round(x0 || 0);
    x1 = Math.round(x1 == null ? DH.Stage.W : x1);
    var w = x1 - x0;
    if (w <= 0) return;
    var h = DH.Stage.H - y;

    // 1. Rich layered soil strata (with subtle dithered depth & scattered pebbles)
    rect(ctx, x0, y, w, h, p.soilTop);
    rect(ctx, x0, y + 9, w, h - 9, p.soilMid);
    rect(ctx, x0, y + 19, w, h - 19, p.soilDark);
    for (var dx = x0; dx < x1; dx += 2) {
      if ((dx % 4) === 0) px(ctx, dx, y + 9, 1, p.soilTop);
      if (((dx + 2) % 4) === 0) px(ctx, dx, y + 19, 1, p.soilMid);
    }
    // Deterministic earthy pebbles & soil flecks
    for (var sx = x0 + 5; sx < x1 - 5; sx += 11) {
      var hash = (sx * 37) % 19;
      var py = y + 10 + (hash % 15);
      var pw = (hash % 3) + 2;
      rect(ctx, sx, py, pw, 2, p.pebSh);
      rect(ctx, sx, py, Math.max(1, pw - 1), 1, p.peb);
    }

    // 2. Overhanging pixel turf strip + organic jagged grass lip + shadow under lip
    rect(ctx, x0, y, w, 5, p.turfMid);
    rect(ctx, x0, y, w, 2, p.turfHi);
    rect(ctx, x0, y - 1, w, 1, p.out);
    for (var gx = x0; gx < x1; gx++) {
      var dip = ((gx * 13 + 7) % 5 === 0) ? 3 : (((gx * 7) % 3 === 0) ? 2 : 1);
      ctx.fillStyle = p.turfSh;
      ctx.fillRect(gx, y + 4, 1, dip);
      ctx.fillStyle = p.soilDark;
      ctx.fillRect(gx, y + 4 + dip, 1, 2);
      if ((gx % 6) === 0) {
        ctx.fillStyle = p.turfMid;
        ctx.fillRect(gx, y + 1, 1, 1);
      }
    }

    // 3. Cute grass blades & wildflowers along the meadow edge (when not covered by slick)
    if (!slick) {
      for (var tx = x0 + 7; tx < x1 - 6; tx += 15) {
        var h2 = (tx * 29) % 11;
        // Grass tuft blades
        px(ctx, tx, y - 2, 1, p.out);
        px(ctx, tx, y - 1, 1, p.turfHi);
        px(ctx, tx + 2, y - 3, 1, p.out);
        px(ctx, tx + 2, y - 2, 1, p.turfHi);
        px(ctx, tx + 3, y - 1, 1, p.turfMid);
        // Occasional tiny pixel wildflower (echoing bg_slime.webp)
        if (p.flowers.length && h2 < 3) {
          var fc = p.flowers[tx % p.flowers.length];
          px(ctx, tx + 7, y - 2, 1, p.turfSh);
          px(ctx, tx + 6, y - 3, 3, fc);
          px(ctx, tx + 7, y - 4, 1, fc);
          px(ctx, tx + 7, y - 3, 1, "#fef9c3");
        }
      }
    }

    // 4. Glossy translucent slick layer (slime goo / ice / oil) with organic hanging drips!
    if (slick && SLICK[slick]) {
      var sl = SLICK[slick];
      rect(ctx, x0, y - 2, w, 1, sl.out);
      rect(ctx, x0, y - 1, w, 5, sl.body);
      rect(ctx, x0, y - 1, w, 2, sl.mid);
      rect(ctx, x0, y - 1, w, 1, sl.hi);
      // Organic wavy goo drips hanging down over the dirt lip
      for (var ux = x0 + 4; ux < x1 - 4; ux += 14) {
        var dl = 3 + ((ux * 7) % 6);
        rect(ctx, ux - 1, y + 3, 5, dl, sl.out);
        rect(ctx, ux, y + 2, 3, dl, sl.body);
        rect(ctx, ux, y + 2, 2, Math.max(1, dl - 2), sl.mid);
        px(ctx, ux, y + dl, 1, sl.hi);
      }
      // Glossy specular highlights & micro bubbles on top surface
      for (var hx = x0 + 6; hx < x1 - 8; hx += 19) {
        var sw = 4 + (hx % 4);
        rect(ctx, hx, y - 1, sw, 1, sl.glint);
        px(ctx, hx + sw + 3, y + 1, 1, sl.hi);
      }
    }
  }

  DH.StageFx = { act: act, pop: pop, impact: impact, rope: rope, ground: ground, dust: dust, splash: splash, px: px, line: line, disc: disc };
})(window);
