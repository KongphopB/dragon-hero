// Classroom load test: real WebSocket clients (1 teacher + N students per room), several rooms at once.
//   node tools/loadtest.js <base-url> <rooms> <students-per-room> [questions]
//   e.g. node tools/loadtest.js http://localhost:8080 5 40 6
// Each room plays the classic run: the teacher presses "next" on every non-question screen, every student
// answers each question after 1-5 s. Prints how long phones wait for a new screen and for an answer's ack.
"use strict";
const [, , BASE = "http://localhost:8080", R = "1", S = "40", Q = "6", C = "0"] = process.argv;
const ROOMS = +R, STUDENTS = +S, QUESTIONS = +Q;
const CHURN = +C;   // 5th arg: chance (0-1) that a phone drops and reconnects during each question
const WS_URL = BASE.replace(/^http/, "ws").replace(/\/$/, "") + "/ws";
const JOBS = ["warrior", "mage", "archer"];

const stats = { fanout: [], ack: [], joinMs: [], rejoin: [], bytes: 0, msgs: 0, errors: [], closes: 0, roomsDone: 0 };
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

// Live view (LT_DASH=port): every room's phase, question and answers, for a page in the browser.
const DASH = +process.env.LT_DASH || 0;
const JOIN = process.env.LT_JOIN || "";   // a real room made on the teacher page: its students are room 1's bots
const roomsInfo = [];
let games = 0;
const setView = (info, m) => {
  if (m.qNum !== info.q) info.ans = 0;
  info.phase = m.phase; info.q = m.qNum;
};

async function runRoom(ri) {
  const watch = JOIN && ri === 0;
  const info = roomsInfo[ri] = { name: watch ? "ห้องบนจอครู " + JOIN : "ห้อง " + (ri + 1), watch: !!watch, phase: "LOBBY", q: 0, ans: 0, online: 0, game: ++games };
  const host = watch ? null : await open();
  let code = watch ? JOIN : null, hostToken = null, phase = null, qNum = 0, finished = false, nextSentAt = 0, lastAdvanced = "";
  const students = [];
  if (host) host.onclose = () => { if (!finished) stats.closes++; };
  if (host) host.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.t === "room") { code = m.code; hostToken = m.hostToken; }
    if (m.t === "error") stats.errors.push("host:" + m.reason);
    if (m.phase && m.qNum !== undefined) {
      phase = m.phase; qNum = m.qNum;
      setView(info, m);
      const key = phase + ":" + qNum;
      if (finished || key === lastAdvanced) return;
      if (phase === "FINAL" || phase === "SUMMARY" || (phase === "QUESTION" && qNum > QUESTIONS)) return finish();
      if (phase !== "QUESTION") {
        lastAdvanced = key;
        setTimeout(() => { nextSentAt = Date.now(); send(host, { t: "host:next" }); }, 300);
      }
    }
  };
  if (host) send(host, { t: "host:create", settings: { cls: "load" + ri, pace: "normal" } });
  while (!code) await sleep(20);

  const t0 = Date.now();
  await Promise.all(Array.from({ length: STUDENTS }, async (_, i) => {
    await sleep(Math.random() * 2000);   // a class trickles in
    const st = { ws: null, ready: false, qn: 0, answeredQn: 0, sentAt: 0, token: null, dropping: false, rejoinAt: 0 };
    students.push(st);
    info.students = students;
    const answerLater = (qn, ms) => setTimeout(() => {
      if (st.answeredQn >= qn || st.ws.readyState !== 1) return;
      st.sentAt = Date.now(); send(st.ws, { t: "answer", qn, place: { all: { W: 270, N: 90 } } });
    }, ms);
    // a phone that loses Wi-Fi: socket dies, 2-6 s later it comes back with its token
    const drop = () => {
      st.dropping = true; st.ws.close();
      setTimeout(() => { st.rejoinAt = Date.now(); connect().catch(() => stats.errors.push("reconnect")); }, 2000 + Math.random() * 4000);
    };
    async function connect() {
      const ws = await open();
      st.ws = ws; st.dropping = false;
      ws.onclose = () => { if (!finished && !st.dropping) stats.closes++; };
      ws.onmessage = (ev) => {
        stats.bytes += ev.data.length; stats.msgs++;
        const m = JSON.parse(ev.data);
        if (m.t === "joined") { if (!st.token) send(ws, { t: "char", name: watch ? "บอท " + (i + 1) : "บอท" + ri + "-" + i, job: JOBS[i % 3] }); st.token = m.token; }
        else if (m.t === "you" && m.ready && !st.ready) { st.ready = true; stats.joinMs.push(Date.now() - t0); }
        else if (m.t === "answered") { st.answeredQn = m.qn; if (m.qn === info.q) info.ans++; stats.ack.push(Date.now() - st.sentAt); }
        else if (m.t === "error") { if (!finished) stats.errors.push("student:" + m.reason); }
        else if (m.t === "game") {
          // the teacher started a new game in the same room: question numbers begin again at 1
          if (m.qNum < st.qn || (m.phase === "INTRO" && st.qn)) { st.qn = 0; st.answeredQn = 0; }
          if (watch) setView(info, m);
          const back = !!st.rejoinAt;
          if (back) { stats.rejoin.push(Date.now() - st.rejoinAt); st.rejoinAt = 0; if (m.phase === "QUESTION") answerLater(m.qNum, 500); }
          if (m.phase === "QUESTION" && m.qNum !== st.qn) {
            st.qn = m.qNum;
            if (nextSentAt && !back) stats.fanout.push(Date.now() - nextSentAt);
            if (Math.random() < CHURN) setTimeout(drop, Math.random() * 3000);
            answerLater(m.qNum, 1000 + Math.random() * 4000);
          }
        }
      };
      send(ws, st.token ? { t: "join", code, token: st.token } : { t: "join", code });
    }
    await connect().catch(() => stats.errors.push("connect"));
  }));
  while (students.filter((s) => s.ready).length < students.length) await sleep(50);
  if (watch) return;   // the teacher on the page starts and runs this room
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
  if (DASH) return runRoom(ri);   // live view: a finished class is followed by a new one, so the load stays up
}

function startDash(t0) {
  const live = (a) => pct(a.slice(-600), 0.95);
  let lastMsgs = 0, rate = 0;
  setInterval(() => { rate = stats.msgs - lastMsgs; lastMsgs = stats.msgs; }, 1000).unref();
  require("http").createServer((req, res) => {
    if (req.url === "/s") {
      const rooms = roomsInfo.map((r) => ({ name: r.name, watch: r.watch, phase: r.phase, q: r.q, ans: r.ans, game: r.game,
        online: (r.students || []).filter((s) => s.ready && s.ws && s.ws.readyState === 1).length }));
      const cpu = process.cpuUsage();
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ rooms, online: rooms.reduce((n, r) => n + r.online, 0), screen: live(stats.fanout), answer: live(stats.ack),
        rate, answers: stats.ack.length, closes: stats.closes, errors: stats.errors.length, secs: Math.round((Date.now() - t0) / 1000),
        cpu: Math.round(100 * (cpu.user + cpu.system) / ((Date.now() - t0) * 1000)), target: WS_URL }));
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(DASH_HTML);
  }).listen(DASH, () => console.log("live view: http://localhost:" + DASH));
}

const DASH_HTML = `<!doctype html><html lang="th"><meta charset="utf-8"><title>ทดสอบ 1,000 คน (สด)</title>
<style>
body{margin:0;background:#0f1424;color:#e8ecf8;font:15px system-ui,"Noto Sans Thai",sans-serif;padding:18px}
h1{font-size:20px;margin:0 0 4px}.sub{color:#8b94b3;font-size:13px;margin-bottom:14px}
.kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:14px}
.k{background:#182038;border-radius:10px;padding:10px 12px}.k b{display:block;font-size:26px}.k span{color:#8b94b3;font-size:12px}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.r{background:#182038;border-radius:8px;padding:8px 10px;font-size:13px;border:1px solid transparent}
.r.watch{border-color:#f5a524}.r .n{display:flex;justify-content:space-between;font-weight:600}
.ph{font-size:11px;padding:1px 6px;border-radius:6px;background:#2a3456}.ph.QUESTION{background:#2563eb}.ph.REVEAL{background:#7c3aed}.ph.BATTLE{background:#dc2626}
.bar{height:6px;background:#2a3456;border-radius:3px;margin-top:6px;overflow:hidden}.bar i{display:block;height:100%;background:#22c55e;transition:width .3s}
.m{color:#8b94b3;font-size:12px;margin-top:4px}
</style>
<h1>🐉 ทดสอบนักเรียน 1,000 คน เล่นพร้อมกัน (สด)</h1><div class="sub" id="sub"></div>
<div class="kpis">
<div class="k"><b id="on">0</b><span>มือถือที่ออนไลน์</span></div>
<div class="k"><b id="sc">0</b><span>ครูกดถัดไป → มือถือเห็นข้อ (p95, ms)</span></div>
<div class="k"><b id="an">0</b><span>ส่งคำตอบ → เซิร์ฟเวอร์รับ (p95, ms)</span></div>
<div class="k"><b id="ra">0</b><span>ข้อความต่อวินาที</span></div>
<div class="k"><b id="cl">0</b><span>หลุดไม่คาดคิด</span></div>
</div><div class="grid" id="g"></div>
<script>
async function tick(){try{const s=await fetch("/s").then(r=>r.json());
on.textContent=s.online.toLocaleString();sc.textContent=s.screen;an.textContent=s.answer;ra.textContent=s.rate.toLocaleString();cl.textContent=s.closes+(s.errors?" / err "+s.errors:"");
sub.textContent="เซิร์ฟเวอร์: "+s.target+" · เวลา "+s.secs+" วิ · ส่งคำตอบแล้ว "+s.answers.toLocaleString()+" ครั้ง · CPU เครื่องที่ยิง "+s.cpu+"%";
g.innerHTML=s.rooms.map(r=>'<div class="r'+(r.watch?' watch':'')+'"><div class="n"><span>'+r.name+'</span><span class="ph '+r.phase+'">'+r.phase+'</span></div>'+
'<div class="bar"><i style="width:'+(r.online?100*r.ans/r.online:0)+'%"></i></div><div class="m">ข้อ '+r.q+' · ตอบแล้ว '+r.ans+'/'+r.online+(r.watch?'':' · เกมที่ '+r.game)+'</div></div>').join("");}catch(e){}}
setInterval(tick,1000);tick();
</script></html>`;

(async () => {
  const t = Date.now();
  console.log(`load test: ${ROOMS} rooms x ${STUDENTS} students, ${QUESTIONS} questions, ${WS_URL}`);
  if (DASH) startDash(t);
  await Promise.all(Array.from({ length: ROOMS }, (_, i) => sleep(i * 300).then(() => runRoom(i)).catch((e) => stats.errors.push("room" + i + ":" + e.message))));
  if (DASH) return;   // live view runs until stopped
  const f = (a) => `p50 ${pct(a, 0.5)} ms, p95 ${pct(a, 0.95)} ms, max ${pct(a, 1)} ms (n=${a.length})`;
  console.log(`done in ${((Date.now() - t) / 1000).toFixed(0)} s, rooms finished ${stats.roomsDone}/${ROOMS}`);
  console.log(`join  : ${f(stats.joinMs)}`);
  console.log(`screen: ${f(stats.fanout)}   (teacher presses next -> phone shows the question)`);
  console.log(`answer: ${f(stats.ack)}   (phone sends answer -> server says received)`);
  if (CHURN) console.log(`rejoin: ${f(stats.rejoin)}   (dropped phone reconnects -> sees the game again)`);
  const cpu = process.cpuUsage(), wall = (Date.now() - t) * 1000;
  console.log(`this test machine's CPU: ${(100 * (cpu.user + cpu.system) / wall).toFixed(0)}% of one core (near 100% = the test itself is the bottleneck)`);
  console.log(`phone traffic: ${(stats.bytes / 1e6).toFixed(1)} MB in ${stats.msgs} messages = ${(stats.bytes / 1e3 / Math.max(1, ROOMS * STUDENTS * QUESTIONS)).toFixed(1)} KB per student per question`);
  console.log(`unexpected disconnects: ${stats.closes}, errors: ${stats.errors.length ? [...new Set(stats.errors)].slice(0, 8).join(", ") : "none"}`);
  process.exit(0);
})();
