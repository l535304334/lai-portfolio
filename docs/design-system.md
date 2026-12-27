# 设计系统使用手册 · v6.0

> 视觉与触感的唯一权威是 [src/styles/tokens.css](../src/styles/tokens.css) 与 [src/styles/global.css](../src/styles/global.css)。
> 本文是**操作手册**：改视觉、加组件、做动效时，先看这里用什么、别用什么。实现契约见 [V6_CONTRACT.md](V6_CONTRACT.md)。

## 1. 一句话心法

**Warm Stone × Charcoal Ink × Deep Forest Pine。** 像一本能动手翻的暖石工程出版物：纸面温润、墨炭结构利落、深松绿只做信号，所有“手感”来自物理弹簧、精确排版与真实的工程机制，而不是发光特效。

三条底线（源码级门禁会拦截）：

1. **绝不回退 AI 模板味**：禁止蓝紫渐变、粒子背景、玻璃拟态/`backdrop-filter`、发光边框、悬浮光球、霓虹光晕。
2. **0 新增运行时依赖**：只允许 `vue`、`vue-router`、`lucide-vue-next`；交互全部用原生能力（View Transitions、Web Audio、IntersectionObserver、Pointer Events、ResizeObserver、CSS 弹簧曲线）。
3. **证据优先 & 全面无障碍**：演练台、X-Ray 证据、架构链路与指标数字必须对应仓库真实实现或离线仿真；`prefers-reduced-motion`、375/768/1280 零溢出、WCAG AA、深色 A4 打印必须同时成立。

## 2. 颜色：60-30-10 配额

| 角色 | 浅色（默认） | 深色 | 用途 |
|---|---|---|---|
| 画布 60% | Warm Stone `#f3efe8` | `#131311` | 页面底色、留白 |
| 纸面/卡片 30% | `#fcfbf8` / `#f7f4ee` | `#1b1a17` / `#22211d` | 卡片、rail、浮层 |
| 墨炭 10% | `#191815` | 象牙 `#f3efe8` | 正文、主按钮、深色块 |
| 深松绿信号 | `#1e4e3d` | 鼠尾草绿 `#6eb89b` | 激活态、证据微标、进度、确认信号 |
| 危险语义 | `#9a3f2f` | `#e08a76` | 死锁警告、错误、熔断突发提示（不复用品牌色表状态） |

使用纪律：

- 卡片/容器：`--color-surface` + `--color-border`，靠发丝线与实色层叠，不堆阴影。
- 主按钮：墨炭实心（`.btn--primary`）；次按钮发丝描边；深松绿只做**小面积信号**（≤10% 画面）。
- 红色仅用于**真实故障/死锁/告警**（演练台死锁状态、错误提示），不做装饰。
- 文本对比 ≥4.5:1（大字 ≥3:1）；所有颜色必须走 `var(--color-*)`，组件零硬编码色值。

## 3. 排版

- 展示标题：大字号、紧字距（中文显示层 ≤ `-0.02em`）；正文行高 `--leading-prose`（1.75）。
- 正文/UI 正文 16px 起；小标签 12px 起；不要用极小字号堆信息。
- 数字与编号一律 `font-variant-numeric: tabular-nums`（`.mono`、`.metric__value`、演练台数据）。
- 等宽只用于：路径、指标、时间轴 hash、终端 404、代码/JSON 预览；不排长正文。
- 标题层级每页一个 `h1`；章节用 `h2`，卡片标题 `h3`，不跳级。

## 4. 全局原语与组件（优先复用，页面少造轮子）

| 原语 / 组件 | 用途 |
|---|---|
| `.btn` / `.btn--primary` / `.btn--ghost` | 物理按压按钮（`:active scale(0.97)` + 弹簧回弹） |
| `.surface-card` / `.card` | 纸面卡片、细描边、hover 轻抬 |
| `.tag` / `.filter-tab` | 技术/分类标签 |
| `.metric__value` / `.metric__label` | 指标数字与说明 |
| `.page__header` / `.page__eyebrow` / `.page__title` | 页面头骨架 |
| `.breadcrumb` / `.skip-link` / `.sr-only` | 面包屑与无障碍 |
| `SlidingPill` | 分段控件滑动指示块（Tab / 项目筛选 / 简历透视） |
| `SoundToggle` / `ThemeToggle` | 微音开关（默认静音）/ 主题切换（light→dark→system） |
| `EngineeringWorkbench` | 首页 3 场景后端微演练台 |
| `ProjectGallery` / `TechXRay` | 非对称 Bento 画廊 / 12 项技术证据聚光灯 |
| `ChallengeAccordion` / `ArchitectureDiagram` / `ProjectCover` | 难点手风琴 / 数据流脉冲 / 封面与灯箱 |
| `useViewTransition` / `useSound` / `useScrollChoreography` / `usePointerCraft` | 共享元素转场 / Web Audio / 入场与计数 / 指针高光与视差 |

新组件检查单：

- [ ] ≥2 处真实复用（否则保留为页面局部）
- [ ] 只消费 token，零硬编码色
- [ ] hover / focus-visible / active / reduced-motion 四态
- [ ] 键盘可达 + aria（`aria-selected/expanded/pressed/live`）
- [ ] 375 / 768 / 1280 零溢出与双主题目检
- [ ] `npm test` 源码扫描零禁词

## 5. 动效与触感

| 类型 | 规范 |
|---|---|
| 弹簧缓动 | `--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)`（滑动指示块、按压回弹）；`--duration-spring: 420ms` |
| 共享元素转场 | View Transitions API：`drill-in` 约 0.42s，`drill-back` 约 0.32s；仅原生支持且非 reduced-motion 时启用；失败回退 `router.push` |
| 入场 | Hero 与演练台零延迟；下方区块 `IntersectionObserver` 一次 `opacity 0→1 + translateY(12px)→0`，错峰 55ms/项、上限 220ms |
| 数字计数 | 进入视口一次性 600ms `easeOutQuart`；真实指标：`72` 万次 / `240+` 项 / `20` 页面 / `26` 云函数 / `5,909` 题 |
| 按压 | `.btn` / 筛选 / 卡片 `:active scale(0.97)`，松开弹簧回弹 |
| 指针高光 | 仅 `(hover:hover) and (pointer:fine)`：`--mx/--my` 暖象牙边缘光，透明度 ≤0.08；禁止霓虹/光斑 |
| 画框视差 | 卡内浏览器/手机画框位移 3–5px、`rotateX/Y ≤1.8deg`，离开归零 |
| 数据流脉冲 | 架构图 650ms/节点深松绿描边 + 单行解说，支持上一步/下一步/重播/停止 |
| 微音 | 默认静音；`tick/confirm/copy/alert`，25–90ms、gain ≤0.06，Web Audio 实时合成，0 外部资源 |

**无障碍红线**：`prefers-reduced-motion: reduce` 下，入场/计数直接终态，共享转场退化为瞬时跳转，指针视差与按压动效关闭；演练台与脉冲演示仍可通过按钮完成（不依赖自动动画）。任何交互不得只靠 hover 或纯颜色传达。

## 6. 布局与响应式

- 视口矩阵：`375 / 768 / 1280`；≥1080 项目详情为 `210px` sticky rail + 纸面正文；900 为 Bento 筛选布局切换点；479 为移动端收口。
- 首页：Hero 双栏（左身份/轮换导语/按钮，右演练台）；下方 Bento + X-Ray；整页比 v5 更短，信息不重复三遍。
- 移动端：导航保持单行（链接、搜索、SoundToggle、ThemeToggle 全部可见）；演练台与 CommandBar 不产生横向滚动；任何长串（邮箱、URL、hash）可断行。
- 打印：见 §7。

## 7. 打印（A4 纯净版）

- 简历：`@media print` 白底 `#fff`、文字 `#111`；深色主题同样生效；`.lens-faded` 强制 `opacity: 1`，高亮底色清零，工具栏与 Toast 隐藏；输出 `resume-dark-print` 验证“深色主题下无隐形字”。
- 项目详情：打印时隐藏 sticky rail、阅读进度与交互控制；`ChallengeAccordion` 全部展开（`grid-template-rows: 1fr !important`），灯箱/脉冲不参与打印。
- 打印页不输出纯装饰动效与背景色块。

## 8. 文案语气

- 工程直白、动词开头、可验证；不用“赋能/闭环/抓手/颠覆”等空词。
- 项目副标题与导语给硬约束与真实结果；数字须注明口径与边界（未验证的不写成已证明）。
- 禁用“考研 / 408”以及“AI 模板口号”；演示性内容标注“纯前端实时演示 · 机制与数值源自真实仓库源码与离线仿真”。
- 页脚 Colophon：`Vue 3 · TypeScript · 0 UI 框架 · 3 运行时依赖 · 219+ 门禁`。
