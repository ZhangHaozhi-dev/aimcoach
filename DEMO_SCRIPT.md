# AimCoach 演示视频脚本（≤3 分钟）

录制方式：打开 `index.html?demo=1`，脚本化选手自动打完整局并生成
教练复盘，全程不用碰鼠标，结果每次完全一致（种子 16）。旁白英文
（评委向），括号内为中文操作提示。目标时长 2:40 左右，留 20 秒余量。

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

### 0:00–0:15 开场（页面静止，demo 横幅在画面中）

> "This is AimCoach — a 30-second aim trainer with a coach built in.
> Most trainers give you a score. AimCoach tells you what to fix.
> Watch: this demo player has a weakness, and the coach has 30
> seconds to find it."

（提示：页面打开后约 0.6 秒自动开始倒计时，旁白压着倒计时说即可；
说到 "Watch" 时第一颗靶子正好出现。）

### 0:15–0:50 对局前半（自动进行，镜头不动）

> "Targets expire if you're slow, so reaction time stays honest.
> The HUD tracks accuracy, median reaction, streak and score live.
> Notice the bottom-left corner — shots there keep missing."

（提示：左下失误是脚本植入的，旁白点出来，评委才会留意。不要
移动鼠标，黄色光圈是 demo 选手的准星。）

### 0:50–1:15 对局后半

> "Second half now. The player is fading a little — reactions are
> creeping up. A score wouldn't show that. The coach will."

### 1:15–1:25 结束 → 教练复盘自动出现

> "Round over. Here's the review — ranked by severity, every claim
> backed by its evidence."

（提示：复盘区自动滚动进入画面；停顿一秒让评委看清
Score / 80% / Median / Rank 汇总行。）

### 1:25–2:00 讲两条诊断（鼠标依次指向两张卡片）

> "Diagnosis one: bottom-left flicks land at 40 percent, versus 80
> overall — four of ten. That's the blind spot. Diagnosis two: the
> second-half median slipped from 516 to 599 milliseconds. Fatigue.
> And each diagnosis comes with a prescription — one click starts a
> bottom-left isolation drill with a concrete goal: beat 60 percent
> in that quadrant."

（提示：鼠标只指不点；点下去会真的开新局。数字与种子 16 实测
一致，中位反应屏幕上可能差 1–2ms，属计时抖动，不用念太细。）

### 2:00–2:25 热力图与曲线（缓慢下滚）

> "The quadrant heatmap shows the same story at a glance — one red
> corner. History and the progress trend live in your browser.
> The coach is an on-device rule engine: deterministic, explainable,
> no account, no paid API — it works fully offline."

### 2:25–2:40 收尾（一键复制 + 回到顶部）

> "One click copies the full result to share. AimCoach: play 30
> seconds, know exactly what to train next. Thanks for watching."

（提示：点一下「Copy full result」展示 Copied ✓，然后滚回顶部
停在标题画面结束。）

## 备选方案

- **真人演示版**：不用 `?demo=1`，自己打一局 Standard。风险：
  发挥不稳定，教练可能只给出 "Balanced session"。推荐仍用 demo
  模式录制，真人版只作备份素材。
- **超时**：先砍 2:00–2:25 的曲线段，保住诊断段——那是卖点。
- **没声音**：不影响叙事，旁白覆盖即可；或录前按准备清单先点
  一下页面。
