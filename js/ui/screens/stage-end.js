// MON_DEFEAT / MON_ESCAPE: a normal monster falls (pick-1 card draft) or runs away (its HP goes to the dragon).
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;

  function draftHtml(g) {
    var full = g.cards.length >= DH.HAND_MAX;
    return '<div class="draft-box">' +
      '<div class="draft-title">🎁 หีบสมบัติ! เลือกการ์ด 1 ใบ' + (full ? ' <span>(มือเต็ม ใบแรก ' + DH.CARDS[g.cards[0]].icon + ' จะถูกแทน)</span>' : '') + '</div>' +
      '<div class="draft-row">' + g.draft.map(function (cid, i) {
        var c = DH.CARDS[cid];
        return '<button type="button" class="draft-card kind-' + c.kind + '" data-draft="' + cid + '" style="animation-delay:' + (i * 0.12) + 's">' +
          '<span class="draft-ico">' + c.icon + '</span><b>' + c.name + '</b><span class="draft-desc">' + DH.esc(c.desc) + '</span>' +
          '<span class="draft-kind">' + ({ attack: "โจมตี", defense: "ป้องกัน", study: "ช่วยคิด" })[c.kind] + '</span>' +
        '</button>';
      }).join("") + '</div>' +
    '</div>';
  }

  DH.Screens.scene(["MON_DEFEAT", "MON_ESCAPE"], {
    html: function (g, charDraft) {
      var dead = g.phase === "MON_DEFEAT";
      var m3 = g.monster;
      var hasNext = !g.lab && g.stageIdx + 1 < DH.STAGES.length;
      var stage = g.lab ? '<div id="beatStage" class="beat-stage"></div>' : '<div class="scene-stage stage-' + DH.esc(m3.id) + '">' +
        '<img class="scene-bg" src="' + DH.esc(m3.bg) + '" style="' + (dead ? "filter:brightness(0.75)" : "") + '">' +
        '<div class="actors-row">' +
          '<div class="actor-unit ' + (dead ? "anim-walk" : "") + '">' + DH.Avatar.render(charDraft.look, charDraft.job) + '<div class="actor-tag">' + DH.esc(charDraft.name) + '</div></div>' +
          (dead ? K.monsterHtml(m3, "anim-mon-dead") : K.monsterHtml(m3, "anim-mon-flee")) +
        '</div>' +
      '</div>';

      // After-boss scene (T41): short NPC portrait + stage win line, skippable with one tap
      if (dead && !g.afterBossDone && !g.lab) {
        var winNpc = DH.NPCS ? DH.NPCS.forStage(m3.id) : null;
        var winLine = (DH.STORY && DH.STORY.stages[m3.id] && DH.STORY.stages[m3.id].win) || "";
        return stage +
          '<div class="rpg-card ab-card" id="abCard" role="button" tabindex="0" style="margin-top:10px;border-color:var(--ok)">' +
            '<div class="ab-head">💥 <b>โค่น ' + DH.esc(m3.name) + ' สำเร็จ!</b></div>' +
            '<div class="npc-line ab-npc">' +
              (winNpc ? DH.NPCS.portraitHtml(winNpc.id, { size: "lg" }) : '') +
              '<div class="npc-line-body">' +
                (winNpc ? '<div class="ab-who">' + DH.esc(winNpc.name) + '</div>' : '') +
                '<div class="ab-text">' + DH.esc(winLine) + '</div>' +
                (g.bossHeal ? '<div class="boss-heal">❤️ พักฟื้นหลังชนะบอส · หัวใจ +1 (' + g.hearts + '/' + g.maxHearts + ')</div>' : '') +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn-pri" id="btnAfterBoss" style="margin-top:10px;width:100%">รับรางวัล &amp; ไปต่อ ▶ (แตะเพื่อข้าม)</button>' +
          '</div>';
      }

      return stage +
      '<div class="rpg-card" style="text-align:center;margin-top:10px;border-color:' + (dead ? "var(--ok)" : "var(--warn)") + '">' +
        '<div>' + (dead ? '💥 <b>โค่น ' + DH.esc(m3.name) + ' สำเร็จ!</b>' : '💨 <b>' + DH.esc(m3.name) + ' หนีไปได้!</b> เลือดที่เหลือ +' + m3.hp + ' HP ถูกส่งไปเพิ่มให้มังกรบอส! (รวม +' + g.bossBonusHp + ' HP)') + '</div>' +
        K.storyLine(m3, dead ? "win" : "escape") +
        (dead && g.draft ? draftHtml(g) : '') +
        (dead && g.draftPicked ? '<div class="draft-got">🎁 ได้รับ ' + DH.CARDS[g.draftPicked].icon + ' <b>' + DH.CARDS[g.draftPicked].name + '</b> เข้ามือแล้ว (มีการ์ด ' + g.cards.length + ' ใบ)</div>' : '') +
        '<button class="btn-pri" id="btnNext" style="margin-top:10px;width:100%"' + (dead && g.draft ? ' disabled' : '') + '>' +
          (dead && g.draft ? 'เลือกการ์ดก่อนไปต่อ' : (hasNext ? '🏛️ กลับกิลด์ &amp; เลือกเควสถัดไป ▶' : 'มุ่งหน้าสู่ด่านถัดไป ▶')) +
        '</button>' +
      '</div>';
    },

    bind: function () {
      var abBtn = document.getElementById("btnAfterBoss");
      var abCard = document.getElementById("abCard");
      if (abBtn) abBtn.onclick = function (e) { e.stopPropagation(); DH.Game.finishAfterBoss(); };
      if (abCard) abCard.onclick = function () { DH.Game.finishAfterBoss(); };
      var el = document.getElementById("btnNext");
      if (el) {
        el.onclick = function () {
          var gg = DH.Game.getState();
          if (gg && !gg.lab && gg.stageIdx + 1 < DH.STAGES.length && DH.QUESTS) DH.Game.enterGuildHall();
          else DH.Game.nextStage();
        };
      }
      var gg = DH.Game.getState();
      if (gg && gg.lab) K.mountBeat("beatStage", function (env) { return DH.StageTemplates.arena.build(null, env).outcome(gg.phase === "MON_DEFEAT" ? "defeat" : "escape"); });
      document.querySelectorAll("[data-draft]").forEach(function (b) {
        b.onclick = function () { DH.Game.pickDraft(b.dataset.draft); };
      });
    }
  });

  // TRAIL_CLEAR: a minion on the way to the zone boss fell or ran off (js/data/trails.js). One tap to go on.
  DH.Screens.scene("TRAIL_CLEAR", {
    html: function (g, charDraft) {
      var m = g.monster, won = !!g.trailWon;
      var nextIsBoss = (m.trailIdx || 0) + 1 >= (m.trailLen || 0);
      return '<div class="scene-stage stage-' + DH.esc(m.id) + '">' +
          '<img class="scene-bg" src="' + DH.esc(m.bg) + '">' +
          '<div class="actors-row">' +
            '<div class="actor-unit anim-walk">' + DH.Avatar.render(charDraft.look, charDraft.job) + '<div class="actor-tag">' + DH.esc(charDraft.name) + '</div></div>' +
            K.monsterHtml(m, won ? "anim-mon-dead" : "anim-mon-flee") +
          '</div>' +
        '</div>' +
        '<div class="rpg-card ab-card" style="margin-top:10px;border-color:' + (won ? "var(--ok)" : "var(--warn)") + '">' +
          '<div class="ab-head">' + (won ? '💥 <b>โค่น ' + DH.esc(m.name) + ' สำเร็จ!</b>' : '💨 <b>' + DH.esc(m.name) + ' หนีไปแล้ว</b>') + '</div>' +
          '<div class="story-line">' + DH.esc(won ? m.winLine : m.escLine) + '</div>' +
          '<button type="button" class="btn-pri" id="btnTrail" style="margin-top:10px;width:100%">' +
            (nextIsBoss ? '🔥 มุ่งหน้าสู่บอส ▶' : '🗺️ เดินหน้าต่อ ▶') + '</button>' +
        '</div>';
    },
    bind: function () {
      var b = document.getElementById("btnTrail");
      if (b) b.onclick = function () { DH.Game.nextTrail(); };
    }
  });
})(window);
