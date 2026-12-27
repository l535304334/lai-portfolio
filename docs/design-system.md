# 设计系统使用手册 · v7.0

> 视觉与触感的唯一权威是 [src/styles/tokens.css](../src/styles/tokens.css) 与 [src/styles/global.css](../src/styles/global.css)。
> 本文是**操作手册**：改视觉、加组件、做动效时，先看这里用什么、别用什么。计划书见 [V7_OPTIMIZATION_PLAN.md](V7_OPTIMIZATION_PLAN.md)。

## 1. 一句话心法

**Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass。** 像瑞士制表作坊里的老式纸面实验台：纸面温润、墨炭结构利落、深松绿与暖铜只做仪标信号；所有“手感”来自机械开关的行程刻度、精确排版与真实可注射的工程机制，而不是发光特效。

三条底线（源码级门禁会拦截）：

1. **绝不回退 AI 模板味**：禁止蓝紫渐变、粒子背景、玻璃拟态/`backdrop-filter`、发光边框、悬浮光球、霓虹光晕。
2. **0 新增运行时依赖**：只允许 `vue`、`vue-router`、`lucide-vue-next`；交互全部用原生能力（View Transitions、Web Audio、IntersectionObserver、Pointer Events、ResizeObserver、SVG、CSS）。
3. **证据优先 & 全面无障碍**：演练台、X-Ray 证据、架构故障注入与指标数字必须对应仓库真实实现或离线仿真；`prefers-reduced-motion`、375/768/1280/1440 零溢出、WCAG AA、深色 A4 打印必须同时成立。

## 2. 颜色：60-30-10 配额

| 角色 | 浅色（默认） | 深色 | 用途 |
|---|---|---|---|
| 画布 60% | Warm Stone `#f3efe8` | `#131311` | 页面底色、留白 |
| 纸面/卡片 30% | `#fcfbf8` / `#eae4d9` | `#1b1a17` / `#25231f` | 卡片、rail、浮层、仪器沉槽 |
| 墨炭 10% | `#191815` | 象牙 `#f3efe8` | 正文、主按钮、深色仪器面板 |
| 深松绿信号 | `#1e4e3d` | `#6eb89b` | 链接、激活态、事务提交、通过校验、Diff `+` |
| 暖铜仪标（v7） | `#8a5a18` | `#dfb05c` | 排队等待、`α·σ` 探索红利、实验基线、企业徽标、刻度编号 |
| 信号赤陶 | `#9a3f2f` | `#e08a76` | 死锁闭环、3s 熔断、沙箱拦截、Agent 越界、Diff `-` |

使用纪律：

- 卡片/容器：`--color-surface` + `--color-border`，靠发丝线与实色层叠，不堆阴影。
- 主按钮：墨炭实心（`.btn--primary`）；次按钮发丝描边；深松绿与暖铜只做**小面积仪标**（≤10% 画面）。
- 红色仅用于**真实故障/死锁/拦截/告警**，暖铜只用于等待、探索与基线，不做装饰。
- **首页演练台（LAB 01–04）恒为深炭黑仪器面板**：内部固定 `#1a1815` 系纸面与 `#f3efe8` 墨字，不随 `site-theme` 反转；其余页面正常跟随浅/深主题。
- 文本对比 ≥4.5:1（大字 ≥3:1）；所有颜色必须走 `var(--color-*)`，组件零硬编码色值（演练台局部仪器色除外，集中在其 scoped token 中）。
- 纯 CSS 仪器细节：纸面点阵只铺在 `.workbench__stage`、`.cover-stage`、`.arch__canvas` 等视口内；四角定位十字标用 `::before/::after` 的 6px 发丝角标，不铺满全站。

## 3. 排版

- 展示标题：Hero 使用流体字阶 `clamp(2.15rem, 1.45rem + 2.5vw, 3.15rem)`，行高约 1.14，中文紧字距（≤ `-0.02em`）；正文行高 `--leading-prose`（1.75）。
- 正文/UI 正文 16px 起；小标签 12px 起；不要用极小字号堆信息。
- 编号规范：`SPEC // 01`、`FIG. 01`、`GATE 04`、`LAB 01–04`、`CASE 01`；数字与编号一律 `font-variant-numeric: tabular-nums`。
- 等宽只用于：路径、指标、时间轴 hash、终端 404、代码蓝图、演练台读数；不排长正文。
- 标题层级每页一个 `h1`；章节用 `h2`，卡片标题 `h3`，不跳级。

## 4. 全局原语与组件（优先复用，页面少造轮子）

| 原语 / 组件 | 用途 |
|---|---|
| `.btn` / `.btn--primary` / `.btn--ghost` | 机械行程按钮（1px 顶边内高光 + `:active translateY(1px) scale(0.985)`） |
| `.surface-card` / `.card` | 纸面卡片、细描边、hover 轻抬 |
| `.tag` / `.filter-tab` | 技术/分类标签 |
| `.metric__value` / `.metric__label` | 指标数字与说明 |
| `.page__header` / `.page__eyebrow` / `.page__title` | 页面头骨架 |
| `.breadcrumb` / `.skip-link` / `.sr-only` | 面包屑与无障碍 |
| `SlidingPill` | 分段控件滑动指示块（Tab / 项目筛选 / 简历视角） |
| `SoundToggle` / `ThemeToggle` | 微音开关（默认静音）/ 主题切换（light→dark→system） |
| `EngineeringWorkbench` + `workbench/{LockOrderLab,LinucbLab,CircuitBreakerLab,OfflineSandboxLab}` | 首页 4 象限活体实证台（`?demo=` 与 `workbench:demo` 联动） |
| `ProjectGallery` / `TechXRay` | 去重 Bento 画廊 / X-Ray 证据索引单 |
| `ChallengeAccordion` / `ArchitectureDiagram` / `ProjectCover` | 难点手风琴（`#challenge-N`）/ 数据流 + 故障注入 / 主图版 + 胶片带 + 缩放灯箱 |
| `CodeBlueprint` / `InterviewDrawer` | Shiki 构建时机制蓝图 / 面试追问抽屉 |
| `GuardrailTester` / `CorpusDiffCard` | 越界故障注入器 / 语料命题修订 Diff 卡 |
| `useRoleLens` | 全站视角单例（`site-lens` + `?lens=`） |
| `useViewTransition` / `useSound` / `useScrollChoreography` / `usePointerCraft` | 共享元素转场 / Web Audio / 入场与计数 / 指针高光与视差 |

新组件检查单：

- [ ] ≥2 处真实复用（否则保留为页面局部）
- [ ] 只消费 token，零硬编码色
- [ ] hover / focus-visible / active / reduced-motion 四态
- [ ] 键盘可达 + aria（`aria-selected/expanded/pressed/live`）
- [ ] 375 / 768 / 1280 / 1440 零溢出与双主题目检（演练台恒深色单独核验）
- [ ] `release-gate-v7.mjs` 源码扫描零禁词

## 5. 动效与触感

| 类型 | 规范 |
|---|---|
| 弹簧缓动 | `--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)`（滑动指示块、按压回弹）；`--duration-spring: 420ms` |
| 共享元素转场 | View Transitions API：`drill-in` 约 0.42s，`drill-back` 约 0.32s；仅原生支持且非 reduced-motion 时启用；失败回退 `router.push` |
| 入场 | Hero 与演练台零延迟；下方区块 `IntersectionObserver` 一次 `opacity 0→1 + translateY(12px)→0`，错峰 55ms/项、上限 220ms |
| 数字计数 | 进入视口一次性 600ms `easeOutQuart`；真实指标：`72` 万次 / `20` 页面 / `26` 云函数 / `5,909` 题 |
| 按压 | `.btn` / 筛选 / 卡片 `:active translateY(1px) scale(0.985)`（旧 `scale(0.97)` 仅保留在非仪器控件），松开回弹 |
| 指针高光 | 仅 `(hover:hover) and (pointer:fine)`：`--mx/--my` 暖象牙边缘光，透明度 ≤0.08；禁止霓虹/光斑 |
| 画框视差 | 卡内浏览器/手机画框位移 3–5px、`rotateX/Y ≤1.8deg`，离开归零 |
| 数据流脉冲 | 架构图 650ms/节点深松绿描边 + 单行解说，支持上一步/下一步/重播/停止；故障注入视角高亮故障起点与守卫节点 |
| 微音 | 默认静音；`tick/confirm/copy/alert/relay/switch/gate-block`，25–90ms、gain ≤0.06，Web Audio 实时合成，0 外部资源 |

**无障碍红线**：`prefers-reduced-motion: reduce` 下，入场/计数直接终态，共享转场退化为瞬时跳转，指针视差、按压位移与脉冲关闭；演练台、脉冲演示与灯箱仍可通过按钮完成（不依赖自动动画）。任何交互不得只靠 hover 或纯颜色传达。

## 6. 布局与响应式

- 视口矩阵：`375 / 768 / 1280 / 1440`；≥1080 项目详情为 `210px` sticky rail + 纸面正文；900 为 Bento 筛选布局切换点；920 为顶栏 Role Lens 的显示断点（以下收进 CommandBar）；479 为移动端收口。
- 首页：Hero 双栏（左身份/4 句轮换导语/按钮，右恒深色演练台）；下方去重 Bento + X-Ray 证据索引。
- 移动端：导航保持单行（链接、搜索、SoundToggle、ThemeToggle 全部可见）；演练台 SVG 用 `viewBox` 流体缩放，CommandBar 与 8 模式流水线不产生横向滚动；任何长串（邮箱、URL、hash）可断行。
- 打印：见 §7。

## 7. 打印（A4 纯净版）

- 简历：`@media print` 白底 `#fff`、文字 `#111`；深色主题同样生效；`.lens-faded` 强制 `opacity: 1`、高亮底色清零，工具栏、`.no-print` 与 Toast 隐藏；输出 `resume-dark-print` 验证“深色主题下无隐形字”。
- 项目详情：打印时隐藏 sticky rail、阅读进度与交互控制；`ChallengeAccordion` 全部展开（`grid-template-rows: 1fr !important`），代码蓝图、追问、胶片带不参与打印或强制展开为黑字。
- 打印页不输出纯装饰动效与背景色块。

## 8. 文案语气

- 工程直白、动词开头、可验证；不用模板口号与夸张空词。
- 项目副标题与导语给硬约束与真实结果；数字须注明口径与边界（未验证的不写成已证明）。
- 禁用升学应试、院校复试类表述以及“AI 模板口号”；演示性内容标注“本地纯前端实时演算 · 零外部请求 · 机制与数值源自真实仓库源码与离线仿真记录”。
- 页脚 Colophon：`Vue 3 · TypeScript · 0 UI 框架 · 3 运行时依赖 · 818+ 门禁 · v7.0`，门禁数随 `release-gate-v7.mjs` 实际最终计数同步（2026-12-27：818 PASS / 0 FAIL）。
