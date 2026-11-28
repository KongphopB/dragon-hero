// Scene: meeting the monster (intro), the monster falls ("defeat") or runs off ("escape").
// Used by the lab's ENCOUNTER / MON_DEFEAT / MON_ESCAPE screens.
(function (global) {
  var DH = global.DH;
  var K = DH.StageKit;

  DH.StageTemplates.arena = {
    build: function (q, env) {
      var P = DH.StagePhys, F = DH.StageFx;
      function scenery(ctx, t) { DH.Stage.bg(ctx, "slime", t); F.ground(ctx, K.GROUND, "slime", null); }

      var intro = {
        dur: 1.5,
        draw: function (ctx, t) {
          scenery(ctx, t);
          var u = K.phase(t, 0, 1.15);
          var x = P.lerp(DH.Stage.W + 40, K.MON_X, P.ease("out", u));
          // Playful royal slime hops on entrance
          var hop = u < 1 ? Math.abs(Math.sin(u * Math.PI * 2)) * 12 : 0;
          K.mon(ctx, env, "king_slime", "idle", t, x, K.GROUND - hop);
          if (u > 0.92 && u < 1.35) F.dust(ctx, [K.MON_X + 12, K.GROUND], K.phase(t, 1.05, 1.45));
          K.hero(ctx, env, K.HERO_X, K.GROUND, t);
        }
      };

      function outcome(id) {
        if (id === "escape") {
          return { ok: false, dur: 1.2, draw: function (ctx, t) {
            scenery(ctx, t);
            var u = P.ease("in", K.phase(t, 0.2, 1.1));
            var mx = P.lerp(K.MON_X, DH.Stage.W + 50, u);
            var hop = Math.abs(Math.sin(u * Math.PI * 3)) * 10;
            K.mon(ctx, env, "king_slime", "idle", t, mx, K.GROUND - hop, { flip: true });
            if (t > 0.2 && t < 1.0) F.dust(ctx, [mx - 18, K.GROUND], (t * 3) % 1);
            K.hero(ctx, env, K.HERO_X, K.GROUND, t);
          } };
        }
        return { ok: true, dur: 1.6, draw: function (ctx, t) {
          var shake = t < 0.25 ? (1 - t / 0.25) * 2.5 : 0;
          ctx.save();
          if (shake > 0) ctx.translate(Math.round(Math.sin(t * 75) * shake), Math.round(Math.cos(t * 55) * shake * 0.7));
          scenery(ctx, t);
          K.mon(ctx, env, "king_slime", t < 0.45 ? "hurt" : "fall", t < 0.45 ? t : t - 0.45, K.MON_X, K.GROUND);
          K.hero(ctx, env, K.HERO_X, K.GROUND, t);
          F.impact(ctx, [K.MON_X, K.GROUND - 28], K.phase(t, 0, 0.42));
          F.splash(ctx, [K.MON_X, K.GROUND - 24], K.phase(t, 0.05, 0.65), "#38bdf8");
          ctx.restore();
        } };
      }

      return { intro: intro, outcome: outcome };
    }
  };
})(window);
