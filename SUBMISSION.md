# Devpost 提交文案草稿 — AimCoach

> 状态：草稿，**未提交**。提交前字段须逐项核对；
> JetBrains 双码已兑换、IDE 已实际使用留证；AI Ultimate/Junie 未用，勿写成已完成。
> 赛道：**Category 3 (Event Mini Game)**（2026-12-18 已核官方规则页
> 原文 https://cloud9.devpost.com/rules ）。截止：2027-01-12 11:00
> Pacific Time = 2027-01-13 03:00 北京时间，预留至少 1 天缓冲。
> Internal working draft (Chinese notes); the paste-ready Devpost
> text below is in English, per the rules' language requirement.

## Project name

AimCoach

## Tagline

A 30-second aim trainer whose on-device coach finds your weak quadrant,
fatigue fade and aim bias — then prescribes your next drill.

## Category

Category 3 (Event Mini Game)

## About the project（Devpost 正文，可直接粘贴）

### Inspiration

Every FPS player knows the feeling: "my aim is just off today." Aim
trainers give you a score, but a score doesn't tell you *what to fix*.
Real coaches watch *where* you miss, *when* you fade, and *how* your
flicks drift — then prescribe one specific drill. AimCoach puts that
loop in the browser: play 30 seconds, get a diagnosis with evidence,
start the prescribed drill in one click.

### What it does

- **30-second rounds** at four difficulties (Chill → Elite). Targets
  expire if you're slow, so reaction time is honest — no camping.
- **Live HUD**: accuracy, median reaction, streak, score and an
  esports-style rank (Silver → Grandmaster).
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
On top of the rules sits a small **on-device ML model**
(`src/ml-coach.js`): a multinomial logistic regression that predicts
your latent weak quadrant from per-quadrant accuracy and reaction
time, with model confidence, and prescribes the isolation drill. It
was trained offline at zero cost on 6,000 simulated player rounds
(disclosed: simulated, not real-user data); on 2,000 held-out
simulated rounds it recovers the latent weak quadrant 82.0% of the
time vs 68.1% for the lowest-observed-accuracy rule and 25% chance.
Inference is pure JS in the browser.

Tooling: JetBrains tool use during the hackathon window — the project
was opened and indexed in IntelliJ IDEA 2025.3 (build IU-253.28294.334,
free tier; All Products Pack + AI Ultimate codes redeemed 2026-12-19,
valid to 2027-02-18), the IDE generated `.idea/` project files, and
IntelliJ's headless code inspection (`idea.sh inspect`) was run over
the codebase. Evidence screenshot: `jetbrains-evidence.jpg` in the
repo. The deterministic
core/test split is what made AI-assisted development safe here: every
suggested change had to keep the test suite green.

### Methodology

The category problem is a booth/event mini-game that a passer-by can
play in 30 seconds and walk away with something. Our approach: make
the score the least interesting output. Every shot is recorded with
quadrant, reaction time and click offset; targets expire so reaction
time cannot be gamed by camping; after the round a deterministic
on-device coach turns that data into severity-ranked diagnoses, each
with its evidence and a one-click drill that trains exactly the
diagnosed weakness. The demo mode replays a scripted player through
the identical shot pipeline, so judges see the coach find a planted
bottom-left weakness and late-round fade without needing a mouse.
Zero dependencies and offline operation keep it booth-proof: any
laptop or tablet with a browser can run it, no account, no network,
no per-play cost.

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
- 29 unit tests over the core (23 original + 6 ML-coach), including demo determinism,
  geometry honesty (every scripted hit/miss matches the hit test),
  and boundary cases (bad inputs cannot poison the stats).

### What we learned

Deterministic, evidence-backed rules beat a black-box score: every
coach claim had to show its numbers, which forced clean thresholds.
Splitting a pure tested core from the DOM layer made the demo mode
honest — the scripted player replays through the real pipeline.

### What's next for AimCoach

- Moving-target and tracking drills (the coach already knows which
  quadrant to put them in).
- Per-drill goal tracking: did the prescription actually fix the
  weakness next session?
- Optional shareable result card image.

## Built with（标签）

javascript, html5, css3, canvas, webaudio, node-test, intellij-idea

## Try it out

- Live demo: https://zhanghaozhi-dev.github.io/aimcoach/
- Demo mode: https://zhanghaozhi-dev.github.io/aimcoach/?demo=1
- Source: https://github.com/ZhangHaozhi-dev/aimcoach
- Run locally: open `index.html`, or `python3 -m http.server 8000`;
  tests: `npm test`.

## 提交前核对清单

- [x] 官方规则页核对（2026-12-18）：Category 3 (Event Mini Game)；
      视频 <3 分钟、YouTube 公开；仓库公开+开源许可证（MIT 已有，
      GitHub About 显示 MIT）；鼓励提交 .idea/.junie/.air 作证据；
      单人可参赛（成年、非制裁地区）；Stage One pass/fail 查
      JetBrains 工具真实使用；五项等权评分；截止后不可改提交；
      获奖 affidavit + 非美 W-8BEN、10 个工作日内回表
- [x] 双码到账并兑换（2026-12-19，有效期至 2027-02-18）→
      IntelliJ IDEA 2025.3 打开/索引项目、生成 .idea、跑 headless
      inspection、截图 jetbrains-evidence.jpg，字段已回填
- [ ] AI Ultimate / Junie 实际使用：需 Ethan 在 IDE 登录 JetBrains
      账号激活后用一次并留证（本地免费档未登录，未冒充已用）
- [ ] 演示视频 <3 分钟上传 YouTube 公开（脚本见 DEMO_SCRIPT.md），
      链接填入；无第三方商标/版权音乐
- [x] 截图 3–5 张：对局中 HUD、教练复盘卡、象限热力图、进度曲线、
      demo 模式横幅（2026-12-19 已备 5 张 1600x1000 于 screenshots/，
      程序化渲染非浏览器截屏、数据为 simulateDemo(16,30) 真实值，
      见 evidence/screenshots-20261219.md；已上传 Devpost 图库并回读（evidence/gallery-uploaded-20261219.md））
- [x] 部署链接与 `?demo=1` 链接实测可打开（2026-12-18 文本抓取
      核验；提交前再无痕窗口复核）
- [ ] Ethan 本人确认后才提交；涉及身份核验/affidavit 提前备证件
