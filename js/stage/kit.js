// Shared pieces for scene templates (js/stage/templates/*): layout, drawing the hero and monsters,
// grounded contact shadows, pixel-art props (boulder, timber beam, iron anchor), the "time stopped"
// overlay, and RPG caption banners. Templates register in DH.StageTemplates.
(function (global) {
  var DH = global.DH = global.DH || {};
  DH.StageTemplates = DH.StageTemplates || {};

  var GROUND = 150;           // feet line of everyone standing
  var HERO_X = 60;            // hero's usual spot (left)
  var MON_X = 235;            // monster's usual spot (right)

  function clamp01(u) { return u < 0 ? 0 : (u > 1 ? 1 : u); }
  function phase(t, a, b) { return clamp01((t - a) / Math.max(1e-6, b - a)); }   // 0..1 inside [a, b]

  // Pixel elliptical contact shadow on the ground (gives characters & props real weight).
  function shadow(ctx, x, y, rx, alpha) {
    rx = Math.max(3, Math.round(rx || 14));
    var ry = Math.max(2, Math.round(rx * 0.22));
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.34 : alpha;
    ctx.fillStyle = "#0b1912";
    for (var dy = -ry; dy <= ry; dy++) {
      var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.5))));
      ctx.fillRect(Math.round(x) - w, Math.round(y) + dy, w * 2 + 1, 1);
    }
    ctx.restore();
  }

  // Hero image (64x64, feet near the bottom) with feet at (x, y). opts: { bob, alpha, tilt, flip, shadow }
  function hero(ctx, env, x, y, t, opts) {
    opts = opts || {};
    var img = env.hero && env.hero.img;
    if (!img) return;
    if (opts.shadow !== false) {
      var gy = opts.groundY != null ? opts.groundY : GROUND;
      var lift = Math.max(0, gy - y);
      var sScale = Math.max(0.45, 1 - lift / 90);
      shadow(ctx, x, gy + 1, 12 * sScale, 0.34 * sScale * (opts.alpha == null ? 1 : opts.alpha));
    }
    var bob = opts.bob === false ? 0 : Math.round(Math.sin(t * 5) * 0.8);
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    if (opts.tilt || opts.flip) {
      ctx.translate(Math.round(x), Math.round(y));
      if (opts.tilt) ctx.rotate(opts.tilt * Math.PI / 180);
      if (opts.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -32, -60 + bob);
    } else ctx.drawImage(img, Math.round(x - 32), Math.round(y - 60 + bob));
    ctx.restore();
  }

  function mon(ctx, env, id, pose, t, x, y, opts) {
    opts = opts || {};
    var p = env.puppets && env.puppets[id];
    if (!p) return;
    if (opts.shadow !== false) {
      var isMini = id === "mini_slime";
      var gy = opts.groundY != null ? opts.groundY : GROUND;
      var lift = Math.max(0, gy - y);
      var baseRx = (isMini ? 10 : 23) * (opts.scale || 1);
      var sScale = Math.max(0.35, 1 - lift / 130);
      if (y <= gy + 4) shadow(ctx, x, gy + 1, baseRx * sScale, 0.36 * sScale * (opts.alpha == null ? 1 : opts.alpha));
    }
    p.draw(ctx, pose, t, x, y, opts);
  }

  // Atmospheric pixel-art "Time Stopped" overlay: cool edge vignette + suspended time motes + RPG badge.
  function freeze(ctx, t, dur) {
    if (t < dur) return;
    var u = clamp01((t - dur) / 0.28);
    var W = DH.Stage.W, H = DH.Stage.H;
    ctx.save();
    // Subtle cool edge vignette (keeps center crisp & vivid instead of muddying the whole scene)
    ctx.fillStyle = "#0ea5e9";
    ctx.globalAlpha = 0.08 * u;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#082f49";
    ctx.globalAlpha = 0.26 * u;
    ctx.fillRect(0, 0, W, 6);
    ctx.fillRect(0, H - 6, W, 6);
    ctx.fillRect(0, 6, 6, H - 12);
    ctx.fillRect(W - 6, 6, 6, H - 12);
    ctx.globalAlpha = 0.14 * u;
    ctx.fillRect(6, 6, W - 12, 4);
    ctx.fillRect(6, H - 10, W - 12, 4);
    // Suspended frozen sparkle motes
    for (var i = 0; i < 7; i++) {
      var mx = 26 + ((i * 47) % (W - 52));
      var my = 28 + ((i * 29) % (H - 64));
      var tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + i * 1.7));
      ctx.globalAlpha = tw * u;
      ctx.fillStyle = i % 2 ? "#bae6fd" : "#ffffff";
      ctx.fillRect(mx - 1, my, 3, 1);
      ctx.fillRect(mx, my - 1, 1, 3);
    }
    // Crisp RPG pixel-framed badge in upper-left
    ctx.globalAlpha = u;
    var bx = 6, by = 6, bw = 74, bh = 16;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = "#0c1e35";
    ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    // Inner top bevel + golden corner rivets
    ctx.fillStyle = "#164e63";
    ctx.fillRect(bx + 2, by + 2, bw - 4, 1);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(bx + 1, by + 1, 1, 1);
    ctx.fillRect(bx + bw - 2, by + 1, 1, 1);
    ctx.fillRect(bx + 1, by + bh - 2, 1, 1);
    ctx.fillRect(bx + bw - 2, by + bh - 2, 1, 1);
    // Pause icon + label
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(bx + 6, by + 4, 2, 8);
    ctx.fillRect(bx + 10, by + 4, 2, 8);
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "800 9px 'Noto Sans Thai', sans-serif";
    ctx.fillText("เวลาหยุด!", bx + 16, by + 11);
    ctx.restore();
  }

  // Hand-shaded 16-bit craggy mossy pixel boulder (radius r) centred at (x, y).
  // opts: { harness: bool (adds rope wrap + iron top ring), groundY: number }
  function rock(ctx, x, y, r, opts) {
    opts = opts || {};
    var cx = Math.round(x), cy = Math.round(y), rr = Math.round(r);
    // Ground shadow directly beneath boulder (scales with height)
    if (opts.shadow !== false) {
      var gy = opts.groundY != null ? opts.groundY : GROUND;
      var h = Math.max(0, gy - (cy + rr));
      var sc = Math.max(0.35, 1 - h / 120);
      shadow(ctx, cx, gy + 1, rr * 0.95 * sc, 0.32 * sc);
    }
    // Pixel-by-pixel craggy rock silhouette with faceted lighting, cracks, moss, and dark outline
    var inside = {};
    function isRock(dx, dy) {
      var ang = Math.atan2(dy, dx);
      var bump = 1 + 0.08 * Math.sin(ang * 3 + 0.6) + 0.05 * Math.cos(ang * 5 - 0.4);
      var rad = rr * bump;
      return (dx * dx + dy * dy) <= rad * rad;
    }
    for (var dy = -rr - 2; dy <= rr + 2; dy++) {
      for (var dx = -rr - 2; dx <= rr + 2; dx++) {
        if (isRock(dx, dy)) inside[dx + "," + dy] = 1;
      }
    }
    // 1. Crisp dark stone outline
    ctx.fillStyle = "#1c1917";
    for (var oy = -rr - 3; oy <= rr + 3; oy++) {
      for (var ox = -rr - 3; ox <= rr + 3; ox++) {
        if (inside[ox + "," + oy]) continue;
        if (inside[(ox + 1) + "," + oy] || inside[(ox - 1) + "," + oy] || inside[ox + "," + (oy + 1)] || inside[ox + "," + (oy - 1)]) {
          ctx.fillRect(cx + ox, cy + oy, 1, 1);
        }
      }
    }
    // 2. Faceted 5-tone sunlit stone fill (light from upper-left)
    for (var py = -rr - 2; py <= rr + 2; py++) {
      for (var px_ = -rr - 2; px_ <= rr + 2; px_++) {
        if (!inside[px_ + "," + py]) continue;
        var nx = px_ / rr, ny = py / rr;
        var nz = Math.sqrt(Math.max(0.05, 1 - Math.min(1, nx * nx + ny * ny)));
        var lit = -0.58 * nx - 0.68 * ny + 0.45 * nz;
        // Subtle blocky stone facet noise
        var facet = (((px_ >> 1) * 7 + (py >> 1) * 13) & 3) * 0.05 - 0.07;
        var v = lit + facet;
        var col = v > 0.64 ? "#d6d3d1" : (v > 0.34 ? "#a8a29e" : (v > 0.0 ? "#78716c" : (v > -0.32 ? "#57534e" : "#3f3b38")));
        // Subtle moss patch nestled on upper-right/top-left crown
        if (py < -rr * 0.48 && px_ > -rr * 0.55 && px_ < rr * 0.25 && ((px_ + py) & 1) === 0) {
          col = py < -rr * 0.66 ? "#84cc16" : "#4d7c0f";
        }
        ctx.fillStyle = col;
        ctx.fillRect(cx + px_, cy + py, 1, 1);
      }
    }
    // 3. Hand-placed stone cracks & sunlit highlights
    ctx.fillStyle = "#292524";
    ctx.fillRect(cx - Math.round(rr * 0.35), cy + Math.round(rr * 0.1), 4, 1);
    ctx.fillRect(cx - Math.round(rr * 0.1), cy + Math.round(rr * 0.17), 3, 1);
    ctx.fillRect(cx + Math.round(rr * 0.15), cy - Math.round(rr * 0.25), 3, 1);
    ctx.fillRect(cx + Math.round(rr * 0.3), cy - Math.round(rr * 0.18), 2, 1);
    ctx.fillStyle = "#e7e5e4";
    ctx.fillRect(cx - Math.round(rr * 0.48), cy - Math.round(rr * 0.42), 3, 2);
    ctx.fillRect(cx - Math.round(rr * 0.55), cy - Math.round(rr * 0.22), 2, 1);

    // 4. Optional sleek rope harness wrap + forged iron eyelet at top when suspended
    if (opts.harness) {
      // Sleek vertical braided hemp strap gripping the boulder
      ctx.fillStyle = "#3b1f0d";
      ctx.fillRect(cx - 2, cy - rr, 4, rr * 2 + 1);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(cx - 1, cy - rr + 1, 2, rr * 2 - 1);
      ctx.fillStyle = "#f59e0b";
      for (var hy = cy - rr + 2; hy < cy + rr - 1; hy += 3) ctx.fillRect(cx - 1, hy, 1, 1);
      // Sleek horizontal belt band
      ctx.fillStyle = "#3b1f0d";
      ctx.fillRect(cx - rr + 1, cy - 1, rr * 2 - 1, 3);
      ctx.fillStyle = "#b45309";
      ctx.fillRect(cx - rr + 2, cy, rr * 2 - 3, 1);
      ctx.fillStyle = "#fbbf24";
      for (var hx = cx - rr + 3; hx < cx + rr - 3; hx += 4) ctx.fillRect(hx, cy, 2, 1);
      // Forged iron ring on top of boulder
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(cx - 3, cy - rr - 4, 7, 5);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(cx - 2, cy - rr - 3, 5, 3);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(cx - 1, cy - rr - 2, 3, 1);
    }
  }

  // Sturdy overhead rustic timber beam (connects rope anchors so nothing floats in thin air).
  function beam(ctx, x0, x1, y) {
    var bx0 = Math.round(x0), bx1 = Math.round(x1), by = Math.round(y);
    var w = bx1 - bx0;
    if (w <= 0) return;
    // Vertical support posts extending subtly upward off-screen at ends
    [bx0 + 6, bx1 - 12].forEach(function (px0) {
      ctx.fillStyle = "#291408"; ctx.fillRect(px0 - 1, 0, 8, by);
      ctx.fillStyle = "#5c3419"; ctx.fillRect(px0, 0, 6, by);
      ctx.fillStyle = "#854d27"; ctx.fillRect(px0, 0, 2, by);
      ctx.fillStyle = "#3f2210"; ctx.fillRect(px0 + 4, 0, 2, by);
    });
    // Main horizontal timber beam
    ctx.fillStyle = "#291408"; ctx.fillRect(bx0 - 1, by - 9, w + 2, 10);
    ctx.fillStyle = "#6e3f1f"; ctx.fillRect(bx0, by - 8, w, 8);
    ctx.fillStyle = "#9a5d32"; ctx.fillRect(bx0, by - 8, w, 2);
    ctx.fillStyle = "#4a2813"; ctx.fillRect(bx0, by - 2, w, 2);
    // Wood grain lines & bolts
    ctx.fillStyle = "#543018";
    for (var gx = bx0 + 8; gx < bx1 - 10; gx += 18) {
      ctx.fillRect(gx, by - 5, 9, 1);
      ctx.fillRect(gx + 5, by - 3, 7, 1);
    }
    // Iron end brackets
    [bx0, bx1 - 4].forEach(function (ex) {
      ctx.fillStyle = "#1e293b"; ctx.fillRect(ex, by - 8, 4, 8);
      ctx.fillStyle = "#94a3b8"; ctx.fillRect(ex + 1, by - 7, 2, 6);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(ex + 1, by - 7, 1, 2);
    });
  }

  // Forged iron collar & pulley/eye-bolt anchor on a beam.
  function anchor(ctx, x, y) {
    var ax = Math.round(x), ay = Math.round(y);
    // Iron collar around the timber
    ctx.fillStyle = "#0f172a"; ctx.fillRect(ax - 5, ay - 9, 10, 10);
    ctx.fillStyle = "#64748b"; ctx.fillRect(ax - 4, ay - 8, 8, 8);
    ctx.fillStyle = "#cbd5e1"; ctx.fillRect(ax - 4, ay - 8, 3, 7);
    ctx.fillStyle = "#334155"; ctx.fillRect(ax + 2, ay - 8, 2, 8);
    // Rivets
    ctx.fillStyle = "#f1f5f9"; ctx.fillRect(ax - 2, ay - 6, 1, 1); ctx.fillRect(ax + 1, ay - 6, 1, 1);
    // Hanging iron eye-ring
    ctx.fillStyle = "#0f172a"; ctx.fillRect(ax - 3, ay - 1, 6, 5);
    ctx.fillStyle = "#cbd5e1"; ctx.fillRect(ax - 2, ay, 4, 3);
    ctx.fillStyle = "#1e293b"; ctx.fillRect(ax - 1, ay + 1, 2, 1);
  }

  // Crisp RPG pixel-art banner plaque at top-center.
  function caption(ctx, text, colour) {
    ctx.save();
    ctx.font = "800 9px 'Noto Sans Thai', sans-serif";
    ctx.textAlign = "center";
    var w = Math.min(DH.Stage.W - 14, Math.ceil(ctx.measureText(text).width) + 18);
    var x = Math.round(DH.Stage.W / 2 - w / 2), y = 5, h = 16;
    var accent = colour || "#fde68a";
    // Outer dark pixel frame
    ctx.fillStyle = "rgba(10, 16, 30, 0.92)";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    // Colored accent border
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x, y, w, h);
    // Dark translucent slate fill
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    // Subtle top sheen + bright corner pips
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x + 2, y + 2, w - 4, 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = accent;
    ctx.fillRect(x + 2, y + 2, 1, 1);
    ctx.fillRect(x + w - 3, y + 2, 1, 1);
    ctx.fillRect(x + 2, y + h - 3, 1, 1);
    ctx.fillRect(x + w - 3, y + h - 3, 1, 1);
    // Outlined text
    ctx.fillStyle = "#020617";
    ctx.fillText(text, DH.Stage.W / 2, y + 12);
    ctx.fillStyle = accent;
    ctx.fillText(text, DH.Stage.W / 2, y + 11);
    ctx.restore();
  }

  function actionOf(q, id) { return (q.actions || []).filter(function (a) { return a.id === id; })[0] || null; }

  // outcome result shape shared by every template
  function result(q, id, dur, draw) {
    var a = actionOf(q, id);
    return { dur: dur, ok: !!(a && a.ok), draw: draw };
  }

  DH.StageKit = {
    GROUND: GROUND, HERO_X: HERO_X, MON_X: MON_X,
    clamp01: clamp01, phase: phase, shadow: shadow, hero: hero, mon: mon, freeze: freeze,
    rock: rock, beam: beam, anchor: anchor,
    caption: caption, actionOf: actionOf, result: result
  };
})(window);
