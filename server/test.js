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
    await tacticsTest();
    await selfPacedTest();
    await packsTest();
    await questDaysTest();
    await partyTest();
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
      }
    }
    if (phase === "BATTLE") {
      const at = v.battle.attackers;
      if (!battleOk) {
        const hits = at.filter((a) => a.hit), misses = at.filter((a) => !a.hit);
        battleOk = at.length <= 5 && hits.length >= 1 && hits.every((a, i) => i === 0 || a.secs >= hits[i - 1].secs || a.acc < 1);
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
  ok(battleOk, "battle sends up to 5 attackers, fastest correct first");
  const finalBoard = (host.msgs.filter((m) => m.t === "game" && m.phase === "SUMMARY").pop() || {}).board || [];
  const finalSorted = finalBoard.length === 11 && finalBoard.every((r, i) => i === 0 || finalBoard[i - 1].score >= r.score);
  // monsters can fall in one question (no leaderboard screen then); the final ranking is always checked
  ok((sawBoard ? boardOk : true) && finalSorted, "leaderboard is sorted by damage" + (sawBoard ? "" : " (final ranking; no mid-game board this run)"));
  ok(reconnectOk, "a student who drops mid-question gets the same open question back");
  ok(qSeen === 8 || stagesSeen.has("dragon"), "the game runs through to the dragon (" + qSeen + " questions, " + [...stagesSeen].join(" > ") + ")");
  ok(phase === "SUMMARY", "game reaches the class summary");
  const sum = host.msgs.filter((m) => m.t === "game" && m.phase === "SUMMARY").pop();
  ok(sum && sum.summary.questions.length === qSeen && Array.isArray(sum.summary.mistakes), "summary lists every question and the class's common mistakes");
  const fin = host.msgs.filter((m) => m.t === "game" && m.phase === "SUMMARY").pop();
  ok(fin.board.length === 11 && (fin.result === "win" || fin.result === "lose"), "final board ranks all 11 and has a result");
  const me = kids[0].msgs.filter((m) => m.t === "game" && m.me).pop();
  ok(me && me.me.correct === qSeen && me.rank >= 1, "phones get a personal summary" + (me && me.me.correct !== qSeen ? " (correct " + me.me.correct + "/" + qSeen + ", answered " + me.me.answered + ")" : ""));

  let r = await fetch(BASE + "/api/room/" + room.code + "/results.csv?key=" + room.hostToken);
  const text = await r.text();
  ok(r.status === 200 && text.split("\r\n").length >= 13 && text.includes("เก่ง"), "teacher can download the results CSV");
  ok(text.includes('"ระดับ: พื้นราบ"') && text.includes('"ระดับ: แตกแรง"') && text.includes('"เวลาเฉลี่ย (ms)"') && text.includes('"จำนวนแก้เฉลี่ย"') && text.includes('"คริติคอล"'), "CSV includes per-topic mastery tiers, avg ms, avg edits, and crits");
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
  const kd = await kid.wait((m) => m.t === "game" && m.phase === "DAY_START");
  ok(!!kd.day && kd.monster.work === true, "the phone gets the day and the work target too");

  const phases = [first.phase], qids = [];
  let phase = first.phase, dayOk = true, ultsOk = true, retryOk = false, fightNoRetry = false, sawFightQ = false;
  for (let step = 0; step < 80 && phase !== "SUMMARY"; step++) {
    host.send({ t: "host:next" });
    const v = await host.next((m) => m.t === "game" && m.phase !== phase, 15000);
    phase = v.phase; phases.push(phase);
    if (phase !== "FINAL" && phase !== "SUMMARY" && !(v.day && v.day.scene && v.day.scene.total === 3)) dayOk = false;
    if (phase === "BATTLE" && v.day.n === 1 && (v.battle.ults.length || v.battle.meteor)) ultsOk = false;
    if (phase === "QUESTION") {
      qids.push(v.q.id);
      if (qids.length === 1) {
        kid.msgs = [];
        kid.send({ t: "answer", qn: v.qNum, place: { all: {} } });
        const r1 = await kid.wait((m) => m.t === "game" && m.phase === "QUESTION" && m.retry && m.retry.tries === 1);
        kid.send({ t: "answer", qn: v.qNum, place: { all: {} } });
        const r2 = await kid.wait((m) => m.t === "game" && m.phase === "QUESTION" && m.retry && m.retry.tries === 2);
        const noAnswered = !kid.msgs.some((m) => m.t === "answered");
        kid.send({ t: "answer", qn: v.qNum, place: keyPlace(v.q.id) });
        await kid.wait((m) => m.t === "answered");
        const rv = await kid.wait((m) => m.t === "game" && m.phase === "REVEAL", 10000);
        retryOk = r1.retry.text === "ยังไม่ถูก ลองเช็คดูเองอีกที" && Object.keys(DH.MISTAKE_META).some((c) => DH.MISTAKE_META[c].tip === r2.retry.text) &&
          noAnswered && rv.mine && rv.mine.tries === 2;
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
  ok(retryOk, "a wrong work answer comes back to retry: no hint first, a mistake tip on the 2nd try, tries counted");
  ok(fightNoRetry, "a wrong fight answer is stored at once (no retry)");
  // the slime fight may fall after its first question (a strong round), so its 2nd question is optional
  const order = ["s1_sign_1rope", "s1_sign_2rope_sym", "s1_hang_2_sym", "s1_cart_goo_pull", "s1_cart_dirt_push", "s1_flat_rest", "s1_flat_slide_stop"];
  ok(qids.length >= 6 && qids.join() === order.slice(0, qids.length).join(),
    "questions come in the quests' own order (" + qids.join() + ")");
  ok(!phases.some((p) => ["INTRO", "MON_ESCAPE", "DEFEAT", "VICTORY"].indexOf(p) >= 0), "quest days never show the prologue, an escape, defeat or victory");
  ok(phases.filter((p) => p === "DAY_END").length === 2, "each day ends with an end-of-day card");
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

// Party mode + Lone Wolf rules (T4): lobby actions, job effects, downed/refill, avg ranking, 240-q balance sim.
async function partyTest() {
  console.log("Party mode");
  const PT = require("./party");
  const G = require("./game");
  const { DH } = require("./shared");
  const keyPlace = (qid) => {
    const q = DH.QUESTIONS.find((x) => x.id === qid);
    const mk = (list) => list.reduce((o, e) => { const a = Array.isArray(e[1]) ? e[1][0] : e[1]; o[e[0]] = o[e[0]] === undefined ? a : [].concat(o[e[0]], a); return o; }, {});
    return Array.isArray(q.ex) ? { all: mk(q.ex) } : Object.keys(q.ex).reduce((o, v) => { o[v] = mk(q.ex[v]); return o; }, {});
  };

  // --- 1. Live WebSocket lobby: create, join, leave/Lone Wolf, host move bots into party
  const host = client(); await host.ready;
  host.send({ t: "host:create", settings: { cls: "party1", mode: "sync", team: "party", length: "short", pace: "untimed", opts: { cards: false } } });
  const rm = await host.wait((m) => m.t === "room");
  ok(rm.settings.team === "party", "room keeps team:'party' in sync mode");

  const specs = [["อัศวินเอ", "knight"], ["นักเวทบี", "mage"], ["นักบวชซี", "priest"], ["นักรบดี", "warrior"], ["หมาป่า", "archer"]];
  const kids = specs.map(() => client());
  await Promise.all(kids.map((k) => k.ready));
  kids.forEach((k) => k.send({ t: "join", code: rm.code }));
  await Promise.all(kids.map((k) => k.wait((m) => m.t === "joined")));
  kids.forEach((k, i) => k.send({ t: "char", name: specs[i][0], job: specs[i][1], look: LOOK }));
  let lob = await host.next((m) => m.t === "lobby" && m.players.length === 5);
  ok(lob.partyLobby && lob.partyLobby.wolves.length === 5, "everyone starts as a Lone Wolf before joining a party");

  kids[0].send({ t: "party:create", name: "กิลด์ไฟ" });
  lob = await host.next((m) => m.t === "lobby" && m.partyLobby.parties.length === 1);
  const pid1 = lob.partyLobby.parties[0].id;
  kids[1].send({ t: "party:join", partyId: pid1 });
  kids[2].send({ t: "party:join", partyId: pid1 });
  kids[3].send({ t: "party:join", partyId: pid1 });
  lob = await host.next((m) => m.t === "lobby" && m.partyLobby.parties[0].members.length === 4);
  ok(lob.partyLobby.parties[0].members.length === 4 && lob.partyLobby.wolves.length === 1, "players create and join a party; remaining stays Lone Wolf");

  kids[3].send({ t: "party:leave" });
  lob = await host.next((m) => m.t === "lobby" && m.partyLobby.parties[0].members.length === 3);
  ok(lob.partyLobby.parties[0].members.length === 3 && lob.partyLobby.wolves.length === 2, "leaving a party returns the player to Lone Wolf");

  // Rejoin kid 3 & add 2 bots, place bots into a 2nd party via host:party_create / host:party_move
  kids[3].send({ t: "party:join", partyId: pid1 });
  host.send({ t: "host:bots", n: 2 });
  lob = await host.next((m) => m.t === "lobby" && m.players.length === 7 && m.partyLobby.parties[0].members.length === 4);
  const botIds = lob.players.filter((p) => p.bot).map((p) => p.id);
  host.send({ t: "host:party_create", name: "กิลด์บอท", playerIds: [botIds[0]] });
  lob = await host.next((m) => m.t === "lobby" && m.partyLobby.parties.length === 2);
  const pid2 = lob.partyLobby.parties[1].id;
  host.send({ t: "host:party_move", playerId: botIds[1], partyId: pid2 });
  lob = await host.next((m) => m.t === "lobby" && m.partyLobby.parties[1].members.length === 2);
  ok(lob.partyLobby.parties[1].members.length === 2, "teacher can put bots into a party");

  // Start game and verify live reveal/battle party view + average ranking
  host.send({ t: "host:botspeed", speed: 0.05 });
  host.send({ t: "host:start" });
  await host.next((m) => m.t === "game" && m.phase === "INTRO");
  host.send({ t: "host:next" });
  await host.next((m) => m.t === "game" && m.phase === "ENCOUNTER");
  host.send({ t: "host:next" });
  const q1 = await host.next((m) => m.t === "game" && m.phase === "QUESTION");
  // Knight(0), Mage(1), Priest(2) pass; Warrior(3) misses -> Knight saves Warrior! Lone Wolf(4) misses -> free shield!
  kids[0].send({ t: "answer", qn: q1.qNum, place: keyPlace(q1.q.id) });
  kids[1].send({ t: "answer", qn: q1.qNum, place: keyPlace(q1.q.id) });
  kids[2].send({ t: "answer", qn: q1.qNum, place: keyPlace(q1.q.id) });
  kids[3].send({ t: "answer", qn: q1.qNum, place: { all: { W: 90 } } });
  kids[4].send({ t: "answer", qn: q1.qNum, place: { all: { W: 90 } } });
  const rev = await host.wait((m) => m.t === "game" && m.phase === "REVEAL", 10000);
  const p3Rev = await kids[3].wait((m) => m.t === "game" && m.phase === "REVEAL", 5000);
  const p4Rev = await kids[4].wait((m) => m.t === "game" && m.phase === "REVEAL", 5000);
  ok(rev.partyEvents && rev.partyEvents.some((e) => e.type === "knight" && e.target === "นักรบดี"), "Knight saves a wrong teammate and emits a callout");
  ok(p3Rev.myParty && p3Rev.myParty.last && p3Rev.myParty.last.savedBy === "อัศวินเอ" && p3Rev.myParty.hp === 8, "saved teammate sees who saved them and party loses 0 HP (max 8)");
  ok(p4Rev.myParty && p4Rev.myParty.loneWolf && p4Rev.myParty.shieldUsed && p4Rev.myParty.hp === 3, "Lone Wolf free miss-shield blocks first miss of stage");

  host.send({ t: "host:next" });
  const bat = await host.next((m) => m.t === "game" && m.phase === "BATTLE");
  ok(bat.partyBoard && bat.partyBoard.length === 2 && bat.partyBoard.every((b) => b.name !== "หมาป่า"), "party board ranks parties by average and excludes Lone Wolves");
  ok(bat.board.some((r) => r.name === "หมาป่า" && r.loneWolf), "Lone Wolves stay on the individual leaderboard");
  ok(bat.battle && Array.isArray(bat.battle.teamWaves) && bat.battle.teamWaves.length >= 1 && bat.battle.teamWaves[0].name === "กิลด์ไฟ" && bat.battle.teamWaves[0].combo === 1.45, "battle.teamWaves carries top parties with combo multiplier (4p x1.45 via Knight cover)");
  const csvRes = await fetch(BASE + "/api/room/" + rm.code + "/results.csv?key=" + rm.hostToken);
  const csvTxt = await csvRes.text();
  ok(csvRes.status === 200 && csvTxt.includes('"ปาร์ตี้","ฉายเดี่ยว"') && csvTxt.includes('"กิลด์ไฟ","ไม่"') && csvTxt.includes('"หมาป่า"') && csvTxt.includes('"","ใช่"'), "party CSV includes party name column and Lone Wolf flag");
  host.send({ t: "host:close" });

  // --- 2. Pure unit tests: Priest heal, Mage 2-streak buff, Downed x0.5, Stage refill
  const mkRoom = (players, partiesDef) => {
    const map = new Map();
    players.forEach((p) => map.set(p.id, Object.assign({ ready: true, bot: true, sock: null, score: 0, streak: 0, partyId: null }, p)));
    const r = { settings: { mode: "sync", team: "party", opts: { cards: false } }, phase: "LOBBY", players: map };
    PT.initRoom(r);
    partiesDef.forEach((pd) => PT.hostCreate(r, pd.name, pd.members));
    r.game = { tactics: false, monster: { baseDmg: 100 }, answers: new Map() };
    PT.setupGame(r);
    PT.newStage(r);
    return r;
  };
  const rU = mkRoom([
    { id: "k", name: "K", job: "knight" }, { id: "m", name: "M", job: "mage" },
    { id: "pr", name: "Pr", job: "priest" }, { id: "w", name: "W", job: "warrior" },
    { id: "lw", name: "LW", job: "warrior" }
  ], [{ name: "Alpha", members: ["k", "m", "pr", "w"] }]);
  const readyU = [...rU.players.values()];
  const runQ = (accById) => {
    rU.game.answers = new Map();
    const prev = new Map(readyU.map((p) => [p.id, p.streak]));
    readyU.forEach((p) => {
      const acc = accById[p.id];
      const a = { res: { acc, codes: [] }, remRatio: 0.5, dmg: 0 };
      a.dmg = G.scoreAnswer(rU.game, p, a);
      rU.game.answers.set(p.id, a);
    });
    const out = PT.apply(rU, readyU, prev);
    readyU.forEach((p) => { p.score += rU.game.answers.get(p.id).dmg; });
    PT.rankParties(rU);
    return out;
  };
  // Q1: Mage right (streak 1), Knight misses + Warrior misses (no knight save -> -2 HP), Priest passes (+2 heal -> back to 8/8! Let's test 3 misses first to see +2 clearly: 8 - 3 + 2 = 7!)
  let o1 = runQ({ k: 0, m: 0, pr: 1, w: 0, lw: 1 });
  const alpha = rU.game.partyState.parties.values().next().value;
  ok(alpha.hp === 7 && o1.events.some((e) => e.type === "priest" && e.amount === 2), "Priest heals party HP +2 after misses (8 - 3 + 2 = 7)");
  ok(o1.events.some((e) => e.type === "combo_miss" && !e.text.includes("K") && !e.text.includes("M") && !e.text.includes("W")), "combo-miss callout never names who missed");
  ok(!alpha.mageBuff, "Mage at streak 0 does not trigger mage buff yet");
  // Q2 (streak 1) & Q3 (streak 2) -> Mage primes x1.15; also test Boss Sweep on qInStage = 3!
  runQ({ k: 1, m: 1, pr: 1, w: 1, lw: 1 });
  ok(alpha.hp === 8 && !alpha.mageBuff, "Priest heals back up to maxHp cap (8); Mage at streak 1 not ready yet");
  rU.game.qInStage = 3; // Boss Sweep! 4p sweep = ceil(4*0.6)=3, Knight absorbs 1 -> -2 HP, Priest heals +2 -> back to 8; Lone Wolf right loses 1 HP (3 -> 2)!
  let o3 = runQ({ k: 1, m: 1, pr: 1, w: 1, lw: 1 });
  ok(alpha.mageBuff && o3.events.some((e) => e.type === "mage"), "Mage at streak 2 primes whole-party x1.15 combo for next question");
  ok(rU.players.get("k").partyTurn.sweepLoss === 2 && rU.players.get("lw").wolf.hp === 2, "Boss Sweep (q3): party chip reduced by Knight (3-1=2) and passing Lone Wolf loses 1 HP");
  // isSweep schedule: last question of every monster + every 3rd in longer stages, never two in a row
  ok(PT.isSweep(1, 1) && !PT.isSweep(1, 2) && PT.isSweep(2, 2) && !PT.isSweep(2, 3) && PT.isSweep(3, 3), "isSweep fires on every monster's last question (counts 1..3)");
  ok(!PT.isSweep(3, 4) && PT.isSweep(4, 4) && PT.isSweep(3, 5) && !PT.isSweep(4, 5) && PT.isSweep(5, 5), "isSweep fires on q3 & q5 of 5q stage and skips q3 of 4q stage (never two sweeps in a row)");
  // Q4: Mage buff x1.15 + 4p Team Rush combo x1.45 both apply!
  rU.game.qInStage = 4;
  runQ({ k: 1, m: 1, pr: 1, w: 1, lw: 1 });
  ok(rU.players.get("k").partyTurn.mageBuffUsed && rU.players.get("k").partyTurn.comboFired && Math.abs(rU.players.get("k").partyTurn.mult - (1.15 * 1.45)) < 0.02, "Mage x1.15 + 4p Team Rush x1.45 stack cleanly on next question");
  // Drain Alpha to 0 HP -> downed (x0.5), then newStage refills +50% (round up, cap max) & clears downed
  rU.game.qInStage = 1;
  for (let i = 0; i < 4; i++) runQ({ k: 0, m: 0, pr: 0, w: 0, lw: 0 });
  ok(alpha.hp === 0 && alpha.downed === true, "Party becomes downed at 0 HP");
  ok(rU.players.get("lw").wolf.downed === true, "Lone Wolf becomes downed after shield + misses");
  ok(PT.damageMult(rU, rU.players.get("w")) === 0.5, "Downed party deals x0.5 damage");
  PT.newStage(rU);
  ok(alpha.hp === 4 && !alpha.downed && rU.players.get("lw").wolf.hp === 2 && !rU.players.get("lw").wolf.downed && !rU.players.get("lw").wolf.shieldUsed, "newStage refills +50% HP (0->4 / 0->2), clears downed, and resets Lone Wolf shield");
  PT.newStage(rU);
  ok(alpha.hp === 8 && rU.players.get("lw").wolf.hp === 3, "newStage +50% refill caps at maxHp (8 / 3)");

  // --- 2a. Party v2 combo sizes 2..5, Knight cover, offline member excluded
  for (const sz of [2, 3, 4, 5]) {
    const ps = Array.from({ length: sz }, (_, i) => ({ id: "c" + i, name: "C" + i, job: i === 0 ? "knight" : "warrior" }));
    const rSz = mkRoom(ps, [{ name: "Sz" + sz, members: ps.map((x) => x.id) }]);
    const allSz = [...rSz.players.values()];
    rSz.game.answers = new Map(allSz.map((p, i) => [p.id, { res: { acc: i === sz - 1 ? 0 : 1, codes: [] }, remRatio: 0.5, dmg: 100 }]));
    PT.apply(rSz, allSz, new Map());
    const ptSz = rSz.game.partyState.parties.values().next().value;
    ok(ptSz.lastCombo.fired && ptSz.lastCombo.mult === PT.COMBO_MULT[sz], `size ${sz} party triggers combo x${PT.COMBO_MULT[sz]} with Knight covering 1 miss`);
  }
  // Offline member excluded from combo denominator (3-person party: 1 offline non-answerer + 2 online right -> active=2 -> 2p combo x1.25!)
  const rOff = mkRoom([
    { id: "o1", name: "O1", job: "warrior", bot: true },
    { id: "o2", name: "O2", job: "archer", bot: true },
    { id: "o3", name: "O3", job: "mage", bot: false, sock: null } // offline!
  ], [{ name: "OffTeam", members: ["o1", "o2", "o3"] }]);
  rOff.game.answers = new Map([
    ["o1", { res: { acc: 1, codes: [] }, remRatio: 0.5, dmg: 100 }],
    ["o2", { res: { acc: 1, codes: [] }, remRatio: 0.5, dmg: 100 }]
  ]);
  PT.apply(rOff, [...rOff.players.values()], new Map());
  const ptOff = rOff.game.partyState.parties.values().next().value;
  ok(ptOff.lastCombo.fired && ptOff.lastCombo.active === 2 && ptOff.lastCombo.mult === PT.COMBO_MULT[2], "offline non-answerer is excluded from combo denominator (active=2 -> x1.25)");

  // --- 2b. Name filter (หีบสมบัติ ok, หี alone refused in both rooms & party) + party & cards single HP system
  const RM = require("./rooms");
  ok(PT.cleanPartyName("หีบสมบัติ").name === "หีบสมบัติ" && PT.cleanPartyName("หีบทอง").name === "หีบทอง" && RM.cleanName("หีบสมบัติ").name === "หีบสมบัติ", "name filter allows หีบสมบัติ / หีบทอง");
  ok(!!PT.cleanPartyName("หี").error && !!PT.cleanPartyName("เหี้ย").error && !!PT.cleanPartyName("หีเปียก").error && !!RM.cleanName("หี").error && !!RM.cleanName("หีบหี").error, "name filter refuses หี alone and bad words");

  const T = require("./tactics");
  const rC = mkRoom([
    { id: "ck", name: "CK", job: "knight" },
    { id: "cw", name: "CW", job: "warrior" },
    { id: "cp", name: "CP", job: "priest" }
  ], [{ name: "หีบสมบัติ", members: ["ck", "cw", "cp"] }]);
  rC.settings.opts.cards = true;
  rC.game.tactics = true;
  rC.game.intent = "heavy";
  rC.game.qNum = 1;
  rC.game.q = DH.QUESTIONS[0];
  rC.phase = "QUESTION";
  rC.players.forEach((p) => T.setupPlayer(p));
  const readyC = [...rC.players.values()];
  const ptC = rC.game.partyState.parties.values().next().value;
  // Round 1: Knight misses, Warrior misses, Priest misses -> 0 right, no class shield, no knight save -> party HP 6 -> 3, personal hearts stay 3!
  rC.game.answers = new Map([
    ["ck", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }],
    ["cw", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }],
    ["cp", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }]
  ]);
  const prevC1 = new Map(readyC.map((p) => [p.id, p.streak]));
  const tacOut = T.resolveRound(rC, readyC);
  PT.apply(rC, readyC, prevC1);
  ok(readyC.every((p) => p.hearts === T.MAX_HEARTS) && tacOut.heartsLost === 0 && T.playerTactics(rC, readyC[0]).noHearts, "party + cards: personal hearts stay unchanged after wrong answers");
  ok(ptC.hp === 3, "party + cards: wrong answers drop party HP (6 -> 3)");
  // Round 2: Priest uses heal card -> restores party HP +1 (3 -> 4); Knight passes & Warrior/Priest miss -> Knight saves 1, 1 unsaved miss drops party HP (4 -> 3)
  const cp = rC.players.get("cp");
  cp.cards = ["heal"];
  cp.armed = null;
  rC.game.answers = new Map();
  T.useCard(rC, cp, { qn: 1, idx: 0, cid: "heal" });
  ok(ptC.hp === 4, "party + cards: heal card restores party HP +1");
  rC.game.answers = new Map([
    ["ck", { res: { acc: 1, codes: [] }, remRatio: 0.5, dmg: 0 }],
    ["cw", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }],
    ["cp", { res: { acc: 0, codes: [] }, remRatio: 0.5, dmg: 0 }]
  ]);
  const prevC2 = new Map(readyC.map((p) => [p.id, p.streak]));
  T.resolveRound(rC, readyC);
  const outC2 = PT.apply(rC, readyC, prevC2);
  ok(outC2.events.some((e) => e.type === "knight") && ptC.hp === 3 && readyC.every((p) => p.hearts === T.MAX_HEARTS), "party + cards: knight still saves one wrong teammate and only 1 unsaved miss drops party HP");

  // --- 2c. T8 answer telemetry: cleanMeta & p.log shape in sync & self modes
  const m1 = G.cleanMeta({ edits: 4, firstMs: 1250 });
  ok(m1.edits === 4 && m1.firstMs === 1250, "cleanMeta keeps edits and firstMs");
  const mBad = G.cleanMeta({ edits: -5, firstMs: "nope" });
  ok(mBad.edits === 0 && mBad.firstMs === null, "cleanMeta clamps invalid telemetry safely");
  const rT = mkRoom([{ id: "tp1", name: "TP1", job: "warrior" }], []);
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
  const rS = mkRoom([{ id: "sp1", name: "SP1", job: "warrior" }], []);
  rS.settings.mode = "self"; rS.settings.team = "solo";
  rS.game = { self: true, tactics: false, qStats: {}, classMistakes: {}, topicStats: {}, perStage: [1, 1, 1, 1, 1], botTimers: [] };
  rS.phase = "SELF";
  const sp1 = rS.players.get("sp1");
  sp1.log = []; sp1.mistakes = {}; sp1.answered = 0; sp1.correct = 0; sp1.accSum = 0; sp1.bot = false;
  sp1.run = { stageIdx: 0, qInStage: 1, qNum: 1, usedQids: [DH.QUESTIONS[0].id], bonus: 0, timer: null, phase: "QUESTION", solo: true, result: null, q: DH.QUESTIONS[0], qStartAt: Date.now() - 2100, endsAt: 0, timeTotal: 0, answer: null, monster: { baseDmg: 100, stage: 1, hp: 200, maxHp: 200, count: 1, isBoss: false, phase: 1 } };
  SP.answer(rS, sp1, { qn: 1, place: keyPlace(DH.QUESTIONS[0].id), edits: 5, firstMs: 620 }, false);
  ok(sp1.log.length === 1 && sp1.log[0].edits === 5 && sp1.log[0].firstMs === 620 && sp1.log[0].ok === true, "self-paced answer pushes telemetry entry to p.log");

  // --- 3. Party v2 balance & survival sim at real game lengths (short, medium, long; skill=0.70)
  // Targets: short |diff| <= 10%; medium & long |diff| <= 10%, 5p DPS-only downed% >= 2 x 5p K+P downed%,
  // and every party loses HP at least once in >= 80% of stages.
  const REAL_LENGTHS = [
    { name: "short", perStage: [1, 1, 1, 2, 3], strict: false },
    { name: "medium", perStage: DH.STAGES.map((s) => s.count), strict: true },
    { name: "long", perStage: [3, 3, 3, 4, 5], strict: true }
  ];
  const SKILL = 0.70;
  const SIM_GAMES = 60;
  const partySpecs = [
    { name: "KP0", jobs: ["warrior", "archer", "mage", "knight", "priest"], kind: "kp" },
    { name: "KP1", jobs: ["warrior", "archer", "mage", "knight", "priest"], kind: "kp" },
    { name: "DPS0", jobs: ["warrior", "archer", "mage", "warrior", "archer"], kind: "dps" },
    { name: "DPS1", jobs: ["warrior", "archer", "mage", "warrior", "archer"], kind: "dps" },
    { name: "Trio", jobs: ["knight", "priest", "mage"], kind: "trio" },
    { name: "Quad", jobs: ["knight", "priest", "warrior", "archer"], kind: "quad" },
    { name: "Duo0", jobs: ["knight", "mage"], kind: "duo" },
    { name: "Duo1", jobs: ["warrior", "priest"], kind: "duo" }
  ];
  for (const cfg of REAL_LENGTHS) {
    let seed = 421337;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    let wolfSum = 0, wolfN = 0, partySum = 0, partyN = 0;
    let kpDown = 0, dpsDown = 0, kpStages = 0, dpsStages = 0;
    const lostStages = new Map();
    const totalByParty = new Map();

    for (let gm = 0; gm < SIM_GAMES; gm++) {
      const simPlayers = [];
      const simParties = [];
      partySpecs.forEach((sp) => {
        const ids = [];
        sp.jobs.forEach((job, j) => {
          const id = sp.name + "_" + j;
          ids.push(id);
          simPlayers.push({ id, name: id, job, group: sp.kind });
        });
        simParties.push({ name: sp.name, members: ids, kind: sp.kind });
      });
      ["warrior", "archer", "mage", "priest"].forEach((job, j) => {
        simPlayers.push({ id: "w_" + j, name: "w_" + j, job, group: "wolf" });
      });
      const rSim = mkRoom(simPlayers, simParties);
      const simAll = [...rSim.players.values()];
      for (let st = 0; st < cfg.perStage.length; st++) {
        const count = cfg.perStage[st];
        rSim.game.stageIdx = st;
        rSim.game.monster = { baseDmg: DH.STAGES[st].baseDmg || 100, count };
        if (st > 0) PT.newStage(rSim);
        const stageHit = new Map();
        rSim.game.partyState.parties.forEach((pt) => stageHit.set(pt.name, false));
        for (let q = 1; q <= count; q++) {
          rSim.game.qInStage = q;
          rSim.game.answers = new Map();
          const prev = new Map(simAll.map((p) => [p.id, p.streak]));
          simAll.forEach((p) => {
            const acc = rnd() < SKILL ? 1 : 0;
            const a = { res: { acc, codes: [] }, remRatio: 0.4 + rnd() * 0.3, dmg: 0 };
            a.dmg = G.scoreAnswer(rSim.game, p, a);
            rSim.game.answers.set(p.id, a);
          });
          PT.apply(rSim, simAll, prev);
          rSim.game.partyState.parties.forEach((pt) => {
            if (pt.lastHpLoss > 0) stageHit.set(pt.name, true);
          });
          simAll.forEach((p) => { p.score += rSim.game.answers.get(p.id).dmg; });
        }
        rSim.game.partyState.parties.forEach((pt) => {
          totalByParty.set(pt.name, (totalByParty.get(pt.name) || 0) + 1);
          if (stageHit.get(pt.name)) lostStages.set(pt.name, (lostStages.get(pt.name) || 0) + 1);
          if (pt.name.startsWith("KP")) { kpStages++; if (pt.downed) kpDown++; }
          if (pt.name.startsWith("DPS")) { dpsStages++; if (pt.downed) dpsDown++; }
        });
      }
      simAll.forEach((p) => {
        if (p.group === "wolf") { wolfSum += p.score; wolfN++; }
        else { partySum += p.score; partyN++; }
      });
    }
    const mWolf = wolfSum / wolfN;
    const mParty = partySum / partyN;
    const diffPct = ((mWolf - mParty) / mParty) * 100;
    const kpDownPct = (100 * kpDown) / kpStages;
    const dpsDownPct = (100 * dpsDown) / dpsStages;
    const minLossPct = Math.min(...[...totalByParty.keys()].map((nm) => (100 * (lostStages.get(nm) || 0)) / totalByParty.get(nm)));
    const totalQ = SIM_GAMES * cfg.perStage.reduce((a, b) => a + b, 0);
    console.log(`    sim ${cfg.name} (${cfg.perStage.join(",")}, ${totalQ}q, skill=${SKILL}): wolf=${Math.round(mWolf)}, party=${Math.round(mParty)}, diff=${diffPct.toFixed(2)}% | downed: K+P=${kpDownPct.toFixed(1)}%, DPS=${dpsDownPct.toFixed(1)}% | minStageLoss=${minLossPct.toFixed(1)}%`);
    ok(Math.abs(diffPct) <= 10, `${cfg.name}: Lone Wolf vs party mean score within ±10% (${diffPct.toFixed(2)}%)`);
    if (cfg.strict) {
      ok(dpsDownPct >= 2 * kpDownPct, `${cfg.name}: 5p DPS-only downed% (${dpsDownPct.toFixed(1)}%) >= 2 x 5p K+P downed% (${kpDownPct.toFixed(1)}%)`);
      ok(minLossPct >= 80, `${cfg.name}: every party loses HP in >= 80% of stages (min=${minLossPct.toFixed(1)}%)`);
    }
  }

  // --- 4. T16: No lastStand anywhere; monster at 0 HP before its last question goes straight to MON_DEFEAT
  const mkSyncRoom = (team, count) => {
    const r = mkRoom([
      { id: "m1", name: "M1", job: "warrior" },
      { id: "m2", name: "M2", job: "mage" }
    ], team === "party" ? [{ name: "Mทีม", members: ["m1", "m2"] }] : []);
    r.settings.team = team;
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
    if (team === "party") PT.setupGame(r);
    r.phase = "QUESTION";
    r.players.forEach((p) => { p.log = []; p.mistakes = {}; p.answered = 0; p.correct = 0; p.accSum = 0; p.score = 0; });
    return r;
  };
  const rKill = mkSyncRoom("party", 2);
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

  // --- 5. T26: 0.5–0.999 answer loses no heart (solo & self-paced) and no party/wolf HP in every stage (1..5), no weak debuff
  let sPartSoloOk = true, sPartPartyOk = true;
  for (let stIdx = 0; stIdx < DH.STAGES.length; stIdx++) {
    const rPSolo = mkRoom([{ id: "ps1", name: "PS1", job: "warrior" }], []);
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

    const rPTeam = mkRoom([
      { id: "pt1", name: "PT1", job: "warrior" }, { id: "pt2", name: "PT2", job: "priest" }, { id: "ptw", name: "PTW", job: "archer" }
    ], [{ name: "T26ทีม", members: ["pt1", "pt2"] }]);
    rPTeam.game.stageIdx = stIdx;
    rPTeam.game.qInStage = 1;
    rPTeam.game.monster = { baseDmg: 100, count: 3, maxHp: 500, hp: 500, stage: stIdx + 1 };
    const allPT = [...rPTeam.players.values()];
    rPTeam.game.answers = new Map(allPT.map((p) => [p.id, { res: { acc: 0.67, codes: [] }, remRatio: 0.5, dmg: 100 }]));
    const prevPT = new Map(allPT.map((p) => [p.id, p.streak]));
    const outPT = PT.apply(rPTeam, allPT, prevPT);
    const ptObj = rPTeam.game.partyState.parties.values().next().value;
    const ptw = rPTeam.players.get("ptw");
    if (!(ptObj.hp === ptObj.maxHp && ptw.wolf.hp === ptw.wolf.maxHp && !ptw.wolf.shieldUsed && outPT.events.some((e) => e.type === "combo"))) {
      sPartPartyOk = false;
    }
  }
  ok(sPartSoloOk, "T26: solo 0.5–0.999 answer loses no heart in every stage (1..5), scales with acc, no weakTurns");
  ok(sPartPartyOk, "T26: party & lone-wolf 0.5–0.999 answer loses no HP, saves wolf shield, and counts for combo in every stage (1..5)");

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
      PT.initRoom(r);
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

  // Real-bot HP tuning verification: 40 games each (20 bots, medium, cards on, normal timing, solo & party)
  const runRealBots = (team, games = 40) => {
    let nbTotal = 0, nbLast = 0, nbEarly = 0, nbEsc = 0, bossWin = 0;
    const jobs5 = ["warrior", "archer", "mage", "knight", "priest"];
    for (let gm = 0; gm < games; gm++) {
      const players = new Map();
      for (let i = 0; i < 20; i++) {
        const id = "rb" + i;
        players.set(id, { id, name: "RB" + i, job: jobs5[i % 5], look: {}, ready: true, bot: true, sock: null, score: 0, streak: 0, partyId: null });
      }
      const rB = {
        settings: { cls: "sim", pack: "std_all", mode: "sync", team, length: "medium", pace: "normal", opts: { cards: true, hideWrong: true, autoNext: false } },
        phase: "LOBBY", players, botSpeed: 1,
        broadcastGame() {}, pushProgress() {}, pushDraft() {}
      };
      PT.initRoom(rB);
      if (team === "party") {
        PT.hostCreate(rB, "P1", ["rb0", "rb1", "rb2", "rb3", "rb4"]);
        PT.hostCreate(rB, "P2", ["rb5", "rb6", "rb7", "rb8", "rb9"]);
      }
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
  for (const team of ["solo", "party"]) {
    const rb = runRealBots(team, 40);
    console.log(`    T16 real-bot sim (${team}, 20 bots, medium, cards=on, 40g, HF=${G.HP_FACTOR}, PM=${G.PARTY_HP_FACTOR}): fell-last=${rb.last}%, fell-early=${rb.early}%, escaped=${rb.esc}%, boss-win=${rb.boss}%`);
    ok(rb.early <= 20 && rb.esc >= 15 && rb.last >= 40 && rb.boss >= 25 && rb.boss <= 75, `T16 ${team} real-bot balance sane (last=${rb.last}%, early=${rb.early}%, esc=${rb.esc}%, boss=${rb.boss}%)`);
  }
}

main();
