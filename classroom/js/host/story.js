// Teacher screen, story beats between questions (words in js/data/story.js):
//   INTRO        story prologue pages, then 5 random students walk out of the town gate (camera crane)
//   ENCOUNTER    the next monster appears; teacher starts the first question
//   MON_DEFEAT   monster falls          MON_ESCAPE  monster flees, its HP goes to the dragon
//   VICTORY      dragon falls           DEFEAT      not enough damage: eaten or burned
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var page = 0, departed = false;   // INTRO: prologue page shown; true once the walk-out is on screen

  function storyOf(m) { return (DH.STORY && DH.STORY.stages[m.id]) || null; }

  function prologueCaption() {
    var P = DH.STORY.prologue, pg = P[page];
    K.caption(pg.icon + ' ' + (pg.who ? '<b>' + K.esc(pg.who) + ':</b> "' + K.esc(pg.text) + '"' : K.esc(pg.text)) +
      '<span>เรื่องเล่า ' + (page + 1) + '/' + P.length + '</span>', "is-big");
    K.setButtons(page < P.length - 1 ? "ถัดไป ▶" : "ออกเดินทาง ▶", "ข้ามเรื่องเล่า");
  }

  function departCaption(v) {
    departed = true;
    var names = (v.walkers || []).map(function (p) { return "<b>" + K.esc(p.name) + "</b>"; }).join(" · ");
    K.caption('🎬 ' + K.esc(DH.STORY.departClass) + '<span>' + names + (v.players > 5 ? ' และเพื่อนอีก ' + (v.players - 5) + ' คน' : '') + '</span>');
    K.setButtons("ข้ามคัตซีน ▶");
  }

  DH.HostGame.scene("INTRO", {
    ownWorld: true,
    enter: function (v) {
      var w = K.$("hgWorld");
      w.className = "hg-world scene-stage";
      w.innerHTML =
        '<div class="crane-world">' +
          '<img class="crane-bg" src="../assets/bg/bg_depart_crane.webp" alt="">' +
          (v.walkers || []).map(function (p, i) {
            return '<div class="crane-walker" style="margin-left:' + ((i - 2) * 26) + 'px;animation-delay:' + (i * 0.18) + 's">' +
              DH.Avatar.render(p.look, p.job, { walking: true, backView: true }) + '</div>';
          }).join("") +
        '</div><div class="scene-scrim"></div>';
      K.backdrop("../assets/bg/bg_depart_crane.webp");
      DH.HostGame.kit.bar(v);
      page = 0; departed = false;
      prologueCaption();
      // world must be rebuilt for the first monster afterwards
      w.dataset.k = w.dataset.k || 1;
      window.dispatchEvent(new Event("resize"));
    },
    onNext: function (v) {
      if (departed) return K.send({ t: "host:next" });
      if (page < DH.STORY.prologue.length - 1) { page++; return prologueCaption(); }
      departCaption(v);
    },
    onSec: function (v) { if (!departed) departCaption(v); }
  });

  DH.HostGame.scene("ENCOUNTER", {
    ownWorld: true,
    enter: function (v) {
      var m = v.monster;
      K.world(m, v.party || [], "anim-mon-enter");
      var S = storyOf(m);
      K.caption((S ? '📖 <b>' + K.esc(S.title) + '</b><span>' + K.esc(S.open) + (m.isBoss && v.bossBonusHp > 0 && S.openBonus ? ' ' + K.esc(S.openBonus) : '') +
          '</span><span class="hg-boss-line">💬 "' + K.esc(S.boss) + '"</span><span>🦉 <b>ฮูกี้:</b> ' + K.esc(S.hooky) + '</span>' : '') +
        (m.isBoss ? '🔥 <b>บอสใหญ่ปรากฏตัว!</b> ' : '⚠️ <b>พบศัตรูขวางทาง!</b> ') + K.esc(m.name) +
        '<span>HP ' + m.maxHp.toLocaleString() + ' · ต้องสู้ ' + m.count + ' ข้อ' +
        (m.isBoss && v.bossBonusHp > 0 ? ' · ได้เลือดเสริม +' + v.bossBonusHp.toLocaleString() + ' จากมอนที่หนีไป' : '') +
        ' · ทั้งห้องต้องช่วยกันตีให้หมด!</span>', m.isBoss ? "is-boss" : "");
      K.setButtons("▶ เริ่มข้อที่ " + (v.qNum + 1));
    }
  });

  function draftLine(v) {
    if (!v.drafts) return 'ทั้งห้องร่วมมือกันได้ยอดเยี่ยม ไปด่านต่อไปกัน';
    var d = v.drafts;
    return '🎁 ทุกคนเลือกการ์ดรางวัลบนมือถือ · เลือกแล้ว <b>' + d.picked + '/' + d.total + '</b>' + (d.picked < d.total ? ' (กดไปต่อได้เลย คนที่ยังไม่เลือกจะได้การ์ดสุ่ม)' : ' ครบแล้ว!');
  }

  DH.HostGame.scene(["MON_DEFEAT", "MON_ESCAPE"], {
    update: function (v) {
      var S = storyOf(v.monster);
      if (v.phase === "MON_DEFEAT") K.caption('💥 <b>โค่น ' + K.esc(v.monster.name.split(" (")[0]) + ' สำเร็จ!</b>' + (S && S.win ? '<span>📖 ' + K.esc(S.win) + '</span>' : '') + '<span>' + draftLine(v) + '</span>', "is-good");
    },
    enter: function (v) {
      var dead = v.phase === "MON_DEFEAT", m = v.monster;
      K.setMonsterAnim(dead ? "anim-mon-dead" : "anim-mon-flee");
      var S = storyOf(m), line = S && S[dead ? "win" : "escape"] ? '<span>📖 ' + K.esc(S[dead ? "win" : "escape"]) + '</span>' : '';
      K.caption(dead
        ? '💥 <b>โค่น ' + K.esc(m.name.split(" (")[0]) + ' สำเร็จ!</b>' + line + '<span>' + draftLine(v) + '</span>'
        : '💨 <b>' + K.esc(m.name.split(" (")[0]) + ' หนีไปได้!</b><span>เลือดที่เหลือ +' + m.hp.toLocaleString() + ' HP ถูกส่งไปเพิ่มให้มังกรบอส (รวม +' + v.bossBonusHp.toLocaleString() + ')</span>' + line,
        dead ? "is-good" : "is-warn");
      K.setButtons("มุ่งหน้าสู่ด่านถัดไป ▶");
    }
  });

  DH.HostGame.scene(["VICTORY", "DEFEAT"], {
    ownWorld: true,
    enter: function (v) {
      var win = v.phase === "VICTORY", m = v.monster;
      var overlay = win ? "" : '<div class="' + (v.defeatFate === "eat" ? "dragon-eat-overlay" : "dragon-fire-overlay") + '"></div>';
      K.world(m, v.party || [], win ? "anim-mon-dead" : "anim-mon-lunge", overlay);
      var heroes = document.querySelectorAll("#hgParty .hg-hero");
      heroes.forEach(function (h) { h.classList.add(win ? "anim-walk" : "anim-hurt"); });
      var E = DH.STORY.endings;
      K.caption(win
        ? '🎉 <b>ชัยชนะ!</b> ทั้งห้องโค่นมังกรเพลิงบรรพกาลได้สำเร็จ!<span>📖 ' + K.esc(E.win) + '</span><span>🦎 <b>ปราชญ์นิวท์:</b> "' + K.esc(E.sage) + '"</span><span>ไปดูว่าใครคือฮีโร่ของห้องนี้</span>'
        : (v.defeatFate === "eat" ? '🐉 <b>พ่ายแพ้…</b> ดาเมจไม่พอ ทุกคนถูกมังกรกลืนลงท้อง!' : '🔥 <b>พ่ายแพ้…</b> ดาเมจไม่พอ ทุกคนถูกเปลวไฟมังกรเผาวอด!') +
          '<span>📖 ' + K.esc(E[v.defeatFate === "eat" ? "eat" : "burn"]) + '</span><span>🦉 <b>ฮูกี้:</b> "' + K.esc(E.retry) + '"</span>',
        win ? "is-good is-big" : "is-bad is-big");
      K.setButtons("🏆 ดูผลอันดับ ▶");
    }
  });
})();
