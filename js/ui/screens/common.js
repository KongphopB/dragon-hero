// Building blocks shared by several scenes: top HUD strip, monster rig, monster HP panel, dash maths.
// Scenes reach them as DH.Screens.kit.<name>.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  K.bgFilterStyle = function (m) {
    if (!m || !m.isBoss) return "";
    if (m.phase === 2) return "filter:sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
    if (m.phase === 3) return "filter:brightness(0.62) contrast(1.15) saturate(1.25)";
    return "";
  };

  var HANG_RING_Y = {
    lift_cage: 11, lantern: 11, fort_gate: 11,
    bell: 12, egg_basket: 12, cage_wood: 12,
    shop_sign: 14, slime_swing: 15, sack: 21,
    fruit_crate: 22, veg_crate: 22, spiked_ball: 27
  };
  var TWIN_RING_OB = { shop_sign: true, fort_gate: true };
  var HANG_LOOK = {
    rope:  { out: "#291506", core: "#d97706", hi: "#fde68a", dash: "5 5" },
    vine:  { out: "#052e16", core: "#16a34a", hi: "#4ade80", dash: "6 7" },
    chain: { out: "#0f172a", core: "#94a3b8", hi: "#e2e8f0", dash: "8 4", inner: "#1e293b" },
    goo:   { out: "#134e4a", core: "#2dd4bf", hi: "#ccfbf1", dash: "4 8" }
  };

  function hangLineSvg(x1, y1, x2, y2, style, leaves) {
    var lk = HANG_LOOK[style] || HANG_LOOK.rope;
    var cap = style === "chain" ? "round" : "butt";
    var line = function (w, col, dash) {
      return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
        '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="' + cap + '"' +
        (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    };
    var out = style === "chain"
      ? line(7.5, lk.out, "8 4") + line(4.6, lk.core, "8 4") + line(2.0, lk.inner, "4 8") + line(1.4, lk.hi, "3 9")
      : line(6.8, lk.out) + line(4.0, lk.core) + line(2.0, lk.hi, lk.dash);
    if (style === "vine" && leaves) {
      var dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      var ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
      [34, 78, 126, 178].forEach(function (dist, i) {
        if (dist >= d) return;
        var s = i % 2 ? 1 : -1;
        var lx = x1 + ux * dist + nx * s * 4.8;
        var ly = y1 + uy * dist + ny * s * 4.8;
        var ang = Math.atan2(uy, ux) * 180 / Math.PI + s * 45;
        out += '<ellipse cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" rx="4.2" ry="2.2" transform="rotate(' +
          ang.toFixed(0) + ' ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')" fill="#22c55e" stroke="#052e16" stroke-width="1.3"/>';
      });
    }
    return out;
  }

  function hangArcSvg(dPath, style) {
    var lk = HANG_LOOK[style] || HANG_LOOK.rope;
    var p = function (w, col, dash) {
      return '<path d="' + dPath + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"' +
        (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    };
    return style === "chain"
      ? p(7.5, lk.out, "8 4") + p(4.6, lk.core, "8 4") + p(2.0, lk.inner, "4 8")
      : p(6.8, lk.out) + p(4.0, lk.core) + p(2.0, lk.hi, lk.dash);
  }

  function hangSvgHtml(m, h, rs) {
    var ringY = HANG_RING_Y[m.ob] || 14;
    var twin = !!TWIN_RING_OB[m.ob];
    var out = "";
    if (h.pulley) {
      var py = -44, px = 59, pr = 11;
      if (twin) {
        out += hangLineSvg(27, ringY, 48, -12, rs, false) + hangLineSvg(69, ringY, 48, -12, rs, false);
        out += '<circle cx="48" cy="-12" r="3.6" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>';
      }
      out += hangLineSvg(48, twin ? -12 : ringY, 48, py, rs, true);
      out += '<g class="hang-free-rope">' + hangLineSvg(70, py, 100, 130, rs, true) + '</g>';
      out += hangArcSvg("M 48 " + py + " A " + pr + " " + pr + " 0 0 1 70 " + py, rs);
      // Ceiling hanger bracket + grooved pulley wheel sitting neatly on top of the rope turn
      out += '<g class="hang-post"><line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="-460" stroke="#0f172a" stroke-width="7"/>' +
        '<line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="-460" stroke="#64748b" stroke-width="3.6"/></g>' +
        '<circle cx="' + px + '" cy="' + py + '" r="13.5" fill="#78350f" stroke="#0f172a" stroke-width="2.4"/>' +
        '<circle cx="' + px + '" cy="' + py + '" r="8.2" fill="#451a03" stroke="#d97706" stroke-width="1.4"/>' +
        '<path d="M ' + (px - 3.5) + ' ' + py + ' L ' + (px - 3.5) + ' ' + (py - 17) + ' L ' + (px + 3.5) + ' ' + (py - 17) + ' L ' + (px + 3.5) + ' ' + py + ' Z" fill="#94a3b8" stroke="#0f172a" stroke-width="1.8"/>' +
        '<circle cx="' + px + '" cy="' + py + '" r="3.4" fill="#fbbf24" stroke="#0f172a" stroke-width="1.4"/>';
    } else {
      var up = [], side = [];
      (h.ropes || []).forEach(function (a) {
        if (a > 0 && a < 180) up.push(a);
        else side.push(a);
      });
      side.forEach(function (a) {
        var sx = a === 180 ? 22 : 74;
        var sStyle = (rs === "chain" && m.ob === "spiked_ball") ? "rope" : rs;
        out += hangLineSvg(sx, 66, a === 180 ? sx - 680 : sx + 680, 66, sStyle, false);
      });
      if (twin && up.length === 1) {
        out += hangLineSvg(27, ringY, 48, -12, rs, false) + hangLineSvg(69, ringY, 48, -12, rs, false);
        out += '<circle cx="48" cy="-12" r="3.6" fill="#92400e" stroke="#1c1917" stroke-width="1.6"/>';
      }
      up.forEach(function (a, idx) {
        var rad = a * Math.PI / 180;
        var c = Math.cos(rad), s = Math.sin(rad);
        var ax = (twin && up.length >= 2) ? (c > 0.01 ? 69 : (c < -0.01 ? 27 : (idx ? 69 : 27))) : 48;
        var ay = (twin && up.length === 1) ? -12 : ringY;
        out += '<g class="hang-up" data-ax="' + ax + '" data-ay="' + ay + '" data-a="' + a + '" data-rs="' + rs + '">' +
          hangLineSvg(ax, ay, ax + c * 580, ay - s * 580, rs, true) + '</g>';
      });
    }
    // data-cx / data-ry: the point that hangs under a painted beam (K.hangFit), in the svg's 96-unit box
    var cx = h.pulley ? 59 : 48, ry = h.pulley ? -44 : (twin && (h.ropes || []).filter(function (a) { return a > 0 && a < 180; }).length === 1 ? -12 : ringY);
    return '<svg class="work-hang-svg" viewBox="0 0 96 96" overflow="visible" aria-hidden="true" data-cx="' + cx + '" data-ry="' + ry + '">' + out + '</svg>';
  }

  var RAMP_THEME = {
    ice:   { out: "#0c2947", top: "#f0f9ff", crust: "#bae6fd", body: "#38bdf8", shade: "#0284c7", glint: "#e0f2fe" },
    wood:  { out: "#291506", top: "#fde68a", crust: "#d97706", body: "#7c4a1e", shade: "#451a03", glint: "#b45309" },
    stone: { out: "#0f172a", top: "#e2e8f0", crust: "#94a3b8", body: "#475569", shade: "#334155", glint: "#cbd5e1" },
    lava:  { out: "#09050a", top: "#9ca3af", crust: "#4b5563", body: "#27272a", shade: "#18181b", glint: "#fb923c" }
  };

  // The ramp's look follows the backdrop shown (a quest scene's place can differ from its zone, e.g. a farm road
  // in zone 5); the zone's stage decides only when there is no backdrop name to go by. The fenrir zone's own picture
  // (bg_fen) is a dark forest, so it gets wood; its snow-path and ice-lake places get ice once those pictures exist.
  function rampKindOf(m) {
    var s = ((m.bg || "") + " " + (m.zoneId || "") + " " + (m.place || "")).toLowerCase();
    if (/ice|snow|frost/.test(s)) return "ice";
    if (/lava|dragon|obsidian|volcan/.test(s)) return "lava";
    if (/orc|fort|mine/.test(s)) return "stone";
    if (s.trim()) return "wood";
    return { 4: "stone", 5: "lava" }[m.stage] || "wood";
  }

  function rampSvgHtml(m, deg, lift, cos, sin) {
    var kind = rampKindOf(m);
    var tm = RAMP_THEME[kind];
    var tan = sin / Math.max(0.2, cos);
    var y0 = 85 - lift;
    var yBase = 92;
    var xToe = Math.round(48 - (yBase - y0) / tan);
    var xApron = Math.min(xToe, -64);
    var xR = 148;
    var yR = Math.round(y0 - (xR - 48) * tan);
    var fmt = function (pts) { return pts.map(function (p) { return p[0].toFixed(0) + "," + p[1].toFixed(0); }).join(" "); };
    // Pixel-art stepped crust & wedge body resting on stage floor yBase (92) and sloping up-right at `deg`.
    var cDx = sin * 7, cDy = cos * 7;
    var s = "";
    if (xApron < xToe) {
      s += '<rect class="ramp-apron" x="' + xApron + '" y="' + (yBase - 6) + '" width="' + (xToe - xApron + 4) + '" height="7" fill="' + tm.crust + '" stroke="' + tm.out + '" stroke-width="2.4"/>';
      s += '<line class="ramp-apron-top" x1="' + (xApron + 2) + '" y1="' + (yBase - 5) + '" x2="' + (xToe + 2) + '" y2="' + (yBase - 5) + '" stroke="' + tm.top + '" stroke-width="1.8"/>';
    }
    s += '<polygon class="ramp-body" points="' + fmt([[xToe, yBase], [xR, yR], [xR, yBase]]) + '" fill="' + tm.body + '" stroke="' + tm.out + '" stroke-width="2.8" stroke-linejoin="round"/>';
    // Lower shade band + biome details (ice glints, timber struts, masonry joints, volcanic magma cracks)
    s += '<polygon class="ramp-shade" points="' + fmt([[xToe + (xR - xToe) * 0.28, yBase], [xR, yR + (yBase - yR) * 0.42], [xR, yBase]]) + '" fill="' + tm.shade + '" opacity="0.72"/>';
    s += '<g class="ramp-deco deco-' + kind + '">';
    if (kind === "wood") {
      [0.45, 0.78].forEach(function (f) {
        var px = xToe + (xR - xToe) * f, py = yBase - (yBase - yR) * f + 6;
        if (yBase - py > 12) s += '<rect x="' + (px - 4).toFixed(0) + '" y="' + py.toFixed(0) + '" width="8" height="' + (yBase - py - 2).toFixed(0) + '" fill="' + tm.shade + '" stroke="' + tm.out + '" stroke-width="1.8"/>';
      });
    } else if (kind === "ice") {
      for (var ix = 0.35; ix <= 0.85; ix += 0.24) {
        var gx = xToe + (xR - xToe) * ix, gy = yBase - (yBase - yR) * ix + 14;
        if (yBase - gy > 10) s += '<line x1="' + (gx - 6).toFixed(0) + '" y1="' + gy.toFixed(0) + '" x2="' + (gx + 5).toFixed(0) + '" y2="' + (gy - 7).toFixed(0) + '" stroke="' + tm.glint + '" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>';
      }
    } else if (kind === "lava") {
      var lx1 = xToe + (xR - xToe) * 0.52, lx2 = xToe + (xR - xToe) * 0.82;
      if (yBase - yR > 24) {
        s += '<polyline points="' + fmt([[lx1, yBase - 6], [lx1 + 8, yBase - 18], [lx1 + 16, yBase - 15], [lx1 + 24, yBase - 28]]) + '" fill="none" stroke="' + tm.glint + '" stroke-width="2.2" stroke-linecap="round"/>';
        s += '<polyline points="' + fmt([[lx2, yBase - 8], [lx2 + 6, yBase - 24], [lx2 + 13, yBase - 32]]) + '" fill="none" stroke="' + tm.glint + '" stroke-width="1.8" opacity="0.85"/>';
      }
    } else {
      [0.42, 0.72].forEach(function (f) {
        var sx = xToe + (xR - xToe) * f, sy = yBase - (yBase - yR) * f + 14;
        if (yBase - sy > 10) s += '<rect x="' + (sx - 6).toFixed(0) + '" y="' + sy.toFixed(0) + '" width="14" height="7" fill="' + tm.glint + '" opacity="0.22" stroke="' + tm.out + '" stroke-width="1.4"/>';
      });
    }
    s += '</g>';
    // Crisp angled surface crust + specular edge highlight along the exact slope line (the edge stays the svg's last
    // <line>: K.rampSurface reads the slope from it)
    s += '<polygon class="ramp-crust" points="' + fmt([[xToe, yBase], [xR, yR], [xR + cDx, yR + cDy], [xToe + cDx, yBase + cDy]]) + '" fill="' + tm.crust + '" stroke="' + tm.out + '" stroke-width="2.2" stroke-linejoin="round"/>';
    s += '<line class="ramp-edge" x1="' + xToe + '" y1="' + yBase + '" x2="' + xR + '" y2="' + yR + '" stroke="' + tm.top + '" stroke-width="2.2" stroke-linecap="round"/>';
    return '<svg class="work-ramp-svg" viewBox="0 0 96 96" overflow="visible" aria-hidden="true">' + s + '</svg>';
  }

  // Painted slopes (owner 2026-12-20: a drawn ramp never matched the backdrops): a quest scene whose backdrop has
  // the slope painted in it. DH.QUEST_DAYS.slopeBgs[file] = { toe: [x, y], deg }: where the flat floor meets the slope
  // (fractions of the picture) and the painted angle. The ramp is still built (snapCrew measures heroes and the prop
  // on its line) but not shown, and K.rampFit moves the work slot so that line lies on the painted one.
  function paintedSlope(src) {
    var t = DH.QUEST_DAYS && DH.QUEST_DAYS.slopeBgs;
    var f = String(src || "").split(/[?#]/)[0].split("/").pop().replace(/\.(webp|png)$/i, "");
    return (t && f && Object.prototype.hasOwnProperty.call(t, f) && t[f]) || null;
  }
  K.paintedSlope = paintedSlope;
  // Painted hang points (owner 2026-12-20: the ropes ran up into the empty sky): a backdrop with a beam, branch or
  // bracket painted in it. DH.QUEST_DAYS.hangBgs[file] = { at: [x, y], ring: y }: where the ropes are tied (the beam's
  // underside, fractions of the picture) and how high the load's hang point (its ring, knot or pulley wheel) hangs.
  function paintedHang(src) {
    var t = DH.QUEST_DAYS && DH.QUEST_DAYS.hangBgs;
    var f = String(src || "").split(/[?#]/)[0].split("/").pop().replace(/\.(webp|png)$/i, "");
    return (t && f && Object.prototype.hasOwnProperty.call(t, f) && t[f]) || null;
  }
  K.paintedHang = paintedHang;
  function sceneBgOf(slot) {
    var p = slot.parentElement, bg = null;
    while (p && !(bg = p.querySelector(".scene-bg"))) p = p.parentElement;
    return bg;
  }
  // where an <img> with object-fit: cover (and object-position) draws its picture on screen
  function picBox(img) {
    var r = img.getBoundingClientRect(), cs = getComputedStyle(img), nw = img.naturalWidth, nh = img.naturalHeight;
    var pos = String(cs.objectPosition || "50% 50%").split(" ").map(function (v) { return /%$/.test(v) ? parseFloat(v) / 100 : 0.5; });
    var sc = Math.max(r.width / nw, r.height / nh), w = nw * sc, h = nh * sc;
    return { x: r.left + (r.width - w) * pos[0], y: r.top + (r.height - h) * (pos[1] == null ? 0.5 : pos[1]), w: w, h: h };
  }
  K.rampFit = function (root) {
    var slots = !root ? [] : root.classList && root.classList.contains("work-slot") ? [root] : root.querySelectorAll(".work-slot.is-painted");
    Array.prototype.forEach.call(slots, function (slot) {
      if (!slot.classList.contains("is-painted")) return;
      var bg = sceneBgOf(slot);
      var ps = bg && paintedSlope(bg.getAttribute("src"));
      if (!ps) return;
      if (!bg.complete || !bg.naturalWidth) {
        if (!bg._fitWait) {
          bg._fitWait = true;
          bg.addEventListener("load", function () { bg._fitWait = false; K.snapCrew(slot); }, { once: true });
        }
        return;
      }
      slot.style.translate = "";
      var ra = K.rampSurface(slot);
      if (!ra) return;
      var box = picBox(bg), ss = slot.getBoundingClientRect(), k = ss.width / (slot.offsetWidth || 1) || 1;
      var tx = box.x + ps.toe[0] * box.w, ty = box.y + ps.toe[1] * box.h;
      slot.style.translate = ((tx - ss.left) / k - ra.lo.x).toFixed(1) + "px " + ((ty - ss.top) / k - ra.lo.y).toFixed(1) + "px";
    });
  };
  // A load hanging from a painted beam: the slot moves sideways so the hang point is under `at` and the load is
  // lifted (--hang-lift) to `ring`; then (ropesOnly, once the crew has placed it: a stick can bring it down) each
  // overhead rope ends where it meets the beam's line, a pulley's post stops at the beam, and the sway pivots there.
  K.hangFit = function (slot, ropesOnly) {
    if (!slot || !slot.classList.contains("is-anchored")) return;
    var bg = sceneBgOf(slot), ph = bg && paintedHang(bg.getAttribute("src"));
    var unit = slot.querySelector(".work-hang-unit"), svg = unit && unit.querySelector(".work-hang-svg");
    if (!ph || !svg) return;
    if (!bg.complete || !bg.naturalWidth) {
      if (!bg._fitWait) {
        bg._fitWait = true;
        bg.addEventListener("load", function () { bg._fitWait = false; K.snapCrew(slot); }, { once: true });
      }
      return;
    }
    var u = unit.offsetWidth / 96, cx = Number(svg.getAttribute("data-cx")), ry = Number(svg.getAttribute("data-ry"));
    var box = picBox(bg), ul = inSlot(unit, slot);
    if (!ul || !u) return;
    var ups = Array.prototype.slice.call(slot.querySelectorAll(".hang-up"));
    if (!ropesOnly) {
      slot.style.translate = "";
      slot.style.removeProperty("--hang-lift");
      var ss = slot.getBoundingClientRect(), k = ss.width / (slot.offsetWidth || 1) || 1;
      // Every rope is tied to something painted (owner 2026-12-20: a rope ending on the bare beam's line still
      // looked stuck to the air). With painted `hooks` (chain ends): one rope hangs straight down from a chain end
      // (owner's pick: the scene shows no angle then, the FBD board still does; the chain on its slant's side), two
      // ropes go to the hooks on their side, even if that bends their angle a little. Without hooks one rope pivots
      // on the beam at `at` and keeps its angle (the load hangs off to the side, as a swing does).
      var hooks = (ph.hooks || []).slice().sort(function (p1, p2) { return p1[0] - p2[0]; });
      var dirOf = function (g) { return Math.cos(+g.getAttribute("data-a") * Math.PI / 180); };
      ups.forEach(function (g) { g.removeAttribute("data-hook"); });
      var tied = ups.slice().sort(function (g1, g2) { return dirOf(g1) - dirOf(g2); });
      if (tied.length === 1 || (tied.length && tied.length === hooks.length)) {
        var c1 = tied.length === 1 ? dirOf(tied[0]) : 0, onAt = tied.length === 1 && !hooks.length;
        var pick = onAt ? [ph.at] : tied.length === 1
          ? [c1 < -0.01 ? hooks[0] : c1 > 0.01 ? hooks[hooks.length - 1] : hooks.slice().sort(function (p1, p2) {
              return Math.abs(p1[0] - ph.at[0]) - Math.abs(p2[0] - ph.at[0]); })[0]]
          : hooks;
        if (pick) {
          var drop = (onAt ? ph.ring - ph.at[1] : ph.drop || 0.07) * box.h / k, hx = 0, hy = 0, sx = 0;
          tied.forEach(function (g, i) {
            g.setAttribute("data-hook", pick[i][0] + "," + pick[i][1]);
            hx += (box.x + pick[i][0] * box.w - ss.left) / k; hy += (box.y + pick[i][1] * box.h - ss.top) / k; sx += +g.getAttribute("data-ax");
          });
          hx /= tied.length; hy /= tied.length; sx /= tied.length;
          var ay0 = +tied[0].getAttribute("data-ay");
          if (onAt) {                                   // one rope keeps its angle: the load hangs off to the side
            var a1 = +tied[0].getAttribute("data-a") * Math.PI / 180;
            hx -= Math.cos(a1) / Math.sin(a1) * drop;
          }
          slot.style.translate = (hx - (ul.x + sx * u)).toFixed(1) + "px 0px";
          slot.style.setProperty("--hang-lift", Math.max(0, ul.y + ay0 * u - (hy + drop)).toFixed(1) + "px");
          return;
        }
      }
      var ax = (box.x + ph.at[0] * box.w - ss.left) / k, ringY = (box.y + ph.ring * box.h - ss.top) / k;
      slot.style.translate = (ax - (ul.x + cx * u)).toFixed(1) + "px 0px";
      // span: the beam's ends. Slanted ropes spread wider the lower the load hangs: it goes up until they end on it
      var gap = (ringY - (box.y + ph.at[1] * box.h - ss.top) / k) / u, gap0 = gap;   // hang point to beam, svg units
      if (ph.span) {
        var s0 = (ph.span[0] - ph.at[0]) * box.w / k / u + cx, s1 = (ph.span[1] - ph.at[0]) * box.w / k / u + cx;
        slot.querySelectorAll(".hang-up").forEach(function (g) {
          var a = +g.getAttribute("data-a") * Math.PI / 180, ot = Math.cos(a) / Math.sin(a);
          var rx = +g.getAttribute("data-ax"), rise = +g.getAttribute("data-ay") - ry;   // the rope starts below the hang point
          if (ot < -0.01) gap = Math.min(gap, (s0 - rx) / ot - rise);
          else if (ot > 0.01) gap = Math.min(gap, (s1 - rx) / ot - rise);
        });
        gap = Math.max(gap, Math.min(gap0, 6));
      }
      slot.style.setProperty("--hang-lift", Math.max(0, ul.y + ry * u - ringY + (gap0 - gap) * u).toFixed(1) + "px");
      return;
    }
    var sr = slot.getBoundingClientRect(), k2 = sr.width / (slot.offsetWidth || 1) || 1;
    var lift = parseFloat(getComputedStyle(unit).getPropertyValue("--hang-lift")) || 0;
    var beam = ((box.y + ph.at[1] * box.h - sr.top) / k2 - ul.y + lift) / u;     // the beam's line, in svg units
    var pivot = beam;
    ups.forEach(function (g) {
      var ax = +g.getAttribute("data-ax"), ay = +g.getAttribute("data-ay"), a = +g.getAttribute("data-a") * Math.PI / 180;
      var hk = g.getAttribute("data-hook");
      if (hk) {                                          // tied to a painted hook
        hk = hk.split(",").map(Number);
        var tx = ((box.x + hk[0] * box.w - sr.left) / k2 - ul.x) / u, ty = ((box.y + hk[1] * box.h - sr.top) / k2 - ul.y + lift) / u;
        g.innerHTML = hangLineSvg(ax, ay, tx, ty, g.getAttribute("data-rs"), true);
        pivot = ty;
        return;
      }
      var L = Math.max(0, (ay - beam) / Math.sin(a));
      g.innerHTML = hangLineSvg(ax, ay, ax + Math.cos(a) * L, ay - Math.sin(a) * L, g.getAttribute("data-rs"), true);
    });
    slot.querySelectorAll(".hang-post line").forEach(function (ln) { ln.setAttribute("y2", Math.min(+ln.getAttribute("y1"), beam).toFixed(1)); });
    unit.style.transformOrigin = "50% " + (pivot * u).toFixed(1) + "px";
  };
  if (typeof window !== "undefined" && window.addEventListener) {
    var fitResize = 0;
    window.addEventListener("resize", function () {
      clearTimeout(fitResize);
      fitResize = setTimeout(function () {
        Array.prototype.forEach.call(document.querySelectorAll(".work-slot.is-painted"), function (sl) { K.snapCrew(sl); });
      }, 150);
    });
  }

  // Monster = action wrapper (enter / lunge / hurt / dead) > rig with its own idle loop > overlapping layered parts.
  // workInner: extra markup inside a work target's slot (the classroom's work crew, K.workCrewHtml).
  K.monsterHtml = function (m, animClass, extraStyle, workInner) {
    if (m.work) {
      var h = m.hang && Array.isArray(m.hang.ropes) && m.hang.ropes.length ? m.hang : null;
      if (!h) {
        // on a slope (DH.slopeOf): is-slope + --slope (degrees, rising to the right) for the ramp drawing
        var sl = m.slope && m.slope.deg > 0 ? m.slope : null;
        var slStyle = "";
        var ramp = "";
        var painted = sl ? paintedSlope(m.bg) : null;     // the backdrop has this slope painted in it (its angle wins)
        if (sl) {
          var deg = Number(painted ? painted.deg : sl.deg), rad = deg * Math.PI / 180;
          var cos = Math.cos(rad), sin = Math.sin(rad), lift = Math.round(12 + 38 * sin);
          slStyle = "--slope:" + deg + "deg;--slope-lift:" + lift + "px;--slope-cos:" + cos.toFixed(4) + ";--slope-sin:" + sin.toFixed(4) + ";";
          ramp = rampSvgHtml(m, deg, lift, cos, sin);
        }
        return '<div class="monster-slot work-slot ' + (sl ? "is-slope slope-up-" + (sl.up === "L" ? "L" : "R") + " " : "") +
          (painted ? "is-painted " : "") + (animClass || "anim-mon-idle") +
          '" style="' + slStyle + (extraStyle || "") + '">' +
          ramp +
          '<img class="work-prop" src="' + DH.esc(m.sprite) + '" alt="' + DH.esc(m.name) + '">' +
          (workInner || "") +
          '<div class="monster-shadow"></div></div>';
      }
      var rs = h.rs || ((m.ob === "lift_cage" || m.ob === "fort_gate" || m.ob === "bell" || m.ob === "spiked_ball")
        ? "chain"
        : (m.ob === "sack" && (m.zoneId === "goblin" || /gob|tree|branch/i.test(m.bg || "")) ? "vine" : "rope"));
      var hasSide = h.ropes.some(function (a) { return a === 0 || a === 180; });
      var isLava = rampKindOf(m) === "lava";
      var anchored = paintedHang(m.bg);                 // the backdrop has a beam / bracket to hang from (K.hangFit)
      var cls = "monster-slot work-slot is-hanging" + (h.pulley ? " is-pulley" : "") + (hasSide ? " has-side-rope" : "") +
        (anchored ? " is-painted is-anchored" : "") +
        (isLava ? " is-lava" : "") + " " + (animClass || "anim-mon-idle");
      return '<div class="' + cls + '" style="' + (extraStyle || "") + '">' +
        '<div class="work-hang-unit">' +
          hangSvgHtml(m, h, rs) +
          '<img class="work-prop" src="' + DH.esc(m.sprite) + '" alt="' + DH.esc(m.name) + '">' +
        '</div>' +
        (workInner || "") +
        '<div class="monster-shadow"></div></div>';
    }
    var rig = (DH.MONSTER_RIGS && DH.MONSTER_RIGS[m.id]) || { parts: [], fx: [] };
    var fallbackSrc = DH.esc(m.sprite);
    var baseSrc = rig.baseSrc ? DH.esc(rig.baseSrc) : fallbackSrc;
    var baseClip = rig.base ? (' style="clip-path:' + rig.base + '"') : "";
    var mini = m.mini && m.look ? m.look : null;
    var hidden = (mini && mini.hide) || [];
    var parts = (rig.parts || []).filter(function (p) { return hidden.indexOf(p.name) < 0; }).map(function (p) {
      var pSrc = p.src ? DH.esc(p.src) : fallbackSrc;
      var st = "transform-origin:" + (p.pivot || "50% 50%") + ";z-index:" + (p.z || 3) + (p.clip ? ";clip-path:" + p.clip : "");
      return '<img class="mon-part part-' + p.name + '" src="' + pSrc + '" alt="" style="' + st + '">';
    }).join("");
    var fx = (rig.fx || []).map(function (f) {
      return '<span class="mon-fx fx-' + f.name + '" style="left:' + f.left + ';top:' + f.top + '"></span>';
    }).join("");
    var atkSeq = rig.atkSeq || [];
    var seqTag = atkSeq.length ? (" seq-" + atkSeq.length + "f") : "";
    var atkHtml = atkSeq.map(function (src, idx) {
      return '<img class="mon-atk-frame atk-f-' + idx + '" src="' + DH.esc(src) + '?v=9" alt="">';
    }).join("");
    var miniAct = mini ? ' style="scale:' + (Number(mini.size) || 0.6) + ';transform-origin:50% 100%"' : '';
    var miniObj = mini && mini.filter ? ' style="filter:' + DH.esc(mini.filter) + '"' : '';
    return '<div class="monster-slot mon-' + DH.esc(m.id) + seqTag + (mini ? " is-mini" : "") + ' ' + (animClass || "anim-mon-idle") + '" style="' + (extraStyle || "") + '">' +
      '<div class="mon-act"' + miniAct + '>' +
        '<div class="monster-obj mon-rig rig-' + DH.esc(m.id) + (m.isBoss ? " is-boss phase-" + (m.phase || 1) : "") + '" role="img" aria-label="' + DH.esc(m.name) + '"' + miniObj + '>' +
          '<div class="mon-idle-layer"><img class="mon-base" src="' + baseSrc + '" alt=""' + baseClip + '>' + parts + fx + '</div>' +
          atkHtml +
        '</div>' +
      '</div>' +
      '<div class="monster-shadow shadow-' + DH.esc(m.id) + '"' + (mini ? ' style="scale:' + (Number(mini.size) || 0.6) + ';transform-origin:50% 50%"' : '') + '></div>' +
    '</div>';
  };

  // Classroom quest days: the people doing the job around a work target, each at the spot and in the pose
  // the question's forces call for (DH.QuestDays.crewFor). Goes inside the work slot (K.monsterHtml's workInner).
  //   crew: [{ id, name, job, look, pose, side: "L"|"R", flip }]   opts.pulley: the load hangs on a pulley
  // Each job is the hero's own action pose (DH.Avatar opts.action), facing the prop: side poses are drawn facing
  // right, so a person right of the prop turns left (mirror, inside the stack where the crew's scale animations
  // can't undo it); is-posed stops is-flip mirroring the stack again. lift_up is a front pose: as before.
  var CREW_ACTION = { pull: "pull_rope", push: "push_crate", lift: "lift_up", pole: "push_crate" };
  // Pull / push walk with the cart (is-walkpose, go-R / go-L: the way the load goes, so the crew travels with it);
  // the puller's rope and the pulley hauler's rope are held in the hero's own fists (DH.Avatar opts.hold).
  K.workCrewHtml = function (crew, opts) {
    var count = {};
    return (crew || []).map(function (c) {
      var n = count[c.side] = (count[c.side] || 0) + 1;
      var hauler = c.pose === "rope" && !!(opts && opts.pulley);
      var action = CREW_ACTION[c.pose] || (hauler ? "lift_up" : "");
      var posed = !!action && (DH.Avatar.actionHand ? !!DH.Avatar.actionHand(c.look, action) : true);
      var sidePose = posed && action !== "lift_up";
      var walkPose = posed && (c.pose === "pull" || c.pose === "push");
      var go = c.pose === "pull" ? c.side : (c.side === "L" ? "R" : "L");
      var av = { noWeapon: true };                                        // weapons away: hands free for the job
      if (action) { av.action = action; av.mirror = sidePose ? c.side === "R" : false; }
      if (walkPose) av.walking = true;
      if (posed && c.pose === "pull") av.hold = "rope";
      if (posed && hauler) av.hold = "rope-up";
      if (posed && c.pose === "pole") av.hold = "pole";
      return '<div class="work-crew side-' + DH.esc(c.side) + ' pose-' + DH.esc(c.pose) + (c.flip ? ' is-flip' : '') + (n > 1 ? ' is-outer' : '') + (sidePose ? ' is-posed' : '') +
        (walkPose ? ' is-walkpose go-' + go : '') + (posed && hauler ? ' is-hauler' : '') +
        '" data-id="' + DH.esc(c.id || "") + '"' + (c.pose === "pull" && c.ang > 0 ? ' data-ang="' + Math.round(c.ang) + '"' : '') + '>' +
        (c.pose === "pull" && !posed ? '<i class="crew-rope"></i>' : '') +
        DH.Avatar.render(c.look, c.job, av) +
        (c.name ? '<div class="actor-tag">' + DH.esc(c.name) + '</div>' : '') +
      '</div>';
    }).join("");
  };

  // After a work crew is on the page: stand everyone on one ground line and fit each posed hero to the prop,
  // measuring the drawn pixels (sprites have transparent margins, so boxes alone leave people floating).
  //   ground: the prop's drawn bottom (its shadow moves there); a hanging prop's ground is its floor shadow.
  //   Heights are read from the layout (offsets inside the slot), so entrance / walk animations can't skew them.
  //   pusher: steps in until its fists touch the prop's drawn edge; puller: its held rope runs to the prop;
  //   pulley hauler: stands under the wheel, the rope hangs straight down from the wheel into its raised fist.
  // Works in screen pixels divided by the stage's own scale. Safe to call again (it measures from scratch).
  // A hero standing on a ramp: x shift -> the feet's dy that rests the middle of the feet (the lowest drawn pixels)
  // on the surface. (Resting on the nearest pixel left a hero on a steep slope touching it with one toe and
  // hanging out over the drop; now the uphill foot digs in a little.) A painted slope goes on rising past the
  // hidden ramp's high end, as in the picture.
  function footRest(pts, rampAt, slot) {
    var by = -Infinity, fx0 = Infinity, fx1 = -Infinity, painted = slot.classList.contains("is-painted");
    pts.forEach(function (p) { by = Math.max(by, p[1]); });
    pts.forEach(function (p) { if (p[1] >= by - 3) { fx0 = Math.min(fx0, p[0]); fx1 = Math.max(fx1, p[0]); } });
    var fcx = (fx0 + fx1) / 2;
    return function (x) { return rampAt(fcx + x, painted) - by; };
  }

  K.snapCrew = function (root) {
    var slot = root && (root.classList && root.classList.contains("work-slot") ? root : root.querySelector(".work-slot"));
    if (!slot) return;
    K.rampFit(slot);                 // a painted slope: the slot moves onto it first (everything below is measured from there)
    K.hangFit(slot);                 // a painted beam: the hanging load moves under it first
    var k = slot.getBoundingClientRect().width / (slot.offsetWidth || 1) || 1;
    var prop = slot.querySelector(".work-prop");
    // pictures still loading (the prop, or a hero's layers) can't be measured yet: measure again when each arrives
    slot.querySelectorAll(".work-prop, .work-crew img.px-layer").forEach(function (im) {
      if (!im.complete && !im._snapWait) {
        im._snapWait = true;
        im.addEventListener("load", function () { im._snapWait = false; K.snapCrew(slot); }, { once: true });
      }
    });
    var edge = prop ? K.drawnBox(prop) : null;
    var shadow = slot.querySelector(".monster-shadow");
    var sl = shadow ? inSlot(shadow, slot) : null, shadowMid = sl ? sl.y + sl.h / 2 : null;
    var pf = prop ? K.drawnFrac(prop) : null, pl = prop ? inSlot(prop, slot) : null;
    var ground = slot.classList.contains("is-hanging") || !pf || pf.none || !pl ? shadowMid : pl.y + pf.b * pl.h;
    if (shadow) shadow.style.transform = ground != null && shadowMid != null && ground !== shadowMid
      ? "translateY(" + (ground - shadowMid).toFixed(1) + "px)" : "";
    var rampAt = K.rampSurface(slot);
    // on a ramp the tilted prop is lifted (--slope-lift) until its drawn bottom rests on the ramp's surface:
    // each picture has its own empty margin, so a fixed lift leaves some floating (measured before the crew).
    // Fine mid-animation too: the slides and the walk move the prop along the slope, keeping its gap.
    if (rampAt && pf && !pf.none) {
      var cs = getComputedStyle(slot), sk = parseFloat(cs.getPropertyValue("--slope-k")) || 1;
      var cur = parseFloat(cs.getPropertyValue("--slope-lift")) || 0, ss = slot.getBoundingClientRect(), gap = Infinity;
      // the drawn point nearest the ramp (a row's ends are its extremes along a straight surface): > 0 floating
      pf.rows.forEach(function (row, i) {
        if (!row) return;
        [row[0], row[1]].forEach(function (u) {
          var pt = K.propPoint(prop, u, (i + 1) / pf.rows.length);
          gap = Math.min(gap, (ss.top + rampAt((pt.x - ss.left) / k, true) * k - pt.y) / k);
        });
      });
      if (isFinite(gap) && Math.abs(gap) > 0.5) slot.style.setProperty("--slope-lift", ((cur * sk - gap) / sk).toFixed(1) + "px");
    }
    slot.querySelectorAll(".work-crew").forEach(function (c) {
      c.style.transform = "";
      var dy = 0, feet = ground != null ? K.feetY(c, slot) : null;
      if (feet != null) dy = ground - feet;
      var fist = c.querySelector(".pose-fist");
      var f = fist ? fist.getBoundingClientRect() : null;
      // on a ramp (T78) the hero rests on the ramp where they stand, the middle of the feet on the surface
      // (footRest). Standing somewhere else moves the hands, so place, find the surface there, place again
      // (settles in a step or two)
      var pts = rampAt && feet != null ? K.drawnEdgePoints(c, slot) : null;
      var dyAt = pts && pts.length ? footRest(pts, rampAt, slot) : null;
      if (dyAt) dy = dyAt(0);
      var dx = place(c, f, dy, dyAt);
      for (var it = 0; dyAt && it < 3; it++) {
        var ndy = dyAt(dx);
        if (Math.abs(ndy - dy) < 0.5) break;
        dy = ndy; dx = place(c, f, dy, dyAt);
      }
      if (dx || dy) c.style.transform = "translate(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px)";
    });
    // where one crew hero stands (x shift, layout px) for feet moved down by dy: at the prop, on the rope, ...
    // dyAt (on a ramp): the feet's dy for a given x shift, for spots that must be searched along the slope
    function place(c, f, dy, dyAt) {
      var dx = 0;
      if (f && c.classList.contains("is-hauler")) {
        var line = slot.querySelector(".hang-free-rope line");
        var rope = c.querySelector(".held-rope");
        if (line && rope) {
          var m = line.getScreenCTM(), p = line.getPointAtLength(0);
          var tx = m.a * p.x + m.c * p.y + m.e, ty = m.b * p.x + m.d * p.y + m.f;
          dx = (tx - f.left) / k;
          rope.style.setProperty("--rope-h", Math.max(0, (f.top - ty) / k + dy).toFixed(1) + "px");
          slot.classList.add("has-hauler");
        }
      } else if (f && prop && c.classList.contains("pose-pole")) {
        // A stick pushes along its length, so it must be level for a sideways push: the hung load comes down
        // (--hang-lift) until its middle is at the fists, the hero stands about 30px to its side, and the stick
        // runs from the fists to the load's drawn edge. Heights from the layout (the rig sways and animates).
        //   If it can't come down that far (it would sit on the ground), the stick meets it level at the fists' height.
        var unit = slot.querySelector(".work-hang-unit"), fl = inSlot(c.querySelector(".pose-fist"), slot), pl2 = inSlot(prop, slot);
        var df = K.drawnFrac(prop), fistY = fl ? fl.y + dy : null, lift = 0, aimY = null;
        if (unit && pl2 && df && !df.none && fistY != null) {
          var top0 = pl2.y + df.t * pl2.h, bot0 = pl2.y + df.b * pl2.h;             // drawn load at no lift
          lift = Math.max(0, (top0 + bot0) / 2 - fistY);
          unit.style.setProperty("--hang-lift", lift.toFixed(1) + "px");
          var span = bot0 - top0;
          aimY = Math.min(Math.max(fistY, top0 - lift + span * 0.25), bot0 - lift - span * 0.12);
        }
        var leftSide = c.classList.contains("side-L"), fistScreenY = f.top + dy * k;
        var pe = K.drawnEdgesAt(prop, aimY != null ? fistScreenY + (aimY - fistY) * k : prop.getBoundingClientRect().top), px = leftSide ? pe.left : pe.right;
        dx = (px - (leftSide ? 30 : -30) * k - f.left) / k;
        var pole = c.querySelector(".held-pole"), av2 = c.querySelector(".av-scale");
        if (pole) {
          var sx = (px - (f.left + dx * k)) / k, sy = aimY != null ? aimY - fistY : 0;
          if (av2 && /-1/.test(av2.style.scale || "")) sx = -sx;                // drawn inside the mirrored sprite
          pole.style.width = Math.hypot(sx, sy).toFixed(1) + "px";
          pole.style.rotate = (Math.atan2(sy, sx) * 180 / Math.PI).toFixed(1) + "deg";
        }
      } else if (f && edge && rampAt && c.classList.contains("pose-pull") && Number(c.getAttribute("data-ang")) > 0) {
        // on a ramp: the puller stands a step past the prop's drawn edge (on the ramp: dy follows the surface) and
        // the rope runs from the fists down to the prop at the question's angle (along the slope when they match)
        var e3 = Number(c.getAttribute("data-ang")) * Math.PI / 180, right3 = !c.classList.contains("side-L");
        var sb3 = inSlot(c.querySelector(".avatar-stack") || c, slot), sr3 = slot.getBoundingClientRect();
        var pf3 = K.drawnFrac(prop), front = pf3 && !pf3.none
          ? K.propPoint(prop, right3 ? pf3.r : pf3.l, pf3.b) : { x: right3 ? edge.right : edge.left };
        dx = ((front.x - sr3.left) / k + (right3 ? 1 : -1) * (sb3.w * 0.2 + 12)) - (sb3.x + sb3.w / 2);
        var fx3 = f.left + dx * k + (right3 ? 0 : f.width), fy3 = f.top + dy * k, len = 0, eUse = e3;
        var sx3 = right3 ? -Math.cos(e3) : Math.cos(e3), sy3 = Math.sin(e3);
        for (var d3 = 2 * k; d3 < 160 * k; d3 += k) {                  // follow the rope down until it meets the prop
          if (K.propHit(prop, fx3 + sx3 * d3, fy3 + sy3 * d3)) { len = d3; break; }
        }
        // A low, flat prop on a steep slope sits under a rope drawn exactly parallel from the hands: then the rope
        // is tied to the prop's upper part (the drawn points within 40% of its length from its uphill end), at the
        // angle closest to the slope's, so it stays near-parallel without running along the whole prop.
        if (!len && pf3 && !pf3.none) {
          var cand = [], ux = sx3, uy = sy3;                                  // unit vector down the rope (downhill)
          pf3.rows.forEach(function (row, i) {
            if (!row) return;
            [row[0], row[1]].forEach(function (u) {
              var pt = K.propPoint(prop, u, (i + 1) / pf3.rows.length), ddx = (pt.x - fx3) * (right3 ? -1 : 1), ddy = pt.y - fy3;
              if (ddx > 0 && ddy > 0) cand.push({ along: (pt.x - fx3) * ux + (pt.y - fy3) * uy, d: Math.hypot(ddx, ddy), e: Math.atan2(ddy, ddx) });
            });
          });
          if (cand.length) {
            var a0 = Math.min.apply(null, cand.map(function (p) { return p.along; }));
            var a1 = Math.max.apply(null, cand.map(function (p) { return p.along; }));
            var best = null;
            cand.forEach(function (p) {
              if (p.along > a0 + (a1 - a0) * 0.4) return;
              if (!best || Math.abs(p.e - e3) < Math.abs(best.e - e3)) best = p;
            });
            if (best) { len = best.d; eUse = best.e; }
          }
        }
        var held3 = c.querySelector(".held-rope");
        if (held3) {
          held3.style.width = ((len || 30 * k) / k + 3).toFixed(1) + "px";
          held3.style.rotate = (eUse * 180 / Math.PI).toFixed(1) + "deg";
        }
      } else if (f && edge && c.classList.contains("pose-pull") && Number(c.getAttribute("data-ang")) > 0) {
        // a rope pulled at an angle: tied low on the prop's near side, rising at that angle to the fists. The
        // puller stands where that angle puts it; the rope is drawn from the fists down to the knot.
        var e = Number(c.getAttribute("data-ang")) * Math.PI / 180, onRight = !c.classList.contains("side-L");
        var df2 = K.drawnFrac(prop), r2 = prop.getBoundingClientRect(), fy = f.top + dy * k;
        if (df2 && !df2.none) {
          var knotY = r2.top + (df2.t + (df2.b - df2.t) * 0.72) * r2.height;    // low on the prop, near the axle
          knotY = Math.max(knotY, fy + 6 * k);
          var ke = K.drawnEdgesAt(prop, knotY), knotX = onRight ? ke.right : ke.left;
          var run = (knotY - fy) / Math.tan(e);
          dx = ((onRight ? knotX + run : knotX - run) - f.left) / k;
          var held2 = c.querySelector(".held-rope");
          if (held2) {
            held2.style.width = (Math.hypot(run, knotY - fy) / k + 3).toFixed(1) + "px";
            held2.style.rotate = (e * 180 / Math.PI).toFixed(1) + "deg";     // down toward the knot (mirrored with the sprite)
          }
        }
      } else if (f && edge && rampAt && c.classList.contains("pose-push")) {
        // on a ramp the prop is drawn tilted: find its drawn edge along the hands' line with the tilt-aware test.
        // Walking along the slope moves the hands up or down, so try spots until the hands meet the prop there.
        var fromL = c.classList.contains("side-L"), hb = prop.getBoundingClientRect();
        var hitAt = function (hy) {
          for (var hx = fromL ? hb.left : hb.right; fromL ? hx <= hb.right : hx >= hb.left; hx += fromL ? k : -k) {
            if (K.propHit(prop, hx, hy)) return hx;
          }
          return null;
        };
        // the hands go to the prop's edge, unless its tilted top leans over the head: then the head stops it
        var edgeAt = function (ddy) {
          var hy = f.top + ddy * k + f.height / 2, h1 = hitAt(hy), h2 = hitAt(hy - 16 * k);
          if (h1 == null) return null;
          var d1 = (h1 - f.left) / k, d2 = h2 == null ? d1 : (h2 - (fromL ? f.left - 6 * k : f.right + 6 * k)) / k;
          return fromL ? Math.min(d1, d2) : Math.max(d1, d2);
        };
        var got = edgeAt(dy);
        if (got != null) dx = got;
        else if (dyAt) {
          // the hands pass under or over it here: step toward the prop until the hands' line meets it
          for (var s4 = 0; Math.abs(s4) < 160; s4 += fromL ? 2 : -2) {
            var g4 = edgeAt(dyAt(s4));
            if (g4 != null && (fromL ? g4 <= s4 + 2 : g4 >= s4 - 2)) { dx = g4; break; }
          }
        }
      } else if (f && edge) {
        var at = K.drawnEdgesAt(prop, f.top + dy * k);   // the prop's edge at the hands' height
        var target = c.classList.contains("side-L") ? at.left : at.right;
        if (c.classList.contains("pose-push")) dx = (target - f.left) / k;
        else if (c.classList.contains("pose-pull")) {
          var held = c.querySelector(".held-rope");
          if (held) held.style.width = Math.max(0, Math.abs(f.left - target) / k + 4).toFixed(1) + "px";
        }
      }
      return dx;
    }
    // the walk with the cart (--trek, up to 56px) stops before the stage edge, so nobody walks out of a small screen
    var walker = slot.querySelector(".work-crew.is-walkpose"), stage = slot.closest(".scene-stage");
    if (walker && stage) {
      var goR = walker.classList.contains("go-R"), st = stage.getBoundingClientRect(), lo = Infinity, hi = -Infinity;
      slot.querySelectorAll(".work-prop, .work-crew .avatar-stack").forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.left < lo) lo = r.left; if (r.right > hi) hi = r.right;
      });
      var room = (goR ? st.right - hi : lo - st.left) / k - 6;
      if (rampAt) {
        // on a ramp the walk runs along the slope and stops before the prop or a hero's feet leave its ends
        var ss2 = slot.getBoundingClientRect(), ends = goR ? ss2.left + rampAt.hi.x * k : ss2.left + rampAt.lo.x * k;
        var cosS = (rampAt.hi.x - rampAt.lo.x) / Math.hypot(rampAt.hi.x - rampAt.lo.x, rampAt.hi.y - rampAt.lo.y);
        var far = goR ? -Infinity : Infinity, pf4 = prop ? K.drawnFrac(prop) : null;
        if (pf4 && !pf4.none) pf4.rows.forEach(function (row, i) {
          if (row) [row[0], row[1]].forEach(function (u) {
            var q = K.propPoint(prop, u, (i + 1) / pf4.rows.length); far = goR ? Math.max(far, q.x) : Math.min(far, q.x);
          });
        });
        slot.querySelectorAll(".work-crew").forEach(function (c) {         // where each hero stands at rest (not mid-walk)
          var el = c.querySelector(".avatar-stack"), b = el ? inSlot(el, slot) : null;
          if (!b) return;
          var t = /translate\(([-\d.]+)px/.exec(c.style.transform || ""), mid = ss2.left + (b.x + b.w / 2 + (t ? +t[1] : 0)) * k;
          far = goR ? Math.max(far, mid) : Math.min(far, mid);
        });
        if (isFinite(far)) room = Math.min(room, (goR ? ends - far : far - ends) / k / cosS);
      }
      var trek = Math.max(0, Math.min(56, room));
      slot.style.setProperty("--trek", trek.toFixed(0) + "px");
      if (rampAt) {
        // a hero who starts on the flat strip at the toe would end the walk above the slope: --trek-drop brings
        // their feet down onto it by the end (the walk moves along the slope: x by trek x cos, y by trek x sin)
        var cs4 = (rampAt.hi.x - rampAt.lo.x) / Math.hypot(rampAt.hi.x - rampAt.lo.x, rampAt.hi.y - rampAt.lo.y);
        var sn4 = (rampAt.lo.y - rampAt.hi.y) / Math.hypot(rampAt.hi.x - rampAt.lo.x, rampAt.hi.y - rampAt.lo.y);
        var mx = (goR ? 1 : -1) * trek * cs4, my = (goR ? -1 : 1) * trek * sn4;
        slot.querySelectorAll(".work-crew.is-walkpose").forEach(function (c) {
          var t = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(c.style.transform || ""), tx = t ? +t[1] : 0, ty = t ? +t[2] : 0;
          var pts4 = K.drawnEdgePoints(c, slot), g = pts4.length ? footRest(pts4, rampAt, slot)(tx + mx) - ty - my : 0;
          c.style.setProperty("--trek-drop", (isFinite(g) ? g : 0).toFixed(1) + "px");
        });
      }
    }
    K.hangFit(slot, true);           // the ropes end on the painted beam (after a stick may have brought the load down)
  };
  // A work prop drawn tilted (rotate on a ramp, T78): a point of the picture (fractions u, v of its box) on screen,
  // and whether a screen point lands on a drawn pixel. Worked out from the layout, the tilt (around its
  // transform-origin) and the resting lift (--slope-lift x --slope-k), so a running walk or slide doesn't move it.
  function propFrame(img) {
    var cs = getComputedStyle(img), t = (parseFloat(cs.rotate) || 0) * Math.PI / 180, cos = Math.cos(t), sin = Math.sin(t);
    var slot = img.closest && img.closest(".work-slot"), b = slot ? inSlot(img, slot) : null;
    if (!b) {
      var r = img.getBoundingClientRect();
      return { cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, w: r.right - r.left, h: r.bottom - r.top, cos: cos, sin: sin };
    }
    var sr = slot.getBoundingClientRect(), k = sr.width / (slot.offsetWidth || 1) || 1, ss = getComputedStyle(slot);
    var o = String(cs.transformOrigin || "").split(" "), ox = parseFloat(o[0]), oy = parseFloat(o[1]);
    if (!isFinite(ox)) ox = b.w / 2;
    if (!isFinite(oy)) oy = b.h / 2;
    var lift = slot.classList.contains("is-slope")
      ? (parseFloat(ss.getPropertyValue("--slope-lift")) || 0) * (parseFloat(ss.getPropertyValue("--slope-k")) || 1) : 0;
    var hx = b.w / 2 - ox, hy = b.h / 2 - oy;                    // the box's middle from its turning point
    var cx = b.x + ox + hx * cos - hy * sin, cy = b.y + oy + hx * sin + hy * cos - lift;
    return { cx: sr.left + cx * k, cy: sr.top + cy * k, w: b.w * k, h: b.h * k, cos: cos, sin: sin };
  }
  K.propPoint = function (img, u, v) {
    var F = propFrame(img), lx = (u - 0.5) * F.w, ly = (v - 0.5) * F.h;
    return { x: F.cx + lx * F.cos - ly * F.sin, y: F.cy + lx * F.sin + ly * F.cos };
  };
  K.propHit = function (img, x, y) {
    var f = K.drawnFrac(img);
    if (!f || f.none) return false;
    var F = propFrame(img), dx = x - F.cx, dy = y - F.cy;
    var u = (dx * F.cos + dy * F.sin) / F.w + 0.5, v = (-dx * F.sin + dy * F.cos) / F.h + 0.5;
    var row = f.rows[Math.floor(v * f.rows.length)];
    return !!row && u >= row[0] && u <= row[1];
  };
  // A crew hero's drawn outline as layout points inside the slot: both ends of every drawn row of its sprite layers
  // (mirrored when the sprite is), for resting it on a sloped surface.
  K.drawnEdgePoints = function (crew, slot) {
    var out = [], av = crew.querySelector(".av-scale"), a = av && /-1/.test(av.style.scale || "") ? inSlot(av, slot) : null;
    crew.querySelectorAll(".avatar-stack img.px-layer:not(.lyr-shadow)").forEach(function (im) {
      var f = K.drawnFrac(im), b = f && !f.none ? inSlot(im, slot) : null;
      if (!b) return;
      f.rows.forEach(function (row, i) {
        if (!row) return;
        var y = b.y + (i + 1) / f.rows.length * b.h;
        [row[0], row[1]].forEach(function (u) {
          var x = b.x + u * b.w;
          out.push([a ? 2 * a.x + a.w - x : x, y]);
        });
      });
    });
    return out;
  };
  // A sloped work slot's ramp (T78, the surface line of .work-ramp-svg) as a function: layout x inside the slot ->
  // the surface's layout y there (flat ground left of the ramp's toe, its top past the high end); null if no ramp.
  K.rampSurface = function (slot) {
    var lines = slot.classList.contains("is-slope") ? slot.querySelectorAll(".work-ramp-svg > line") : [];
    var line = lines.length ? lines[lines.length - 1] : null, m = line && line.getCTM ? line.getCTM() : null;
    if (!m) return null;
    var P = function (x, y) { return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f }; };
    var a = P(+line.getAttribute("x1"), +line.getAttribute("y1")), b = P(+line.getAttribute("x2"), +line.getAttribute("y2"));
    var lo = a.x <= b.x ? a : b, hi = a.x <= b.x ? b : a;
    if (hi.x - lo.x < 1) return null;
    var apron = lo.y - 5 * m.d;   // the flat strip at the toe is drawn 5 units above the line's low end
    // line: true = the slope carried on past its high end (a prop part way along the walk keeps its gap to it)
    var at = function (x, line) {
      var y = x <= lo.x ? lo.y : x >= hi.x && !line ? hi.y : lo.y + (x - lo.x) * (hi.y - lo.y) / (hi.x - lo.x);
      return Math.min(y, apron);
    };
    at.lo = lo; at.hi = hi;
    return at;
  };
  // An element's layout box inside the slot (offsets, unscaled, no transforms or animations); null if not inside.
  function inSlot(el, slot) {
    var x = 0, y = 0, e = el;
    while (e && e !== slot) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return e === slot ? { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight } : null;
  }
  // A crew hero's lowest drawn pixel (its feet) as a layout y inside the slot, from the sprite layers
  // (not its own shadow); null until its pictures have loaded.
  K.feetY = function (crew, slot) {
    var best = null;
    crew.querySelectorAll(".avatar-stack img.px-layer:not(.lyr-shadow)").forEach(function (im) {
      var f = K.drawnFrac(im), b = f && !f.none ? inSlot(im, slot) : null;
      if (b && (best == null || b.y + f.b * b.h > best)) best = b.y + f.b * b.h;
    });
    return best;
  };
  // A picture's drawn (non-transparent) left / right / bottom on screen; its box if it can't be read
  // (none: true when it has no drawn pixel). The pixel scan is cached per picture.
  var DRAWN = {};
  // The drawn part of a picture as fractions of its size {l, r, b} ({none} if blank); null until it loads.
  K.drawnFrac = function (img) {
    if (!img.complete || !img.naturalWidth) return null;
    var key = img.currentSrc || img.src;
    if (DRAWN[key]) return DRAWN[key];
    try {
      var w = img.naturalWidth, h = img.naturalHeight, cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      var cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
      var d = cx.getImageData(0, 0, w, h).data, lo = w, hi = -1, bot = -1, top = -1, rows = [];
      for (var y = 0; y < h; y++) {
        var rl = -1, rr = -1;
        for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (rl < 0) rl = x; rr = x; }
        rows.push(rl < 0 ? null : [rl / w, (rr + 1) / w]);
        if (rl >= 0) { if (rl < lo) lo = rl; if (rr > hi) hi = rr; bot = y; if (top < 0) top = y; }
      }
      return (DRAWN[key] = hi < 0 ? { none: true } : { l: lo / w, r: (hi + 1) / w, t: top / h, b: (bot + 1) / h, rows: rows });
    } catch (e) { return null; }
  };
  // The picture's drawn left / right on screen near one screen height (a few rows around it), e.g. where a hand
  // meets a cart, not the tip of its handle; the whole picture's edges if nothing is drawn there.
  K.drawnEdgesAt = function (img, yScreen) {
    var r = img.getBoundingClientRect(), f = K.drawnFrac(img);
    if (!f || f.none) return K.drawnBox(img);
    var n = f.rows.length, row = Math.floor((yScreen - r.top) / r.height * n), lo = 2, hi = -1;
    for (var i = Math.max(0, row - 2); i <= Math.min(n - 1, row + 2); i++) {
      var e = f.rows[i];
      if (e) { if (e[0] < lo) lo = e[0]; if (e[1] > hi) hi = e[1]; }
    }
    if (hi < 0) return K.drawnBox(img);
    return { left: r.left + lo * r.width, right: r.left + hi * r.width };
  };
  K.drawnBox = function (img) {
    var r = img.getBoundingClientRect(), f = K.drawnFrac(img);
    if (!f || f.none) return { left: r.left, right: r.right, bottom: r.bottom, none: !!f };
    // the pictures fill their box (pixelated square sprites)
    return { left: r.left + f.l * r.width, right: r.left + f.r * r.width, bottom: r.top + f.b * r.height };
  };

  // Top strip on every in-run screen: hero, hearts, stage / timer text, score, home, mute.
  K.hudBar = function (g, charDraft) {
    var jb = DH.JOBS[charDraft.job] || DH.JOBS.warrior;
    var hs = "";
    for (var i = 0; i < g.maxHearts; i++) hs += i < g.hearts ? "❤️" : "🖤";
    var tired = g.hearts <= 0 && g.phase !== "LOBBY";
    return '<div class="hud-strip">' +
      '<span>' + jb.icon + ' ' + DH.esc(charDraft.name) + ' ' + hs +
        (tired ? ' <b class="hud-tired" title="หัวใจหมด: ดาเมจ ×0.5 จนกว่าจะฟื้น">😵 หมดแรง</b>' : '') +
      '</span>' +
      '<span id="sTimerTxt" style="color:var(--gold)">ด่าน ' + (g.stageIdx + 1) + '/' + DH.STAGES.length + '</span>' +
      '<span style="color:var(--gold)">⚔️ ' + g.score + (g.streak >= 2 ? ' ' + (DH.Combat ? DH.Combat.streakBadge(g.streak) : '· 🔥' + g.streak) : '') + K.homeButtonHtml(g) + K.muteButtonHtml() + '</span>' +
    '</div>';
  };

  K.homeButtonHtml = function (g) {
    var inRun = g && g.phase !== "LOBBY" && g.phase !== "SUMMARY";
    return '<button type="button" class="mute-btn" data-home="' + (inRun ? "run" : "lobby") + '" aria-label="หน้าแรก" title="กลับหน้าแรก">🏠</button>';
  };

  if (global.document && !DH._soloHomeBound) {
    DH._soloHomeBound = true;
    global.document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("[data-home]");
      if (!b) return;
      var msg = b.dataset.home === "run"
        ? "ออกไปหน้าแรก? ความคืบหน้าของรอบนี้ถูกบันทึกไว้แล้ว กลับมาเล่นต่อได้"
        : "ออกไปหน้าแรก?";
      if (global.confirm(msg)) {
        if (DH.Game && DH.Game.saveRun) DH.Game.saveRun(true);
        global.location.href = "classroom/index.html";
      }
    });
  }

  K.muteButtonHtml = function () {
    var on = DH.SFX.isEnabled();
    return '<button type="button" class="mute-btn" data-mute="1" aria-label="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '" title="' + (on ? "ปิดเสียง" : "เปิดเสียง") + '">' + (on ? "🔊" : "🔇") + '</button>';
  };

  // Compact monster HP panel above the question / answer key.
  K.monsterMiniHud = function (m) {
    if (m.work) {
      var done = Math.max(0, Math.min(100, Math.round(100 * (1 - m.hp / Math.max(1, m.maxHp)))));
      return '<div class="mon-mini">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<b style="font-size:0.95rem;color:#fef08a">' + DH.esc(m.subtitle) + '</b>' +
          '<span style="font-size:0.8rem;color:#cbd5e1;font-weight:700">งานเสร็จ ' + done + '%</span>' +
        '</div>' +
        '<div class="hp-track"><div class="hp-fill work-fill" style="width:' + done + '%"></div></div>' +
        K.targetLine(DH.Game.getState()) +
      '</div>';
    }
    var pct = Math.max(0, Math.min(100, 100 * m.hp / Math.max(1, m.maxHp)));
    var bonusHp = (DH.Game.getState() || {}).bossBonusHp || 0;
    return '<div class="mon-mini">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
        '<b style="font-size:0.95rem;color:#fef08a">' + DH.esc(m.name) + (m.isBoss ? ' (เฟส ' + m.phase + '/3)' : '') + (m.isBoss && bonusHp > 0 ? ' <span style="color:#fb923c;font-size:0.78rem">(+' + bonusHp + ' HP)</span>' : '') + '</b>' +
        '<span style="font-size:0.8rem;color:#cbd5e1;font-weight:700">HP ' + m.hp + ' / ' + m.maxHp + '</span>' +
      '</div>' +
      '<div class="hp-track"><div class="hp-fill" style="width:' + pct + '%"></div></div>' +
      K.targetLine(DH.Game.getState()) +
    '</div>';
  };

  // How much damage is still needed to finish this monster, and how hard that is.
  K.targetLine = function (g) {
    if (!g || !g.monster) return "";
    var m = g.monster;
    var unit = m.work ? "แต้มงาน" : "ดาเมจ";
    var left = Math.max(0, m.count - g.qInStage + (g.phase === "QUESTION" ? 1 : 0));
    var cls, txt;
    if (m.hp <= 0) {
      cls = "ok";
      txt = (m.work ? "✅ งานเสร็จแล้ว!" : "🎯 โค่นได้แล้ว!");
    } else if (left === 0) {
      cls = "bad";
      txt = "🎯 ไม่เหลือข้อให้โจมตีแล้ว (ขาดอีก " + m.hp + " " + unit + ")";
    } else {
      var per = Math.ceil(m.hp / left);
      var hint;
      if (per <= m.baseDmg) { cls = "ok"; hint = "ตอบถูกครบก็พอ"; }
      else if (per <= Math.round(m.baseDmg * 1.5)) { cls = "warn"; hint = "ต้องตอบถูกและเร็ว"; }
      else { cls = "bad"; hint = "ต้องตอบถูกเร็ว + ใช้การ์ดดาบคู่"; }
      txt = "🎯 " + (m.isBoss ? "เป้าโค่นมังกร: " : "") + "ขาดอีก " + m.hp + " " + unit + " ใน " + left + " ข้อ (≈" + per + "/ข้อ · " + hint + ")";
    }
    return '<div class="target-line t-' + cls + '">' + txt + '</div>';
  };

  K.hitStop = function (stageEl, delayMs, durMs) {
    if (!stageEl) return;
    var wait = delayMs == null ? 460 : delayMs;
    var hold = durMs == null ? 80 : durMs;
    setTimeout(function () {
      if (!stageEl || !stageEl.isConnected) return;
      stageEl.classList.add("is-hitstop");
      setTimeout(function () {
        if (stageEl) stageEl.classList.remove("is-hitstop");
      }, hold);
    }, wait);
  };

  // Melee dashes and monster lunges should close the actual gap between the two, whatever the screen width.
  K.setDashDistance = function () {
    var stage = document.querySelector(".scene-stage");
    var row = document.querySelector(".actors-row");
    var hero = row && row.querySelector(".avatar-stack");
    var mon = row && row.querySelector(".monster-obj");
    if (!hero || !mon || !stage) return;
    var stR = stage.getBoundingClientRect();
    var rowR = row.getBoundingClientRect();
    var hR = hero.getBoundingClientRect();
    var mR = mon.getBoundingClientRect();
    var gap = mR.left - hR.right;
    var dashY = Math.round((mR.top + mR.height * 0.55) - (hR.top + hR.height * 0.50));
    stage.style.setProperty("--dash", Math.max(30, Math.round(gap + 12)) + "px");
    stage.style.setProperty("--dash-y", dashY + "px");
    stage.style.setProperty("--hero-fx-x", Math.round(hR.left + hR.width * 0.55 - stR.left) + "px");
    stage.style.setProperty("--hero-fx-y", Math.round(hR.top + hR.height * 0.50 - stR.top) + "px");
    stage.style.setProperty("--mon-fx-x", Math.round(mR.left + mR.width * 0.42 - stR.left) + "px");
    stage.style.setProperty("--mon-fx-y", Math.round(mR.top + mR.height * 0.50 - stR.top) + "px");

    var mouth = mon.querySelector(".fx-fire-glow");
    var mPt = mouth ? mouth.getBoundingClientRect() : null;
    var mx = mPt ? (mPt.left + mPt.width / 2 - rowR.left - 8) : (mR.left + mR.width * 0.16 - rowR.left);
    var my = mPt ? (mPt.top + mPt.height / 2 - rowR.top + 4) : (mR.top + mR.height * 0.70 - rowR.top);
    var hx = hR.left + hR.width * 0.52 - rowR.left;
    var hy = hR.top + hR.height * 0.50 - rowR.top;
    var dx = hx - mx;
    var dy = hy - my;
    row.style.setProperty("--mouth-x", Math.round(mx) + "px");
    row.style.setProperty("--mouth-y", Math.round(my) + "px");
    row.style.setProperty("--fire-dx", Math.round(dx) + "px");
    row.style.setProperty("--fire-dy", Math.round(dy) + "px");
    row.style.setProperty("--fire-dist", Math.round(Math.hypot(dx, dy)) + "px");
    row.style.setProperty("--fire-ang", (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + "deg");
  };

  // ---------------------------------------------------------------- story (js/data/story.js)
  function storyOf(m) { return (DH.STORY && DH.STORY.stages[m.zoneId || m.id]) || null; }

  // Chapter opening on the ENCOUNTER card: title, active side-quest, scene, the boss's line, ป้ามิว's quest note.
  K.chapterHtml = function (m, bonusHp, activeQuest, rewardMsg) {
    var S = storyOf(m);
    if (!S) return "";
    var tipWho = (DH.STORY.who && DH.STORY.who.tip) || "🐱 ป้ามิว";
    var tipPic = DH.NPCS ? DH.NPCS.portraitHtml(tipWho, { size: "sm" }) : "";
    var qHtml = "";
    if (activeQuest) {
      var qPic = DH.NPCS ? DH.NPCS.portraitHtml(activeQuest.who, { size: "sm" }) : "";
      qHtml = '<div class="npc-line story-side-quest">' + qPic +
        '<div class="npc-line-body"><b>📋 เควสกิลด์: ' + DH.esc(activeQuest.title) + '</b> — ' + DH.esc(activeQuest.flavour) +
          (rewardMsg ? '<div class="story-q-rew">' + DH.esc(rewardMsg) + '</div>' : '') +
        '</div></div>';
    }
    var tipHtml = '<div class="npc-line story-hooky">' + tipPic +
        '<div class="npc-line-body"><b>' + DH.esc(tipWho) + ':</b> ' + DH.esc(S.hooky) + '</div>' +
      '</div>';
    // Zones (js/data/zones.js): a quest card shows only its own story; the zone boss shows the boss line + tip.
    if (m.questId) {
      var npc = DH.NPCS ? DH.NPCS.resolve(m.who) : null;
      var npcPic = DH.NPCS ? DH.NPCS.portraitHtml(m.who, { size: "sm" }) : "";
      return '<div class="story-chapter">' +
        '<div class="story-title">' + DH.esc(m.subtitle) + ' <span class="story-step">' + (m.work ? "งานเควส" : "เควสล่า") + '</span></div>' +
        '<div class="npc-line story-trail">' + npcPic +
          '<div class="npc-line-body">' + (npc ? '<b>' + DH.esc(npc.name) + ':</b> ' : '') + DH.esc(m.open) + '</div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="story-chapter">' +
      '<div class="story-title">📖 ' + DH.esc(S.title) + (m.zoneBoss ? ' <span class="story-step">บอสประจำเขต</span>' : '') + '</div>' +
      (m.zoneBoss ? '' : qHtml) +
      (m.zoneBoss ? (bonusHp > 0 && S.openBonus ? '<div class="story-open">' + DH.esc(S.openBonus) + '</div>' : '')
             : '<div class="story-open">' + DH.esc(S.open) + (bonusHp > 0 && S.openBonus ? " " + DH.esc(S.openBonus) : "") + '</div>') +
      '<div class="story-boss">💬 "' + DH.esc(S.boss) + '"</div>' +
      tipHtml +
    '</div>';
  };

  // One story line after a monster falls ("win") or runs away ("escape").
  K.storyLine = function (m, kind) {
    var S = storyOf(m);
    return S && S[kind] ? '<div class="story-line">' + DH.esc(S[kind]) + '</div>' : "";
  };

  // The ending: "win", "eat" or "burn" — with speaker NPC portrait (T40).
  K.endingHtml = function (kind) {
    var E = DH.STORY && DH.STORY.endings;
    if (!E || !E[kind]) return "";
    var isWin = kind === "win";
    var who = isWin ? ((DH.STORY.who && DH.STORY.who.sage) || "🐻 หัวหน้าบรุน") : ((DH.STORY.who && DH.STORY.who.retry) || "🐱 ป้ามิว");
    var pic = DH.NPCS ? DH.NPCS.portraitHtml(who, { size: "md" }) : "";
    var line = isWin ? E.sage : E.retry;
    return '<div class="story-line">' + DH.esc(E[kind]) + '</div>' +
      '<div class="npc-line story-ending-npc">' + pic +
        '<div class="npc-line-body"><b>' + DH.esc(who) + ':</b> "' + DH.esc(line) + '"</div>' +
      '</div>';
  };

  // ---------------------------------------------------------------- battle-beat lab (index.html?lab=1)
  var beatEnvP = null, beatEnvKey = "";

  // Hero sprite + monster puppets for the battle stage, built once per look/job.
  K.beatEnv = function () {
    var ch = DH.Game.getChar(), key = ch.job + "|" + JSON.stringify(ch.look);
    if (!beatEnvP || key !== beatEnvKey) {
      beatEnvKey = key;
      var puppets = {};
      beatEnvP = Promise.all([DH.Stage.hero(ch.look, ch.job)].concat(Object.keys(DH.MONSTERS).map(function (id) {
        return DH.Puppet.load(DH.MONSTERS[id]).then(function (p) { puppets[id] = p; });
      }))).then(function (r) { return { hero: r[0], job: ch.job, puppets: puppets }; });
    }
    return beatEnvP;
  };

  // Mount the scene make(env) in #hostId once the stage is ready (ignored if the screen moved on).
  K.mountBeat = function (hostId, make, opts) {
    K.beatEnv().then(function (env) {
      var host = document.getElementById(hostId);
      if (host) DH.Stage.mount(host, make(env), opts);
    });
  };

  // Reveal: the 3 actions with right/wrong, the player's pick, and Hooky's reason for each.
  K.actionsReviewHtml = function (q, chosenId, job) {
    return '<div class="beat-review"><div class="beat-review-head">🦉 ฮูกี้: ทำไมท่านี้ถึงได้ผล?</div>' +
      q.actions.map(function (a) {
        var mine = a.id === chosenId;
        return '<div class="beat-review-row ' + (a.ok ? "is-ok" : "is-bad") + (mine ? " is-mine" : "") + '">' +
          '<b>' + (a.ok ? "✔" : "✘") + ' ' + DH.esc(DH.Beats.actionLabel(a, job)) + (mine ? ' <span>← ที่คุณเลือก</span>' : '') + '</b>' +
          '<div>' + DH.esc(a.why) + '</div></div>';
      }).join("") +
      (chosenId ? '' : '<div class="beat-review-row is-bad is-mine"><b>⏰ ไม่ได้เลือกท่า</b><div>หมดเวลาก่อนเลือก นับเป็นท่าที่พลาด</div></div>') +
    '</div>';
  };

  // Used outside the scene files (creator, preview.html).
  DH.Screens.monsterHtml = K.monsterHtml;
  DH.Screens.muteButtonHtml = K.muteButtonHtml;
  DH.Screens.setDashDistance = K.setDashDistance;
})(window);
