// Puppets: a monster is a few pixel parts joined at pivots; a pose is a list of keyframes per part.
// Editing a move = editing numbers in js/data/monsters/<name>.js, no redrawing.
//
// def = {
//   parts: { name: { src: key in DH.MONSTER_PARTS, pivot: [px, py] (pixel in the part image it turns around),
//                    parent: partName | null, at: [x, y] (pivot position from the parent's pivot; root: from the feet point),
//                    z: draw order } },
//   poses: { name: { dur: seconds, loop: bool, keys: { partName: [[t, rot°, dx, dy, sx, sy], ...] } } }
// }
(function (global) {
  var DH = global.DH = global.DH || {};
  var ID = { rot: 0, dx: 0, dy: 0, sx: 1, sy: 1 };

  function easeInOut(u) { return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); }

  function key(k) { return { rot: k[1] || 0, dx: k[2] || 0, dy: k[3] || 0, sx: k[4] == null ? 1 : k[4], sy: k[5] == null ? 1 : k[5] }; }

  // Value of one part's track at time t (eased between keys, clamped at both ends).
  function sample(track, t) {
    if (!track || !track.length) return ID;
    if (t <= track[0][0]) return key(track[0]);
    var last = track[track.length - 1];
    if (t >= last[0]) return key(last);
    for (var i = 0; i < track.length - 1; i++) {
      var a = track[i], b = track[i + 1];
      if (t >= a[0] && t <= b[0]) {
        var u = easeInOut((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
        var ka = key(a), kb = key(b);
        return {
          rot: ka.rot + (kb.rot - ka.rot) * u, dx: ka.dx + (kb.dx - ka.dx) * u, dy: ka.dy + (kb.dy - ka.dy) * u,
          sx: ka.sx + (kb.sx - ka.sx) * u, sy: ka.sy + (kb.sy - ka.sy) * u
        };
      }
    }
    return key(last);
  }

  // 2D affine [a, b, c, d, e, f] (same order as canvas setTransform).
  function mul(m, n) {
    return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  }
  function local(at, v) {
    var r = v.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [c * v.sx, s * v.sx, -s * v.sy, c * v.sy, at[0] + v.dx, at[1] + v.dy];
  }

  function poseTime(pose, t) {
    if (!pose) return 0;
    return pose.loop ? (t % pose.dur + pose.dur) % pose.dur : Math.min(Math.max(t, 0), pose.dur);
  }

  function create(def, images) {
    var names = Object.keys(def.parts);
    var order = names.slice().sort(function (a, b) { return (def.parts[a].z || 0) - (def.parts[b].z || 0); });
    return {
      def: def,
      pose: function (name) { return def.poses[name]; },
      // Draw the puppet with its feet at (x, y). opts: { flip, scale, alpha }
      draw: function (ctx, poseName, t, x, y, opts) {
        opts = opts || {};
        var pose = def.poses[poseName] || def.poses.idle;
        var pt = poseTime(pose, t), mats = {};
        function matOf(n) {
          if (mats[n]) return mats[n];
          var p = def.parts[n];
          var v = sample(pose && pose.keys[n], pt);
          var m = local(p.at || [0, 0], v);
          mats[n] = p.parent ? mul(matOf(p.parent), m) : m;
          return mats[n];
        }
        var sc = opts.scale || 1;
        var base = [opts.flip ? -sc : sc, 0, 0, sc, x, y];
        ctx.save();
        if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
        order.forEach(function (n) {
          var img = images[n];
          if (!img) return;
          var m = mul(base, matOf(n)), p = def.parts[n];
          ctx.save();
          ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
          ctx.drawImage(img, -p.pivot[0], -p.pivot[1]);
          ctx.restore();
        });
        ctx.restore();
      }
    };
  }

  // Load the part images (data URLs in DH.MONSTER_PARTS), then hand back a drawable puppet.
  function load(def) {
    var images = {};
    return Promise.all(Object.keys(def.parts).map(function (n) {
      return new Promise(function (resolve) {
        var src = DH.MONSTER_PARTS && DH.MONSTER_PARTS[def.parts[n].src];
        if (!src) return resolve();
        var img = new Image();
        img.onload = function () { images[n] = img; resolve(); };
        img.onerror = function () { resolve(); };
        img.src = src;
      });
    })).then(function () { return create(def, images); });
  }

  DH.Puppet = { sample: sample, load: load, poseTime: poseTime };
})(window);
