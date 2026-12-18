# Devpost 提交文案草稿 — AimCoach

> 状态：草稿，**未提交**。带 `[TODO]` 的字段提交前必须补齐/核对；
> JetBrains 双码到账并实际使用前，不得把工具使用写成已完成事实。
> 赛道：**Category 3**（activity mini-game，以官方规则页类名为准，
> 提交前再核对一次）。截止：2027-01-13 03:00 北京时间（以官方为准，
> 预留至少 1 天缓冲）。

## Project name

AimCoach

## Tagline

A 30-second aim trainer whose on-device coach finds your weak quadrant,
fatigue fade and aim bias — then prescribes your next drill.

## Category

Category 3 — activity mini-game `[TODO: 提交前核对官方类名原文]`

## About the project（Devpost 正文，可直接粘贴）

### Inspiration

Every FPS player knows the feeling: "my aim is just off today." Aim
trainers give you a score, but a score doesn't tell you *what to fix*.
Real coaches watch *where* you miss, *when* you fade, and *how* your
flicks drift — then prescribe one specific drill. AimCoach puts that
loop in the browser: play 30 seconds, get a diagnosis with evidence,
start the prescribed drill in one click.

### What it does

- **30-second rounds** at four difficulties (Chill → Radiant). Targets
  expire if you're slow, so reaction time is honest — no camping.
- **Live HUD**: accuracy, median reaction, streak, score and an
  esports-style rank (Silver → Radiant).
- **Coach review after every round**, ranked by severity, each finding
  backed by the numbers behind it:
  - weak or slow quadrant (e.g. "bottom-left flicks land at 40% vs 80%
    overall"),
  - accuracy-vs-speed bottleneck, with your average miss distance,
  - late-round fatigue fade (first-half vs second-half median),
  - systematic aim bias (mean click offset, e.g. "12px right of
    centre — a habit, not randomness"),
  - tempo consistency (reaction σ and p90),
  - session-over-session trend (least-squares slope of median
    reaction across your last 8 sessions).
- **One-click prescribed drills**: quadrant isolation, precision,
  speed, or shorter anti-fatigue sets — each with a concrete goal
  ("Beat 60% accuracy in BL").
- **Quadrant heatmap + progress chart**, local history, and a
  one-click "Copy full result" for sharing.
- **Demo mode** (`?demo=1`): a scripted player with a planted
  bottom-left weakness plays a full round through the real game
  pipeline, so anyone can see the coach work in 30 seconds without
  touching the mouse. Demo rounds never pollute your history.

### How we built it

Method: pure front-end, zero build step, zero dependencies, zero
runtime cost. The app is split into a pure, unit-tested core
(`src/logic.js`: session statistics, rank ladder, target placement,
the coach rule engine, and the deterministic demo simulation) and a
thin DOM layer (`src/app.js`: rounds, HUD, heatmap, chart, sound via
WebAudio — no audio assets). The same logic file runs in the browser
and under `node --test`, so every coach rule is verified by tests,
including that the demo round is bit-for-bit deterministic (seeded
PRNG) and that its planted weakness is what the coach reports.

The coach is deliberately an **on-device rule engine**, not a paid
model call: it exposes the same diagnosis + prescription interface an
LLM coach would, but it is deterministic, explainable (every claim
shows its evidence), private (history never leaves the browser), and
free forever — it works fully offline with no account and no API key.

Tooling: developed with JetBrains tools during the hackathon window —
`[TODO: 双码到账兑换后补：具体 IDE 名称/版本、AI Assistant / Junie
的实际使用方式（生成/重构/测试哪些部分）、截图或日志证据链接；
.idea/ 是否随仓库提交按官方证明方式核对后再定]`. The deterministic
core/test split is what made AI-assisted development safe here: every
suggested change had to keep the test suite green.

### Challenges we ran into

- Making reaction time *honest*: without target expiry, players camp;
  with it, expiry must count as a miss but not as a click offset, or
  the aim-bias statistic gets poisoned.
- Coach advice that isn't generic: each rule needed a threshold, an
  evidence string, and a drill that actually trains the diagnosed
  weakness — plus severity ranking so the player fixes one thing at a
  time.
- A demo that proves the coach works: the scripted player replays
  through the real shot pipeline (same hit test, same stats), so the
  review on screen is computed, not canned.

### Accomplishments that we're proud of

- A coach that finds a real, specific weakness from 30 seconds of
  play — and shows its work.
- Zero-cost by construction: no server, no account, no paid API,
  works offline from a single folder.
- 17 unit tests over the core, including demo determinism and
  geometry honesty (every scripted hit/miss matches the hit test).

### What we learned

`[TODO: 提交前按实际开发过程补 2–3 句真实体会，勿编造]`

### What's next for AimCoach

- Moving-target and tracking drills (the coach already knows which
  quadrant to put them in).
- Per-drill goal tracking: did the prescription actually fix the
  weakness next session?
- Optional shareable result card image.

## Built with（标签）

javascript, html5, css3, canvas, webaudio, node-test
`[TODO: 补 JetBrains IDE / AI Assistant / Junie 标签（实际使用后）]`

## Try it out

- Live demo: `[TODO: 部署链接（GitHub Pages 等免费静态托管）]`
- Demo mode: `[TODO: 同上链接 + ?demo=1]`
- Source: `[TODO: 公开仓库链接（建仓需 Ethan 批准后）]`
- Run locally: open `index.html`, or `python3 -m http.server 8000`;
  tests: `npm test`.

## 提交前核对清单

- [ ] 官方规则页核对：Category 3 类名原文、视频时长/形式、仓库
      公开与许可证要求、JetBrains 工具使用证明方式、团队/单人资格
- [ ] 双码到账 → 兑换 → 实际使用 JetBrains AI 工具并留证（截图/
      日志），回填上文 `[TODO]`，删除未发生的表述
- [ ] 演示视频 ≤3 分钟上传（脚本见 DEMO_SCRIPT.md），链接填入
- [ ] 截图 3–5 张：对局中 HUD、教练复盘卡、象限热力图、进度曲线、
      demo 模式横幅
- [ ] 部署链接与 `?demo=1` 链接实测可打开（无痕窗口）
- [ ] Ethan 本人确认后才提交；涉及身份核验/affidavit 提前备证件
