"use strict";
/* AimCoach core logic: session stats + on-device rule-based coach.
   Pure functions, no network, no paid APIs, no dependencies.
   Runs identically in the browser and under `node --test`. */

const QUADRANTS = ["TL", "TR", "BL", "BR"];
const QUADRANT_NAMES = {
  TL: "top-left", TR: "top-right", BL: "bottom-left", BR: "bottom-right",
};

/* Difficulty presets: target diameter (px) + how long a target stays
   up before it expires as a miss (ms). Expiry stops camping on one
   target and makes reaction time an honest measurement. */
const DIFFICULTIES = {
  chill:    { label: "Chill",    targetSize: 72, targetLifeMs: 2200 },
  standard: { label: "Standard", targetSize: 56, targetLifeMs: 1600 },
  pro:      { label: "Pro",      targetSize: 44, targetLifeMs: 1150 },
  elite:    { label: "Elite",    targetSize: 36, targetLifeMs: 900 },
};

function quadrantOf(x, y, w, h) {
  const col = x < w / 2 ? "L" : "R";
  const row = y < h / 2 ? "T" : "B";
  return row + col; // TL TR BL BR
}

function median(sorted) {
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

const finite = (v) => typeof v === "number" && Number.isFinite(v);
const cleanReaction = (v) => (finite(v) && v >= 0 ? v : null);
const cleanShots = (shots) => (Array.isArray(shots) ? shots : [])
  .filter((s) => s && typeof s === "object")
  .map((s) => ({ ...s, hit: !!s.hit, reactionMs: cleanReaction(s.reactionMs),
                 dx: finite(s.dx) ? s.dx : null,
                 dy: finite(s.dy) ? s.dy : null }));

function halfStats(shots) {
  const hits = shots.filter((s) => s.hit);
  const reactions = hits.map((s) => s.reactionMs).filter((v) => v != null)
    .sort((a, b) => a - b);
  return {
    attempts: shots.length,
    accuracy: shots.length ? hits.length / shots.length : null,
    medianReactionMs: median(reactions),
  };
}

/* shots: [{hit, reactionMs|null, quadrant, dx?, dy?, expired?}]
   dx/dy = click point minus target centre (px); used for aim-bias. */
function summarize(rawShots) {
  const shots = cleanShots(rawShots);
  const hits = shots.filter((s) => s.hit);
  const reactions = hits.map((s) => s.reactionMs).filter((v) => v != null)
    .sort((a, b) => a - b);
  const avg = reactions.length
    ? reactions.reduce((a, b) => a + b, 0) / reactions.length : null;
  const std = reactions.length > 1
    ? Math.sqrt(reactions.reduce((a, v) => a + (v - avg) ** 2, 0) / reactions.length)
    : null;

  const byQuadrant = {};
  for (const q of QUADRANTS) {
    const inQ = shots.filter((s) => s.quadrant === q);
    const hitQ = inQ.filter((s) => s.hit);
    const rQ = hitQ.map((s) => s.reactionMs).filter((v) => v != null);
    byQuadrant[q] = {
      attempts: inQ.length,
      hits: hitQ.length,
      accuracy: inQ.length ? hitQ.length / inQ.length : null,
      avgReactionMs: rQ.length ? rQ.reduce((a, b) => a + b, 0) / rQ.length : null,
    };
  }

  let streak = 0, maxStreak = 0;
  for (const s of shots) {
    streak = s.hit ? streak + 1 : 0;
    if (streak > maxStreak) maxStreak = streak;
  }

  const split = Math.floor(shots.length / 2);
  const firstHalf = halfStats(shots.slice(0, split));
  const secondHalf = halfStats(shots.slice(split));
  const fatigueDeltaMs = firstHalf.medianReactionMs != null &&
      secondHalf.medianReactionMs != null
    ? secondHalf.medianReactionMs - firstHalf.medianReactionMs : null;
  const fatigueAccDrop = firstHalf.accuracy != null && secondHalf.accuracy != null
    ? firstHalf.accuracy - secondHalf.accuracy : null;

  const offsets = shots.filter((s) => s.dx != null && s.dy != null);
  const meanDx = offsets.length
    ? offsets.reduce((a, s) => a + s.dx, 0) / offsets.length : null;
  const meanDy = offsets.length
    ? offsets.reduce((a, s) => a + s.dy, 0) / offsets.length : null;
  const misses = offsets.filter((s) => !s.hit);
  const avgMissDistance = misses.length
    ? misses.reduce((a, s) => a + Math.hypot(s.dx, s.dy), 0) / misses.length
    : null;

  const accuracy = shots.length ? hits.length / shots.length : 0;
  const speedBonus = reactions.reduce(
    (a, r) => a + Math.max(0, (750 - r) / 7.5), 0);
  const score = Math.round(hits.length * 100 * (0.5 + accuracy / 2) + speedBonus);

  return {
    attempts: shots.length,
    hits: hits.length,
    misses: shots.length - hits.length,
    expired: shots.filter((s) => s.expired).length,
    accuracy,
    avgReactionMs: avg,
    medianReactionMs: median(reactions),
    p90ReactionMs: percentile(reactions, 90),
    bestReactionMs: reactions.length ? reactions[0] : null,
    reactionStdMs: std,
    maxStreak,
    finalStreak: streak,
    score,
    byQuadrant,
    firstHalf, secondHalf, fatigueDeltaMs, fatigueAccDrop,
    bias: { meanDx, meanDy, samples: offsets.length },
    avgMissDistance,
  };
}

function weakestQuadrant(stats) {
  let worst = null;
  for (const [q, v] of Object.entries(stats?.byQuadrant || {})) {
    if (v.attempts < 3 || v.accuracy == null) continue;
    if (!worst || v.accuracy < worst.accuracy) worst = { quadrant: q, ...v };
  }
  return worst;
}

function slowestQuadrant(stats) {
  let slow = null;
  for (const [q, v] of Object.entries(stats?.byQuadrant || {})) {
    if (v.hits < 3 || v.avgReactionMs == null) continue;
    if (!slow || v.avgReactionMs > slow.avgReactionMs) slow = { quadrant: q, ...v };
  }
  return slow;
}

function rankOf(stats) {
  const acc = stats.accuracy;
  const med = stats.medianReactionMs;
  if (!finite(stats.attempts) || stats.attempts < 10 || !finite(acc))
    return "Unranked";
  if (acc >= 0.9 && med != null && med <= 350) return "Grandmaster";
  if (acc >= 0.85 && med != null && med <= 420) return "Master";
  if (acc >= 0.75 && med != null && med <= 500) return "Diamond";
  if (acc >= 0.6 && med != null && med <= 620) return "Platinum";
  if (acc >= 0.45) return "Gold";
  return "Silver";
}

/* Trend across past sessions: least-squares slope of median reaction
   (ms/session, negative = improving) over the last up-to-8 sessions. */
function trendOf(history) {
  const pts = (Array.isArray(history) ? history : [])
    .filter((h) => h && finite(h.medianReactionMs) && h.medianReactionMs >= 0)
    .slice(-8);
  if (pts.length < 3) return null;
  const n = pts.length;
  const xs = pts.map((_, i) => i);
  const ys = pts.map((h) => h.medianReactionMs);
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const denom = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const slope = denom
    ? xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / denom : 0;
  return { sessions: n, slopeMsPerSession: slope };
}

/* On-device coach: ranked diagnoses, each with evidence + a concrete
   drill. Same interface an LLM coach would return (diagnosis +
   prescription), but deterministic, explainable, zero-cost. */
function coachAdvice(stats, history = []) {
  if (!stats || !(stats.attempts >= 10)) {
    return [{
      focus: "baseline", severity: 3, title: "Get a baseline",
      text: "Play a full 30s round first — I need at least 10 shots to diagnose.",
      evidence: `${stats?.attempts ?? 0} shots so far`,
      drill: { mode: "classic", seconds: 30, targetSize: 56,
               goal: "Finish a full round without rushing" },
    }];
  }
  const advice = [];
  const pct = (v) => `${Math.round(v * 100)}%`;
  const weak = weakestQuadrant(stats);
  const slow = slowestQuadrant(stats);

  if (weak && weak.accuracy < stats.accuracy - 0.15) {
    advice.push({
      focus: "quadrant", severity: 3,
      title: `Weak side: ${QUADRANT_NAMES[weak.quadrant]}`,
      text: `Your ${QUADRANT_NAMES[weak.quadrant]} (${weak.quadrant}) flicks ` +
        `land at ${pct(weak.accuracy)} vs ${pct(stats.accuracy)} overall. ` +
        `That corner is late or overshot — isolate it until it stops ` +
        `being your blind spot.`,
      evidence: `${weak.hits}/${weak.attempts} hits in ${weak.quadrant} ` +
        `vs ${pct(stats.accuracy)} overall`,
      drill: { mode: "quadrant", quadrant: weak.quadrant, seconds: 30,
               targetSize: 64,
               goal: `Beat ${pct(Math.min(0.95, weak.accuracy + 0.2))} accuracy in ${weak.quadrant}` },
    });
  } else if (slow && stats.avgReactionMs != null &&
             slow.avgReactionMs > stats.avgReactionMs + 120) {
    advice.push({
      focus: "quadrant-speed", severity: 2,
      title: `Slow side: ${QUADRANT_NAMES[slow.quadrant]}`,
      text: `You hit ${QUADRANT_NAMES[slow.quadrant]} targets, but ` +
        `${Math.round(slow.avgReactionMs - stats.avgReactionMs)}ms slower ` +
        `than your average. Accuracy is fine there — first movement is not.`,
      evidence: `${slow.quadrant} avg ${Math.round(slow.avgReactionMs)}ms ` +
        `vs ${Math.round(stats.avgReactionMs)}ms overall`,
      drill: { mode: "quadrant", quadrant: slow.quadrant, seconds: 30,
               targetSize: 52,
               goal: `Bring ${slow.quadrant} avg under ${Math.round(stats.avgReactionMs)}ms` },
    });
  }

  if (stats.accuracy < 0.6) {
    advice.push({
      focus: "accuracy", severity: 3, title: "Accuracy before speed",
      text: "Slow down ~10% and confirm the crosshair is on target before " +
        "clicking. Speed without hits just trains misses" +
        (stats.avgMissDistance != null
          ? ` — your misses land ${Math.round(stats.avgMissDistance)}px from centre.`
          : "."),
      evidence: `${pct(stats.accuracy)} accuracy (${stats.hits}/${stats.attempts})`,
      drill: { mode: "precision", seconds: 30, targetSize: 72,
               goal: "Reach 75% accuracy, ignore the clock" },
    });
  } else if (stats.medianReactionMs != null && stats.medianReactionMs > 550) {
    advice.push({
      focus: "speed", severity: 2, title: "First-shot speed",
      text: `Median reaction ${Math.round(stats.medianReactionMs)}ms is the ` +
        `bottleneck now that accuracy is solid. Commit to the flick earlier; ` +
        `your best was ${Math.round(stats.bestReactionMs)}ms, so the speed is in you.`,
      evidence: `median ${Math.round(stats.medianReactionMs)}ms, ` +
        `best ${Math.round(stats.bestReactionMs)}ms`,
      drill: { mode: "speed", seconds: 30, targetSize: 48,
               goal: `Median under ${Math.round(stats.medianReactionMs - 60)}ms` },
    });
  }

  if (stats.attempts >= 16 &&
      ((stats.fatigueDeltaMs != null && stats.fatigueDeltaMs > 80) ||
       (stats.fatigueAccDrop || 0) > 0.15)) {
    const med = (v) => v != null ? `${Math.round(v)}ms` : "no hits";
    stats = { ...stats, secondHalf: stats.secondHalf || {}, firstHalf: stats.firstHalf || {} };
    advice.push({
      focus: "fatigue", severity: 2, title: "You fade late in the round",
      text: `Second-half median was ${med(stats.secondHalf.medianReactionMs)} ` +
        `vs ${med(stats.firstHalf.medianReactionMs)} in the first half` +
        ((stats.fatigueAccDrop || 0) > 0.15
          ? `, and accuracy dropped ${Math.round(stats.fatigueAccDrop * 100)} points`
          : "") +
        `. Shorter, fresher sets beat grinding tired.`,
      evidence: stats.fatigueDeltaMs != null
        ? `${stats.fatigueDeltaMs >= 0 ? "+" : ""}${Math.round(stats.fatigueDeltaMs)}ms across halves`
        : `accuracy -${Math.round((stats.fatigueAccDrop || 0) * 100)} points across halves`,
      drill: { mode: "classic", seconds: 20, targetSize: 56,
               goal: "Hold first-half pace for the whole round" },
    });
  }

  const { meanDx, meanDy, samples } = stats.bias || { meanDx: null, meanDy: null, samples: 0 };
  if (samples >= 12 && meanDx != null &&
      (Math.abs(meanDx) > 12 || Math.abs(meanDy) > 12)) {
    const dir = Math.abs(meanDx) >= Math.abs(meanDy)
      ? (meanDx > 0 ? "right" : "left") : (meanDy > 0 ? "low" : "high");
    const px = Math.round(Math.max(Math.abs(meanDx), Math.abs(meanDy)));
    const fix = { right: "left", left: "right", low: "higher", high: "lower" }[dir];
    advice.push({
      focus: "bias", severity: 1, title: `Systematic ${dir} bias`,
      text: `Your clicks land on average ${px}px ${dir} of centre. That is ` +
        `a habit, not randomness — aim a touch ${fix} and let the bias ` +
        `cancel itself.`,
      evidence: `mean offset (${meanDx.toFixed(0)}, ${meanDy.toFixed(0)})px ` +
        `over ${samples} clicks`,
      drill: { mode: "precision", seconds: 30, targetSize: 64,
               goal: "Centre your hits — watch the bias shrink" },
    });
  }

  if (stats.reactionStdMs != null && stats.reactionStdMs > 180 &&
      stats.accuracy >= 0.6) {
    advice.push({
      focus: "consistency", severity: 1, title: "Inconsistent tempo",
      text: `Reaction times swing ±${Math.round(stats.reactionStdMs)}ms around ` +
        `your average, and your p90 is ${Math.round(stats.p90ReactionMs)}ms. ` +
        `A metronome rhythm — same reset after every shot — beats ` +
        `occasional hero flicks. Best streak was ${stats.maxStreak}.`,
      evidence: `σ ${Math.round(stats.reactionStdMs)}ms, ` +
        `p90 ${Math.round(stats.p90ReactionMs)}ms`,
      drill: { mode: "classic", seconds: 30, targetSize: 56,
               goal: `Beat a ${stats.maxStreak + 2}-hit streak` },
    });
  }

  const prev = [...(Array.isArray(history) ? history : [])].reverse()
    .find((h) => h && finite(h.medianReactionMs));
  const trend = trendOf(history);
  if (trend && Math.abs(trend.slopeMsPerSession) >= 8) {
    const improving = trend.slopeMsPerSession < 0;
    advice.push({
      focus: "trend", severity: 1,
      title: improving ? "Trending faster" : "Trending slower",
      text: improving
        ? `Median reaction is improving ~${Math.round(-trend.slopeMsPerSession)}ms ` +
          `per session over your last ${trend.sessions}. Whatever you are ` +
          `doing, keep the streak and raise difficulty one notch.`
        : `Median reaction is slipping ~${Math.round(trend.slopeMsPerSession)}ms ` +
          `per session over your last ${trend.sessions}. Fatigue or a ` +
          `settings change? Drop a difficulty and rebuild clean reps.`,
      evidence: `slope ${trend.slopeMsPerSession.toFixed(0)}ms/session, ` +
        `${trend.sessions} sessions`,
      drill: { mode: "classic", seconds: 30,
               targetSize: improving ? 48 : 64,
               goal: improving ? "Hold accuracy on smaller targets"
                               : "Clean reps, no hero flicks" },
    });
  } else if (prev && stats.medianReactionMs != null) {
    const delta = Math.round(prev.medianReactionMs - stats.medianReactionMs);
    advice.push({
      focus: "trend", severity: 1, title: "Vs last session",
      text: delta > 0
        ? `Median reaction improved ${delta}ms vs last session. Keep the streak.`
        : delta < 0
          ? `Median reaction slipped ${-delta}ms vs last session — fatigue? Shorter, fresher sets.`
          : "Median reaction identical to last session. Change one variable: smaller targets.",
      evidence: `${Math.round(prev.medianReactionMs)}ms → ` +
        `${Math.round(stats.medianReactionMs)}ms`,
      drill: { mode: "classic", seconds: 30, targetSize: delta < 0 ? 64 : 48,
               goal: delta < 0 ? "Recover last session's pace"
                               : "Push one variable harder" },
    });
  }

  if (!advice.length) {
    advice.push({
      focus: "maintain", severity: 1, title: "Balanced session",
      text: "No weak side, no fade, no bias. Raise difficulty: smaller " +
        "targets, same accuracy bar.",
      evidence: `${pct(stats.accuracy)} accuracy, median ` +
        `${stats.medianReactionMs != null ? Math.round(stats.medianReactionMs) + "ms" : "–"}`,
      drill: { mode: "speed", seconds: 30, targetSize: 42,
               goal: "Same accuracy on smaller targets" },
    });
  }
  return advice.sort((a, b) => b.severity - a.severity).slice(0, 4);
}

function nextTarget(rand, w, h, size, quadrant = null) {
  if (!finite(w) || !finite(h) || w <= 0 || h <= 0) return { x: 0, y: 0 };
  if (!finite(size) || size <= 0) size = 56;
  if (typeof rand !== "function") rand = Math.random;
  // rand: () => [0,1). Centre keeps the whole target inside the arena
  // and (for quadrant drills) the centre strictly inside that quadrant.
  const half = Math.min(size, w, h) / 2;
  let x0 = half, x1 = w - half, y0 = half, y1 = h - half;
  if (quadrant) {
    // Centre must stay in the quadrant even when the target is wider
    // than half the arena (tiny window): quadrant wins over margin.
    if (quadrant.includes("L")) { x0 = Math.min(x0, w / 4); x1 = Math.min(Math.max(x1, w / 4), w / 2 - 1); }
    else { x0 = Math.max(Math.min(x0, (3 * w) / 4), w / 2); x1 = Math.max(x1, (3 * w) / 4); }
    if (quadrant.includes("T")) { y0 = Math.min(y0, h / 4); y1 = Math.min(Math.max(y1, h / 4), h / 2 - 1); }
    else { y0 = Math.max(Math.min(y0, (3 * h) / 4), h / 2); y1 = Math.max(y1, (3 * h) / 4); }
  }
  const clamp = (v, hi) => Math.min(Math.max(v, 0), Math.max(0, hi));
  return {
    x: clamp(x0 + rand() * Math.max(0, x1 - x0), w),
    y: clamp(y0 + rand() * Math.max(0, y1 - y0), h),
  };
}

/* Deterministic PRNG (mulberry32) so the demo round is identical on
   every machine — the video script can rely on what happens. */
function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Scripted demo player: competent overall, visibly weak bottom-left,
   fades slightly late — so the coach review has something real to say.
   Coordinates are in a fixed 800x480 space; the app scales to the arena.
   Returns timed events the app replays through the real shot pipeline. */
function simulateDemo(seed = 16, seconds = 30) {
  if (!finite(seconds) || seconds <= 0) seconds = 0;
  const rand = seededRng(finite(seed) ? seed : 16);
  const W = 800, H = 480, size = 56;
  const events = [];
  let t = 500; // first target appears after a beat
  while (t < seconds * 1000 - 900) {
    const p = nextTarget(rand, W, H, size);
    const q = quadrantOf(p.x, p.y, W, H);
    const late = t > seconds * 500; // second half: fatigue creep
    let reaction = 360 + rand() * 230 + (q === "BL" ? 150 : 0) + (late ? 70 : 0);
    const missP = q === "BL" ? 0.5 : 0.1;
    const hit = rand() >= missP;
    let dx, dy;
    if (hit) {
      const ang = rand() * Math.PI * 2, d = rand() * size * 0.32;
      dx = Math.cos(ang) * d; dy = Math.sin(ang) * d;
    } else {
      // Misses overshoot down-left, matching the weak quadrant story.
      const ang = Math.PI * (0.65 + rand() * 0.5);
      const d = size * (0.62 + rand() * 0.45);
      dx = Math.cos(ang) * d; dy = Math.sin(ang) * d;
      reaction += 60;
    }
    events.push({
      atMs: Math.round(t), x: p.x, y: p.y, quadrant: q, hit,
      reactionMs: Math.round(reaction), dx, dy,
      clickX: p.x + dx, clickY: p.y + dy,
    });
    t += reaction + 170 + rand() * 130; // reset between shots
  }
  const shots = events.map((e) => ({
    hit: e.hit, reactionMs: e.hit ? e.reactionMs : null,
    quadrant: e.quadrant, dx: e.dx, dy: e.dy,
  }));
  return { seed, seconds, arena: { w: W, h: H }, targetSize: size,
           events, shots, stats: summarize(shots) };
}

const api = {
  QUADRANTS, QUADRANT_NAMES, DIFFICULTIES,
  quadrantOf, summarize, weakestQuadrant, slowestQuadrant, rankOf,
  trendOf, coachAdvice, nextTarget, seededRng, simulateDemo,
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.AimCoachLogic = api;
