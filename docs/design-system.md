# 设计系统使用手册 · v8.0 Tactile Blueprint

> 视觉与触感的唯一权威是 [src/styles/tokens.css](../src/styles/tokens.css) 与 [src/styles/global.css](../src/styles/global.css)。
> 本文是**操作手册**：改视觉、加组件、做动效时，先看这里用什么、别用什么。计划书见 [V8_OPTIMIZATION_PLAN.md](V8_OPTIMIZATION_PLAN.md)。

## 1. 一句话心法

**Tactile Blueprint · 触感蓝图。** 保留 v7 的 Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass 纸张仪器基因，把「精密」从堆料转为**呼吸与层级**：先给 30 秒读者一条暖铜速审通道，再给 5 分钟读者一张可拆解、可注错、可核源码的蓝图纸。

四条 v8 排版/仪器法则（写新组件前先对照）：

1. **Bold-First 扫读层级**：要点、简历 bullet、追问结论一律「**先粗体机制 / 数字锚点，后极短补充**」；不看正文也能 0.5 秒锁住关键词。
2. **单行 Telemetry 遥测带**：用 1 行等宽实时状态条（如 `T1 等待 driver:B ⇄ T2 等待 Order#102 · DEADLOCK`）取代 2–4 张解释卡，同时立省约 300px 纵向空间。
3. **双联并排仪表盘**：有因果关系的步骤左右同框（Lab 03「脱敏切面 | 物理断路器」），一眼看清输入与结果；≤640px 自动堆叠。
4. **呼吸留白律**：每删 1 行废话，把空间还给数字、代码高亮与真实截图；高级感来自删减，不来自加框、加阴影、加动效。

三条底线（源码级门禁会拦截）：

1. **绝不回退 AI 模板味**：禁止蓝紫渐变、粒子背景、玻璃拟态 / `backdrop-filter`、发光边框、悬浮光球（orb）、霓虹光晕、用 emoji 当图标体系（首页 4 枚触发键的符号仅作既有语义标记，不新增装饰 emoji 堆）。
2. **0 新增运行时依赖**：只允许 `vue`、`vue-router`、`lucide-vue-next`；速审、雷达表、联动、高亮行全部原生 Vue/CSS/SVG。
3. **证据优先 & 全面无障碍**：一切数字对应仓库真实实现或离线仿真；`prefers-reduced-motion`、375/768/1280/1440 零溢出、WCAG AA、深色 A4 打印必须同时成立；速审态不删真实机制与诚实边界。

## 2. 颜色：60-30-10 配额 + 速审暖铜

| 角色 | 浅色（默认） | 深色 | 用途 |
|---|---|---|---|
| 画布 60% | Warm Stone `#f3efe8` | `#131311` | 页面底色、留白 |
| 纸面 / 卡片 30% | `#fcfbf8` / `#eae4d9` | `#1b1a17` / `#25231f` | 卡片、rail、浮层、仪器沉槽 |
| 墨炭 10% | `#191815` | 象牙 `#f3efe8` | 正文、主按钮、深色仪器面板 |
| 深松绿信号 | `#1e4e3d` | `#6eb89b` | 链接、激活态、事务提交、通过校验、Diff `+` |
| 暖铜仪标（v7） | `#8a5a18` | `#dfb05c` | 等待、`α·σ` 探索红利、基线、刻度编号、蓝图高亮 |
| **速审暖铜（v8）** | `--color-brief #8a4a1c` | `#e9a86a` | `30s 速审` 开关激活、LogoMark 角标、雷达表表头/强调、速审态边注 |
| 矩阵表面（v8） | `--color-matrix-bg #fcfbf8` / 表头 `#ece6db` / 边 `#d3cabb` | `#1b1a17` / `#25231f` / `#423e37` | 决策雷达矩阵表（`--color-matrix-*`） |
| 案卷标注（v8） | `--color-annot`（默认沿用暖铜） | 同 | 裁决卡 `CASE`、蓝图左标条、tldr 微标 |
| 信号赤陶 | `#9a3f2f` | `#e08a76` | 死锁闭环、3s 熔断、沙箱拦截、Agent 越界、Diff `-` |

使用纪律：

- 速审暖铜（`--color-brief*`）是**模式识别色**而非装饰色：只在速审开关激活、LogoMark 角标、雷达表与速审态文案/边框出现，面积 ≤5%；完整态仍以暖铜仪标 `--color-brass*` 为主。
- 红色只用于**真实故障 / 死锁 / 拦截 / 越界告警**；暖铜用于等待、探索、基线与标注，不做背景大色块。
- 卡片/容器：`--color-surface` + `--color-border`，发丝线与实色层叠，不堆阴影；`--shadow-*` 仅用于浮层与卡片 hover 轻抬。
- **首页演练台（LAB 01–04）与终端 404 恒为深炭黑仪器面板**：内部固定 `#1a1815` 系纸面与 `#f3efe8` 墨字，不随 `site-theme` 反转；其余页面跟随浅/深主题。
- 文本对比 ≥4.5:1（大字 ≥3:1）；组件零硬编码色值（仪器面板局部色集中在其 scoped token）；速审态文字（暖铜 on 纸面/炭黑）必须同时过 AA。
- 纯 CSS 仪器细节：纸面点阵只铺在 `.workbench__stage`、`.cover-stage`、`.arch__canvas` 等视口；四角 6px 定位十字标不铺满全站。

## 3. 排版与密度

- 展示标题：Hero `clamp(2.15rem, 1.45rem + 2.5vw, 3.15rem)`，行高约 1.14，紧字距（≤ `-0.02em`）；页面标题 `page__title`；卡片标题 `h3`。
- 正文 16px 起，行高 `--leading-prose`（1.75）；辅助说明 14px；小标签 12px 起；**不用极小字号堆信息**，改删字。
- 等宽只用于：路径、指标、时间轴 hash、终端 404、代码蓝图、遥测带、演练读数；不排长正文。
- 编号规范：`SPEC // 01`、`FIG. 01`、`GATE 04`、`LAB 01–04`、`CASE 01`、`01 核心难点`；数字与编号一律 `font-variant-numeric: tabular-nums`。
- 标题层级每页一个 `h1`；章节 `h2`；卡片 `h3`，不跳级。

### 3.1 v8 字数口径（门禁与写作共用）

> 统一口径：可见文本去 Markdown `**` 与所有空白（含换行）后 `length`，标点计入。

| 位置 | 上限 / 目标 |
|---|---|
| 首页画廊卡片结论 | ≤24 字 |
| 案卷副标题 | ≤26 字 |
| 案卷约束胶囊 | ≤20 字 × 3 |
| 难点「问题 / 解法 / 结果」 | 各 ≤45 字 |
| 追问 `tldr` | ≤18 字 × 3 / 项目 |
| 简历 bullet | ≤42 字，粗体锚点前置 |
| 关于信条 | ≤34 字 |
| 时间轴 `- 瓶颈` / `+ 跃迁` | ≤24 / ≤28 字 |
| 治理矩阵单元格 | ≤28 字 |
| 开源页 `main` 整页 | ≤2700 字 |
| 60 字电梯自荐 | 去空白 === 60 字（`SELF_PROMO_TEXT`，全站唯一来源） |

### 3.2 密度规则

- 每个区块只回答一个问题：Hero 答「是谁、能干什么」；演练台答「真的会吗」；画廊答「交付了什么」；案卷答「怎么做到的、边界在哪」。
- 同一事实全站最多出现 2 次（速览一次、深挖一次）；禁止在标题、导语、正文、卡片、脚注重复同一句。
- 首屏演练台 `1280×800` 整台 ≤540px、底边 ≤800；案卷 1280 宽默认态整页 ≤1700px；X-Ray 默认 ≤48px 单行。
- 速审态是**密度切换**：段落收为矩阵/骨架/裁决，不是删除内容；任何速审下隐藏的机制必须能在完整态或折叠抽屉找到。

## 4. 全局原语与组件（优先复用，页面少造轮子）

| 原语 / 组件 | 用途 |
|---|---|
| `.btn` / `.btn--primary` / `.btn--ghost` | 机械行程按钮（1px 顶边内高光 + `:active translateY(1px) scale(0.985)`） |
| `.surface-card` / `.card` | 纸面卡片、细描边、hover 轻抬 |
| `.tag` / `.filter-tab` | 技术/分类标签 |
| `.metric__value` / `.metric__label` | 指标数字与说明（tablular-nums） |
| `.page__header` / `.page__eyebrow` / `.page__title` | 页面头骨架 |
| `.breadcrumb` / `.skip-link` / `.sr-only` | 面包屑与无障碍 |
| `SlidingPill` | 分段控件滑动指示块（案卷 4 视窗 / 项目筛选 / 简历视角 / 演练 Tab） |
| `SoundToggle` / `ThemeToggle` | 微音开关（`音效：关/开`，默认静音）/ 主题（`浅色/深色/系统`） |
| `NavBar` 速审开关 `[data-brief-toggle]` | 顶栏常显滑钮：`30s 速审` → 激活 `● 30s 速审`（暖铜描边 + `aria-pressed`） |
| `TechXRay` `[data-xray]` | 默认 44–48px 单行 6 高频胶囊 + `全部 12 项 ▾`，展开紧凑证据条 |
| `ProjectGallery` | 极简 4 卡（无 `bento-card__points`）；速审态 `.brief-matrix` 4 行雷达表 |
| `EngineeringWorkbench` + `workbench/{LockOrderLab,LinucbLab,CircuitBreakerLab,OfflineSandboxLab}` | 首页 4 象限活体实证台；单行遥测带 / 调优标尺 / 双联仪表 / 载荷芯片；`?demo=` 与 `workbench:demo` 联动；`[data-hero-trigger]` 点火 |
| `ProjectDetail` 裁决卡 `[data-verdict-card]` + `[data-detail-rail]` | 10s 裁决（CASE / 标题 / ≤26 副标 / 3 约束 / 主图胶片）+ 轻量 rail（返回 / 演练 / 源码 / 通览展开） |
| `ChallengeAccordion` / `CodeBlueprint` / `InterviewDrawer` / `ArchitectureDiagram` / `ProjectCover` | 难点手风琴（`[data-challenge-card]`）/ 构建期高亮行蓝图 / 追问 tldr 抽屉 / 正常脉冲 + 故障注入 / 主图 + 胶片 + 缩放灯箱 |
| `GuardrailTester` / `CorpusDiffCard` | 越界注入器（`[data-guardrail-attack]` 驱动状态机 `[data-ai-mode]`）/ 语料命题修订 Diff 卡（保留「虚构示例」） |
| `useBriefMode` | 全站 30s 速审单例（`site-brief` + `?mode=brief` + `B` 键 + `html[data-brief]`） |
| `useRoleLens` | 全站视角单例（`site-lens` + `?lens=`） |
| `useViewTransition` / `useSound` / `useScrollChoreography` / `usePointerCraft` | 共享元素转场 / Web Audio / 入场与计数 / 指针高光与视差 |

新组件检查单：

- [ ] ≥2 处真实复用（否则保留为页面局部）
- [ ] 只消费 token，零硬编码色
- [ ] hover / focus-visible / active / reduced-motion 四态
- [ ] 键盘可达 + aria（`aria-selected/expanded/pressed/live`）
- [ ] 375 / 768 / 1280 / 1440 零溢出与双主题目检（演练台恒深色单独核验）
- [ ] 命中字数口径；`release-gate-v8.mjs` 源码扫描零禁词

## 5. 速审模式视觉（`html[data-brief='true']`）

| 位置 | 完整态 | 速审态 |
|---|---|---|
| 顶栏开关 | `30s 速审` 发丝描边；LogoMark 角标深松绿 | `● 30s 速审` 暖铜描边 + 暖铜微底；LogoMark 角标切 `--color-brief` |
| 首页画廊 | 4 张极简 Bento 卡 | **4 行决策雷达矩阵表** `.brief-matrix`：列 = 项目 × 硬约束 × 核心机制 × 实测读数 × 操作（案卷 / 演练）；暖铜表头、`--color-matrix-*` 表面、行 hover 松绿微底、等宽读数 tabular-nums |
| 案卷 | 裁决卡 + 4 视窗完整内容 | 裁决卡保持；非关键长段落/说明收敛，核心数字、关键代码行、边界与 4 视窗入口仍在 |
| 简历 | 全量 Bold-First 条目 | 自动启用 30s 骨架：非粗体修饰语 `opacity ≤ 0.3`（设计目标 0.25），机制锚点保持满对比；提示条追加「修饰语已降噪」 |
| 开源 / 关于 | 3 模块完整说明 | 凭证卡/矩阵/时间轴保留，说明性段落收敛；信任与边界信息不隐藏 |
| 404 | 终端 + 提示 | 无差异；`brief` 命令可直接开启并回首页 |

- 过渡：速审切换用 `html[data-brief]` 选择器 + 150–200ms 透明度/布局过渡，**不做整页重排动画**；`prefers-reduced-motion` 下瞬时切换。
- 雷达表在 ≤768px 允许横向滚动容器内保持可读（不得撑破页面宽度），或在窄屏降为 4 行堆叠摘要；375 页面本身零横向溢出。

## 6. 案卷：裁决卡 × 4 视窗 × 蓝图高亮

- **10s 裁决卡**：`CASE 0X` 等宽眉标（暖铜）+ 标题（`h1`）+ ≤26 字副标 + 3 条约束胶囊（`--color-annot-bg` 微底）；右侧 `ProjectCover` 紧凑主图 + 3 帧胶片带；与 rail、tab 处于同一纸面网格。
- **4 视窗 Tabs**：`SlidingPill` 滑动指示块，标签 `01 核心难点` / `02 源码蓝图` / `03 分层架构` / `04 面试追问`；激活态墨炭/松绿，非激活 muted；`aria-selected` + `role=tabpanel`；四 pane 常驻 DOM 用 `display` 切换，保证打印与状态不丢。
- **难点卡**：问题 / 解法 / 结果三行标签（等宽小标 + 粗体锚点前置）；展开体用 0→auto 高度过渡（reduced-motion 直接终态）；`#challenge-N` 深链高亮/闪烁一次。
- **蓝图高亮行** `.blueprint-line--hl`：仅改行背景与左侧 2–3px 标条——暖铜（逻辑/锁序/守卫）或松绿（提交/通过/白名单）二选一按语义；**不改变语法 token 配色**，不用整行高饱和填充；代码仍为深色代码纸（`code-theme.css`），打印时白底黑字。
- **追问 tldr**：问题下方单行副文，12–13px，`--color-annot` 或次级墨色，不抢问题；展开后答案 + 「诚实边界」微标。
- **架构图**：`正常脉冲` / `故障注入` 两枚切换键；正常态深松绿描边脉冲 + 单行等宽解说；故障态赤陶高亮 origin/guard/blocked/fallback/bypass 路径；节点和连线是唯一彩色来源。
- **灯箱**：墨色遮罩 + 纸面画框，100% / 200% 两档、`←/→` 切帧、Esc 关闭，焦点困在灯箱内。

## 7. 动效与触感

| 类型 | 规范 |
|---|---|
| 弹簧缓动 | `--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)`（滑动指示块、按压回弹）；`--duration-spring: 420ms` |
| 共享元素转场 | View Transitions API：`drill-in` 约 0.42s，`drill-back` 约 0.32s；仅原生支持且非 reduced-motion 时启用；失败回退 `router.push` |
| 故障点火 | Hero 触发键 → 150ms 内切 Tab，Lab 内部自动播放一次故障/自愈（死锁闭环、LinUCB 覆盖收缩、3s 熔断降级、沙箱拦截）；可被用户按钮/停止中断 |
| 状态机联动 | 攻击键 → 对应 `04 REVIEW` / `06 FORMAT` / `07 AUDIT` 节点赤陶脉冲约 600ms + 闸门条 `is-hit` 高亮一次；之后保持静态激活态，不循环闪烁 |
| 入场 | Hero 与演练台零延迟；下方区块 `IntersectionObserver` 一次 `opacity 0→1 + translateY(12px)→0`，错峰 55ms/项、上限 220ms |
| 数字计数 | 进入视口一次性 600ms `easeOutQuart`；仅真实指标（72 万次 / 20 页面 / 26 云函数 / 5,909 题） |
| 按压 | `.btn` / 筛选 / 卡片 `:active translateY(1px) scale(0.985)`；松开回弹 |
| 指针高光 | 仅 `(hover:hover) and (pointer:fine)`：`--mx/--my` 暖象牙边缘光，透明度 ≤0.08；禁止霓虹/光斑 |
| 数据流脉冲 | 架构图 650ms/节点深松绿描边 + 单行解说，支持上一步 / 下一步 / 重播 / 停止；故障注入视角静态高亮故障路径 |
| 微音 | 默认静音；`tick/confirm/copy/alert/relay/switch/gate-block`，25–90ms、gain ≤0.06，Web Audio 实时合成，0 外部资源 |

**无障碍红线**：`prefers-reduced-motion: reduce` 下，入场/计数直接终态，共享转场退化为瞬时跳转，指针视差、按压位移、脉冲与闪烁关闭；演练台、脉冲演示、灯箱、故障点火后的状态仍可通过按钮与静态终态完成（不依赖自动动画）。任何交互不得只靠 hover 或纯颜色传达。

## 8. 布局与响应式

- 视口矩阵：`375 / 768 / 1280 / 1440`；≥1080 案卷为 `210px` sticky rail + 纸面正文；980 为顶栏视角胶囊收进 CommandBar 的断点；900 为 Bento 筛选布局切换点；640 为 Lab 03 双联堆叠与 Lab Tab 2×2 键帽断点；479 为移动端收口。
- 首页：Hero 双栏（左徽章/标题/4 触发键/速览条/CTA，右恒深色演练台），`align-items: start`；`1280×800` 下 `.hero__grid` 与完整演练台同屏；下方 X-Ray 单行 + 4 卡画廊 + stack + 联系。
- 移动端：导航保持单行（链接、速审、搜索、音效、主题全部可见或收进 CommandBar 可开）；演练台 SVG 用 `viewBox` 流体缩放；375 页签 2×2、无截断；CommandBar、治理矩阵、雷达表不得造成页面横向滚动；长串（邮箱、URL、hash）可断行。
- 工具栏（简历/案卷 rail）在 375px 换行成两行内收口，不出现横向溢出。

## 9. 打印（A4 纯净版）

- 简历：`@media print` 白底 `#fff`、文字 `#111`；深色主题同样生效；速审态的非粗体淡化（opacity ≤0.3）在打印时强制 `opacity: 1`、高亮底色清零；工具栏、`.no-print` 与 Toast 隐藏；输出 `resume-dark-print` 验证「深色主题下无隐形字」。
- 项目案卷：打印时隐藏 sticky rail、胶片灯箱、Tab 按钮与所有交互控制；强制四个 `[data-detail-pane]` `display: block`、难点全部展开、outro（边界与下一步）显示、蓝图高亮行保留左标条但不依赖深色底；白底黑字连续文档。
- 打印页不输出纯装饰动效与背景色块。

## 10. 文案语气

- 工程直白、动词开头、可验证；不用模板口号与夸张空词；不写说明书式废话（「点击这里查看」「本页面展示了…」）。
- 项目副标题与结论给硬约束与真实结果；数字注明口径与边界（未验证的不写成已证明）。
- 禁用升学应试、院校考核类表述以及「AI 模板口号」；演示性内容标注「本地纯前端实时演算 · 零外部请求 · 机制与数值源自真实仓库源码与离线仿真记录」。
- 页脚 Colophon：`Vue 3 · TS · 3 依赖 · v8.0`；OG 图与 `index.html` 标题/描述统一为「赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI」+ 30 秒速览定位。
- 门禁数随 `release-gate-v8.mjs` 实际最终计数同步：2026-12-28 默认全量（含 typecheck + build）为 **1218 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（耗时约 350s；29 张截图 + 2 份 A4 打印 PDF 留存 `test-results/v8/`）。后续改动需重跑门禁并同步本行与 `test-results/v8/report.md`、HANDOFF.md。
