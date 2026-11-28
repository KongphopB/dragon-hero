// Scene: the monster shoots a goo thread at the hero and hauls; the hero stands on slick goo
// (no friction), so nothing resists the pull except cutting the thread. Used by beat_s1_2 (defend).
(function (global) {
  var DH = global.DH;
  var K = DH.StageKit;

  DH.StageTemplates.pulled_on_slick = {
    build: function (q, env) {
      var P = DH.StagePhys, F = DH.StageFx;
      var slick = q.sf || "goo";
      var handM = [K.MON_X - 34, K.GROUND - 20];
      var X0 = K.HERO_X + 10, X1 = X0 + 12, HIT_X = K.MON_X - 42;

      function waist(x, y) { return [x + 6, (y == null ? K.GROUND : y) - 25]; }

      function scenery(ctx, t) {
        DH.Stage.bg(ctx, "slime", t);
        F.ground(ctx, K.GROUND, "slime", slick);
      }

      // Sticky emerald-cyan goo wrap clinging around the hero's waist when latched
      function gooWrap(ctx, w) {
        var wx = Math.round(w[0] - 6), wy = Math.round(w[1]);
        ctx.fillStyle = "#064e3b"; ctx.fillRect(wx - 7, wy - 3, 15, 6);
        ctx.fillStyle = "#14b8a6"; ctx.fillRect(wx - 6, wy - 2, 13, 4);
        ctx.fillStyle = "#2dd4bf"; ctx.fillRect(wx - 6, wy - 2, 13, 2);
        ctx.fillStyle = "#ccfbf1"; ctx.fillRect(wx - 4, wy - 2, 5, 1);
        // Small dripping goo glob at the knot
        ctx.fillStyle = "#064e3b"; ctx.fillRect(wx + 4, wy + 2, 4, 4);
        ctx.fillStyle = "#2dd4bf"; ctx.fillRect(wx + 5, wy + 2, 2, 3);
      }

      var intro = {
        dur: 1.8,
        draw: function (ctx, t) {
          var u = Math.min(t, this.dur);
          scenery(ctx, t);
          var pulling = u >= 0.8;
          K.mon(ctx, env, "king_slime", pulling ? "pull" : "shoot_thread", pulling ? t - 0.8 : t, K.MON_X, K.GROUND);
          var hx = P.lerp(X0, X1, P.ease("in", K.phase(u, 0.8, 1.8)));
          var w = waist(hx);
          var reach = K.phase(u, 0.4, 0.75);
          K.hero(ctx, env, hx, K.GROUND, t);
          if (reach > 0) {
            var tip = [P.lerp(handM[0], w[0], reach), P.lerp(handM[1], w[1], reach)];
            F.rope(ctx, handM, tip, "goo", pulling ? 0 : 3 * (1 - reach));
            if (reach >= 0.98) gooWrap(ctx, w);
            else F.disc(ctx, tip[0], tip[1], 3, "#2dd4bf");
          }
          if (u >= 0.74 && u < 1.15) F.splash(ctx, w, K.phase(u, 0.74, 1.15), "#2dd4bf");
          if (t < 1.2) K.caption(ctx, "🛡️ มอนบุก! ราชาสไลม์ยิงเส้นเมือกพันตัวคุณ", "#7dd3fc");
          K.freeze(ctx, t, this.dur);
        }
      };

      function outcome(id) {
        var ok = id === "cut_thread";
        return K.result(q, id, 2.4, function (ctx, t) {
          var hitT = 1.1;
          var shake = (!ok && t >= hitT && t < hitT + 0.24) ? (1 - (t - hitT) / 0.24) * 2.5 : 0;
          ctx.save();
          if (shake > 0) ctx.translate(Math.round(Math.sin(t * 70) * shake), Math.round(Math.cos(t * 50) * shake * 0.7));
          scenery(ctx, t);
          if (ok) {
            var snap = 0.5;
            var hx = X1 - 3 * P.ease("out", K.phase(t, snap, 0.9));
            var hurt = t >= snap && t < snap + 0.55;
            K.mon(ctx, env, "king_slime", hurt ? "hurt" : (t < snap ? "pull" : "idle"), hurt ? t - snap : t, K.MON_X, K.GROUND);
            K.hero(ctx, env, hx, K.GROUND, t);
            var mid0 = [(handM[0] + waist(X1)[0]) / 2, (handM[1] + waist(X1)[1]) / 2];
            if (t < snap) {
              F.rope(ctx, handM, waist(X1), "goo", 0);
              gooWrap(ctx, waist(X1));
            } else {
              var r = P.ease("out", K.phase(t, snap, snap + 0.36));
              F.rope(ctx, handM, [P.lerp(mid0[0], handM[0], r), P.lerp(mid0[1], handM[1], r)], "goo", 4 * r);
              F.rope(ctx, waist(hx), [P.lerp(mid0[0], waist(hx)[0], r), P.lerp(mid0[1], waist(hx)[1], r)], "goo", 4 * r);
              F.splash(ctx, mid0, K.phase(t, snap, snap + 0.55), "#2dd4bf");
              F.impact(ctx, mid0, K.phase(t, snap, snap + 0.3));
            }
            F.act(ctx, "cut", env.job, [X1 + 12, K.GROUND - 30], mid0, K.phase(t, 0, snap));
            if (t > snap) F.pop(ctx, "รอด! แรง F หายไป", X1 + 36, K.GROUND - 60, K.phase(t, snap, snap + 1.4), "#86efac");
            ctx.restore();
            if (t > 0.85) K.caption(ctx, "ตัดเส้นเมือกแล้ว ไม่มีแรงดึง F อีก", "#86efac");
            return;
          }
          // brace / jump / time out: dragged across the slick ground into the slime
          var slideU = P.ease("in", K.phase(t, 0.2, hitT));
          var hx2 = P.lerp(X1, HIT_X, slideU);
          var jump = id === "jump" ? Math.sin(Math.PI * K.phase(t, 0.1, hitT)) * 28 : 0;
          K.mon(ctx, env, "king_slime", t >= 0.9 ? "slam" : "pull", t >= 0.9 ? t - 0.9 : t, K.MON_X, K.GROUND);
          K.hero(ctx, env, hx2, K.GROUND - jump, t, { tilt: id === "brace" ? -12 : (t > hitT ? 18 : 0) });
          if (t < hitT) {
            var w2 = waist(hx2, K.GROUND - jump);
            F.rope(ctx, handM, w2, "goo", 0);
            gooWrap(ctx, w2);
          }
          if (id === "brace" && t < hitT) F.splash(ctx, [hx2 - 6, K.GROUND], (t * 2.5) % 1, "#2dd4bf");
          F.impact(ctx, [HIT_X + 10, K.GROUND - 28], K.phase(t, hitT, hitT + 0.4));
          F.splash(ctx, [HIT_X + 12, K.GROUND - 24], K.phase(t, hitT, hitT + 0.55), "#38bdf8");
          if (t > hitT) F.pop(ctx, "-❤", HIT_X, K.GROUND - 64, K.phase(t, hitT, hitT + 1.2), "#f87171");
          ctx.restore();
          K.caption(ctx, !id ? "⏰ หมดเวลา! ถูกลากไปบนพื้นลื่น" : (id === "jump" ? "ลอยตัวแล้ว F ก็ยังดึงอยู่!" : "พื้นลื่นไม่มี f มาต้าน ถูกลากไปเลย!"), "#fca5a5");
        });
      }

      return { intro: intro, outcome: outcome };
    }
  };
})(window);
