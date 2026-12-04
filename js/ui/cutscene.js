// Cutscene player (lead 2026-11-30): plays a scripted scene like a short video — a background, actors who walk and
// talk, subtitles with a voice, camera moves, effects — then calls onDone. Single-player only; works from file://.
//   DH.Cutscene.play(steps, { hero: { look, job, name }, onDone })
// Steps (run in order; { par: [...] } runs a group at the same time):
//   { bg: key }                         background from DH.SCENES (fades; clears sets, ropes, fx)
//   { set: key, front: true|false }     transparent set piece from DH.SCENES.set(key) behind or in front of actors
//   { add: id, kind: "hero"|"npc"|"prop"|"mon", ref, x, face: "l"|"r", size, y, rot }
//   { remove: id }      { face: id, dir }      { rot: id, to: deg, ms }
//   { walk: id, to: x, ms, thenFace }   { move: id, to: x, ms, y, drag: id|[ids], pose: "lean"|"pull" }
//   { rope: id, from: A, to: B, kind: "rope"|"chain"|"goo" }   { unrope: id }
//   { say: id, text, vo }                speech with subtitle + voice (id = actor or NPC id; "narr" = narrator)
//   { emote: id, icon }   { title: text, sub }   { wait: ms }   { shake: ms }
//   { anim: id, name: "hop"|"bounce"|"push"|"wiggle"|"shiver"|"nod"|"munch"|"lean"|"pull"|"flinch", ms }
//   { cam: { zoom, x } }  { fx: "sparkle"|"dust"|"stamp"|"card"|"goo", x, y, text }
// Voice: DH.Voice (browser speech; a recorded file in DH.VOICE_FILES[vo] wins when present).
(function (global) {
  var DH = global.DH = global.DH || {};

  // ---------------------------------------------------------------- voice
  var PROFILES = {
    narr: { pitch: 0.95, rate: 0.95 }, hero: { pitch: 1.05, rate: 1.0 },
    mew: { pitch: 1.35, rate: 1.05 }, brun: { pitch: 0.55, rate: 0.88 }, uncle_goat: { pitch: 0.75, rate: 0.92 },
    cheche: { pitch: 1.25, rate: 1.15 }, silver_fox: { pitch: 1.0, rate: 1.0 }, silver_owl: { pitch: 1.15, rate: 0.95 },
    silver_rhino: { pitch: 0.65, rate: 0.9 }, monster: { pitch: 0.5, rate: 0.9 }
  };
  var thVoice = null;
  function pickVoice() {
    if (!global.speechSynthesis) return null;
    var vs = global.speechSynthesis.getVoices() || [];
    var th = vs.filter(function (v) { return /^th/i.test(v.lang); });
    // prefer "natural"/online voices when the browser has them
    thVoice = th.filter(function (v) { return /natural|online|premwadee|niwat|google/i.test(v.name); })[0] || th[0] || null;
    return thVoice;
  }
  if (global.speechSynthesis) { pickVoice(); global.speechSynthesis.onvoiceschanged = pickVoice; }

  var currentAudio = null;
  DH.Voice = {
    available: function () { return !!(thVoice || pickVoice()); },
    stop: function () {
      if (global.speechSynthesis) global.speechSynthesis.cancel();
      if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    },
    // Resolves when the line has been spoken (or straight away when muted / no voice).
    speak: function (text, who, vo) {
      DH.Voice.stop();
      var on = !(DH.SFX && DH.SFX.isEnabled) || DH.SFX.isEnabled();
      return new Promise(function (resolve) {
        if (!on) return resolve(false);
        var file = vo && DH.VOICE_FILES && DH.VOICE_FILES[vo];
        if (file) {
          currentAudio = new Audio(file);
          currentAudio.onended = function () { resolve(true); };
          currentAudio.onerror = function () { resolve(false); };
          currentAudio.play().catch(function () { resolve(false); });
          return;
        }
        if (!global.speechSynthesis || !DH.Voice.available()) return resolve(false);
        var u = new SpeechSynthesisUtterance(text.replace(/["“”]/g, ""));
        var p = PROFILES[who] || PROFILES.narr;
        u.voice = thVoice; u.lang = "th-TH"; u.pitch = p.pitch; u.rate = p.rate;
        u.onend = function () { resolve(true); };
        u.onerror = function () { resolve(false); };
        global.speechSynthesis.speak(u);
        // some browsers never fire onend: fall back to a reading-time timer
        setTimeout(function () { resolve(true); }, 1500 + text.length * 120);
      });
    }
  };

  // ---------------------------------------------------------------- player
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sleep(ms, run) { return new Promise(function (res) { var t = setTimeout(res, ms); run.timers.push(t); }); }

  function actorHtml(a, opts, walking) {
    if (a.kind === "hero") return DH.Avatar.render(opts.hero.look, opts.hero.job, { walking: walking, xl: true, noPet: false });
    if (a.kind === "npc") {
      var n = DH.NPCS && DH.NPCS.list[a.ref];
      return n ? DH.Avatar.render(n.look, n.job, { walking: walking, xl: true, noPet: true, noWeapon: !n.armed }) : "";
    }
    if (a.kind === "prop") {
      var src = DH.PROP_SPRITES && DH.PROP_SPRITES[a.ref];
      return src ? '<img class="cs-prop" src="' + src + '" alt="">' : "";
    }
    if (a.kind === "mon") return DH.Screens && DH.Screens.kit ? DH.Screens.kit.monsterHtml(a.ref, "anim-mon-idle") : "";
    return "";
  }

  function nameOf(id, run) {
    if (id === "narr") return "";
    if (id === "hero") return run.opts.hero.name;
    var a = run.actors[id];
    var ref = a && a.kind === "npc" ? a.ref : id;
    var n = DH.NPCS && DH.NPCS.list[ref];
    return n ? n.name : (a && a.name) || "";
  }
  function portraitOf(id, run) {
    if (id === "narr") return "";
    if (id === "hero") return '<span class="npc-portrait is-sm">' + DH.Avatar.render(run.opts.hero.look, run.opts.hero.job, { still: true, noPet: true }) + '</span>';
    var a = run.actors[id];
    var ref = a && a.kind === "npc" ? a.ref : id;
    return DH.NPCS ? DH.NPCS.portraitHtml(ref, { size: "sm" }) : "";
  }
  function voiceKey(id, run) {
    if (id === "narr" || id === "hero") return id;
    var a = run.actors[id];
    if (a && a.kind === "mon") return "monster";
    return a && a.kind === "npc" ? a.ref : id;
  }

  var GROUND = 27;
  var SVG_NS = "http://www.w3.org/2000/svg";
  function reducedMotion() {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function place(a) {
    a.el.style.left = a.x + "%";
    // scripts give y = 12 for "standing on the ground"; the ground line sits above the subtitle box (26%)
    a.el.style.bottom = (GROUND + ((a.y != null ? a.y : 12) - 12)) + "%";
    a.el.style.setProperty("--s", a.size || 1);
    a.el.style.setProperty("--dir", a.face === "l" ? -1 : 1);
    a.el.style.setProperty("--rot", (a.rot || 0) + "deg");
    a.el.classList.toggle("face-l", a.face === "l");
    a.el.classList.toggle("is-air", a.kind === "prop" && (a.y != null ? a.y : 12) > 18);
  }

  function spawnFx(run, kind, x, y, text, ms) {
    var f = el("div", "cs-fx fx-" + kind, text ? DH.esc(text) : "");
    f.style.left = (x != null ? x : 50) + "%";
    f.style.bottom = (y != null ? y : 30) + "%";
    run.root.querySelector(".cs-world").appendChild(f);
    var t = setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, ms || 1600);
    run.timers.push(t);
  }

  function clearRopes(run) {
    run.ropes = {};
    if (run.ropeSvg) while (run.ropeSvg.firstChild) run.ropeSvg.removeChild(run.ropeSvg.firstChild);
  }

  function ropePoint(end, run, wRect) {
    if (Array.isArray(end)) {
      var by = GROUND + ((end[1] != null ? end[1] : 12) - 12);
      return [end[0], 100 - by];
    }
    var a = run.actors[end];
    if (!a || !a.el) return null;
    if (wRect && wRect.width > 0 && wRect.height > 0) {
      var body = a.el.querySelector(".cs-body") || a.el;
      var r = body.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        var isChar = a.kind === "hero" || a.kind === "npc";
        var xFrac = isChar ? (a.face === "l" ? 0.38 : 0.62) : 0.5;
        var yFrac = isChar ? 0.52 : 0.14;
        return [
          ((r.left + r.width * xFrac - wRect.left) / wRect.width) * 100,
          ((r.top + r.height * yFrac - wRect.top) / wRect.height) * 100
        ];
      }
    }
    var ay = GROUND + ((a.y != null ? a.y : 12) - 12);
    return [a.x, 100 - (ay + (a.kind === "hero" || a.kind === "npc" ? 10 : 14))];
  }

  function syncRopes(run) {
    if (!run.ropeSvg) return;
    var keys = Object.keys(run.ropes);
    if (!keys.length) return;
    var world = run.root.querySelector(".cs-world");
    var wRect = world ? world.getBoundingClientRect() : null;
    keys.forEach(function (id) {
      var rp = run.ropes[id];
      var p1 = ropePoint(rp.from, run, wRect);
      var p2 = ropePoint(rp.to, run, wRect);
      if (!p1 || !p2) { rp.line.style.display = "none"; return; }
      rp.line.style.display = "";
      rp.line.setAttribute("x1", p1[0].toFixed(2));
      rp.line.setAttribute("y1", p1[1].toFixed(2));
      rp.line.setAttribute("x2", p2[0].toFixed(2));
      rp.line.setAttribute("y2", p2[1].toFixed(2));
    });
  }

  function runStep(st, run) {
    if (run.done) return Promise.resolve();
    var R = run.root;
    if (st.par) return Promise.all(st.par.map(function (s) { return runStep(s, run); }));
    if (st.bg) {
      var bg = R.querySelector(".cs-bg");
      bg.style.opacity = 0;
      // a new place: effects, set pieces, and ropes from the last one go away
      Array.prototype.forEach.call(R.querySelectorAll(".cs-fx, .cs-set"), function (f) { f.parentNode.removeChild(f); });
      clearRopes(run);
      return sleep(250, run).then(function () { bg.src = DH.SCENES.src(st.bg); bg.style.opacity = 1; return sleep(350, run); });
    }
    if (st.set) {
      var src = DH.SCENES && DH.SCENES.set ? DH.SCENES.set(st.set) : null;
      if (!src) return Promise.resolve();
      var img = el("img", "cs-set" + (st.front ? " is-front" : ""));
      img.src = src; img.alt = "";
      R.querySelector(".cs-world").appendChild(img);
      return Promise.resolve();
    }
    if (st.add) {
      var a = { id: st.add, kind: st.kind, ref: st.ref, x: st.x != null ? st.x : 50, y: st.y, face: st.face || "r", size: st.size || 1, name: st.name, rot: st.rot || 0 };
      a.el = el("div", "cs-actor kind-" + st.kind, '<div class="cs-shadow"></div><div class="cs-body">' + actorHtml(a, run.opts, false) + '</div>');
      if (st.kind !== "prop") {
        a.el.style.setProperty("--br-dur", (1.6 + Math.random() * 0.6).toFixed(2) + "s");
        a.el.style.setProperty("--br-del", (-Math.random() * 2.2).toFixed(2) + "s");
      }
      run.actors[st.add] = a;
      R.querySelector(".cs-world").appendChild(a.el);
      place(a);
      a.el.classList.add("cs-in");
      return sleep(st.wait || 0, run);
    }
    if (st.remove) {
      var ra = run.actors[st.remove];
      if (ra) { ra.el.classList.add("cs-out"); delete run.actors[st.remove]; setTimeout(function () { if (ra.el.parentNode) ra.el.parentNode.removeChild(ra.el); }, 400); }
      return Promise.resolve();
    }
    if (st.face) { var fa = run.actors[st.face]; if (fa) { fa.face = st.dir; place(fa); } return Promise.resolve(); }
    if (st.rot) {
      var rta = run.actors[st.rot];
      if (!rta) return Promise.resolve();
      var rms = st.ms || 500;
      var rb = rta.el.querySelector(".cs-body");
      if (rb) rb.style.transition = "transform " + rms + "ms ease-in-out";
      rta.rot = st.to != null ? st.to : 0;
      place(rta);
      return sleep(rms, run).then(function () { if (rb) rb.style.transition = ""; });
    }
    if (st.rope) {
      if (run.ropeSvg) {
        if (run.ropes[st.rope] && run.ropes[st.rope].line.parentNode) run.ropes[st.rope].line.parentNode.removeChild(run.ropes[st.rope].line);
        var ln = document.createElementNS(SVG_NS, "line");
        ln.setAttribute("class", "cs-rope rope-" + (st.kind || "rope"));
        ln.setAttribute("vector-effect", "non-scaling-stroke");
        run.ropeSvg.appendChild(ln);
        run.ropes[st.rope] = { id: st.rope, from: st.from, to: st.to, kind: st.kind || "rope", line: ln };
        syncRopes(run);
      }
      return Promise.resolve();
    }
    if (st.unrope) {
      var ur = run.ropes[st.unrope];
      if (ur) { if (ur.line.parentNode) ur.line.parentNode.removeChild(ur.line); delete run.ropes[st.unrope]; }
      return Promise.resolve();
    }
    if (st.walk || st.move) {
      var wa = run.actors[st.walk || st.move];
      if (!wa) return Promise.resolve();
      var ms = st.ms || 1200;
      var dx = st.to - wa.x;
      var walking = !!st.walk && (wa.kind === "hero" || wa.kind === "npc");
      if (st.walk && dx !== 0) { wa.face = dx < 0 ? "l" : "r"; }
      if (walking) wa.el.querySelector(".cs-body").innerHTML = actorHtml(wa, run.opts, true);
      if (wa.kind === "mon" || wa.kind === "prop") wa.el.classList.add("is-moving");
      var ease = reducedMotion() ? "linear" : "ease-in-out";
      wa.el.style.transition = "left " + ms + "ms " + ease + ", bottom " + ms + "ms " + ease;

      // Draggers move alongside the prop with walk frames + lean/pull pose
      var dragIds = st.drag ? (Array.isArray(st.drag) ? st.drag : [st.drag]) : [];
      var draggers = [];
      dragIds.forEach(function (did) {
        var da = run.actors[did];
        if (!da) return;
        var isPull = st.pose === "pull" || (st.pose !== "lean" && dx !== 0 && ((dx > 0 && da.x > wa.x) || (dx < 0 && da.x < wa.x)));
        var poseCls = isPull ? "cs-a-pull" : "cs-a-lean";
        if (dx !== 0) da.face = isPull ? (da.x > wa.x ? "l" : "r") : (dx < 0 ? "l" : "r");
        if (da.kind === "hero" || da.kind === "npc") da.el.querySelector(".cs-body").innerHTML = actorHtml(da, run.opts, true);
        da.el.classList.add(poseCls);
        da.el.style.transition = "left " + ms + "ms " + ease + ", bottom " + ms + "ms " + ease;
        da.x = da.x + dx;
        if (st.y != null && da.kind === "prop") da.y = st.y;
        place(da);
        draggers.push({ actor: da, cls: poseCls });
      });

      // Dust puffs under a moving ground prop every ~400ms
      var dustTimer = null;
      if (wa.kind === "prop" && Math.abs(dx) > 1 && !reducedMotion()) {
        var startX = wa.x, startY = wa.y != null ? wa.y : 12, t0 = Date.now();
        var puff = function () {
          if (run.done) return;
          var frac = Math.min(1, (Date.now() - t0) / ms);
          spawnFx(run, "dust", startX + dx * frac, GROUND + (startY - 12), "", 900);
        };
        puff();
        dustTimer = setInterval(puff, 400);
        run.timers.push(dustTimer);
      }

      wa.x = st.to; if (st.y != null) wa.y = st.y;
      place(wa);
      return sleep(ms, run).then(function () {
        if (dustTimer) clearInterval(dustTimer);
        wa.el.style.transition = "";
        wa.el.classList.remove("is-moving");
        if (walking) wa.el.querySelector(".cs-body").innerHTML = actorHtml(wa, run.opts, false);
        if (st.thenFace) { wa.face = st.thenFace; place(wa); }
        draggers.forEach(function (d) {
          d.actor.el.style.transition = "";
          d.actor.el.classList.remove(d.cls);
          if (d.actor.kind === "hero" || d.actor.kind === "npc") d.actor.el.querySelector(".cs-body").innerHTML = actorHtml(d.actor, run.opts, false);
          if (st.thenFace) { d.actor.face = st.thenFace; place(d.actor); }
        });
      });
    }
    if (st.say || st.narr) return say(st.say || "narr", st.say ? st.text : st.narr, st.vo, run);
    if (st.emote) {
      var ea = run.actors[st.emote];
      if (ea) {
        var b = el("div", "cs-emote", st.icon);
        ea.el.appendChild(b);
        setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, st.ms || 1400);
      }
      return sleep(st.wait || 0, run);
    }
    if (st.title) {
      var t = R.querySelector(".cs-title");
      t.innerHTML = '<div class="cs-title-main">' + DH.esc(st.title) + '</div>' + (st.sub ? '<div class="cs-title-sub">' + DH.esc(st.sub) + '</div>' : "");
      t.classList.add("on");
      var p = st.vo || st.speak ? DH.Voice.speak(st.speak || st.title, "narr", st.vo) : Promise.resolve();
      return Promise.all([p, sleep(st.ms || 2400, run)]).then(function () { t.classList.remove("on"); return sleep(500, run); });
    }
    if (st.shake) { R.classList.add("cs-shake"); return sleep(st.shake, run).then(function () { R.classList.remove("cs-shake"); }); }
    if (st.anim) {
      var aa = run.actors[st.anim];
      if (!aa) return Promise.resolve();
      aa.el.classList.add("cs-a-" + st.name);
      return sleep(st.ms || 700, run).then(function () { aa.el.classList.remove("cs-a-" + st.name); });
    }
    if (st.cam) {
      var w = R.querySelector(".cs-cam");
      w.style.transform = "scale(" + (st.cam.zoom || 1) + ") translateX(" + (st.cam.x || 0) + "%)";
      return sleep(st.ms || 0, run);
    }
    if (st.fx) {
      spawnFx(run, st.fx, st.x, st.y, st.text, st.ms);
      return sleep(st.wait || 0, run);
    }
    if (st.wait) return sleep(st.wait, run);
    return Promise.resolve();
  }

  // One subtitle line: typewriter + voice; the player taps to finish the line, then taps (or waits) to go on.
  function say(id, text, vo, run) {
    var R = run.root, box = R.querySelector(".cs-sub");
    box.querySelector(".cs-face").innerHTML = portraitOf(id, run);
    var nm = nameOf(id, run);
    box.querySelector(".cs-name").textContent = nm;
    box.classList.toggle("is-narr", id === "narr");
    var tx = box.querySelector(".cs-text");
    tx.textContent = "";
    box.classList.add("on");
    var spk = run.actors[id];
    if (spk) spk.el.classList.add("is-talking");
    return new Promise(function (resolve) {
      var i = 0, typing = true, voiceDone = false, finished = false;
      var tick = setInterval(function () {
        i += 2; tx.textContent = text.slice(0, i);
        if (i >= text.length) { clearInterval(tick); typing = false; maybeAuto(); }
      }, 28);
      run.timers.push(tick);
      function end() {
        if (finished) return;
        finished = true; clearInterval(tick); DH.Voice.stop();
        if (spk) spk.el.classList.remove("is-talking");
        run.tap = null; resolve();
      }
      function maybeAuto() {
        if (typing || !voiceDone || finished) return;
        var t = setTimeout(end, 700); run.timers.push(t);
      }
      DH.Voice.speak(text, voiceKey(id, run), vo).then(function (spoke) {
        if (!spoke) { var t = setTimeout(function () { voiceDone = true; maybeAuto(); }, Math.max(1600, text.length * 55)); run.timers.push(t); }
        else { voiceDone = true; maybeAuto(); }
      });
      run.tap = function () {
        if (typing) { clearInterval(tick); typing = false; tx.textContent = text; return; }
        end();
      };
    });
  }

  DH.Cutscene = {
    playing: false,
    play: function (steps, opts) {
      opts = opts || {};
      var root = el("div", "cs-overlay",
        '<div class="cs-stage">' +
          '<div class="cs-cam"><img class="cs-bg" alt=""><div class="cs-world"></div></div>' +
          '<div class="cs-title"></div>' +
          '<div class="cs-sub"><div class="cs-face"></div><div class="cs-lines"><b class="cs-name"></b><div class="cs-text"></div></div><div class="cs-next">▼</div></div>' +
          '<button type="button" class="cs-skip">ข้าม ▶▶</button>' +
        '</div>');
      document.body.appendChild(root);
      document.body.classList.add("cs-open");
      var ropeSvg = document.createElementNS(SVG_NS, "svg");
      ropeSvg.setAttribute("class", "cs-ropes");
      ropeSvg.setAttribute("viewBox", "0 0 100 100");
      ropeSvg.setAttribute("preserveAspectRatio", "none");
      root.querySelector(".cs-world").appendChild(ropeSvg);
      var run = { root: root, opts: opts, actors: {}, ropes: {}, ropeSvg: ropeSvg, timers: [], raf: 0, done: false, tap: null };
      DH.Cutscene.playing = true;
      function tickRopes() {
        if (run.done) return;
        syncRopes(run);
        if (global.requestAnimationFrame) run.raf = global.requestAnimationFrame(tickRopes);
      }
      if (global.requestAnimationFrame) run.raf = global.requestAnimationFrame(tickRopes);
      function finish() {
        if (run.done) return;
        run.done = true;
        if (run.raf && global.cancelAnimationFrame) global.cancelAnimationFrame(run.raf);
        run.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
        DH.Voice.stop();
        root.classList.add("cs-closing");
        setTimeout(function () {
          if (root.parentNode) root.parentNode.removeChild(root);
          document.body.classList.remove("cs-open");
          DH.Cutscene.playing = false;
          if (opts.onDone) opts.onDone();
        }, 350);
      }
      root.querySelector(".cs-skip").onclick = function (e) { e.stopPropagation(); finish(); };
      root.onclick = function () { if (run.tap) run.tap(); };
      var chain = Promise.resolve();
      steps.forEach(function (st) { chain = chain.then(function () { return runStep(st, run); }); });
      chain.then(function () { return sleep(300, run); }).then(finish, finish);
      return { skip: finish };
    }
  };
})(window);
