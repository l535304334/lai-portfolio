# Portfolio vNext Design Proposal — «Dossier · 工程档案»

> 状态：**已批准并实施（v4.0.0，2026-07-26）** — 用户全权授权后按 B13 计划执行完毕；
> 实施偏差与验收数据见 RELEASE_NOTES_v4.0.0.md §偏差记录
> 作者角色：Creative Director / Principal Product Designer / Staff Frontend Engineer / Design System Architect
> 日期：2026-07-26
> 审计基线：**当前工作区实态**（v3.5.0 冻结提交 + 未提交的 v5 "Editorial Engineering" 半成品），非文档描述的 v3.5.0
> 不可动项：`src/content/**` 全部 Markdown 内容 · 内容管线（content.ts + 9 虚拟模块）· 路由与页面清单 · 运行时 3 依赖上限
> 本文批准后即成为 vNext 阶段唯一设计权威，取代 UI_REDESIGN_AUDIT.md §2-§6 与更早的 v3.5/v4-v7 视觉规范

---

# Part A — Design Audit（现状审计）

## A0. 一句话结论

**架构是一流的，内容是真诚的，视觉方向（做减法）是对的——但它只做到了"没有噪音"，还没做到"有身份"；且减法执行烂尾在组件层，全站最重要的两类页面（项目详情、面试）此刻处于视觉破损状态。**

三个必须解决的核心张力：

1. **克制 vs 平庸**：v5 删掉了所有特效后，剩下的是"干净的通用感"——像 Linear/Vercel 的无名模仿者，缺少属于赖睿轩的可记忆识别物。
2. **主张 vs 证据**：网站的内容灵魂是"证据链"（压测数据、方案对比、复盘），但视觉系统没有为"证据"设计专属表达——数字、图表、代码、指标的展示语言与普通文本无差别。
3. **30 秒 vs 2000 字**：导师只有 30 秒，而项目详情页是 2000 字长文，没有摘要层。信息深度是资产，缺的是入口坡度。

## A1. 信息架构

**做对的**：7 页 IA 尺寸恰当，无赘余页面；「面试准备」是同类作品集中罕见的差异化资产（直接回答"面试官会问什么"）；项目详情的「背景→架构→决策→复盘」结构天然符合导师阅读逻辑；简历页可打印（复试材料场景，真实价值）。

**问题**（按影响排序）：

| # | 发现 | 证据 | 影响 |
|---|---|---|---|
| IA-1 | 项目详情无 30 秒摘要层，正文即长文 | ProjectDetail.vue 结构 | 时间贫困的导师在最有料的页面流失 |
| IA-2 | 能力主张与项目证据断链：Skills 说"主力使用"，但不指向哪个项目证明它 | Skills.vue / skills/index.md | "证据优先"的内容哲学没有贯穿到最该贯穿的页面 |
| IA-3 | ⌘K CommandBar 已建成但零可发现性（无任何视觉提示） | CommandBar.vue 仅监听键盘 | 为面试官准备的高级交互，面试官不知道存在 |
| IA-4 | Home 成长轨迹底部数字与 Hero 证据条部分重复 | Home.vue:229 vs HeroSection stats | 稀释数字的锋利度 |
| IA-5 | 每路由缺独立 meta description（仅 title 切换） | router/index.ts afterEach | SEO 与分享摘要弱 |
| IA-6 | About 与 Resume 存在 facts/traits 内容重叠 | 两页 frontmatter | 可接受，列为观察项不动 |

## A2. UI Design

| # | 发现 | 证据 |
|---|---|---|
| UI-1 | **P0：两套视觉语言并存，10 个组件破损渲染**。`components/project/*`（8 个）+ `components/interview/*`（2 个）+ code-theme.css 消费 7 个已删除的变量（--glass-bg/border/blur、--glow-accent/spread、--inset-bevel(-strong)），声明整条失效 → 项目详情与面试卡片当前**无背景、无边框、无阴影** | grep 103 处残留 / tokens.css 无定义 |
| UI-2 | Amber 实心按钮 + 白字对比度 3.19:1，不达 WCAG AA（4.5:1） | TECHNICAL_DEBT §1.2，v5 未解决 |
| UI-3 | Amber 作为大面积填充色（.btn--primary）有"营销模板"气息，与"工程档案"人设错位 | global.css:194 |
| UI-4 | 中文正文行高 1.6 偏紧（CJK 长文舒适区 1.7-1.8）；负字距无 CJK 例外规则（中文显示层大字距负值会挤压重心） | tokens.css --leading-normal / --tracking-* |
| UI-5 | 截图展示无系统：ProjectCover 是破损玻璃框，截图与正文无"图版"关系 | ProjectCover.vue |
| UI-6 | 页面骨架（页眉、卡片、标签）已统一到规范类，质量好——保留 | global.css .page__header/.card/.tag |

## A3. UX

**好**：720px 阅读宽度、`<details>` 原生折叠、scroll-spy 分类导航、向下滚动隐藏 Nav、暗色模式防闪烁、打印简历。
**问题**：长文页无摘要与"预计阅读时间"类导读；键盘用户无 skip-link；CJK 行高见 UI-4；破损组件造成的层级消失使详情页目前"看起来像未写完的 HTML"。

## A4. Motion

现有 reveal/stagger 基础设施是**工程级的**（IntersectionObserver + 双重降级 + reduced-motion + fill-mode 级联修复注释，能看出真功夫），页面 fade 克制正确，v5 对 tilt/parallax/magnetic/countup 的处决正确。缺口只有两处：**没有一个属于品牌的签名动效时刻**（全部动效都是通用入场）；主题切换外的关键反馈（如 ⌘K 唤起）已够用。结论：动效层保留 95%，只加不超过 2 个签名时刻。

## A5. 品牌

| # | 发现 |
|---|---|
| BR-1 | 无成文的品牌概念。Amber + Geist + mono 注释风是事实资产，但没有一句能被记住的"这是谁的网站" |
| BR-2 | LogoMark「光斑字母 L」是 v4 发光时代的遗产，与 v5 反发光纪律自相矛盾 |
| BR-3 | 成长轨迹（rail + 节点）是全站最有叙事力的图形母题，但只出现在 Home 一处，未被升格为品牌识别物 |
| BR-4 | 无 og:image —— 分享出去是零识别 |

## A6. Design System

tokens.css v5 本体干净、纪律成文（7 条硬规则 + "未引用即删除"条款）——这是好底子。破口在：组件层违宪（UI-1）；缺少为"证据"服务的原语（figure 图版 / metric 指标 / kbd 键位 / 证据链 chip）；`.card-accent` 工具类服务的 ProjectCard 已被删除，成死类；断点仅注释（可接受）。

## A7. Frontend Engineering

**资产**：TS strict 全开、构建时内容管线、路由级分包、字体自托管子集、passive 监听、IO 惰性观察。typecheck 与 build 当前均绿。
**债务**：6 个死 composables（useCountUp/useTilt3d/useMagneticHover/useMouseSpotlight/useParallax/useScrollProgress）；`content/decisions/love-letter.md`、`exam-system.md` 已被 frontmatter 取代成死内容；CLS 0.3756（字体无 preload）；Playwright 门禁（163 断言）基于 v3.5.0 DOM，对新 UI 必然大面积失效；无 ESLint/Prettier/CI；ProjectDetail 三项目 HTML 打进单 chunk（gzip 15.75KB，可接受，仅记录）。

---

# Part B — vNext 设计方案

## B1. 总体设计理念

### 概念：«Dossier · 工程档案»

**这个网站不是关于赖睿轩的海报，而是一位严谨工程师为自己的工作建立的档案——恰好排版精美。**

设计哲学一句话：**Claim less, prove more.（少主张，多证据。）**

三根支柱：

1. **证据密度（Evidence Density）**——数字、代码、图表、对比、复盘拥有专属视觉语言，永远比形容词更醒目。
2. **编辑级排版（Editorial Typography）**——层级全部由字号/字重/alpha/间距承担，纸质技术档案的秩序感。
3. **工程材质（Engineered Surface）**——发丝线、mono 元数据、精密圆角、实色层叠。像一份被认真装订的图纸，不像一张被美化的网页。

### 30 秒剧本（一切设计决策的验收标尺）

| 时间 | 导师看到什么 | 得出什么判断 |
|---|---|---|
| 0-3s | 首屏瞬时加载，纯净画布 + 精确排版 | "有审美，不业余" |
| 3-10s | 一句价值主张 + 副标题三项目概览 | "方向清楚：后端/分布式" |
| 10-20s | 真实分布式锁代码图版 + 证据条（218 文件 · 97 接口 · 100×20 压测） | "有真东西，不是嘴上说" |
| 20-30s | 滚动进入成长轨迹：三阶段 rail 叙事 | "有成长弧线，值得深聊" |

### 与 v5 的关系（诚实声明）

v5 的"减法诊断"完全正确，其 token 底盘被 vNext **吸收为地基**；vNext 增补的是 v5 缺失的另一半：**品牌身份 + 证据表达 + 阅读坡度**。这不是推翻，是完成——但完成的方式是按 vNext 系统重新设计组件层，而非给 v4 残骸打补丁。

## B2. Brand Direction

**品牌母题：轨迹（The Trajectory）**。一条发丝垂直线 + 编号节点，既是成长叙事（模仿→独立交付→工程化→分布式），也是全站导航语言。

五个识别物（Recognition Devices，配额制管理）：

| 识别物 | 表达 | 出现位置（配额） |
|---|---|---|
| R1 轨迹线 | 发丝 rail + mono 编号节点，当前节点 Amber 实心 | Home 成长轨迹（完整）+ Skills 学习路线（呼应）；仅 2 处 |
| R2 琥珀记号笔 | Amber 只做"考官划重点"：链接、当前态、每屏至多 1 个关键数字 | 全站语义色纪律（每页装饰性 ≤2） |
| R3 mono 索引层 | `// 01` eyebrow、日期戳、commit hash、`fig. 01` 图注 | 全站元数据层 |
| R4 图版系统 | 截图/图表统一进发丝框 + mono 图注（论文图版式） | 所有视觉证据 |
| R5 发丝线 | 1px alpha 边是唯一的分隔与容器语言 | 全站 |

**LogoMark 改造**：保留字母 L 与圆形容器，删除"光斑"概念 → 新定义：**L + 右下角一枚 Amber 节点**（轨迹线上的一个点），与 R1 母题同构。favicon 同步。

**品牌语声（Voice）**：第一人称、数据先行、零形容词通胀——不写"精通高并发"，写"100 订单 × 20 司机压测，零重复分配"。现有内容已是这个声音，视觉必须匹配它。

## B3. Visual Language

- **画布**：纯白 #fff / 纯黑 #000 两极；surface 三阶实色（bg → surface → elevated）；禁渐变、玻璃、发光、噪点、极光（v5 宪法继承）。
- **深度**：发丝边 + 实色层叠 + 极轻外阴影（sm/md/lg/xl 四档）；backdrop-blur 全站仅 NavBar 滚动态与 CommandBar 遮罩两处功能性使用。
- **秩序**：每个 section = mono eyebrow + 标题 + 发丝底线；正文页像论文，结构页像图纸。
- **图版**：一切截图与图表进 FigureFrame（发丝框 + surface 底 + `fig. NN` mono 图注），全站图像从"贴图"升格为"档案图版"。
- **代码**：始终深色（#0a0a0a 底），行号、发丝边、无斜切内阴影（v4 遗产废除），是页面上的"档案原件"。

## B4. Color Strategy

核心变化两条：**① 文本级 Amber 分双档修复对比度；② 实心主按钮从 Amber 填充改为墨色填充（Ink Button）**。

### Token 定义（tokens.css 变量名全部保留，仅调值/少量新增）

| Token | Light | Dark | 用途 |
|---|---|---|---|
| --color-bg | #ffffff | #000000 | 画布 |
| --color-surface | #fafafa | #0a0a0a | 一层容器 |
| --color-surface-elevated | #ffffff | #141414 | 二层容器/弹层 |
| --color-border / -strong | rgba(0,0,0,.08 / .14) | rgba(255,255,255,.12 / .22) | 发丝线两档 |
| --color-text-primary/secondary/muted | #0a0a0a / 65% / 40% | #fafafa / 68% / 42% | 文字三阶 |
| **--color-ink**（新） | #0a0a0a | #fafafa | 主按钮填充 |
| **--color-on-ink**（新） | #ffffff | #0a0a0a | 主按钮文字 |
| --color-accent（交互文本） | **#b45309**（对白 6.3:1 ✓AA） | #f59e0b（对黑 ~10:1 ✓） | 链接、可点文字 |
| **--color-accent-mark**（新，非文本记号） | #d97706 | #f59e0b | rail 节点、下划线、高亮数字、accent line |
| --color-accent-light | rgba(217,119,6,.08) | rgba(245,158,11,.12) | hover/选中底 |
| 状态色 success/warning/error/info | 沿用 | 沿用 | 语义/图表 |
| Interview 四分类色 | 沿用 | 沿用 | 分类点/边 |

**使用宪法**：大面积只有 bg/surface；Amber 永不做大面积填充；每页装饰性 Amber ≤2 处、每屏被高亮的"关键数字" ≤1 个；文字对比一律 ≥4.5:1（大字 ≥3:1）。

## B5. Typography

字体不变：**Geist Sans（400/500/600）+ Geist Mono（400/500）自托管**，中文落系统栈（PingFang SC / Microsoft YaHei），不加载任何中文 webfont。

| 角色 | Token | 值 | 说明 |
|---|---|---|---|
| Hero | --text-hero | **clamp(2.75rem, 1.5rem + 4vw, 4.5rem)** | 由固定 80px 改流体，44→72px |
| H1 | --text-4xl | 2.5rem | 页标题 |
| H2 | --text-3xl | 2rem | 章节（带 `// NN` 编号） |
| H3 | --text-2xl→xl | 1.5 / 1.25rem | 卡片标题 |
| 正文 | --text-base | 1rem | |
| 导语 | --text-lg | 1.125rem | subtitle |
| 图注/eyebrow | --text-caption | 0.8125rem mono | |
| micro | --text-xs | 0.75rem mono | tag/元数据 |

**CJK 规则（新增，vNext 的排版专业度所在）**：
- 行高：`--leading-prose: 1.75`（新增，Markdown 长文正文用）；UI 短文本维持 1.6；标题 1.15；Hero 1.1。
- 字距：负字距只施加于拉丁/数字为主的显示层（-0.03em）；**中文显示层字距上限 -0.01em，正文 0**（收敛现有 --tracking-hero -0.04em 的 CJK 挤压）。
- 数字：所有指标启用 `font-variant-numeric: tabular-nums`（Geist Mono 数字列对齐）。
- mono 教义：只用于元数据/编号/代码/数字，永不排正文。

## B6. Grid System

- 容器：1200px max，两侧 24px；阅读列 720px（--content-max-width，沿用）。
- 心智网格：桌面 12 列 / 平板 6 / 移动 4，24px gutter（实现仍用各组件 grid/flex，不引框架）。
- **Rail 列**：≥1024px 时结构页（Home 成长轨迹、Skills 路线）左侧保留 80px 轨迹列；<1024px 收窄为 40px（现有响应式行为规范化）。
- 断点：640 / 768 / 1024 / 1280（硬编码，token 只作注释——沿用）。

## B7. Spacing System

4px 基线 12 级 token 沿用。新增语义别名并全站贯彻：

- `--space-section: clamp(4.5rem, 3rem + 4vw, 7rem)`（区块间，流体化）
- `--space-block: 3rem`；`--space-item: 1.5rem`
- 节奏规则：**区块分隔 = 发丝线 + 留白，永不用换背景色分区**（网格底纹 Hero/Footer 两处除外）；桌面单屏内容块 ≤1.5 个（信息密度上限）。

## B8. Motion System

**教义：动效是确认，不是表演。** 现有 reveal/stagger 基础设施（data-reveal 协议 + IO + 双降级）**原样保留为核心**。

| 场景 | 规范 | 状态 |
|---|---|---|
| 页面切换 | fade + 4px，150/250ms | 沿用 |
| 模块入场 | data-reveal 四方向 500ms ease-out，once | 沿用 |
| 列表错峰 | stagger 60/80/120ms | 沿用 |
| hover | 颜色/边框 150ms + 位移 ≤2px | 沿用 |
| 主题切换 | View Transitions API + 降级 | 沿用 |
| **S-1 轨迹绘制**（签名 ①） | rail 线首次入视口 scaleY 0→1，600ms，随后节点按序 stagger | 新增，仅 R1 两处 |
| **S-2 记号笔划线**（签名 ②） | 被高亮的关键数字入场时 Amber 下划线 scaleX 0→1，350ms | 新增，每屏 ≤1 |
| 处决名单 | tilt / parallax / magnetic / spotlight / countup / typing / glow-pulse / shimmer / float | 维持死刑 |
| reduced-motion | 全部动效（含 S-1/S-2）降级为直接可见 | 沿用机制 |

新增 token：`--duration-draw: 600ms`。签名动效均为 transform-only，compositor 安全。

## B9. Component System

三层结构 + 全量处置清单：

**Tier 1 · 全局原语（global.css 规范类）**
`.btn`（**primary=Ink 实心** / ghost 发丝 / link）、`.card`、`.tag`、`.surface(--elevated)`、`.page__header 家族`、`.link-underline`、**新增：`.figure`（图版框+图注）、`.metric`（tabular 指标对）、`.kbd`（键位帽）、`.evidence`（证据链 chip：mono 小箭头 + 目标名）**。删除：`.card-accent`（服务对象已亡）。

**Tier 2 · 模式组件（Vue）** — 处置表：

| 组件 | 处置 | 要点 |
|---|---|---|
| ProjectHeader / MetricCard / DecisionSection / RetrospectiveSection / ProjectNav / ProjectCover / MarkdownContent / ArchitectureDiagram | **按 vNext 重设计**（同时清零 undefined 变量） | 详见 B10 项目详情页 |
| InterviewQuestion / InterviewCategory | **按 vNext 重设计** | 档案化问答卡 |
| code-theme.css | 重写 | 深色档案原件风，去斜切 |
| NavBar / Footer / HeroSection / ContactSection / CommandBar / ThemeToggle / BackToTop / Skeleton / StateViews / WorkflowDiagram | **对齐微调** | 已基本合规 |
| LogoMark | 重设计 | B2 新定义（L + 节点） |
| **FigureFrame（新，唯一新增组件）** | 新建 | 截图/图表图版；ProjectCover 并入其 detail 变体 |
| useCountUp / useTilt3d / useMagneticHover / useMouseSpotlight / useParallax / useScrollProgress | **删除** | 零引用死代码 |
| content/decisions/love-letter.md、exam-system.md | **删除** | 已被 frontmatter.decisions 取代 |

**状态契约**：每个可交互组件必须定义 hover / focus-visible / active / disabled 四态；焦点环统一 `2px accent outline + 2px offset`（沿用）。

**抽象纪律**：本轮唯一新组件是 FigureFrame（≥4 处真实复用）。PageHeader 维持工具类契约不组件化（YAGNI）。

## B10. 页面改版方案（现状 → vNext → 为什么）

### 1) Home
- **Hero**：文案保留（"把并发问题变成可验证的工程方案"）；标题改流体字号；CTA 改 Ink 实心 + ghost GitHub；右侧分布式锁代码卡升格为 `fig. 01` 图版（mono 图注"distributed-lock.ts · 江南出行"）；4 项 stats 重排为**证据条**（tabular 数字 + 其中 1 个 Amber 记号）。*为什么：0-20s 剧本全部在首屏完成。*
- **成长轨迹**：现有垂直 rail 结构保留，接入 S-1 轨迹绘制签名动效；卡片统一 .card；featured（江南出行）只用 Amber 左节点 + 描边标识；底部重复数字行删除（IA-4）。*为什么：这是品牌母题的主舞台。*
- **Contact**：压缩为单行邀请 + GitHub/Email 两链接。

### 2) ProjectDetail（导师价值最高的页面，重构阅读坡度）
新阅读顺序：**案卷头（`// CASE 03` + 标题 + meta 行）→ TL;DR 摘要块（新增，3-4 条：问题/方案/结果数字，30 秒读完）→ 指标条（重设计 MetricCard：发丝卡 + tabular + 至多 1 个 Amber 记号）→ fig. 封面截图（FigureFrame）→ 正文（MarkdownContent 重设计：`// NN` 章节编号保留、prose 行高 1.75、核心功能列表卡片化改发丝极简版）→ 架构图（去玻璃：白/黑底发丝节点 + 分类左边色保留 + 图例）→ 技术决策对比（方案卡并排，chosen = Amber 左边 +「已选」tag，无 glow）→ 复盘三栏（✓/△/→ 语义记号 + 发丝卡）→ 前后案卷导航**。
*为什么：结构即论文（摘要→数据→图版→正文→讨论→结论），是导师最信任的文体；同时一次性消灭全部破损组件。*
*依赖：TL;DR 需为 3 个项目各写 3-4 条摘要（frontmatter 新增可选 `abstract` 字段，无则不渲染——渐进迁移模式沿用）。*

### 3) Skills
三档卡片网格保留（"主力使用/项目实战/学习中"的诚实词汇是资产）；**每个分类卡尾部新增证据链**：`.evidence` chip 指向证明项目（如 `→ 江南出行`，路由跳转）；学习路线 rail 对齐 R1 呼应版（S-1 动效第二处）。*为什么：修复 IA-2，"能力矩阵"变"证据矩阵"——全站哲学在此闭环。*
*依赖：skills/index.md 各 category 新增可选 `proof: [slug]` 字段。*

### 4) Interview
IA 与交互全保留（sticky scroll-spy + 原生 details）。问答卡档案化重设计：`Q07` mono 编号、考察点/回答思路/关键词三段式发丝 callout（去 glow/玻璃）、分类色仅用于导航点与卡左边。*为什么：这是差异化王牌，只需换上正装。*

### 5) AiPractice
结构保留；表格/角色卡/案例卡全部发丝化；人=Amber、AI=Slate-Blue 语义色保留；WorkflowDiagram U 形流程去装饰对齐。

### 6) Resume
结构化卡片与打印 CSS 保留（真实场景资产）；下载按钮改 Ink；成就编号 mono 化；featured 经历 Amber 左边保留（S3 配额内）。

### 7) About
内容板块全保留；引言/价值观/方法论卡对齐发丝系统；引言 Amber accent line 保留（S3 配额内）。

### 8) NotFound
超大 mono 404 + 排版层级，已合规，仅对齐微调。

### 9) NavBar / Footer / 全局
- NavBar：滚动 blur 与藏显保留；**新增 ⌘K 提示帽**（desktop：`.kbd` 样式小徽标，点击亦可唤起——修复 IA-3）；active 下划线沿用。
- Footer：档案版权栏保留（© · 最后更新 · Built with · commit hash——这行 mono 元数据是品牌资产）；网格底纹保留。
- 全局：**新增 skip-link**（跳到主内容）；每路由 meta description（router afterEach 同步，修复 IA-5）。

## B11. 与当前版本相比的提升

| 维度 | 当前（工作区实态） | vNext |
|---|---|---|
| 视觉完整性 | 10 组件破损（undefined 变量） | 全站单一系统，grep 零残留 |
| 品牌 | 无成文概念，识别物碎片化 | «Dossier» 概念 + 5 识别物 + 2 签名动效 + 新 LogoMark |
| 30 秒转化 | 证据分散、详情页无摘要 | 30 秒剧本贯穿首屏；TL;DR 摘要层 |
| 证据表达 | 数字/截图与普通文本同权重 | figure/metric/evidence 专属原语；主张→证据可跳转 |
| 无障碍 | Amber 按钮 3.19:1；无 skip-link | Ink 按钮 + 双档 Amber，全站 ≥4.5:1；skip-link |
| CJK 排版 | 行高 1.6、负字距无例外 | prose 1.75、CJK 字距规则、tabular-nums |
| 性能债 | CLS 0.3756（无 preload） | 字体 preload（sans-400 + mono-400）目标 CLS <0.1 |
| 可发现性 | ⌘K 隐身 | Nav 键位帽入口 |
| 代码健康 | 6 死 composables、死内容文件、死类 | 全部清除；组件层与 token 宪法一致 |
| SEO | 仅 title 切换、无 og:image | 每路由 description + og:image |

## B12. 风险分析

| 风险 | 概率 | 影响 | 缓解 |
|---|---|---|---|
| 未提交工作区体量大，重构叠加后不可回滚 | 高 | 高 | **Phase 0 先固化基线 commit**（需你批准 git 操作），之后每 Phase 一个原子 commit |
| 范围蔓延（"顺手再改点"） | 高 | 中 | 本文批准后即冻结 scope；Phase 1 结束冻结 token 值；新想法进 backlog 不进当期 |
| 全站视觉回归面广 | 中 | 中 | 每 Phase 双主题逐页目检清单 + `grep -r "glow\|glass\|inset-bevel" src` 零残留门禁 |
| Playwright 门禁与新 DOM 失配 | 确定 | 中 | Phase 4 重写断言（对新 DOM），期间以 typecheck+build+目检为门禁 |
| TL;DR/证据链需要新文案 | 确定 | 低 | 列为 B14 决策点；字段全部可选，无文案则优雅缺省（fallback 模式沿用） |
| 性能回退 | 低 | 中 | 预算硬线：主包 gzip <50KB、零新运行时依赖、动效 transform/opacity-only |
| 与 LOCKED 文档冲突 | 确定 | 低 | 依 AI_RULES §8 显式披露：v3.5 维护模式与 LOCKED 设计规范由你本次授权取代；Phase 4 全量同步文档，消除"文档即谎言" |

## B13. 实施计划

| Phase | 范围 | 门禁（全过才进下一阶段） | 预估 |
|---|---|---|---|
| **P0 基线固化** | ① 现工作区打包为一个 WIP 基线 commit；② 删除 6 死 composables + 2 死内容文件 + .card-accent（独立 commit） | typecheck ✓ build ✓（纯删除，零视觉变化） | 0.5 会话 |
| **P1 系统层** | tokens vNext 值收敛（ink/accent 双档/leading-prose/流体 hero/duration-draw）；global.css：Ink 按钮、.figure/.metric/.kbd/.evidence；字体 preload；skip-link；NavBar ⌘K 帽；LogoMark 重设计 | typecheck ✓ build ✓ 双主题首页目检 ✓ CLS 本地复测 | 1 会话 |
| **P2 案卷重设计**（视觉主战役） | ProjectDetail 全家 8 组件 + Interview 2 组件 + code-theme.css 按 B10 重设计；FigureFrame 新建；TL;DR/摘要块（有文案则渲染） | typecheck ✓ build ✓ `grep glass/glow/bevel` = 0 ✓ 3 项目页 + 面试页双主题目检 | 1.5-2 会话 |
| **P3 页面精修** | Home（证据条/S-1/S-2/删重复行）、Skills 证据链、AiPractice/Resume/About/NotFound 对齐、每路由 meta description | typecheck ✓ build ✓ 全 8 页双主题目检 ✓ 每页 Amber ≤2 审计 | 1 会话 |
| **P4 硬化发布** | 320-1920 六档响应式扫描；a11y 扫描（对比度/焦点序/aria）；重写 Playwright 门禁；og:image；文档全量同步（README/ARCHITECTURE §8/HANDOFF/TECHNICAL_DEBT/本文标记已实施）；版本 4.0.0 + release commit + tag | 新门禁全绿 ✓ 线上 CWV 复测 ✓ 你验收 ✓ | 1 会话 |

Git 纪律：每 Phase 结束经你确认后 commit（`feat(vnext-pN): …`）；全程不 push，发布节点由你决定；master 规则不变。

## B14. 需要你决策的 5 个问题

1. **品牌概念**：«Dossier · 工程档案»方向是否认可？（影响 B2-B10 全部）
2. **Ink 按钮**：主按钮从 Amber 实心改墨色实心（顺带根治 WCAG 债）——接受吗？
3. **内容增量**：TL;DR 摘要（3 项目 × 3-4 条）与 Skills 证据链（category→项目映射）需要少量新 frontmatter 字段与文案。文案我起草、你审定，可以吗？
4. **P0 git 授权**：是否批准"现工作区固化为 WIP 基线 commit"？（不 push，仅本地，可随时 revert）
5. **og:image**：用代码生成一张 1200×630 品牌图（黑底 + 轨迹母题 + 名字/方向），还是你另供素材？

## B15. 附：验收标准（vNext Definition of Done）

- `vue-tsc --noEmit` 0 错误；`vite build` 通过；主包 gzip <50KB；运行时依赖仍为 3
- `grep -rE "glow|glass|inset-bevel|aurora|shimmer" src/` 零残留（归档目录除外）
- 每页装饰性 Amber ≤2；每屏高亮数字 ≤1；文本对比全站 ≥4.5:1（大字 ≥3:1）
- reduced-motion 下零动画残留；键盘可完整走通全站（skip-link → nav → 内容 → footer）
- 双主题逐页目检通过；320/375/768/1024/1440/1920 无横向溢出
- 新 Playwright 门禁全绿；线上 LCP <2.5s、CLS <0.1
- 文档与代码零脱节（HANDOFF SNAPSHOT 反映真实状态）
