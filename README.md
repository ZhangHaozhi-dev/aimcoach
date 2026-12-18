# AimCoach 🎯

A 30-second browser aim trainer with an on-device coach that reads your
session data — weak/slow quadrant, accuracy vs speed, late-round
fatigue fade, systematic aim bias, tempo consistency,
session-over-session trend — ranks the diagnoses by severity with the
evidence behind each, and prescribes the next drill in one click.

Built for **Cloud9 x JetBrains: Sky's The Limit** (Category 3 —
activity mini-game), deadline 2027-01-13 03:00 Beijing time
(verify against the official rules page before submitting).

## Run

No build step, no dependencies, no account, no paid API — works
offline:

```bash
xdg-open index.html                 # just open it
python3 -m http.server 8000         # or serve: http://localhost:8000
```

**Demo mode:** open `index.html?demo=1` and a scripted player (planted
bottom-left weakness + late fade, deterministic seed) plays a full
round through the real game pipeline into the coach review — made for
recording the submission video. `?demo=1&speed=2` rehearses faster;
`&seed=N` changes the scripted player. Demo rounds are never saved to
history. See `DEMO_SCRIPT.md` for the ≤3-minute video script and
`SUBMISSION.md` for the Devpost draft.

## Play

- 4 difficulties (Chill 72px → Radiant 36px); targets **expire** if
  you're slow, so reaction time is honest. Misses and expiries count.
- Live HUD: accuracy, median reaction, streak, score, rank
  (Silver → Radiant), personal best. Space starts, Esc pauses
  (auto-pauses when the tab hides). Sound via WebAudio, mutable.
- After each round: severity-ranked coach cards with evidence and a
  one-click prescribed drill (quadrant isolation / precision / speed /
  anti-fatigue) with a concrete goal, a quadrant heatmap, a
  median-reaction trend chart, and one-click "Copy full result".
- History (last 50 sessions) stays in `localStorage`; nothing leaves
  the browser.

## Test

```bash
npm test   # node --test tests/logic.test.js tests/coach.test.js
```

17 tests over the pure core, including demo determinism (same seed →
identical round), demo geometry honesty (scripted hits/misses match
the real hit test), and every coach rule.

## How it works

- `src/logic.js` — pure, testable core: session stats (accuracy,
  median/p90 reaction, streaks, score, per-quadrant breakdown,
  first/second-half fatigue, mean click-offset bias), rank ladder,
  trend slope, target placement, the coach rule engine
  (`coachAdvice`), and the seeded demo simulation (`simulateDemo`).
  Runs identically in browser and Node.
- `src/app.js` — thin DOM layer: countdown, rounds, expiry, pause,
  HUD, heatmap, chart, local history, demo replay. Humans and the
  demo bot share one shot pipeline, so the demo review is computed,
  not canned.
- Coach design: the advice interface mirrors what an LLM coach would
  return (diagnosis + evidence + drill prescription), but runs as a
  deterministic local rule engine — zero runtime cost, explainable,
  private, offline. JetBrains AI tools are used at development time
  (see Tooling), not at runtime.

## Tooling (JetBrains)

- Developed with a JetBrains IDE + AI Assistant / Junie during the
  hackathon window. （双码到账兑换后补具体 IDE 版本、AI 实际使用
  记录与截图，提交前按官方证明方式核对；未实际使用前不写成事实。）

## Roadmap to submission

- [x] Core game: difficulties, expiry, streak/score/rank, pause, sound
- [x] Coach v2: quadrant, fatigue, bias, consistency, trend + drills
- [x] Demo mode (`?demo=1`), Devpost draft (`SUBMISSION.md`),
      video script (`DEMO_SCRIPT.md`)
- [ ] Redeem All Products Pack + AI Ultimate codes when the email
      lands; use JetBrains AI tools and record evidence
- [ ] Record demo video ≤3 min, screenshots, deploy static page,
      public repo (needs Ethan's go-ahead), Devpost submission
