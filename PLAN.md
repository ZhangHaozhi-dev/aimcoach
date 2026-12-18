# Cloud9 x JetBrains: Sky's The Limit 选题方案

> Internal planning notes (Chinese); not part of the submission.
> English submission text: SUBMISSION.md.

- 奖金：$25,000 现金（3 类各 $6,000/$2,000 + Bonus $1,000，7 个现金名额，另有 GDC 票/旅行等实物）
- 截止：2027-01-13 03:00 北京时间
- 官方：https://cloud9.devpost.com/ ｜ 规则：https://cloud9.devpost.com/rules
- 题材：电竞教练工具 / 小游戏；须用 JetBrains AI 工具（AI Ultimate 等）
- 成本硬条件：官方 NO PURCHASE NECESSARY；注册送 All Products Pack +
AI Ultimate 码（2 个月）但双码 while supplies last，AI Ultimate 激活
须有 JetBrains IDE/All Products Pack 许可或 trial/EAP、学生许可无效。
尽早注册锁码；拿不到码只走免费 trial/EAP，绝不自费订阅。
- 身份门槛：获奖身份核验 + affidavit，非美可能 W-8BEN。

## 候选选题（按预期收益 / 投入 / 契合排序）

### 1.（推荐）AimCoach：反应训练小游戏 + AI 复盘教练

- 玩法：浏览器内瞄准/反应训练（目标生成、命中率、反应时曲线），
每局后 AI 教练按数据给训练建议（弱项定位、下一步练习处方），
历史曲线与段位式进步反馈。
- 为什么排第一：同时覆盖「小游戏」与「教练工具」两类题材（待核三类奖项准确类名与归属）；纯前端可跑、演示直观（评委上手 30 秒见效）；
无外部游戏数据依赖，不碰游戏厂商 API/反作弊灰区；单人 2–3 周可
打磨到提交质量；JetBrains AI 辅助开发过程可留痕展示。
- 投入：中。核心循环 2–3 天，教练建议逻辑与数据可视化 1 周，
打磨/视频/README 2–3 天。
- 风险：同类 aim trainer 不少，差异化靠教练处方与进步曲线叙事。

### 2. DraftLab：阵容/战术模拟器

- 玩法：选英雄/角色拼阵容，模拟对线与团战胜率，给出克制关系与
换人建议；可分享阵容链接。
- 评估：教练工具契合度高、演示清晰；但胜率模型无真实数据支撑易被
质疑，英雄数据维护量大，版权素材不能用。投入中高，预期收益次之。

### 3. VOD 复盘助手（比赛录像标注）

- 玩法：上传/链接比赛视频，时间轴标注关键回合，AI 生成复盘清单。
- 评估：教练价值最真实，但视频处理与 AI 分析管线重、零成本额度下
演示稳定性差，单人周期内风险最高。投入高，不推荐作主线。

## 推荐结论

**（推荐）AimCoach**：预期收益最高（双题材覆盖、演示确定性强）、
投入可控、与零成本约束天然兼容（纯前端 + 本地数据，运行时不调用
付费模型；教练建议用规则引擎 + 本地统计，JetBrains AI 只用于开发期）。

## 提交要求核对清单

2026-12-18 已核官方规则页原文 https://cloud9.devpost.com/rules ：

- [x] Devpost 已 Join；All Products Pack + AI Ultimate 双码未到账
（while supplies last；AI Ultimate 须 IDE/All Products Pack 许可或
trial/EAP 激活，学生许可无效）。拿不到码走免费 trial/EAP，绝不自费。
- [x] 截止 2027-01-12 11:00 PT = 2027-01-13 03:00 北京时间；
评审 01-27–02-03 PT，获奖约 02-08 公布；预留至少 1 天缓冲
- [x] 三类：Category 1 (VAL/GC) / Category 2 (LoL) /
Category 3 (Event Mini Game)（本作，Rider recommended，booth 可玩）；
每类 Best $6,000 + Runner-up $2,000，另 Bonus Best AI-Powered
Workflow Story $1,000；评审五项等权，Stage One 先验 JetBrains
工具真实使用
- [x] 仓库须 GitHub/GitLab/Bitbucket 公开 + 开源许可证（本仓 MIT
已公开）；鼓励提交 .idea/.junie/.air 作工具证据
- [x] 视频 <3 分钟、YouTube 公开、展示真实运行、无第三方商标/
版权音乐（段位名已避开 Riot 的 Immortal/Radiant）
- [x] 须用至少一个 JetBrains 工具（IDE/Air/Junie）；方法论
write-up 必填；提交材料须英文（或附英文翻译）
- [x] 单人可参赛；中国不在排除名单（巴西/魁北克/俄罗斯/克里米亚/
古巴/伊朗/朝鲜及 OFAC 全面制裁地排除）；成年要求（居住地法定成年）
- [x] 获奖身份核验 + affidavit，Required Forms 10 个工作日内回，
非美可能 W-8BEN，奖金 60 天内付；Best 另含 GDC 票+机酒（签证自理，
去不了只 forfeit GDC 部分）
- [ ] 提交表单字段（项目名/描述/标签/链接）——打开 Devpost 提交
入口时逐项核（需账号，浏览器任务）
- [ ] 原创性：作品须原创或赛期内显著更新；第三方素材须有授权

注：本文件为内部选题记录，随公开仓库可见；候选只有 3 个，未做
42 项硬闸第 14 项要求的 20+ 候选——如实记录，不事后补造。

## 排期（倒排）

- 12-18 起：注册锁码（浏览器任务进行中）；本地起 AimCoach 骨架
- 12 月下旬：核心玩法 + 数据记录 + 教练处方 v1
- 01-05 前：功能冻结，补 README、截图、演示视频脚本
- 01-10 前：完整自测 + 提交材料齐套；01-12 前正式提交
