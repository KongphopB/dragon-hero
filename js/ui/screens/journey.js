// INTRO: the story prologue (first run only, js/data/story.js), then the departure cutscene
//        (hero walks out of the town gate, seen from behind).
// ENCOUNTER: a monster blocks the road: chapter opening, boss line, Hooky's lesson, HP and damage target.
(function (global) {
  var DH = global.DH;
  var K = DH.Screens.kit;
  var page = 0;   // prologue page being shown

  function prologueHtml() {
    var P = DH.STORY.prologue, pg = P[Math.min(page, P.length - 1)], last = page >= P.length - 1;
    var whoKey = pg.who || (pg.text && pg.text.indexOf("ปาร์ตี้ดาบเงิน") >= 0 ? "silver" : "");
    var pic = DH.NPCS ? DH.NPCS.portraitHtml(whoKey, { size: "lg" }) : "";
    return '<div class="story-page">' +
        (pic ? '<div class="story-portrait">' + pic + '</div>' : '<div class="story-ico">' + pg.icon + '</div>') +
        '<div class="story-text">' + (pg.who ? '<b>' + DH.esc(pg.who) + ':</b> "' + DH.esc(pg.text) + '"' : DH.esc(pg.text)) + '</div>' +
        '<div class="story-dots">' + P.map(function (_, i) { return '<i class="' + (i === page ? "on" : "") + '"></i>'; }).join("") + '</div>' +
      '</div>' +
      '<div class="story-btns">' +
        '<button class="btn-sec" id="btnSkip">ข้ามเรื่องเล่า</button>' +
        '<button class="btn-pri" id="btnNext">' + (last ? "ออกเดินทาง ▶" : "ถัดไป ▶") + '</button>' +
      '</div>';
  }

  DH.Screens.scene("INTRO", {
    html: function (g, charDraft) {
      var jb = DH.JOBS[charDraft.job] || DH.JOBS.warrior;
      return '<div class="tbar"><i id="sTimerBar" style="width:0%"></i></div>' +
      '<div class="scene-stage">' +
        '<div class="crane-world">' +
          '<img class="crane-bg" src="assets/bg/bg_depart_crane.webp">' +
          '<div class="crane-walker">' +
            DH.Avatar.render(charDraft.look, charDraft.job, { walking: true, backView: true }) +
          '</div>' +
        '</div>' +
        '<div class="scene-scrim"></div>' +
      '</div>' +
      '<div class="rpg-card" id="introCard" style="text-align:center;margin-top:10px;border-color:var(--gold)">' +
        (g.introHold ? prologueHtml() :
          '<div>🎬 <b>' + DH.esc(charDraft.name) + ' (' + jb.name + ')</b> ' + DH.esc(DH.STORY.depart) + '</div>' +
          '<button class="btn-sec" id="btnNext" style="margin-top:10px;width:100%">ข้ามคัตซีน ▶</button>') +
      '</div>';
    },

    bind: function (g) {
      var el = document.getElementById("btnNext");
      if (!el) return;
      if (!g || !g.introHold) { page = 0; el.onclick = DH.Game.enterEncounter; return; }
      document.getElementById("btnSkip").onclick = function () { page = 0; DH.Game.releaseIntro(); };
      el.onclick = function () {
        if (page >= DH.STORY.prologue.length - 1) { page = 0; DH.Game.releaseIntro(); return; }
        page++;
        DH.Screens.render();
      };
    },

    timer: function (g, charDraft, txt, bar) {
      if (bar) {
        bar.style.width = (100 * (7.0 - (g.introLeft || 0)) / 7.0) + "%";
        bar.style.background = "var(--gold)";
      }
      txt.textContent = g.introHold ? "📖 เรื่องเล่า" : "🎬 ออกเดินทาง...";
    }
  });

  DH.Screens.scene("ENCOUNTER", {
    html: function (g, charDraft) {
      var m = g.monster;
      if (g.lab) {
        return K.monsterMiniHud(m) + '<div id="beatStage" class="beat-stage"></div>' +
          '<div class="rpg-card" style="text-align:center;margin-top:10px;border-color:var(--gold)">' +
            K.chapterHtml(m, 0) +
            '<div>⚗️ <b>ทดลองฉากต่อสู้ใหม่</b> · ผลัดกันบุก 4 จังหวะ: วาดแรง แล้วเลือกท่า</div>' +
            '<button class="btn-pri" id="btnNext" style="margin-top:10px;width:100%">เข้าโจมตี ⚔️</button>' +
          '</div>';
      }
      return '<div class="scene-stage stage-' + DH.esc(m.id) + '">' +
        '<img class="scene-bg" src="' + DH.esc(m.bg) + '" style="' + K.bgFilterStyle(m) + '">' +
        '<div class="mon-hud"><div class="mon-title">' + DH.esc(m.name) + '</div><div class="mon-sub">' + DH.esc(m.subtitle) + '</div><div class="hp-track"><div class="hp-fill" style="width:' + (100 * m.hp / m.maxHp) + '%"></div></div><div class="hp-text">HP ' + m.hp + ' / ' + m.maxHp + ' · ต้องสู้ ' + m.count + ' ข้อ' + (m.isBoss && g.bossBonusHp > 0 ? ' (เสริม +' + g.bossBonusHp + ' HP จากมอนหนี)' : '') + '</div>' + K.targetLine(g) + '</div>' +
        '<div class="actors-row">' +
          '<div class="actor-unit">' + DH.Avatar.render(charDraft.look, charDraft.job, { streak: g.streak || 0 }) +
            '<div class="actor-tag">' + DH.esc(charDraft.name) + (g.streak >= 2 && DH.Combat ? ' ' + DH.Combat.streakBadge(g.streak) : '') + '</div></div>' +
          K.monsterHtml(m, "anim-mon-enter") +
        '</div>' +
      '</div>' +
      '<div class="rpg-card" style="text-align:center;margin-top:10px;border-color:var(--gold)">' +
        K.chapterHtml(m, g.bossBonusHp, g.activeQuest, g.questRewardMsg) +
        '<div>' + (m.isBoss ? '🔥 <b>บอสใหญ่ปรากฏตัว!</b> ' : '⚠️ <b>พบศัตรูขวางทาง!</b> ') + DH.esc(m.name) + (m.isBoss && g.bossBonusHp > 0 ? ' <span style="color:#fb923c">(ได้รับเลือดเสริมจากมอนที่หนี +' + g.bossBonusHp + ' HP!)</span>' : '') + '</div>' +
        '<button class="btn-pri" id="btnNext" style="margin-top:10px;width:100%">เข้าโจมตี ⚔️</button>' +
      '</div>';
    },

    bind: function (g) {
      var el = document.getElementById("btnNext");
      if (el) el.onclick = DH.Game.startQuestion;
      if (g && g.lab) K.mountBeat("beatStage", function (env) { return DH.StageTemplates.arena.build(null, env).intro; });
    }
  });
})(window);
