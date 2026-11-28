// Scene: the monster sits at the edge of a spike pit; the hero pushes but static friction holds it.
// Only making the ground slick (no friction) lets the same push slide it in; pressing down adds N
// (more friction). Used by beat_s1_3 (attack).
(function (global) {
  var DH = global.DH;
  var K = DH.StageKit;

  DH.StageTemplates.push_block = {
    build: function (q, env) {
      var P = DH.StagePhys, F = DH.StageFx;
      var PIT = [14, 76], MON = 108, HERO = 154;

      // Detailed pixel-art carved chasm with stone-lined walls and gleaming steel spikes
      function pit(ctx) {
        var x0 = PIT[0], x1 = PIT[1], w = x1 - x0, y = K.GROUND;
        // Deep chasm backdrop gradient
        ctx.fillStyle = "#1c1412"; ctx.fillRect(x0, y, w, 30);
        ctx.fillStyle = "#120c0b"; ctx.fillRect(x0 + 3, y + 6, w - 6, 24);
        ctx.fillStyle = "#090606"; ctx.fillRect(x0 + 5, y + 14, w - 10, 16);
        // Timber/stone retaining walls along both edges of the pit
        [x0, x1 - 4].forEach(function (wx, side) {
          ctx.fillStyle = "#291a12"; ctx.fillRect(wx, y, 4, 30);
          ctx.fillStyle = "#5c3b24"; ctx.fillRect(wx + (side ? 1 : 0), y + 2, 3, 28);
          ctx.fillStyle = "#855836"; ctx.fillRect(wx + (side ? 1 : 0), y + 2, 1, 28);
          // Crumbling grass edge lip overhanging the chasm
          ctx.fillStyle = "#183d1f"; ctx.fillRect(wx - (side ? 1 : 0), y - 1, 5, 4);
          ctx.fillStyle = "#47a83c"; ctx.fillRect(wx - (side ? 0 : 1), y, 4, 2);
          ctx.fillStyle = "#9be34e"; ctx.fillRect(wx - (side ? 0 : 1), y, 3, 1);
        });
        // Row of sharp outlined metallic pixel spikes (sunlit steel bevel + dark shadow face)
        for (var sx = x0 + 6; sx < x1 - 9; sx += 9) {
          var baseY = y + 27, h = 15;
          for (var row = 0; row < h; row++) {
            var half = Math.max(0, Math.round((row / h) * 3.5));
            var sy = baseY - h + row;
            // Dark outline
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(sx + 3 - half - 1, sy, half * 2 + 3, 1);
            // Lit left metallic bevel
            ctx.fillStyle = row < 4 ? "#f8fafc" : "#cbd5e1";
            ctx.fillRect(sx + 3 - half, sy, Math.max(1, half + 1), 1);
            // Shaded right steel face
            if (half > 0) {
              ctx.fillStyle = "#475569";
              ctx.fillRect(sx + 4, sy, half, 1);
            }
          }
          // Razor-bright tip glint
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(sx + 3, baseY - h, 1, 2);
        }
      }

      // Glossy organic puddle of poured goo spreading beneath King Slime (clamped cleanly to pit rim)
      function gooPuddle(ctx, gooU) {
        if (gooU <= 0) return;
        var span = Math.round(66 * gooU);
        var x0 = Math.max(PIT[1], Math.round(MON - span * 0.56));
        var x1 = Math.round(MON + span * 0.50);
        var w = x1 - x0, y = K.GROUND;
        if (w <= 0) return;
        ctx.fillStyle = "#064e3b"; ctx.fillRect(x0 - 1, y - 2, w + 2, 6);
        ctx.fillStyle = "#14b8a6"; ctx.fillRect(x0, y - 1, w, 4);
        ctx.fillStyle = "#2dd4bf"; ctx.fillRect(x0 + 1, y - 1, Math.max(0, w - 2), 2);
        ctx.fillStyle = "#ccfbf1";
        for (var gx = x0 + 4; gx < x1 - 5; gx += 12) ctx.fillRect(gx, y - 1, 4, 1);
        // Viscous drips hanging slightly over the turf edge & pit lip
        for (var dx = x0 + 4; dx < x1 - 4; dx += 13) {
          var dl = 3 + (dx % 4);
          ctx.fillStyle = "#064e3b"; ctx.fillRect(dx - 1, y + 3, 4, dl);
          ctx.fillStyle = "#14b8a6"; ctx.fillRect(dx, y + 2, 2, dl);
        }
        if (x0 <= PIT[1] + 2) {
          ctx.fillStyle = "#064e3b"; ctx.fillRect(PIT[1] - 2, y + 2, 4, 9);
          ctx.fillStyle = "#2dd4bf"; ctx.fillRect(PIT[1] - 1, y + 2, 2, 8);
        }
      }

      function scenery(ctx, gooU, t) {
        DH.Stage.bg(ctx, "slime", t);
        F.ground(ctx, K.GROUND, "slime", null, 0, PIT[0]);
        F.ground(ctx, K.GROUND, "slime", null, PIT[1], DH.Stage.W);
        pit(ctx);
        gooPuddle(ctx, gooU);
      }

      // Hero flipped left to face King Slime while pushing!
      function pusher(ctx, t, x) {
        K.hero(ctx, env, x, K.GROUND, t, { tilt: -10, flip: true });
        F.dust(ctx, [x + 12, K.GROUND], (t * 2.2) % 1);
      }

      var intro = {
        dur: 1.6,
        draw: function (ctx, t) {
          var u = Math.min(t, this.dur);
          scenery(ctx, 0, t);
          K.mon(ctx, env, "king_slime", "idle", t, MON, K.GROUND, { flip: true });
          var hx = P.lerp(202, HERO, P.ease("out", K.phase(u, 0, 0.8)));
          if (u < 0.8) K.hero(ctx, env, hx, K.GROUND, t, { flip: true }); else pusher(ctx, t, HERO);
          if (t < 1.2) K.caption(ctx, "⚔️ ตาคุณบุก! ผลักราชาสไลม์ลงบ่อหนาม");
          else if (u >= 0.8) F.pop(ctx, "ไม่ขยับ…", MON, K.GROUND - 54, 0.2, "#f1f5f9");
          K.freeze(ctx, t, this.dur);
        }
      };

      function outcome(id) {
        return K.result(q, id, 2.4, function (ctx, t) {
          if (id === "slick_push") {
            var dropHit = 1.3;
            var shake = (t >= dropHit && t < dropHit + 0.25) ? (1 - (t - dropHit) / 0.25) * 2.5 : 0;
            ctx.save();
            if (shake > 0) ctx.translate(Math.round(Math.sin(t * 70) * shake), Math.round(Math.cos(t * 50) * shake * 0.7));
            var gooU = P.ease("out", K.phase(t, 0.08, 0.55));
            scenery(ctx, gooU, t);
            var su = P.ease("in", K.phase(t, 0.6, 1.2));
            var mx = P.lerp(MON, (PIT[0] + PIT[1]) / 2, su);
            var drop = K.phase(t, 1.02, 1.32) * 22;
            var falling = t > 1.02;
            K.mon(ctx, env, "king_slime", falling ? "fall" : "idle", falling ? t - 1.02 : t, mx, K.GROUND + drop, { flip: true, shadow: !falling });
            if (t < 0.55) {
              K.hero(ctx, env, HERO, K.GROUND, t, { flip: true });
              // Pouring goo stream + droplets splashing onto the ground under King Slime
              var pu = K.phase(t, 0.04, 0.45);
              if (pu > 0 && pu < 1) {
                F.rope(ctx, [HERO - 12, K.GROUND - 28], [P.lerp(HERO - 12, MON + 14, pu), P.lerp(K.GROUND - 28, K.GROUND - 1, pu * pu)], "goo", -3);
              }
              F.splash(ctx, [MON + 16, K.GROUND - 2], K.phase(t, 0.12, 0.58), "#2dd4bf");
            } else {
              pusher(ctx, t, P.lerp(HERO, HERO - 40, su));
            }
            F.impact(ctx, [mx, K.GROUND + 8], K.phase(t, dropHit, dropHit + 0.42));
            F.splash(ctx, [mx, K.GROUND + 4], K.phase(t, dropHit, dropHit + 0.6), "#38bdf8");
            if (t > dropHit) F.pop(ctx, "💥 ลงบ่อหนาม!", mx + 10, K.GROUND - 40, K.phase(t, dropHit, 2.3), "#fde047");
            ctx.restore();
            K.caption(ctx, t < 0.55 ? "ราดเมือกใต้ตัวมัน…" : "ไม่มี f มาต้าน แรง F ดันมันไถลลงบ่อ!", "#86efac");
            return;
          }
          scenery(ctx, 0, t);
          if (id === "press_down") {
            var arc = Math.sin(Math.PI * K.phase(t, 0.1, 1.3)) * 44;
            var hx = P.lerp(HERO, MON + 4, Math.min(1, K.phase(t, 0.1, 0.7))) + P.lerp(0, HERO - MON - 4, K.phase(t, 0.9, 1.3));
            var squash = t > 0.6 && t < 1.0;
            K.mon(ctx, env, "king_slime", squash ? "hurt" : "idle", squash ? t - 0.6 : t, MON, K.GROUND, { flip: true });
            K.hero(ctx, env, hx, K.GROUND - arc, t, { flip: true });
            if (squash) F.dust(ctx, [MON - 12, K.GROUND], K.phase(t, 0.6, 1.0));
            K.caption(ctx, "กดลงทำให้ N มากขึ้น f ยิ่งมาก มันไม่ขยับ!", "#fca5a5");
            return;
          }
          K.mon(ctx, env, "king_slime", "idle", t, MON, K.GROUND, { flip: true });
          if (id === "push_same") pusher(ctx, t, HERO + Math.sin(t * 40) * 1);
          else K.hero(ctx, env, HERO + 6, K.GROUND, t, { flip: true });
          F.pop(ctx, id ? "ไม่ขยับ!" : "…", MON, K.GROUND - 54, K.phase(t, 0.3, 1.5), "#f1f5f9");
          K.caption(ctx, id ? "แรงเสียดทานสถิตต้าน F ได้พอดี" : "⏰ หมดเวลา!", "#fca5a5");
        });
      }

      return { intro: intro, outcome: outcome };
    }
  };
})(window);
