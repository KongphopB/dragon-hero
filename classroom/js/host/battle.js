// Teacher screen, BATTLE:
// - Solo team mode: up to 5 students strike / take counter-attacks one by one.
// - Party v2 mode: teamWaves animate as clustered party waves under a team banner (~1.1 s each,
//   total BATTLE <= 9 s) with combined damage & golden COMBO burst, Lone Wolf wave last.
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var timers = [];
  var STEP_HIT = 850, STEP_MISS = 1450;

  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function hitFxCls(job) {
    if (job === "knight") return "fx-slam";
    if (job === "mage") return "fx-magic";
    if (job === "priest") return "fx-magic fx-holy";
    if (job === "archer") return "fx-ranged";
    return "fx-" + DH.Avatar.attackStyle(job);
  }
  function makeSparks(n) {
    var out = '<span class="flash"></span>';
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      var dist = 54 + Math.random() * 64;
      var dx = Math.round(Math.cos(ang) * dist);
      var dy = Math.round(Math.sin(ang) * dist);
      var sz = Math.round(8 + Math.random() * 7);
      var rot = Math.round((Math.random() - 0.5) * 360);
      var del = (Math.random() * 0.08).toFixed(2);
      out += '<i class="spark" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--sz:' + sz + 'px;--rot:' + rot + 'deg;--del:' + del + 's"></i>';
    }
    return out;
  }
  function makeStyleFx(cls) {
    var html = "";
    if (cls.indexOf("fx-ranged") >= 0) {
      var rows = [[-30, -26, 11], [-14, -20, 8], [2, -14, 5], [16, -24, 10], [-22, -18, 7]];
      rows.forEach(function (r, idx) {
        html += '<span class="volley-arrow" style="--ay:' + r[0] + 'px;--asy:' + r[1] + 'px;--arot:' + r[2] + 'deg;--adel:' + (idx * 0.045).toFixed(3) + 's"></span>';
      });
    } else if (cls.indexOf("fx-magic") >= 0) {
      html += '<span class="magic-circle"></span><span class="magic-burst"></span>';
    } else if (cls.indexOf("fx-slam") >= 0) {
      html += '<span class="slash"></span>';
      for (var j = 0; j < 6; j++) {
        var dx = Math.round((j < 3 ? -1 : 1) * (42 + Math.random() * 68));
        var dy = Math.round(-16 - Math.random() * 34);
        var sz = Math.round(8 + Math.random() * 7);
        var rot = Math.round((j < 3 ? -1 : 1) * (120 + Math.random() * 180));
        html += '<span class="debris" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--sz:' + sz + 'px;--rot:' + rot + 'deg"></span>';
      }
    } else {
      html += '<span class="slash"></span><span class="slash slash-2"></span><span class="slash slash-3"></span>';
    }
    return html;
  }

  function monFx() {
    var w = K.$("hgWorld"), mon = w.querySelector(".monster-obj");
    if (!mon) return;
    var k = K.scale(), wr = w.getBoundingClientRect(), r = mon.getBoundingClientRect();
    w.style.setProperty("--mon-fx-x", Math.round((r.left + r.width * 0.42 - wr.left) / k) + "px");
    w.style.setProperty("--mon-fx-y", Math.round((r.top + r.height * 0.5 - wr.top) / k) + "px");
    var monH = r.height / Math.max(0.25, k);
    w.style.setProperty("--mon-fx-s", Math.max(0.85, Math.min(1.45, monH / 165)).toFixed(2));
  }
  function heroFx(hero) {
    var w = K.$("hgWorld"), k = K.scale(), wr = w.getBoundingClientRect(), r = hero.querySelector(".avatar-stack").getBoundingClientRect();
    w.style.setProperty("--hero-fx-x", Math.round((r.left + r.width * 0.55 - wr.left) / k) + "px");
    w.style.setProperty("--hero-fx-y", Math.round((r.top + r.height * 0.5 - wr.top) / k) + "px");
  }
  function flashMonster(delayMs) {
    if (reducedMotion()) return;
    later(delayMs, function () {
      var slot = K.$("hgWorld") && K.$("hgWorld").querySelector(".monster-slot");
      if (!slot) return;
      slot.classList.add("is-mon-flash");
      later(60, function () { if (slot) slot.classList.remove("is-mon-flash"); });
    });
  }
  function critPunch(delayMs) {
    if (reducedMotion()) return;
    later(delayMs, function () {
      var root = K.$("hgRoot");
      if (root) {
        var fl = document.createElement("div");
        fl.className = "crit-screen-flash";
        root.appendChild(fl);
        later(100, function () { fl.remove(); });
        var wrap = root.querySelector(".hg-world-wrap");
        if (wrap) {
          wrap.classList.remove("crit-zoom-punch");
          void wrap.offsetWidth;
          wrap.classList.add("crit-zoom-punch");
          later(200, function () { wrap.classList.remove("crit-zoom-punch"); });
        }
      }
    });
  }
  function hurtScreen(delayMs, heroEls) {
    if (reducedMotion()) return;
    later(delayMs, function () {
      var root = K.$("hgRoot");
      if (root) {
        var vig = document.createElement("div");
        vig.className = "hurt-vignette";
        root.appendChild(vig);
        later(320, function () { vig.remove(); });
      }
      (heroEls || []).forEach(function (h) {
        if (!h) return;
        h.classList.remove("is-flinch");
        void h.offsetWidth;
        h.classList.add("is-flinch");
        later(460, function () { h.classList.remove("is-flinch"); });
      });
    });
  }
  function impact(cls) {
    var fx = K.$("hgFx");
    if (!fx) return;
    var d = document.createElement("div");
    d.className = "impact-fx " + cls;
    if (cls.indexOf("on-mon") >= 0) d.style.setProperty("--fx-s", "var(--mon-fx-s, 1)");
    d.innerHTML = makeStyleFx(cls) + '<span class="ring"></span><span class="ring ring-2"></span>' + makeSparks(14);
    fx.appendChild(d);
    setTimeout(function () { d.remove(); }, 1800);
  }
  function ultCutIn(ult, extraCount, fallbackLook) {
    var root = K.$("hgRoot");
    var uDef = ult && DH.ULTIMATES[ult.job];
    if (!root || !uDef) return;
    var look = ult.look || fallbackLook || (DH.AVATAR && DH.AVATAR.normalize ? DH.AVATAR.normalize({}, ult.job) : null);
    var heroHtml = (look && DH.Avatar) ? DH.Avatar.render(look, ult.job, { xl: true, still: true }) : "";
    var wrap = document.createElement("div");
    wrap.className = "ult-cutin";
    wrap.style.setProperty("--ult", uDef.color);
    wrap.innerHTML =
      '<div class="ult-dim"></div>' +
      '<div class="ult-band">' +
        '<div class="ult-speed"></div>' +
        '<div class="ult-hero">' + heroHtml + '</div>' +
        '<div class="ult-label">' +
          (ult.name ? '<div class="ult-who">' + K.esc(ult.name) + (extraCount > 0 ? ' +' + extraCount : '') + '</div>' : '') +
          '<div class="ult-name">' + uDef.icon + ' ' + K.esc(uDef.name) + '!</div>' +
        '</div>' +
      '</div>' +
      '<div class="ult-white"></div>';
    root.appendChild(wrap);
    later(1140, function () { wrap.remove(); });
  }
  function comboBurst(mult) {
    var fx = K.$("hgFx");
    if (!fx) return;
    var n = Math.max(1, Number(mult) || 1);
    var sc = (1 + Math.min(n - 1, 5) * 0.14).toFixed(2);
    var hot = n >= 4 ? " is-c4" : (n >= 3 ? " is-c3" : "");
    var wrap = document.createElement("div");
    wrap.className = "hg-combo-wrap";
    wrap.innerHTML = '<div class="hg-combo-flash"></div><div class="hg-combo-burst is-combo-scaled' + hot + '" style="--combo-s:' + sc + '">⚡ COMBO ×' + mult + '!</div>';
    fx.appendChild(wrap);
    later(1000, function () { wrap.remove(); });
  }
  function monImpactCls(m) {
    if (m.id === "dragon") return " fx-dragon-fire";
    if (m.id === "goblin" || m.id === "fenrir") return " fx-mon-slash";
    return " fx-slam";
  }

  // HP bar shows the monster's health before this round until the blows land.
  function barWithHp(v, hp) {
    var m = v.monster;
    if (!m) return;
    K.bar(Object.assign({}, v, { monster: Object.assign({}, m, { hp: hp }) }));
  }
  function barBefore(v) {
    var b = v.battle, m = v.monster;
    var hp = (b && b.hpBefore != null) ? b.hpBefore : Math.min(m.maxHp, m.hp + (b ? b.total : 0));
    barWithHp(v, hp);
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
      var lastMonPop = 0;
      // an ultimate in this round: anime cut-in across the whole screen (1.1 s)
      if (b.ults && b.ults.length) {
        var u0 = b.ults[0];
        var match = (b.attackers || []).concat(v.party || []).filter(function (p) { return p && (p.id === u0.id || p.name === u0.name); })[0];
        ultCutIn(u0, b.ults.length - 1, match && match.look);
        t += 1100;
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
              var firstHitCls = null;
              (w.members || []).forEach(function (mem, mi) {
                var h = heroes[mi];
                if (!h || mem.hit === false) return;
                var style = DH.Avatar.attackStyle(mem.job);
                if (!firstHitCls) firstHitCls = hitFxCls(mem.job);
                h.classList.add("anim-atk", "atk-" + style, "is-acting");
              });
              var isWaveCrit = (w.crits || 0) > 0;
              K.restartMonsterAnim(isWaveCrit ? "anim-mon-crit" : "anim-mon-hurt");
              var ww = K.$("hgWorld");
              if (ww) {
                if (isWaveCrit) { ww.classList.remove("shake-crit"); void ww.offsetWidth; ww.classList.add("shake-crit"); critPunch(420); }
                if (DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww, 420, 80);
              }
              flashMonster(420);
              later(420, function () { if (DH.SFX && DH.SFX.hit) DH.SFX.hit(); });
              impact("on-mon " + (firstHitCls || "fx-melee"));
              if (w.combo > 0) comboBurst(w.combo);
              later(440, function () {
                var mon = K.$("hgWorld").querySelector(".monster-obj");
                var lbl = (isWaveCrit ? '<span class="crit-tag">⚡ CRIT!</span> ' : "") + "+" + w.dmg.toLocaleString() + (w.combo ? " ⚡" : "");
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
              hurtScreen(520, Array.prototype.slice.call(heroes));
              later(520, function () { if (DH.SFX && DH.SFX.hurt) DH.SFX.hurt(); });
              impact("on-hero" + monImpactCls(m));
              later(500, function () { K.pop(heroes[0], "💥 พลาด", "is-miss"); });
            }
          });
          if (w.dmg > 0) lastMonPop = Math.max(lastMonPop, t + 440);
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
                if (a.crit) { ww2.classList.remove("shake-crit"); void ww2.offsetWidth; ww2.classList.add("shake-crit"); critPunch(460); }
                if (DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) DH.Screens.kit.hitStop(ww2, 460, 80);
              }
              flashMonster(460);
              later(460, function () { if (DH.SFX && DH.SFX.hit) DH.SFX.hit(); });
              impact("on-mon " + hitFxCls(a.job));
              if (a.card) K.pop(h, DH.CARDS[a.card].icon, "is-card");
              later(520, function () {
                var mon = K.$("hgWorld").querySelector(".monster-obj");
                K.pop(mon, (a.crit ? '<span class="crit-tag">⚡ CRIT!</span> ' : "") + "+" + a.dmg.toLocaleString(), a.crit ? "is-hit is-crit" : "is-hit");
                K.pop(h, "⚡ " + a.secs + " วิ", "is-fast");
              });
            });
            lastMonPop = Math.max(lastMonPop, t + 520);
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
              hurtScreen(560, [h]);
              later(560, function () { if (DH.SFX && DH.SFX.hurt) DH.SFX.hurt(); });
              impact("on-hero" + monImpactCls(m));
              later(650, function () { K.pop(h, "💥 พลาด" + (a.streakBroken ? " 💔🔥" + a.streakBroken : ""), "is-miss"); });
            });
            t += STEP_MISS;
          }
        });
      }

      // total damage goes in the middle, bigger, after the per-hero pops fade
      var totalAt = Math.max(t + 150, lastMonPop ? lastMonPop + 1050 : 0);
      if (b.total > 0) {
        later(totalAt, function () {
          var mon = K.$("hgWorld").querySelector(".monster-obj");
          K.pop(mon, "-" + b.total.toLocaleString(), "is-total");
        });
      }
      later(t + 150, function () {
        var mon = K.$("hgWorld").querySelector(".monster-obj");
        var healAmt = (b.healed != null) ? b.healed : (b.effect && b.effect.type === "heal" ? b.effect.amount : 0);
        var hasHeal = !!(b.effect && b.effect.type === "heal" && m.hp > 0 && healAmt > 0);
        if (hasHeal && b.hpAfterHit != null) barWithHp(v, b.hpAfterHit);
        else K.bar(v);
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
          '<span>' + (m.hp <= 0 ? 'มอนสเตอร์ล้มแล้ว!' : 'มอนสเตอร์เหลือ HP ' + (hasHeal && b.hpAfterHit != null ? b.hpAfterHit : m.hp).toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อในด่านนี้') + '</span>',
          m.hp <= 0 ? "is-good" : "");
        if (hasHeal) {
          later(700, function () {
            var monNow = K.$("hgWorld") && K.$("hgWorld").querySelector(".monster-obj");
            if (monNow) K.pop(monNow, "+" + healAmt.toLocaleString() + " 💧", "is-heal");
            var fill = K.$("hgHp") && K.$("hgHp").querySelector(".hg-hp-track i");
            if (fill) {
              fill.classList.add("is-heal-flash");
              later(800, function () { if (fill) fill.classList.remove("is-heal-flash"); });
            }
            K.bar(v);
            var whyNote = b.effect.why === "ฟื้นตัว" ? "ทั้งห้องตอบถูกครบไม่ถึงครึ่ง" : "ทั้งห้องทำดาเมจไม่ถึงเป้า";
            K.caption('💧 <b>' + K.esc(b.effect.why || "ฟื้นตัว") + '!</b> ' + whyNote + ' · มอนฟื้น +' + healAmt.toLocaleString() + ' HP' +
              '<span>มอนสเตอร์เหลือ HP ' + m.hp.toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อในด่านนี้</span>',
              "is-warn");
          });
        }
      });
    },
    leave: function () {
      timers.forEach(clearTimeout);
      timers = [];
      var root = K.$("hgRoot");
      if (root) root.querySelectorAll(".ult-cutin, .crit-screen-flash, .hurt-vignette").forEach(function (el) { el.remove(); });
      var fill = K.$("hgHp") && K.$("hgHp").querySelector(".hg-hp-track i");
      if (fill) fill.classList.remove("is-heal-flash");
      var party = K.$("hgParty");
      if (party) party.classList.remove("is-wave-cluster");
    }
  });
})();
