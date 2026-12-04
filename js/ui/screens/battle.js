// BATTLE: the attack animation for the answer just given — hero hits (dash or projectile) or the
// monster counter-attacks, plus card / ultimate / intent effects and the dragon phase-up banner.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  function reducedMotion() {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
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
    } else if (cls.indexOf("fx-melee") >= 0 || cls.indexOf("fx-mon-slash") >= 0) {
      html += '<span class="slash"></span><span class="slash slash-2"></span><span class="slash slash-3"></span>';
    }
    return html;
  }

  DH.Screens.scene("BATTLE", {
    html: function (g, charDraft) {
      var r2 = g.lastRes;
      var out = r2.outcome;
      // A meteor still lands on a wrong answer, so the monster gets hit either way.
      var hitMon = (out === "correct" || out === "partial") || r2.meteor > 0;
      var shielded = out === "shielded";
      var atkStyle = DH.Avatar.attackStyle(charDraft.job);
      var fxCls = hitFxCls(charDraft.job);
      var isCrit = hitMon && !!r2.crit;
      var wTier = DH.Combat ? DH.Combat.weaponTier(g.streak || 0) : "iron";
      var anim = hitMon ? "anim-atk atk-" + atkStyle : (shielded ? "anim-block" : "anim-hurt");
      var monAnim = hitMon ? (g.monster.hp <= 0 ? "anim-mon-dead" : (isCrit ? "anim-mon-crit" : "anim-mon-hurt")) : "anim-mon-lunge";
      var pop = hitMon
        ? '<div class="actor-dmg ' + (isCrit ? 'is-crit' : 'ok') + '">' + (isCrit ? '⚡ CRIT! +' : '+') + r2.dmg + ' ⚔️</div>'
        : (shielded ? '<div class="actor-dmg" style="color:#60a5fa">🛡️ ป้องกัน!</div>'
          : '<div class="actor-dmg bad">' + (r2.heartsLost ? '💥 -' + r2.heartsLost + ' ❤️' : '💥') + (r2.streakBroken ? ' <span class="streak-crack-pop">💔 🔥' + r2.streakBroken + '</span>' : '') + '</div>');
      var ultDef = r2.ult ? DH.ULTIMATES[r2.ult] : null;
      var ultHtml = ultDef
        ? '<div class="ult-cutin" style="--ult:' + ultDef.color + '">' +
            '<div class="ult-dim"></div>' +
            '<div class="ult-band"><div class="ult-speed"></div>' +
              '<div class="ult-hero">' + DH.Avatar.render(charDraft.look, charDraft.job, { xl: true, still: true }) + '</div>' +
              '<div class="ult-label"><div class="ult-who">' + DH.esc(charDraft.name) + '</div><div class="ult-name">' + ultDef.icon + ' ' + DH.esc(ultDef.name) + '!</div></div>' +
            '</div>' +
            '<div class="ult-white"></div>' +
          '</div>'
        : '';
      var tacticFx =
        ultHtml +
        (r2.meteor ? '<div class="meteor-fx"><span></span></div>' : '') +
        (r2.effect && r2.effect.type === "heal" ? '<div class="mon-heal-pop">+' + r2.effect.amount + ' 💧</div>' : '') +
        (r2.effect && r2.effect.type === "stolen" ? '<div class="steal-fx">' + DH.CARDS[r2.effect.card].icon + '</div>' : '') +
        (r2.effect && r2.effect.type === "pierced" ? '<div class="pierce-fx">🔨 ทะลุการ์ด!</div>' : '') +
        (r2.card && !ultDef ? '<div class="card-cast kind-' + DH.CARDS[r2.card].kind + '">' + DH.CARDS[r2.card].icon + '</div>' : '');
      var sparks = makeSparks(14);
      // Hit effects land where the blow connects: on the monster when we hit, on the hero when it hits us.
      var m2 = g.monster;
      var isDragonAtk = !hitMon && m2.id === "dragon";
      var monSlash = !hitMon && !shielded && (m2.id === "goblin" || m2.id === "fenrir");
      var monSlam = !hitMon && !shielded && (m2.id === "slime" || m2.id === "orc");
      var heroHitCls = (shielded ? " fx-block" : "") + (monSlash ? " fx-mon-slash" : "") + (monSlam ? " fx-slam" : "") + (isDragonAtk && !shielded ? " fx-dragon-fire" : "");
      var impact = hitMon
        ? '<div class="impact-fx on-mon ' + fxCls + '">' + makeStyleFx(fxCls) + '<span class="ring"></span><span class="ring ring-2"></span>' + sparks + '</div>'
        : '<div class="impact-fx on-hero' + heroHitCls + '">' + makeStyleFx(heroHitCls) + '<span class="ring"></span><span class="ring ring-2"></span>' + sparks + '</div>';
      return '<div class="scene-stage stage-' + DH.esc(m2.id) + ' ' + (isCrit ? "shake-crit" : (hitMon ? "shake-hero-hit" : (!shielded ? "shake-hit" : ""))) + '">' +
        '<img class="scene-bg" src="' + DH.esc(m2.bg) + '" style="' + K.bgFilterStyle(m2) + '">' +
        '<div class="mon-hud"><div class="mon-title">' + DH.esc(m2.name) + '</div><div class="hp-track"><div class="hp-fill" style="width:' + (100 * m2.hp / m2.maxHp) + '%"></div></div><div class="hp-text">HP ' + m2.hp + ' / ' + m2.maxHp + '</div>' + K.targetLine(g) + '</div>' +
        (hitMon ? '<div class="boss-impact-zone"><div class="big-dmg-pop' + (isCrit ? ' is-crit' : '') + '">' + (isCrit ? '⚡ CRIT! -' : '-') + r2.dmg + '</div></div>' : '') +
        impact +
        tacticFx +
        (r2.phaseUp ? '<div class="phase-up-flash"></div><div class="phase-up-banner">🔥 มังกรโกรธจัด! <b>เข้าสู่เฟส ' + r2.phaseUp + '</b><span>' + (r2.phaseUp === 3 ? 'เกล็ดลุกเป็นไฟ ใกล้ล้มแล้ว สู้ต่อ!' : 'มังกรเริ่มเคลื่อนไหวเร็วขึ้น!') + '</span></div>' : '') +
        '<div class="actors-row">' +
          (hitMon && atkStyle === "ranged" ? '<span class="proj proj-' + DH.esc(charDraft.job) + ' wt-' + wTier + '"></span>' : '') +
          '<div class="actor-unit ' + anim + '">' + pop + DH.Avatar.render(charDraft.look, charDraft.job, { streak: g.streak || 0, streakBroken: !!r2.streakBroken }) +
            '<div class="actor-tag">' + DH.esc(charDraft.name) + (g.streak >= 2 && DH.Combat ? ' ' + DH.Combat.streakBadge(g.streak) : '') + '</div></div>' +
          K.monsterHtml(m2, monAnim) +
        '</div>' +
      '</div>' +
      '<div class="rpg-card" style="text-align:center;margin-top:10px;border-color:' + (isCrit ? "var(--gold)" : (hitMon ? "var(--ok)" : "var(--bad)")) + '">' +
        '<div>' + (hitMon ? ((out === "correct" || out === "partial") ? (isCrit ? '⚡ <b>คริติคอล ×1.3!</b> ตอบถูกครบและไว สร้าง ' + r2.dmg + ' ดาเมจ!' : '⚔️ <b>โจมตีสำเร็จ!</b> สร้าง ' + r2.dmg + ' ดาเมจ!') : '☄️ <b>อุกกาบาตถล่ม!</b> แม้ตอบพลาดก็ยังสร้าง ' + r2.dmg + ' ดาเมจ') : (out === "shielded" ? '🛡️ <b>ป้องกันไว้ได้!</b> ไม่เสียหัวใจและไม่เสีย Streak' : '💥 <b>ถูกมอนสเตอร์สวนกลับ!</b>')) + '</div>' +
        '<button class="btn-pri" id="btnNext" style="margin-top:10px;width:100%">ดำเนินการต่อ ▶</button>' +
      '</div>';
    },

    bind: function (g) {
      var el = document.getElementById("btnNext");
      if (!el) return;
      el.onclick = DH.Game.afterBattle;
      K.setDashDistance();
      var r2 = g && g.lastRes;
      var out = r2 && r2.outcome;
      var hitMon = (out === "correct" || out === "partial") || (r2 && r2.meteor > 0);
      var isCrit = hitMon && !!(r2 && r2.crit);
      var stage = document.querySelector(".scene-stage");
      if (stage && (hitMon || out !== "shielded")) {
        K.hitStop(stage, hitMon ? 470 : 600, 80);
      }
      if (!stage || reducedMotion()) return;
      if (hitMon) {
        setTimeout(function () {
          var slot = stage.querySelector(".monster-slot");
          if (slot) {
            slot.classList.add("is-mon-flash");
            setTimeout(function () { slot.classList.remove("is-mon-flash"); }, 60);
          }
          if (isCrit) {
            var fl = document.createElement("div");
            fl.className = "crit-screen-flash";
            stage.appendChild(fl);
            setTimeout(function () { fl.remove(); }, 100);
            var row = stage.querySelector(".actors-row");
            if (row) { row.classList.add("crit-zoom-punch"); setTimeout(function () { row.classList.remove("crit-zoom-punch"); }, 200); }
          }
        }, 460);
      } else if (out !== "shielded") {
        setTimeout(function () {
          var vig = document.createElement("div");
          vig.className = "hurt-vignette";
          stage.appendChild(vig);
          setTimeout(function () { vig.remove(); }, 320);
          var hero = stage.querySelector(".actor-unit");
          if (hero) { hero.classList.add("is-flinch"); setTimeout(function () { hero.classList.remove("is-flinch"); }, 460); }
        }, 600);
      }
    }
  });
})(window);
