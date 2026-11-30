// Teacher screen, BATTLE:
// - Solo team mode: up to 5 students strike / take counter-attacks one by one.
// - Party v2 mode: teamWaves animate as clustered party waves under a team banner (~1.1 s each,
//   total BATTLE <= 9 s) with combined damage & golden COMBO burst, Lone Wolf wave last.
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var timers = [];
  var STEP_HIT = 850, STEP_MISS = 1450;
  var SPARKS = '<span class="flash"></span>' + new Array(9).join('<i class="spark"></i>');

  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }

  function monFx() {
    var w = K.$("hgWorld"), mon = w.querySelector(".monster-obj");
    if (!mon) return;
    var k = K.scale(), wr = w.getBoundingClientRect(), r = mon.getBoundingClientRect();
    w.style.setProperty("--mon-fx-x", Math.round((r.left + r.width * 0.42 - wr.left) / k) + "px");
    w.style.setProperty("--mon-fx-y", Math.round((r.top + r.height * 0.5 - wr.top) / k) + "px");
  }
  function heroFx(hero) {
    var w = K.$("hgWorld"), k = K.scale(), wr = w.getBoundingClientRect(), r = hero.querySelector(".avatar-stack").getBoundingClientRect();
    w.style.setProperty("--hero-fx-x", Math.round((r.left + r.width * 0.55 - wr.left) / k) + "px");
    w.style.setProperty("--hero-fx-y", Math.round((r.top + r.height * 0.5 - wr.top) / k) + "px");
  }
  function impact(cls) {
    var fx = K.$("hgFx");
    var d = document.createElement("div");
    d.className = "impact-fx " + cls;
    d.innerHTML = '<span class="slash"></span><span class="slash slash-2"></span><span class="ring"></span><span class="ring ring-2"></span>' + SPARKS;
    fx.appendChild(d);
    setTimeout(function () { d.remove(); }, 1800);
  }
  function comboBurst(mult) {
    var fx = K.$("hgFx");
    if (!fx) return;
    var wrap = document.createElement("div");
    wrap.className = "hg-combo-wrap";
    wrap.innerHTML = '<div class="hg-combo-flash"></div><div class="hg-combo-burst">⚡ COMBO ×' + mult + '!</div>';
    fx.appendChild(wrap);
    later(1000, function () { wrap.remove(); });
  }
  function monImpactCls(m) {
    if (m.id === "dragon") return " fx-dragon-fire";
    if (m.id === "goblin" || m.id === "fenrir") return " fx-mon-slash";
    return " fx-slam";
  }

  // HP bar shows the monster's health before this round until the blows land.
  function barBefore(v) {
    var m = v.monster;
    var shown = Object.assign({}, v, { monster: Object.assign({}, m, { hp: Math.min(m.maxHp, m.hp + v.battle.total) }) });
    K.bar(shown);
  }

  function renderWave(party, w) {
    var members = (w.members || []).map(function (m) {
      return Object.assign({}, m, { loneWolf: !!w.loneWolf });
    });
    var title = w.loneWolf ? "🐺 ฉายเดี่ยว" : "🛡️ " + K.esc(w.name);
    var bannerCls = "hg-wave-banner" + (w.loneWolf ? " is-wolf" : "") + (w.combo ? " is-combo" : "");
    party.classList.add("is-wave-cluster");
    party.innerHTML = '<div class="' + bannerCls + '">' + title + (w.combo ? ' <b>×' + w.combo + '</b>' : '') + '</div>' +
      K.partyHtml(members);
    var heroes = party.querySelectorAll(".hg-hero");
    heroes.forEach(function (h) { h.style.setProperty("--dash", K.gapTo(h) + "px"); });
    return heroes;
  }

  DH.HostGame.scene("BATTLE", {
    enter: function (v) {
      timers.forEach(clearTimeout);
      timers = [];
      var b = v.battle, m = v.monster;
      var useWaves = v.team === "party" && b.teamWaves && b.teamWaves.length > 0;
      barBefore(v);
      K.setMonsterAnim("anim-mon-idle");
      var party = K.$("hgParty");
      party.classList.remove("is-wave-cluster");
      K.setButtons("ถัดไป ▶");
      if (v.team === "party" && v.partyEvents && v.partyEvents.length) {
        var L = K.layer();
        L.className = "hg-layer hg-battle-ev";
        L.innerHTML = '<div class="hp-callouts">' + v.partyEvents.map(function (e, idx) {
          return '<div class="hp-ev is-' + K.esc(e.type || "info") + '" style="animation-delay:' + (idx * 0.12) + 's">' + K.esc(e.text) + '</div>';
        }).join("") + '</div>';
      }

      var t = useWaves ? 350 : 450;
      // an ultimate in this round: a flash and its name across the screen first
      if (b.ults && b.ults.length) {
        var u0 = DH.ULTIMATES[b.ults[0].job];
        K.$("hgFx").insertAdjacentHTML("beforeend", '<div class="ult-flash" style="--ult:' + u0.color + '"></div><div class="ult-banner" style="--ult:' + u0.color + '">' + u0.icon + ' ' + u0.name + (b.ults.length > 1 ? ' +' + (b.ults.length - 1) : '') + '!</div>');
        t += 850;
      }
      if (b.meteor) later(Math.max(50, t - 250), function () { K.$("hgFx").insertAdjacentHTML("beforeend", '<div class="meteor-fx"><span></span></div>'); });

      if (useWaves) {
        // Pre-mount first wave so the battlefield is populated immediately before the first dash.
        renderWave(party, b.teamWaves[0]);
        monFx();
        var waveStep = b.teamWaves.length <= 4 ? 1150 : 1050;
        b.teamWaves.forEach(function (w, wi) {
          later(t, function () {
            var heroes = wi === 0 ? party.querySelectorAll(".hg-hero") : renderWave(party, w);
            monFx();
            if (w.dmg > 0) {
              var firstHit = null;
              (w.members || []).forEach(function (mem, mi) {
                var h = heroes[mi];
                if (!h || mem.hit === false) return;
                var style = DH.Avatar.attackStyle(mem.job);
                if (!firstHit) firstHit = style;
                h.classList.add("anim-atk", "atk-" + style, "is-acting");
              });
              var isWaveCrit = (w.crits || 0) > 0;
              K.restartMonsterAnim(isWaveCrit ? "anim-mon-crit" : "anim-mon-hurt");
              var ww = K.$("hgWorld");
              if (ww) {
                if (isWaveCrit) { ww.classList.remove("shake-crit"); void ww.offsetWidth; ww.classList.add("shake-crit"); }
                if (DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww, 420, 80);
              }
              later(420, function () { if (DH.SFX && DH.SFX.hit) DH.SFX.hit(); });
              impact("on-mon fx-" + (firstHit || "slash"));
              if (w.combo > 0) comboBurst(w.combo);
              later(440, function () {
                var mon = K.$("hgWorld").querySelector(".monster-obj");
                var lbl = (isWaveCrit ? "⚡ CRIT! " : "") + "+" + w.dmg.toLocaleString() + (w.combo ? " ⚡" : "");
                K.pop(mon, lbl, isWaveCrit ? "is-hit is-crit" : (w.combo ? "is-hit is-combo-pop" : "is-hit"));
              });
            } else if (heroes.length) {
              var slot = K.$("hgWorld").querySelector(".monster-slot");
              slot.style.setProperty("--dash", K.gapTo(heroes[0]) + "px");
              heroFx(heroes[0]);
              heroes.forEach(function (h) { h.classList.add("anim-hurt", "is-acting"); });
              K.restartMonsterAnim("anim-mon-lunge");
              var wwMiss = K.$("hgWorld");
              if (wwMiss && DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(wwMiss, 520, 80);
              later(520, function () { if (DH.SFX && DH.SFX.hurt) DH.SFX.hurt(); });
              impact("on-hero" + monImpactCls(m));
              later(500, function () { K.pop(heroes[0], "💥 พลาด", "is-miss"); });
            }
          });
          t += waveStep;
        });
      } else {
        party.innerHTML = K.partyHtml(b.attackers);
        if (!b.attackers.length) {
          K.caption('😶 ไม่มีใครส่งคำตอบทัน<span>มอนสเตอร์ยังไม่เสียเลือด</span>', "is-warn");
        }
        var heroes = party.querySelectorAll(".hg-hero");
        // each hero dashes exactly to the monster
        heroes.forEach(function (h) { h.style.setProperty("--dash", K.gapTo(h) + "px"); });
        monFx();
        b.attackers.forEach(function (a, i) {
          var h = heroes[i];
          if (a.hit) {
            later(t, function () {
              var style = DH.Avatar.attackStyle(a.job);
              h.classList.add("anim-atk", "atk-" + style, "is-acting");
              K.restartMonsterAnim(a.crit ? "anim-mon-crit" : "anim-mon-hurt");
              var ww2 = K.$("hgWorld");
              if (ww2) {
                if (a.crit) { ww2.classList.remove("shake-crit"); void ww2.offsetWidth; ww2.classList.add("shake-crit"); }
                if (DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww2, 460, 80);
              }
              later(460, function () { if (DH.SFX && DH.SFX.hit) DH.SFX.hit(); });
              impact("on-mon fx-" + style);
              if (a.card) K.pop(h, DH.CARDS[a.card].icon, "is-card");
              later(520, function () {
                var mon = K.$("hgWorld").querySelector(".monster-obj");
                K.pop(mon, (a.crit ? "⚡ CRIT! " : "") + "+" + a.dmg.toLocaleString(), a.crit ? "is-hit is-crit" : "is-hit");
                K.pop(h, "⚡ " + a.secs + " วิ", "is-fast");
              });
            });
            t += STEP_HIT;
          } else {
            later(t, function () {
              var slot = K.$("hgWorld").querySelector(".monster-slot");
              slot.style.setProperty("--dash", K.gapTo(h) + "px");
              heroFx(h);
              h.classList.add("anim-hurt", "is-acting");
              K.restartMonsterAnim("anim-mon-lunge");
              var ww3 = K.$("hgWorld");
              if (ww3 && DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww3, 560, 80);
              later(560, function () { if (DH.SFX && DH.SFX.hurt) DH.SFX.hurt(); });
              impact("on-hero" + monImpactCls(m));
              later(650, function () { K.pop(h, "💥 พลาด" + (a.streakBroken ? " 💔🔥" + a.streakBroken : ""), "is-miss"); });
            });
            t += STEP_MISS;
          }
        });
      }

      // total damage, HP drop, maybe a boss phase change or the monster falling
      later(t + 150, function () {
        var mon = K.$("hgWorld").querySelector(".monster-obj");
        if (b.total > 0) K.pop(mon, "-" + b.total.toLocaleString(), "is-total");
        if (b.effect && b.effect.type === "heal" && m.hp > 0) later(700, function () { K.pop(mon, "+" + b.effect.amount.toLocaleString() + " 💧", "is-heal"); });
        K.bar(v);
        if (m.hp <= 0) K.setMonsterAnim("anim-mon-dead");
        else K.setMonsterAnim("anim-mon-idle");
        if (b.phaseUp) {
          var w = K.$("hgFx");
          w.insertAdjacentHTML("beforeend", '<div class="phase-up-flash"></div><div class="phase-up-banner">🔥 มังกรโกรธจัด! <b>เข้าสู่เฟส ' + b.phaseUp + '</b><span>' +
            (b.phaseUp === 3 ? 'เกล็ดลุกเป็นไฟ ใกล้ล้มแล้ว สู้ต่อ!' : 'มังกรเริ่มเคลื่อนไหวเร็วขึ้น!') + '</span></div>');
          var bg = K.$("hgWorld").querySelector(".scene-bg");
          if (bg) bg.style.filter = m.phase === 3 ? "brightness(0.62) contrast(1.15) saturate(1.25)" : "sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
        }
        K.caption('⚔️ ทั้งห้องสร้างดาเมจรวม <b>' + b.total.toLocaleString() + '</b>' +
          (b.effect && b.effect.type === "heal" ? ' · 💧 มอนฟื้น +' + b.effect.amount.toLocaleString() : '') +
          '<span>' + (m.hp <= 0 ? 'มอนสเตอร์ล้มแล้ว!' : 'มอนสเตอร์เหลือ HP ' + m.hp.toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อในด่านนี้') + '</span>',
          m.hp <= 0 ? "is-good" : "");
      });
    },
    leave: function () {
      timers.forEach(clearTimeout);
      timers = [];
      var party = K.$("hgParty");
      if (party) party.classList.remove("is-wave-cluster");
    }
  });
})();
