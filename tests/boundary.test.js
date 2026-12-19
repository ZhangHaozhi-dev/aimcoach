"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const L = require("../src/logic.js");

test("fatigue fires on accuracy collapse even with no second-half hits", () => {
  const shots = [];
  for (let i = 0; i < 10; i++)
    shots.push({ hit: true, reactionMs: 400, quadrant: "TL" });
  for (let i = 0; i < 10; i++)
    shots.push({ hit: false, reactionMs: null, quadrant: "TR" });
  const a = L.coachAdvice(L.summarize(shots)).find((x) => x.focus === "fatigue");
  assert.ok(a, "accuracy-only fade must be diagnosed");
  assert.match(a.text, /no hits/);
  assert.doesNotMatch(a.evidence, /NaN|null/);
});

test("bad inputs (NaN, negative, non-objects) cannot poison stats", () => {
  const s = L.summarize([
    { hit: true, reactionMs: NaN, quadrant: "TL", dx: NaN, dy: 0 },
    { hit: true, reactionMs: -50, quadrant: "TL", dx: 1, dy: 1 },
    null, "junk", { hit: true, reactionMs: 300, quadrant: "BR", dx: 0, dy: 0 },
  ]);
  assert.strictEqual(s.attempts, 3);
  assert.strictEqual(s.medianReactionMs, 300);
  assert.ok(Number.isFinite(s.score));
  assert.strictEqual(s.bias.samples, 2);
  assert.strictEqual(L.summarize(null).attempts, 0);
  assert.strictEqual(L.summarize(undefined).accuracy, 0);
});

test("trend and coach ignore malformed history entries", () => {
  assert.strictEqual(L.trendOf([
    { medianReactionMs: NaN }, { medianReactionMs: 500 },
    { medianReactionMs: 400 }]), null);
  const now = L.summarize(Array.from({ length: 20 },
    () => ({ hit: true, reactionMs: 400, quadrant: "TL" })));
  const advice = L.coachAdvice(now, [null, { medianReactionMs: "x" }]);
  for (const a of advice) assert.doesNotMatch(a.text + a.evidence, /NaN/);
});

test("rank refuses non-finite accuracy", () => {
  assert.strictEqual(
    L.rankOf({ attempts: 20, accuracy: NaN, medianReactionMs: 300 }),
    "Unranked");
});

test("nextTarget keeps quadrant centre on tiny arenas", () => {
  const rand = L.seededRng(7);
  for (const q of L.QUADRANTS)
    for (let i = 0; i < 200; i++) {
      const p = L.nextTarget(rand, 60, 60, 72, q);
      assert.strictEqual(L.quadrantOf(p.x, p.y, 60, 60), q,
        `${q} got ${p.x},${p.y}`);
    }
});

test("simulateDemo degenerate durations are empty, not crashes", () => {
  assert.strictEqual(L.simulateDemo(16, 0).events.length, 0);
  assert.strictEqual(L.simulateDemo(16, -5).events.length, 0);
  assert.strictEqual(L.simulateDemo(NaN, 30).events.length,
    L.simulateDemo(16, 30).events.length);
  // Regression (2026-12-19 recheck4): corrupted history / incomplete
  // stats / NaN arena must degrade, not crash the coach.
  assert.strictEqual(L.trendOf("abc"), null);
  assert.ok(L.coachAdvice({ attempts: 20, accuracy: 0.5, medianReactionMs: 400 }, "x").length >= 1);
  assert.deepStrictEqual(L.nextTarget(() => 0.5, NaN, 100, 50), { x: 0, y: 0 });
  // Exact score formula pin (mine M2): 10 hits, acc 1, reaction 350ms.
  const perfect = Array.from({ length: 10 },
    () => ({ hit: true, reactionMs: 350, quadrant: "TL", dx: 0, dy: 0 }));
  assert.strictEqual(L.summarize(perfect).score, 1533);
});
