# AimCoach 🎯

A 30-second browser aim trainer with an on-device coach that reads your
session data — weak/slow quadrant, accuracy vs speed, late-round
fatigue fade, systematic aim bias, tempo consistency,
session-over-session trend — ranks the diagnoses by severity with the
evidence behind each, and prescribes the next drill in one click.

Built for **Cloud9 x JetBrains: Sky's The Limit** (Category 3 —
Event Mini Game), deadline January 12, 2027, 11:00 am Pacific Time
(2027-01-13 03:00 Beijing time), per the official rules:
https://cloud9.devpost.com/rules
Live demo: https://zhanghaozhi-dev.github.io/aimcoach/
(demo mode: https://zhanghaozhi-dev.github.io/aimcoach/?demo=1)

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

- 4 difficulties (Chill 72px → Elite 36px); targets **expire** if
  you're slow, so reaction time is honest. Misses and expiries count.
- Live HUD: accuracy, median reaction, streak, score, rank
  (Silver → Grandmaster), personal best. Space starts, Esc pauses
  (auto-pauses when the tab hides). Sound via WebAudio, mutable.
- After each round: severity-ranked coach cards with evidence and a
  one-click prescribed drill (quadrant isolation / precision / speed /
  anti-fatigue) with a concrete goal, a quadrant heatmap, a
  median-reaction trend chart, and one-click "Copy full result".
- History (last 50 sessions) stays in `localStorage`; nothing leaves
  the browser.

## Test

```bash
npm test   # node --test tests/logic.test.js tests/coach.test.js tests/boundary.test.js
```

23 tests over the pure core, including demo determinism (same seed →
identical round), demo geometry honesty (scripted hits/misses match
the real hit test), every coach rule, and boundary cases (NaN/bad
inputs, accuracy-only fatigue, tiny-arena quadrant placement).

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
  private, offline. JetBrains tools are for development time only
  (see Tooling), never at runtime.

## Tooling (JetBrains)

- Status (honest, pre-submission): registered for the hackathon; the
  All Products Pack + AI Ultimate codes have not arrived yet. Once
  they land, the project will be opened and worked on in a JetBrains
  IDE (with AI Assistant / Junie), the real `.idea/` / `.junie/`
  folders committed as supporting evidence (the rules encourage
  this), and this section updated with the IDE name/version and what
  the AI tools actually did. Until then, no JetBrains usage is
  claimed.

## Roadmap to submission

- [x] Core game: difficulties, expiry, streak/score/rank, pause, sound
- [x] Coach v2: quadrant, fatigue, bias, consistency, trend + drills
- [x] Demo mode (`?demo=1`), Devpost draft (`SUBMISSION.md`),
      video script (`DEMO_SCRIPT.md`)
- [x] Public repo (MIT) + deployed static demo on GitHub Pages
- [ ] Redeem All Products Pack + AI Ultimate codes when the email
      lands; use JetBrains tools and record evidence (Stage One
      pass/fail requires genuine JetBrains tool use)
- [ ] Record demo video <3 min (YouTube, public), screenshots,
      Devpost submission
