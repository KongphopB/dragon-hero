// Teacher screen, story beats between questions (words in js/data/story.js):
//   INTRO        story prologue pages, then 5 random students walk out of the town gate (camera crane)
//   ENCOUNTER    the next monster appears; teacher starts the first question
//   MON_DEFEAT   monster falls          MON_ESCAPE  monster flees, its HP goes to the dragon
//   VICTORY      dragon falls           DEFEAT      not enough damage: eaten or burned
(function () {
  var DH = window.DH, K = DH.HostGame.kit;
  var page = 0, departed = false;   // INTRO: prologue page shown; true once the walk-out is on screen

  function storyOf(m) { return (DH.STORY && DH.STORY.stages[m.id]) || null; }

  function npcRow(whoOrId, bodyHtml, size) {
    var pic = DH.NPCS ? DH.NPCS.portraitHtml(whoOrId, { size: size || "sm" }) : "";
    if (!pic) return '<span>' + bodyHtml + '</span>';
    return '<span class="hg-cap-npc">' + pic + '<span class="hg-cap-npc-txt">' + bodyHtml + '</span></span>';
  }

  function rankBadgeHtml(from, to, isS) {
    return '<span class="hg-rank-up' + (isS ? ' is-s' : '') + '">🏅 กิลด์เลื่อนแรงก์ ' + K.esc(from) + ' → <b>' + K.esc(to) + '</b>!</span>';
  }

  function autoQuestOf(monsterId) {
    return (DH.QUESTS && DH.QUESTS.forStage(monsterId)[0]) || null;
  }

  function prologueCaption() {
    var P = DH.STORY.prologue, pg = P[page];
    var whoKey = pg.who || (pg.text && pg.text.indexOf("ปาร์ตี้ดาบเงิน") >= 0 ? "silver" : "");
    var pic = DH.NPCS ? DH.NPCS.portraitHtml(whoKey, { size: "md" }) : "";
    var line = pg.who ? '<b>' + K.esc(pg.who) + ':</b> "' + K.esc(pg.text) + '"' : K.esc(pg.text);
    K.caption((pic ? '<span class="hg-cap-npc is-hero">' + pic + '<span class="hg-cap-npc-txt">' + line + '</span></span>' : (pg.icon + ' ' + line)) +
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

  // Quest days: the scene's own line instead of the zone story; a work scene has a job, not an enemy.
  function questEncounter(v) {
    var m = v.monster, d = v.day;
    var head = K.esc(d.quest.icon || "📋") + ' <b>' + K.esc(d.quest.title) + '</b>' +
      (d.scene.line ? '<span>📖 ' + K.esc(d.scene.line) + '</span>' : '');
    var stats = m.work
      ? ''
      : d.scene.cont
      ? '⚔️ <b>การต่อสู้ยังไม่จบ!</b> ' + K.esc(m.name) +
        (v.noHp ? '<span>เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อ</span>'
          : '<span>HP ' + m.hp.toLocaleString() + ' / ' + m.maxHp.toLocaleString() + ' · เหลืออีก ' + Math.max(0, m.count - v.qInStage) + ' ข้อ</span>')
      : (m.isBoss ? '🔥 <b>บอสใหญ่ปรากฏตัว!</b> ' : '⚠️ <b>พบศัตรูขวางทาง!</b> ') + K.esc(m.name) +
        (v.noHp
          ? '<span>ต้องสู้ ' + m.count + ' ข้อ · แข่งกันเก็บ pt!</span>'
          : '<span>HP ' + m.maxHp.toLocaleString() + ' · ต้องสู้ ' + m.count + ' ข้อ · ทั้งห้องต้องช่วยกันตีให้หมด!</span>');
    K.caption(head + stats, m.isBoss ? "is-boss" : "");
  }

  DH.HostGame.scene("ENCOUNTER", {
    ownWorld: true,
    enter: function (v) {
      var m = v.monster;
      K.world(m, v.party || [], v.day && v.day.scene.cont ? "" : "anim-mon-enter");
      if (v.day) {
        questEncounter(v);
        return K.setButtons("▶ เริ่มข้อที่ " + (v.qNum + 1));
      }
      var S = storyOf(m);
      var tipWho = (DH.STORY.who && DH.STORY.who.tip) || "🐱 ป้ามิว";
      var q = autoQuestOf(m.id);
      var qHtml = q ? npcRow(q.who, '<b>📋 เควสกิลด์: ' + K.esc(q.title) + '</b> — ' + K.esc(q.flavour), "sm") : "";
      K.caption((S ? '📖 <b>' + K.esc(S.title) + '</b>' + qHtml +
          '<span>' + K.esc(S.open) + (!v.noHp && m.isBoss && v.bossBonusHp > 0 && S.openBonus ? ' ' + K.esc(S.openBonus) : '') + '</span>' +
          '<span class="hg-boss-line">💬 "' + K.esc(S.boss) + '"</span>' +
          npcRow(tipWho, '<b>' + K.esc(tipWho) + ':</b> ' + K.esc(S.hooky), "sm") : '') +
        (m.isBoss ? '🔥 <b>บอสใหญ่ปรากฏตัว!</b> ' : '⚠️ <b>พบศัตรูขวางทาง!</b> ') + K.esc(m.name) +
        (v.noHp
          ? '<span>ต้องสู้ ' + m.count + ' ข้อ · แข่งกันเก็บ pt!</span>'
          : '<span>HP ' + m.maxHp.toLocaleString() + ' · ต้องสู้ ' + m.count + ' ข้อ' +
            (m.isBoss && v.bossBonusHp > 0 ? ' · ได้เลือดเสริม +' + v.bossBonusHp.toLocaleString() + ' จากมอนที่หนีไป' : '') +
            ' · ทั้งห้องต้องช่วยกันตีให้หมด!</span>'), m.isBoss ? "is-boss" : "");
      K.setButtons("▶ เริ่มข้อที่ " + (v.qNum + 1));
    }
  });

  function draftLine(v) {
    if (!v.drafts) return 'ทั้งห้องร่วมมือกันได้ยอดเยี่ยม ไปด่านต่อไปกัน';
    var d = v.drafts;
    return '🎁 ทุกคนเลือกการ์ดรางวัลบนมือถือ · เลือกแล้ว <b>' + d.picked + '/' + d.total + '</b>' + (d.picked < d.total ? ' (กดไปต่อได้เลย คนที่ยังไม่เลือกจะได้การ์ดสุ่ม)' : ' ครบแล้ว!');
  }

  function afterBossCaption(v) {
    var m = v.monster, S = storyOf(m);
    var stageIdx = Math.max(0, (m.stage || 1) - 1);
    var rk = DH.QUESTS ? DH.QUESTS.rankAfterStage(stageIdx, true) : null;
    var winNpc = DH.NPCS ? DH.NPCS.forStage(m.id) : null;
    var nextSt = DH.STAGES && DH.STAGES[stageIdx + 1];
    var nextQ = nextSt ? autoQuestOf(nextSt.monsterId) : null;
    var line = S && S.win
      ? (winNpc ? npcRow(winNpc.id, '<b>' + K.esc(winNpc.name) + ':</b> ' + K.esc(S.win), "md") : '<span>📖 ' + K.esc(S.win) + '</span>')
      : '';
    var rankHtml = rk && rk.promoted ? rankBadgeHtml(rk.from, rk.to, false) : '';
    var nextQHtml = nextQ ? '<span>📋 เควสถัดไป (บอร์ดกิลด์): <b>' + K.esc(nextQ.title) + '</b></span>' : '';
    return '💥 <b>โค่น ' + K.esc(m.name.split(" (")[0]) + ' สำเร็จ!</b>' + rankHtml + line + nextQHtml + '<span>' + draftLine(v) + '</span>';
  }

  // Quest days: a won fight has no zone story, guild rank or "next quest" line; the day card says what's next.
  function questDefeatCaption(v) {
    return '💥 <b>โค่น ' + K.esc(v.monster.name.split(" (")[0]) + ' สำเร็จ!</b><span>' + draftLine(v) + '</span>';
  }

  DH.HostGame.scene(["MON_DEFEAT", "MON_ESCAPE"], {
    update: function (v) {
      if (v.phase === "MON_DEFEAT") K.caption(v.day ? questDefeatCaption(v) : afterBossCaption(v), "is-good");
    },
    enter: function (v) {
      var dead = v.phase === "MON_DEFEAT", m = v.monster;
      K.setMonsterAnim(dead ? "anim-mon-dead" : "anim-mon-flee");
      if (v.day) {
        K.caption(questDefeatCaption(v), "is-good");
        return K.setButtons("ไปต่อ ▶");
      }
      var S = storyOf(m), escLine = S && S.escape ? '<span>📖 ' + K.esc(S.escape) + '</span>' : '';
      K.caption(dead
        ? afterBossCaption(v)
        : '💨 <b>' + K.esc(m.name.split(" (")[0]) + ' หนีไปได้!</b><span>เลือดที่เหลือ +' + m.hp.toLocaleString() + ' HP ถูกส่งไปเพิ่มให้มังกรบอส (รวม +' + v.bossBonusHp.toLocaleString() + ')</span>' + escLine,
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
      var sageWho = (DH.STORY.who && DH.STORY.who.sage) || "🐻 หัวหน้าบรุน";
      var retryWho = (DH.STORY.who && DH.STORY.who.retry) || "🐱 ป้ามิว";
      K.caption(win
        ? '🎉 <b>ชัยชนะ!</b> ทั้งห้องทำให้แม่มังกรสงบและคืนไข่ได้สำเร็จ!' + rankBadgeHtml("B", "S", true) +
          '<span>📖 ' + K.esc(E.win) + '</span>' +
          npcRow(sageWho, '<b>' + K.esc(sageWho) + ':</b> "' + K.esc(E.sage) + '"', "md") +
          '<span>ไปดูว่าใครคือฮีโร่ของห้องนี้</span>'
        : (v.defeatFate === "eat" ? '🐉 <b>พ่ายแพ้…</b> ดาเมจไม่พอ ทุกคนถูกมังกรกลืนลงท้อง!' : '🔥 <b>พ่ายแพ้…</b> ดาเมจไม่พอ ทุกคนถูกเปลวไฟมังกรเผาวอด!') +
          '<span>📖 ' + K.esc(E[v.defeatFate === "eat" ? "eat" : "burn"]) + '</span>' +
          npcRow(retryWho, '<b>' + K.esc(retryWho) + ':</b> "' + K.esc(E.retry) + '"', "md"),
        win ? "is-good is-big" : "is-bad is-big");
      K.setButtons("🏆 ดูผลอันดับ ▶");
    }
  });
})();
