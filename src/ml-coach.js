"use strict";
/* AimCoach ML coach: on-device machine-learning weak-quadrant predictor.
 *
 * Model: shared per-quadrant linear scorer + softmax over TL/TR/BL/BR
 * (multinomial logistic regression, 6 features per quadrant).
 * Trained offline at zero cost on 6,000 SIMULATED player rounds
 * (disclosed: not real-user data; see train_ml_coach.py). Held-out
 * 2,000 simulated rounds: 82.0% latent-weak-quadrant recovery vs
 * 68.1% for the lowest-observed-accuracy rule and 25% chance.
 * Inference below is pure JS: no network, no paid API, works offline.
 * The rule-based coach in logic.js still produces the ranked diagnoses;
 * this model adds a probabilistic prediction + confidence and drives
 * the recommended isolation drill.
 */
const ML_QUADRANTS = ["TL", "TR", "BL", "BR"];
const ML_MODEL = {
  // Feature order: acc, acc-meanAcc, avgReaction/1000,
  // (avgReaction-meanReaction)/1000, attemptShare, lowSample(attempts<3)
  mean: [0.7676441035, -0.0, 0.4972947608, 0.0, 0.25, 0.0045416667],
  std: [0.1918529059, 0.1612640793, 0.1025158664, 0.0686668283, 0.0724205364, 0.0672386788],
  weights: [-0.6517346286, -0.7753566879, 0.6951309629, 1.0377929883, 0.0058908467, -0.0328109695],
  heldOutAccuracy: 0.8195,
  baselineAccuracy: 0.681,
  trainingRounds: 6000,
  heldOutRounds: 2000,
};

const mlFinite = (v) => typeof v === "number" && Number.isFinite(v);

/* stats: summarize() output from logic.js (uses stats.byQuadrant).
   Returns null when there is too little data to predict honestly
   (<10 attempts), else {quadrant, confidence, probabilities, drill}. */
function predictWeakQuadrant(stats) {
  if (!stats || !mlFinite(stats.attempts) || stats.attempts < 10) return null;
  const byQ = stats.byQuadrant || {};
  const rows = ML_QUADRANTS.map((q) => {
    const v = byQ[q] || {};
    const attempts = mlFinite(v.attempts) ? Math.max(0, v.attempts) : 0;
    return {
      quadrant: q,
      attempts,
      // Defaults match training: no attempts -> acc 0.5, no hits -> 550ms.
      acc: mlFinite(v.accuracy) ? Math.min(1, Math.max(0, v.accuracy)) : 0.5,
      avgReactionMs: mlFinite(v.avgReactionMs) && v.avgReactionMs >= 0
        ? v.avgReactionMs : 550,
    };
  });
  const totalAttempts = rows.reduce((a, r) => a + r.attempts, 0);
  if (totalAttempts < 10) return null;
  const meanAcc = rows.reduce((a, r) => a + r.acc, 0) / 4;
  const meanReact = rows.reduce((a, r) => a + r.avgReactionMs, 0) / 4;

  const scores = rows.map((r) => {
    const f = [
      r.acc,
      r.acc - meanAcc,
      r.avgReactionMs / 1000,
      (r.avgReactionMs - meanReact) / 1000,
      r.attempts / totalAttempts,
      r.attempts < 3 ? 1 : 0,
    ];
    return f.reduce((a, v, i) =>
      a + ML_MODEL.weights[i] * ((v - ML_MODEL.mean[i]) / ML_MODEL.std[i]), 0);
  });
  const max = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - max));
  const denom = exps.reduce((a, v) => a + v, 0);
  const probabilities = {};
  ML_QUADRANTS.forEach((q, i) => { probabilities[q] = exps[i] / denom; });
  const best = ML_QUADRANTS.reduce((a, q) =>
    probabilities[q] > probabilities[a] ? q : a, ML_QUADRANTS[0]);
  return {
    quadrant: best,
    confidence: probabilities[best],
    probabilities,
    drill: { mode: "quadrant", quadrant: best, seconds: 30, targetSize: 64,
             goal: `Isolate ${best} until it stops being your predicted weak side` },
    model: "logistic-regression (on-device, simulated-player training)",
  };
}

const mlApi = { ML_QUADRANTS, ML_MODEL, predictWeakQuadrant };
if (typeof module !== "undefined" && module.exports) module.exports = mlApi;
if (typeof window !== "undefined") window.AimCoachML = mlApi;
