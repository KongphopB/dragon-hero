// End-to-end test of the classroom server over real WebSockets (needs Node 22+ for the built-in client).
//   npm test
"use strict";
const { spawn } = require("child_process");
const path = require("path");

const PORT = 18000 + Math.floor(Math.random() * 1000);
const BASE = "http://127.0.0.1:" + PORT;
let failures = 0;
const ok = (cond, label) => { console.log((cond ? "  ✓ " : "  ✗ ") + label); if (!cond) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A test client that records every message and can wait for one matching a predicate.
function client() {
  const sock = new WebSocket("ws://127.0.0.1:" + PORT + "/ws");
  const c = { sock, msgs: [], waiters: [], closed: false };
  sock.onmessage = (e) => {
    const m = JSON.parse(e.data);
    c.msgs.push(m);
    c.waiters = c.waiters.filter((w) => { if (w.pred(m)) { w.res(m); return false; } return true; });
  };
  sock.onclose = () => { c.closed = true; };
  c.ready = new Promise((r) => { sock.onopen = r; });
  c.send = (o) => sock.send(JSON.stringify(o));
  c.wait = (pred, ms = 3000) => {
    const hit = c.msgs.filter(pred).pop();
    if (hit) return Promise.resolve(hit);
    return new Promise((res, rej) => {
      c.waiters.push({ pred, res });
      setTimeout(() => rej(new Error("timeout waiting for message")), ms);
    });
  };
  c.next = (pred, ms) => { c.msgs = []; return c.wait(pred, ms); };
  return c;
}

const LOOK = { v: 2, race: "elf", skin: 1, hair: "long", hairColor: 2, outfit: "archer", main: 4, trim: 1, eyes: "big", mouth: "smile", blush: true, weapons: {} };

async function main() {
  const proc = spawn(process.execPath, [path.join(__dirname, "index.js")], { env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: "pipe" });
  let out = "";
  proc.stdout.on("data", (d) => { out += d; });
  proc.stderr.on("data", (d) => { out += d; });
  for (let i = 0; i < 50 && !out.includes("running"); i++) await sleep(100);

  try {
    console.log("HTTP");
    let r = await fetch(BASE + "/");
    ok(r.url.endsWith("/classroom/") && r.status === 200, "/ redirects to the classroom landing page");
    r = await fetch(BASE + "/js/data/stages.js");
    ok(r.status === 200 && (r.headers.get("content-type") || "").includes("javascript"), "game files are served");
    r = await fetch(BASE + "/server/rooms.js");
    ok(r.status === 404, "server source is not served");
    r = await fetch(BASE + "/js/../server/rooms.js");
    ok(r.status === 404 || r.status === 403, "path traversal is blocked");
    r = await fetch(BASE + "/api/info");
    const info = await r.json();
    ok(Array.isArray(info.lan) && info.port === PORT, "/api/info lists LAN addresses");
    r = await fetch(BASE + "/healthz");
    ok(r.status === 200 && (r.headers.get("content-type") || "").includes("text/plain") && (await r.text()) === "ok", "/healthz answers 200 ok (text/plain)");
    {
      const cdn = require("./cdn");
      const b = cdn.base("22c8b77");
      ok(b === "https://cdn.jsdelivr.net/gh/KongphopB/dragon-hero@22c8b77" && cdn.base("") === null && cdn.base("main; rm") === null,
        "CDN base is built only from a commit hash");
      ok(cdn.cdnUrl(b, "assets/bg/bg plaza.webp") === b + "/assets/bg/bg%20plaza.webp" && cdn.cdnUrl(b, "js/main.js") === b + "/js/main.js",
        "CDN address for a static file");
      ok(cdn.cdnUrl(b, "classroom/host.html") === null && cdn.cdnUrl(b, "classroom") === null && cdn.cdnUrl(null, "js/main.js") === null,
        "pages, folders and a switched-off CDN stay here");
    }

    console.log("Rooms");
    const host = client(); await host.ready;
    host.send({ t: "host:create", settings: { cls: "ม.4/2 <b>", mode: "sync", length: "short", opts: { cards: false } } });
    const room = await host.wait((m) => m.t === "room");
    ok(/^\d{6}$/.test(room.code) && room.hostToken, "teacher gets a 6-digit code and a host token");
    ok(room.settings.cls === "ม.4/2 b" && room.settings.opts.cards === false && room.settings.opts.showCounts === false && room.settings.length === "short", "room settings are cleaned and kept (showCounts defaults off)");
    r = await fetch(BASE + "/api/room/" + room.code);
    ok((await r.json()).ok === true, "/api/room/<code> finds the room");
    r = await fetch(BASE + "/api/room/000000");
    ok((await r.json()).ok === false, "unknown code is reported");

    const bad = client(); await bad.ready;
    bad.send({ t: "join", code: "000000" });
    ok((await bad.wait((m) => m.t === "error")).reason === "no_room", "joining a wrong code is refused");

    // 30 phones join at once and make characters
    const kids = [];
    for (let i = 0; i < 30; i++) { const k = client(); kids.push(k); }
    await Promise.all(kids.map((k) => k.ready));
    kids.forEach((k) => k.send({ t: "join", code: room.code }));
    const toks = await Promise.all(kids.map((k) => k.wait((m) => m.t === "joined")));
    ok(toks.every((t) => t.token) && new Set(toks.map((t) => t.token)).size === 30, "30 students joined with their own tokens");
    let lobby = await host.next((m) => m.t === "lobby" && m.creating === 30);
    ok(lobby.players.length === 0, "students still making characters are not on the teacher screen yet");
    kids.forEach((k, i) => k.send({ t: "char", name: i < 2 ? "ต้น" : "นักเรียน " + i, job: ["warrior", "mage", "archer", "knight", "priest"][i % 5], look: LOOK }));
    lobby = await host.next((m) => m.t === "lobby" && m.players.length === 30);
    ok(lobby.players.length === 30 && lobby.creating === 0, "all 30 characters show up in the lobby");
    const names = lobby.players.map((p) => p.name);
    ok(names.includes("ต้น") && names.includes("ต้น 2"), "duplicate names get a number");
    ok(lobby.players.every((p) => p.look && p.look.race === "elf" && p.look.ears === "elf" && p.look.v === 3 && /^#[0-9a-f]{6}$/.test(p.look.skin)), "looks are upgraded to v3 and passed through");
    const cnt = await kids[5].wait((m) => m.t === "count" && m.count === 30);
    ok(cnt.count === 30, "students see how many classmates are in");

    // validation
    const k0 = kids[0];
    k0.send({ t: "char", name: "  เหี้ย  ", job: "warrior", look: LOOK });
    ok((await k0.next((m) => m.t === "char_error")).message.length > 0, "rude names are refused");
    k0.send({ t: "char", name: "x".repeat(50) + "<script>", job: "hacker", look: { v: 3, race: "dragon", head: "bad", ears: "bad_ear", tail: "bad_tail", horns: "bad_horn", coat: "bad_coat", coatColor2: "oops", coatColor3: "#12", markings: "bad_mark", skin: "javascript:alert(1)", hairColor: "#xyz", eyeColor: "#123", markColor: "red", main: "99", trim: "", hatColor: "#gggggg", accColor: null, hair: "../../x", hat: "<img>", weapons: { warrior: "nuke" } } });
    const me = await k0.next((m) => m.t === "you");
    const isHex = (s) => typeof s === "string" && /^#[0-9a-f]{6}$/.test(s);
    ok(me.name.length === 18 && !me.name.includes("<"), "names are trimmed and stripped of tags");
    ok(me.job === "warrior" && me.look.v === 3 && me.look.race === "human" && me.look.head === "human" && me.look.ears === "" && me.look.tail === "" && me.look.horns === "" && me.look.coat === "solid" && me.look.markings === ""
      && isHex(me.look.skin) && isHex(me.look.hairColor) && isHex(me.look.eyeColor) && isHex(me.look.markColor) && isHex(me.look.coatColor2) && isHex(me.look.coatColor3) && isHex(me.look.main) && isHex(me.look.trim) && isHex(me.look.hatColor) && isHex(me.look.accColor)
      && me.look.hair === "short" && me.look.hat === "" && !me.look.weapons.warrior, "a tampered v3 look (bad ids & bad colours) is rebuilt safely from the catalogue");
    // Valid v3 mix-and-match + coat pattern + free hex colours pass through untouched
    k0.send({ t: "char", name: "MixHero", job: "archer", look: { v: 3, race: "dog", head: "dog_short", ears: "dog_point", tail: "curl", horns: "small", coat: "urajiro", coatColor2: "#faf0de", coatColor3: "#242630", hair: "", skin: "#12ab34", hairColor: "#ff00aa", eyeColor: "#00ffcc", markColor: "#abcdef", main: "#112233", trim: "#445566", hatColor: "#778899", accColor: "#aabbcc", hat: "2", acc: "scarf", pet: "owl" } });
    const meMix = await k0.next((m) => m.t === "you");
    ok(meMix.look.v === 3 && meMix.look.head === "dog_short" && meMix.look.ears === "dog_point" && meMix.look.tail === "curl" && meMix.look.coat === "urajiro" && meMix.look.coatColor2 === "#faf0de" && meMix.look.coatColor3 === "#242630" && meMix.look.horns === "small" && meMix.look.hair === "" && meMix.look.skin === "#12ab34" && meMix.look.hatColor === "#778899" && meMix.look.accColor === "#aabbcc", "valid v3 mix-and-match parts, coat pattern, and free hex colours are preserved");

    // reconnect
    const kid7 = kids[7], tok7 = toks[7].token;
    kid7.sock.close();
    lobby = await host.next((m) => m.t === "lobby" && m.players.some((p) => p.name === "นักเรียน 7" && !p.online));
    ok(true, "a dropped phone shows as offline but keeps its place");
    const back = client(); await back.ready;
    back.send({ t: "join", code: room.code, token: tok7 });
    const you7 = await back.wait((m) => m.t === "you");
    ok(you7.ready && you7.name === "นักเรียน 7", "reconnecting with the token restores the same character");
    lobby = await host.next((m) => m.t === "lobby" && m.players.some((p) => p.name === "นักเรียน 7" && p.online));
    ok(lobby.players.length === 30, "no duplicate after reconnect");

    // kick
    const target = lobby.players.find((p) => p.name === "นักเรียน 9");
    host.send({ t: "host:kick", id: target.id });
    await kids[9].wait((m) => m.t === "kicked");
    ok(true, "kicked student is told");
    lobby = await host.next((m) => m.t === "lobby" && m.players.length === 29);
    ok(!lobby.players.some((p) => p.name === "นักเรียน 9"), "kicked student leaves the lobby");
    const again = client(); await again.ready;
    again.send({ t: "join", code: room.code, token: toks[9].token });
    ok((await again.wait((m) => m.t === "error")).reason === "kicked", "kicked student cannot come back with the same token");

    // a student cannot act as the teacher
    kids[3].send({ t: "host:kick", id: lobby.players[0].id });
    kids[3].send({ t: "host:start" });
    await sleep(400);
    ok(host.msgs.every((m) => m.t !== "lobby" || m.players.length === 29) && !kids[3].msgs.some((m) => m.phase === "STARTED"), "students cannot send teacher commands");

    // teacher refresh
    const host2 = client(); await host2.ready;
    host2.send({ t: "host:resume", code: room.code, hostToken: "wrong" });
    ok((await host2.wait((m) => m.t === "error")).reason === "no_room", "resume with a wrong host token is refused");
    host2.send({ t: "host:resume", code: room.code, hostToken: room.hostToken });
    lobby = await host2.wait((m) => m.t === "lobby");
    ok(lobby.players.length === 29, "teacher can reload the page and get the room back");

    // bots
    host2.send({ t: "host:bots", n: 5 });
    lobby = await host2.next((m) => m.t === "lobby" && m.players.length === 34);
    ok(lobby.players.filter((p) => p.bot).length === 5, "test bots join");

    // start
    const late = client(); await late.ready;
    late.send({ t: "join", code: room.code });
    await late.wait((m) => m.t === "joined");
    host2.send({ t: "host:start" });
    await kids[4].wait((m) => m.t === "game" && m.phase === "INTRO");
    ok(true, "students are told the game started");
    ok(!!(await late.wait((m) => m.t === "started_without_you")), "a student still on the character screen is told they missed the start");
    const later = client(); await later.ready;
    later.send({ t: "join", code: room.code });
    ok((await later.wait((m) => m.t === "error")).reason === "started", "new students cannot join after the start");

    // flooding and oversized messages
    const flood = client(); await flood.ready;
    flood.sock.send("x".repeat(70000));
    await sleep(300);
    ok(flood.closed, "an oversized message closes that connection");
    r = await fetch(BASE + "/healthz");
    ok(r.status === 200 && (await r.text()) === "ok", "server is still healthy afterwards");

    // close room
    host2.send({ t: "host:close" });
    await kids[4].wait((m) => m.t === "closed");
    r = await fetch(BASE + "/api/room/" + room.code);
    ok((await r.json()).ok === false, "closing the room tells students and removes it");

    await gameTest();
    await kickTest();
    await tacticsTest();
    await selfPacedTest();
    await packsTest();
    await questDaysTest();
    questBalanceTest();
    await soloRulesTest();
  } catch (e) {
    failures++;
    console.log("  ✗ " + e.message);
    // show the server's own error, if it threw one
    if (out.includes("Error")) console.log("  server output:\n" + out.split("\n").filter((l) => /Error|at /.test(l)).slice(0, 12).join("\n"));
  } finally {
    proc.kill();
  }
  console.log(failures ? "\n" + failures + " FAILED" : "\nall passed");
  process.exit(failures ? 1 : 0);
}

// A whole short game: 3 real students (one always right, one always wrong, one who drops out
// mid-question and comes back) plus 8 quick bots, played from the departure to the CSV.
async function gameTest() {
  console.log("Game");
  const { DH } = require("./shared");
  const G = require("./game");
  ok(DH.QUESTIONS.every((q) => typeof q.win === "string" && q.win.trim().length > 0 && typeof q.lose === "string" && q.lose.trim().length > 0), "every bank question has non-empty win and lose lines");
  const pub0 = G.publicQuestion(DH.QUESTIONS[0]);
  ok(!("win" in pub0) && !("lose" in pub0) && !("why" in pub0), "publicQuestion hides win, lose, and why before reveal");
  const keyPlace = (qid) => {
    const q = DH.QUESTIONS.find((x) => x.id === qid);
    // the same force can appear twice (two contact forces P): those become a list of angles
    const mk = (list) => list.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
    return Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
  };

  const host = client(); await host.ready;
  host.send({ t: "host:create", settings: { cls: "test", mode: "sync", length: "short", pace: "normal", pack: "std_all", opts: { autoNext: false } } });
  const room = await host.wait((m) => m.t === "room");
  const names = ["เก่ง", "พลาด", "หลุด"];
  const kids = names.map(() => client());
  await Promise.all(kids.map((k) => k.ready));
  kids.forEach((k) => k.send({ t: "join", code: room.code }));
  const toks = await Promise.all(kids.map((k) => k.wait((m) => m.t === "joined")));
  kids.forEach((k, i) => k.send({ t: "char", name: names[i], job: i === 0 ? "archer" : "warrior", look: LOOK }));
  await host.wait((m) => m.t === "lobby" && m.players.length === 3);
  host.send({ t: "host:bots", n: 8 });
  await host.next((m) => m.t === "lobby" && m.players.length === 11);
  host.send({ t: "host:botspeed", speed: 0.05 });

  host.send({ t: "host:start" });
  const intro = await host.next((m) => m.t === "game" && m.phase === "INTRO");
  ok(intro.walkers.length === 5 && intro.monster.id === "slime", "departure shows 5 students and the first monster is the slime");
  ok(intro.qTotal === 8, "short game = 8 questions");
  const hp0 = intro.monster.maxHp;
  const Gmod = require("./game");
  ok(hp0 === Math.round(1 * 100 * Gmod.HP_FACTOR * 11), "monster HP scales with class size (11 players)");

  let sawBoard = false;
  let phase = "INTRO", qSeen = 0, revealOk = false, battleOk = false, boardOk = false, reconnectOk = false, damageOk = false;
  let wrongCard = 0, stagesSeen = new Set(["slime"]);
  let drop = kids[2];
  for (let step = 0; step < 120 && phase !== "SUMMARY"; step++) {
    host.send({ t: "host:next" });
    const v = await host.next((m) => m.t === "game" && m.phase !== phase, 15000);
    phase = v.phase;
    if (v.monster) stagesSeen.add(v.monster.id);
    if (phase === "QUESTION") {
      qSeen++;
      if (qSeen === 1) ok((!v.q.ex && !v.q.why), "teacher's question view has no answer key while students answer");
      const pq = await kids[0].wait((m) => m.t === "game" && m.phase === "QUESTION" && m.qNum === v.qNum);
      if (qSeen === 1) ok((!pq.q.ex && !pq.q.why && pq.endsAt > pq.now), "phones get the question without the key and with a deadline");
      kids[0].send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });
      kids[1].send({ t: "answer", qn: v.qNum, place: { all: { W: 90 } } });
      kids[1].send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });   // second try is ignored
      if (qSeen === 2) {
        // student 3 drops out mid-question and comes back
        drop.sock.close();
        await sleep(200);
        drop = client(); await drop.ready;
        drop.send({ t: "join", code: room.code, token: toks[2].token });
        const back = await drop.wait((m) => m.t === "game" && m.phase === "QUESTION");
        reconnectOk = back.qNum === v.qNum && back.answered === false;
        kids[2] = drop;
      }
      drop.send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });
      // everyone answered (bots are fast) -> server reveals on its own
      const rv = await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === v.qNum, 15000);
      phase = "REVEAL";
      if (qSeen === 1) {
        revealOk = rv.q.ex && rv.q.why && rv.showCounts === false && rv.reveal.answered === 11 && rv.reveal.arrows && Object.keys(rv.reveal.arrows).length > 0;
        const mine0 = await kids[0].wait((m) => m.t === "game" && m.phase === "REVEAL");
        const mine1 = await kids[1].wait((m) => m.t === "game" && m.phase === "REVEAL");
        damageOk = mine0.mine.acc === 1 && mine0.mine.dmg > 100 && mine1.mine.acc < 0.5 && mine1.mine.dmg === 0;
        const b = rv.reveal;
        ok(b.full + b.part + b.wrong === 11, "reveal counts every answer");
        ok(Array.isArray(b.wrongSamples) && b.wrongSamples.length >= 1 && b.wrongSamples[0].place && b.wrongSamples[0].count >= 1,
          "T66: reveal includes anonymized wrongSamples for the teacher board");
        ok(Array.isArray(b.forces) && b.forces.length >= 1 && b.forces.every((f) => typeof f.ok === "number" && f.total === 11),
          "T66: reveal computes per-force accuracy counts");
      }
    }
    if (phase === "BATTLE") {
      const at = v.battle.attackers;
      if (!battleOk) {
        const hits = at.filter((a) => a.hit), misses = at.filter((a) => !a.hit);
        battleOk = at.length <= 3 && (v.party || []).length <= 3 && hits.length >= 1 && hits.every((a, i) => i === 0 || a.secs >= hits[i - 1].secs || a.acc < 1);
        wrongCard += misses.length;
      }
    }
    if (phase === "BOARD") sawBoard = true;
    if (phase === "BOARD" && !boardOk) {
      boardOk = v.board.length === 10 && v.board.every((r, i) => i === 0 || v.board[i - 1].score >= r.score);
      const top = v.board.find((r) => r.name === "เก่ง");
      ok(!!top, "the student who always answers right is on the top-10 board");
    }
  }
  ok(revealOk, "reveal sends the key, explanation and the class's arrows");
  ok(damageOk, "right answers deal damage (with speed bonus), wrong ones deal none");
  ok(battleOk, "a fight shows only 3 heroes (attackers and the stage line), fastest correct first");
  const finalBoard = (host.msgs.filter((m) => m.t === "game" && m.phase === "SUMMARY").pop() || {}).board || [];
  const finalSorted = finalBoard.length === 11 && finalBoard.every((r, i) => i === 0 || finalBoard[i - 1].score >= r.score);
  // monsters can fall in one question (no leaderboard screen then); the final ranking is always checked
  ok((sawBoard ? boardOk : true) && finalSorted, "leaderboard is sorted by damage" + (sawBoard ? "" : " (final ranking; no mid-game board this run)"));
  ok(reconnectOk, "a student who drops mid-question gets the same open question back");
  ok(qSeen === 8 || stagesSeen.has("dragon"), "the game runs through to the dragon (" + qSeen + " questions, " + [...stagesSeen].join(" > ") + ")");
  ok(phase === "SUMMARY", "game reaches the class summary");
  const sum = host.msgs.filter((m) => m.t === "game" && m.phase === "SUMMARY").pop();
  ok(sum && sum.summary.questions.length === qSeen && Array.isArray(sum.summary.mistakes), "summary lists every question and the class's common mistakes");
  ok(sum && sum.summary.questions.every((q) => q.q && q.q.ex && Array.isArray(q.forces) && q.forces.length >= 1),
    "T66: summary questions include answer FBD snapshot and per-force accuracy");
  const fin = host.msgs.filter((m) => m.t === "game" && m.phase === "SUMMARY").pop();
  ok(fin.board.length === 11 && (fin.result === "win" || fin.result === "lose"), "final board ranks all 11 and has a result");
  const me = kids[0].msgs.filter((m) => m.t === "game" && m.me).pop();
  ok(me && me.me.correct === qSeen && me.rank >= 1, "phones get a personal summary" + (me && me.me.correct !== qSeen ? " (correct " + me.me.correct + "/" + qSeen + ", answered " + me.me.answered + ")" : ""));

  let r = await fetch(BASE + "/api/room/" + room.code + "/results.csv?key=" + room.hostToken);
  const text = await r.text();
  ok(r.status === 200 && text.split("\r\n").length >= 13 && text.includes("เก่ง"), "teacher can download the results CSV");
  ok(text.includes('"ระดับ: พื้นราบ"') && text.includes('"ระดับ: แตกแรง"') && text.includes('"เวลาเฉลี่ย (ms)"') && text.includes('"จำนวนแก้เฉลี่ย"') && text.includes('"คริติคอล"'), "CSV includes per-topic mastery tiers, avg ms, avg edits, and crits");
  // the CSV mirrors the teacher's summary screen and every student's phone summary (owner 2026-12-14)
  const sec = ["ข้อมูลห้อง", "อันดับรวม", "จุดที่ห้องพลาดบ่อย", "ถูกครบแยกตามเรื่อง", "วิเคราะห์แต่ละข้อ", "ความถูกต้องรายแรง", "ผลรายคนรายข้อ"];
  ok(sec.every((s) => text.includes('"' + s + '"')), "CSV has every summary section (" + sec.filter((s) => !text.includes('"' + s + '"')).join(", ") + ")");
  const perRow = text.split("\r\n").slice(text.split("\r\n").indexOf(text.split("\r\n").find((l) => l.startsWith('"ผลรายคนรายข้อ"'))) + 2).filter((l) => l.trim());
  ok(perRow.length === 11 * qSeen && perRow.some((l) => l.includes('"เก่ง"') && l.includes('"ถูกครบ"')), "CSV has one row per student per question (" + perRow.length + " rows, want " + 11 * qSeen + ")");
  // nothing twice (owner 2026-12-14): the class curve's per-question % is already in the per-question block,
  // the question text lives there once, and a class game's "out of" is the room's question count
  const firstQ = sum.summary.questions[0].t;
  ok(!text.includes('"กราฟพัฒนาการทั้งห้อง"') && text.includes('"เฉลี่ย 3 ข้อล่าสุด (%)"') && !text.includes('"จากทั้งหมด"') &&
    text.split(firstQ).length === 2 && !perRow.some((l) => l.includes(firstQ)), "CSV repeats nothing (no curve block, question text once, no 'out of' column)");
  ok(sum && Array.isArray(sum.summary.classCurve) && Array.isArray(sum.summary.studentGrid) && sum.summary.studentGrid.length === 11, "class summary includes learning curve and student×topic mastery grid");
  ok(me && me.me && Array.isArray(me.me.log) && me.me.tiers && typeof me.me.telemetry.avgMs === "number", "phone final summary includes log, topic tiers, and telemetry");
  r = await fetch(BASE + "/api/room/" + room.code + "/results.csv?key=nope");
  ok(r.status === 403, "CSV needs the teacher's key");

  host.send({ t: "host:lobby" });
  const lob = await host.wait((m) => m.t === "lobby" && m.phase === "LOBBY");
  ok(lob.players.length === 11, "play again: everyone is back in the lobby");
  host.send({ t: "host:close" });
}

// Tactics (milestone 3) with 4 students and no bots, so every outcome is predictable:
// class shield at 75%, hearts lost below 70%, cards, the priest's heal, the card reward.
// The teacher removes a student in the middle of a game (owner 2026-12-16: a rude name would stay on the
// projector until the end): the student is told and cannot come back, and if everyone left has answered,
// the question is revealed without waiting for the clock.
async function kickTest() {
  console.log("Kick during the game");
  const host = client(); await host.ready;
  host.send({ t: "host:create", settings: { cls: "kick", mode: "sync", length: "short", pace: "untimed", opts: { cards: false } } });
  const room = await host.wait((m) => m.t === "room");
  const kids = [client(), client(), client()];
  await Promise.all(kids.map((k) => k.ready));
  kids.forEach((k) => k.send({ t: "join", code: room.code }));
  const joined = await Promise.all(kids.map((k) => k.wait((m) => m.t === "joined")));
  kids.forEach((k, i) => k.send({ t: "char", name: "K" + i, job: "warrior", look: LOOK }));
  const lob = await host.wait((m) => m.t === "lobby" && m.players.length === 3);
  host.send({ t: "host:start" });
  await host.wait((m) => m.t === "game" && m.phase === "INTRO");
  host.send({ t: "host:next" });
  await host.next((m) => m.t === "game" && m.phase === "ENCOUNTER");
  host.send({ t: "host:next" });
  const q = await host.next((m) => m.t === "game" && m.phase === "QUESTION");
  kids[0].send({ t: "answer", qn: q.qNum, place: { all: {} } });
  kids[1].send({ t: "answer", qn: q.qNum, place: { all: {} } });
  await kids[1].wait((m) => m.t === "answered");
  await sleep(900);
  ok(!host.msgs.some((m) => m.t === "game" && m.phase === "REVEAL"), "an untimed question waits for the student who has not answered");
  const bad = lob.players.find((p) => p.name === "K2");
  host.send({ t: "host:kick", id: bad.id });
  ok(!!(await kids[2].wait((m) => m.t === "kicked")), "the removed student is told");
  const left = await host.wait((m) => m.t === "lobby" && m.players.length === 2);
  ok(!left.players.some((p) => p.name === "K2"), "the removed student is off the teacher's list");
  const rv = await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(!!rv, "everyone left has answered, so the question is revealed");
  const back = client(); await back.ready;
  back.send({ t: "join", code: room.code, token: joined[2].token });
  ok((await back.wait((m) => m.t === "error")).reason === "kicked", "the removed student cannot come back");
  host.send({ t: "host:close" });
}

async function tacticsTest() {
  console.log("Tactics");
  const { DH } = require("./shared");
  const keyPlace = (qid) => {
    const q = DH.QUESTIONS.find((x) => x.id === qid);
    const mk = (list) => list.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
    return Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
  };
  const host = client(); await host.ready;
  host.send({ t: "host:create", settings: { cls: "tac", length: "short", pace: "untimed", opts: { cards: true } } });
  const room = await host.wait((m) => m.t === "room");
  const jobs = ["warrior", "archer", "priest", "mage"];
  const kids = jobs.map(() => client());
  await Promise.all(kids.map((k) => k.ready));
  kids.forEach((k) => k.send({ t: "join", code: room.code }));
  await Promise.all(kids.map((k) => k.wait((m) => m.t === "joined")));
  kids.forEach((k, i) => k.send({ t: "char", name: "T" + i, job: jobs[i], look: LOOK }));
  await host.wait((m) => m.t === "lobby" && m.players.length === 4);
  host.send({ t: "host:start" });
  const intro = await kids[0].wait((m) => m.t === "game" && m.phase === "INTRO");
  ok(intro.tac && intro.tac.hearts === 3 && intro.tac.cards[0] === "double", "each student starts with 3 hearts and their job's card");
  host.send({ t: "host:next" });            // -> encounter
  await host.next((m) => m.t === "game" && m.phase === "ENCOUNTER");
  host.send({ t: "host:next" });            // -> question 1
  let q = await host.next((m) => m.t === "game" && m.phase === "QUESTION");
  ok(q.intent && q.intent.id === "open", "the class sees the monster's intent (first question is always 'open')");

  // priest plays heal; a second card in the same question is refused
  kids[2].send({ t: "card", qn: q.qNum, idx: 0 });
  let pv = await kids[2].next((m) => m.t === "game" && m.tac && m.tac.armed);
  ok(pv.tac.armed === "heal" && pv.tac.cards.length === 0, "a student can play a card from their hand");
  // q1 (1/1 in short = monster's last question -> Boss Sweep!): 3 right, 1 wrong = 75% -> NO class shield, wrong player loses 2 hearts (3 -> 1)
  kids.forEach((k, i) => k.send({ t: "answer", qn: q.qNum, place: i === 3 ? { all: {} } : keyPlace(q.q.id) }));
  const r1 = await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(r1.sweep === true && r1.reveal.tactics.shield === undefined && r1.reveal.tactics.heartsLost === 1, "no class shield even at 75% right; monster's last question triggers sweep");
  ok(r1.reveal.tactics.cards.heal === 1, "teacher sees which cards were played");
  const me3 = await kids[3].wait((m) => m.t === "game" && m.phase === "REVEAL");
  ok(me3.tac.hearts === 1 && me3.tac.last.lost === 2 && !me3.tac.last.protectedBy, "wrong student loses 2 hearts on sweep without class shield (3 -> 1)");

  // battle; slime (1 question, HP 260) should fall -> stage-clear heal (+1 heart: 1 -> 2) + card reward
  host.send({ t: "host:next" });
  await host.next((m) => m.t === "game" && m.phase === "BATTLE");
  host.send({ t: "host:next" });
  const after = await host.next((m) => m.t === "game" && m.phase !== "BATTLE");
  if (after.phase === "MON_DEFEAT") {
    const d = await kids[0].wait((m) => m.t === "game" && m.phase === "MON_DEFEAT" && m.draft);
    ok(d.draft.length === 3 && d.draft.some((c) => DH.CARDS[c].kind === "study"), "students get 3 reward cards, always one study card");
    const dm = await kids[3].wait((m) => m.t === "game" && m.phase === "MON_DEFEAT" && m.draft);
    ok(dm.draft.length === 4, "the mage chooses from 4");
    ok(dm.tac.hearts === 2, "stage-clear heal restores +1 heart on monster defeat (1 -> 2)");
    kids[0].send({ t: "draft", cid: d.draft[0] });
    const got = await kids[0].next((m) => m.t === "game" && m.draftPicked);
    ok(got.tac.cards.indexOf(d.draft[0]) >= 0, "the chosen card goes into the hand");
    const prog = await host.wait((m) => m.t === "game" && m.phase === "MON_DEFEAT" && m.drafts && m.drafts.picked === 1);
    ok(prog.drafts.total === 4, "teacher sees how many have chosen");
    host.send({ t: "host:next" });                         // others get a random card
    await host.next((m) => m.t === "game" && m.phase === "ENCOUNTER");
  } else {
    ok(false, "slime should fall to 3 right answers (got " + after.phase + ")");
  }

  // q2 (1/1 in short = sweep): 2 right, 2 wrong -> both wrong lose 2 hearts (no class shield; kids[3] drops 2 -> 0)
  host.send({ t: "host:next" });
  q = await host.next((m) => m.t === "game" && m.phase === "QUESTION");
  kids.forEach((k, i) => k.send({ t: "answer", qn: q.qNum, place: i >= 2 ? { all: {} } : keyPlace(q.q.id) }));
  const r2 = await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(r2.reveal.tactics.heartsLost === 2, "every unsaved wrong answer costs hearts");
  const lost = await kids[3].wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(lost.tac.hearts === Math.max(0, 2 - lost.tac.last.lost) && lost.tac.last.lost === 2, "a student sees the hearts they lost (" + lost.tac.last.lost + ", sweep, intent " + r2.intent.id + ")");
  const gauge = await kids[0].wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(gauge.tac.ult === 2, "the ultimate gauge fills by 1 per full-marks answer");
  host.send({ t: "host:close" });

  // Solo sweep unit check (qInStage = 3): right = 0 hearts lost, wrong = 2 hearts lost, shield card still blocks
  const Tmod = require("./tactics");
  const pOk = { id: "s1", name: "S1", job: "warrior", ready: true, bot: true, sock: null, streak: 0 };
  const pBad = { id: "s2", name: "S2", job: "mage", ready: true, bot: true, sock: null, streak: 0 };
  const pSh = { id: "s3", name: "S3", job: "archer", ready: true, bot: true, sock: null, streak: 0 };
  [pOk, pBad, pSh].forEach((p) => Tmod.setupPlayer(p));
  pSh.armed = "shield";
  const rSw = {
    settings: { mode: "sync", team: "solo", opts: { cards: true } },
    players: new Map([["s1", pOk], ["s2", pBad], ["s3", pSh]]),
    game: {
      tactics: true, intent: "open", stageIdx: 0, qInStage: 3, n: 3, monster: { baseDmg: 100, maxHp: 300 },
      answers: new Map([
        ["s1", { res: { acc: 1, codes: [] }, remRatio: 0.5, dmg: 0 }],
        ["s2", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }],
        ["s3", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }]
      ])
    }
  };
  Tmod.resolveRound(rSw, [pOk, pBad, pSh]);
  ok(pOk.hearts === 3 && pBad.hearts === 1 && pSh.hearts === 3 && pSh.tac.protectedBy === "shield", "solo Boss Sweep (q3): right=0 lost, wrong=2 lost, shield card blocks");

  // T53: Monster heal HP transitions (hpBefore - total = hpAfterHit, then final hp = min(maxHp, hpAfterHit + heal))
  const Gmod = require("./game");
  const hRoom = {
    phase: "REVEAL",
    settings: { mode: "sync", team: "solo", opts: { cards: true } },
    players: new Map(),
    broadcastGame: () => {},
    game: {
      stageIdx: 0, qInStage: 1, qTotal: 4, bossBonusHp: 0,
      monster: { id: "slime", name: "S", subtitle: "", bg: "", sprite: "", hp: 250, maxHp: 300, isBoss: false, phase: 1, count: 2, baseDmg: 100, stage: 1 },
      battle: { total: 80, effect: { type: "heal", amount: 45, why: "ฟื้นตัว" }, attackers: [] },
      answers: new Map(),
      botTimers: []
    }
  };
  Gmod.battle(hRoom);
  clearTimeout(hRoom.game.timer);
  const hvHeal = Gmod.hostView(hRoom);
  ok(hvHeal.battle.hpBefore === 250
    && hvHeal.battle.hpAfterHit === Math.max(0, 250 - 80)
    && hvHeal.monster.hp === Math.min(300, hvHeal.battle.hpAfterHit + 45)
    && hvHeal.battle.healed === Math.min(45, 300 - hvHeal.battle.hpAfterHit),
    "T53/T54: battle stores hpBefore, hpAfterHit, and healed capped at maxHp");

  // T54: full HP + 0 damage -> healed === 0; partial damage capped at maxHp -> healed === min(heal, maxHp - hpAfterHit)
  const fullRoom = {
    phase: "REVEAL",
    settings: { mode: "sync", team: "solo", opts: { cards: true } },
    players: new Map(),
    broadcastGame: () => {},
    game: {
      stageIdx: 0, qInStage: 1, qTotal: 4, bossBonusHp: 0,
      monster: { id: "slime", name: "S", subtitle: "", bg: "", sprite: "", hp: 300, maxHp: 300, isBoss: false, phase: 1, count: 2, baseDmg: 100, stage: 1 },
      battle: { total: 0, effect: { type: "heal", amount: 45, why: "ฟื้นตัว" }, attackers: [] },
      answers: new Map(),
      botTimers: []
    }
  };
  Gmod.battle(fullRoom);
  clearTimeout(fullRoom.game.timer);
  const hvFull = Gmod.hostView(fullRoom);
  ok(hvFull.battle.healed === 0 && hvFull.monster.hp === 300, "T54: heal at full HP with 0 damage gives healed === 0");

  const capRoom = {
    phase: "REVEAL",
    settings: { mode: "sync", team: "solo", opts: { cards: true } },
    players: new Map(),
    broadcastGame: () => {},
    game: {
      stageIdx: 0, qInStage: 1, qTotal: 4, bossBonusHp: 0,
      monster: { id: "slime", name: "S", subtitle: "", bg: "", sprite: "", hp: 300, maxHp: 300, isBoss: false, phase: 1, count: 2, baseDmg: 100, stage: 1 },
      battle: { total: 20, effect: { type: "heal", amount: 45, why: "ชาร์จพลังสำเร็จ" }, attackers: [] },
      answers: new Map(),
      botTimers: []
    }
  };
  Gmod.battle(capRoom);
  clearTimeout(capRoom.game.timer);
  const hvCap = Gmod.hostView(capRoom);
  ok(hvCap.battle.hpAfterHit === 280 && hvCap.battle.healed === Math.min(45, 300 - hvCap.battle.hpAfterHit) && hvCap.monster.hp === 300,
    "T54: heal after partial damage caps healed at maxHp - hpAfterHit");
}

// Self-paced mode (milestone 4): each student plays their own whole run at their own speed.
// Finishing early ends nothing; the game ends when everyone is done or the teacher ends it.
async function selfPacedTest() {
  console.log("Self-paced");
  const { DH } = require("./shared");
  const keyPlace = (qid) => {
    const q = DH.QUESTIONS.find((x) => x.id === qid);
    const mk = (list) => list.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
    return Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
  };
  const host = client(); await host.ready;
  host.send({ t: "host:create", settings: { cls: "self", mode: "self", length: "short", pace: "untimed", opts: { cards: true } } });
  const room = await host.wait((m) => m.t === "room");
  const kids = [client(), client()];
  await Promise.all(kids.map((k) => k.ready));
  kids.forEach((k) => k.send({ t: "join", code: room.code }));
  await Promise.all(kids.map((k) => k.wait((m) => m.t === "joined")));
  kids.forEach((k, i) => k.send({ t: "char", name: ["เร็ว", "ช้า"][i], job: "warrior", look: LOOK }));
  await host.wait((m) => m.t === "lobby" && m.players.length === 2);
  host.send({ t: "host:bots", n: 4 });
  await host.next((m) => m.t === "lobby" && m.players.length === 6);
  host.send({ t: "host:start" });

  const hv = await host.wait((m) => m.t === "game" && m.phase === "SELF");
  ok(hv.self && hv.board.length === 6 && !hv.monster && hv.done === 0, "teacher sees only the damage ranking of all 6");
  let v = await kids[0].wait((m) => m.t === "game" && m.self && m.phase === "ENCOUNTER");
  ok(v.monster.id === "slime" && v.monster.maxHp === 65, "each student meets their own slime first");

  // the fast student plays their whole run, own dragon included
  const fast = kids[0];
  let guard = 0, lastPhase = "ENCOUNTER", sawOwnQuestion = false, dragonHp = 0;
  while (guard++ < 80) {
    await sleep(150);        // a person, not a flood (the server rate-limits each phone)
    if (lastPhase === "QUESTION") {
      sawOwnQuestion = sawOwnQuestion || !v.q.ex;
      fast.send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });
    } else if (lastPhase === "MON_DEFEAT" && v.draft) {
      fast.send({ t: "draft", cid: v.draft[0] });
      await fast.next((m) => m.t === "game" && m.draftPicked);
      fast.send({ t: "next" });
    } else if (lastPhase === "DONE") break;
    else fast.send({ t: "next" });
    v = await fast.next((m) => m.t === "game" && m.self && (m.phase !== lastPhase || (m.phase === "QUESTION" && m.qNum !== v.qNum)), 8000);
    lastPhase = v.phase;
    if (v.monster && v.monster.id === "dragon") dragonHp = v.monster.maxHp;
  }
  ok(sawOwnQuestion, "questions on the phone come without the answer key");
  ok(dragonHp > 0 && dragonHp < 1000, "each student fights their own dragon (HP " + dragonHp + ")");
  ok(lastPhase === "DONE" && v.result === "win", "a student who beats their dragon is done (" + lastPhase + ", " + v.result + ")");
  await sleep(600);
  const still = host.msgs.filter((m) => m.t === "game").pop();
  ok(still.phase === "SELF", "one student finishing does not end the game");
  const hv2 = await host.wait((m) => m.t === "game" && m.phase === "SELF" && m.board.some((x) => x.name === "เร็ว" && x.done));
  ok(hv2.done >= 1 && hv2.board.find((x) => x.name === "เร็ว").won, "teacher's ranking marks who has finished");
  const slow = await kids[1].wait((m) => m.t === "game" && m.self);
  ok(slow.phase === "ENCOUNTER" && slow.monster.id === "slime", "a slow student is still at their own slime: nobody waits for anyone");

  // teacher ends the game: straight to the podium
  host.send({ t: "host:next" });
  const fin = await host.wait((m) => m.t === "game" && m.phase === "FINAL");
  ok(fin.self && fin.selfTotal === 6 && fin.selfWins >= 1, "teacher can end it; the podium counts who beat their dragon (" + fin.selfWins + "/" + fin.selfTotal + ")");
  const pf = await kids[0].wait((m) => m.t === "game" && m.phase === "FINAL");
  ok(pf.myResult === "win", "a phone shows its own result at the end");
  host.send({ t: "host:next" });
  const sum = await host.wait((m) => m.t === "game" && m.phase === "SUMMARY");
  ok(sum.summary.questions.length >= 5 && sum.board.length === 6, "summary lists the questions the class met and ranks everyone");
  host.send({ t: "host:close" });

  // a class of quick bots: the game ends by itself once every one of them is done
  const h2 = client(); await h2.ready;
  h2.send({ t: "host:create", settings: { cls: "self2", mode: "self", length: "short", pace: "untimed", opts: { cards: true } } });
  await h2.wait((m) => m.t === "room");
  h2.send({ t: "host:bots", n: 3 });
  await h2.wait((m) => m.t === "lobby" && m.players.length === 3);
  h2.send({ t: "host:botspeed", speed: 0.05 });
  h2.send({ t: "host:start" });
  const auto = await h2.wait((m) => m.t === "game" && m.phase === "FINAL", 30000).catch((e) => { const last = h2.msgs.filter((m) => m.t === "game").pop(); console.log("    last teacher view:", last && last.phase, JSON.stringify(last && last.board && last.board.map((b) => [b.name, b.score, b.done]))); throw e; });
  ok(auto.selfTotal === 3, "when everyone is done the game moves to the podium on its own");
  h2.send({ t: "host:close" });
}

// Teacher-made packs (milestone 5): the server rebuilds written questions and the game uses the pack.
async function packsTest() {
  console.log("Teacher packs");
  const { cleanPack } = require("./packs");
  const { DH } = require("./shared");
  const mine = {
    k: "inc", ia: 37, dot: 1, stage: 2, lv: "กลาง", topic: "incline", tg: "ลูกบอลบนพื้นเอียง", tm: 30, ob: "mon_goblin", sf: "ice", rs: "<b>",
    t: "ลูกบอลวางนิ่งบนพื้นเอียง 37° ที่ฝืด <script>x</script>", why: "W ลง N ตั้งฉาก f ขึ้นตามพื้นเอียง",
    bt: ["W", "N", "f", "F", "Z"], ex: [["W", 270], ["N", 127], ["f", 37], ["Q", 10]], evil: "<img onerror>"
  };
  const pack = cleanPack({ name: "ชุดทดสอบ", items: [{ ref: "s1_flat_rest" }, { q: mine }, { q: { k: "ws", t: "x", bt: ["W", "N"], ex: [["W", 270]] } }, { ref: "nope" }] });
  ok(pack && pack.questions.length === 2, "a pack keeps bank references and valid written questions, drops the rest");
  const w = pack.questions[1];
  ok(w.k === "inc" && w.ia === 37 && w.dot === 1 && w.type === "B" && w.bt.join() === "W,N,f,F" && w.ex.length === 3 && !w.evil && w.t.indexOf("<") < 0,
    "a written question is rebuilt field by field (scene, forces, key, text)");
  ok(DH.Grading.gradeAnswer(w, { all: { W: 270, N: 127, f: 37 } }).acc === 1, "the game grades a written question with its own key");
  ok(DH.Grading.gradeAnswer(w, { all: { W: 270, N: 128, f: 37 } }).outcome !== "correct", "an arrow one degree off the key is not right (exact angles)");
  ok(DH.Grading.gradeAnswer(w, { all: { W: 270, N: 139, f: 37 } }).outcome !== "correct", "the old ±12° slack is gone");
  ok(!("tol" in w), "a written question has no angle tolerance");
  // an old pack written in the ±12° days: off-lock answers move to the nearest lock angle so they can be answered
  const old = cleanPack({ items: [{ q: { k: "flat", t: "กล่องบนพื้น", tol: 15, bt: ["W", "N", "F"], ex: [["W", 268], ["N", 50], ["F", 359]] } }] });
  ok(old && old.questions[0].ex.map((e) => e[1]).join() === "270,53,0", "an off-lock pack angle is rounded to the nearest lock angle (268→270, 50→53, 359→0)");
  ok(DH.Grading.gradeAnswer(old.questions[0], { all: { W: 270, N: 53, F: 0 } }).acc === 1, "the rounded old pack is answered right on the lock angles");
  ok(w.ob === "mon_goblin" && w.sf === "ice" && !w.rs, "the themed object and ground are kept, an unknown rope look is dropped");
  ok(DH.QUESTIONS.every((x) => x.ob), "every bank question has a themed object");
  ok(cleanPack({ items: [{ q: { k: "flat", t: "", bt: ["W", "N"], ex: [] } }] }) === null, "an empty or keyless pack is refused");

  // a class game that uses the teacher's pack
  const host = client(); await host.ready;
  const items = [{ q: Object.assign({}, mine, { stage: 1 }) }];
  host.send({ t: "host:create", settings: { cls: "pack", pack: "my:abc", customPack: { name: "ชุดของครู", items }, length: "short", pace: "untimed", opts: { cards: false } } });
  const room = await host.wait((m) => m.t === "room");
  ok(room.settings.pack === "my:abc" && /ชุดของครู/.test(room.settings.packName), "the room keeps the teacher's pack and its name");
  const kid = client(); await kid.ready;
  kid.send({ join: 1, t: "join", code: room.code });
  await kid.wait((m) => m.t === "joined");
  kid.send({ t: "char", name: "ทดสอบ", job: "mage", look: LOOK });
  await host.wait((m) => m.t === "lobby" && m.players.length === 1);
  host.send({ t: "host:start" });
  host.send({ t: "host:next" });
  await host.next((m) => m.t === "game" && m.phase === "ENCOUNTER");
  host.send({ t: "host:next" });
  const q = await kid.wait((m) => m.t === "game" && m.phase === "QUESTION");
  ok(/ลูกบอลวางนิ่งบนพื้นเอียง 37°/.test(q.q.t) && !q.q.ex && !q.q.why, "students get the teacher's question (without its key)");
  host.send({ t: "host:close" });

  // a "my:" pack that arrives empty falls back to the standard pack
  const h2 = client(); await h2.ready;
  h2.send({ t: "host:create", settings: { pack: "my:missing" } });
  const r2 = await h2.wait((m) => m.t === "room");
  ok(r2.settings.pack === "std_all", "a missing teacher pack falls back to the standard pack");
  h2.send({ t: "host:close" });

  // the teacher's edits of the game's questions (คลังโจทย์) travel with the room
  const { cleanEdits } = require("./packs");
  const multiQ = DH.QUESTIONS.find((x) => !Array.isArray(x.ex));
  const flatQ = DH.QUESTIONS.find((x) => x.id === "s1_flat_rest");
  const ed = cleanEdits({
    s1_flat_rest: { full: 1, k: "flat", t: "กล่องใหม่ <b>วางนิ่ง</b>", tm: 999, lv: "ยาก", bt: ["W", "N", "F"], ex: [["W", 268], ["N", 90]], ob: "chest" },
    [multiQ.id]: { full: 1, k: "flat", t: "แก้ข้อหลายวัตถุ", tm: 40, bt: ["W", "N"], ex: [["W", 270], ["N", 90]] },
    nope: { t: "ไม่มีข้อนี้" }, bad: "x"
  });
  const e1 = ed.s1_flat_rest, e2 = ed[multiQ.id];
  ok(Object.keys(ed).length === 2 && e1.id === "s1_flat_rest" && e1.tm === 120 && e1.lv === "ยาก" && e1.t.indexOf("<") < 0,
    "an edit keeps the question id, cleans the text and clamps the time");
  ok(e1.bt.join() === "W,N,F" && e1.ex.map((e) => e[1]).join() === "270,90" && e1.ob === "chest" && e1.win === flatQ.win,
    "a full edit of a one-object question changes its scene and key (angles on lock angles) and keeps the rest");
  ok(e2.t === "แก้ข้อหลายวัตถุ" && e2.tm === 40 && JSON.stringify(e2.ex) === JSON.stringify(multiQ.ex) && e2.k === multiQ.k,
    "a multi-object question only takes new text and time: its key never changes");
  ok(flatQ.tm !== 120 && flatQ.t !== e1.t, "the game's own bank is never changed by a teacher's edit");
  const pulQ = DH.QUESTIONS.find((x) => x.id === "s2_pulley_crate_rest");
  const e3 = cleanEdits({ s2_pulley_crate_rest: { full: 1, k: "flat", t: "แก้รอก", bt: ["W", "N"], ex: [["W", 270], ["N", 90]] } }).s2_pulley_crate_rest;
  ok(e3.t === "แก้รอก" && e3.pl && e3.k === pulQ.k && JSON.stringify(e3.ex) === JSON.stringify(pulQ.ex),
    "a pulley question only takes new text: its scene and key never change");

  const h3 = client(); await h3.ready;
  h3.send({ t: "host:create", settings: { cls: "edits", pack: "basics", length: "short", pace: "normal", opts: { cards: false },
    edits: Object.fromEntries(DH.QUESTIONS.filter((x) => x.stage === 1).map((x) => [x.id, { t: "ข้อที่ครูแก้ " + x.id, tm: 77 }])) } });
  const r3 = await h3.wait((m) => m.t === "room");
  const k3 = client(); await k3.ready;
  k3.send({ t: "join", code: r3.code });
  await k3.wait((m) => m.t === "joined");
  k3.send({ t: "char", name: "แก้", job: "mage", look: LOOK });
  await h3.wait((m) => m.t === "lobby" && m.players.length === 1);
  h3.send({ t: "host:start" });
  h3.send({ t: "host:next" });
  await h3.next((m) => m.t === "game" && m.phase === "ENCOUNTER");
  h3.send({ t: "host:next" });
  const q3 = await k3.wait((m) => m.t === "game" && m.phase === "QUESTION");
  ok(/^ข้อที่ครูแก้ /.test(q3.q.t) && q3.q.tm === 77, "a room uses the teacher's edited text and time for a built-in pack");
  h3.send({ t: "host:close" });
}

// Quest days (Task 2): the room keeps a clean day plan; drafts never reach a room.
async function questDaysTest() {
  console.log("Quest days");
  const G = require("./game");
  const mk = async (settings) => {
    const h = client(); await h.ready;
    h.send({ t: "host:create", settings });
    const r = await h.wait((m) => m.t === "room");
    h.send({ t: "host:close" });
    return r.settings;
  };
  const a = await mk({ mode: "sync", days: ["d_shop_sign", "bogus", "d_shop_sign"], dayStart: 7 });
  ok(JSON.stringify(a.days) === JSON.stringify(["d_shop_sign"]) && a.dayStart === 7, "a sync room keeps known quest days once each, and the day to start from");
  const b = await mk({ mode: "self", days: ["d_shop_sign"] });
  ok(Array.isArray(b.days) && b.days.length === 0, "a self-paced room has no quest days");
  const c = await mk({ mode: "sync", dayStart: -3 });
  ok(c.dayStart === 1 && c.days.length === 0, "a bad start day becomes day 1; no days means the classic run");
  const fake = { settings: {}, customPack: { questions: [{ id: "x1", draft: true }, { id: "x2" }] } };
  ok(G.packQuestions(fake).length === 1 && G.packQuestions(fake)[0].id === "x2", "draft questions never reach a room");

  // --- part 2: the server plays two days (Task 3)
  const { DH } = require("./shared");
  const keyPlace = (qid) => {
    const q = DH.QUESTIONS.find((x) => x.id === qid);
    const mk = (list) => list.reduce((o, e) => { const a2 = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a2 : [].concat(o[e[0]], a2); return o; }, {});
    return Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
  };
  const host = client(); await host.ready;
  host.send({ t: "host:create", settings: { cls: "days", mode: "sync", length: "short", pace: "untimed", days: ["d_shop_sign", "d_veg_cart"], dayStart: 3, opts: { autoNext: false } } });
  const room = await host.wait((m) => m.t === "room");
  const kid = client(); await kid.ready;
  kid.send({ t: "join", code: room.code });
  await kid.wait((m) => m.t === "joined");
  kid.send({ t: "char", name: "ทดสอบวัน", job: "mage", look: LOOK });
  await host.wait((m) => m.t === "lobby" && m.players.length === 1);
  host.send({ t: "host:bots", n: 3 });
  await host.next((m) => m.t === "lobby" && m.players.length === 4);
  host.send({ t: "host:botspeed", speed: 0.05 });
  host.send({ t: "host:start" });
  const first = await host.wait((m) => m.t === "game", 5000);
  ok(first.phase === "DAY_START" && first.day && first.day.n === 1 && first.day.of === 2 && first.day.no === 3 && first.day.quest.id === "d_shop_sign" &&
    first.monster.work === true && first.monster.ob === "shop_sign", "a quest-day game opens on the morning of day 3 with the shop sign (no monster)");
  ok(typeof first.gameId === "string" && first.gameId.length > 0, "the teacher view carries a game id (class progress is saved once per game)");
  const kd = await kid.wait((m) => m.t === "game" && m.phase === "DAY_START");
  ok(!!kd.day && kd.monster.work === true, "the phone gets the day and the work target too");

  const phases = [first.phase], qids = [];
  let phase = first.phase, dayOk = true, ultsOk = true, retryOk = false, fightNoRetry = false, sawFightQ = false, crewSeen = false, crewOk = true;
  for (let step = 0; step < 80 && phase !== "SUMMARY"; step++) {
    host.send({ t: "host:next" });
    const v = await host.next((m) => m.t === "game" && m.phase !== phase, 15000);
    phase = v.phase; phases.push(phase);
    if (phase !== "FINAL" && phase !== "SUMMARY" && !(v.day && v.day.scene && v.day.scene.total === 3)) dayOk = false;
    if (phase === "BATTLE" && v.day.n === 1 && (v.battle.ults.length || v.battle.meteor)) ultsOk = false;
    if (phase === "BATTLE" && v.monster.work) {
      crewSeen = true;
      const c = v.battle.crew || [];
      if (c.length > 2 || c.some((x) => !x.pose || !x.side || !x.name)) crewOk = false;
      if (v.battle.crew === undefined) crewOk = false;
    }
    if (v.monster && v.monster.work && (v.party || []).length) crewOk = false;   // a work scene draws only its crew
    if (phase === "BATTLE" && !v.monster.work && v.battle.crew) crewOk = false;
    if (phase === "QUESTION") {
      qids.push(v.q.id);
      if (qids.length === 1) {
        // T67 item 4: Kahoot mode in sync work scene — wrong answer gets NO retry, 2nd answer is ignored
        kid.msgs = [];
        kid.send({ t: "answer", qn: v.qNum, place: { all: {} } });
        await kid.wait((m) => m.t === "answered");
        kid.send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });
        const rv = await kid.wait((m) => m.t === "game" && m.phase === "REVEAL", 10000);
        retryOk = !kid.msgs.some((m) => m.retry) && rv.mine && rv.mine.acc === 0 && rv.mine.dmg === 0;
      } else if (v.monster && !v.monster.work && !sawFightQ) {
        sawFightQ = true;
        kid.msgs = [];
        kid.send({ t: "answer", qn: v.qNum, place: { all: {} } });
        await kid.wait((m) => m.t === "answered");
        fightNoRetry = !kid.msgs.some((m) => m.retry);
      } else {
        kid.send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });
      }
      await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === v.qNum, 15000);
      phase = "REVEAL"; phases.push(phase);
    }
  }
  ok(crewSeen && crewOk, "a work round sends a crew of up to 2 with spots and poses and no idle heroes; a fight sends no crew");
  ok(retryOk, "T67: sync work scene wrong answer gets no retry (v.retry absent) and 2nd answer is ignored");
  ok(fightNoRetry, "a wrong fight answer is stored at once (no retry)");
  // the slime fight may fall after its first question (a strong round), so its 2nd question is optional
  const order = ["s1_sign_1rope", "s1_sign_2rope_sym", "s1_hang_2_sym", "s1_cart_goo_pull", "s1_cart_dirt_push", "s1_flat_rest", "s1_flat_slide_stop"];
  ok(qids.length >= 6 && qids.join() === order.slice(0, qids.length).join(),
    "questions come in the quests' own order (" + qids.join() + ")");
  ok(!phases.some((p) => ["INTRO", "MON_ESCAPE", "DEFEAT", "VICTORY"].indexOf(p) >= 0), "quest days never show the prologue, an escape, defeat or victory");
  ok(phases.filter((p) => p === "DAY_END").length === 2, "each day ends with an end-of-day card");
  ok(phases.filter((p) => p === "BOARD").length >= 5, "T66: quest days show the pt leaderboard after finished scenes/quests (" + phases.filter((p) => p === "BOARD").length + " boards)");
  const md = phases.indexOf("MON_DEFEAT");
  ok(md < 0 || phases[md + 1] === "DAY_END", "a won last fight goes to the end of the day");
  ok(dayOk, "every view from morning to the last day carries the day and scene");
  ok(ultsOk, "no ultimate or meteor in a work scene");
  ok(phase === "SUMMARY", "the quest-day game reaches the summary");
  host.send({ t: "host:close" });

  // --- a work scene nobody answers: partly done, the story goes on
  const h2 = client(); await h2.ready;
  h2.send({ t: "host:create", settings: { cls: "days2", mode: "sync", pace: "untimed", days: ["d_shop_sign"], opts: { autoNext: false } } });
  const room2 = await h2.wait((m) => m.t === "room");
  const k2 = client(); await k2.ready;
  k2.send({ t: "join", code: room2.code });
  await k2.wait((m) => m.t === "joined");
  k2.send({ t: "char", name: "เงียบ", job: "knight", look: LOOK });
  await h2.wait((m) => m.t === "lobby" && m.players.length === 1);
  h2.send({ t: "host:start" });
  let ph2 = (await h2.wait((m) => m.t === "game")).phase;
  const seen2 = [];
  let partialOk = true, dayEnd = null;
  for (let step = 0; step < 40 && ph2 !== "FINAL"; step++) {
    h2.send({ t: "host:next" });
    const v = await h2.next((m) => m.t === "game" && m.phase !== ph2, 15000);
    ph2 = v.phase; seen2.push(ph2);
    if (ph2 === "SCENE_DONE" && v.sceneResult !== "partial") partialOk = false;
    if (ph2 === "DAY_END") dayEnd = v.day;
  }
  ok(partialOk && seen2.filter((p) => p === "SCENE_DONE").length === 2 && dayEnd && dayEnd.result === "partial" && ph2 === "FINAL",
    "unfinished work scenes are partly done, the day ends partly done, then the final board (" + seen2.join(" ") + ")");
  h2.send({ t: "host:close" });
}

// Quest-day balance: a work scene counts who got it right (not speed, cards or the clock); quest fights are
// winnable for a typical class whatever the room settings.
function questBalanceTest() {
  console.log("Quest balance");
  const G = require("./game");
  const T = require("./tactics");
  const mkRoom = (n, settings) => {
    const players = new Map(); const jobs = ["warrior", "archer", "mage", "knight", "priest"];
    for (let i = 0; i < n; i++) players.set("b" + i, { id: "b" + i, name: "B" + i, job: jobs[i % 5], look: {}, ready: true, bot: true, sock: null, skill: 0.35 + Math.random() * 0.6 });
    return { settings: Object.assign({ cls: "sim", mode: "sync", length: "short", pace: "normal", opts: { cards: false, hideWrong: true, autoNext: false } }, settings),
      phase: "LOBBY", players, botSpeed: 1, broadcastGame() {}, pushProgress() {}, pushDraft() {} };
  };
  const toQuestion = (r) => { for (let i = 0; i < 6 && r.phase !== "QUESTION"; i++) G.next(r); r.game.botTimers.forEach(clearTimeout); r.game.botTimers = []; };
  const wrongPlace = { all: {} };
  const questOf = (id) => require("./shared").DH.QuestDays.quest(id);

  // --- a work scene tells the screens whether its object hangs (ropes from its first question), for the staging
  {
    const r = mkRoom(1, { days: ["d_egg_basket", "d_veg_cart"], opts: { autoNext: false } });
    G.start(r); toQuestion(r);
    const m = r.game.monster;
    ok(m.work && m.hang && m.hang.ropes.join() === "53,180" && m.hang.pulley === false,
      "a work scene with a hanging object carries its rope directions (egg basket: " + JSON.stringify(m.hang) + ")");
    ok(JSON.stringify(G.monsterView(m).hang) === JSON.stringify(m.hang), "the screens get it too (monsterView keeps hang)");
    G.stop(r);
    const r2 = mkRoom(1, { days: ["d_prison_gate"], opts: { autoNext: false } });
    G.start(r2); toQuestion(r2);
    ok(r2.game.monster.hang && r2.game.monster.hang.pulley === true, "a pulley scene says so");
    G.stop(r2);
  }

  // --- T67 item 3 & 4: partial pt on work scenes (no retry) & partial pt (< 0.5 acc) in fights
  [false, true].forEach((cards) => {
    const r = mkRoom(3, { days: ["d_shop_sign"], opts: { cards, hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    const g = r.game, m = g.monster, [p0, p1, p2] = [...r.players.values()];
    ok(m.work && m.maxHp === Math.round(3 * 0.6 * m.baseDmg), "a work scene needs 60% of a right answer per student (cards " + cards + ")");
    const fullPlace = G.botPlace(g.q, 1);
    const firstKey = Object.keys(fullPlace.all)[0];
    const partPlace = { all: { [firstKey]: fullPlace.all[firstKey] } };
    G.answer(r, p0, { qn: g.qNum, place: fullPlace });
    G.answer(r, p1, { qn: g.qNum, place: partPlace });
    G.answer(r, p2, { qn: g.qNum, place: wrongPlace });
    G.answer(r, p2, { qn: g.qNum, place: fullPlace }); // ignored: answer once
    g.botTimers.forEach(clearTimeout); g.botTimers = [];
    g.answers.get(p0.id).remRatio = 0;          // slow but right: speed must not matter on work scenes
    G.next(r);                                   // -> REVEAL
    const d0 = g.answers.get(p0.id).dmg, d1 = g.answers.get(p1.id).dmg, d2 = g.answers.get(p2.id).dmg;
    const partAcc = g.answers.get(p1.id).res.acc;
    ok(d0 === m.baseDmg && d1 === Math.round(m.baseDmg * partAcc) && d1 > 0 && d1 < d0 && d2 === 0 && !p2.workRetry && !g.answers.get(p0.id).crit,
      "T67 work done: full=" + d0 + ", partial(" + Math.round(partAcc * 100) + "%)=" + d1 + ", zero=" + d2 + ", no retry (cards " + cards + ")");
    ok(g.battle.total === d0 + d1 + d2, "the work bar moves by total work pt");
    G.stop(r);
  });

  // --- pt (owner 2026-12-09): the leaderboard uses one rule for every job/card/ultimate, in fights and work scenes;
  //     faster = more pt; damage to the monster is a separate number
  {
    const C = require("./shared").DH.Combat;
    const r = mkRoom(2, { days: ["d_slime_swarm"], opts: { cards: true, hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    const g = r.game, [pw, pa] = [...r.players.values()];   // warrior, archer
    ok(!g.monster.work && pw.job === "warrior" && pa.job === "archer", "pt test: a fight scene, warrior vs archer");
    pw.ultArmed = true; pw.ult = 0;                            // the warrior's x3 ultimate
    const full = G.botPlace(g.q, 1);
    G.answer(r, pw, { qn: g.qNum, place: full });
    G.answer(r, pa, { qn: g.qNum, place: full });
    g.botTimers.forEach(clearTimeout); g.botTimers = [];
    g.answers.get(pw.id).remRatio = 0.5; g.answers.get(pa.id).remRatio = 0.5;
    G.next(r);                                                 // -> REVEAL
    const aw = g.answers.get(pw.id), aa = g.answers.get(pa.id);
    ok(aw.pt === aa.pt && aw.pt === C.points(1, 0.5, 1) && aw.dmg > aa.dmg && pw.score === aw.pt && pw.lastPt === aw.pt,
      "pt: warrior with ultimate and archer, both right at the same time, get the same pt (" + aw.pt + ") but different damage (" + aw.dmg + " vs " + aa.dmg + ")");
    G.stop(r);
  }
  {
    const r = mkRoom(2, { days: ["d_shop_sign"], opts: { cards: false, hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    const g = r.game, [p0, p1] = [...r.players.values()];
    const full = G.botPlace(g.q, 1);
    G.answer(r, p0, { qn: g.qNum, place: full });
    G.answer(r, p1, { qn: g.qNum, place: full });
    g.botTimers.forEach(clearTimeout); g.botTimers = [];
    g.answers.get(p0.id).remRatio = 0.9; g.answers.get(p1.id).remRatio = 0.1;
    G.next(r);
    const a0 = g.answers.get(p0.id), a1 = g.answers.get(p1.id);
    ok(g.monster.work && a0.pt > a1.pt && a1.pt > 100 && a0.pt > 140 && a0.dmg === a1.dmg,
      "pt: work scene, faster right answer gets more pt (" + a0.pt + " vs " + a1.pt + "), not capped at 100; work done stays equal");
    const v = G.playerView(r, p0);
    ok(v.mine && v.mine.pt === a0.pt, "the phone's reveal shows its own pt");
    G.stop(r);
  }

  // --- the dragon quest is ONE fight across its 3 scenes (owner 2026-12-09): HP sized for all 5 questions (a bit
  //     less per question, so a class brings it down on Q4-5), and the later scenes go on with the same dragon
  {
    const play = (strength) => {
      const r = mkRoom(3, { days: ["d_boss_dragon"], opts: { cards: true, hideWrong: true, autoNext: false } });
      G.start(r); toQuestion(r);
      const g = r.game, m = g.monster, all = [...r.players.values()];
      const out = { m, asked: [], conts: [], same: true, defeats: 0, end: "" };
      for (let i = 0; i < 120 && r.phase !== "DAY_END" && r.phase !== "FINAL"; i++) {
        if (r.phase === "QUESTION") {
          out.asked.push(g.q.id);
          all.forEach((p) => G.answer(r, p, { qn: g.qNum, place: strength ? G.botPlace(g.q, 1) : wrongPlace }));
          if (strength > 1) m.hp = Math.min(m.hp, 10);      // a class strong enough to finish it now
        }
        if (r.phase === "ENCOUNTER") out.conts.push(!!G.hostView(r).day.scene.cont);
        if (r.phase === "MON_DEFEAT") out.defeats++;
        g.botTimers.forEach(clearTimeout); g.botTimers = [];
        if (g.monster !== m) out.same = false;
        G.next(r);
      }
      out.end = r.phase; out.results = g.sceneResults.slice(); out.dayResult = g.dayResult;
      G.stop(r);
      return out;
    };
    const want = [].concat.apply([], questOf("d_boss_dragon").scenes.map((s) => s.q));
    const a = play(0);
    ok(a.m.count === 5 && a.m.chain && a.m.maxHp === Math.round(5 * a.m.baseDmg * G.QUEST_FIGHT_HP.cards.timed * ((G.FIGHT_TUNE.d_boss_dragon || {})["cards/timed"] || 1) * G.CHAIN_HP * 3),
      "the dragon faces all 5 questions of its quest, with HP for 5 (" + a.m.maxHp + ")");
    ok(JSON.stringify(a.asked) === JSON.stringify(want) && a.same && a.defeats === 0 && a.end === "DAY_END" && a.dayResult === "partial",
      "a class that misses everything: all 5 questions, one dragon all the way, it survives (day partial)");
    ok(JSON.stringify(a.conts) === "[true,true]", "the 2nd and 3rd scenes say the fight goes on (" + JSON.stringify(a.conts) + ")");
    const b = play(2);
    ok(b.asked.length === 1 && b.defeats === 1 && b.same && b.end === "DAY_END" && b.dayResult === "win" && b.results.every((x) => x === "done"),
      "a dragon that falls early ends the quest: no new dragon in the later scenes, the day is won");
  }
  {
    // a lone fight scene still ends early when the monster falls (no chain)
    const r = mkRoom(2, { days: ["d_slime_swarm"], opts: { cards: false, hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    ok(!r.game.monster.chain && r.game.monster.count === 2, "a fight scene without a following `cont` scene is not a chain");
    G.stop(r);
  }

  // --- end-of-game mistakes say which questions (owner 2026-12-09)
  {
    const log = [{ qNum: 1, codes: ["MISS_F"] }, { qNum: 2, codes: [] }, { qNum: 3, codes: ["MISS_F", "REVERSED"] }, { qNum: 3, codes: ["MISS_F"] }];
    ok(JSON.stringify(G.mistakeQNums(log, "MISS_F")) === "[1,3]" && JSON.stringify(G.mistakeQNums(log, "REVERSED")) === "[3]" &&
      JSON.stringify(G.mistakeQNums([{ n: 4, codes: ["X"] }], "X")) === "[4]",
      "mistakes list the question numbers they happened in, once each");
  }
  // --- teacher ends the class game early (owner 2026-12-09)
  {
    const r = mkRoom(2, { days: ["d_guild_storehouse"], opts: { cards: true, hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    const [p0, p1] = [...r.players.values()];
    G.answer(r, p0, { qn: r.game.qNum, place: G.botPlace(r.game.q, 1) });
    G.answer(r, p1, { qn: r.game.qNum, place: G.botPlace(r.game.q, 1) });
    r.game.botTimers.forEach(clearTimeout); r.game.botTimers = [];
    G.next(r);                                   // reveal question 1
    toQuestion(r);                               // question 2 open, only p0 sends
    G.answer(r, p0, { qn: r.game.qNum, place: G.botPlace(r.game.q, 1) });
    G.endEarly(r);
    ok(r.phase === "FINAL" && r.game.result === "stopped" && p0.answered === 1 && p0.log.length === 1 && p0.rank > 0 && p1.rank > 0,
      "end game early: straight to FINAL, the open question counts for no one, everyone ranked");
    const pv = G.playerView(r, p0);
    ok(pv.result === "stopped" && pv.me && pv.me.questions && pv.me.questions.length === 1, "end game early: phones get the end screen with the questions played");
    G.next(r);
    ok(r.phase === "SUMMARY", "end game early: next goes on to the summary");
    G.endEarly(r);
    ok(r.phase === "SUMMARY", "end game on the summary does nothing");
    G.stop(r);
  }
  // --- accuracy (owner 2026-12-09): a question you were here for but skipped counts as 0%
  {
    const r = mkRoom(2, { days: ["d_guild_storehouse"], opts: { cards: false, hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    const g = r.game, [p0, p1] = [...r.players.values()];
    const full = G.botPlace(g.q, 1);
    G.answer(r, p0, { qn: g.qNum, place: full });
    G.answer(r, p1, { qn: g.qNum, place: full });
    g.botTimers.forEach(clearTimeout); g.botTimers = [];
    G.next(r);                                   // -> REVEAL of question 1
    toQuestion(r);                               // question 2: only p1 answers
    ok(r.game.qNum === 2, "accuracy test reached question 2");
    G.answer(r, p1, { qn: r.game.qNum, place: G.botPlace(r.game.q, 1) });
    r.game.botTimers.forEach(clearTimeout); r.game.botTimers = [];
    G.next(r);                                   // -> REVEAL of question 2
    ok(p0.answered === 1 && p0.log.length === 2 && G.accuracy(p0) === 0.5 && G.accuracy(p1) === 1,
      "accuracy: right then skipped = 50% (" + G.accuracy(p0) + "), right twice = 100%");
    G.stop(r);
  }
  // --- quest wording (owner 2026-12-09): a quest may retell a shared question to fit its story; physics untouched
  {
    const quests = require("./shared").DH.QUEST_DAYS.quests;
    const badKeys = [];
    quests.forEach((Q) => Q.scenes.forEach((sc) => Object.keys(sc.text || {}).forEach((qid) => {
      const o = sc.text[qid];
      if (sc.q.indexOf(qid) < 0) badKeys.push(Q.id + ":" + qid + " not in scene");
      if (typeof o !== "string" && Object.keys(o).some((k) => ["t", "win", "lose"].indexOf(k) < 0)) badKeys.push(Q.id + ":" + qid + " bad field");
    })));
    ok(!badKeys.length, "quest text overrides name a question of their own scene and only t/win/lose " + (badKeys.join(", ") || ""));
    const r = mkRoom(2, { days: ["d_guild_storehouse"], opts: { hideWrong: true, autoNext: false } });
    G.start(r); toQuestion(r);
    const base = require("./shared").DH.QUESTIONS.find((q) => q.id === r.game.q.id);
    ok(r.game.q.id === "s2_chest_push_const" && /โกดัง/.test(r.game.q.t) && !/ก๊อบลิน/.test(r.game.q.t + r.game.q.win + r.game.q.lose) &&
      /ก๊อบลิน/.test(base.t) && r.game.q.why === base.why && JSON.stringify(r.game.q.ans || null) === JSON.stringify(base.ans || null),
      "guild storehouse serves its own wording (no goblin), same key as the bank question, bank text untouched");
    G.stop(r);
  }

  // --- T67 item 3: 1 of 3 forces right (acc = 1/3 < 0.5) gets pt > 0 and < full pt; 0 forces right -> 0 pt
  {
    const gPlain = { timeTotal: 30, monster: { baseDmg: 100, count: 2, stage: 1 }, intent: "open", noHp: false };
    const pFull = { job: "warrior", streak: 0, hearts: 3, armed: null, ultArmed: false, tac: {} };
    const pPart = { job: "warrior", streak: 2, hearts: 3, armed: null, ultArmed: false, tac: {} };
    const pZero = { job: "warrior", streak: 2, hearts: 3, armed: null, ultArmed: false, tac: {} };
    const ptFull = G.scoreAnswer(gPlain, pFull, { res: { acc: 1, codes: [] }, remRatio: 0.5 });
    const ptPart = G.scoreAnswer(gPlain, pPart, { res: { acc: 1 / 3, codes: [] }, remRatio: 0.5 });
    const ptZero = G.scoreAnswer(gPlain, pZero, { res: { acc: 0, codes: [] }, remRatio: 0.5 });
    ok(ptPart > 0 && ptPart < ptFull && ptZero === 0 && pPart.streak === 0,
      "T67 scoreAnswer: 1/3 forces right gets partial pt (" + ptPart + " < " + ptFull + "), 0 right -> 0, streak resets");
    const rTac = mkRoom(3, { opts: { cards: true, hideWrong: true, autoNext: false } });
    G.start(rTac); toQuestion(rTac);
    const gt = rTac.game;
    const [tp0, tp1, tp2] = [...rTac.players.values()];
    gt.answers.set(tp0.id, { res: { acc: 1, codes: [] }, remRatio: 0.5, place: { all: {} } });
    gt.answers.set(tp1.id, { res: { acc: 1 / 3, codes: [] }, remRatio: 0.5, place: { all: {} } });
    gt.answers.set(tp2.id, { res: { acc: 0, codes: [] }, remRatio: 0.5, place: { all: {} } });
    T.resolveRound(rTac, [tp0, tp1, tp2]);
    const td0 = gt.answers.get(tp0.id).dmg, td1 = gt.answers.get(tp1.id).dmg, td2 = gt.answers.get(tp2.id).dmg;
    ok(td1 > 0 && td1 < td0 && td2 === 0 && tp1.tac.lost >= 1,
      "T67 tactics.damage: 1/3 right gets partial pt (" + td1 + " < " + td0 + ") while still losing heart (<0.5), 0 right -> 0");
    G.stop(rTac);
  }

  // --- T67 item 1 & 5: noHp mode plays a quest day to the end — every scene done, monster hp never changes, pt increases, leaderboard has streak
  {
    const rNoHp = mkRoom(2, { days: ["d_veg_cart", "d_shop_sign"], opts: { noHp: true, cards: true, hideWrong: true, autoNext: false } });
    G.start(rNoHp);
    const [np0, np1] = [...rNoHp.players.values()];
    let hpUnchanged = true, sawBoardStreak = false, sawBoardBroken = false, noHeartsLost = true, qAsked = 0;
    for (let safety = 0; rNoHp.phase !== "SUMMARY" && safety < 120; safety++) {
      const g = rNoHp.game;
      const hv = G.hostView(rNoHp);
      if (hv.monster && hv.monster.hp !== hv.monster.maxHp) hpUnchanged = false;
      if (rNoHp.phase === "QUESTION") {
        qAsked++;
        g.botTimers.forEach(clearTimeout); g.botTimers = [];
        G.answer(rNoHp, np0, { qn: g.qNum, place: qAsked <= 3 ? G.botPlace(g.q, 1) : wrongPlace });
        G.answer(rNoHp, np1, { qn: g.qNum, place: wrongPlace });
      }
      if (rNoHp.phase === "BOARD") {
        const b0 = (hv.board || []).find((x) => x.id === np0.id);
        if (b0 && b0.streak >= 2) sawBoardStreak = true;
        if (b0 && b0.streakBroken >= 3) sawBoardBroken = true;
      }
      if (np0.hearts < T.MAX_HEARTS || np1.hearts < T.MAX_HEARTS) noHeartsLost = false;
      G.next(rNoHp);
    }
    const gEnd = rNoHp.game;
    ok(rNoHp.phase === "SUMMARY" && qAsked === 7 && gEnd.sceneResults.length === 6 && gEnd.sceneResults.every((x) => x === "done"),
      "T67 noHp: plays all 7 questions of 2 quest days, every scene result is 'done'");
    ok(hpUnchanged && noHeartsLost && np0.score > 0 && np1.score === 0,
      "T67 noHp: monster hp never changes, no hearts lost, right answers still earn pt (" + np0.score + " pt)");
    ok(sawBoardStreak && sawBoardBroken,
      "T67 streak on leaderboard: BOARD rows include streak >= 2 and streakBroken >= 3");
    G.stop(rNoHp);
  }

  // --- T69 C4 & C7: work scenes reject cards; phone FINAL view lists every question in order with only that student's own place (skipped -> place: null)
  {
    const rSum = mkRoom(2, { days: ["d_guild_storehouse"], opts: { cards: true, hideWrong: true, autoNext: false } });
    G.start(rSum);
    const [sp0, sp1] = [...rSum.players.values()];
    const p0Places = [];
    const p1Places = [];
    let leakedEarly = false, cardBlockedOnWork = false, qSeen = 0;
    for (let safety = 0; rSum.phase !== "FINAL" && safety < 80; safety++) {
      const g = rSum.game;
      const pv0 = G.playerView(rSum, sp0);
      if (pv0.me && pv0.me.questions) leakedEarly = true;
      if (rSum.phase === "QUESTION") {
        qSeen++;
        g.botTimers.forEach(clearTimeout); g.botTimers = [];
        if (qSeen === 1 && g.monster && g.monster.work) {
          cardBlockedOnWork = !T.useCard(rSum, sp0, { qn: g.qNum, idx: 0 });
        }
        const pl0 = G.botPlace(g.q, 1);
        const pl1 = { all: { W: 90 } }; // distinctive wrong answer for player 1
        p0Places.push(pl0);
        G.answer(rSum, sp0, { qn: g.qNum, place: pl0 });
        if (qSeen !== 2) {
          p1Places.push(pl1);
          G.answer(rSum, sp1, { qn: g.qNum, place: pl1 });
        } else {
          p1Places.push(null); // player 1 skips question 2
        }
      }
      G.next(rSum);
    }
    const end0 = G.playerView(rSum, sp0);
    const end1 = G.playerView(rSum, sp1);
    const qs0 = (end0.me && end0.me.questions) || [];
    const qs1 = (end1.me && end1.me.questions) || [];
    ok(cardBlockedOnWork, "T69 C4: cards cannot be played on work scenes");
    ok(!leakedEarly && rSum.phase === "FINAL" && qs0.length === 3 && qs1.length === 3,
      "T69 C7: player end view lists all 3 questions only at FINAL/SUMMARY (never earlier)");
    ok(qs0.map((x) => x.n).join(",") === "1,2,3" &&
       qs0.every((x, i) => x.qid && x.t && x.key && JSON.stringify(x.place) === JSON.stringify(p0Places[i]) && x.ok === true) &&
       /โกดัง/.test(qs0[0].t) && !/ก๊อบลิน/.test(qs0[0].t),
      "T69 C7: end view preserves question order, quest wording, key, and only that player's own place");
    ok(qs1[0].place && qs1[0].place.all && qs1[0].place.all.W === 90 &&
       qs1[1].place === null && qs1[1].ok === false &&
       qs1[2].place && qs1[2].place.all && qs1[2].place.all.W === 90 &&
       JSON.stringify(qs1[0].place) !== JSON.stringify(qs0[0].place),
      "T69 C7: skipped question gets place=null and phones never receive another student's answers");
    G.stop(rSum);
  }

  // --- scene backgrounds: a quest's own place once its picture exists, else its stand-in, else the zone
  const fs = require("fs"), pathM = require("path");
  const bgDir = pathM.join(__dirname, "..", "assets", "bg");
  const firstBg = (days, settle) => { const r = mkRoom(1, { days }); G.start(r); if (settle) settle(r); const bg = r.game.monster.bg; G.stop(r); return bg; };
  ok(G.placeBg("bg_no_such_place") === "" && G.placeBg("") === "", "a place with no picture and no stand-in gives no background");
  ok(G.placeBg("bg_plaza") === "assets/bg/bg_plaza.webp", "an existing picture is used as is");
  const sign = fs.existsSync(pathM.join(bgDir, "bg_guild_side.webp")) || fs.existsSync(pathM.join(bgDir, "bg_guild_side.png"));
  const signBg = firstBg(["d_shop_sign"]);
  ok(sign ? /bg_guild_side\.(webp|png)$/.test(signBg) : signBg === "assets/bg/bg_plaza.webp",
    "the shop sign quest plays in town (" + signBg + "), not in the zone's field");
  ok(firstBg(["d_boss_goblin"]) === "assets/bg/bg_gob.webp", "a quest with no place keeps its zone background");
  ok(firstBg(["d_goblin_scout"]) === "assets/bg/bg_slope_gob_hill_30.webp", "a slope scene uses its painted-slope picture once it exists");
  // every work object in the quest days has a picture (a missing one shows a broken image on both screens)
  const propSrc = fs.readFileSync(pathM.join(__dirname, "..", "tools", "props", "build_props.py"), "utf8");
  const propNames = new Set([...propSrc.matchAll(/@prop\s*\r?\ndef (\w+)\(/g)].map(m => m[1]));
  const SD = require("./shared").DH;
  const noPic = [...new Set(SD.QUEST_DAYS.quests.flatMap(q => SD.QuestDays.steps([q.id]))
    .filter(st => st.kind === "work").map(st => st.ob))].filter(ob => !propNames.has(ob));
  ok(propNames.size > 20 && noPic.length === 0, "every quest-day work object has a prop picture" + (noPic.length ? " (missing: " + noPic.join(", ") + ")" : ""));
  // painted hang points (K.hangFit): fractions of the picture, the ropes tied above where the load hangs, inside the beam
  const hb = SD.QUEST_DAYS.hangBgs || {}, frac = (v) => typeof v === "number" && v >= 0 && v <= 1;
  const badHang = Object.keys(hb).filter((f) => {
    const h = hb[f];
    return !(Array.isArray(h.at) && frac(h.at[0]) && frac(h.at[1]) && frac(h.ring) && h.ring > h.at[1] &&
      (!h.span || (frac(h.span[0]) && frac(h.span[1]) && h.span[0] <= h.at[0] && h.at[0] <= h.span[1])));
  });
  ok(Object.keys(hb).length > 0 && badHang.length === 0, "painted hang points are well formed" + (badHang.length ? " (" + badHang.join(", ") + ")" : ""));
  const tmpDir = fs.mkdtempSync(pathM.join(require("os").tmpdir(), "dhbg-"));
  try {
    ok(G.placeBg("bg_mine_rails", tmpDir) === "", "no picture yet: nothing");
    fs.writeFileSync(pathM.join(tmpDir, "bg_mine_rails.png"), "x");
    ok(G.placeBg("bg_mine_rails", tmpDir) === "assets/bg/bg_mine_rails.png", "a picture dropped in is used at once (.png too)");
    fs.writeFileSync(pathM.join(tmpDir, "bg_mine_rails.webp"), "x");
    ok(G.placeBg("bg_mine_rails", tmpDir) === "assets/bg/bg_mine_rails.webp", ".webp wins over .png");
  } finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }

  // --- the class sim (server/classsim.js): 20 bots of mixed skill, every room setting
  const CS = require("./classsim");
  // every quest, 5 days per room: work scenes get done, fights are mostly won (days carry hearts and cards over)
  CS.SETTINGS.forEach(([pace, cards]) => {
    let wd = 0, wn = 0, fd = 0, fn = 0;
    const all = DH_Q().map((q) => q.id);
    for (let gm = 0; gm < 20; gm++) {
      for (let ch = 0; ch < all.length; ch += 5) {
        CS.playRoom(all.slice(ch, ch + 5), pace, cards).forEach((sc) => {
          if (sc.kind === "work") { wn++; wd += sc.done; } else { fn++; fd += sc.done; }
        });
      }
    }
    const work = Math.round(100 * wd / wn), fight = Math.round(100 * fd / fn);
    console.log(`    quest sim, 5-day rooms (${pace}, cards ${cards ? "on" : "off"}, 20 bots): work done ${work}%, fights won ${fight}%`);
    ok(work >= 85, `a typical class finishes its work scenes (${work}%, ${pace}, cards ${cards})`);
    ok(fight >= 55 && fight <= 95, `5-day rooms: a typical class wins most quest fights, not all (${fight}%, ${pace}, cards ${cards})`);
  });
  // one quest per lesson (the usual class): every fight is won about 3 times in 4, in every setting (owner 2026-12-18)
  CS.SETTINGS.forEach(([pace, cards]) => {
    const rates = CS.fightQuests().map((id) => [id, Math.round(100 * CS.fightWinRate(id, pace, cards, 100))]);
    const avg = Math.round(rates.reduce((a, r) => a + r[1], 0) / rates.length);
    const off = rates.filter((r) => r[1] < 55 || r[1] > 93);
    console.log(`    one quest alone (${pace}, cards ${cards ? "on" : "off"}): ` + rates.map((r) => r[0].replace("d_", "") + " " + r[1]).join(", "));
    ok(avg >= 65 && avg <= 85, `one quest alone: fights won ${avg}% on average (${pace}, cards ${cards})`);
    ok(!off.length, `one quest alone: every fight is won 55–93% of the time (${pace}, cards ${cards})` +
      (off.length ? ": off " + off.map((r) => r[0] + " " + r[1] + "%").join(", ") + " (run node tools/tune_fights.js)" : ""));
  });
}
function DH_Q() { return require("./shared").DH.QUEST_DAYS.quests; }

// Solo rules: names, telemetry, monster sweeps, no lastStand, half answers, crits, real-bot balance.
async function soloRulesTest() {
  console.log("Solo rules");
  const G = require("./game");
  const { DH } = require("./shared");
  const keyPlace = (qid) => {
    const q = DH.QUESTIONS.find((x) => x.id === qid);
    const mk = (list) => list.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
    return Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
  };

  const mkRoom = (players) => {
    const map = new Map();
    players.forEach((p) => map.set(p.id, Object.assign({ ready: true, bot: true, sock: null, score: 0, streak: 0 }, p)));
    const r = { settings: { mode: "sync", team: "solo", opts: { cards: false } }, phase: "LOBBY", players: map };
    r.game = { tactics: false, monster: { baseDmg: 100 }, answers: new Map() };
    return r;
  };
  const T = require("./tactics");
  const RM = require("./rooms");
  ok(RM.cleanName("หีบสมบัติ").name === "หีบสมบัติ", "name filter allows หีบสมบัติ");
  const H = DH.HEROES, A = DH.AVATAR;
  const f1 = H.faces[H.faces.length - 1].id, hFor1 = A.hairFor(f1), hOther = H.hair.filter((h) => h.face !== f1)[0];
  const b1 = A.bodiesFor(f1)[0];   // walking-sheet bases and one-picture faces each wear their own kind of body
  const cl4 = RM.cleanLook({ v: 4, face: f1, hair: hFor1[0] || "", body: b1, skin: "#8D5A3B", hairColor: "#123456", main: "#2f5fb3", trim: "#ffd700", weapons: { archer: "bow" }, race: "dragon" }, "archer");
  ok(cl4.v === 4 && cl4.face === f1 && cl4.hair === (hFor1[0] || "") && cl4.body === b1 && cl4.skin === "#8d5a3b" && cl4.weapons.archer === "bow" && cl4.race === undefined,
    "cleanLook keeps a new (v4) hero: face, hair, body, colours, weapon");
  if (hOther) {
    const wrongHair4 = RM.cleanLook({ v: 4, face: f1, hair: hOther.id, body: H.bodies[0].id, skin: "<script>" }, "warrior");
    ok(wrongHair4.face === f1 && wrongHair4.hair === (hFor1[0] || "") && /^#[0-9a-f]{6}$/.test(wrongHair4.skin),
      "cleanLook resets hair belonging to another face and cleans invalid skin colour");
  }
  const bad4 = RM.cleanLook({ v: 4, face: "<script>", hair: "<bad>", body: 7, skin: "red;}", main: null, weapons: { archer: "nuke", x: 1 } }, "archer");
  ok(bad4.v === 4 && H.faces.some((f) => f.id === bad4.face) && (A.hairFor(bad4.face).length ? A.hairFor(bad4.face).indexOf(bad4.hair) >= 0 : bad4.hair === "") && H.bodies.some((b) => b.id === bad4.body) && /^#[0-9a-f]{6}$/.test(bad4.skin) && /^#[0-9a-f]{6}$/.test(bad4.main) && JSON.stringify(bad4.weapons) === "{}",
    "cleanLook cleans a tampered v4 hero (unknown face/hair, bad colours, unknown weapon)");
  const oldBoy = RM.cleanLook({ v: 4, face: "boy", hair: "boy_short", body: "warrior_tunic" }, "warrior");
  ok(oldBoy.face === H.faces[0].id && oldBoy.hair === (A.hairFor(oldBoy.face)[0] || "") && A.bodiesFor(oldBoy.face).indexOf(oldBoy.body) >= 0,
    "a saved hero with a removed face (old ชาย) becomes the first hero, with its hair and an outfit it can wear");
  ok(!!RM.cleanName("หี").error && !!RM.cleanName("หีบหี").error && !!RM.cleanName("เหี้ย").error, "name filter refuses หี alone and bad words");
  ok(T.isSweep(1, 1) && !T.isSweep(1, 2) && T.isSweep(2, 2) && !T.isSweep(2, 3) && T.isSweep(3, 3), "isSweep fires on every monster's last question (counts 1..3)");
  ok(!T.isSweep(3, 4) && T.isSweep(4, 4) && T.isSweep(3, 5) && !T.isSweep(4, 5) && T.isSweep(5, 5), "isSweep fires on q3 & q5 of 5q stage and skips q3 of 4q stage (never two sweeps in a row)");
  // --- 2c. T8 answer telemetry: cleanMeta & p.log shape in sync & self modes
  const m1 = G.cleanMeta({ edits: 4, firstMs: 1250 });
  ok(m1.edits === 4 && m1.firstMs === 1250, "cleanMeta keeps edits and firstMs");
  const mBad = G.cleanMeta({ edits: -5, firstMs: "nope" });
  ok(mBad.edits === 0 && mBad.firstMs === null, "cleanMeta clamps invalid telemetry safely");
  const rT = mkRoom([{ id: "tp1", name: "TP1", job: "warrior" }]);
  rT.settings.team = "solo";
  rT.game = { tactics: false, monster: { baseDmg: 100, stage: 1, hp: 200, maxHp: 200, count: 2 }, q: DH.QUESTIONS[0], qNum: 1, qTotal: 2, qInStage: 1, qStartAt: Date.now() - 3200, endsAt: 0, timeTotal: 0, answers: new Map(), classMistakes: {}, topicStats: {}, history: [], botTimers: [] };
  rT.phase = "QUESTION";
  const tp1 = rT.players.get("tp1");
  tp1.log = []; tp1.mistakes = {}; tp1.answered = 0; tp1.correct = 0; tp1.accSum = 0;
  rT.broadcastGame = () => {}; rT.pushProgress = () => {};
  G.answer(rT, tp1, { qn: 1, place: keyPlace(DH.QUESTIONS[0].id), edits: 3, firstMs: 850 });
  const aT = rT.game.answers.get("tp1");
  ok(aT && aT.edits === 3 && aT.firstMs === 850, "sync answer records edits and firstMs");
  G.next(rT); // QUESTION -> REVEAL
  ok(tp1.log.length === 1 && tp1.log[0].qid === DH.QUESTIONS[0].id && tp1.log[0].ok === true && tp1.log[0].edits === 3 && tp1.log[0].firstMs === 850 && tp1.log[0].ms >= 0, "sync reveal pushes telemetry entry to p.log");
  G.stop(rT);
  const SP = require("./selfpaced");
  const rS = mkRoom([{ id: "sp1", name: "SP1", job: "warrior" }]);
  rS.settings.mode = "self"; rS.settings.team = "solo";
  rS.game = { self: true, tactics: false, qStats: {}, classMistakes: {}, topicStats: {}, perStage: [1, 1, 1, 1, 1], botTimers: [] };
  rS.phase = "SELF";
  const sp1 = rS.players.get("sp1");
  sp1.log = []; sp1.mistakes = {}; sp1.answered = 0; sp1.correct = 0; sp1.accSum = 0; sp1.bot = false;
  sp1.run = { stageIdx: 0, qInStage: 1, qNum: 1, usedQids: [DH.QUESTIONS[0].id], bonus: 0, timer: null, phase: "QUESTION", solo: true, result: null, q: DH.QUESTIONS[0], qStartAt: Date.now() - 2100, endsAt: 0, timeTotal: 0, answer: null, monster: { baseDmg: 100, stage: 1, hp: 200, maxHp: 200, count: 1, isBoss: false, phase: 1 } };
  SP.answer(rS, sp1, { qn: 1, place: keyPlace(DH.QUESTIONS[0].id), edits: 5, firstMs: 620 }, false);
  ok(sp1.log.length === 1 && sp1.log[0].edits === 5 && sp1.log[0].firstMs === 620 && sp1.log[0].ok === true, "self-paced answer pushes telemetry entry to p.log");
  // --- 4. T16: No lastStand anywhere; monster at 0 HP before its last question goes straight to MON_DEFEAT
  const mkSyncRoom = (count) => {
    const r = mkRoom([
      { id: "m1", name: "M1", job: "warrior" },
      { id: "m2", name: "M2", job: "mage" }
    ]);
    r.settings.pace = "untimed";
    r.settings.opts = { cards: false, autoNext: false };
    r.broadcastGame = () => {};
    r.pushProgress = () => {};
    const st = DH.STAGES[0];
    r.game = {
      tactics: false, n: 2, stageIdx: 0, perStage: [count, count, count, count, count],
      qNum: 1, qTotal: count * 5, qInStage: 1, bossBonusHp: 0,
      monster: { id: st.monsterId, name: st.name, subtitle: st.subtitle, bg: st.bg, sprite: st.sprite, hp: 100, maxHp: 100, isBoss: false, phase: 1, count, baseDmg: 200, stage: st.stage },
      q: DH.QUESTIONS[0], qStartAt: Date.now() - 1000, endsAt: 0, timeTotal: 0,
      answers: new Map(), classMistakes: {}, topicStats: {}, history: [], usedQids: [DH.QUESTIONS[0].id], botTimers: []
    };
    r.phase = "QUESTION";
    r.players.forEach((p) => { p.log = []; p.mistakes = {}; p.answered = 0; p.correct = 0; p.accSum = 0; p.score = 0; });
    return r;
  };
  const rKill = mkSyncRoom(2);
  const km1 = rKill.players.get("m1"), km2 = rKill.players.get("m2");
  G.answer(rKill, km1, { qn: 1, place: keyPlace(DH.QUESTIONS[0].id) });
  G.answer(rKill, km2, { qn: 1, place: keyPlace(DH.QUESTIONS[0].id) });
  G.next(rKill); // QUESTION -> REVEAL
  G.next(rKill); // REVEAL -> BATTLE (overkill on Q1 of 2-question stage)
  const hvK = G.hostView(rKill), pvK = G.playerView(rKill, km1);
  ok(rKill.game.monster.hp === 0 && !("lastStand" in hvK.monster) && !("lastStand" in hvK.battle) && !("lastStand" in pvK), "T16: monster drops straight to 0 HP on Q1 with no lastStand fields");
  G.next(rKill); // BATTLE -> MON_DEFEAT immediately
  ok(rKill.phase === "MON_DEFEAT", "T16: monster at 0 HP before its last question goes straight to MON_DEFEAT");
  G.stop(rKill);

  // --- 5. T26: 0.5–0.999 answer loses no heart (solo & self-paced) in every stage (1..5), no weak debuff
  let sPartSoloOk = true;
  for (let stIdx = 0; stIdx < DH.STAGES.length; stIdx++) {
    const rPSolo = mkRoom([{ id: "ps1", name: "PS1", job: "warrior" }]);
    rPSolo.settings.team = "solo";
    rPSolo.settings.opts.cards = true;
    rPSolo.game.tactics = true;
    rPSolo.game.stageIdx = stIdx;
    rPSolo.game.qInStage = 1;
    rPSolo.game.intent = "heavy";
    rPSolo.game.monster = { baseDmg: 100, count: 3, maxHp: 500, hp: 500, stage: stIdx + 1 };
    const ps1 = rPSolo.players.get("ps1");
    T.setupPlayer(ps1);
    rPSolo.game.answers = new Map([["ps1", { res: { acc: 0.67, codes: [] }, remRatio: 0.5, dmg: 0 }]]);
    T.resolveRound(rPSolo, [ps1]);
    const dmgFull = G.scoreAnswer(rPSolo.game, { job: "warrior", streak: 0 }, { res: { acc: 1, codes: [] }, remRatio: 0.5 });
    const dmgPart = G.scoreAnswer(rPSolo.game, { job: "warrior", streak: 0 }, { res: { acc: 0.67, codes: [] }, remRatio: 0.5 });
    if (!(ps1.hearts === T.MAX_HEARTS && ps1.tac.lost === 0 && Math.abs(dmgPart - Math.round(dmgFull * 0.67)) <= 2 && !("weakTurns" in ps1))) {
      sPartSoloOk = false;
    }
  }
  ok(sPartSoloOk, "T26: solo 0.5–0.999 answer loses no heart in every stage (1..5), scales with acc, no weakTurns");

  // T30: server crit window, untimed = no crit, streak mult & topStreaks in hostView
  {
    const mkP = (id, name, streak) => ({ id, name, job: "warrior", look: {}, ready: true, bot: false, sock: null, score: 0, streak, maxStreak: streak, crits: 0, log: [] });
    const pFast = mkP("c1", "Fast", 2), pSlow = mkP("c2", "Slow", 0), pMiss = mkP("c3", "Miss", 3);
    const makeRoom = (pace) => {
      const r = {
        settings: { cls: "t30", pack: "std_all", mode: "sync", team: "solo", length: "medium", pace, opts: { cards: false, hideWrong: true, autoNext: false } },
        phase: "LOBBY", players: new Map([[pFast.id, pFast], [pSlow.id, pSlow], [pMiss.id, pMiss]]), botSpeed: 1,
        broadcastGame() {}, pushProgress() {}, pushDraft() {}
      };
      G.start(r); G.next(r); G.next(r); // INTRO -> ENCOUNTER -> QUESTION
      return r;
    };
    const rTimed = makeRoom("normal");
    pFast.streak = 2; pMiss.streak = 3;
    const q = rTimed.game.q;
    const mk = (list) => list.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
    const perf = Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
    G.answer(rTimed, pFast, { qn: rTimed.game.qNum, place: perf });
    rTimed.game.answers.get("c1").remRatio = 0.75; // 25% elapsed -> crit
    G.answer(rTimed, pSlow, { qn: rTimed.game.qNum, place: perf });
    rTimed.game.answers.get("c2").remRatio = 0.40; // 60% elapsed -> no crit
    G.answer(rTimed, pMiss, { qn: rTimed.game.qNum, place: { all: {} } });
    G.next(rTimed); // run reveal immediately
    const hv = G.hostView(rTimed);
    const aFast = rTimed.game.answers.get("c1"), aSlow = rTimed.game.answers.get("c2");
    ok(aFast.crit === true && pFast.crits === 1 && pFast.streak === 3 && aSlow.crit === false && pSlow.crits === 0 && aFast.dmg > aSlow.dmg * 1.2,
      "T30: timed classroom fast perfect crits (x1.3) while slow perfect does not");
    ok(pMiss.streak === 0 && pMiss.lastStreakBroken === 3 && Array.isArray(hv.topStreaks) && hv.topStreaks[0].name === "Fast" && hv.reveal.crits === 1,
      "T30: miss sets lastStreakBroken, reveal counts crits, hostView reports topStreaks");
    G.stop(rTimed);

    // Untimed classroom: never crits
    const rUntimed = makeRoom("untimed");
    const q2 = rUntimed.game.q;
    const perf2 = Array.isArray(q2.ex) ? { all: mk(q2.ex) } : Object.keys(q2.ex).reduce((o, v) => { o[v] = mk(q2.ex[v]); return o; }, {});
    G.answer(rUntimed, pFast, { qn: rUntimed.game.qNum, place: perf2 });
    G.answer(rUntimed, pSlow, { qn: rUntimed.game.qNum, place: perf2 });
    G.answer(rUntimed, pMiss, { qn: rUntimed.game.qNum, place: perf2 });
    G.next(rUntimed); // run reveal immediately
    ok(rUntimed.game.answers.get("c1").crit === false && pFast.crits === 0 && rUntimed.game.reveal.crits === 0,
      "T30: untimed classroom never triggers crit");
    G.stop(rUntimed);
  }

  // Real-bot HP tuning verification: 40 games each (20 bots, medium, cards on, normal timing)
  const runRealBots = (team, games = 40) => {
    let nbTotal = 0, nbLast = 0, nbEarly = 0, nbEsc = 0, bossWin = 0;
    const jobs5 = ["warrior", "archer", "mage", "knight", "priest"];
    for (let gm = 0; gm < games; gm++) {
      const players = new Map();
      for (let i = 0; i < 20; i++) {
        const id = "rb" + i;
        players.set(id, { id, name: "RB" + i, job: jobs5[i % 5], look: {}, ready: true, bot: true, sock: null, score: 0, streak: 0 });
      }
      const rB = {
        settings: { cls: "sim", pack: "std_all", mode: "sync", team, length: "medium", pace: "normal", opts: { cards: true, hideWrong: true, autoNext: false } },
        phase: "LOBBY", players, botSpeed: 1,
        broadcastGame() {}, pushProgress() {}, pushDraft() {}
      };
      G.start(rB);
      let safety = 0;
      while (rB.phase !== "FINAL" && rB.phase !== "SUMMARY" && safety++ < 200) {
        const ph = rB.phase;
        if (ph === "QUESTION") {
          const g = rB.game;
          g.botTimers.forEach(clearTimeout); g.botTimers = [];
          const limit = g.timeTotal ? g.timeTotal * 1000 : 20000;
          rB.players.forEach((p) => {
            p.skill = p.skill || 0.35 + Math.random() * 0.6;
            T.botTurn(rB, p);
            const delay = (0.15 + Math.random() * 0.7) * limit;
            G.answer(rB, p, { qn: g.qNum, place: G.botPlace(g.q, p.skill) });
            const a = g.answers.get(p.id);
            if (a) { a.remRatio = Math.max(0, Math.min(1, 1 - delay / limit)); a.secs = delay / 1000; }
          });
          G.next(rB);
        } else if (ph === "MON_DEFEAT") {
          nbTotal++;
          if (rB.game.qInStage < rB.game.monster.count) nbEarly++; else nbLast++;
          rB.players.forEach((p) => { if (p.draft) T.pickDraft(rB, p, p.draft[0]); });
          G.next(rB);
        } else if (ph === "MON_ESCAPE") {
          nbTotal++; nbEsc++; G.next(rB);
        } else if (ph === "VICTORY") {
          bossWin++; G.next(rB);
        } else { G.next(rB); }
      }
      G.stop(rB);
    }
    return {
      last: +(100 * nbLast / nbTotal).toFixed(1),
      early: +(100 * nbEarly / nbTotal).toFixed(1),
      esc: +(100 * nbEsc / nbTotal).toFixed(1),
      boss: +(100 * bossWin / games).toFixed(1)
    };
  };
  for (const team of ["solo"]) {
    const rb = runRealBots(team, 40);
    console.log(`    T16 real-bot sim (${team}, 20 bots, medium, cards=on, 40g, HF=${G.HP_FACTOR}): fell-last=${rb.last}%, fell-early=${rb.early}%, escaped=${rb.esc}%, boss-win=${rb.boss}%`);
    ok(rb.early <= 20 && rb.esc >= 15 && rb.last >= 40 && rb.boss >= 25 && rb.boss <= 75, `T16 ${team} real-bot balance sane (last=${rb.last}%, early=${rb.early}%, esc=${rb.esc}%, boss=${rb.boss}%)`);
  }
}

main();
