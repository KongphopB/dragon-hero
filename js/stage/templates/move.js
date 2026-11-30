// Magic-Eye Scene template (Milestone H, T28): calm 320x180 pixel-art stage for stage-1 questions.
//
//   var clip = DH.StageTemplates.move.build(q, env);
//   clip.intro                 -> { dur, draw(ctx, t) }       calm still picture (motion trail only if moving)
//   clip.magicEye              -> { dur: 1.5, draw(ctx, t) }  dims scene, glows object, grows correct arrows one by one
//   clip.ending(kind, opts)    -> { dur, kind, ok, draw }     kind: "read" (hero strikes) | "miss" (King Slime bounces)
//   clip.outcome(kind, opts)   -> { dur, kind, ok, magicEyeDur, draw }  magicEye (1.5s) then ending (1.75s)
//
// Pure canvas, file:// safe. Works with real hero avatars (env.hero) or silhouette fallback + King/Mini Slime puppets.
(function (global) {
  var DH = global.DH = global.DH || {};
  DH.StageTemplates = DH.StageTemplates || {};

  if (DH.Stage && DH.Stage.hero && !DH.StageHero) DH.StageHero = DH.Stage.hero;

  var GROUND = 150;
  var HERO_X = 60;
  var MON_X = 248;
  var BEAM_Y = 36;

  var FORCE_COL = {
    W: "#ef4444",
    N: "#38bdf8",
    T: "#a855f7",
    U: "#c084fc",
    F: "#f97316",
    f: "#facc15"
  };
  var FORCE_LBL = {
    W: "W",
    N: "N",
    T: "T",
    U: "T₂",
    F: "F",
    f: "f"
  };

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function angDiff(a, b) {
    var d = Math.abs(Number(a) - Number(b)) % 360;
    return Math.min(d, 360 - d);
  }

  function normKind(kind) {
    if (kind === "read" || kind === "full" || kind === "partial" || kind === "correct" || kind === true) return "read";
    return "miss";
  }

  function hasForce(q, letter) {
    if (!q || !Array.isArray(q.ex)) return false;
    return q.ex.some(function (e) { return String(e[0] || "") === letter; });
  }

  // Fallback neutral hooded hero silhouette when env.hero isn't loaded yet.
  function drawSilhouette(ctx, x, y, t, stance, flip) {
    var K = DH.StageKit;
    var lift = Math.max(0, GROUND - y);
    var shScale = Math.max(0.45, 1 - lift / 80);
    K.shadow(ctx, x, GROUND + 1, 11 * shScale, 0.36 * shScale);
    var bob = stance === "idle" ? Math.round(Math.sin(t * 3.5) * 0.6) : 0;
    var bodyH = 22;
    var lean = stance === "lunge" ? 3 : (stance === "hurt" ? -4 : 0);

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (flip) ctx.scale(-1, 1);
    px(ctx, -14, -bodyH + 4, 8, bodyH - 6, "#0f172a");
    px(ctx, -13, -bodyH + 5, 6, bodyH - 8, "#334155");
    px(ctx, -6, -5, 5, 5, "#090d16");
    px(ctx, 2, -5, 5, 5, "#090d16");
    px(ctx, -9 + lean, -bodyH - 4, 18, bodyH, "#090d16");
    px(ctx, -8 + lean, -bodyH - 3, 16, bodyH - 2, "#1e293b");
    px(ctx, -7 + lean, -bodyH - 3, 3, bodyH - 4, "#475569");
    var hy = -bodyH - 16;
    px(ctx, -8 + lean, hy, 16, 13, "#090d16");
    px(ctx, -7 + lean, hy + 1, 14, 11, "#1e293b");
    px(ctx, -6 + lean, hy + 1, 11, 2, "#64748b");
    var eyeCol = stance === "hurt" ? "#f87171" : "#38bdf8";
    px(ctx, 1 + lean, hy + 5, 6, 3, "#090d16");
    px(ctx, 2 + lean, hy + 6, 2, 2, eyeCol);
    px(ctx, 5 + lean, hy + 6, 2, 2, eyeCol);
    if (stance === "lunge") {
      px(ctx, 8 + lean, -bodyH + 2, 8, 4, "#fef08a");
      px(ctx, 10 + lean, -bodyH + 3, 5, 2, "#ffffff");
    }
    ctx.restore();
  }

  function drawHero(ctx, env, x, y, t, stance, flip) {
    var K = DH.StageKit;
    if (env && env.hero && env.hero.img) {
      var tilt = stance === "hurt" ? (flip ? 18 : -18) : (stance === "lunge" ? (flip ? -8 : 8) : 0);
      K.hero(ctx, env, x, y, t, { tilt: tilt, flip: !!flip, groundY: GROUND, bob: stance === "idle" });
    } else {
      drawSilhouette(ctx, x, y, t, stance || "idle", !!flip);
    }
  }

  // Crisp pixel heater shield braced in front of the hero (for s1_flat_push_left).
  function drawBraceShield(ctx, cx, cy) {
    var rx = Math.round(cx), ry = Math.round(cy);
    px(ctx, rx - 5, ry - 9, 10, 18, "#0f172a");
    px(ctx, rx - 4, ry - 8, 8, 16, "#cbd5e1");
    px(ctx, rx - 3, ry - 7, 6, 14, "#1d4ed8");
    px(ctx, rx - 2, ry - 6, 2, 12, "#3b82f6");
    px(ctx, rx - 1, ry - 5, 2, 10, "#facc15");
    px(ctx, rx - 3, ry - 2, 6, 2, "#facc15");
  }

  // Glossy green pixel goo ball (matches goo_ball prop: drips, no face).
  function drawGooBall(ctx, cx, cy, r) {
    var FX = DH.StageFx;
    var sx = Math.round(cx), sy = Math.round(cy);
    px(ctx, sx - 3, sy + r - 1, 2, 3, "#052e16");
    px(ctx, sx, sy + r, 2, 4, "#052e16");
    FX.disc(ctx, sx, sy, r + 1, "#052e16");
    FX.disc(ctx, sx, sy, r, "#16a34a");
    FX.disc(ctx, sx - 1, sy - 1, Math.max(2, r - 2), "#4ade80");
    px(ctx, sx - 3, sy - 3, 2, 2, "#ecfdf5");
    px(ctx, sx - 2, sy + r - 1, 1, 2, "#16a34a");
    px(ctx, sx + 1, sy + r, 1, 3, "#4ade80");
  }

  // Short pixel motion trail behind a truly moving object (dirX: -1 moving left, +1 moving right).
  function drawMotionTrail(ctx, x, y, dirX, curved) {
    ctx.save();
    if (curved) {
      // Gentle parabolic arc dots trailing back toward King Slime (right)
      var pts = [[12, 2], [22, 6], [33, 13], [44, 22], [54, 32]];
      for (var i = 0; i < pts.length; i++) {
        ctx.globalAlpha = 0.72 - i * 0.12;
        var s = i < 2 ? 3 : 2;
        px(ctx, x + pts[i][0] - dirX * 0, y + pts[i][1], s, s, i % 2 ? "#bbf7d0" : "#4ade80");
      }
    } else {
      // Crisp horizontal speed streaks trailing opposite to dirX
      var behind = -dirX;
      var streaks = [[-6, 16, 13], [0, 14, 17], [6, 15, 11]];
      for (var k = 0; k < streaks.length; k++) {
        var sy = y + streaks[k][0];
        var sx0 = x + behind * streaks[k][1];
        var len = streaks[k][2];
        var leftX = behind > 0 ? sx0 : sx0 - len;
        ctx.globalAlpha = 0.65 - k * 0.1;
        px(ctx, leftX, sy, len, 2, "#e0f2fe");
        px(ctx, leftX + (behind > 0 ? 0 : len - 4), sy, 4, 2, "#ffffff");
      }
    }
    ctx.restore();
  }

  // Sturdy wooden side post anchored between beam and ground (holds horizontal ropes cleanly).
  function drawSidePost(ctx, x, topY, botY) {
    var rx = Math.round(x);
    px(ctx, rx - 4, topY, 8, botY - topY, "#291408");
    px(ctx, rx - 3, topY, 6, botY - topY, "#5c3419");
    px(ctx, rx - 3, topY, 2, botY - topY, "#854d27");
    px(ctx, rx + 1, topY, 2, botY - topY, "#3f2210");
  }

  // Draw the FBD subject: goo_ball, mini_slime puppet (or flattened slime_ko), mon_slime, or fallback block.
  function drawSubject(ctx, env, q, x, y, t, opts) {
    opts = opts || {};
    var ob = q.ob || "slime";
    if (ob === "goo_ball") {
      drawGooBall(ctx, x, opts.centerY ? y : y - 10, 8);
      return;
    }
    var K = DH.StageKit;
    if (ob === "mon_slime") {
      K.mon(ctx, env, "king_slime", "idle", opts.still ? 0 : t, x, y, { shadow: opts.shadow !== false });
      return;
    }
    if (env && env.puppets && env.puppets.mini_slime) {
      var pose = opts.hang ? "hang" : "idle";
      var pt = opts.still ? 0 : t;
      var sy = ob === "slime_ko" ? 0.65 : 1;
      ctx.save();
      if (sy !== 1) {
        ctx.translate(Math.round(x), Math.round(y));
        ctx.scale(1.15, sy);
        K.mon(ctx, env, "mini_slime", pose, pt, 0, 0, { shadow: false });
      } else {
        K.mon(ctx, env, "mini_slime", pose, pt, x, y, { shadow: opts.shadow !== false });
      }
      ctx.restore();
      return;
    }
    px(ctx, x - 9, y - 16, 18, 16, "#16a34a");
    px(ctx, x - 7, y - 14, 14, 12, "#4ade80");
  }

  // Compute rope anchor along angle deg from (ox, oy) to the top beam (y = beamY).
  function ropeAnchor(ox, oy, deg, beamY, maxLen) {
    var P = DH.StagePhys;
    var rad = deg * Math.PI / 180;
    var sinA = Math.sin(rad);
    var len = maxLen || 80;
    if (sinA > 0.15) {
      len = Math.min(126, Math.max(24, (oy - beamY) / sinA));
    }
    return P.at([ox, oy], deg, len);
  }

  // Magic-eye pulsing aura around the subject + crisp outlined vector arrow growing outward.
  function drawGlowAura(ctx, cx, cy, r, u) {
    var FX = DH.StageFx;
    var rx = Math.round(cx), ry = Math.round(cy);
    var pulse = Math.sin(u * Math.PI * 3) * 2;
    ctx.save();
    ctx.globalAlpha = 0.22 * Math.min(1, u * 4);
    FX.disc(ctx, rx, ry, Math.round(r + 8 + pulse), "#38bdf8");
    ctx.globalAlpha = 0.34 * Math.min(1, u * 4);
    FX.disc(ctx, rx, ry, Math.round(r + 3 + pulse * 0.5), "#bae6fd");
    ctx.restore();
  }

  function drawForceArrow(ctx, ox, oy, forceKey, deg, prog) {
    if (prog <= 0.02) return;
    var P = DH.StagePhys, FX = DH.StageFx;
    var col = FORCE_COL[forceKey] || "#4ade80";
    var lbl = FORCE_LBL[forceKey] || forceKey;
    var rad = deg * Math.PI / 180;
    var dx = Math.cos(rad), dy = -Math.sin(rad);
    // Keep full arrow + label comfortably inside 320x180 canvas
    var maxLen = 36;
    if (dx > 0.05) maxLen = Math.min(maxLen, (300 - ox) / dx);
    if (dx < -0.05) maxLen = Math.min(maxLen, (ox - 20) / (-dx));
    if (dy > 0.05) maxLen = Math.min(maxLen, (164 - oy) / dy);
    if (dy < -0.05) maxLen = Math.min(maxLen, (oy - 26) / (-dy));
    var len = Math.max(18, Math.min(36, maxLen)) * P.ease("out", prog);
    var tipX = ox + dx * len;
    var tipY = oy + dy * len;

    // Shaft (dark outline + colored core)
    FX.line(ctx, [ox, oy], [tipX, tipY], "#0f172a", 4);
    FX.line(ctx, [ox, oy], [tipX, tipY], col, 2);

    // Arrowhead
    var headLen = 6;
    var perpX = -dy, perpY = dx;
    var b1 = [tipX - dx * headLen + perpX * 4, tipY - dy * headLen + perpY * 4];
    var b2 = [tipX - dx * headLen - perpX * 4, tipY - dy * headLen - perpY * 4];
    FX.line(ctx, [tipX, tipY], b1, "#0f172a", 3);
    FX.line(ctx, [tipX, tipY], b2, "#0f172a", 3);
    FX.line(ctx, [tipX, tipY], b1, col, 2);
    FX.line(ctx, [tipX, tipY], b2, col, 2);
    px(ctx, tipX - 1, tipY - 1, 2, "#ffffff");

    // Outlined label near tip (only once arrow has grown past 45%)
    if (prog > 0.45) {
      var lx = Math.max(14, Math.min(306, Math.round(tipX + dx * 10 + (Math.abs(dx) < 0.2 ? 9 : 0))));
      var ly = Math.max(24, Math.min(172, Math.round(tipY + dy * 10 + 3)));
      ctx.save();
      ctx.globalAlpha = Math.min(1, (prog - 0.45) / 0.35);
      ctx.font = "800 10px 'Noto Sans Thai', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#020617";
      for (var ix = -1; ix <= 1; ix++) {
        for (var iy = -1; iy <= 1; iy++) {
          if (ix || iy) ctx.fillText(lbl, lx + ix, ly + iy);
        }
      }
      ctx.fillStyle = col;
      ctx.fillText(lbl, lx, ly);
      ctx.restore();
    }
  }

  function drawMagicEyeBadge(ctx, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    var bx = 6, by = 6, bw = 88, bh = 16;
    px(ctx, bx - 1, by - 1, bw + 2, bh + 2, "#020617");
    px(ctx, bx, by, bw, bh, "#38bdf8");
    px(ctx, bx + 1, by + 1, bw - 2, bh - 2, "#0c1e35");
    px(ctx, bx + 2, by + 2, bw - 4, 1, "#164e63");
    // Tiny glowing eye icon
    px(ctx, bx + 5, by + 7, 7, 3, "#7dd3fc");
    px(ctx, bx + 6, by + 6, 5, 5, "#bae6fd");
    px(ctx, bx + 8, by + 7, 2, 3, "#0c4a6e");
    px(ctx, bx + 8, by + 7, 1, 1, "#ffffff");
    ctx.fillStyle = "#e0f2fe";
    ctx.font = "800 9px 'Noto Sans Thai', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("ตาเวทอ่านแรง", bx + 16, by + 11);
    ctx.restore();
  }

  function drawHitBurst(ctx, at, u, small) {
    if (u <= 0 || u >= 1) return;
    var P = DH.StagePhys, FX = DH.StageFx;
    var cx = Math.round(at[0]), cy = Math.round(at[1]);
    if (!small) {
      FX.impact(ctx, [cx, cy], u);
      if (u < 0.5) {
        var len = 18 * P.ease("out", u / 0.5);
        FX.line(ctx, [cx - len, cy - len * 0.7], [cx + len, cy + len * 0.7], "#fef08a", 3);
        FX.line(ctx, [cx - len, cy - len * 0.7], [cx + len, cy + len * 0.7], "#ffffff", 1);
      }
    } else {
      ctx.save();
      ctx.globalAlpha = (1 - u) * 0.9;
      FX.disc(ctx, cx, cy, Math.round(3 + 5 * u), "#f59e0b");
      FX.disc(ctx, cx, cy, Math.round(2 + 2 * u), "#fef3c7");
      for (var i = 0; i < 4; i++) {
        var ang = i * 1.57 + 0.4;
        px(ctx, cx + Math.cos(ang) * (4 + 8 * u), cy + Math.sin(ang) * (4 + 8 * u), 2, 2, "#fcd34d");
      }
      ctx.restore();
    }
  }

  function drawHurtFlash(ctx, u) {
    if (u <= 0 || u >= 1) return;
    ctx.save();
    ctx.fillStyle = "#ef4444";
    ctx.globalAlpha = (1 - u) * 0.34;
    ctx.fillRect(0, 0, DH.Stage.W, DH.Stage.H);
    ctx.restore();
  }

  // Flatten q.ex into an ordered array of [forceKey, angleDeg].
  function expectedArrows(q) {
    if (!q || !Array.isArray(q.ex)) return [];
    var out = [];
    q.ex.forEach(function (e) {
      var k = String(e[0] || "");
      var angs = Array.isArray(e[1]) ? e[1] : [e[1]];
      angs.forEach(function (a) {
        if (isFinite(Number(a))) out.push([k, Number(a)]);
      });
    });
    return out;
  }

  // ---------------------------------------------------------------- build(q, env)
  function build(q, env) {
    q = q || {};
    env = env || {};
    var P = DH.StagePhys, FX = DH.StageFx, K = DH.StageKit;
    var moveType = (DH.Moves && DH.Moves.deriveMove(q)) || "slide";
    var biome = env.biome || "slime";
    var slick = q.sf || null;
    var ropeLook = q.rs || "goo";
    var fa = Array.isArray(q.fa) && q.fa.length ? q.fa[0] : null;
    var rp = Array.isArray(q.rp) ? q.rp : [];
    var selfMove = q.ob === "mon_slime";
    var rightwardF = fa !== null && angDiff(fa, 0) <= 60;
    var leftwardF = fa !== null && angDiff(fa, 180) <= 60;
    var hasFriction = hasForce(q, "f");
    var isStationarySlide = moveType === "slide" && !hasFriction && !slick;
    var arrows = expectedArrows(q);

    // Compute canonical subject center (cx, cy) and feet/draw anchor for each layout.
    var layout = (function () {
      if (moveType === "throw") return { cx: 150, cy: 84, drawX: 150, drawY: 84, r: 12, centerY: true, hang: false };
      if (moveType === "slide") return { cx: 150, cy: GROUND - 13, drawX: 150, drawY: GROUND, r: 14, centerY: false, hang: false };
      if (moveType === "shove") {
        if (selfMove) return { cx: 132, cy: GROUND - 24, drawX: 132, drawY: GROUND, r: 24, centerY: false, hang: false };
        if (rightwardF) return { cx: 154, cy: GROUND - 12, drawX: 154, drawY: GROUND, r: 14, centerY: false, hang: false };
        return { cx: 146, cy: GROUND - 13, drawX: 146, drawY: GROUND, r: 14, centerY: false, hang: false };
      }
      if (moveType === "drop") return { cx: 154, cy: 98, drawX: 154, drawY: 110, r: 14, centerY: false, hang: true };
      // swing (angled / 2 ropes) — y=120 aligns horizontal 0° goo strand cleanly with King Slime's side
      return { cx: 152, cy: 120, drawX: 152, drawY: 132, r: 14, centerY: false, hang: true };
    })();

    // Draw the calm still situation; if opts.subjectOnly is true, draws ONLY the glowing subject on top of the dim veil.
    function drawSituation(ctx, t, opts) {
      opts = opts || {};
      var noSubj = !!opts.omitSubject;
      var idleT = t * 0.45; // gentle calm breathing on living characters

      if (opts.subjectOnly) {
        drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, {
          centerY: layout.centerY,
          hang: layout.hang,
          shadow: false,
          still: true
        });
        return;
      }

      DH.Stage.bg(ctx, biome, idleT);
      FX.ground(ctx, GROUND, biome, moveType === "throw" || moveType === "swing" || moveType === "drop" ? null : slick);

      if (moveType === "throw") {
        drawHero(ctx, env, HERO_X, GROUND, idleT, "idle");
        K.mon(ctx, env, "king_slime", "idle", idleT, MON_X, GROUND);
        drawMotionTrail(ctx, layout.cx, layout.cy, -1, true);
        if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { centerY: true, shadow: false, still: true });
      } else if (moveType === "slide") {
        drawHero(ctx, env, HERO_X, GROUND, idleT, "idle");
        K.mon(ctx, env, "king_slime", "idle", idleT, MON_X, GROUND);
        if (!isStationarySlide) {
          // Truly sliding left (decelerating on rough ground): short motion trail behind to the right
          drawMotionTrail(ctx, layout.cx, layout.cy, -1, false);
        }
        if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { still: true });
      } else if (moveType === "shove") {
        if (selfMove) {
          // King Slime at rest on left; hero stands on right bracing shield left (180°) against King Slime
          if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { still: true });
          drawHero(ctx, env, 188, GROUND, idleT, "idle", true);
          drawBraceShield(ctx, 166, GROUND - 18);
        } else if (rightwardF) {
          // King Slime pulls subject right (0°) with goo strand; moving right -> short trail to the left
          drawHero(ctx, env, HERO_X, GROUND, idleT, "idle");
          K.mon(ctx, env, "king_slime", "idle", idleT, MON_X, GROUND);
          FX.rope(ctx, [layout.cx + 8, GROUND - 12], [MON_X - 24, GROUND - 14], ropeLook, 0);
          drawMotionTrail(ctx, layout.cx, layout.cy, 1, false);
          if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { still: true });
        } else {
          // King Slime pushes subject left (180°) with hand touching its right side on slick goo -> trail to the right
          drawHero(ctx, env, HERO_X, GROUND, idleT, "idle");
          K.mon(ctx, env, "king_slime", "idle", idleT, 206, GROUND);
          FX.rope(ctx, [layout.cx + 10, GROUND - 12], [186, GROUND - 14], ropeLook, 0);
          drawMotionTrail(ctx, layout.cx, layout.cy, -1, false);
          if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { still: true });
        }
      } else if (moveType === "drop") {
        // Single vertical goo rope from overhead beam — hanging calmly still
        K.beam(ctx, 22, 266, BEAM_Y);
        drawHero(ctx, env, HERO_X, GROUND, idleT, "idle");
        K.mon(ctx, env, "king_slime", "idle", idleT, MON_X, GROUND);
        K.anchor(ctx, layout.cx, BEAM_Y);
        FX.rope(ctx, [layout.cx, BEAM_Y], [layout.cx, layout.cy - 4], ropeLook, 0);
        if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { hang: true, shadow: false, still: true });
      } else {
        // swing: calm hanging with exact rope angles + horizontal hold if present
        K.beam(ctx, 22, 266, BEAM_Y);
        var hasRightHorizRope = rp.some(function (a) { return angDiff(a, 0) <= 25; });
        var hasLeftHorizF = leftwardF;
        if (hasRightHorizRope) drawSidePost(ctx, 222, BEAM_Y, GROUND);
        if (hasLeftHorizF) drawSidePost(ctx, 98, BEAM_Y, GROUND);
        drawHero(ctx, env, HERO_X, GROUND, idleT, "idle");
        var bossRight = (fa !== null && rightwardF) ? 228 : MON_X;
        K.mon(ctx, env, "king_slime", "idle", idleT, bossRight, GROUND);

        var attach = [layout.cx, layout.cy - 4];
        rp.forEach(function (deg) {
          if (angDiff(deg, 0) <= 25) {
            FX.rope(ctx, attach, [219, attach[1]], ropeLook, 0);
          } else if (angDiff(deg, 180) <= 25) {
            FX.rope(ctx, attach, [101, attach[1]], ropeLook, 0);
          } else {
            var anc = ropeAnchor(attach[0], attach[1], deg, BEAM_Y, 84);
            K.anchor(ctx, anc[0], BEAM_Y);
            FX.rope(ctx, anc, attach, ropeLook, 0);
          }
        });
        if (fa !== null) {
          if (rightwardF) {
            FX.rope(ctx, attach, [bossRight - 14, attach[1]], ropeLook, 0);
          } else if (leftwardF) {
            FX.rope(ctx, attach, [101, attach[1]], ropeLook, 0);
          } else {
            var fEnd = P.at(attach, fa, 48);
            FX.rope(ctx, attach, fEnd, ropeLook, 0);
          }
        }
        if (!noSubj) drawSubject(ctx, env, q, layout.drawX, layout.drawY, 0, { hang: true, shadow: false, still: true });
      }
    }

    // ---------------- 1. INTRO: calm still scene (no wind-up, no attack, no freeze brackets)
    var intro = {
      dur: 2.0,
      draw: function (ctx, t) {
        drawSituation(ctx, t);
      }
    };

    // ---------------- 2. MAGIC EYE (~1.5 s): dims scene, glows object, grows correct force arrows one by one
    var magicDur = 1.5;
    var magicEye = {
      dur: magicDur,
      draw: function (ctx, t) {
        var u = P.clamp01(t / magicDur);
        var fadeIn = P.clamp01(t / 0.22);
        // Calm situation behind
        drawSituation(ctx, t, { omitSubject: false });

        // Dim overlay with subtle arcane cyan motes
        ctx.save();
        ctx.fillStyle = "#060d1f";
        ctx.globalAlpha = 0.56 * fadeIn;
        ctx.fillRect(0, 0, DH.Stage.W, DH.Stage.H);
        for (var i = 0; i < 8; i++) {
          var mx = 22 + ((i * 41) % 276);
          var my = 26 + ((i * 23) % 116);
          var tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 7 + i * 1.9));
          ctx.globalAlpha = tw * fadeIn * 0.7;
          px(ctx, mx - 1, my, 3, 1, "#7dd3fc");
          px(ctx, mx, my - 1, 1, 3, "#e0f2fe");
        }
        ctx.restore();

        // Glowing aura + crisp subject rendered brightly above the dim veil
        drawGlowAura(ctx, layout.cx, layout.cy, layout.r, u);
        drawSituation(ctx, t, { subjectOnly: true });

        // Grow each correct force arrow one by one out of (layout.cx, layout.cy)
        var n = Math.max(1, arrows.length);
        var startT = 0.16;
        var span = 1.12;
        var step = span / n;
        for (var j = 0; j < arrows.length; j++) {
          var aStart = startT + j * step * 0.78;
          var aDur = Math.max(0.24, step * 0.85);
          var prog = P.clamp01((t - aStart) / aDur);
          drawForceArrow(ctx, layout.cx, layout.cy, arrows[j][0], arrows[j][1], prog);
        }

        // Center dot so arrow origins read crisply
        ctx.save();
        ctx.globalAlpha = fadeIn;
        FX.disc(ctx, layout.cx, layout.cy, 3, "#0f172a");
        FX.disc(ctx, layout.cx, layout.cy, 2, "#f8fafc");
        ctx.restore();

        drawMagicEyeBadge(ctx, fadeIn);
      }
    };

    // ---------------- 3. ENDING(kind, opts): "read" (hero strikes King Slime) or "miss" (King Slime bounces onto hero)
    function ending(rawKind, opts) {
      opts = opts || {};
      var kind = normKind(rawKind);
      var isRead = kind === "read";
      var acc = opts.acc != null ? Number(opts.acc) : (isRead ? 1 : 0);
      var smallStrike = isRead && acc < 0.999;
      var dur = 1.75;
      var captionText = opts.caption || (isRead ? q.win : q.lose) || "";
      var dmgNum = opts.dmg != null ? opts.dmg : null;
      var heartsLost = opts.heartsLost != null ? opts.heartsLost : (isRead ? 0 : 1);

      return {
        dur: dur,
        kind: kind,
        ok: isRead,
        draw: function (ctx, t) {
          var u = Math.min(t, dur);
          var shakeX = 0, shakeY = 0;
          if (isRead && u >= 0.46 && u < 0.82) {
            var su = 1 - (u - 0.46) / 0.36;
            shakeX = Math.round(Math.sin(u * 85) * (smallStrike ? 1.5 : 3.2) * su);
          } else if (!isRead && u >= 0.54 && u < 0.90) {
            var hu = 1 - (u - 0.54) / 0.36;
            shakeX = Math.round(Math.sin(u * 90) * 4 * hu);
            shakeY = Math.round(Math.cos(u * 75) * 2 * hu);
          }

          ctx.save();
          ctx.translate(shakeX, shakeY);
          DH.Stage.bg(ctx, biome, u);
          FX.ground(ctx, GROUND, biome, moveType === "throw" || moveType === "swing" || moveType === "drop" ? null : slick);
          if (moveType === "swing" || moveType === "drop") K.beam(ctx, 22, 266, BEAM_Y);

          var monBaseX = selfMove ? 132 : MON_X;
          var heroBaseX = selfMove ? 196 : HERO_X;
          var heroFlip = selfMove;

          var hx = heroBaseX, hy = GROUND, hStance = "idle";
          var mx = monBaseX, my = GROUND, monPose = "idle";

          if (isRead) {
            // Hero dashes straight into King Slime and strikes (smaller strike when acc < 0.999)
            var strikeX = selfMove ? (monBaseX + 34) : (monBaseX - 48);
            if (u < 0.48) {
              var du = P.clamp01(u / 0.44);
              hx = P.lerp(heroBaseX, strikeX, P.ease("out", du));
              hStance = du > 0.15 ? "lunge" : "idle";
            } else if (u < 1.02) {
              hx = strikeX;
              hStance = "lunge";
            } else {
              var ru = P.clamp01((u - 1.02) / 0.46);
              hx = P.lerp(strikeX, heroBaseX, P.ease("inOut", ru));
              hy = GROUND - Math.sin(ru * Math.PI) * 14;
            }
            var monHit = u >= 0.46 && u < 1.08;
            if (monHit) {
              monPose = "hurt";
              var kb = (smallStrike ? 5 : 10) * Math.sin(P.clamp01((u - 0.46) / 0.52) * Math.PI);
              mx = monBaseX + (selfMove ? -kb : kb);
            }
          } else {
            // King Slime bounces in an arc straight onto the hero!
            var landX = selfMove ? (heroBaseX - 18) : (heroBaseX + 18);
            if (u < 0.56) {
              var bu = P.clamp01(u / 0.54);
              mx = P.lerp(monBaseX, landX, P.ease("inOut", bu));
              my = GROUND - Math.sin(bu * Math.PI) * 52;
              monPose = bu < 0.25 ? "slam" : "idle";
            } else if (u < 0.96) {
              mx = landX;
              my = GROUND;
              monPose = "slam";
            } else {
              var rbu = P.clamp01((u - 0.96) / 0.55);
              mx = P.lerp(landX, monBaseX, P.ease("inOut", rbu));
              my = GROUND - Math.sin(rbu * Math.PI) * 26;
            }
            if (u >= 0.54) {
              var ku = P.clamp01((u - 0.54) / 0.36);
              hx = heroBaseX + (selfMove ? 24 : -22) * P.ease("out", ku);
              hStance = "hurt";
            }
          }

          // Draw monster (with white hit flash when struck)
          K.mon(ctx, env, "king_slime", monPose, isRead && u >= 0.46 ? (u - 0.46) : u, mx, my);
          if (isRead && u >= 0.46 && u < 0.68 && Math.floor(u * 30) % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = 0.42;
            FX.disc(ctx, mx, my - 22, smallStrike ? 16 : 22, "#ffffff");
            ctx.restore();
          }

          drawHero(ctx, env, hx, hy, u, hStance, heroFlip);

          // Combat effects & popups
          if (isRead) {
            if (u < 0.32) {
              // Brief cyan magic-eye dash spark behind hero
              FX.dust(ctx, [heroBaseX, GROUND], u / 0.32);
            }
            if (u >= 0.46) {
              var cU = P.clamp01((u - 0.46) / 0.62);
              drawHitBurst(ctx, [mx + (selfMove ? 8 : -10), GROUND - 26], cU, smallStrike);
              if (dmgNum != null && dmgNum > 0) {
                var dLbl = "-" + dmgNum + (smallStrike ? "" : "!");
                FX.pop(ctx, dLbl, mx, GROUND - 48, P.clamp01((u - 0.46) / 0.9), smallStrike ? "#fcd34d" : "#fde047");
              }
            }
          } else if (u >= 0.54) {
            drawHurtFlash(ctx, P.clamp01((u - 0.54) / 0.40));
            FX.splash(ctx, [hx + (selfMove ? -6 : 6), GROUND - 16], P.clamp01((u - 0.54) / 0.65), "#4ade80");
            if (heartsLost > 0) {
              FX.pop(ctx, "-" + heartsLost + " ❤️", hx, GROUND - 42, P.clamp01((u - 0.54) / 0.9), "#f87171");
            }
          }

          if (captionText && u > 0.12) {
            K.caption(ctx, captionText, isRead ? (smallStrike ? "#fde68a" : "#86efac") : "#fca5a5");
          }

          ctx.restore();
        }
      };
    }

    // ---------------- 4. OUTCOME(kind, opts): seamless magicEye (1.5 s) -> ending (1.75 s)
    function outcome(rawKind, opts) {
      var kind = normKind(rawKind);
      var endScene = ending(kind, opts);
      var totalDur = magicDur + endScene.dur;
      return {
        dur: totalDur,
        magicEyeDur: magicDur,
        kind: kind,
        ok: endScene.ok,
        draw: function (ctx, t) {
          if (t < magicDur) magicEye.draw(ctx, t);
          else endScene.draw(ctx, t - magicDur);
        }
      };
    }

    return {
      moveType: moveType,
      intro: intro,
      magicEye: magicEye,
      ending: ending,
      outcome: outcome
    };
  }

  DH.StageTemplates.move = { build: build };
})(window);
