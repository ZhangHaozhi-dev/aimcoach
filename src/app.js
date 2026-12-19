"use strict";
/* AimCoach browser app: rounds, drills, demo replay, on-device coach.
   All analysis lives in src/logic.js (pure + unit-tested). */
const L = window.AimCoachLogic;
const ML = window.AimCoachML;
const $ = (id) => document.getElementById(id);
const arena = $("arena"), target = $("target"), botCursor = $("botCursor");
const HISTORY_KEY = "aimcoach.history.v1";
const SOUND_KEY = "aimcoach.sound.v1";
const params = new URLSearchParams(location.search);
let round = null;
let roundSeq = 0;
let lastReview = null;
let soundOn = true;
try { soundOn = localStorage.getItem(SOUND_KEY) !== "off"; }
catch { /* storage blocked (private mode): defaults, game still runs */ }
let audioCtx = null;

/* ---------- history ---------- */
function loadHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(h) ? h.filter((x) => x && typeof x === "object" &&
      (x.medianReactionMs == null || Number.isFinite(x.medianReactionMs)) &&
      (x.score == null || Number.isFinite(x.score))) : [];
  } catch { return []; }
}
function saveHistory(h) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(-50))); }
  catch { /* storage full/blocked: game still works */ }
}
function bestScore() {
  const h = loadHistory();
  return h.length ? Math.max(...h.map((x) => x.score || 0)) : null;
}

/* ---------- sound (WebAudio, no assets) ---------- */
function beep(freq, dur = 0.07, type = "sine", gain = 0.08, delay = 0) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* audio unavailable: silent */ }
}
const sfx = {
  hit: (streak) => beep(660 + Math.min(streak, 10) * 40, 0.06),
  miss: () => beep(150, 0.1, "square", 0.05),
  expire: () => beep(220, 0.12, "triangle", 0.06),
  count: () => beep(440, 0.08),
  go: () => beep(880, 0.14),
  end: () => { beep(523, 0.12); beep(659, 0.12, "sine", 0.08, 0.12);
               beep(784, 0.2, "sine", 0.08, 0.24); },
};
function paintSound() {
  $("sound").textContent = soundOn ? "🔊 Sound on" : "🔇 Sound off";
  $("sound").setAttribute("aria-pressed", String(soundOn));
}

/* ---------- scheduling with pause support ---------- */
function schedule(fn, delayMs) {
  const r = round, id = roundSeq;
  const entry = { fn, remaining: delayMs / (r ? r.speed : 1), timer: null, due: 0 };
  const arm = () => {
    entry.due = performance.now() + entry.remaining;
    entry.timer = setTimeout(() => {
      if (round !== r || roundSeq !== id) return;
      r.timeouts.delete(entry);
      fn();
    }, entry.remaining);
  };
  entry.arm = arm;
  if (r) r.timeouts.add(entry);
  if (!r || !r.paused) arm();
  return entry;
}
function clearSchedules(r) {
  for (const e of r.timeouts) clearTimeout(e.timer);
  r.timeouts.clear();
}

/* ---------- round lifecycle ---------- */
function drillLifeMs(drill) {
  if (drill.targetLifeMs) return drill.targetLifeMs;
  return { precision: 2200, speed: 1000, quadrant: 1800 }[drill.mode] || 1600;
}

function startRound(drill, opts = {}) {
  stopRound(/* silent */ true);
  const id = ++roundSeq;
  round = {
    id, shots: [], drill, demo: !!opts.demo, speed: opts.speed || 1,
    timeouts: new Set(), paused: false, counting: true,
    target: null, endsAt: 0, timer: null,
  };
  $("start").disabled = true;
  $("demoBtn").disabled = true;
  $("pause").hidden = false;
  $("coach").hidden = true;
  botCursor.hidden = !round.demo;
  $("time").textContent = drill.seconds.toFixed(1);
  hud();

  const steps = round.demo ? ["DEMO", "3", "2", "1"] : ["3", "2", "1"];
  const stepMs = round.demo ? 420 : 450;
  steps.forEach((s, i) => schedule(() => {
    $("overlayText").textContent = s;
    $("overlay").hidden = false;
    sfx.count();
  }, i * stepMs));
  schedule(() => {
    $("overlay").hidden = true;
    sfx.go();
    round.counting = false;
    round.endsAt = performance.now() + (drill.seconds * 1000) / round.speed;
    round.timer = setInterval(tick, 50);
    if (round.demo) playDemoEvents(opts.events);
    else spawn();
  }, steps.length * stepMs);
}

function tick() {
  if (!round || round.paused || round.counting) return;
  const left = Math.max(0, (round.endsAt - performance.now()) * round.speed / 1000);
  $("time").textContent = left.toFixed(1);
  if (left <= 0) endRound();
}

function stopRound(silent) {
  if (!round) return;
  clearInterval(round.timer);
  clearSchedules(round);
  round = null;
  roundSeq++;
  target.hidden = true;
  botCursor.hidden = true;
  $("overlay").hidden = true;
  $("start").disabled = false;
  $("demoBtn").disabled = false;
  $("pause").hidden = true;
  if (!silent) hud();
}

function pauseRound() {
  if (!round || round.paused) return; // countdown pauses too (tab hide)
  round.paused = true;
  round.pauseStarted = performance.now();
  for (const e of round.timeouts) {
    clearTimeout(e.timer);
    e.remaining = Math.max(0, e.due - performance.now());
  }
  $("overlayText").textContent = "⏸";
  $("overlay").hidden = false;
  $("pause").textContent = "Resume (Esc)";
}
function resumeRound() {
  if (!round || !round.paused) return;
  const shift = performance.now() - round.pauseStarted;
  round.endsAt += shift;
  if (round.target) round.target.shownAt += shift;
  round.paused = false;
  for (const e of round.timeouts) e.arm();
  $("overlay").hidden = true;
  $("pause").textContent = "Pause (Esc)";
}
function togglePause() {
  if (!round) return;
  round.paused ? resumeRound() : pauseRound();
}

/* ---------- targets & shots ---------- */
function placeTarget(x, y, size, quadrant) {
  const r = arena.getBoundingClientRect();
  round.target = { x, y, size, shownAt: performance.now(),
                   quadrant: quadrant || L.quadrantOf(x, y, r.width, r.height) };
  target.style.width = target.style.height = size + "px";
  target.style.left = x + "px";
  target.style.top = y + "px";
  target.hidden = false;
}

function spawn() {
  if (!round) return;
  const r = arena.getBoundingClientRect();
  const size = round.drill.targetSize;
  const p = L.nextTarget(Math.random, r.width, r.height, size,
                         round.drill.quadrant || null);
  placeTarget(p.x, p.y, size);
  const life = drillLifeMs(round.drill);
  const shown = round.target;
  schedule(() => {
    if (!round || round.target !== shown || target.hidden) return;
    round.shots.push({ hit: false, expired: true, reactionMs: null,
                       quadrant: shown.quadrant });
    flash("missFlash"); sfx.expire(); hud(); spawn();
  }, life);
}

function flash(cls) {
  arena.classList.remove("hitFlash", "missFlash");
  void arena.offsetWidth; // restart the flash
  arena.classList.add(cls);
  setTimeout(() => arena.classList.remove(cls), 140);
}

/* Single shot pipeline for humans AND the demo bot. */
function registerShot(x, y, { autoSpawn = true } = {}) {
  if (!round || round.paused || round.counting || target.hidden || !round.target)
    return;
  const t = round.target;
  const dx = x - t.x, dy = y - t.y;
  const hit = Math.hypot(dx, dy) <= t.size / 2;
  round.shots.push({
    hit, dx, dy, quadrant: t.quadrant,
    reactionMs: hit ? (performance.now() - t.shownAt) * round.speed : null,
  });
  const s = L.summarize(round.shots);
  if (hit) { flash("hitFlash"); sfx.hit(s.finalStreak); }
  else { flash("missFlash"); sfx.miss(); }
  hud();
  if (hit && autoSpawn) spawn();
  else if (hit) target.hidden = true;
}

arena.addEventListener("pointerdown", (ev) => {
  if (!round || round.demo) return; // demo is watch-only
  const r = arena.getBoundingClientRect();
  registerShot(ev.clientX - r.left, ev.clientY - r.top);
});

/* ---------- demo mode (?demo=1) ---------- */
function playDemoEvents(events) {
  const r = arena.getBoundingClientRect();
  const demo = L.simulateDemo(demoSeed(), round.drill.seconds);
  const scale = Math.min(r.width / demo.arena.w, r.height / demo.arena.h);
  const ox = (r.width - demo.arena.w * scale) / 2;
  const oy = (r.height - demo.arena.h * scale) / 2;
  // Exact scaled size keeps scripted hit/miss geometry honest at any width.
  const size = demo.targetSize * scale;
  botCursor.style.left = (r.width / 2) + "px";
  botCursor.style.top = (r.height / 2) + "px";
  for (const e of events) {
    const tx = ox + e.x * scale, ty = oy + e.y * scale;
    const cx = ox + e.clickX * scale, cy = oy + e.clickY * scale;
    schedule(() => {
      placeTarget(tx, ty, size, e.quadrant);
      botCursor.style.left = cx + "px";
      botCursor.style.top = cy + "px";
    }, e.atMs);
    schedule(() => registerShot(cx, cy, { autoSpawn: false }),
             e.atMs + e.reactionMs);
  }
}
function demoSeed() {
  const s = parseInt(params.get("seed"), 10);
  return Number.isFinite(s) ? s : 16;
}
function startDemo() {
  const speed = Math.min(4, Math.max(0.25, parseFloat(params.get("speed")) || 1));
  const demo = L.simulateDemo(demoSeed(), 30);
  $("demoBanner").hidden = false;
  startRound(
    { mode: "classic", seconds: 30, targetSize: demo.targetSize },
    { demo: true, speed, events: demo.events });
}
function exitDemo() {
  stopRound();
  $("demoBanner").hidden = true;
  const url = new URL(location.href);
  url.searchParams.delete("demo");
  history.replaceState(null, "", url);
  $("time").textContent = "30.0";
  hud();
}

/* ---------- review ---------- */
function hud(statsOverride) {
  const s = statsOverride || L.summarize(round ? round.shots : []);
  $("hits").textContent = s.hits;
  $("attempts").textContent = s.attempts;
  $("acc").textContent = s.attempts ? Math.round(s.accuracy * 100) + "%" : "–";
  $("med").textContent = s.medianReactionMs != null
    ? Math.round(s.medianReactionMs) + "ms" : "–";
  $("streak").textContent = s.finalStreak;
  $("score").textContent = s.score;
  $("rank").textContent = L.rankOf(s);
  const best = bestScore();
  $("best").textContent = best != null ? best : "–";
}

function endRound() {
  const finished = round;
  const stats = L.summarize(finished.shots);
  const history = loadHistory();
  const advice = L.coachAdvice(stats, history);
  const rank = L.rankOf(stats);
  const wasDemo = finished.demo;
  stopRound(true);
  $("time").textContent = "0.0";
  sfx.end();

  let chartHistory = history;
  if (!wasDemo) {
    history.push({
      at: new Date().toISOString(), attempts: stats.attempts,
      hits: stats.hits, accuracy: stats.accuracy,
      medianReactionMs: stats.medianReactionMs, score: stats.score,
      rank, mode: finished.drill.mode,
    });
    saveHistory(history);
    chartHistory = history;
  } else {
    chartHistory = [...history, { medianReactionMs: stats.medianReactionMs,
                                  accuracy: stats.accuracy, demo: true }];
  }
  const mlPred = ML ? ML.predictWeakQuadrant(stats) : null;
  lastReview = { stats, advice, rank, demo: wasDemo, drill: finished.drill, mlPred };
  renderMl(mlPred);
  renderReview(stats, advice, rank, wasDemo);
  drawChart(chartHistory);
  $("coach").hidden = false;
  $("coach").scrollIntoView({ block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto" : "smooth" });
  hud(stats); // keep final numbers in HUD after round object is gone
}

function renderReview(stats, advice, rank, wasDemo) {
  $("reviewRank").textContent = rank + (wasDemo ? " · demo" : "");
  const ms = (v) => v != null ? Math.round(v) + "ms" : "–";
  $("summary").innerHTML = "";
  const items = [
    ["Score", stats.score], ["Hits", `${stats.hits}/${stats.attempts}`],
    ["Accuracy", Math.round(stats.accuracy * 100) + "%"],
    ["Median", ms(stats.medianReactionMs)], ["Best", ms(stats.bestReactionMs)],
    ["p90", ms(stats.p90ReactionMs)], ["Best streak", stats.maxStreak],
    ["Expired", stats.expired],
  ];
  for (const [k, v] of items) {
    const span = document.createElement("span");
    span.append(`${k} `);
    const b = document.createElement("b"); b.textContent = v;
    span.appendChild(b);
    $("summary").appendChild(span);
  }

  $("advice").innerHTML = "";
  for (const a of advice) {
    const card = document.createElement("article");
    card.className = `adviceCard sev${a.severity}`;
    const h = document.createElement("h4");
    h.textContent = "🧠 " + a.title;
    const p = document.createElement("p"); p.textContent = a.text;
    const ev = document.createElement("p");
    ev.className = "evidence"; ev.textContent = "Evidence: " + a.evidence;
    const row = document.createElement("div"); row.className = "drillRow";
    const btn = document.createElement("button");
    btn.textContent = `Start drill: ${a.drill.mode}` +
      (a.drill.quadrant ? " " + a.drill.quadrant : "") +
      ` · ${a.drill.seconds}s · ${a.drill.targetSize}px`;
    btn.onclick = () => { $("demoBanner").hidden = true; startRound(a.drill); };
    const goal = document.createElement("span");
    goal.className = "goal"; goal.textContent = "🎯 " + a.drill.goal;
    row.append(btn, goal);
    card.append(h, p, ev, row);
    $("advice").appendChild(card);
  }

  const heat = $("heatmap");
  heat.innerHTML = "";
  for (const q of L.QUADRANTS) {
    const v = stats.byQuadrant[q];
    const cell = document.createElement("div");
    cell.className = "cell";
    const acc = v.accuracy;
    cell.style.background = acc == null ? "#161b22"
      : `hsl(${Math.round(acc * 125)}, 45%, ${12 + acc * 10}%)`;
    const b = document.createElement("b");
    b.textContent = acc == null ? "–" : Math.round(acc * 100) + "%";
    const span = document.createElement("span");
    span.textContent = `${q} ${L.QUADRANT_NAMES[q]} · ${v.hits}/${v.attempts}` +
      (v.avgReactionMs != null ? ` · avg ${Math.round(v.avgReactionMs)}ms` : "");
    cell.append(b, span);
    heat.appendChild(cell);
  }
  $("copyState").textContent = "";
}


/* ML coach card: probabilistic weak-quadrant prediction (on-device
   logistic regression, trained on simulated players -- see ml-coach.js). */
function renderMl(pred) {
  const box = $("mlCoach");
  box.innerHTML = "";
  if (!pred) return;
  const card = document.createElement("article");
  card.className = "adviceCard sev2";
  const h = document.createElement("h4");
  h.textContent = `🤖 ML coach prediction: weak side ${pred.quadrant} ` +
    `(${L.QUADRANT_NAMES[pred.quadrant]})`;
  const p = document.createElement("p");
  p.textContent = "A small on-device ML model (logistic regression trained " +
    "on 6,000 simulated player rounds, 82% held-out weak-quadrant " +
    "recovery vs 68% for the lowest-accuracy rule) reads your accuracy " +
    "and reaction time per quadrant and predicts where you will leak " +
    "points next round.";
  const ev = document.createElement("p");
  ev.className = "evidence";
  ev.textContent = "Model confidence: " + L.QUADRANTS.map((q) =>
    `${q} ${Math.round(pred.probabilities[q] * 100)}%`).join(" · ") +
    " (softmax over simulated-player training, not a real-world guarantee)";
  const row = document.createElement("div"); row.className = "drillRow";
  const btn = document.createElement("button");
  btn.textContent = `Start ML drill: quadrant ${pred.quadrant} · 30s · 64px`;
  btn.onclick = () => { $("demoBanner").hidden = true; startRound(pred.drill); };
  const goal = document.createElement("span");
  goal.className = "goal"; goal.textContent = "🎯 " + pred.drill.goal;
  row.append(btn, goal);
  card.append(h, p, ev, row);
  box.appendChild(card);
}

function drawChart(history) {
  const c = $("chart"), ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = "13px system-ui, sans-serif";
  const pts = history.filter((h) => h.medianReactionMs != null);
  ctx.fillStyle = "#9aa7b4";
  if (pts.length < 2) {
    ctx.fillText("Median-reaction trend appears after 2 sessions.", 12, 24);
    return;
  }
  const vals = pts.map((h) => h.medianReactionMs);
  let min = Math.min(...vals) * 0.9, max = Math.max(...vals) * 1.1;
  if (!(max > min)) { min = Math.max(0, min - 50); max = min + 100; }
  const X = (i) => 44 + (i / (pts.length - 1)) * (c.width - 70);
  const Y = (v) => c.height - 26 - ((v - min) / (max - min)) * (c.height - 56);
  ctx.strokeStyle = "#30363d"; ctx.lineWidth = 1;
  for (const v of [min, (min + max) / 2, max]) {
    ctx.beginPath(); ctx.moveTo(44, Y(v)); ctx.lineTo(c.width - 26, Y(v)); ctx.stroke();
    ctx.fillStyle = "#9aa7b4";
    ctx.fillText(Math.round(v) + "", 8, Y(v) + 4);
  }
  ctx.strokeStyle = "#7ee787"; ctx.lineWidth = 2.5; ctx.beginPath();
  pts.forEach((h, i) => i ? ctx.lineTo(X(i), Y(h.medianReactionMs))
                          : ctx.moveTo(X(i), Y(h.medianReactionMs)));
  ctx.stroke();
  pts.forEach((h, i) => {
    ctx.fillStyle = h.demo ? "#f0d48a" : "#7ee787";
    ctx.beginPath(); ctx.arc(X(i), Y(h.medianReactionMs), 4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = "#9aa7b4";
  ctx.fillText("Median reaction ms per session (lower = faster" +
    (pts.some((h) => h.demo) ? "; gold dot = demo, not saved" : "") + ")", 44, 16);
}

/* ---------- copy full result (one click, no manual selection) ---------- */
function resultText() {
  if (!lastReview) return "";
  const { stats, advice, rank, demo, mlPred } = lastReview;
  const ms = (v) => v != null ? Math.round(v) + "ms" : "–";
  const lines = [
    `🎯 AimCoach result${demo ? " (demo round)" : ""} — Rank: ${rank}`,
    `Score ${stats.score} · Hits ${stats.hits}/${stats.attempts} · ` +
      `Accuracy ${Math.round(stats.accuracy * 100)}% · Median ` +
      `${ms(stats.medianReactionMs)} · Best ${ms(stats.bestReactionMs)} · ` +
      `p90 ${ms(stats.p90ReactionMs)} · Best streak ${stats.maxStreak}`,
    "Quadrants: " + L.QUADRANTS.map((q) => {
      const v = stats.byQuadrant[q];
      return `${q} ${v.hits}/${v.attempts}` +
        (v.accuracy != null ? ` (${Math.round(v.accuracy * 100)}%)` : "");
    }).join(" · "),
    "",
    "🧠 Coach review:",
    ...advice.flatMap((a) => [
      `- ${a.title}: ${a.text}`,
      `  Evidence: ${a.evidence}`,
      `  Drill: ${a.drill.mode}${a.drill.quadrant ? " " + a.drill.quadrant : ""}` +
        ` ${a.drill.seconds}s ${a.drill.targetSize}px — ${a.drill.goal}`,
    ]),
  ];
  if (mlPred) lines.push("", `🤖 ML coach: predicted weak quadrant ` +
    `${mlPred.quadrant} (${Math.round(mlPred.confidence * 100)}% model ` +
    `confidence; on-device logistic regression, simulated-player training).`);
  return lines.join("\n");
}
$("copyResult").addEventListener("click", async () => {
  const text = resultText();
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta);
    ta.select();
    try { copied = document.execCommand("copy"); } catch { copied = false; }
    ta.remove();
  }
  $("copyState").textContent = copied ? "Copied ✓"
    : "Copy failed — select the review text manually";
});

/* ---------- controls ---------- */
$("start").addEventListener("click", () => {
  const d = L.DIFFICULTIES[$("difficulty").value] || L.DIFFICULTIES.standard;
  $("demoBanner").hidden = true;
  startRound({ mode: "classic", seconds: 30, targetSize: d.targetSize,
               targetLifeMs: d.targetLifeMs });
});
$("demoBtn").addEventListener("click", startDemo);
$("exitDemo").addEventListener("click", exitDemo);
$("pause").addEventListener("click", togglePause);
$("sound").addEventListener("click", () => {
  soundOn = !soundOn;
  try { localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off"); }
  catch { /* preference just won't persist */ }
  paintSound();
  if (soundOn) sfx.go();
});
document.addEventListener("keydown", (ev) => {
  if (ev.code === "Escape") { togglePause(); return; }
  if (ev.code === "Space" && !round &&
      !/BUTTON|SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    ev.preventDefault();
    $("start").click();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && round && !round.paused) pauseRound();
});

paintSound();
hud();
if (params.get("demo") === "1") setTimeout(startDemo, 600);
