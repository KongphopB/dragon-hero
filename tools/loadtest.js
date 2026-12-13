// Classroom load test: real WebSocket clients (1 teacher + N students per room), several rooms at once.
//   node tools/loadtest.js <base-url> <rooms> <students-per-room> [questions]
//   e.g. node tools/loadtest.js http://localhost:8080 5 40 6
// Each room plays the classic run: the teacher presses "next" on every non-question screen, every student
// answers each question after 1-5 s. Prints how long phones wait for a new screen and for an answer's ack.
"use strict";
const [, , BASE = "http://localhost:8080", R = "1", S = "40", Q = "6"] = process.argv;
const ROOMS = +R, STUDENTS = +S, QUESTIONS = +Q;
const WS_URL = BASE.replace(/^http/, "ws").replace(/\/$/, "") + "/ws";
const JOBS = ["warrior", "mage", "archer"];

const stats = { fanout: [], ack: [], joinMs: [], bytes: 0, msgs: 0, errors: [], closes: 0, roomsDone: 0 };
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function open() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL);
    ws.onopen = () => resolve(ws);
    ws.onerror = (e) => reject(new Error("ws error"));
  });
}
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };

async function runRoom(ri) {
  const host = await open();
  let code = null, hostToken = null, phase = null, qNum = 0, finished = false, nextSentAt = 0, lastAdvanced = "";
  const students = [];
  host.onclose = () => { if (!finished) stats.closes++; };
  host.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.t === "room") { code = m.code; hostToken = m.hostToken; }
    if (m.t === "error") stats.errors.push("host:" + m.reason);
    if (m.phase && m.qNum !== undefined) {
      phase = m.phase; qNum = m.qNum;
      const key = phase + ":" + qNum;
      if (finished || key === lastAdvanced) return;
      if (phase === "FINAL" || phase === "SUMMARY" || (phase === "QUESTION" && qNum > QUESTIONS)) return finish();
      if (phase !== "QUESTION") {
        lastAdvanced = key;
        setTimeout(() => { nextSentAt = Date.now(); send(host, { t: "host:next" }); }, 300);
      }
    }
  };
  send(host, { t: "host:create", settings: { cls: "load" + ri, pace: "normal" } });
  while (!code) await sleep(20);

  const t0 = Date.now();
  await Promise.all(Array.from({ length: STUDENTS }, async (_, i) => {
    await sleep(Math.random() * 2000);   // a class trickles in
    const ws = await open().catch((e) => { stats.errors.push("connect"); return null; });
    if (!ws) return;
    const st = { ws, ready: false, qn: 0, sentAt: 0 };
    students.push(st);
    ws.onclose = () => { if (!finished) stats.closes++; };
    ws.onmessage = (ev) => {
      stats.bytes += ev.data.length; stats.msgs++;
      const m = JSON.parse(ev.data);
      if (m.t === "joined") send(ws, { t: "char", name: "บอท" + ri + "-" + i, job: JOBS[i % 3] });
      else if (m.t === "you" && m.ready && !st.ready) { st.ready = true; stats.joinMs.push(Date.now() - t0); }
      else if (m.t === "answered") stats.ack.push(Date.now() - st.sentAt);
      else if (m.t === "error") stats.errors.push("student:" + m.reason);
      else if (m.t === "game" && m.phase === "QUESTION" && m.qNum !== st.qn) {
        st.qn = m.qNum;
        if (nextSentAt) stats.fanout.push(Date.now() - nextSentAt);
        const qn = m.qNum;
        setTimeout(() => { st.sentAt = Date.now(); send(ws, { t: "answer", qn, place: { all: { W: 270, N: 90 } } }); }, 1000 + Math.random() * 4000);
      }
    };
    send(ws, { t: "join", code });
  }));
  while (students.filter((s) => s.ready).length < students.length) await sleep(50);
  send(host, { t: "host:start" });

  let resolveDone;
  const done = new Promise((r) => { resolveDone = r; });
  function finish() {
    if (finished) return;
    finished = true; stats.roomsDone++;
    send(host, { t: "host:close" });
    setTimeout(() => { students.forEach((s) => s.ws.close()); host.close(); resolveDone(); }, 500);
  }
  const guard = setTimeout(() => { stats.errors.push("room" + ri + ":timeout at " + phase + " q" + qNum); finish(); }, 10 * 60 * 1000);
  await done;
  clearTimeout(guard);
}

(async () => {
  const t = Date.now();
  console.log(`load test: ${ROOMS} rooms x ${STUDENTS} students, ${QUESTIONS} questions, ${WS_URL}`);
  await Promise.all(Array.from({ length: ROOMS }, (_, i) => sleep(i * 300).then(() => runRoom(i)).catch((e) => stats.errors.push("room" + i + ":" + e.message))));
  const f = (a) => `p50 ${pct(a, 0.5)} ms, p95 ${pct(a, 0.95)} ms, max ${pct(a, 1)} ms (n=${a.length})`;
  console.log(`done in ${((Date.now() - t) / 1000).toFixed(0)} s, rooms finished ${stats.roomsDone}/${ROOMS}`);
  console.log(`join  : ${f(stats.joinMs)}`);
  console.log(`screen: ${f(stats.fanout)}   (teacher presses next -> phone shows the question)`);
  console.log(`answer: ${f(stats.ack)}   (phone sends answer -> server says received)`);
  console.log(`phone traffic: ${(stats.bytes / 1e6).toFixed(1)} MB in ${stats.msgs} messages = ${(stats.bytes / 1e3 / Math.max(1, ROOMS * STUDENTS * QUESTIONS)).toFixed(1)} KB per student per question`);
  console.log(`unexpected disconnects: ${stats.closes}, errors: ${stats.errors.length ? [...new Set(stats.errors)].slice(0, 8).join(", ") : "none"}`);
  process.exit(0);
})();
