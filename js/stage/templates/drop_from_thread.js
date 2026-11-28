// Scene: a small slime hangs on a goo thread right above the hero; the thread snaps.
// With T gone only W is left, so it falls straight down: only a guard above the head works.
// Used by beat_s1_4 (defend).
(function (global) {
  var DH = global.DH;
  var K = DH.StageKit;

  DH.StageTemplates.drop_from_thread = {
    build: function (q, env) {
      var P = DH.StagePhys, F = DH.StageFx;
      var HX = 120, ANCHOR = [HX, 25], HANG_Y = 64, HEAD_Y = K.GROUND - 58, SNAP = 0.35;

      // Hand-crafted 16-bit gnarled overhanging oak branch & lush leafy canopy (enters cleanly from top-left)
      function treeBranch(ctx) {
        // Thick gnarled trunk edge peeking on far left
        ctx.fillStyle = "#291408"; ctx.fillRect(0, 0, 20, 44);
        ctx.fillStyle = "#5c3419"; ctx.fillRect(0, 0, 18, 42);
        ctx.fillStyle = "#854d27"; ctx.fillRect(2, 0, 5, 40);
        ctx.fillStyle = "#3f2210"; ctx.fillRect(13, 0, 5, 42);
        // Main overhanging bough curving gently from left (0, 22) out to (172, 22)
        for (var x = 14; x <= 170; x++) {
          var u = (x - 14) / 156;
          var cy = Math.round(21 + Math.sin(u * Math.PI * 1.4) * 2.5 - u * 1.5);
          var thick = Math.max(3, Math.round(9 - u * 5.5));
          ctx.fillStyle = "#291408"; ctx.fillRect(x, cy - 1, 1, thick + 2);
          ctx.fillStyle = "#6e3f1f"; ctx.fillRect(x, cy, 1, thick);
          ctx.fillStyle = "#9a5d32"; ctx.fillRect(x, cy, 1, Math.max(1, Math.floor(thick * 0.35)));
          ctx.fillStyle = "#452411"; ctx.fillRect(x, cy + thick - Math.max(1, Math.floor(thick * 0.3)), 1, Math.max(1, Math.floor(thick * 0.3)));
          if ((x % 13) === 0 && thick >= 5) {
            ctx.fillStyle = "#452411"; ctx.fillRect(x, cy + 2, 4, 1);
          }
        }
        // Small upward side twig near the tip
        F.line(ctx, [138, 20], [156, 11], "#291408", 4);
        F.line(ctx, [138, 20], [156, 11], "#6e3f1f", 2);

        // Layered pixel-art leaf canopy clusters framing the upper-left & tip of the bough
        var clusters = [
          [16, 8, 18], [42, 10, 14], [66, 9, 13], [94, 11, 11],
          [154, 12, 12], [170, 17, 10], [138, 10, 9]
        ];
        // Dark foliage silhouette
        clusters.forEach(function (c) { F.disc(ctx, c[0], c[1], c[2] + 1, "#14331d"); });
        // Deep forest shade
        clusters.forEach(function (c) { F.disc(ctx, c[0], c[1] + 1, c[2], "#245930"); });
        // Rich mid foliage
        clusters.forEach(function (c) { F.disc(ctx, c[0] - 1, c[1] - 1, Math.max(3, c[2] - 2), "#3f8f3b"); });
        // Sunlit lime leaf highlights on top-left of clusters
        clusters.forEach(function (c) { F.disc(ctx, c[0] - 3, c[1] - 3, Math.max(2, Math.round(c[2] * 0.55)), "#84cc16"); });

        // Sticky emerald goo blob clinging underneath the bough at ANCHOR
        F.disc(ctx, ANCHOR[0], ANCHOR[1], 5, "#064e3b");
        F.disc(ctx, ANCHOR[0], ANCHOR[1], 4, "#14b8a6");
        F.disc(ctx, ANCHOR[0] - 1, ANCHOR[1] - 1, 2, "#5eead4");
      }

      function scenery(ctx, t) {
        DH.Stage.bg(ctx, "slime", t);
        F.ground(ctx, K.GROUND, "slime", null);
        treeBranch(ctx);
      }

      var intro = {
        dur: 1.6,
        draw: function (ctx, t) {
          var u = Math.min(t, this.dur);
          scenery(ctx, t);
          var y = P.lerp(38, HANG_Y, P.ease("out", K.phase(u, 0, 1.0)));
          F.rope(ctx, ANCHOR, [HX, y - 16], "goo", 0);
          // Fraying warning glint on the goo thread as it begins to tear
          if (u > 1.15) {
            var jx = HX + ((Math.floor(t * 22) % 2) ? -1 : 1);
            F.px(ctx, jx - 2, 31, 5, "#064e3b");
            F.px(ctx, jx - 1, 32, 3, "#ffffff");
            F.splash(ctx, [HX, 33], (u - 1.15) / 0.5, "#5eead4");
          }
          K.mon(ctx, env, "king_slime", "idle", t, K.MON_X, K.GROUND);
          K.hero(ctx, env, HX, K.GROUND, t);
          K.mon(ctx, env, "mini_slime", "hang", t, HX, y);
          if (t < 1.2) K.caption(ctx, "🛡️ มอนบุก! ลูกสไลม์ห้อยอยู่เหนือหัวคุณพอดี", "#7dd3fc");
          K.freeze(ctx, t, this.dur);
        }
      };

      function outcome(id) {
        var guardTo = id === "guard_up" ? [HX, HEAD_Y - 10] : (id === "guard_front" ? [HX + 24, K.GROUND - 34] : null);
        var heroX = id === "step_under" ? HX + 4 : HX;
        var landY = id === "guard_up" ? HEAD_Y - 14 : HEAD_Y + 4;
        var fallDur = 0.38, hitT = SNAP + fallDur;
        return K.result(q, id, 2.4, function (ctx, t) {
          var hurt = t > hitT && id !== "guard_up";
          var shake = (hurt && t < hitT + 0.22) ? (1 - (t - hitT) / 0.22) * 2.2 : 0;
          ctx.save();
          if (shake > 0) ctx.translate(Math.round(Math.sin(t * 70) * shake), Math.round(Math.cos(t * 50) * shake * 0.7));
          scenery(ctx, t);
          K.mon(ctx, env, "king_slime", "idle", t, K.MON_X, K.GROUND);
          if (t < SNAP) F.rope(ctx, ANCHOR, [HX, HANG_Y - 16], "goo", 0);
          else {
            var retract = P.ease("out", K.phase(t, SNAP, SNAP + 0.25));
            F.rope(ctx, ANCHOR, [HX, P.lerp(36, 29, retract)], "goo", 0);
            F.splash(ctx, [HX, 33], K.phase(t, SNAP, SNAP + 0.4), "#5eead4");
          }
          var my;
          if (t < hitT) my = t < SNAP ? HANG_Y : P.fall([HX, HANG_Y], landY - HANG_Y, t - SNAP, fallDur)[1];
          K.hero(ctx, env, P.lerp(HX, heroX, K.phase(t, 0, 0.3)), K.GROUND, t, { tilt: hurt && t < hitT + 0.4 ? 8 : 0 });
          if (guardTo) F.act(ctx, "guard", env.job, [heroX, K.GROUND - 30], guardTo, t);
          if (t < hitT) {
            K.mon(ctx, env, "mini_slime", t < SNAP ? "hang" : "drop", t < SNAP ? t : t - SNAP, HX, my);
          } else if (id === "guard_up") {
            var bu = K.phase(t, hitT, hitT + 0.7);
            var bx = P.lerp(HX, HX + 64, bu), by = landY - Math.sin(Math.PI * bu) * 30 + (K.GROUND - landY) * bu * bu;
            K.mon(ctx, env, "mini_slime", "idle", t, bx, Math.min(by, K.GROUND));
            F.impact(ctx, [HX, landY - 4], K.phase(t, hitT, hitT + 0.36));
            F.splash(ctx, [HX, landY - 2], K.phase(t, hitT, hitT + 0.5), "#4ade80");
            F.pop(ctx, "รอด! กันไว้ได้", HX + 34, HEAD_Y - 22, K.phase(t, hitT, hitT + 1.3), "#86efac");
          } else {
            K.mon(ctx, env, "mini_slime", "idle", t, HX + 2, landY + 2, { scale: 1, shadow: false });
            F.impact(ctx, [HX, HEAD_Y + 2], K.phase(t, hitT, hitT + 0.4));
            F.splash(ctx, [HX, HEAD_Y + 2], K.phase(t, hitT, hitT + 0.5), "#4ade80");
            F.pop(ctx, "-❤", HX, HEAD_Y - 24, K.phase(t, hitT, hitT + 1.2), "#f87171");
          }
          ctx.restore();
          if (t > hitT) K.caption(ctx, id === "guard_up" ? "เหลือแต่ W ตกตรงลงมา กันไว้ทัน!" : (id ? "มันตกตรงลงมาตามแรง W!" : "⏰ หมดเวลา!"), id === "guard_up" ? "#86efac" : "#fca5a5");
        });
      }

      return { intro: intro, outcome: outcome };
    }
  };
})(window);
