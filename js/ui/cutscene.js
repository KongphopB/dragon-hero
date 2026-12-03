// Cutscene player (lead 2026-11-30): plays a scripted scene like a short video — a background, actors who walk and
// talk, subtitles with a voice, camera moves, effects — then calls onDone. Single-player only; works from file://.
//   DH.Cutscene.play(steps, { hero: { look, job, name }, onDone })
// Steps (run in order; { par: [...] } runs a group at the same time):
//   { bg: key }                         background from DH.SCENES (fades)
//   { add: id, kind: "hero"|"npc"|"prop"|"mon", ref, x, face: "l"|"r", size, y }
//   { remove: id }      { face: id, dir }      { walk: id, to: x, ms }      { move: id, to: x, ms, y }
//   { say: id, text, vo }                speech with subtitle + voice (id = actor or NPC id; "narr" = narrator)
//   { emote: id, icon }   { title: text, sub }   { wait: ms }   { shake: ms }   { anim: id, name, ms }
//   { cam: { zoom, x } }  { fx: "sparkle"|"dust"|"stamp", x, y, text }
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
  function place(a) {
    a.el.style.left = a.x + "%";
    // scripts give y = 12 for "standing on the ground"; the ground line sits above the subtitle box (26%)
    a.el.style.bottom = (GROUND + ((a.y != null ? a.y : 12) - 12)) + "%";
    a.el.style.setProperty("--s", a.size || 1);
    a.el.classList.toggle("face-l", a.face === "l");
  }

  function runStep(st, run) {
    if (run.done) return Promise.resolve();
    var R = run.root;
    if (st.par) return Promise.all(st.par.map(function (s) { return runStep(s, run); }));
    if (st.bg) {
      var bg = R.querySelector(".cs-bg");
      bg.style.opacity = 0;
      // a new place: effects from the last one (puddles, dust) go away
      Array.prototype.forEach.call(R.querySelectorAll(".cs-fx"), function (f) { f.parentNode.removeChild(f); });
      return sleep(250, run).then(function () { bg.src = DH.SCENES.src(st.bg); bg.style.opacity = 1; return sleep(350, run); });
    }
    if (st.add) {
      var a = { id: st.add, kind: st.kind, ref: st.ref, x: st.x != null ? st.x : 50, y: st.y, face: st.face || "r", size: st.size || 1, name: st.name };
      a.el = el("div", "cs-actor kind-" + st.kind, '<div class="cs-body">' + actorHtml(a, run.opts, false) + '</div>');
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
    if (st.walk || st.move) {
      var wa = run.actors[st.walk || st.move];
      if (!wa) return Promise.resolve();
      var ms = st.ms || 1200;
      var walking = !!st.walk && (wa.kind === "hero" || wa.kind === "npc");
      if (st.walk && st.to !== wa.x) { wa.face = st.to < wa.x ? "l" : "r"; }
      if (walking) wa.el.querySelector(".cs-body").innerHTML = actorHtml(wa, run.opts, true);
      wa.el.style.transition = "left " + ms + "ms linear, bottom " + ms + "ms ease-out";
      wa.x = st.to; if (st.y != null) wa.y = st.y;
      place(wa);
      return sleep(ms, run).then(function () {
        wa.el.style.transition = "";
        if (walking) wa.el.querySelector(".cs-body").innerHTML = actorHtml(wa, run.opts, false);
        if (st.thenFace) { wa.face = st.thenFace; place(wa); }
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
      var f = el("div", "cs-fx fx-" + st.fx, st.text ? DH.esc(st.text) : "");
      f.style.left = (st.x != null ? st.x : 50) + "%"; f.style.bottom = (st.y != null ? st.y : 30) + "%";
      R.querySelector(".cs-world").appendChild(f);
      setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, st.ms || 1600);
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
      var run = { root: root, opts: opts, actors: {}, timers: [], done: false, tap: null };
      DH.Cutscene.playing = true;
      function finish() {
        if (run.done) return;
        run.done = true;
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
