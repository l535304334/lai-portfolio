# Dossier 设计系统使用手册

> 视觉宪法与全部 token **值**只有一个权威：[src/styles/tokens.css](../src/styles/tokens.css)（头部 8 条硬规则）。
> 设计决策依据：[Portfolio_vNext_DESIGN_PROPOSAL.md](../Portfolio_vNext_DESIGN_PROPOSAL.md)。
> 本文是**操作手册**：告诉你改视觉时用什么、别用什么，不复制 token 值。

## 1. 一句话心法

**Claim less, prove more。** 层级靠字号/字重/alpha，深度靠发丝线与实色层叠，强调靠"考官的记号笔"（Amber），
一切发光/玻璃/渐变/噪点都是违宪——`npm test` 的源码禁词扫描会拦下它们。

## 2. 颜色：什么时候用哪个变量

| 场景 | 用 | 不要用 |
|---|---|---|
| 链接、可点击文字、eyebrow | `--color-accent` | 硬编码 amber |
| rail 节点、下划线、状态点、accent 竖线、featured 边框 | `--color-accent-mark` | `--color-accent`（文本档偏深） |
| 主按钮填充 | `--color-ink` + `--color-on-ink`（`.btn--primary`） | 任何 Amber 填充 |
| hover/选中底色 | `--color-accent-light` | 自配透明度 |
| 卡片/容器 | `--color-surface(-elevated)` + `--color-border(-strong)` | 阴影堆叠 |
| 成功/警告/错误/信息 | `--color-success/warning/error/info` | 复用品牌色表状态 |

**配额纪律**：每页装饰性 Amber ≤2 处；每屏被高亮的数字 ≤1 个；文本对比必须 ≥4.5:1（大字 ≥3:1）。

## 3. 排版

- 正文长文用 `--leading-prose`（1.75，CJK 阅读档）；UI 短文本 `--leading-normal`
- 负字距只给拉丁/数字显示层；中文显示层 ≤ `-0.02em`，正文 0
- 数字指标一律 `font-variant-numeric: tabular-nums`（`.mono` 与 `.metric__value` 已内置）
- mono 只用于元数据/编号/代码/数字，永不排正文

## 4. 全局原语（global.css，页面禁止重造）

| 原语 | 用途 |
|---|---|
| `.btn--primary` / `.btn--ghost` | Ink 实心 / 发丝描边按钮 |
| `.card` / `.surface(--elevated)` | 带 hover 的卡片 / 静态容器 |
| `.tag` | mono 技术标签 |
| `.figure` + `.figure__body` + `.figure__caption` + `.figure__index` | 图版（截图/图表进发丝框 + `fig. NN` 图注） |
| `.metric__value` / `.metric__label` | tabular 指标对文字规格 |
| `.evidence` | 证据链跳转 chip（`→ 项目名`） |
| `.kbd` | 键位帽 |
| `.page__header/__eyebrow/__title/__subtitle` | 页面头骨架（工具类契约，不组件化） |
| `.link-underline` | 下划线从左展开 |
| `.skip-link` / `.sr-only` | a11y |
| `.bg-grid` | 网格底纹（配额：Hero + Footer，2/2 耗尽） |

## 5. 动效

- 入场一律走 `useScrollReveal` + `data-reveal` / `data-stagger-group` 协议（motion.css）
- 微交互：颜色/边框 150ms + 位移 ≤2px；点击不加特效
- 签名动效只有两个，配额已满：**S-1 轨迹绘制**（Home/Skills rail，`--duration-draw`）、**S-2 记号笔划线**（Hero 金句）
- 每个动效必须有 `prefers-reduced-motion` 出路（composable 跳过 ready 态 + CSS 双保险）
- 处决名单（禁止复活）：glass / glow / aurora / shimmer / tilt / parallax / magnetic / spotlight / countup / typing

## 6. 品牌识别物与配额

| 识别物 | 配额 | 位置 |
|---|---|---|
| R1 轨迹线（rail+编号节点+S-1） | 2/2 | Home 成长轨迹 / Skills 学习路线 |
| Amber Accent Line（3px 竖线） | 3/3 | DecisionSection / About 引言 / Resume callout |
| 网格底纹 | 2/2 | Hero / Footer |
| R3 mono 索引层 | 不限 | `// 01` eyebrow、`// CASE NN`、`fig. NN`、commit hash |
| LogoMark | — | 墨圆 L + 右下 Amber 节点（favicon 同构） |

**新增任何一处配额型元素 = 先改 Proposal 并说明为什么值得。**

## 7. 新组件检查单

- [ ] ≥2 处真实复用（否则写成页面局部）
- [ ] 只消费 token，零硬编码色
- [ ] hover / focus-visible / active / reduced-motion 四件套
- [ ] 键盘可达 + aria 标注
- [ ] 双主题目检（light/dark 均 intentional）
- [ ] `npm test` 源码扫描零禁词
