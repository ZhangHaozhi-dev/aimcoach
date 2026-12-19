"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const L = require("../src/logic.js");

const shot = (hit, reactionMs, quadrant) => ({ hit, reactionMs, quadrant });

test("summarize computes accuracy and reaction stats", () => {
  const s = L.summarize([
    shot(true, 300, "TL"), shot(true, 500, "TR"),
    shot(false, null, "BL"), shot(true, 400, "BR"),
  ]);
  assert.strictEqual(s.attempts, 4);
  assert.strictEqual(s.hits, 3);
  assert.strictEqual(s.accuracy, 0.75);
  assert.strictEqual(s.medianReactionMs, 400);
  assert.strictEqual(s.bestReactionMs, 300);
  assert.strictEqual(s.byQuadrant.BL.accuracy, 0);
});

test("empty session is safe", () => {
  const s = L.summarize([]);
  assert.strictEqual(s.accuracy, 0);
  assert.strictEqual(s.medianReactionMs, null);
  assert.strictEqual(L.rankOf(s), "Unranked");
  assert.strictEqual(L.coachAdvice(s)[0].focus, "baseline");
  assert.strictEqual(L.coachAdvice(null)[0].focus, "baseline");
  assert.strictEqual(L.coachAdvice([])[0].focus, "baseline");
});

test("weakest quadrant detected and prescribed", () => {
  const shots = [];
  for (let i = 0; i < 5; i++) shots.push(shot(true, 350, "TL"));
  for (let i = 0; i < 5; i++) shots.push(shot(true, 350, "TR"));
  for (let i = 0; i < 5; i++) shots.push(shot(i === 0, i === 0 ? 600 : null, "BL"));
  for (let i = 0; i < 5; i++) shots.push(shot(true, 350, "BR"));
  const s = L.summarize(shots);
  assert.strictEqual(L.weakestQuadrant(s).quadrant, "BL");
  const advice = L.coachAdvice(s);
  assert.strictEqual(advice[0].focus, "quadrant");
  assert.strictEqual(advice[0].drill.quadrant, "BL");
});

test("low accuracy prescribes bigger targets, slow speed smaller", () => {
  const sloppy = L.summarize(Array.from({ length: 20 },
    (_, i) => shot(i < 8, i < 8 ? 300 : null, "TL")));
  assert.ok(L.coachAdvice(sloppy).some((a) => a.focus === "accuracy"));
  const slow = L.summarize(Array.from({ length: 20 },
    () => shot(true, 700, "TR")));
  assert.ok(L.coachAdvice(slow).some((a) => a.focus === "speed"));
});

test("trend advice compares with history", () => {
  const now = L.summarize(Array.from({ length: 20 }, () => shot(true, 400, "TL")));
  const advice = L.coachAdvice(now, [{ medianReactionMs: 500 }]);
  assert.ok(advice.some((a) => a.focus === "trend" && /improved 100ms/.test(a.text)));
});

test("rank ladder", () => {
  const mk = (acc, med) => ({ attempts: 20, accuracy: acc, medianReactionMs: med });
  assert.strictEqual(L.rankOf(mk(0.95, 300)), "Grandmaster");
  assert.strictEqual(L.rankOf(mk(0.75, 500)), "Diamond");
  assert.strictEqual(L.rankOf(mk(0.3, 900)), "Silver");
});

test("nextTarget stays in arena and quadrant", () => {
  let seed = 42;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let i = 0; i < 200; i++) {
    const p = L.nextTarget(rand, 800, 480, 56, "BL");
    assert.ok(p.x >= 28 && p.x <= 400, `x=${p.x}`);
    assert.ok(p.y >= 240 && p.y <= 452, `y=${p.y}`);
    assert.strictEqual(L.quadrantOf(p.x, p.y, 800, 480), "BL");
  }
});
