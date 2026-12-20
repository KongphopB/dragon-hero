// Student phone, the battlefield: the same scene as single-player (your own hero facing the monster,
// with the monster's HP), used for every moment that isn't a question or an answer key.
//   DH.PlayScene.html(v, me, { heroAnim, monAnim, pop, impact, overlay, walking, shake })
//   DH.PlayScene.after()   call once the scene is on the page (dash distances for attack animations)
(function () {
  var DH = window.DH;
  var SPARKS = '<span class="flash"></span>' + new Array(9).join('<i class="spark"></i>');

  function esc(s) { return DH.esc(s); }

  function bgFilter(m) {
    if (!m.isBoss) return "";
    if (m.phase === 2) return "filter:sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
    if (m.phase === 3) return "filter:brightness(0.62) contrast(1.15) saturate(1.25)";
    return "";
  }

  // The monster rig from single-player; its image paths are relative to the game root.
  // A work target (quest days) is a prop: its picture is a data URL in DH.PROP_SPRITES.
  // inner: markup inside a work target's slot (the work crew); extraStyle: the slot's style.
  function monster(m, anim, extraStyle, inner) {
    var src = m.work ? ((DH.PROP_SPRITES && DH.PROP_SPRITES[m.ob]) || "") : "../" + m.sprite;
    var html = DH.Screens.monsterHtml(Object.assign({}, m, { sprite: src }), anim || "anim-mon-idle", extraStyle, inner);
    return html.replace(/src="assets\//g, 'src="../assets/');
  }

  function impactOnMonster(style) {
    return '<div class="impact-fx on-mon fx-' + style + '"><span class="slash"></span><span class="slash slash-2"></span><span class="ring"></span>' + SPARKS + '</div>';
  }
  function impactOnHero(m, blocked) {
    var slash = !blocked && (m.id === "goblin" || m.id === "fenrir");
    var slam = !blocked && (m.id === "slime" || m.id === "orc");
    var fire = !blocked && m.id === "dragon";
    return '<div class="impact-fx on-hero' + (blocked ? ' fx-block' : '') + (slash ? ' fx-mon-slash' : '') + (slam ? ' fx-slam' : '') + (fire ? ' fx-dragon-fire' : '') + '">' +
      (slash ? '<span class="slash"></span><span class="slash slash-2"></span>' : '') + '<span class="ring"></span><span class="ring ring-2"></span>' + SPARKS + '</div>';
  }

  function html(v, me, o) {
    o = o || {};
    var m = v.monster;
    var pct = Math.max(0, Math.min(100, 100 * m.hp / Math.max(1, m.maxHp)));
    var streak = v.streak || 0;
    var wTier = DH.Combat ? DH.Combat.weaponTier(streak) : "iron";
    // Class games (owner 2026-12-09): the monster's HP is on the teacher screen only. Self-paced keeps it:
    // each student fights their own monster there and the teacher screen does not show it.
    var showBar = !!v.self && !v.noHp && !m.work;
    return '<div class="scene-stage pg-stage stage-' + esc(m.id) + (o.shake ? " " + o.shake : "") + '">' +
      '<img class="scene-bg" src="../' + esc(m.bg) + '" style="' + (o.bgStyle || bgFilter(m)) + '" alt="">' +
      (o.overlay || "") +
      '<div class="mon-hud"><div class="mon-title">' + esc(m.name) + '</div>' +
        (showBar
          ? '<div class="hp-track"><div class="hp-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="hp-text">HP ' + m.hp.toLocaleString() + ' / ' + m.maxHp.toLocaleString() + (m.isBoss ? ' · เฟส ' + m.phase + '/3' : '') + '</div>'
          : '') +
      '</div>' +
      (o.impact || "") + (o.fx || "") +
      '<div class="actors-row">' +
        (o.projectile ? '<span class="proj proj-' + esc(me.job) + ' wt-' + wTier + '"></span>' : '') +
        '<div class="actor-unit ' + (o.heroAnim || "") + '"' + (o.crew ? ' style="visibility:hidden"' : '') + '>' + (o.pop || "") +
          DH.Avatar.render(me.look, me.job, { walking: !!o.walking, streak: streak }) +
          '<div class="actor-tag">' + esc(me.name) + '</div></div>' +
        monster(m, o.monAnim, o.crew && o.crew.side === "R" ? "margin-right:54px" : "", o.crew ? o.crewHtml : "") +
      '</div>' +
    '</div>';
  }

  // Your own blow this question (or the counter-attack on you), single-player style.
  function battle(v, me) {
    var my = v.my || {}, m = v.monster;
    var style = DH.Avatar.attackStyle(me.job);
    var hit = v.lastDmg > 0;
    var partial = hit && my.answered && my.acc > 0 && my.acc < 0.999;
    var isCrit = hit && !!my.crit;
    var blocked = !hit && !!my.protectedBy;
    var o = {};
    if (m.work) {
      // work scene: no monster, nobody strikes or gets hit. The fastest full answers (v.crewMe = my spot)
      // do the job at the prop (pull / push / lift); everyone else helps with points where they stand.
      var cm = v.crewMe;
      o.monAnim = hit ? "anim-mon-idle work-done" : "anim-mon-idle";
      o.impact = "";
      if (cm) {
        o.crew = cm;
        o.crewHtml = DH.Screens.kit.workCrewHtml([{ id: "me", name: me.name, job: me.job, look: me.look, pose: cm.pose, side: cm.side, flip: cm.flip, ang: cm.ang }],
          { pulley: !!(m.hang && m.hang.pulley) })
          .replace('class="work-crew ', 'class="work-crew is-working ')
          .replace('<div class="actor-tag">', '<div class="actor-dmg ok">+' + (v.lastPt || 0).toLocaleString() + ' pt</div><div class="actor-tag">');
      } else {
        o.pop = hit ? '<div class="actor-dmg ok">' + (partial ? '🟡 ' : '') + '+' + (v.lastPt || 0).toLocaleString() + ' pt</div>' : '<div class="actor-dmg">😅</div>';
      }
      var workText = cm
        ? '💪 <b>คุณได้ลงมือทำงาน!</b> +' + (v.lastPt || 0).toLocaleString() + ' pt'
        : (partial
          ? '🟡 <b>ถูกบางส่วน (' + Math.round(my.acc * 100) + '%)</b> +' + (v.lastPt || 0).toLocaleString() + ' pt'
          : (hit ? '🛠️ <b>ช่วยงานได้!</b> +' + (v.lastPt || 0).toLocaleString() + ' pt' : (my.answered ? '😅 <b>ข้อนี้ยังไม่ถูก</b> ข้อหน้าเอาใหม่!' : '⏱ <b>ไม่ได้ส่งคำตอบ</b>')));
      return {
        scene: html(v, me, o),
        text: workText,
        good: hit
      };
    }
    if (hit) {
      o.heroAnim = "anim-atk atk-" + style;
      o.monAnim = (!v.noHp && m.hp <= 0) ? "anim-mon-dead" : (isCrit ? "anim-mon-crit" : "anim-mon-hurt");
      o.impact = impactOnMonster(style);
      o.projectile = style === "ranged";
      o.shake = isCrit ? "shake-crit" : "shake-hero-hit";
      var bigPop = !v.noHp
        ? '<div class="boss-impact-zone"><div class="big-dmg-pop' + (isCrit ? ' is-crit' : '') + '">' + (isCrit ? '⚡ CRIT! −' : '−') + v.lastDmg.toLocaleString() + '</div></div>'
        : '';
      o.fx = bigPop +
        (my.ult ? '<div class="ult-flash" style="--ult:' + DH.ULTIMATES[my.ult].color + '"></div><div class="ult-banner" style="--ult:' + DH.ULTIMATES[my.ult].color + '">' + DH.ULTIMATES[my.ult].icon + ' ' + DH.ULTIMATES[my.ult].name + '!</div>' : '') +
        (my.meteor ? '<div class="meteor-fx"><span></span></div>' : '') +
        (my.card && !my.ult ? '<div class="card-cast kind-' + DH.CARDS[my.card].kind + '">' + DH.CARDS[my.card].icon + '</div>' : '');
      o.pop = '<div class="actor-dmg ' + (isCrit ? 'is-crit' : 'ok') + '">' + (partial ? '🟡 +' : '+') + (v.lastPt || 0).toLocaleString() + ' pt</div>';
    } else {
      o.heroAnim = blocked ? "anim-block" : "anim-hurt";
      o.monAnim = "anim-mon-lunge";
      o.impact = impactOnHero(m, blocked);
      o.shake = blocked ? "" : "shake-hit";
      o.pop = blocked ? '<div class="actor-dmg" style="color:#60a5fa">🛡️ ป้องกัน!</div>'
                      : '<div class="actor-dmg bad">💥' + (!v.noHp && my.lost ? ' -' + my.lost + ' ❤️' : '') + '</div>';
    }
    var monHealed = v.healed != null ? v.healed : (v.effect && v.effect.type === "heal" ? v.effect.amount : 0);
    if (!v.noHp && v.effect && v.effect.type === "heal" && m.hp > 0 && monHealed > 0) o.fx = (o.fx || "") + '<div class="mon-heal-pop">+' + monHealed.toLocaleString() + ' 💧</div>';
    var text = hit
      ? (isCrit
          ? '⚡ <b>คริติคอล! ดาเมจ ×1.3</b> · +' + (v.lastPt || 0).toLocaleString() + ' pt'
          : (partial
              ? '🟡 <b>ถูกบางส่วน (' + Math.round(my.acc * 100) + '%)</b> +' + (v.lastPt || 0).toLocaleString() + ' pt' + (!v.noHp && my.lost ? ' · เสีย ' + my.lost + ' หัวใจ' : '')
              : '⚔️ <b>ถูกครบ!</b> +' + (v.lastPt || 0).toLocaleString() + ' pt'))
      : (blocked ? '🛡️ <b>ป้องกันไว้ได้!</b>' + (!v.noHp ? ' ไม่เสียหัวใจ' : '')
                 : (my.answered ? (v.noHp ? '💥 <b>ยังไม่ถูก</b>' : '💥 <b>โดนมอนสวนกลับ!</b>') : '⏱ <b>ไม่ได้ส่งคำตอบ</b>') + (!v.noHp && my.lost ? ' เสีย ' + my.lost + ' หัวใจ' : ''));
    return { scene: html(v, me, o), text: text, good: hit || blocked };
  }

  function after() {
    if (DH.Screens && DH.Screens.setDashDistance) DH.Screens.setDashDistance();
    var stage = document.querySelector(".pg-stage");
    if (stage && DH.Screens && DH.Screens.kit && DH.Screens.kit.hitStop) {
      if (stage.querySelector(".anim-atk")) DH.Screens.kit.hitStop(stage, 470, 80);
      else if (stage.querySelector(".anim-hurt")) DH.Screens.kit.hitStop(stage, 600, 80);
    }
  }

  DH.PlayScene = { html: html, battle: battle, after: after };
})();
