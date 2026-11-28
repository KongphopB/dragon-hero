// Scene: a rock hangs from two ropes over the path, the monster stands under one anchor.
// Cutting a rope leaves the rock swinging around the OTHER rope's anchor (it pulls toward its own
// anchor); cutting both drops it straight down (only W left). Used by beat_s1_1 (attack).
(function (global) {
  var DH = global.DH;
  var K = DH.StageKit;

  DH.StageTemplates.hang_two_cut = {
    build: function (q, env) {
      var P = DH.StagePhys, F = DH.StageFx;
      var R0 = [150, 85], L = 75, R = 14;
      var anchors = q.rp.map(function (a) { return P.at(R0, a, L); });            // [rope 1, rope 2]
      var right = anchors[0][0] > anchors[1][0] ? 0 : 1;                           // index of the right-hand anchor
      var target = (q.sceneOpts && q.sceneOpts.target) === "left" ? 1 - right : right;
      var monX = anchors[target][0];
      var hand = [K.HERO_X + 12, K.GROUND - 30];
      var CUT_T = 0.6, OMEGA = Math.PI * 1.6, DAMP = 1.5;

      function angleFrom(a, p) { return Math.atan2(-(p[1] - a[1]), p[0] - a[0]) * 180 / Math.PI; }

      // Which ropes a choice cuts (index into q.rp): cut_left / cut_right by side, cut_both = both.
      function cutsOf(id) {
        if (id === "cut_both") return [0, 1];
        if (id === "cut_left") return [right === 0 ? 1 : 0];
        if (id === "cut_right") return [right];
        return [];
      }

      function rockAt(cuts, t) {
        if (!cuts.length || t < CUT_T) return R0;
        var tau = t - CUT_T;
        if (cuts.length === 2) {
          var p = P.fall(R0, K.GROUND - R - R0[1], tau, 0.45);
          return [p[0], Math.min(p[1], K.GROUND - R)];
        }
        var keep = cuts[0] === 0 ? 1 : 0, a = anchors[keep];
        var start = angleFrom(a, R0); if (start < 0) start += 360;
        var th = 270 + (start - 270) * Math.cos(OMEGA * tau) * Math.exp(-DAMP * tau);
        return P.at(a, th, L);
      }

      function scenery(ctx, cuts, t, rock) {
        DH.Stage.bg(ctx, "slime", t);
        F.ground(ctx, K.GROUND, "slime", null);
        // Overhead timber beam connecting the rope anchors
        var xMin = Math.min(anchors[0][0], anchors[1][0]);
        var xMax = Math.max(anchors[0][0], anchors[1][0]);
        if (Math.abs(anchors[0][1] - anchors[1][1]) <= 6) {
          K.beam(ctx, xMin - 20, xMax + 20, Math.round((anchors[0][1] + anchors[1][1]) / 2));
        } else {
          anchors.forEach(function (a) { K.beam(ctx, a[0] - 18, a[0] + 18, a[1]); });
        }
        var tie = [rock[0], rock[1] - R - 2];
        anchors.forEach(function (a, i) {
          K.anchor(ctx, a[0], a[1]);
          var ring = [a[0], a[1] + 2];
          if (cuts.indexOf(i) >= 0 && t >= CUT_T) {
            var swayStub = Math.sin((t - CUT_T) * 14) * Math.max(0, 1 - (t - CUT_T) * 1.4) * 3;
            F.rope(ctx, ring, [a[0] + swayStub, a[1] + 11], "rope", 0);
          } else {
            F.rope(ctx, ring, tie, "rope", 2);
          }
        });
        K.rock(ctx, rock[0], rock[1], R, { harness: true });
      }

      var intro = {
        dur: 1.6,
        draw: function (ctx, t) {
          var u = Math.min(t, this.dur);
          var sway = Math.sin(u * 6) * 4 * Math.max(0, 1 - u / 1.2);
          var rock = [R0[0] + sway, R0[1]];
          scenery(ctx, [], t, rock);
          K.mon(ctx, env, "king_slime", "idle", t, monX, K.GROUND);
          K.hero(ctx, env, K.HERO_X, K.GROUND, t);
          if (t < 1.2) K.caption(ctx, "⚔️ ตาคุณบุก! หินห้อยอยู่เหนือหัวราชาสไลม์");
          K.freeze(ctx, t, this.dur);
        }
      };

      function outcome(id) {
        var cuts = cutsOf(id), hit = cuts.length === 1 && cuts[0] !== target;
        var hitT = CUT_T + (Math.PI / 2) / OMEGA;
        var dropLandT = CUT_T + 0.45;
        return K.result(q, id, 2.4, function (ctx, t) {
          var rock = rockAt(cuts, t);
          // Subtle camera shake on boulder slam or ground thud
          var shake = 0;
          if (hit && t >= hitT && t < hitT + 0.25) shake = (1 - (t - hitT) / 0.25) * 2.5;
          else if (cuts.length === 2 && t >= dropLandT && t < dropLandT + 0.2) shake = (1 - (t - dropLandT) / 0.2) * 2;
          ctx.save();
          if (shake > 0) ctx.translate(Math.round(Math.sin(t * 70) * shake), Math.round(Math.cos(t * 55) * shake * 0.7));
          scenery(ctx, cuts, t, rock);
          var pose = hit && t >= hitT ? (t < hitT + 0.55 ? "hurt" : "idle") : "idle";
          K.mon(ctx, env, "king_slime", pose, pose === "hurt" ? t - hitT : t, monX, K.GROUND);
          K.hero(ctx, env, K.HERO_X, K.GROUND, t, { tilt: id ? 0 : Math.sin(t * 30) * 3 });
          cuts.forEach(function (c, k) {
            var a = anchors[c], mid = [(a[0] + R0[0]) / 2, (a[1] + R0[1] - R) / 2];
            F.act(ctx, "cut", env.job, hand, mid, K.phase(t, k * 0.25, CUT_T));
            F.impact(ctx, mid, K.phase(t, CUT_T, CUT_T + 0.25));
          });
          if (cuts.length === 2 && t >= dropLandT) {
            F.dust(ctx, [R0[0] - 8, K.GROUND], K.phase(t, dropLandT, dropLandT + 0.55));
            F.dust(ctx, [R0[0] + 18, K.GROUND], K.phase(t, dropLandT, dropLandT + 0.55));
          }
          if (hit) {
            F.impact(ctx, [monX, K.GROUND - 34], K.phase(t, hitT, hitT + 0.42));
            F.splash(ctx, [monX, K.GROUND - 30], K.phase(t, hitT, hitT + 0.6), "#38bdf8");
            if (t > hitT) F.pop(ctx, "💥 โดนเต็มๆ!", monX, K.GROUND - 56, K.phase(t, hitT, hitT + 1.25), "#fde047");
          }
          ctx.restore();
          if (hit) {
            K.caption(ctx, "เชือกที่เหลือดึงหินเข้าหาหมุดของมัน", "#86efac");
          } else if (!id) {
            K.caption(ctx, "⏰ หมดเวลา! ลังเลจนพลาดจังหวะ", "#fca5a5");
          } else if (t > CUT_T + 0.5) {
            K.caption(ctx, cuts.length === 2 ? "พลาด! ไม่มีแรงตึง หินตกดิ่งลงตรงๆ" : "พลาด! หินแกว่งไปอีกทาง", "#fca5a5");
          }
        });
      }

      return { intro: intro, outcome: outcome };
    }
  };
})(window);
