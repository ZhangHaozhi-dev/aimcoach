"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const L = require("../src/logic.js");

const shot = (hit, reactionMs, quadrant, extra = {}) =>
  ({ hit, reactionMs, quadrant, ...extra });

test("median averages the middle pair, p90/streak/score/expired counted", () => {
  const s = L.summarize([
    shot(true, 300, "TL"), shot(true, 400, "TL"), shot(true, 500, "TR"),
    shot(true, 900, "TR"), shot(false, null, "BL", { expired: true }),
    shot(true, 350, "BR"),
  ]);
  assert.strictEqual(s.medianReactionMs, 400); // (400+400)/2 of sorted middle
  assert.strictEqual(s.p90ReactionMs, 900);
  assert.strictEqual(s.maxStreak, 4);
  assert.strictEqual(s.finalStreak, 1);
  assert.strictEqual(s.expired, 1);
  assert.ok(s.score > 0);
  const faster = L.summarize([shot(true, 300, "TL"), shot(true, 300, "TL")]);
  const slower = L.summarize([shot(true, 700, "TL"), shot(true, 700, "TL")]);
  assert.ok(faster.score > slower.score, "speed must raise score");
});

test("fatigue: second-half fade is diagnosed with a shorter drill", () => {
  const shots = [];
  for (let i = 0; i < 10; i++) shots.push(shot(true, 380, "TL"));
  for (let i = 0; i < 10; i++) shots.push(shot(true, 560, "TR"));
  const s = L.summarize(shots);
  assert.strictEqual(s.fatigueDeltaMs, 180);
  const a = L.coachAdvice(s).find((x) => x.focus === "fatigue");
  assert.ok(a, "fatigue advice expected");
  assert.strictEqual(a.drill.seconds, 20);
  assert.match(a.evidence, /180ms/);
});

test("aim bias: systematic rightward clicks are called out", () => {
  const shots = Array.from({ length: 16 }, (_, i) =>
    shot(i % 4 !== 3, i % 4 !== 3 ? 420 : null, "TR", { dx: 22, dy: 2 }));
  const s = L.summarize(shots);
  assert.ok(Math.abs(s.bias.meanDx - 22) < 0.001);
  const a = L.coachAdvice(s).find((x) => x.focus === "bias");
  assert.ok(a, "bias advice expected");
  assert.match(a.title, /right/);
});

test("slow quadrant (accurate but late) gets quadrant-speed drill", () => {
  const shots = [];
  for (const q of ["TL", "TR", "BR"])
    for (let i = 0; i < 6; i++) shots.push(shot(true, 380, q));
  for (let i = 0; i < 6; i++) shots.push(shot(true, 700, "BL"));
  const s = L.summarize(shots);
  assert.strictEqual(L.slowestQuadrant(s).quadrant, "BL");
  const a = L.coachAdvice(s).find((x) => x.focus === "quadrant-speed");
  assert.ok(a, "quadrant-speed advice expected");
  assert.strictEqual(a.drill.quadrant, "BL");
});

test("trend slope across sessions drives trend advice", () => {
  const history = [620, 590, 560, 530].map((m) => ({ medianReactionMs: m }));
  const t = L.trendOf(history);
  assert.ok(Math.abs(t.slopeMsPerSession + 30) < 0.001);
  assert.strictEqual(L.trendOf(history.slice(0, 2)), null);
  const now = L.summarize(Array.from({ length: 20 }, () => shot(true, 500, "TL")));
  const a = L.coachAdvice(now, history).find((x) => x.focus === "trend");
  assert.ok(a && /improving ~30ms/.test(a.text));
});

test("coach output is severity-ranked, capped, always drillable", () => {
  const shots = [];
  for (let i = 0; i < 10; i++) shots.push(shot(true, 380, "TL", { dx: 20, dy: 0 }));
  for (let i = 0; i < 10; i++)
    shots.push(shot(i < 2, i < 2 ? 700 : null, "BL", { dx: 30, dy: 10 }));
  const advice = L.coachAdvice(L.summarize(shots),
    [700, 680, 660].map((m) => ({ medianReactionMs: m })));
  assert.ok(advice.length >= 2 && advice.length <= 4);
  for (let i = 1; i < advice.length; i++)
    assert.ok(advice[i - 1].severity >= advice[i].severity);
  for (const a of advice) {
    assert.ok(a.title && a.text && a.evidence);
    assert.ok(a.drill.seconds > 0 && a.drill.targetSize >= 36 && a.drill.goal);
  }
});

test("difficulty presets shrink targets and lifetime monotonically", () => {
  const order = ["chill", "standard", "pro", "radiant"]
    .map((k) => L.DIFFICULTIES[k]);
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i].targetSize < order[i - 1].targetSize);
    assert.ok(order[i].targetLifeMs < order[i - 1].targetLifeMs);
  }
});

test("nextTarget respects every quadrant and tiny arenas", () => {
  const rand = L.seededRng(99);
  for (const q of L.QUADRANTS)
    for (let i = 0; i < 200; i++) {
      const p = L.nextTarget(rand, 800, 480, 56, q);
      assert.strictEqual(L.quadrantOf(p.x, p.y, 800, 480), q);
    }
  const p = L.nextTarget(rand, 60, 60, 72); // target bigger than arena
  assert.ok(p.x >= 0 && p.x <= 60 && p.y >= 0 && p.y <= 60);
});

test("demo is deterministic and tells the weak-BL + fatigue story", () => {
  const a = L.simulateDemo();
  const b = L.simulateDemo(16, 30);
  assert.deepStrictEqual(a.events, b.events);
  assert.notDeepStrictEqual(a.events, L.simulateDemo(17, 30).events);
  const s = a.stats;
  assert.ok(s.attempts >= 30, `attempts=${s.attempts}`);
  assert.strictEqual(L.weakestQuadrant(s).quadrant, "BL");
  assert.ok(s.byQuadrant.BL.accuracy <= s.accuracy - 0.25,
    `BL ${s.byQuadrant.BL.accuracy} vs overall ${s.accuracy}`);
  const advice = L.coachAdvice(s, []);
  assert.strictEqual(advice[0].focus, "quadrant");
  assert.strictEqual(advice[0].drill.quadrant, "BL");
  assert.ok(advice.some((x) => x.focus === "fatigue"));
});

test("demo events are playable: ordered, in-arena, geometry honest", () => {
  const d = L.simulateDemo();
  let prevEnd = 0;
  for (const e of d.events) {
    assert.ok(e.atMs >= prevEnd, "events must not overlap");
    assert.ok(e.atMs + e.reactionMs < d.seconds * 1000, "click inside round");
    assert.ok(e.x >= 28 && e.x <= 772 && e.y >= 28 && e.y <= 452);
    assert.strictEqual(e.quadrant, L.quadrantOf(e.x, e.y, 800, 480));
    const dist = Math.hypot(e.dx, e.dy);
    if (e.hit) assert.ok(dist <= d.targetSize / 2, `hit dist ${dist}`);
    else assert.ok(dist > d.targetSize / 2, `miss dist ${dist}`);
    prevEnd = e.atMs + e.reactionMs;
  }
});
