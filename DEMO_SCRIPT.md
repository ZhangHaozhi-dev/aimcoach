# AimCoach 演示视频脚本（≤3 分钟）

录制方式：打开 `index.html?demo=1`，脚本化选手自动打完整局并生成
教练复盘，全程不用碰鼠标，结果每次完全一致（种子 16）。旁白英文
（评委向），括号内为中文操作提示。真实时间轴：页面打开约 0.6 秒后
自动倒计时（DEMO/3/2/1 约 1.7 秒），对局 30 秒，约 0:33 出复盘。
目标总时长约 1:50，距官方 <3 分钟上限留足余量（评委不必看满
3 分钟，短而完整更好）。Internal recording notes in Chinese;
narration below is the English track for judges.

## 录制前准备（不录）

- [ ] 先随便点一下页面任意处再刷新到 `?demo=1`（浏览器自动播放
      策略下，未交互页面可能没声音；点过一次后命中音效正常）
- [ ] 窗口拉满、关通知、浏览器缩放 100%；确认 demo 横幅可见
- [ ] 彩排可用 `?demo=1&speed=2` 快速过一遍流程（正式录制用
      `speed=1`，否则反应时数字会被加速、与旁白对不上）
- [ ] 预期结果（种子 16，实测）：35 次出手、28 命中、80% 命中率、
      中位反应约 540ms、左下象限 4/10（40%）、教练两条诊断：
      「Weak side: bottom-left」+「You fade late in the round」

## 分镜与旁白

### 0:00–0:10 开场 + 倒计时（demo 横幅在画面中）

> "This is AimCoach — a 30-second aim trainer with a coach built in.
> Most trainers give you a score. AimCoach tells you what to fix.
> Watch this demo player: the coach has 30 seconds to find the
> weakness."

（提示：旁白压着倒计时说；说到 "Watch" 时第一颗靶子正好出现。）

### 0:10–0:22 对局前半（自动进行，镜头不动）

> "Targets expire if you're slow, so reaction time stays honest.
> Notice the bottom-left corner — shots there keep missing."

（提示：左下失误是脚本植入的，旁白点出来，评委才会留意。不要
移动鼠标，黄色光圈是 demo 选手的准星。）

### 0:22–0:33 对局后半

> "Second half: reactions are creeping up. A score wouldn't show
> that. The coach will."

### 0:33–0:40 结束 → 教练复盘自动出现

> "Round over. Here's the review — ranked by severity, every claim
> backed by its evidence."

（提示：复盘区自动滚动进入画面；停顿一秒让评委看清
Score / 80% / Median / Rank 汇总行。）

### 0:40–1:10 讲两条诊断（鼠标依次指向两张卡片）

> "Diagnosis one: bottom-left flicks land at 40 percent, versus 80
> overall — four of ten. That's the blind spot. Diagnosis two: the
> second-half median slipped from 516 to 599 milliseconds. Fatigue.
> And each diagnosis comes with a prescription — one click starts a
> bottom-left isolation drill with a concrete goal: beat 60 percent
> in that quadrant."

（提示：鼠标只指不点；点下去会真的开新局。数字与种子 16 实测
一致，中位反应屏幕上可能差 1–2ms，属计时抖动，不用念太细。）

### 1:10–1:35 热力图与曲线（缓慢下滚）

> "The quadrant heatmap shows the same story at a glance — one red
> corner. History and the progress trend live in your browser.
> The coach is an on-device rule engine: deterministic, explainable,
> no account, no paid API — it works fully offline."

### 1:35–1:50 收尾（一键复制 + 回到顶部）

> "One click copies the full result to share. AimCoach: play 30
> seconds, know exactly what to train next. Thanks for watching."

（提示：点一下「Copy full result」展示 Copied ✓，然后滚回顶部
停在标题画面结束。）

## 备选方案

- **真人演示版**：不用 `?demo=1`，自己打一局 Standard。风险：
  发挥不稳定，教练可能只给出 "Balanced session"。推荐仍用 demo
  模式录制，真人版只作备份素材。
- **超时**：先砍 1:10–1:35 的曲线段，保住诊断段——那是卖点。
      录完实测总时长必须 <3:00，YouTube 公开上传。
- **没声音**：不影响叙事，旁白覆盖即可；或录前按准备清单先点
  一下页面。
