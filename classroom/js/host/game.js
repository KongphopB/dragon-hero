// Teacher game screen: router + the shared "world".
//
// The world is the single-player 640x480 scene (background, monster rig, heroes) scaled up to
// fit the projector, with a blurred copy of the background filling the sides, so the painted
// ground lines stay where the CSS expects them. Each phase lives in its own file in classroom/js/host/ and registers with
//   DH.HostGame.scene("PHASE", { enter(v, prev), update(v), leave() })
// The top bar (stage, monster HP, question count, the teacher's main button) is drawn here.
(function () {
  var DH = window.DH;
  var W = 640, H = 480;
  var scenes = {};
  var cur = null;            // { phase, scene }
  var v = null;              // latest view from the server
  var ctx = null;            // { send, room, joinUrl }
  var clockSkew = 0;         // server time - local time
  var tickTimer = 0;
  var worldMonsterId = "";

  function $(id) { return document.getElementById(id); }
  function esc(s) { return DH.esc(s); }

  // ---------------------------------------------------------------- shell
  function shell() {
    var root = $("game");
    root.hidden = false;
    root.innerHTML =
      '<div class="hg-root" id="hgRoot">' +
        '<div class="hg-world-wrap"><img class="hg-backdrop" id="hgBackdrop" alt=""><div class="hg-world scene-stage" id="hgWorld"></div></div>' +
        '<header class="hg-bar">' +
          '<div class="hg-stage-chip" id="hgStage"></div>' +
          '<div class="hg-hp" id="hgHp"></div>' +
          '<div class="hg-right">' +
            '<span class="hg-qcount" id="hgQ"></span>' +
            '<button type="button" class="hg-mute hg-people" id="hgPeople" title="รายชื่อนักเรียน และเชิญออกจากห้อง">👥 <span id="hgPeopleN"></span></button>' +
            '<button type="button" class="hg-mute hg-end" id="hgEnd" title="จบเกมตอนนี้ แล้วไปหน้าอันดับและสรุปผล">⏹ จบเกม</button>' +
            '<button type="button" class="mute-btn hg-mute" id="hgMute" aria-label="ปิดเสียง" title="เปิด/ปิดเสียง">🔊</button>' +
            '<button type="button" class="btn-sec hg-sec" id="hgSec" hidden></button>' +
            '<button type="button" class="btn-pri hg-next" id="hgNext"></button>' +
          '</div>' +
        '</header>' +
        '<div class="hg-layer" id="hgLayer"></div>' +
        '<div class="hg-caption" id="hgCaption" hidden></div>' +
        '<div class="lb-panel hg-people-panel" id="hgPeoplePanel" hidden></div>' +
      '</div>';
    $("hgPeople").onclick = function () { var p = $("hgPeoplePanel"); p.hidden = !p.hidden; people(); };
    $("hgPeoplePanel").onclick = function (e) {
      var t = e.target;
      if (t.closest("[data-closepanel]")) { $("hgPeoplePanel").hidden = true; return; }
      var kb = t.closest("[data-kick]");
      if (!kb) return;
      var id = kb.dataset.kick, name = kb.dataset.name || "";
      DH.Ask("เชิญ \"" + name + "\" ออกจากห้อง?\nคนนี้จะกลับเข้ามาเล่นเกมนี้ไม่ได้อีก", "เชิญออก").then(function (ok) {
        if (ok) ctx.send({ t: "host:kick", id: id });
      });
    };
    window.addEventListener("resize", fit);
    $("hgNext").onclick = function () { if (cur && cur.scene.onNext) cur.scene.onNext(v); else ctx.send({ t: "host:next" }); };
    $("hgSec").onclick = function () { if (cur && cur.scene.onSec) cur.scene.onSec(v); };
    $("hgEnd").onclick = function () {
      DH.Ask("จบเกมตอนนี้?\nข้อที่ยังไม่เฉลยจะไม่นับ แล้วไปหน้าอันดับและสรุปผล (ดาวน์โหลดผลได้)", "จบเกม").then(function (ok) {
        if (ok) ctx.send({ t: "host:end" });
      });
    };
    var mb = $("hgMute");
    if (mb && DH.SFX) {
      try { if (localStorage.getItem("dh_sfx") === "off") DH.SFX.setEnabled(false); } catch (e) {}
      mb.textContent = DH.SFX.isEnabled() ? "🔊" : "🔇";
      mb.onclick = function () {
        var next = !DH.SFX.isEnabled();
        DH.SFX.setEnabled(next);
        try { localStorage.setItem("dh_sfx", next ? "on" : "off"); } catch (e) {}
        mb.textContent = next ? "🔊" : "🔇";
        mb.setAttribute("aria-label", next ? "ปิดเสียง" : "เปิดเสียง");
      };
    }
    worldMonsterId = "";
  }

  // The class list during the game (owner 2026-12-16): the teacher can remove a student whose name should not
  // stay on the projector. The list comes from the room's latest "lobby" message.
  function people() {
    var btn = $("hgPeopleN"), panel = $("hgPeoplePanel");
    if (!btn || !panel) return;
    var lob = ctx && ctx.room && ctx.room.lastLobby;
    var list = ((lob && lob.players) || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), "th"); });
    btn.textContent = list.length;
    if (panel.hidden) return;
    panel.innerHTML =
      '<div class="lb-panel-head"><b>👥 นักเรียนในเกม (' + list.length + ')</b><button type="button" class="btn-sec" data-closepanel>ปิด</button></div>' +
      (list.length
        ? '<ul class="lb-roster">' + list.map(function (k) {
            return '<li><span>' + ((DH.JOBS[k.job] || {}).icon || "") + ' ' + esc(k.name) + (k.online ? '' : ' <small>· หลุด</small>') + '</span>' +
              '<button type="button" class="lb-kick" data-kick="' + esc(k.id) + '" data-name="' + esc(k.name) + '">🚪 เชิญออก</button></li>';
          }).join("") + '</ul>'
        : '<p>ไม่มีนักเรียน</p>');
  }

  // Cover the screen with the 640x480 world, bottom-anchored.
  function fit() {
    var root = $("hgRoot"), world = $("hgWorld");
    if (!root || !world) return;
    // Whole scene visible (fit), the sides filled by a blurred copy of the background.
    var k = Math.min(root.clientWidth / W, (root.clientHeight) / H);
    world.style.transform = "translateX(-50%) scale(" + k + ")";
    world.dataset.k = k;
  }
  function scale() { var w = $("hgWorld"); return w ? Number(w.dataset.k) || 1 : 1; }

  // ---------------------------------------------------------------- world pieces
  function bgFilter(m) {
    if (!m || !m.isBoss) return "";
    if (m.phase === 2) return "filter:sepia(0.35) saturate(1.5) hue-rotate(-18deg) brightness(0.9)";
    if (m.phase === 3) return "filter:brightness(0.62) contrast(1.15) saturate(1.25)";
    return "";
  }

  // (Re)build the battlefield for the current monster; party = the few heroes the scene needs, on the left.
  function world(m, party, monAnim, extra) {
    var el = $("hgWorld");
    el.className = "hg-world scene-stage stage-" + m.id;
    el.innerHTML =
      '<img class="scene-bg" src="../' + esc(m.bg) + '" style="' + bgFilter(m) + '" alt="">' +
      (extra || "") +
      '<div class="actors-row" id="hgRow">' +
        '<div class="hg-party" id="hgParty">' + partyHtml(party) + '</div>' +
        monsterHtml(m, monAnim) +
      '</div>' +
      '<div class="hg-fx" id="hgFx"></div>';
    worldMonsterId = worldKey(m);
    backdrop("../" + m.bg);
    fit();
    if (el.querySelector(".work-slot.is-painted")) DH.Screens.kit.snapCrew(el);   // onto a painted slope (laid out after fit)
  }

  // quest days reuse ids ("task" for every work scene, a monster for several fights): key the world on more
  function worldKey(m) {
    return m.id + "|" + (m.ob || "") + "|" + m.name + "|" + (m.hang ? JSON.stringify(m.hang) : "") + "|" + (m.slope ? m.slope.deg : "") + "|" + (m.bg || "");
  }

  function backdrop(src) { var b = $("hgBackdrop"); if (b && b.getAttribute("src") !== src) b.src = src; }

  function monsterHtml(m, anim) {
    // monster sprites are relative to the game root; this page lives one folder down.
    // A work target (quest days) is a prop: its picture is a data URL in DH.PROP_SPRITES.
    var src = m.work ? ((DH.PROP_SPRITES && DH.PROP_SPRITES[m.ob]) || "") : "../" + m.sprite;
    var mm = Object.assign({}, m, { sprite: src });
    var html = DH.Screens.monsterHtml(mm, anim || "anim-mon-idle");
    return html.replace(/src="assets\//g, 'src="../assets/');
  }

  function partyHtml(party) {
    return (party || []).slice(0, 5).map(function (p, i) {
      return '<div class="actor-unit hg-hero" data-i="' + i + '" data-id="' + esc(p.id || "") + '">' +
        DH.Avatar.render(p.look, p.job, { streak: p.streak || 0, streakBroken: !!p.streakBroken }) +
        '<div class="actor-tag">' + esc(p.name) + '</div></div>';
    }).join("");
  }

  function setMonsterAnim(anim) {
    var slot = document.querySelector("#hgWorld .monster-slot");
    if (!slot) return;
    slot.className = slot.className.replace(/\banim-mon-[a-z]+\b/g, "").trim() + " " + anim;
    void slot.offsetWidth;
  }
  function restartMonsterAnim(anim) {
    var slot = document.querySelector("#hgWorld .monster-slot");
    if (!slot) return;
    slot.className = slot.className.replace(/\banim-mon-[a-z]+\b/g, "").trim();
    void slot.offsetWidth;
    slot.classList.add(anim);
  }

  // Distance (in world px) from a hero to the monster, for dash / lunge animations.
  function gapTo(heroEl) {
    var mon = document.querySelector("#hgWorld .monster-obj, #hgWorld .work-prop");
    if (!mon || !heroEl) return 80;
    var a = heroEl.querySelector(".avatar-stack").getBoundingClientRect(), b = mon.getBoundingClientRect();
    return Math.max(30, (b.left - a.right) / scale() + 12);
  }

  var activePops = typeof WeakMap === "function" ? new WeakMap() : null;

  // Lowest non-negative slot index not currently used by live pops on the same target.
  function popSlot(liveSlots) {
    var used = {};
    (liveSlots || []).forEach(function (s) { used[s] = true; });
    var i = 0;
    while (used[i]) i++;
    return i;
  }

  // A floating number / label at a world element (stacks by measured height & wraps into 2nd column).
  function pop(targetEl, html, cls) {
    var fx = $("hgFx"), world = $("hgWorld");
    if (!fx || !targetEl) return;
    var r = targetEl.getBoundingClientRect(), wr = world.getBoundingClientRect(), k = scale() || 1;
    var isTotal = cls && String(cls).indexOf("is-total") >= 0;
    var baseX = (r.left + r.width / 2 - wr.left) / k;
    var baseY = (r.top + r.height * 0.15 - wr.top) / k;
    var live = (!isTotal && activePops)
      ? (activePops.get(targetEl) || []).filter(function (item) { return item && item.el && item.el.isConnected; })
      : [];
    var slot = !isTotal ? popSlot(live.map(function (item) { return item.slot; })) : 0;

    var d = document.createElement("div");
    d.className = "hg-pop " + (cls || "");
    d.innerHTML = html;
    fx.appendChild(d);

    var pw = Math.ceil(d.offsetWidth || 0);
    var ph = Math.ceil(d.offsetHeight || 0);
    var step = ph + 4;
    var col = isTotal ? 0 : Math.floor(slot / 3);
    var row = isTotal ? 0 : (slot % 3);
    var topY = Math.max(ph + 8, baseY - row * step);
    var cx = baseX + (col > 0 ? col * pw * 0.6 : 0);
    var minLeft = 6, maxLeft = Math.max(minLeft, W - pw - 6);
    var leftEdge = Math.max(minLeft, Math.min(maxLeft, cx - pw / 2));
    d.style.left = Math.round(leftEdge + pw / 2) + "px";
    d.style.top = Math.round(topY) + "px";

    var entry = null;
    if (!isTotal && activePops) {
      entry = { el: d, slot: slot };
      live.push(entry);
      activePops.set(targetEl, live);
    }
    setTimeout(function () {
      if (activePops && entry) {
        var curList = (activePops.get(targetEl) || []).filter(function (item) { return item !== entry && item.el && item.el.isConnected; });
        activePops.set(targetEl, curList);
      }
      d.remove();
    }, isTotal ? 2300 : 1800);
  }

  // ---------------------------------------------------------------- top bar
  function bar(v) {
    var m = v.monster;
    var d = v.day;
    var where = d ? 'วันที่ ' + d.no : 'ด่าน ' + (v.stageIdx + 1) + '/' + v.stages;
    $("hgStage").innerHTML = m ? '<small>' + where + '</small><b>' + esc(m.name.split(" (")[0]) + '</b>' : "";
    var hpEl = $("hgHp");
    if ((!m || m.work || v.noHp) && hpEl) hpEl.innerHTML = "";     // no HP bar on self-paced endings, work scenes, or no-HP mode
    if (m && !m.work && !v.noHp && hpEl) {
      var pct = Math.max(0, Math.min(100, 100 * m.hp / Math.max(1, m.maxHp)));
      var txt = 'HP ' + m.hp.toLocaleString() + ' / ' + m.maxHp.toLocaleString() + (m.isBoss ? ' · เฟส ' + m.phase + '/3' : '');
      var fill = hpEl.querySelector(".hg-hp-track i");
      var span = hpEl.querySelector("span");
      if (fill && span) {
        fill.classList.remove("work-fill");
        fill.style.width = pct + "%";
        span.textContent = txt;
      } else {
        hpEl.innerHTML = '<div class="hg-hp-track"><i style="width:' + pct + '%"></i></div><span>' + txt + '</span>';
      }
    }
    $("hgQ").innerHTML = v.qNum ? 'ข้อ <b>' + v.qNum + '</b>/' + v.qTotal : 'รวม ' + v.qTotal + ' ข้อ';
  }

  function setButtons(main, sec) {
    var n = $("hgNext"), s = $("hgSec");
    if (!n) return;
    n.hidden = !main;
    if (main) { n.innerHTML = main; n.disabled = false; }
    s.hidden = !sec;
    if (sec) s.innerHTML = sec;
  }

  function caption(html, cls) {
    var c = $("hgCaption");
    if (!c) return;
    c.hidden = !html;
    c.className = "hg-caption" + (cls ? " " + cls : "");
    c.innerHTML = html || "";
  }

  // seconds left until a server timestamp
  function left(ts) { return Math.max(0, Math.ceil((ts - (Date.now() + clockSkew)) / 1000)); }
  function leftRaw(ts) { return Math.max(0, (ts - (Date.now() + clockSkew)) / 1000); }

  // ---------------------------------------------------------------- routing
  function show(view, context) {
    ctx = context;
    if (view.now) clockSkew = view.now - Date.now();
    var first = !$("hgRoot");
    if (first) shell();
    var prev = v;
    v = view;
    bar(v);
    if (first) people();
    // "end game" is for the class game while it runs; self-paced has its own end button, the end screens need none
    var eb = $("hgEnd");
    if (eb) eb.hidden = !!v.self || v.phase === "SELF" || v.phase === "FINAL" || v.phase === "SUMMARY";
    if (DH.Music && DH.Music.sync) DH.Music.sync(v.phase, v.monster);
    var sc = scenes[v.phase];
    if (!cur || cur.phase !== v.phase) {
      if (cur && cur.scene.leave) cur.scene.leave(v);
      cur = { phase: v.phase, scene: sc || {} };
      caption("");
      // the old card fades out on its own copy while the new phase draws
      var L = $("hgLayer");
      if (L.firstChild) {
        var ghost = document.createElement("div");
        ghost.className = L.className + " is-ghost";
        while (L.firstChild) ghost.appendChild(L.firstChild);
        // ids belong to the new card now
        ghost.querySelectorAll("[id]").forEach(function (e) { e.removeAttribute("id"); });
        L.parentNode.insertBefore(ghost, L);
        setTimeout(function () { ghost.remove(); }, 700);
      }
      L.className = "hg-layer";
      if (v.monster && (worldMonsterId !== worldKey(v.monster) || first) && !(sc && sc.ownWorld)) world(v.monster, v.party || [], "anim-mon-idle");
      if (cur.scene.enter) cur.scene.enter(v, prev);
    } else if (cur.scene.update) {
      cur.scene.update(v, prev);
    }
    clearInterval(tickTimer);
    if (cur.scene.tick) { cur.scene.tick(v); tickTimer = setInterval(function () { cur.scene.tick(v); }, 250); }
  }

  // live "answered" counter while a question is open
  function progress(m) {
    if (v && v.phase === "QUESTION") {
      v.answered = m.answered;
      if (m.players) v.players = m.players;   // a student removed mid-question: "sent 0/5" becomes "0/4"
      if (cur.scene.update) cur.scene.update(v);
    }
  }

  function hide() {
    clearInterval(tickTimer);
    document.body.classList.remove("danger-edge");
    if (DH.Music && DH.Music.stop) DH.Music.stop();
    cur = null; v = null;
    var root = $("game");
    if (root) { root.hidden = true; root.innerHTML = ""; }
    window.removeEventListener("resize", fit);
  }

  DH.HostGame = {
    scene: function (phases, def) { [].concat(phases).forEach(function (p) { scenes[p] = def; }); },
    show: show,
    progress: progress,
    people: people,
    hide: hide,
    popSlot: popSlot,
    // helpers for the scene files
    kit: {
      world: world, partyHtml: partyHtml, setMonsterAnim: setMonsterAnim, restartMonsterAnim: restartMonsterAnim,
      gapTo: gapTo, pop: pop, backdrop: backdrop, setButtons: setButtons, caption: caption, left: left, leftRaw: leftRaw, bar: bar,
      send: function (m) { ctx.send(m); }, ctx: function () { return ctx; }, view: function () { return v; },
      layer: function () { return $("hgLayer"); }, $: $, esc: esc, scale: scale
    }
  };
})();
