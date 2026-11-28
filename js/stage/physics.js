// Motion helpers for the battle stage (pure, no DOM). Angles use the FBD board convention:
// 0° = right, 90° = up. Canvas y grows downward, so "up" subtracts from y.
(function (global) {
  var DH = global.DH = global.DH || {};

  function clamp01(u) { return u < 0 ? 0 : (u > 1 ? 1 : u); }

  function ease(name, u) {
    u = clamp01(u);
    switch (name) {
      case "in": return u * u;
      case "out": return 1 - (1 - u) * (1 - u);
      case "inOut": return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
      case "back": { var c = 1.70158, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; }
      default: return u;
    }
  }

  function at(origin, deg, dist) {
    var r = deg * Math.PI / 180;
    return [origin[0] + dist * Math.cos(r), origin[1] - dist * Math.sin(r)];
  }

  // A point on a circle around `anchor`, its angle eased from startDeg to endDeg over dur.
  function swing(anchor, len, startDeg, endDeg, t, dur) {
    var u = ease("inOut", dur > 0 ? t / dur : 1);
    return at(anchor, startDeg + (endDeg - startDeg) * u, len);
  }

  function slide(origin, dirDeg, dist, t, dur, easeName) {
    return at(origin, dirDeg, dist * ease(easeName || "in", dur > 0 ? t / dur : 1));
  }

  // Free fall: distance grows with t².
  function fall(origin, dy, t, dur) {
    var u = clamp01(dur > 0 ? t / dur : 1);
    return [origin[0], origin[1] + dy * u * u];
  }

  function lerp(a, b, u) { return a + (b - a) * u; }

  DH.StagePhys = { ease: ease, at: at, swing: swing, slide: slide, fall: fall, lerp: lerp, clamp01: clamp01 };
})(window);
