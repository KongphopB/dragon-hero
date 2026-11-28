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

    console.log("Rooms");
    const host = client(); await host.ready;
    host.send({ t: "host:create", settings: { cls: "ม.4/2 <b>", mode: "sync", length: "short", opts: { cards: false } } });
    const room = await host.wait((m) => m.t === "room");
    ok(/^\d{6}$/.test(room.code) && room.hostToken, "teacher gets a 6-digit code and a host token");
    ok(room.settings.cls === "ม.4/2 b" && room.settings.opts.cards === false && room.settings.length === "short", "room settings are cleaned and kept");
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
    ok(lobby.players.every((p) => p.look && p.look.race === "elf" && p.look.v === 2), "looks are passed through");
    const cnt = await kids[5].wait((m) => m.t === "count" && m.count === 30);
    ok(cnt.count === 30, "students see how many classmates are in");

    // validation
    const k0 = kids[0];
    k0.send({ t: "char", name: "  เหี้ย  ", job: "warrior", look: LOOK });
    ok((await k0.next((m) => m.t === "char_error")).message.length > 0, "rude names are refused");
    k0.send({ t: "char", name: "x".repeat(50) + "<script>", job: "hacker", look: { race: "dragon", skin: 99, hair: "../../x", hat: "<img>", weapons: { warrior: "nuke" } } });
    const me = await k0.next((m) => m.t === "you");
    ok(me.name.length === 18 && !me.name.includes("<"), "names are trimmed and stripped of tags");
    ok(me.job === "warrior" && me.look.race === "human" && me.look.skin >= 0 && me.look.skin < 8 && me.look.hair === "short" && me.look.hat === "" && !me.look.weapons.warrior, "a tampered look is rebuilt from the catalogue");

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
    ok((await r.json()).ok, "server is still healthy afterwards");

    // close room
    host2.send({ t: "host:close" });
    await kids[4].wait((m) => m.t === "closed");
    r = await fetch(BASE + "/api/room/" + room.code);
    ok((await r.json()).ok === false, "closing the room tells students and removes it");

    await gameTest();
    await tacticsTest();
    await selfPacedTest();
    await packsTest();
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
  ok(hp0 === Math.round(1 * 100 * 0.65 * 11), "monster HP scales with class size (11 players)");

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
        revealOk = rv.q.ex && rv.q.why && rv.reveal.answered === 11 && rv.reveal.arrows && Object.keys(rv.reveal.arrows).length > 0;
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
  // q1: 3 right, 1 wrong = 75% -> class shield protects the wrong one
  kids.forEach((k, i) => k.send({ t: "answer", qn: q.qNum, place: i === 3 ? { all: {} } : keyPlace(q.q.id) }));
  const r1 = await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(r1.reveal.tactics.shield === true && Math.round(r1.reveal.tactics.shieldPct * 100) === 75, "75% right raises the class shield");
  ok(r1.reveal.tactics.cards.heal === 1, "teacher sees which cards were played");
  const me3 = await kids[3].wait((m) => m.t === "game" && m.phase === "REVEAL");
  ok(me3.tac.hearts === 3 && me3.tac.last.protectedBy === "class", "the class shield saves the student who got it wrong");

  // battle; slime (1 question, HP 260) should fall -> card reward
  host.send({ t: "host:next" });
  await host.next((m) => m.t === "game" && m.phase === "BATTLE");
  host.send({ t: "host:next" });
  const after = await host.next((m) => m.t === "game" && m.phase !== "BATTLE");
  if (after.phase === "MON_DEFEAT") {
    const d = await kids[0].wait((m) => m.t === "game" && m.phase === "MON_DEFEAT" && m.draft);
    ok(d.draft.length === 3 && d.draft.some((c) => DH.CARDS[c].kind === "study"), "students get 3 reward cards, always one study card");
    const dm = await kids[3].wait((m) => m.t === "game" && m.phase === "MON_DEFEAT" && m.draft);
    ok(dm.draft.length === 4, "the mage chooses from 4");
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

  // q2: 2 right, 2 wrong = 50% -> no shield, the wrong ones lose hearts
  host.send({ t: "host:next" });
  q = await host.next((m) => m.t === "game" && m.phase === "QUESTION");
  kids.forEach((k, i) => k.send({ t: "answer", qn: q.qNum, place: i >= 2 ? { all: {} } : keyPlace(q.q.id) }));
  const r2 = await host.wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(r2.reveal.tactics.shield === false && r2.reveal.tactics.heartsLost === 2, "below 70% there is no shield and the wrong answers cost hearts");
  const lost = await kids[3].wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(lost.tac.hearts === 3 - lost.tac.last.lost && lost.tac.last.lost >= 1, "a student sees the hearts they lost (" + lost.tac.last.lost + ", intent " + r2.intent.id + ")");
  const gauge = await kids[0].wait((m) => m.t === "game" && m.phase === "REVEAL" && m.qNum === q.qNum);
  ok(gauge.tac.ult === 2, "the ultimate gauge fills by 1 per full-marks answer");
  host.send({ t: "host:close" });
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
  ok(p3Rev.myParty && p3Rev.myParty.last && p3Rev.myParty.last.savedBy === "อัศวินเอ" && p3Rev.myParty.hp === 12, "saved teammate sees who saved them and party loses 0 HP");
  ok(p4Rev.myParty && p4Rev.myParty.loneWolf && p4Rev.myParty.shieldUsed && p4Rev.myParty.hp === 3, "Lone Wolf free miss-shield blocks first miss of stage");

  host.send({ t: "host:next" });
  const bat = await host.next((m) => m.t === "game" && m.phase === "BATTLE");
  ok(bat.partyBoard && bat.partyBoard.length === 2 && bat.partyBoard.every((b) => b.name !== "หมาป่า"), "party board ranks parties by average and excludes Lone Wolves");
  ok(bat.board.some((r) => r.name === "หมาป่า" && r.loneWolf), "Lone Wolves stay on the individual leaderboard");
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
  // Q1: Mage right (streak 1), Knight misses + Warrior misses (no knight save -> -2 HP), Priest passes (+1 heal -> net -1 HP = 11/12)
  let o1 = runQ({ k: 0, m: 1, pr: 1, w: 0, lw: 1 });
  const alpha = rU.game.partyState.parties.values().next().value;
  ok(alpha.hp === 11 && o1.events.some((e) => e.type === "priest"), "Priest heals party HP +1 after misses (12 - 2 + 1 = 11)");
  ok(!alpha.mageBuff, "Mage at streak 1 does not trigger combo yet");
  // Q2: Mage right again (streak 2) -> primes mageBuff for Q3! Also verify Lone Wolf got x1.2 on Q1
  const lwDmg1 = rU.game.answers.get("lw").dmg;
  let o2 = runQ({ k: 1, m: 1, pr: 1, w: 1, lw: 1 });
  ok(alpha.mageBuff && o2.events.some((e) => e.type === "mage"), "Mage at streak 2 primes whole-party x1.15 combo for next question");
  ok(alpha.hp === 12, "Priest heals back up to maxHp cap (12)");
  // Q3: Mage buff applies x1.15 to party members
  runQ({ k: 1, m: 1, pr: 1, w: 1, lw: 1 });
  ok(rU.players.get("k").partyTurn.mageBuffUsed && Math.abs(rU.players.get("k").partyTurn.mult - 1.15) < 0.01, "Mage x1.15 multiplier applies to party on the next question");
  // Drain Alpha to 0 HP -> downed (x0.5), then newStage refills HP & clears downed
  for (let i = 0; i < 4; i++) runQ({ k: 0, m: 0, pr: 0, w: 0, lw: 0 });
  ok(alpha.hp === 0 && alpha.downed === true, "Party becomes downed at 0 HP");
  ok(rU.players.get("lw").wolf.downed === true, "Lone Wolf becomes downed after shield + 3 misses");
  ok(PT.damageMult(rU, rU.players.get("w")) === 0.5, "Downed party deals x0.5 damage");
  PT.newStage(rU);
  ok(alpha.hp === 12 && !alpha.downed && rU.players.get("lw").wolf.hp === 3 && !rU.players.get("lw").wolf.downed && !rU.players.get("lw").wolf.shieldUsed, "newStage refills HP, clears downed, and resets Lone Wolf shield");

  // --- 3. Balance simulation: 240 questions with equal-skill bots (2x5 mixed, 2x2, 4 Lone Wolves)
  let seed = 421337;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const JOBS = ["warrior", "archer", "mage", "knight", "priest"];
  const simPlayers = [];
  const simParties = [];
  for (let g = 0; g < 2; g++) {
    const ids = [];
    JOBS.forEach((job, j) => { const id = "f" + g + "_" + j; ids.push(id); simPlayers.push({ id, name: id, job, group: "full" }); });
    simParties.push({ name: "Full" + g, members: ids });
  }
  [["warrior", "mage"], ["knight", "priest"]].forEach((pair, g) => {
    const ids = [];
    pair.forEach((job, j) => { const id = "d" + g + "_" + j; ids.push(id); simPlayers.push({ id, name: id, job, group: "duo" }); });
    simParties.push({ name: "Duo" + g, members: ids });
  });
  ["warrior", "archer", "mage", "knight"].forEach((job, j) => {
    simPlayers.push({ id: "w_" + j, name: "w_" + j, job, group: "wolf" });
  });
  const rSim = mkRoom(simPlayers, simParties);
  const simAll = [...rSim.players.values()];
  const SKILL = 0.72;
  const TOTAL_Q = 240;
  for (let q = 0; q < TOTAL_Q; q++) {
    if (q > 0 && q % 4 === 0) PT.newStage(rSim);   // refill every 4 questions (stage length)
    rSim.game.answers = new Map();
    const prev = new Map(simAll.map((p) => [p.id, p.streak]));
    simAll.forEach((p) => {
      const hit = rnd() < SKILL;
      const acc = hit ? 1 : (rnd() < 0.2 ? 0.6 : 0);
      const a = { res: { acc, codes: [] }, remRatio: 0.4 + rnd() * 0.3, dmg: 0 };
      a.dmg = G.scoreAnswer(rSim.game, p, a);
      rSim.game.answers.set(p.id, a);
    });
    PT.apply(rSim, simAll, prev);
    simAll.forEach((p) => { p.score += rSim.game.answers.get(p.id).dmg; });
  }
  const meanOf = (fn) => { const xs = simAll.filter(fn); return xs.reduce((s, p) => s + p.score, 0) / xs.length; };
  const mWolf = meanOf((p) => p.group === "wolf");
  const mParty = meanOf((p) => p.group !== "wolf");
  const mFull = meanOf((p) => p.group === "full");
  const mDuo = meanOf((p) => p.group === "duo");
  const diffPct = ((mWolf - mParty) / mParty) * 100;
  console.log(`    balance (${TOTAL_Q}q, skill=${SKILL}): wolf=${Math.round(mWolf)}, party=${Math.round(mParty)} (full5=${Math.round(mFull)}, duo=${Math.round(mDuo)}), diff=${diffPct.toFixed(2)}%`);
  ok(Math.abs(diffPct) <= 10, `Lone Wolf vs party mean score within ±10% (${diffPct.toFixed(2)}%)`);
}

main();
