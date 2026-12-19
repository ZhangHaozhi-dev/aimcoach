"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { ML_MODEL, predictWeakQuadrant } = require("../src/ml-coach.js");
const L = require("../src/logic.js");

test("ml: demo round predicts the scripted weak quadrant BL", () => {
  const demo = L.simulateDemo(16, 30);
  const pred = predictWeakQuadrant(demo.stats);
  assert.ok(pred, "prediction exists for a full round");
  assert.equal(pred.quadrant, "BL");
  assert.ok(pred.confidence > 0.4 && pred.confidence <= 1,
    `confidence sane: ${pred.confidence}`);
  assert.equal(pred.drill.quadrant, "BL");
});

test("ml: probabilities form a distribution over 4 quadrants", () => {
  const pred = predictWeakQuadrant(L.simulateDemo(16, 30).stats);
  const ps = Object.values(pred.probabilities);
  assert.equal(ps.length, 4);
  assert.ok(Math.abs(ps.reduce((a, v) => a + v, 0) - 1) < 1e-9);
  assert.ok(ps.every((p) => p > 0 && p < 1));
});

test("ml: too little data returns null instead of guessing", () => {
  assert.equal(predictWeakQuadrant(null), null);
  assert.equal(predictWeakQuadrant({ attempts: 9, byQuadrant: {} }), null);
  assert.equal(predictWeakQuadrant(L.summarize([])), null);
  assert.equal(predictWeakQuadrant({ attempts: "x" }), null);
});

test("ml: a clearly weak TR is predicted TR (not hard-coded BL)", () => {
  const shots = [];
  for (const q of L.QUADRANTS) {
    for (let i = 0; i < 10; i++) {
      const weak = q === "TR";
      shots.push({ hit: weak ? i < 3 : i < 9, quadrant: q,
                   reactionMs: weak ? 720 : 400, dx: 0, dy: 0 });
    }
  }
  const pred = predictWeakQuadrant(L.summarize(shots));
  assert.equal(pred.quadrant, "TR");
  assert.ok(pred.confidence > 0.5);
});

test("ml: slow-but-accurate quadrant can win on reaction signal", () => {
  const shots = [];
  for (const q of L.QUADRANTS) {
    for (let i = 0; i < 10; i++) {
      shots.push({ hit: i < 8, quadrant: q,
                   reactionMs: q === "TL" ? 800 : 380, dx: 0, dy: 0 });
    }
  }
  assert.equal(predictWeakQuadrant(L.summarize(shots)).quadrant, "TL");
});

test("ml: embedded weights match the trained model card", () => {
  assert.equal(ML_MODEL.weights.length, 6);
  assert.equal(ML_MODEL.trainingRounds, 6000);
  assert.ok(ML_MODEL.heldOutAccuracy > ML_MODEL.baselineAccuracy);
  assert.ok(ML_MODEL.weights.every(Number.isFinite));
});
