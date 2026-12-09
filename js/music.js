// Per-world WebAudio chiptune soundtrack (T33 / c04).
// Zero audio files — works offline from file://. Loaded by index.html and classroom/host.html ONLY (never phones).
(function (global) {
  var DH = global.DH = global.DH || {};

  // MIDI note number -> frequency in Hz (A4 = 69 = 440 Hz). 0 = rest.
  function midiHz(n) { return n > 0 ? 440 * Math.pow(2, (n - 69) / 12) : 0; }

  // 5 distinct short looping RPG chiptune tracks (16 sixteenth/eighth steps per bar x 2 bars = 32 steps).
  // lead: MIDI notes (0 = rest), bass: MIDI notes (0 = rest), wave: lead oscillator type.
  var TRACKS = {
    slime: {
      name: "Meadow Slime",
      bpm: 124,
      wave: "square",
      lead: [72,0,76,79, 84,0,79,76, 77,0,81,79, 76,0,74,0, 72,0,76,79, 81,84,79,0, 74,77,76,74, 72,0,0,0],
      bass: [48,0,55,0, 48,0,55,0, 53,0,57,0, 55,0,50,0, 48,0,55,0, 53,0,57,0, 55,0,50,55, 48,0,55,0]
    },
    goblin: {
      name: "Dusk Goblin Woods",
      bpm: 132,
      wave: "square",
      lead: [69,72,76,0, 75,76,72,0, 74,0,72,71, 69,0,64,0, 69,72,76,79, 76,0,74,72, 71,74,72,71, 69,0,0,0],
      bass: [45,0,52,0, 45,0,52,0, 50,0,48,0, 45,0,52,0, 45,0,52,0, 48,0,50,0, 52,0,50,47, 45,0,52,0]
    },
    fenrir: {
      name: "Glowing Mushroom Forest",
      bpm: 138,
      wave: "triangle",
      lead: [76,0,79,83, 81,0,79,76, 74,0,78,81, 79,0,76,0, 76,79,83,86, 83,0,81,79, 78,81,79,78, 76,0,0,0],
      bass: [52,52,0,59, 52,0,55,0, 50,50,0,57, 52,0,59,0, 48,48,0,55, 50,0,57,0, 54,0,59,54, 52,0,59,0]
    },
    orc: {
      name: "Volcanic Orc Fortress",
      bpm: 126,
      wave: "sawtooth",
      lead: [62,62,0,65, 69,0,67,65, 64,0,62,60, 62,0,0,0, 62,65,69,70, 69,0,67,65, 64,67,65,64, 62,0,0,0],
      bass: [38,38,45,38, 38,0,45,0, 41,41,48,41, 38,0,45,38, 46,46,45,43, 41,0,45,0, 40,40,45,40, 38,38,45,0]
    },
    dragon: {
      name: "Dragon Lair Boss",
      bpm: 148,
      urgentBpm: 184,
      wave: "sawtooth",
      lead: [72,0,75,79, 78,79,75,72, 74,0,77,80, 79,0,75,74, 72,75,79,84, 83,84,79,75, 74,77,79,83, 84,0,79,0],
      bass: [48,48,55,48, 48,48,55,51, 50,50,56,50, 55,55,50,47, 48,48,55,48, 44,44,51,44, 46,46,53,46, 48,55,48,0]
    }
  };

  var STINGERS = {
    victory: [
      { n: 72, b: 60, t: 0.00, d: 0.13 },
      { n: 76, b: 64, t: 0.13, d: 0.13 },
      { n: 79, b: 67, t: 0.26, d: 0.13 },
      { n: 84, b: 60, t: 0.40, d: 0.22 },
      { n: 79, b: 67, t: 0.63, d: 0.12 },
      { n: 84, b: 72, t: 0.76, d: 0.55 }
    ],
    defeat: [
      { n: 67, b: 48, t: 0.00, d: 0.20 },
      { n: 65, b: 46, t: 0.22, d: 0.20 },
      { n: 63, b: 44, t: 0.44, d: 0.22 },
      { n: 62, b: 43, t: 0.68, d: 0.24 },
      { n: 60, b: 36, t: 0.94, d: 0.60 }
    ]
  };

  var ctx = null;
  var master = null;
  var unlocked = false;
  var desired = { world: null, urgent: false };
  var playing = { world: null, urgent: false };
  var stepIdx = 0;
  var timer = 0;
  var lastStinger = null;
  var lastStingerPhase = null;

  function isEnabled() {
    return !DH.SFX || DH.SFX.isEnabled();
  }

  function tempoFor(world, urgent) {
    var tr = TRACKS[world] || TRACKS.slime;
    if (urgent) return tr.urgentBpm || Math.round(tr.bpm * 1.24);
    return tr.bpm;
  }

  function ensureAudio() {
    if (!unlocked || !isEnabled()) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.setValueAtTime(0.055, ctx.currentTime);
        master.connect(ctx.destination);
      } catch (e) {
        ctx = null;
        master = null;
        return null;
      }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume().catch(function () {}); } catch (e) {}
    }
    return ctx;
  }

  function note(c, freq, start, dur, wave, vol) {
    if (!c || !master || !freq) return;
    try {
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = wave || "square";
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, start + Math.max(0.04, dur));
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    } catch (e) { /* never crash if audio node fails */ }
  }

  function stopLoop() {
    if (timer) { clearInterval(timer); timer = 0; }
    playing.world = null;
    playing.urgent = false;
  }

  function startLoop() {
    stopLoop();
    if (!desired.world || !isEnabled() || !unlocked) return;
    var tr = TRACKS[desired.world];
    if (!tr) return;
    var c = ensureAudio();
    if (!c) return;
    playing.world = desired.world;
    playing.urgent = !!desired.urgent;
    var bpm = tempoFor(playing.world, playing.urgent);
    // 8th-note step duration in ms (2 steps per beat)
    var stepMs = Math.round(60000 / bpm / 2);
    var stepSec = stepMs / 1000;

    function tick() {
      if (!isEnabled() || !playing.world) { stopLoop(); return; }
      var ac = ensureAudio();
      if (!ac || ac.state === "suspended") return;
      var i = stepIdx % tr.lead.length;
      var lNote = tr.lead[i];
      var bNote = tr.bass[i];
      var now = ac.currentTime + 0.01;
      if (lNote) {
        var shift = playing.urgent ? 12 : 0;
        note(ac, midiHz(lNote + (playing.urgent && i % 4 === 0 ? shift : 0)), now, stepSec * 0.82, tr.wave, playing.urgent ? 0.52 : 0.44);
      }
      if (bNote) {
        note(ac, midiHz(bNote), now, stepSec * 0.9, "triangle", 0.62);
      }
      stepIdx = (stepIdx + 1) % tr.lead.length;
    }

    tick();
    timer = setInterval(tick, stepMs);
  }

  function unlock() {
    unlocked = true;
    if (ctx && ctx.state === "suspended") {
      try { ctx.resume().catch(function () {}); } catch (e) {}
    }
    if (desired.world && !playing.world && isEnabled()) {
      startLoop();
    }
  }

  if (global.addEventListener) {
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
      global.addEventListener(ev, unlock, { passive: true });
    });
  }

  function play(world, opts) {
    var w = TRACKS[world] ? world : null;
    var urgent = !!(opts && opts.urgent);
    lastStingerPhase = null;
    if (!w) { stop(); return; }
    if (desired.world === w && desired.urgent === urgent && (playing.world === w || !unlocked || !isEnabled())) return;
    var sameWorld = desired.world === w;
    desired.world = w;
    desired.urgent = urgent;
    if (!sameWorld) stepIdx = 0;
    if (unlocked && isEnabled()) startLoop();
  }

  function stop() {
    desired.world = null;
    desired.urgent = false;
    stopLoop();
  }

  function stinger(kind) {
    var seq = STINGERS[kind];
    if (!seq) return;
    stop();
    lastStinger = kind;
    if (!unlocked || !isEnabled()) return;
    var c = ensureAudio();
    if (!c || c.state === "suspended") return;
    var base = c.currentTime + 0.02;
    seq.forEach(function (ev) {
      note(c, midiHz(ev.n), base + ev.t, ev.d, kind === "victory" ? "square" : "sawtooth", 0.55);
      if (ev.b) note(c, midiHz(ev.b), base + ev.t, ev.d, "triangle", 0.55);
    });
  }

  function syncMute(on) {
    if (!on) {
      if (master && ctx) {
        try { master.gain.setValueAtTime(0.0001, ctx.currentTime); } catch (e) {}
      }
      stopLoop();
    } else {
      if (master && ctx) {
        try { master.gain.setValueAtTime(0.055, ctx.currentTime); } catch (e) {}
      }
      if (desired.world && unlocked) startLoop();
    }
  }

  // Background music is OFF for now (owner 2026-12-09: it starts and stops between questions and gets
  // annoying). Sound effects are separate (js/sfx.js) and stay on. To bring the music back, set this to
  // true (or call DH.Music.setOn(true)).
  var BGM_ON = false;

  // Sync music to the active game phase & monster (called from single-player render & classroom host show).
  var PLAY_PHASES = { ENCOUNTER: 1, QUESTION: 1, REVEAL: 1, OUTCOME: 1, BATTLE: 1, BOARD: 1, MON_DEFEAT: 1, MON_ESCAPE: 1 };
  function sync(phase, monster) {
    if (!BGM_ON) { stop(); return; }
    if (phase === "VICTORY" || phase === "DEFEAT") {
      var kind = phase === "VICTORY" ? "victory" : "defeat";
      if (lastStingerPhase !== phase) {
        lastStingerPhase = phase;
        stinger(kind);
      }
      return;
    }
    lastStingerPhase = null;
    if (PLAY_PHASES[phase] && monster && monster.id) {
      var urgent = !!(monster.isBoss && monster.maxHp > 0 && monster.hp > 0 && (monster.hp / monster.maxHp) < 0.3);
      play(monster.id, { urgent: urgent });
    } else {
      stop();
    }
  }

  DH.Music = {
    TRACKS: TRACKS,
    STINGERS: STINGERS,
    tempoFor: tempoFor,
    play: play,
    stop: stop,
    stinger: stinger,
    sync: sync,
    syncMute: syncMute,
    unlock: unlock,
    isOn: function () { return BGM_ON; },
    setOn: function (on) { BGM_ON = !!on; if (!BGM_ON) stop(); },
    getState: function () {
      return {
        desiredWorld: desired.world,
        desiredUrgent: desired.urgent,
        playingWorld: playing.world,
        playingUrgent: playing.urgent,
        armed: !!(desired.world && !playing.world),
        unlocked: unlocked,
        muted: !isEnabled(),
        lastStinger: lastStinger
      };
    }
  };
})(window);
