# UI/UX 全面升级 — 接手审计与改造方案

> 接手 Agent：企鹅（Kimi K3） · 日期：2026-07-26
> 范围：全站设计系统 + 8 页面 + 23 组件 + 动效体系
> 约束：Markdown SSOT / 虚拟模块 / 路由 / 内容结构 一字不动

---

## 1. 项目现状审计

### 1.1 当前真实状态

工作区处于 **v3.5.0（已冻结，Developer Academic 风格）→ v4（未提交半成品，"System as Artifact"）之间**。

文档（ARCHITECTURE.md / PROJECT_STATUS.md）仍描述 v3.5.0 冻结态；
`tokens.css` 已自称 "UI Redesign v4"，声明了正确的克制方向，
但同一文件后半段和全部组件实际堆了一整套互相矛盾的"丰富视觉系统"。

**一句话结论：架构是健康的，内容源是干净的，但视觉层处于两套方向打架的半成品状态——不是"再加点什么"能解决的，必须做一次减法重构。**

### 1.2 真实问题清单（按严重度）

#### P0 — 结构性问题

| # | 问题 | 证据 | 性质 |
|---|---|---|---|
| P0-1 | **设计系统自相矛盾** | tokens.css 头 7 行声明"渐变玻璃拟态零用"，同文件后 1/3 定义 aurora/glow/glass/mesh/3D/parallax/magnetic/spotlight 全套 token；global.css 682 行同时实现两套 | 结构问题（方向未定） |
| P0-2 | **强调系统失效** | 几乎每个组件都有 amber glow：标题 text-shadow glow、卡片 box-shadow glow、tag hover glow、节点 glow、数字 glow。当一切都是强调时，没有强调 | 结构问题（语言无约束） |
| P0-3 | **动效两套体系打架** | motion.css 的 reveal 体系（工程化、有降级）之外，另有 magnetic/tilt/parallax/spotlight/countup/typing/glow-pulse/shimmer/float/aurora 等 10+ 种各自为政的动效；页面过渡在 DefaultLayout.vue 和 global.css 重复定义且冲突 | 结构问题 |
| P0-4 | **组件体系缺位** | 23 个组件 + 8 个 composable，但按钮/卡片/标签这些真正高频的元素没有统一样式——`.hero__cta`、`.growth__tag`、各页 card 全是各自 scoped CSS 重写的特例。"组件配额制"教条抑制了该做的抽象 | 结构问题 |
| P0-5 | **字体双载** | index.html 从 Google Fonts 加载 Inter + JetBrains Mono；fonts.css 又自托管 Geist Sans/Mono 5 个 woff2。tokens 以 Geist 优先 → Inter/JetBrains 纯白下载，拖慢 FCP、增加 CLS | 工程问题 |

#### P1 — 视觉/体验问题

| # | 问题 | 证据 |
|---|---|---|
| P1-1 | 首屏特效堆叠：Hero 一屏同时有 aurora 漂移 + 固定光斑 + 网格 + 玻璃代码卡 + 3D 倾斜 + glare + 磁吸按钮 + 数字 countup + 视差 + 逐行打字 + 光标闪烁 + 滚动 bob — **11 种效果争夺注意力**，"我是谁"反而被淹没 | HeroSection.vue 503 行 |
| P1-2 | 每个页面都有两个 aurora 光斑 + 玻璃 header + glow accent line（global.css `.page::before/::after`、`.page__header`）→ 页面之间"像同一个产品"是靠同一种噪音，不是靠同一套层级 | global.css |
| P1-3 | 全站噪点层 + 鼠标光斑层（body::before/::after）— 内容未动，氛围先行，移动端纯浪费 | global.css |
| P1-4 | Skills 页 846 行、全特效（glass/glow/gradient/drop-shadow），是全站"好看但不成套"的典型 | Skills.vue |
| P1-5 | backdrop-filter 滥用（卡片、header、tooltip、badge 全在用），移动端掉帧；blur(80px) 光斑在低端机是 GPU 负担 | 全站 |
| P1-6 | 中文 fallback 声明了 'Noto Sans SC' 但从未加载 → 中文实际落到系统字体，设计预期与真实渲染不符 | tokens.css / index.html |

#### P2 — 工程/维护问题

| # | 问题 |
|---|---|
| P2-1 | `--bp-*` 断点 token 定义了但 CSS 媒体查询用不了变量 → 无效 token，断点仍硬编码 768/1024/1280 |
| P2-2 | 文档（ARCHITECTURE/PROJECT_STATUS）描述 v3.5.0，代码是 v4 半成品 → 文档即谎言 |
| P2-3 | `--inset-bevel` 双内阴影在纯白 surface 上几乎不可见，却被 20+ 处引用 → 为不可见的效果付维护成本 |
| P2-4 | 8 个 composable 中 5 个（magnetic/tilt/parallax/spotlight/countup）服务的正是要删除的特效 |
| P2-5 | brand-foundation/ 15 个 HTML 原型是设计探索产物，方向已被本次方案取代 |

### 1.3 可保留的部分（不动）

- **架构**：Markdown SSOT + 8 虚拟模块 + 构建时 Shiki — 优秀，零改动
- **内容**：`src/content/**` 全部 Markdown — 一字不动
- **路由 / 页面清单 / DefaultLayout 结构** — 不动
- **token 变量名** — 全部保留（值重定义），组件无需改变量引用
- **工具类名**（.page / .page__header / .page__eyebrow / .page__subtitle / .mono / .container）— 保留名字，重定义实现
- **motion.css 的 reveal/stagger 体系** — 工程化良好，保留为核心动效
- **Geist 自托管字体** — 保留，删掉 Google Fonts 双载
- **Amber 品牌色 + 暗色模式机制 + reduced-motion 机制** — 保留
- **主题防闪烁脚本 / SEO meta / useTheme / useScrollReveal** — 保留

### 1.4 表面问题 vs 结构问题

| 表面问题（改 CSS 即可） | 结构问题（要先定方向） |
|---|---|
| glow 太多、玻璃太滥、光斑太吵 | 设计语言没有单一权威方向 → 本方案 §2 定方向 |
| Skills 页过重 | 缺基础组件规范（按钮/卡片/标签）→ §3 补 |
| 移动端特效浪费 | 动效没有"功能性 vs 装饰性"分级 → §5 分级 |

### 1.5 风险最高的改动

| 改动 | 风险 | 缓解 |
|---|---|---|
| tokens.css 值变更 | 全站视觉变化 | 变量名全保留；git 一次一 commit 可回滚 |
| global.css 删特效类 | 组件若引用会失效 | 先全仓搜索引用，同步清理 |
| 组件删 glow/glass | 视觉"变淡"的心理落差 | 用排版/间距/层级补回高级感，非靠发光 |
| 删 composable 引用 | 模板解绑遗漏 → 运行时警告 | typecheck + build + 逐页人工核对 |

---

## 2. 设计升级总方案

### 2.1 方向：Editorial Engineering（编辑级工程感）

tokens.css 头部声明的克制路线本身就是正确答案，本次改造 = **真正执行它，把矛盾的另一半删掉**。

| 维度 | 规则 |
|---|---|
| 画布 | 纯白 `#fff` / 纯黑 `#000` 两极，surface 用实色分层，不用渐变 |
| 层级 | 用 alpha 文字（100/65/40%）、字重（≤600）、字号建立，不用发光 |
| 强调 | 每页 Amber 至多 2 处；其余靠排版。强调色从"装饰"回归"语义"（链接、CTA、关键数字） |
| 深度 | 发丝边（1px alpha 边）+ 实色层叠 + 极轻外阴影；删 inset-bevel 滥用、删 backdrop-filter（仅 Nav 保留功能性 blur） |
| 材质 | 零玻璃、零极光、零噪点、零鼠标光斑 |
| 圆角 | 2/4/6/8 工业精密，全站统一 |
| 字体 | Geist Sans/Mono 自托管单一来源；中文落系统字体栈（删除虚假的 Noto Sans SC 声明） |
| 动效 | 一个体系：reveal（滚动入场）+ fade（页面切换）+ 150/250ms 微交互。装饰性动效全删 |

### 2.2 改造顺序（先系统，后页面，再细节）

1. **tokens.css**：保留全部变量名，删除"丰富视觉系统"段，值按 §2.1 收敛
2. **global.css**：删噪点/光斑/aurora/glass/glow/shimmer/float/3D 工具类；`.page`/`.page__header` 改克制实现；新增 `.btn`/`.card`/`.tag` 全局规范；统一页面过渡（消除 DefaultLayout 重复定义）
3. **index.html**：删 Google Fonts 双载
4. **组件 23 个**：逐个删 glow/glass/特效，统一到 `.card`/`.btn`/`.tag` 规范；解绑 5 个装饰性 composable
5. **动效收口**：motion.css 保持 reveal 核心；Hero 入场并入统一体系
6. **验收**：typecheck / build / 逐页视觉核对 / 响应式 / 性能

### 2.3 明确降级/删除清单（及理由）

| 删除 | 理由 |
|---|---|
| aurora / glow / glass / mesh / spotlight / noise / shimmer / float / tilt / magnetic / parallax / countup / typing 光标 | 装饰性特效，与克制方向冲突，移动端负收益 |
| 标题/数字的 text-shadow glow | 层级应靠字号字重，不靠发光 |
| inset-bevel 双内阴影 | 浅色下不可见，深色下滥用 |
| Google Fonts (Inter/JetBrains) | 与自托管 Geist 双载 |
| `.page::before/::after` 光斑 | 每页两个 blur(80px) 光斑 = 全站视觉噪音 |
| composables: useMagneticHover / useTilt3d / useParallax / useMouseSpotlight / useCountUp | 服务对象已删除（保留文件或删除视引用清理结果） |
| brand-foundation/ | 设计探索产物，归档不删（非本次范围，保留在仓内） |

### 2.4 保留的"少数派效果"

- NavBar 滚动 backdrop-blur（功能性：内容滚动其下时需要可读性）
- Hero 网格底纹（品牌锚点，全站仅 1 处）
- Footer 网格底纹（与 Hero 呼应，仅 1 处）
- 代码逐行入场（Hero snippet，有叙事价值，降级保留为简单 fade）
- scroll reveal + stagger（全站统一入场语言）
- hover：颜色/边框/位移 ≤2px 的微反馈

---

## 3. 设计系统定义（v5 目标态）

详见改造后 `src/styles/tokens.css` 头部注释（SSOT）。要点：

- **色彩**：bg/surface/surface-elevated 三阶实色；border 两阶 alpha；text 三阶 alpha；accent 单一 Amber + light/strong/on 三态；success/warning/error/info 语义色
- **字体**：--font-body / --font-mono 两族；--text-micro(12) → --text-hero(80) 十二级；字重 400/500/600；tracking 六档；leading 五档
- **间距**：4px 基线 12 级 + section/block/item 语义
- **圆角**：xs2/sm4/md6/lg8/pill
- **阴影**：sm/md/lg/xl 外阴影（极克制）+ ring（内描边）
- **动效**：ease 3 种 / duration 5 档 / stagger 3 档
- **组件规范**（global.css）：`.btn`（primary/ghost）、`.card`（+ hover）、`.tag`、`.page__header`、`.page__eyebrow`、`.link-underline`
- **状态规范**：Skeleton（保留现有）、Empty/Error（StateViews 保留现有，样式对齐新系统）
- **断点**：640 / 768 / 1024 / 1280（媒体查询硬编码，token 仅作文档注释——CSS 变量不能用于媒体查询，删除无效 token）

---

## 4. 页面级改造计划

| 页面 | 动作 |
|---|---|
| Home/Hero | 删 aurora/光斑/磁吸/3D/视差/countup/打字光标；保留网格+代码卡+stats；入场并入 reveal 体系 |
| Home/成长轨迹 | 删 glow；卡片统一 .card 规范；featured 仅用 accent 左边线标识 |
| ContactSection | 删 glass/glow，统一 .card |
| About | 删 glass/glow/text-shadow；quote 用排版（字号+accent 左边线）而非发光 |
| Resume | 删 glass/glow；callout 改 accent 左边线卡片；保留打印样式 |
| Skills | 846 行重点瘦身：删 glass/glow/gradient/drop-shadow；分类卡统一 |
| Interview | 本来就最克制，对齐新 token 即可；删色点 glow |
| AiPractice | 删 glass/glow；WorkflowDiagram 对齐 |
| ProjectDetail | ProjectHeader 删标题 glow；MetricCard 删数字 glow；DecisionSection 删持续 glow（chosen 用 accent 边）；ArchitectureDiagram 删 glow 保留结构 |
| NotFound | 删 aurora/glow；大字 404 用排版表达 |
| NavBar | 保留 scroll-blur；删 logo 磁吸 |
| Footer | 保留网格+underline reveal；删多余装饰 |
| BackToTop/ThemeToggle | 删 glow，对齐新阴影 |

## 5. 动效与交互规范（v5）

| 场景 | 规范 |
|---|---|
| 页面切换 | fade 150-250ms（单一定义在 global.css，DefaultLayout 删重复） |
| 模块入场 | data-reveal 体系：上/下/左/右 四方向，500ms ease-out |
| 列表入场 | data-stagger-group，80ms 步进（tight 60 / loose 120） |
| hover | 颜色/边框变化 150ms；位移 ≤2px；无发光 |
| 点击 | 无特效（active 色深一档即可） |
| 滚动进度 / 磁吸 / 视差 / 3D | 删除 |
| Loading | Skeleton（保留） |
| reduced-motion | 全站降级（现有机制保留） |

## 6. 验收标准

- typecheck 0 错误 / build 通过
- 全站 grep 无 `glow` `aurora` `glass` `shimmer` 残留（除归档目录）
- 每页 accent 使用 ≤2 处
- 移动端无 backdrop-filter（Nav 除外）、无 blur>20px 装饰层
- 文档同步：ARCHITECTURE.md §8 设计系统章节更新
