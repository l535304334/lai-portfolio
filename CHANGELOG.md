# Changelog

## [8.0.0] - 2026-12-28

### 「Tactile Blueprint · 30 秒零疲劳精密实证台」（4 阶段实施）

> 3 项运行时依赖不变：`vue` / `vue-router` / `lucide-vue-next`；首页入口主包 gzip ≤ 60 KB。

#### Phase 0 · 恢复点与开发分支（基线提交 `b49a626`）

- 在 `b49a626` 打恢复点 `tag v7.0-backup`，新建分支 `feat/v8-kinetic-dossier`；`release-gate-v6.mjs` / `release-gate-v7.mjs` 保留为历史基线，不做修改。

#### Phase 1 · 30s 速审内核 × 去噪壳层 × 令牌精修（提交 `edb949a`）

- **30s 速审模式（`useBriefMode`）**：新增 `src/composables/useBriefMode.ts` 单例——`localStorage['site-brief']`（`'1'`/`'0'`，默认关闭）、URL `?mode=brief` / `?mode=full` 双向同步（`history.replaceState` 保留其余 query 与 hash）、`html[data-brief='true'|'false']`、全局 `B` 键（输入框 / 文本域 / 可编辑区 / 对话框 / CommandBar 打开时忽略）、`brief-mode-change` 事件、`popstate` 与 `router.afterEach` 校准；`App.vue` 挂载时 `initBriefMode()`。
- **顶栏与壳层**：`NavBar` 新增 `[data-brief-toggle]` 精密拨动开关（`30s 速审` → 激活 `● 30s 速审` 暖铜描边）；`.nav__role` 精简为 `2027 春招`；主链接 `aria-label` 精炼；视角胶囊改「视角：全览」，`<980px` 收进 CommandBar；`LogoMark` 速审态角标切暖铜；`SoundToggle` / `ThemeToggle` / `BackToTop`（`回到顶部 · XX%`）微文案精简；skip link 改「跳至正文」。
- **CommandBar**：眉标 `COMMAND PALETTE`、占位 `输入机制词 / 页面 / 演练...`、页脚 `↑↓ 选择 · ↵ 直达 · ESC 退出 · B 速审`、空态提示精简；新增「切换 30s 速审模式 (B)」命令，`复制 100 字自荐语` 升级为「复制 60 字电梯介绍」。
- **Footer**：移除重复的自荐语按钮；Colophon 更新为 `Vue 3 · TS · 3 依赖 · v8.0`，右区为 `构建 YYYY-MM-DD` / `↑ 顶` / `⌘/Ctrl K`。
- **60 字电梯自荐**：`src/data/self-promo.ts` 定为「赖睿轩，南昌大学软件工程 2027 届，Java 后端/全栈。江南出行统一锁序、3s 熔断降级；7 维 LinUCB，72 万次仿真。」（去空白恰好 60 字，含标点）；CommandBar / 关于页 / 404 `hire` 共用同一来源。
- **令牌与元信息**：`tokens.css` 新增 `--color-brief*`（浅 `#8a4a1c` / 深 `#e9a86a`）、`--color-matrix*`、`--color-annot*`；`index.html` 标题改为 `赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI`，描述改为「赖睿轩（南昌大学 2027 届）。并发锁序、单事务一致性、3s AI 熔断与离线沙箱——30 秒速览，源码可验。」；`router/index.ts` 同步默认 title/description 与各页 meta。

#### Phase 2 · 首屏一镜定胜负 × 双联瘦身实证台 × 单行 X-Ray × 极简 Bento & 30s 雷达表（提交 `8105ff0`）

- **Hero 一镜**：删除 4 句自动轮播导语（`悬停暂停` / 轮播刻度全部移除）；徽章改「赖睿轩 · 南昌大学 2027 届」；`h1` 定为方案 A「写能扛并发、敢注入故障的 Java 后端。」；履历速览条「江南出行实习 · 4 项交付 · 源码可验」；CTA `在线简历 →` / `GitHub ↗` / `复制邮箱`（原位 `✓ 已复制`）；`.hero__grid` 改 `align-items: start`。
- **4 枚机械故障触发键**（`[data-hero-trigger=lock|linucb|fallback|sandbox]`）：`⚡ 造一次死锁` / `📈 抓覆盖收缩` / `🔌 拔掉大模型` / `🛡 投掷恶意包`；点击切 Tab 并向对应 Lab 派发点火，自动播放故障与自愈；`?demo=` 与 `workbench:demo` 保留。
- **实证台瘦身（≤540px）**：`EngineeringWorkbench` 标题「工程实证台」、单行等宽铭牌、脚注「本地实时演算 · 零外网请求」；Lab 01 删除 4 张步骤卡改单行遥测带（T1/T2 等待、DEADLOCK / COMMITTED）+ `反向加锁 / 统一锁序 / 注入抢单 / 复位`；Lab 02 新增 `7.1% → 8.9% → 10.0%` 调优标尺；Lab 03 改左右双联「4 字段脱敏切面 | 物理断路器」（`拔掉模型 / 发起推荐 / 复位`，3.0s 超时 → OPEN → FALLBACK）；Lab 04 改单行 4 载荷芯片 + 4 闸门灯带 + 单行拦截码；`<640px` Tab 2×2 键帽。
- **单行 X-Ray**：`TechXRay` 默认收为 ≤48px 单行（6 颗高频胶囊 `Java 17 / MySQL 8 / Redis / DeepSeek / Vue 3 / IndexedDB` + `全部 12 项 ▾`），展开后显示全部 12 项证据并聚光灯对应卡片。
- **极简 Bento 与雷达表**：`ProjectGallery` 区块头 `02 // PROJECTS` +「四个真实交付」+ `04 交付 · 12 证据`；4 卡统一「标题 + ≤24 字结论 + 3 组读数 + 图 + `拆解 →` / `源码 ↗` + `↻ 演练`」，彻底删除 `bento-card__points`；速审态（`html[data-brief='true']`）切换为一屏 4 行「决策雷达矩阵表」（项目 × 硬约束 × 核心机制 × 实测读数 × 操作）。

#### Phase 3 · 4 视窗案卷 × 联动开源 × Bold-First 简历 × 紧凑关于/404 × 门禁与文档（提交 `release(v8.0.0)`，本次收口提交，hash 见 `git log` / 分支 HEAD）

- **案卷 10s 裁决卡 + 4 视窗**：`ProjectDetail` 删除 180 字概览段与 Rail metrics；裁决卡 = `CASE 0X` + 标题 + ≤26 字副标 + 3 条 ≤20 字约束 + `ProjectCover` 主图与 3 帧胶片带；4 套 4 视窗 Tabs（4 个 slug 共用同一套组件，`01 核心难点` / `02 源码蓝图` / `03 分层架构` / `04 面试追问`）+ `通览展开`（`aria-pressed`，四 pane 同显 + 边界与下一步）；`#challenge-N` 深链自动切回 01 并展开目标；`@media print` 强制四 pane 全显、难点全展、白底黑字；1280 宽默认高度 ≤1700px；Rail 精简为 `← 返回 / ↻ 演练 / 源码 ↗ / 通览展开`。
- **关键行高亮与追问 tldr**：`types/project.ts` / `utils/code-blueprint.ts` / `utils/content.ts` 支持 `highlightLines`（构建期 Shiki Transformer 追加 `blueprint-line--hl`，回退路径同样逐行输出；非 1..行数 的非法值被 `sanitizeHighlightLines` 过滤）与 `tldr`；4 篇 Markdown 每项难点「问题 / 解法 / 结果」各 ≤45 字、标签简化为 `问题 / 解法 / 结果`、每项目 3 条 tldr 全部 ≤18 字。
- **架构与灯箱**：`ArchitectureDiagram` 按钮改 `正常脉冲` / `故障注入`（`[data-arch-mode=normal|fault]`），节点解说压成单行等宽微字；`ProjectCover` 灯箱支持 100% / 200% / Esc / 方向键。
- **开源页因果联动**：删除重复第 6 节 Markdown，收敛 3 主模块（`01 两个开源 Skill` / `02 状态机 × 越界联动作战台` / `03 治理矩阵与语料 Diff`）；攻击键 `让 REVIEW 改稿 / 让 FORMAT 改结论 / 跳 AUDIT 报完成`（`[data-guardrail-attack]`）驱动 `#workflow[data-ai-mode]` 切至 `REVIEW` / `FORMAT` / `AUDIT`（对应 04 / 06 / 07 节点点亮 `data-ai-mode-active`、`data-pulse`）并触发赤陶脉冲与闸门高亮；`AUDIT` 收进 `07 AUDIT 核对表 ▾` 折叠抽屉（点 07 或 audit 攻击自动展开）；治理矩阵每格 ≤28 字；`CorpusDiffCard` 精简并保留「虚构示例」；整页 `main` 可见字数 ≤2700。
- **简历 Bold-First**：工具栏收紧为 `← 首页` / 视角胶囊 / `30s 骨架` / `复制纯文本` / `导出 PDF`，移除重复邮箱按钮（邮箱点击复制 + Toast）；提示条 `后端视角 · N 处高亮`（与 DOM `mark` 数一致，后端视角 21 处）；全部 bullet ≤42 字且粗体锚点前置；速审态非粗体修饰语 `opacity ≤ 0.3` 并启用 30s 骨架；打印白底黑字、全内容、无淡化；375 工具栏不溢出。
- **关于页**：删除 3 段复读正文，保留 `EVOLUTION` +「工程演进与原则」+ 4 胶囊；时间轴改单行 Diff（`- 瓶颈` ≤24 / `+ 跃迁` ≤28），默认展开最新 1 条 + `全部展开 / 仅看最新`；信条 ≤34 字；联系卡 1 行 3 入口（复制邮箱 / 复制 60 字自荐 / 在线简历 →），复制内容 = `SELF_PROMO_TEXT`。
- **404 面试官速查终端**：主按钮 `返回实证台` / `全局检索`（打开 CommandBar）；终端新增 `tldr`（4 条硬证据）、`hire`（复制邮箱 + 60 字自荐）、`brief`（开启速审并回首页），保留 `ls / open / demo / clear`；快捷芯片改 `tldr / demo lock / ls / hire`；删除 v7 的 3 处重复 Ctrl K / help 提醒。
- **OG 与门禁**：`generate-og-image.mjs` 重写为 v8 构图（1200×630，纸面裁决 + 深色 `30S BRIEF // 硬证据标尺` 面板 + 4 项目读数 + `v8.0.0`），`public/og-image.png` 重新生成；新建 `release-gate-v8.mjs`（由 v7 演进，保留 `ONLY_SECTIONS` / `SKIP_BUILD` / 截图 / 报告结构），覆盖静态红线、入口 gzip ≤60 KB、速审全链路、首页一镜与触发键、X-Ray/画廊/雷达表、四案卷、简历、开源、关于、404、壳层微文案、四视口零溢出、深浅色、WCAG AA、reduced-motion、控制台零 error；`package.json` 升至 `8.0.0`、`test` 指向 `node release-gate-v8.mjs`（新增 `gate` 同义脚本），`package-lock.json` 版本同步；`README / HANDOFF / ARCHITECTURE / AI_RULES / docs/design-system` 全套同步。

#### 移除

- 首页 4 句自动轮播导语盒子与 `悬停暂停` / 轮播刻度；`bento-card__points` 大段列表；案卷 180 字工程概览段、Rail metrics 与 6 节瀑布流；开源页第 6 节重复 Markdown；简历重复邮箱按钮与长提示条；关于页 3 段复读正文；404 的 3 处重复 Ctrl K / help 提醒；Footer 重复的「复制自荐语」按钮。

#### 修复

- 简历后端视角高亮覆盖补全：`BACKEND_PATTERNS` 增补真实机制词「原子提交」，后端视角高亮由 20 处补足至 21 处（提示条 / `data-resume-highlight-count` / DOM `mark` 三处一致；AI 视角 45 处不变）。
- `#challenge-N` 深链在 4 视窗下可直接定位并展开目标；打印态下 4 视窗与折叠难点不再丢失；深色主题 A4 打印无隐形字；375px 演练台 Tab 截断与 Lab 03 窄屏挤压；速审态在输入框 / CommandBar / 对话框内按 `B` 不再误触发；`?lens=` / `?mode=` 与路由切换后的状态漂移。

### 验证

- 命令：`npx vue-tsc --noEmit` → `npm run build` → `npm run og` → `node release-gate-v8.mjs`（`npm test` 等价）。
- 结果：**1218 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（2026-12-28 默认全量运行，含 typecheck + build，约 350s；分段 static 177 / build 7 / brief 58 / home 142 / detail 401 / resume 48 / ai 65 / about 44 / notfound 42 / shell 87 / responsive 56 / a11y 29 / screenshots 62）；报告 `test-results/v8/report.md`（含逐项证据、关键数值与失败清单）。
- 入口主包：`dist/assets/index-*.js`（最终复核 `index-AAJYV5t4.js`）raw 161,869 B，gzip 60,165 B = **58.75 KiB**（口径 `gzip 后字节 / 1024`，沿用 v7 `checkEntryBundle`；Vite 控制台十进制显示 60.17 kB；上限 60 KiB）。
- 证据留存：29 张截图（375/768/1280/1440，含深浅色与速审态）+ 2 份 A4 打印 PDF（`project-jiangnan-print.pdf`、`resume-dark-print.pdf`）写入 `test-results/v8/`（`test-results/` 在 `.gitignore` 内，不提交）。
- `release-gate-v6.mjs` / `release-gate-v7.mjs` 未修改；v7 基线仍为 818 PASS / 0 FAIL。

## [7.0.0] - 2026-12-27


### 「Atelier Instrument · 精密工程实证台」（3 阶段实施）

> 3 项运行时依赖不变：`vue` / `vue-router` / `lucide-vue-next`。

#### Phase 1 · 视觉基线与全局壳层（提交 `c77bd30`）

- **设计令牌升级**：在 Warm Stone × Charcoal Ink × Deep Forest Pine 基础上加入暖铜仪标（`--color-brass #8a5a18` / 深色 `#dfb05c`，含 hover / subtle / border 档）；纸面点阵收敛到 `.workbench__stage`、`.cover-stage`、`.arch__canvas` 等仪器视口；容器四角 6px 定位十字标；按钮 1px 顶边内高光 + 按压行程；`--ease-spring` 与数字 `tabular-nums`。
- **全局 Role Lens**：新增 `src/composables/useRoleLens.ts`（`all` / `backend` / `ai`，`site-lens` + `?lens=`，别名归一，派发 `role-lens-change`）；`NavBar` 增加视角按钮（≤920px 收进 CommandBar），`Home` 导语与高亮联动，`Footer` Colophon 更新为 v7。
- **Command Palette 证据直达**：新增 `src/data/command-index.ts`（34 条技术证据词条）；`CommandBar` 扩为 5 组（页面导航 / 项目案卷 / 现场演练 / 技术证据 / 快捷操作），证据条目直达项目 `#challenge-N` 锚点，演练条目触发 `workbench:demo`。
- **文案基线**：全站清理模板味与空话，英雄标题定为「写能扛并发、敢注入故障的 Java 后端。」；`index.html` 标题/描述与字体预加载保持本地自托管 Geist。

#### Phase 2 · 实证台、Bento 去重与 X-Ray 证据索引

- **4 象限「活体工程实证台」**：`EngineeringWorkbench.vue` 恒为深炭黑仪器面板（`LAB 01–04 // LIVE INSTRUMENT`），支持 `?demo=lock|linucb|fallback|sandbox` 与 `workbench:demo` 事件：
  - LAB 01 并发锁序（`LockOrderLab.vue`）：SVG `Lock-Wait Graph` 死锁闭环 vs 统一锁序提交，行锁队列与 `SKIP LOCKED`；
  - LAB 02 LinUCB 调参（`LinucbLab.vue`）：μ + α·σ 堆叠条、α 0.25/1.0/2.0、随机/混合反馈，Random 10.1pp 与 Weakest-first 10.7pp 基线；
  - LAB 03 AI 3s 熔断（`CircuitBreakerLab.vue`）：白名单 4 字段 `{idx, price, duration, seats}`，3.0s 超时 → OPEN → 本地 FALLBACK；
  - LAB 04 离线安全沙箱（`OfflineSandboxLab.vue`）：4 类载荷（ZIP Slip / 50MB 炸弹 / XXE / 合法 JSON）过 4 道闸门。
- **Bento 去重**：首页不再单独渲染 `TechXRay`，改由 `ProjectGallery.vue` 统一承载去重 Bento 画廊与 X-Ray 证据索引单。
- **证据直达**：`tech-evidence.ts` 新增 `challengeAnchor`，Bento 技术证据微标直达项目难点；`types/demo.ts` 增加 `DemoKind` 与状态标签；`AiEngineering.vue` 接入 `GuardrailTester.vue`（越界故障注入器）与 `CorpusDiffCard.vue`（旧命题 → 新反例 → 留痕修订，明确标注虚构）。
- **内容与类型**：项目 Markdown frontmatter 新增可选 `caseCode` / `demoKey` / `constraints` / `codeBlueprints` / `interviewQas`；`utils/content.ts` 与 `types/project.ts` 构建期解析并用已有 Shiki 预渲染代码蓝图；`architecture/index.ts` 增加 `faultInjection`（`origin` / `guard` / `blocked` / `fallback` / `bypass`）。

#### Phase 3 · 案卷 6 节、页面交互与发布收口

- **项目案卷 6 节**：工程概览（约束速览）/ 核心难点（`ChallengeAccordion`）/ 机制蓝图（`CodeBlueprint`，构建期 Shiki 预渲染 + 复制）/ 面试追问（`InterviewDrawer`，每项目 3 道，含诚实边界）/ 图版证据（`ProjectCover` 主图版 + 胶片带 + 可缩放灯箱）/ 系统分层（`ArchitectureDiagram` 数据流脉冲 + 故障注入视角）。
- **页面交互**：简历三角色视角预选、复制纯文本与 A4 打印；开源页攻击样本与语料 Diff 卡；关于页 Git Diff 时间线与自荐语；404 终端命令（`help` / `ls` / `open` / `demo` / `clear`）。具体实现以集成后的代码为准。
- **OG 图**：`generate-og-image.mjs` 重写为纸面 + 深炭黑仪器面板 + 暖铜仪标 + `LAB 01–04` 象限标签 + `v7.0.0`；`public/og-image.png` 重新生成（1200×630）。
- **版本与文档**：`package.json` 6.0.0 → `7.0.0`，`scripts.test` 指向 `node release-gate-v7.mjs`；重写 `README.md`、`ARCHITECTURE.md`、`HANDOFF.md`、`AI_RULES.md`、`docs/design-system.md`。新增 `release-gate-v7.mjs` 与 `release-gate-v6.mjs` 并存，v6 保留作历史回归参考。

### 验证

- 本条目记录 v7.0.0 最终集成状态：Phase 0/1 已完成（tag `v6.0-backup`，Phase 1 提交 `c77bd30`），Phase 2/3 已集成；`package.json` 7.0.0，3 项运行时依赖不变。
- **最终验证（2026-12-27）**：`npm run typecheck` 通过；`npm run build` 成功（1699 modules，入口 gzip 约 58 KB，门禁红线 ≤60 KB）；`npm run og` 生成 1200×630 分享图；`node release-gate-v7.mjs` **818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**，报告 `test-results/v7/report.md`，截图矩阵已留存。
- **审查与加固**：独立只读审查无 High；已修复脱敏演示手机号、折叠难点/追问的隐藏内容可聚焦、简历与关于复制失败弹层的焦点陷阱/还原、导语自动轮换对 reduced-motion 的尊重、SlidingPill 的非 Tab 语义与 `aria-controls`，并同步 CHANGELOG/文档笔误与 v7 门禁断言。
- 历史基线：v6 门禁 683 passed / 0 failed（`test-results/v6/report.md`）。

---

## [6.0.0] - 2026-12-27

### 「可触摸的工程工作台」全面升级

- **设计系统**：在 Warm Stone × Charcoal Ink × Deep Forest Pine 暖石出版物色系上重构全站；弹簧缓动、暖象牙指针高光、设备画框轻视差、物理按压；明确禁用蓝紫渐变、玻璃拟态与粒子背景。
- **首屏微演练台** `EngineeringWorkbench`：并发锁序（无序加锁死锁 vs 先订单后司机 + `SKIP LOCKED`）、7 维 LinUCB 调参（`7.1% → 8.9%`，混合反馈 `≈10.0% / +1.1 pp`）、BusAgent 3 秒熔断（`MODEL → FALLBACK`）；支持 `?demo=lock|linucb|fallback` 直达。
- **非对称 Bento 画廊**：江南出行实习通栏卡 + 4 项目；方向筛选（全部 / Java 后端 / 全栈·小程序 / 跨端·离线）；真实指标滚动计数 `72` 万次、`240+` 项、`20` 页面、`26` 云函数、`5,909` 题。
- **技术栈 × 项目 X-Ray 聚光灯**：12 项技术、4 组证据映射；点选点亮关联项目并浮现深松绿证据微标；`Esc` / 点击空白退出；`MySQL 8` 命中 2 项。
- **共享元素转场**：项目封面从画廊原地放大进入详情、返回缩回；`drill-in` / `drill-back` 方向；不支持 View Transitions 或 reduced-motion 时优雅降级。
- **项目案卷升级**：≥1080px 左侧 210px sticky rail（指标、三节目录、阅读进度、展开开关）；`ChallengeAccordion` 难点手风琴（首项默认展开、全部展开/仅看结论、打印全展开）；`ArchitectureDiagram` 650ms/节点数据流脉冲 + 步骤解说；`ProjectCover` 统一封面与图库灯箱（`←/→`、`1/N`、`FIG. 0X`、焦点还原）；修复放大角标遮挡图表 X 轴刻度。
- **简历「面试官视角透视器」**：`完整视图 / Java 后端 / 全栈 · AI` 三态；关键词高亮、非相关经历淡化；`?lens=` 深链；深色主题 A4 打印强制白底黑字、不透明还原。
- **开源与关于**：`/ai-engineering` 新增 8 模式 Agent 工作流状态机（`PLAN→RESEARCH→DRAFT→REVIEW→REVISE→FORMAT→AUDIT→FREEZE`）与 BusAgent vs 两地 Love 9 云函数治理矩阵；`/about` 新增 `git log --graph` 风格工程演进时间轴、3 条工程信条与联系卡。
- **404 交互式诊断终端**：`curl -i` 响应、读取真实请求路径、关键词匹配推荐（`java/bus/car` → 江南出行；`ai/agent/skill` → 开源；`cv/pdf` → 简历）；修正未知项目 slug 跳转丢失真实路径的问题。
- **全站外壳**：`NavBar` 共享细线指示器 + `SoundToggle`（默认静音，`localStorage('site-sound')`）；`CommandBar` 升级为 4 组 15 动作 Action Palette（页面 / 项目 / 现场演练 / 快捷操作），搜索“自适应”仍精确 1 个项目结果；`BackToTop` 环形阅读进度；`Footer` 增加 Colophon。
- **4 篇项目 Markdown 逐句润色**：副标题与导语更锐利；江南出行与两地 Love 新增 `/2` 难点及 `challengeBadges`。
- **门禁与文档**：新增 `release-gate-v6.mjs`（9 节、683 条断言、截图矩阵 + A4 打印 PDF），`npm test` 与 `package.json` 升至 `6.0.0`；新增 `docs/V6_CONTRACT.md`；重写 `README.md`、`ARCHITECTURE.md`、`docs/design-system.md`，同步 `docs/development.md` / `content-model.md` / `deployment.md` / `maintenance.md`。
- **修复与兼容**：移除 `CommandBar` 与 `ProjectCover` 残留 `backdrop-filter`；Bento 筛选后不再产生隐式网格轨道；`useSound` 导出对齐；全站内容解析与类型 strict 0 错误；运行时依赖仍为 3 项。

### 验证

- `npm run typecheck`：0 error；`npm run build`：成功；`npm test`（含构建）：**683 passed / 0 failed**（证据见 `test-results/v6/report.md`）。门禁覆盖 X-Ray 重置/空白退出与 View Transition 的 `startViewTransition` 调用、临时 `view-transition-name` 清理、drill-back 滚动落点与卡片命名；并对 4 张首页全页截图做 v-reveal 揭示断言与像素级空白带检测（连续底色带 <300px）。
- 截图矩阵 10+ 张与深色 A4 打印 PDF 生成；375/768/1280 无横向溢出；reduced-motion 下数字直接终值；运行时依赖 3 项。

---

## [5.1.0] - 2026-12-27

### 去 AI 味儿重构（极简单列纸面风格）
- 参考 `paco.me` / `leerob.com` / `mitchellh.com` 重构为 680px 单列排版，默认温润浅纸白（`#fcfcfb`），支持切换静谧深炭灰（`#111111`），升级 `localStorage` 键名为 `site-theme`。
- 移除 Bento 卡片网格、4 格大数字 KPI 面板、绿点 `Open to Work` 脉动胶囊、英文假代码注释眉标（`// ...`）、网格底纹与彩色左竖条。
- 用第一人称平实工程师口吻重写 4 篇项目长文、开源页面、关于页面与简历文案，将原本机械的模板区块（30 秒摘要盒 / 复盘三栏 / 边界警示盒 / 四步方法论卡片）回归为自然文章。
- 简化顶栏为纯文字单行导航、页脚为单行细线联系栏，重绘浅纸白极简 `og-image.png` 与黑白单色 `favicon.svg`。
- 移除不再使用的模板组件（`DecisionSection` / `RetrospectiveSection` / `MetricCard` / `ProjectHeader` / `ProjectNav`）。

---

## [5.0.0] - 2026-12-27

### 重做（面向 2027 届春招求职版）
- **定位重构**：聚焦 Java 后端 / 全栈工程 + AI 应用落地；全面移除与求职无关的旧表述。
- **视觉升级**：切换为 Linear Dark-First + Bento Grid（默认 `#09090b` 深色画布、`#38bdf8` 青蓝主强调色、`#10b981` 求职状态指示灯，兼容浅色模式切换）。
- **项目全面更新**（同步自 GitHub 最新仓库）：
  - 新增 `adaptive-quiz-system`（LinUCB 自适应刷题系统，附 3 张离线仿真实验图表）
  - 升级 `interactive-quiz-system`（原 `exam-system` 演进为双端逐字节同核离线题库 v1.0）
  - 更新 `jiangnan-travel`（同步城际班线库存锁预订与 DeepSeek 班线推荐 Agent 及新截图）
  - 更新 `love-letter`（同步 20 页 / 26 云函数 / 22 集合与安全防护细节）
- **新增「AI 与开源」专区**（`/ai-engineering`）：收录 `academic-report-workflow-skill` 与 `literary-corpus-review-skill` 及业务内可控 AI 落地案例。
- **导航与简历精简**：收口为 5 个核心页面（首页 / 项目 / AI 与开源 / 简历 / 关于），旧路径配置平滑重定向；重写 2027 春招简历页并优化 A4 PDF 打印样式。
- **门禁与资产**：新增 `release-gate-v5.mjs`、重绘 `public/og-image.png` 与 `public/favicon.svg`、更新 `public/sitemap.xml`。
- **备份保护**：重做前在 `d0dc6da` 创建标签 `v4.0-backup`。

---

本项目版本记录。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/)，版本号遵循语义化版本。

## [4.0.0] — 2026-07-26 «Dossier · 工程档案»

全站视觉语言重构：从 v3.5「Developer Academic」与 v4-v7 探索期的混合状态，收敛为单一的 **Dossier（工程档案）** 设计系统。设计权威：`Portfolio_vNext_DESIGN_PROPOSAL.md`。

### Added

- **TL;DR 摘要块**：项目详情页新增"30 秒摘要"（问题/方案/结果三段式，frontmatter `abstract` 可选字段 + 渐进 fallback）
- **证据链系统**：能力矩阵每个分类标注证明项目（frontmatter `proof` 字段），`.evidence` chip 可跳转到项目案卷
- **图版系统**：`.figure` 全局原语 — 截图/图表统一进发丝框 + `fig. NN` mono 图注（论文图版式）
- **签名动效 ×2**：S-1 轨迹绘制（Home 成长轨迹 / Skills 学习路线 rail 线入场自上而下绘出）、S-2 记号笔划线（Hero 金句 Amber 下划线）
- **⌘K 可发现性**：NavBar 键位帽入口（`useCommandBar` 模块级共享状态），命令栏不再只靠快捷键
- **无障碍**：skip-link（跳到主内容）、`main` 落点、Amber 双档色彩全站文本对比 ≥ AA
- **SEO**：每路由独立 meta description（router afterEach 同步）、og:image / twitter:image（1200×630 品牌图，`npm run og` 生成）
- **发布门禁 v4**：`release-gate-v4.mjs`（源码禁用模式扫描 + 8 路由 × 双宽度断言 + 命令栏/主题/证据链检查）
- 设计令牌新增：`--color-ink/--color-on-ink/--color-ink-hover`（墨色按钮）、`--color-accent-mark`（非文本记号档）、`--leading-prose`（CJK 长文 1.75）、`--duration-draw`（签名动效）

### Changed

- **主按钮改 Ink 墨色实心**：Amber 退出按钮填充、回归"考官记号笔"语义（同时根治 v3.5 P2-2 对比度 3.19:1 债务）
- **Amber 双档**：`--color-accent`（交互文本，light 用 #b45309，白底 6.3:1 AA 达标）与 `--color-accent-mark`（rail 节点/下划线/状态点等非文本记号，保留 #d97706 品牌明度）
- **项目详情页重构为案卷**：`// CASE NN` 案卷头 → TL;DR → 指标条 → fig.01 封面图版 → 正文（`// NN` 章节编号）→ 系统架构 → 复盘三栏 → 技术决策 → 前后案卷导航
- **10 个组件按 Dossier 重设计**（同时消灭 v4-era 未定义变量导致的破损渲染）：ProjectHeader / MetricCard / ProjectCover / MarkdownContent / ArchitectureDiagram / DecisionSection / RetrospectiveSection / ProjectNav / InterviewQuestion / InterviewCategory + code-theme.css
- **LogoMark / favicon 重设计**：墨色圆 + L + 右下 Amber 轨迹节点（与品牌母题同构，删除 v4-era"光斑"概念）
- **排版 CJK 化**：正文行高 1.75、负字距收敛（中文显示层 ≤ -0.02em）、指标数字 tabular-nums、Hero 字号流体化（44→72px）
- **字体加载**：Geist woff2 迁移至 `public/fonts/`（稳定 URL）+ preload 关键字重（修复 v3.5 P2-1 Footer CLS 0.3756 债务）
- `npm test` 指向 `release-gate-v4.mjs`

### Removed

- 6 个零引用装饰性 composables（useCountUp / useTilt3d / useMagneticHover / useMouseSpotlight / useParallax / useScrollProgress）
- `.card-accent` 死工具类；全部 glass / glow / inset-bevel 残留（源码级门禁保证不回归）

### Fixed

- 项目详情页与面试卡片的破损渲染（v4-era 组件消费 7 个已删除的 CSS 变量，声明整条静默失效）
- v3.5 P2-1（Footer 字体 CLS）与 P2-2（Amber 按钮对比度）两项遗留债务
- 发布门禁首轮实测抓出并根治：Skills 375px 横向溢出（小卡网格窄屏单列 + `min-width: 0`）；CommandBar Esc 关闭依赖输入框焦点的竞态（改全局 Escape 监听）
- release-gate-v4 开合断言改 `waitFor` 确定性等待（消除 Vue Transition 竞态误报）

### Added（发布收尾增量）

- **面试页每题锚点**：`#分类slug-qN` 深链自动展开并定位；每题 summary 内直达链接（可分享 URL，ROADMAP v4.1 #3 提前落地）
- README 徽章行（version / Vue / TypeScript / release-gate / license）
- 验收数据回填：typecheck 0 错误 · build 3.21s（主包 gzip 47.21KB）· og 图生成 · 门禁 **111/111**

### Docs（v4.0.0 文档体系重构）

- 新建手册族 `docs/`（development / content-model / design-system / deployment / maintenance）+ LICENSE + CONTRIBUTING
- 重写 ARCHITECTURE（v4 唯一真相 + ADR 摘要）/ HANDOFF（精简接手卡）/ ROADMAP / TECHNICAL_DEBT / AI_RULES §5-§7
- 归档 v3.5 SSOT 与 LOCKED 三件套、v4 探索期审计五篇、brand-foundation 原型至 `docs/archive/`
- 删除 10 个编号目录 stub、12 个 v3.5 phase 验证脚本与旧门禁 release-gate-task-005.mjs（Git 历史可溯）

---

## [3.5.0] — 2026-07-18

Developer Academic 风格最终版（Phase 0-7）：Hero 代码卡、成长时间线、结构化简历/技能/关于页、Git 时间戳注入、SEO 基础。详见 `docs/archive/v3.5-docs/DEVELOPMENT_HISTORY.md` 与 `docs/archive/v3.5-history/`。

## [3.0.0] — 2026-07-17

RC1-RC8 发布线：真实性与架构稳定、视觉升级与组件化、About/Skills/Resume/Interview 深化、最终打磨与全站审计。

## [2.0.0] / [1.0.0] / [0.x] — 2026-07-08 ~ 2026-07-16

项目奠基：架构确认文档 v1.2 锁定、Markdown SSOT + 虚拟模块内容管线、8 页面路由、设计令牌与暗色模式、Playwright 门禁体系。
