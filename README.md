# 赖睿轩 · 个人网站（v8.0）

面向 **2027 届春招** 的 **«Tactile Blueprint · 30 秒零疲劳精密实证台»**：沿用 **Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass + Signal Terracotta** 的暖石出版物色系，把「30 秒看懂硬骨架，3 分钟验完真源码」做成两层密度——默认完整交互态保留可注入故障的工程实证台与 4 视窗案卷；一键 **30s 速审**（顶栏开关 / `B` / `?mode=brief`）收为 4 行决策雷达表、10s 裁决卡、Bold-First 简历骨架与精简开源页。Vue 3 + TypeScript + Vite，Markdown 与 Shiki 只在构建期处理，无后端、无 UI/CSS 框架、仅 3 个运行时依赖。

- 线上地址：https://lai-portfolio-xi.vercel.app
- 本地开发：`npm run dev`
- 构建与检查：`npx vue-tsc --noEmit`（即 `npm run typecheck`）→ `npm run build` → `npm run og` → `node release-gate-v8.mjs`（即 `npm test`）
- 计划与契约：`docs/V8_OPTIMIZATION_PLAN.md` · 架构说明：`ARCHITECTURE.md` · 设计系统：`docs/design-system.md`

> 版本状态：`package.json` 8.0.0，Phase 1/2/3 已集成，`npm test`（`release-gate-v8.mjs`）最终结果 **1218 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（2026-12-28 默认全量运行，含 typecheck + build，约 350s），证据见 `test-results/v8/report.md` 与 29 张截图 + 2 份打印 PDF；v7 基线为 **818 PASS / 0 FAIL**（`test-results/v7/report.md`），`release-gate-v7.mjs` 与 `release-gate-v6.mjs` 保留作历史回归参考。当前在 `feat/v8-kinetic-dossier` 分支本地收口，未 push；交接状态见 `HANDOFF.md`。

## v8.0 看点

- **30s 面试官速审模式（EXPRESS BRIEF）**：顶栏常显精密拨动开关 `30s 速审`、全局快捷键 `B`（正文态生效，输入框/对话框内不触发）、URL `?mode=brief` 三向同步，状态写入 `localStorage('site-brief')` 与 `html[data-brief='true']`，跨路由与刷新保持；关闭时清理 URL 与存储。开启后首页画廊收为 4 行「决策雷达矩阵表」，案卷直呈裁决卡与边界，简历切 Bold-First 骨架（修饰语淡化至 0.25），开源页收为精简矩阵，关于页去掉重复正文。
- **首屏一镜定胜负**：`1280×800` 一屏框住 Hero 与完整演练台（`align-items: start`，演练台高度 ≤ 540px）；删除 4 句自动轮播导语，主标题下横排 4 枚机械故障触发键 `⚡ 造一次死锁` / `📈 抓覆盖收缩` / `🔌 拔掉大模型` / `🛡 投掷恶意包`，点击即切换对应 Lab 并自动点火运行演示。`?demo=lock|linucb|fallback|sandbox` 深链保留。
- **4 象限工程实证台瘦身**：`01` 并发锁序（1 行动态遥测带替代 4 张步骤文字卡）、`02` LinUCB（`7.1% → 8.9% → 10.0%` 调优标尺 + α/混合开关）、`03` AI 3s 熔断（脱敏切面 | 断路器闸刀双联并排）、`04` 离线沙箱（单行 4 载荷芯片 + 4 闸门灯带）；`<640px` 页签改 2×2 键帽，375px 零截断。
- **44px 单行 X-Ray 与极简 4 卡**：X-Ray 默认收为单行（6 颗高频胶囊 + `全部 12 项 ▾`），展开才出现全部 12 项证据；4 张项目卡统一「1 标题 + 1 句 ≤24 字结论 + 3 组大读数 + 1 图 + `拆解 →` / `源码 ↗` + `↻ 演练` 微章」，删除 `bento-card__points` 大段要点。
- **案卷 4 视窗工程台**：`10s 裁决卡`（`CASE 0X` + 标题 + ≤26 字副标 + 3 条 ≤20 字约束 + 主图版/胶片带）→ `01 核心难点` / `02 源码蓝图` / `03 分层架构` / `04 面试追问` 四视窗；右上角 `通览展开` 一次铺开全部 + 边界与下一步；`#challenge-N` 深链自动切回 `01` 并展开目标；打印强制全展。`CodeBlueprint` 构建期 `highlightLines` 高亮 2–3 行灵魂代码；`InterviewDrawer` 副行直接露 ≤18 字 `tldr`；`ArchitectureDiagram` 支持 `正常脉冲` / `故障注入`。默认视窗态整页高度 ≤ 1700px（1280×800）。
- **开源页因果联动**：删除重复的第 6 节 Markdown，收敛为 3 个主模块；点击 `让 REVIEW 改稿` / `让 FORMAT 改结论` / `跳 AUDIT 报完成` 时，上方 8 模式状态机自动跳到 `04 REVIEW / 06 FORMAT / 07 AUDIT`（`#workflow[data-ai-mode]` 取模式名，04/06/07 节点带 `data-ai-mode-active` 并触发赤陶脉冲）；`AUDIT` 核对表默认折叠，点 `07 AUDIT 核对表` 或注入 audit 时展开；治理矩阵每格 ≤28 字；`CorpusDiffCard` 保留 `虚构示例` 声明。
- **Bold-First 简历**：每条 Bullet ≤42 字且粗体机制锚点前置；工具栏精简为 `← 首页` / 视角胶囊 / `30s 骨架` / `复制纯文本` / `导出 PDF`，邮箱点击复制 + Toast；提示条 `后端视角 · 21 处高亮` 与 DOM mark 数一致；速审态非粗体修饰语淡化、30s 骨架生效。
- **紧凑关于与 404 终端**：关于页删 3 段复读正文，保留 4 枚胶囊 + 单行 Git Diff 时间轴（`- 瓶颈` ≤24 字 / `+ 跃迁` ≤28 字，默认展开最新 1 条）+ 1 行 3 入口联系卡（复制邮箱 / 复制 60 字自荐 / 在线简历），3 条信条 ≤34 字；404 终端新增 `tldr`（4 条硬证据）、`hire`（复制邮箱 + 60 字电梯介绍）、`brief`（开速审回首页），主按钮 `返回实证台` / `全局检索`。
- **壳层去噪与 60 字电梯介绍**：标题 `赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI`；Nav `2027 春招` + `视角：全览` 胶囊（<980px 收进 CommandBar）+ `30s 速审` 开关；BackToTop `回到顶部 · XX%`；Footer colophon `Vue 3 · TS · 3 依赖 · v8.0` 且移除重复自荐按钮；CommandBar 眉标 `COMMAND PALETTE`、新命令 `切换 30s 速审模式 (B)` 与 `复制 60 字电梯介绍`；`SELF_PROMO_TEXT` 去空白后恰 60 字（含标点），CommandBar / 关于 / 404 `hire` 共用同一来源。
- **原生触感与静音**：默认静音的 Web Audio 微音（`tick / confirm / copy / alert / relay / switch / gate-block`，0 外部资源）、物理按压、暖象牙指针高光；`prefers-reduced-motion` 下无持续动画且机制演示仍可完成；A4 打印白底黑字、全量展开、导航与按钮隐藏。

## 页面

- **首页**（`/`）：首屏双栏（1 行徽章 + 方案 A 主标题 + 4 触发键 + 3 CTA）+ 工程实证台 4 Lab + 极简 4 卡画廊 + 44px 单行 X-Ray；速审态画廊为 4 行决策雷达表。`?demo=lock|linucb|fallback|sandbox` 直达演练。
- **项目案卷**（`/projects/:slug`）：江南出行智慧服务平台（`CASE 01` · 锁序/熔断）、自适应刷题系统（`CASE 02` · 7 维 LinUCB）、两地 Love 微信小程序（`CASE 03` · 云函数与 AI 护栏）、通用离线刷题系统（`CASE 04` · 4 层沙箱）；裁决卡 + 4 视窗 + 通览/深链/打印。
- **开源与 AI 护栏**（`/ai-engineering`）：两个 Agent Skill 凭证卡、8 模式状态机 × 越界注入器联动、AUDIT 折叠核对表、语料 Diff 卡、治理矩阵。
- **在线简历**（`/resume`）：支持 `?lens=all|backend|ai`（别名 `full` 归一为 `all`），Bold-First Bullet、视角高亮、`30s 骨架`、复制纯文本、导出 A4 PDF。
- **关于**（`/about`）：4 胶囊 + 单行 Diff 时间轴 + 3 条信条 + 1 行联系卡（复制 60 字电梯介绍）。
- **404**（`/:pathMatch(.*)*`）：可输入诊断终端 `tldr / hire / brief / help / ls / open / demo / clear` + 快捷芯片 + 关键词匹配推荐。
- 旧路由兼容：`/ai-practice` → `/ai-engineering`、`/skills` → `/#stack`、`/interview` → `/#projects`、`/projects/exam-system` → `/projects/interactive-quiz-system`。

## 验收

`npm test` 运行 `release-gate-v8.mjs`：在 v7 门禁骨架上重写/新增 v8 断言——运行时依赖与锁文件、零 CDN、零禁词与旧文案残留、构建与首页入口 gzip ≤60 KB、9 路由 × 4 视口（375/768/1280/1440）矩阵、速审模式全站同步、首页一镜/4 触发键/Lab 遥测/X-Ray/雷达表、4 篇案卷的裁决卡/4 视窗/深链/打印/灯箱、简历 Bold-First 与 30s 骨架、开源页联动与字数预算、关于页 Diff 与 60 字电梯、404 终端三命令、深浅色截图与 WCAG AA 对比抽样、控制台零报错。最终结果：**1218 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（2026-12-28，约 350s；入口 `dist/assets/index-*.js` raw 161,869 B / gzip 60,165 B = 58.75 KiB，口径 `gzip 后字节 / 1024`，沿用 v7 `checkEntryBundle`；文件名含内容哈希，以报告为准），报告为 `test-results/v8/report.md`，29 张截图与 2 份 A4 打印 PDF 在 `test-results/v8/`。v7 的历史基线是 `test-results/v7/report.md`（818 PASS / 0 FAIL）；`release-gate-v7.mjs` 与 `release-gate-v6.mjs` 保留作历史回归参考，不得修改。

> 构建与门禁需要运行环境允许 esbuild 启动子进程和 Chromium 启动；受限沙箱若报 `spawn EPERM`，请使用完整权限的终端执行。

## 四阶段实施与验证

| 阶段 | 范围 | 验证方式 |
|---|---|---|
| Phase 0 | 锁定 v7 恢复点（tag `v7.0-backup`）并从 v7 基线切出 `feat/v8-kinetic-dossier` 分支，不在 `master` 上施工 | 分支与标签检查（lead 执行） |
| Phase 1 | `useBriefMode` 单例与 `site-brief`/`?mode=brief`/`B` 同步、去噪壳层（Nav / CommandBar / Footer / BackToTop / Skip Link / 标题与 Meta）、60 字电梯介绍、速审令牌与打印基线 | `npm run typecheck`、`npm run build`；本地原子提交 `edb949a`（hash 见 `HANDOFF.md`） |
| Phase 2 | 首屏一镜 + 4 触发键、4 Lab 瘦身、44px X-Ray、极简 4 卡、速审雷达表、移动端 2×2 键帽 | 类型检查、构建、v8 门禁首页与响应式段；本地原子提交 `8105ff0` |
| Phase 3 | 案卷 4 视窗/裁决卡/高亮/追问 tldr/通览/深链/打印、开源页联动与折叠、Bold-First 简历、关于页 Diff 与 404 终端、v8 门禁/OG/文档收口 | `npm run typecheck` → `npm run build` → `npm run og` → `node release-gate-v8.mjs`；收口提交为 `release(v8.0.0)`（hash 见 `git log`） |
| 收口 | 全量门禁 0 FAIL / 0 BLOCKED，回填文档与报告，本地提交不 push | 见 `HANDOFF.md` §4 |

## 目录速览

- `src/composables/`：`useBriefMode`、`useRoleLens`、`useViewTransition`、`useSound`、`useScrollChoreography`、`usePointerCraft`、`useCommandBar`、`useTheme`
- `src/components/home/`：`EngineeringWorkbench`、`workbench/{LockOrderLab,LinucbLab,CircuitBreakerLab,OfflineSandboxLab}`、`ProjectGallery`、`TechXRay`
- `src/components/project/`：`ChallengeAccordion`、`ArchitectureDiagram`、`ProjectCover`、`MarkdownContent`、`CodeBlueprint`、`InterviewDrawer`
- `src/components/ai/`：`GuardrailTester`、`CorpusDiffCard`
- `src/components/common/`：`NavBar`、`CommandBar`、`BackToTop`、`Footer`、`SlidingPill`、`SoundToggle`、`ThemeToggle`、`LogoMark`
- `src/pages/`：`Home`、`ProjectDetail`、`Resume`、`AiEngineering`、`About`、`NotFound`
- `src/data/`：`command-index`、`tech-evidence`、`architecture/index`、`ai-workflow`、`ai-governance`、`about-timeline`、`self-promo`
- `src/content/`：项目 / 简历 / 开源 / 关于 Markdown 唯一内容源
- `release-gate-v8.mjs`：v8 发布门禁；`release-gate-v7.mjs` / `release-gate-v6.mjs` 保留作历史回归参考

## 边界与诚实声明

- 演练台、X-Ray、架构故障注入均为**纯前端实时演示**；数值与链路来自仓库真实离线仿真与实现，不是在线后端请求。`04 离线沙箱` 用前端闸门模拟四层校验，不真正解压用户文件。
- 关于页时间轴的 6 位 commit 哈希是模拟短哈希风格的可视化标识，不代表真实 git 提交。
- 项目详情中的历史数字与验证结论以对应 Markdown 中的口径与边界为准；未验证的结论不写成已证明。
- 30s 速审只改变信息密度与可见范围，不隐藏任何事实；关闭即恢复完整案卷。
- 运行时依赖严格为 `vue` / `vue-router` / `lucide-vue-next`，不引入 UI/CSS 框架、状态库、动画库或运行时 Markdown/Shiki。
