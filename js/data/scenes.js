// Locations for cutscenes and quest screens (lead 2026-11-30). Painted in code as pixel-style SVG (320x180) so they
// work from file:// with no image files; zone backgrounds reuse the painted WebP art in assets/bg/.
//   DH.SCENES.src(key) -> an <img> src (data URL for painted scenes, a path for the WebP ones)
window.DH = window.DH || {};

(function () {
  function r(x, y, w, h, c, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (extra || "") + '/>'; }
  function poly(pts, c, extra) { return '<polygon points="' + pts + '" fill="' + c + '"' + (extra || "") + '/>'; }
  function svg(body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="640" height="360" shape-rendering="crispEdges">' + body + '</svg>';
  }

  // A warm-lit window with a cross frame.
  function win(x, y, w, h) {
    return r(x - 1, y - 1, w + 2, h + 2, "#3b2412") + r(x, y, w, h, "#ffd27a") + r(x, y, w, Math.round(h / 3), "#ffe9b0") +
      r(x + Math.floor(w / 2) - 1, y, 2, h, "#3b2412") + r(x, y + Math.floor(h / 2) - 1, w, 2, "#3b2412");
  }
  // Cobblestones on a street band.
  function cobbles(y0, y1, base, dark, light) {
    var s = r(0, y0, 320, y1 - y0, base);
    for (var y = y0 + 2, row = 0; y < y1; y += 7, row++) {
      for (var x = (row % 2) * 6 - 6; x < 320; x += 12) s += r(x, y, 10, 5, dark) + r(x + 1, y, 8, 1, light);
    }
    return s;
  }
  function barrel(x, y) {
    return r(x, y, 14, 18, "#8a5a2b") + r(x, y + 3, 14, 2, "#4a3020") + r(x, y + 13, 14, 2, "#4a3020") + r(x + 2, y, 3, 18, "#a8733c");
  }
  function lantern(x, y) {
    return r(x + 3, y - 6, 2, 6, "#3b2412") + r(x, y, 8, 10, "#2b1b10") + r(x + 1, y + 1, 6, 8, "#ffcf5c") + '<circle cx="' + (x + 4) + '" cy="' + (y + 5) + '" r="14" fill="#ffcf5c" opacity="0.12"/>';
  }
  function flowerPot(x, y) {
    return r(x, y + 6, 12, 8, "#a0522d") + r(x + 1, y, 3, 6, "#3e8e41") + r(x + 5, y - 2, 3, 8, "#3e8e41") + r(x + 8, y + 1, 3, 5, "#3e8e41") +
      r(x + 1, y - 2, 3, 3, "#ff6b8b") + r(x + 5, y - 4, 3, 3, "#ffd166") + r(x + 8, y - 1, 3, 3, "#ff6b8b");
  }

  // ---------------------------------------------------------------- guild front (street, daytime)
  function guildFront() {
    var s = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#cfeeff"/></linearGradient></defs>';
    s += r(0, 0, 320, 180, "url(#sky)");
    // clouds
    s += r(30, 18, 34, 6, "#ffffff") + r(38, 13, 18, 6, "#ffffff") + r(220, 24, 40, 6, "#ffffff") + r(230, 19, 22, 6, "#ffffff");
    // far rooftops
    s += poly("0,92 22,72 44,92", "#9b6a6a") + r(4, 92, 36, 30, "#d9c4a5") + poly("250,90 276,66 302,90", "#7f5b6e") + r(256, 90, 40, 32, "#d6c2a8") + r(296, 80, 24, 42, "#c9b394");
    s += win(14, 100, 8, 9) + win(266, 98, 8, 9) + win(282, 98, 8, 9);
    // guild building
    s += poly("58,70 160,26 262,70", "#8e2f2f") + poly("66,70 160,32 254,70", "#a83a3a");
    for (var ry = 40; ry < 70; ry += 6) s += r(160 - (ry - 32) * 2.3, ry, (ry - 32) * 4.6, 1, "#7a2626");
    s += r(70, 70, 180, 64, "#e8d8b8");
    // timber frame
    s += r(70, 70, 180, 4, "#5a3a22") + r(70, 100, 180, 3, "#5a3a22") + r(70, 70, 4, 64, "#5a3a22") + r(246, 70, 4, 64, "#5a3a22") +
      r(118, 70, 3, 64, "#5a3a22") + r(199, 70, 3, 64, "#5a3a22");
    s += win(82, 78, 14, 14) + win(98, 78, 14, 14) + win(208, 78, 14, 14) + win(226, 78, 14, 14) + win(82, 108, 14, 14) + win(228, 108, 14, 14);
    // big door
    s += r(136, 98, 48, 36, "#4a2c18") + r(139, 101, 20, 33, "#6b3f22") + r(161, 101, 20, 33, "#6b3f22") + r(158, 101, 4, 33, "#2b1a10") +
      r(154, 116, 3, 3, "#ffd166") + r(163, 116, 3, 3, "#ffd166") + poly("132,98 160,84 188,98", "#5a3a22");
    // guild banner + emblem
    s += r(146, 42, 28, 32, "#1e3a8a") + poly("146,74 160,82 174,74", "#1e3a8a") + r(150, 46, 20, 3, "#facc15") +
      poly("160,52 168,58 165,68 155,68 152,58", "#facc15") + r(158, 58, 4, 6, "#1e3a8a");
    s += '<text x="160" y="96" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="800" fill="#facc15" stroke="#3b2412" stroke-width="0.6">กิลด์นักผจญภัย</text>';
    // sign bracket on the right of the door (the shop sign hangs here)
    s += r(250, 84, 30, 3, "#3b2412") + r(277, 84, 3, 8, "#3b2412");
    // street
    s += cobbles(134, 180, "#b8a58c", "#a08d74", "#cbbba3");
    s += r(0, 134, 320, 3, "#7d6b55");
    // props
    s += barrel(42, 116) + barrel(56, 118) + flowerPot(116, 120) + flowerPot(192, 120) + lantern(124, 72) + lantern(188, 72);
    return svg(s);
  }

  // ---------------------------------------------------------------- guild hall (interior, warm light)
  function guildHall() {
    var s = r(0, 0, 320, 180, "#5b3a24");
    // back wall planks
    for (var x = 0; x < 320; x += 16) s += r(x, 0, 15, 118, (x / 16) % 2 ? "#6e4529" : "#764a2c") + r(x + 15, 0, 1, 118, "#4a2c18");
    // beams
    s += r(0, 10, 320, 6, "#3b2412") + r(0, 112, 320, 6, "#3b2412") + r(60, 0, 6, 118, "#3b2412") + r(254, 0, 6, 118, "#3b2412");
    // windows with light
    s += win(20, 34, 24, 28) + win(276, 34, 24, 28);
    s += poly("20,62 44,62 70,180 0,180", "#ffd27a", ' opacity="0.08"') + poly("276,62 300,62 320,180 250,180", "#ffd27a", ' opacity="0.08"');
    // quest board (left)
    s += r(76, 30, 70, 52, "#3b2412") + r(79, 33, 64, 46, "#a0703c");
    var notes = [[83, 37, "#f5ecd7"], [101, 39, "#fde68a"], [119, 36, "#f5ecd7"], [86, 57, "#fecaca"], [106, 58, "#f5ecd7"], [124, 56, "#bbf7d0"]];
    notes.forEach(function (n) { s += r(n[0], n[1], 14, 16, n[2]) + r(n[0] + 2, n[1] + 4, 10, 1, "#8b7355") + r(n[0] + 2, n[1] + 7, 8, 1, "#8b7355") + r(n[0] + 6, n[1] - 1, 2, 2, "#b91c1c"); });
    s += '<text x="111" y="28" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="800" fill="#facc15">บอร์ดเควส</text>';
    // banners
    s += r(168, 18, 18, 30, "#1e3a8a") + poly("168,48 177,54 186,48", "#1e3a8a") + poly("177,24 182,30 180,38 174,38 172,30", "#facc15");
    s += r(230, 18, 16, 26, "#7f1d1d") + poly("230,44 238,50 246,44", "#7f1d1d") + r(236, 24, 4, 12, "#facc15");
    // hanging lantern
    s += lantern(204, 18);
    // reception counter (right)
    s += r(176, 96, 120, 30, "#4a2c18") + r(176, 92, 120, 6, "#8a5a2b") + r(180, 100, 112, 2, "#3b2412") + r(180, 112, 112, 2, "#3b2412");
    s += r(268, 84, 10, 8, "#f5ecd7") + r(254, 86, 10, 6, "#9ca3af") + r(256, 82, 6, 4, "#cbd5e1") + r(186, 84, 6, 8, "#b45309") + r(194, 86, 8, 6, "#fde68a");
    // floor
    s += r(0, 118, 320, 62, "#8a5a2b");
    for (var fy = 124; fy < 180; fy += 9) s += r(0, fy, 320, 1, "#6b4423");
    for (var fx = 10, i = 0; fx < 320; fx += 37, i++) s += r(fx + (i % 2) * 12, 118 + (i % 3) * 9, 1, 9, "#6b4423");
    // tables
    s += r(20, 132, 44, 6, "#5a3a22") + r(24, 138, 4, 14, "#3b2412") + r(56, 138, 4, 14, "#3b2412") + r(30, 126, 6, 6, "#e5e7eb") + r(44, 127, 8, 5, "#f59e0b");
    s += r(118, 140, 40, 6, "#5a3a22") + r(122, 146, 4, 12, "#3b2412") + r(150, 146, 4, 12, "#3b2412") + r(130, 134, 6, 6, "#e5e7eb");
    // shelves with bottles and books (between window and board)
    s += r(150, 60, 14, 2, "#3b2412") + r(150, 72, 14, 2, "#3b2412");
    [["#22c55e", 151], ["#ef4444", 155], ["#3b82f6", 159]].forEach(function (b) { s += r(b[1], 53, 3, 7, b[0]) + r(b[1], 52, 3, 1, "#e5e7eb"); });
    [["#b45309", 151], ["#7c3aed", 154], ["#0f766e", 157], ["#be123c", 160]].forEach(function (b) { s += r(b[1], 64, 3, 8, b[0]); });
    // fireplace (right wall, behind the counter end)
    s += r(296, 70, 24, 48, "#57534e") + r(300, 86, 16, 32, "#1c1917") + r(303, 104, 10, 6, "#f97316") + r(305, 100, 6, 6, "#fbbf24") + r(307, 97, 2, 4, "#fde68a");
    s += '<circle cx="308" cy="106" r="26" fill="#f97316" opacity="0.14"/>';
    // chandelier
    s += r(118, 0, 2, 14, "#2b1b10") + r(104, 14, 30, 3, "#2b1b10") + [106, 117, 128].map(function (cx) {
      return r(cx, 9, 3, 5, "#fde68a") + '<circle cx="' + (cx + 1.5) + '" cy="9" r="7" fill="#fde68a" opacity="0.25"/>';
    }).join("");
    // light pools and shading
    s += '<defs><linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.6" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient></defs>';
    s += '<rect x="0" y="0" width="320" height="118" fill="url(#wallShade)"/>';
    s += '<ellipse cx="236" cy="150" rx="70" ry="14" fill="#ffd27a" opacity="0.10"/>' + '<ellipse cx="40" cy="150" rx="50" ry="10" fill="#ffd27a" opacity="0.10"/>';
    s += r(176, 126, 120, 4, "#000", ' opacity="0.25"');
    s += '<rect x="0" y="0" width="320" height="180" fill="#ffb347" opacity="0.06"/>' + '<rect x="0" y="0" width="320" height="180" fill="url(#vig)"/>';
    return svg(s);
  }

  // The guild front uses the painted town-square art (the guild stands on the square); guildFront() stays as a fallback.
  var PAINTED = { guild_front_drawn: guildFront, guild_hall: guildHall };
  var FILES = {
    guild_front: "assets/bg/bg_plaza.webp",
    plaza: "assets/bg/bg_plaza.webp",
    gate: "assets/bg/bg_depart_crane.webp",
    farm: "assets/bg/bg_slime.webp",
    forest: "assets/bg/bg_gob.webp",
    mountain: "assets/bg/bg_fen.webp",
    fortress: "assets/bg/bg_orc.webp",
    volcano: "assets/bg/bg_dragon.webp"
  };
  var cache = {};

  window.DH.SCENES = {
    keys: Object.keys(PAINTED).concat(Object.keys(FILES)),
    src: function (key) {
      if (FILES[key]) return FILES[key];
      if (!PAINTED[key]) return FILES.plaza;
      if (!cache[key]) cache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(PAINTED[key]());
      return cache[key];
    }
  };
})();
