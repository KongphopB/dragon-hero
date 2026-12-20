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

  // ---------------------------------------------------------------- transparent set pieces (T46)
  // Actors stand on GROUND = 27% from bottom -> y ≈ 131 of 180.
  function setVegRows() {
    var s = "";
    var rows = [118, 127, 136, 145];
    rows.forEach(function (ry, idx) {
      var x0 = 104 - idx * 8, w = 212 + idx * 8;
      s += r(x0, ry, w, 7, "#5b3a22") + r(x0 + 2, ry + 1, w - 4, 2, "#784c2c") + r(x0, ry + 6, w, 2, "#3b2412");
      for (var x = x0 + 10; x < 306; x += 22) {
        if (((x + idx * 7) % 3) === 0) {
          // carrot peeking from soil
          s += r(x + 2, ry - 4, 3, 5, "#22c55e") + r(x + 1, ry - 5, 2, 2, "#4ade80") + r(x + 4, ry - 5, 2, 2, "#15803d");
          s += r(x + 1, ry + 1, 5, 3, "#f97316") + r(x + 2, ry + 1, 2, 1, "#fdba74");
        } else {
          // leafy cabbage
          s += r(x, ry - 5, 11, 8, "#15803d") + r(x + 1, ry - 6, 9, 7, "#22c55e") + r(x + 3, ry - 5, 5, 4, "#86efac") + r(x + 4, ry - 4, 3, 2, "#dcfce7");
        }
      }
    });
    return svg(s);
  }

  function setVegRowsFront() {
    var s = "";
    [14, 54, 246, 286].forEach(function (x, i) {
      var y = i % 2 ? 156 : 160;
      s += r(x - 2, y + 6, 26, 16, "#14532d") + r(x, y, 22, 18, "#15803d") + r(x + 3, y - 2, 16, 14, "#22c55e") +
        r(x + 6, y, 10, 8, "#86efac") + r(x + 8, y + 1, 5, 4, "#dcfce7");
    });
    s += r(118, 166, 12, 14, "#15803d") + r(120, 164, 8, 10, "#4ade80") + r(122, 173, 6, 6, "#f97316");
    s += r(192, 166, 12, 14, "#15803d") + r(194, 164, 8, 10, "#4ade80") + r(195, 173, 6, 6, "#f97316");
    return svg(s);
  }

  function setGooPond() {
    var s = "";
    // Wide shiny green slime pond across x=50..75% (152..246) at ground y≈131
    s += '<ellipse cx="198" cy="136" rx="50" ry="12" fill="#14532d" opacity="0.88"/>';
    s += '<ellipse cx="198" cy="135" rx="46" ry="10" fill="#16a34a" opacity="0.92"/>';
    s += '<ellipse cx="196" cy="134" rx="38" ry="7" fill="#4ade80" opacity="0.9"/>';
    s += r(170, 130, 18, 2, "#bbf7d0") + r(204, 132, 14, 2, "#bbf7d0") + r(184, 137, 10, 2, "#dcfce7");
    s += r(166, 127, 4, 4, "#86efac") + r(167, 128, 2, 1, "#ffffff");
    s += r(222, 129, 5, 5, "#4ade80") + r(223, 130, 2, 2, "#dcfce7");
    s += r(236, 135, 3, 3, "#86efac");
    return svg(s);
  }

  function setWoodBeam() {
    var s = "";
    // Two sturdy posts + top crossbeam (y=20..28) + corner braces + hanging hooks
    s += r(34, 20, 9, 116, "#5a3a22") + r(35, 20, 3, 116, "#7c5130") + r(42, 20, 2, 116, "#3b2412");
    s += r(277, 20, 9, 116, "#5a3a22") + r(278, 20, 3, 116, "#7c5130") + r(285, 20, 2, 116, "#3b2412");
    s += poly("43,28 58,28 43,43", "#4a2c18") + poly("277,28 262,28 277,43", "#4a2c18");
    s += r(26, 20, 268, 8, "#6b4423") + r(26, 20, 268, 2, "#8f5f35") + r(26, 27, 268, 2, "#3b2412");
    [164, 212].forEach(function (hx) { s += r(hx, 28, 4, 5, "#475569") + r(hx + 1, 29, 2, 2, "#94a3b8"); });
    return svg(s);
  }

  function setTreeLift() {
    var s = "";
    // Huge tree trunk on the right (x=256..320)
    s += r(256, 0, 64, 152, "#4a2e1b") + r(258, 0, 14, 152, "#633e24") + r(274, 0, 6, 152, "#3b2412") + r(292, 0, 10, 152, "#5a3820");
    for (var ty = 12; ty < 146; ty += 18) s += r(260, ty, 8, 3, "#3b2412") + r(282, ty + 6, 12, 3, "#2f1b0e");
    // Leafy canopy top-right
    s += r(198, 0, 122, 18, "#14532d") + r(216, 10, 104, 16, "#166534") + r(238, 2, 74, 12, "#22c55e");
    // High wooden platform + diagonal support brace
    s += poly("218,52 256,52 256,82", "#5a3a22") + poly("224,52 256,52 256,74", "#3b2412");
    s += r(192, 44, 68, 8, "#784c2c") + r(192, 44, 68, 2, "#a16b3f") + r(192, 51, 68, 2, "#3b2412");
    // Pulley arm + spoked pulley wheel at platform edge (x≈186, y≈44)
    s += r(176, 36, 26, 4, "#5a3a22") + r(184, 38, 4, 8, "#334155");
    s += '<circle cx="186" cy="46" r="7" fill="#64748b" stroke="#1e293b" stroke-width="2"/>';
    s += '<circle cx="186" cy="46" r="2.5" fill="#cbd5e1"/>';
    // Rope ladder down to the ground (y=52..132)
    s += r(240, 52, 2, 80, "#8b5a2b") + r(252, 52, 2, 80, "#8b5a2b");
    for (var ly = 58; ly <= 128; ly += 10) s += r(239, ly, 16, 3, "#a16b3f") + r(239, ly + 2, 16, 1, "#5a3a22");
    return svg(s);
  }

  function setBranch() {
    var s = "";
    // Thick branch reaching in from top-right (x=156..320, y=18..42)
    s += poly("320,14 320,38 242,36 168,32 164,25 242,24", "#4a2e1b");
    s += poly("320,16 320,24 242,26 168,26 242,22", "#6e4629");
    s += poly("258,34 238,50 232,48 250,34", "#4a2e1b");
    // Foliage tufts around the branch
    s += r(244, 2, 76, 18, "#14532d") + r(212, 8, 92, 14, "#166534") + r(174, 14, 52, 12, "#15803d") +
      r(232, 6, 42, 8, "#22c55e") + r(184, 15, 24, 5, "#4ade80");
    return svg(s);
  }

  function setIceLake() {
    var s = "";
    // Flat frozen lake across the ground (y=124..152) + snow banks at edges
    s += '<ellipse cx="160" cy="138" rx="142" ry="15" fill="#38bdf8" opacity="0.55"/>';
    s += '<ellipse cx="160" cy="137" rx="134" ry="12" fill="#bae6fd" opacity="0.88"/>';
    s += '<ellipse cx="158" cy="135" rx="116" ry="8" fill="#e0f2fe" opacity="0.85"/>';
    // Specular shine bands + dark cracks
    s += poly("72,130 96,130 82,142 58,142", "#ffffff", ' opacity="0.65"');
    s += poly("186,129 216,129 200,143 170,143", "#ffffff", ' opacity="0.55"');
    s += r(114, 134, 18, 1, "#0284c7") + r(132, 135, 10, 1, "#0284c7") + r(126, 136, 1, 5, "#0284c7");
    s += r(222, 136, 16, 1, "#0284c7") + r(236, 134, 8, 1, "#0284c7");
    // Snow banks left & right
    s += '<ellipse cx="28" cy="138" rx="34" ry="10" fill="#e2e8f0"/><ellipse cx="26" cy="135" rx="28" ry="7" fill="#f8fafc"/>';
    s += '<ellipse cx="292" cy="138" rx="34" ry="10" fill="#e2e8f0"/><ellipse cx="294" cy="135" rx="28" ry="7" fill="#f8fafc"/>';
    return svg(s);
  }

  function setRockLedge() {
    var s = "";
    // Overhanging snowy rock ledge from top-left (x=0..150, y=10..48)
    s += poly("0,8 148,18 136,42 82,46 32,56 0,68", "#334155");
    s += poly("0,14 140,22 128,38 74,42 28,50 0,58", "#475569");
    s += poly("0,38 72,42 132,38 136,42 82,46 32,56 0,68", "#1e293b");
    // Snow cap on top
    s += poly("0,6 150,16 144,24 92,22 44,24 0,20", "#f8fafc");
    s += r(16, 20, 62, 3, "#cbd5e1") + r(92, 20, 48, 3, "#cbd5e1");
    // Icicles underneath
    [34, 62, 96, 124].forEach(function (ix, i) {
      var h = i % 2 ? 12 : 8;
      s += poly(ix + ",43 " + (ix + 5) + ",43 " + (ix + 2) + "," + (43 + h), "#bae6fd");
    });
    return svg(s);
  }

  function setRails() {
    var s = "";
    // Wooden sleepers across ground (y=129..139)
    for (var x = 4; x < 276; x += 14) {
      s += r(x, 130, 8, 9, "#5a3a22") + r(x + 1, 130, 6, 2, "#7c5130") + r(x, 138, 8, 2, "#3b2412");
    }
    // Steel twin rail tracks
    s += r(0, 129, 278, 3, "#64748b") + r(0, 129, 278, 1, "#e2e8f0");
    s += r(0, 135, 278, 3, "#475569") + r(0, 135, 278, 1, "#cbd5e1");
    // Broken buffer stop on the right (x=270..290)
    s += r(272, 114, 5, 24, "#5a3a22") + r(273, 114, 2, 24, "#8a5a2b");
    s += poly("272,118 286,128 283,132 272,124", "#4a2c18");
    s += r(268, 120, 14, 4, "#94a3b8") + r(282, 126, 6, 3, "#7c5130") + r(288, 134, 8, 3, "#5a3a22");
    return svg(s);
  }

  function setFortHall() {
    var s = "";
    // Left & right dark stone pillars + top riveted iron beam (y=18..28)
    [10, 284].forEach(function (px) {
      s += r(px, 14, 26, 132, "#334155") + r(px + 2, 14, 6, 132, "#475569") + r(px + 22, 14, 4, 132, "#1e293b");
      s += r(px - 3, 14, 32, 8, "#475569") + r(px - 3, 138, 32, 8, "#1e293b");
      for (var by = 34; by < 136; by += 16) s += r(px, by, 26, 2, "#1e293b");
    });
    // Iron beam across the top
    s += r(8, 18, 304, 10, "#334155") + r(8, 18, 304, 2, "#64748b") + r(8, 27, 304, 2, "#0f172a");
    for (var rx = 20; rx < 304; rx += 22) s += r(rx, 21, 3, 3, "#94a3b8");
    // Hanging iron chain rings
    [156, 200].forEach(function (hx) { s += r(hx, 28, 4, 6, "#64748b") + r(hx + 1, 29, 2, 3, "#0f172a"); });
    return svg(s);
  }

  function setLavaPit() {
    var s = "";
    // Jagged volcanic rock arch spanning above the pit (y=14..36)
    s += poly("48,132 62,48 96,18 224,18 258,48 272,132 250,132 238,54 212,32 108,32 82,54 70,132", "#292524");
    s += poly("66,48 98,20 222,20 254,48 242,50 214,28 106,28 78,50", "#44403c");
    s += r(148, 32, 6, 5, "#78716c") + r(192, 32, 6, 5, "#78716c");
    // Glowing lava pit in the middle of the ground (x=96..224, y=126..152)
    s += '<ellipse cx="160" cy="140" rx="64" ry="15" fill="#1c1917"/>';
    s += '<ellipse cx="160" cy="140" rx="58" ry="12" fill="#dc2626"/>';
    s += '<ellipse cx="160" cy="139" rx="48" ry="9" fill="#f97316"/>';
    s += '<ellipse cx="160" cy="138" rx="34" ry="5" fill="#facc15"/>';
    s += r(132, 136, 12, 2, "#fef08a") + r(176, 138, 14, 2, "#fef08a");
    s += '<circle cx="144" cy="133" r="2.5" fill="#fde047"/><circle cx="182" cy="134" r="2" fill="#f97316"/>';
    s += '<ellipse cx="160" cy="138" rx="70" ry="22" fill="#f97316" opacity="0.14"/>';
    return svg(s);
  }

  function setCliffPulley() {
    var s = "";
    // Snowy cliff drop-off on the right (x=224..320 drops into a misty pale chasm) + pulley post at edge
    s += poly("224,132 320,132 320,180 214,180", "#1e293b", ' opacity="0.88"');
    s += poly("228,136 320,136 320,180 224,180", "#0f172a", ' opacity="0.72"');
    s += '<ellipse cx="274" cy="164" rx="52" ry="18" fill="#cbd5e1" opacity="0.22"/>';
    s += poly("196,130 232,130 224,142 190,142", "#e2e8f0") + r(198, 128, 32, 4, "#f8fafc");
    // Timber pulley gallows at cliff edge (wheel centered at 232, 114 -> cutscene [72.5, 22])
    s += r(216, 108, 6, 26, "#4a2c18") + r(217, 108, 2, 26, "#7c5130");
    s += r(214, 108, 22, 4, "#5a3a22") + poly("220,112 228,112 220,120", "#3b2412");
    s += '<circle cx="232" cy="114" r="6" fill="#64748b" stroke="#0f172a" stroke-width="2"/>';
    s += '<circle cx="232" cy="114" r="2" fill="#e2e8f0"/>';
    return svg(s);
  }

  function setBankRoad() {
    var s = "";
    // Volcanic banked cliff road tilting upward to the right (~15 deg bank)
    s += poly("0,152 320,104 320,168 0,180", "#292524", ' opacity="0.92"');
    s += poly("0,152 320,104 320,122 0,166", "#57534e", ' opacity="0.95"');
    s += poly("0,151 320,103 320,107 0,155", "#a8a29e", ' opacity="0.85"');
    // Banked shoulder stone markers on high right edge
    [72, 136, 200, 264].forEach(function (rx) {
      var ry = Math.round(151 - rx * 0.15);
      s += r(rx, ry - 6, 7, 7, "#44403c") + r(rx + 1, ry - 6, 5, 2, "#78716c");
    });
    return svg(s);
  }

  var SETS = {
    veg_rows: setVegRows,
    veg_rows_front: setVegRowsFront,
    goo_pond: setGooPond,
    wood_beam: setWoodBeam,
    tree_lift: setTreeLift,
    branch: setBranch,
    ice_lake: setIceLake,
    rock_ledge: setRockLedge,
    rails: setRails,
    fort_hall: setFortHall,
    lava_pit: setLavaPit,
    cliff_pulley: setCliffPulley,
    bank_road: setBankRoad
  };

  // The guild front uses the painted town-square art (the guild stands on the square); guildFront() stays as a fallback.
  var PAINTED = { guild_front_drawn: guildFront, guild_hall: guildHall };
  var FILES = {
    guild_front: "assets/bg/bg_plaza.webp",
    plaza: "assets/bg/bg_plaza.webp",
    gate: "assets/bg/bg_depart_crane.webp",
    farm: "assets/bg/bg_slime.webp",
    forest: "assets/bg/bg_gob.webp",
    mountain: "assets/bg/bg_snow_peak.webp",
    fortress: "assets/bg/bg_orc.webp",
    volcano: "assets/bg/bg_dragon.webp"
  };
  var cache = {};
  var setCache = {};

  window.DH.SCENES = {
    keys: Object.keys(PAINTED).concat(Object.keys(FILES)),
    setKeys: Object.keys(SETS),
    src: function (key) {
      if (FILES[key]) return FILES[key];
      if (!PAINTED[key]) return FILES.plaza;
      if (!cache[key]) cache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(PAINTED[key]());
      return cache[key];
    },
    set: function (key) {
      if (!SETS[key]) return null;
      if (!setCache[key]) setCache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(SETS[key]());
      return setCache[key];
    }
  };
})();
