# UI Redesign — Design System 提案（Phase 1）

> 状态：**待用户确认**
> 方向：Kimi 克制路线 + Geist 字体 + 2-6px 极小圆角
> 原则来源：Kimi K3 / Linear / Vercel / Apple / Nothing / Supabase 实测研究
> 日期：2026-07-18

---

## 一、新设计理念：System as Artifact（系统即工艺品）

### 1.1 核心主张

你的网站不是一个"作品集模板"，而是一个**软件工程学生用自己的工程能力打造的工艺品**。高级感不来自视觉特效堆叠，而来自：

- **极致对比**：纯黑纯白两极，放弃中庸灰
- **编辑级排版**：大字负字距 + 字重克制（≤600）+ 精密字号梯
- **工业材质**：双内阴影斜切建立"切削感"，不靠外阴影漂浮
- **零装饰渐变**：渐变玻璃拟态要么零用要么极克制
- **实色层叠**：深度来自 surface 层级（#000 → #0a0a0a → #141414），不来自 shadow blur

### 1.2 为什么 Kimi 看起来高级（研究实证）

| 维度 | Kimi 真实做法 | 普通站点做法 |
|------|--------------|-------------|
| 背景 | 纯黑 `#000` 实色 | 蓝灰 `#0f172a` + 渐变 blob |
| 字号梯 | 105/56/32/16 编辑级 | 48/36/24/16 普通梯 |
| 字重 | ≤600 + 负字距 `-0.02em` | 700/800 靠 bold 撑场 |
| 深度 | 双内阴影斜切（工业材质） | 外阴影漂浮（card 浮起感） |
| 层级 | 固态灰阶 18/20/31/50 | hex 灰阶 #1e293b/#475569 |
| 边框 | 白色发丝边 rgba(0.05-0.18) | border-color hex |
| 渐变 | 全站 0 处装饰渐变 | 到处 aurora/mesh |
| 玻璃 | backdrop-filter 计数 0 | 满屏 glass card |

**结论**：Kimi 的高级感来自"做减法的勇气"，不是"做加法的预算"。

### 1.3 应用到你的网站（不照搬）

你的定位是**软件工程学生 · 后端 · 分布式方向**，与 Kimi 的 AI 产品定位不同。借鉴原则但不照搬形式：

- 保留 Amber 品牌色（你的工程身份锚点），但用法从"装饰"变"语义"
- 保留代码片段 Hero（你的开发者身份证据），但用双内阴影斜切提升材质感
- 保留网格纹理背景（你的工程感来源），但透明度降到 Kimi 级别
- 新增：Hero 单光斑（1 处，固定，不滚动）作为"精准点缀"，替代 aurora blob

---

## 二、字体策略

### 2.1 字体选择

| 用途 | 字体 | 权重 | 说明 |
|------|------|------|------|
| 正文/标题 | **Geist Sans** | 400 / 500 / 600 | Vercel 出品，免费可商用，现代 Developer 气质 |
| 代码/数字 | **Geist Mono** | 400 / 500 | 与 Geist Sans 同家族，视觉统一 |

> **关于 Berkeley Mono**：研究建议的 Berkeley Mono 是付费字体（£60 个人授权）。本提案默认用 **Geist Mono** 作为免费替代，视觉气质最接近（现代、等宽、Developer 风）。若你已购买 Berkeley Mono 授权，可直接替换，Token 无需改动。

### 2.2 加载策略（符合 performance.md）

```html
<!-- 只预加载关键字重，font-display: swap -->
<link rel="preload" href="/fonts/geist-sans-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/geist-mono-400.woff2" as="font" type="font/woff2" crossorigin>
```

- 最多 2 个字体家族（Geist Sans + Geist Mono）✓
- `font-display: swap` ✓
- 只预加载 400 字重（最常用），500/600 按需加载
- 自托管 woff2（不依赖 Google Fonts CDN，避免 CLS）

### 2.3 fallback 栈

```css
--font-sans: 'Geist Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans SC', sans-serif;
--font-mono: 'Geist Mono', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
```

---

## 三、Design Token 系统

### 3.1 颜色系统

#### 关键变化（vs 当前 tokens.css）

| 项 | 当前 | 新方案 | 原因 |
|----|------|--------|------|
| Dark bg | `#0f172a`（蓝灰） | `#000000`（纯黑） | Kimi 两极原则 |
| 灰阶分层 | hex（`#1a202c`/`#4a5568`） | rgba alpha | Kimi 第 4 原则 |
| 边框 | hex（`#e2e8f0`） | rgba 发丝边 | Kimi 第 6 原则 |
| 深度来源 | 外阴影 blur | surface 层叠 + 内阴影 | Kimi 第 6 原则 |
| 主色 | Amber `#d97706` | 保留，用法从装饰变语义 | 品牌延续 |

#### Light Theme（默认 light，可切换）

```css
:root {
  /* 画布两极 */
  --color-bg: #ffffff;
  --color-surface: #fafafa;        /* 极浅灰表面，建立第一层 */
  --color-surface-elevated: #ffffff; /* 第二层（卡片） */

  /* 发丝边（Kimi 风格） */
  --color-border: rgba(0, 0, 0, 0.08);
  --color-border-strong: rgba(0, 0, 0, 0.14);

  /* 文字 — rgba alpha 分层，非 hex 灰阶 */
  --color-text-primary: #0a0a0a;
  --color-text-secondary: rgba(10, 10, 10, 0.65);
  --color-text-muted: rgba(10, 10, 10, 0.40);

  /* 品牌色 — 保留 Amber，克制使用 */
  --color-accent: #d97706;
  --color-accent-strong: #b45309;
  --color-accent-light: rgba(217, 119, 6, 0.08); /* 仅 hover 背景 */
  --color-on-accent: #ffffff;

  /* 辅助色 */
  --color-accent-secondary: #475569; /* Slate Blue，Skills/Interview 分类 */
  --color-success: #059669;
  --color-warning: #d97706;
  --color-error: #dc2626;
  --color-info: #2563eb;

  /* 技术标签色（保留） */
  --color-java: #b07219;
  --color-vue: #3fb984;
  --color-ts: #3178c6;
  --color-redis: #dc382d;
  --color-docker: #2496ed;
}
```

#### Dark Theme（推荐默认）

```css
[data-theme='dark'] {
  /* 画布两极 — 纯黑 Kimi 路线 */
  --color-bg: #000000;
  --color-surface: #0a0a0a;        /* 第一层 surface */
  --color-surface-elevated: #141414; /* 第二层（卡片） */

  /* 白色发丝边 */
  --color-border: rgba(255, 255, 255, 0.08);
  --color-border-strong: rgba(255, 255, 255, 0.14);

  /* 文字 — 白色 alpha 分层 */
  --color-text-primary: #fafafa;
  --color-text-secondary: rgba(250, 250, 250, 0.65);
  --color-text-muted: rgba(250, 250, 250, 0.40);

  /* Amber 提亮 */
  --color-accent: #f59e0b;
  --color-accent-strong: #fbbf24;
  --color-accent-light: rgba(245, 158, 11, 0.10);
  --color-on-accent: #000000; /* 深底白字 → 白底黑字反转 */

  --color-accent-secondary: #cbd5e1;
}
```

#### Interview 分类色（保留现有方案）

```css
--color-interview-jiangnan: var(--color-accent);  /* Amber */
--color-interview-love: var(--color-accent-secondary); /* Slate Blue */
--color-interview-exam: #0d9488;  /* Teal */
--color-interview-general: #64748b; /* Slate Gray */
```

### 3.2 Typography

#### 字号梯（编辑级，参考 Kimi 105/56/32/16 适配 Portfolio）

```css
--text-micro: 0.75rem;    /* 12px — caption/label */
--text-caption: 0.8125rem; /* 13px — eyebrow/meta */
--text-sm: 0.875rem;      /* 14px — secondary text */
--text-base: 1rem;        /* 16px — body */
--text-lg: 1.125rem;      /* 18px — body-lg */
--text-xl: 1.25rem;       /* 20px — h4 */
--text-2xl: 1.5rem;       /* 24px — h3 */
--text-3xl: 2rem;         /* 32px — h2（Kimi 32px 对齐） */
--text-4xl: 2.5rem;       /* 40px — h1 */
--text-display: 3.5rem;   /* 56px — section title（Kimi 56px 对齐） */
--text-hero: 5rem;        /* 80px — Hero title ≥1280px */
```

#### 字重（≤600，Kimi 第 3 原则）

```css
--font-weight-regular: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
/* 禁用 700/800 */
```

#### 字距（大字负字距，caption 正字距）

```css
--tracking-hero: -0.04em;    /* ≥40px 标题 */
--tracking-display: -0.03em; /* 32-40px */
--tracking-heading: -0.02em; /* 20-32px */
--tracking-body: -0.01em;    /* 16-20px */
--tracking-caption: 0;       /* 14px */
--tracking-micro: 0.04em;    /* 12px eyebrow，大写字母间距 */
--tracking-mono: 0;          /* 代码 */
```

#### 行高

```css
--leading-hero: 1.05;    /* 大标题紧凑 */
--leading-heading: 1.15;  /* 标题 */
--leading-snug: 1.3;     /* 小标题 */
--leading-normal: 1.6;   /* 正文 */
--leading-code: 1.5;     /* 代码 */
```

### 3.3 Spacing（保留 4px 基线，新增语义层）

```css
--space-1: 0.25rem;  /* 4px */
--space-2: 0.5rem;   /* 8px */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-5: 1.25rem;  /* 20px */
--space-6: 1.5rem;   /* 24px */
--space-8: 2rem;     /* 32px */
--space-10: 2.5rem;  /* 40px */
--space-12: 3rem;    /* 48px */
--space-16: 4rem;    /* 64px */
--space-20: 5rem;    /* 80px */
--space-24: 6rem;    /* 96px — 新增，大段落间距 */
--space-32: 8rem;    /* 128px — 新增，Hero 上下 */

/* 语义层 */
--section-gap: var(--space-20);    /* 段落间距加大 */
--section-gap-lg: var(--space-32); /* Hero/大段落 */
--block-gap: var(--space-8);
--item-gap: var(--space-4);
```

### 3.4 Radius（工业精密 2-6px）

```css
--radius-xs: 2px;   /* tag/badge/状态点外框 */
--radius-sm: 4px;   /* button/input/small card */
--radius-md: 6px;   /* card/code block */
--radius-lg: 8px;   /* large card/modal — 仅特殊情况 */
--radius-pill: 999px; /* 状态点圆 */
/* 禁用 12px+ 大圆角 */
```

### 3.5 Shadow（Kimi 双内阴影 + 克制外阴影）

```css
/* 外阴影 — 极克制 */
--shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.04);
--shadow-md: 0 2px 8px rgba(0, 0, 0, 0.06);
--shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.08);
--shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.12); /* 仅 modal */

/* 内阴影 — Kimi 核心材质语言 */
--inset-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.06),
               inset 0 -1px 0 rgba(0, 0, 0, 0.3);
--inset-bevel-strong: inset 0 1px 1px rgba(255, 255, 255, 0.08),
                      inset 0 -1px 1px rgba(0, 0, 0, 0.4);
--inset-ring: inset 0 0 0 1px rgba(255, 255, 255, 0.08); /* 内描边 */

/* Dark 模式阴影加深 */
[data-theme='dark'] {
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.5);
  --shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.6);
}
```

### 3.6 Border（发丝边，Kimi 第 6 原则）

```css
--border-hairline: 1px solid var(--color-border);
--border-hairline-strong: 1px solid var(--color-border-strong);
--border-accent: 1px solid var(--color-accent);
/* 禁用 2px+ 边框 */
```

### 3.7 Motion

```css
/* Easing — compositor 友好 */
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);       /* 入场 */
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);      /* hover */
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1); /* 仅 BackToTop */

/* Duration */
--duration-fast: 150ms;     /* hover/micro */
--duration-normal: 250ms;   /* 状态切换 */
--duration-reveal: 500ms;   /* Scroll Reveal */
--duration-slow: 800ms;     /* 页面过渡/Hero 入场 */

/* Stagger */
--stagger-step: 80ms;        /* 默认 */
--stagger-step-tight: 60ms;  /* Stats */
--stagger-step-loose: 120ms; /* Timeline */
```

### 3.8 Layout

```css
--content-max-width: 720px;   /* 阅读（从 800 收窄，Kimi 阅读宽度） */
--layout-max-width: 1200px;   /* 布局 */
--nav-height: 4rem;
--section-padding-y: var(--space-20);
--hero-padding-y: var(--space-32);
```

### 3.9 背景纹理 Token

```css
/* 网格纹理 — 保留，透明度降到 Kimi 级别 */
--grid-pattern-size: 48px;  /* 从 32 加大，更克制 */
--grid-pattern-color: rgba(0, 0, 0, 0.025); /* light */
[data-theme='dark'] {
  --grid-pattern-color: rgba(255, 255, 255, 0.035);
}

/* 噪点纹理 — 新增，极轻 */
--noise-opacity: 0.015;
--noise-blend: overlay;
```

---

## 四、背景策略

### 4.1 核心原则

**页面不是纯白/纯黑背景，但也不满屏渐变。** 背景由 3 层组成：

1. **基础层**：纯黑（dark）/ 纯白（light）实色画布
2. **纹理层**：subtle 网格（48px）+ 极轻噪点（opacity 0.015）
3. **点缀层**：仅 Hero 1 处固定光斑（不滚动）

### 4.2 各页背景方案

| 页面 | 基础层 | 纹理层 | 点缀层 |
|------|--------|--------|--------|
| Home | 纯黑/纯白 | 网格 + 噪点 | Hero 单光斑（radial-gradient，固定） |
| About | 纯黑/纯白 | 网格 | 无 |
| Projects | 纯黑/纯白 | 网格 | 无 |
| Project Detail | 纯黑/纯白 | 噪点 | 无 |
| Resume | 纯黑/纯白 | 无 | 无（阅读优先） |
| Interview | 纯黑/纯白 | 网格 | 无 |
| Skills | 纯黑/纯白 | 网格 | 无 |
| AI Practice | 纯黑/纯白 | 噪点 | 无 |
| 404 | 纯黑/纯白 | 网格 | 单光斑（居中） |

### 4.3 Hero 光斑（唯一渐变点缀）

```css
.hero::before {
  content: '';
  position: absolute;
  top: -20%;
  right: -10%;
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, var(--color-accent-light) 0%, transparent 70%);
  filter: blur(80px);
  opacity: 0.6;
  pointer-events: none;
  z-index: 0;
}
```

- 全站**唯一**渐变，仅 Hero 1 处
- 固定位置，不随滚动移动
- 模糊半径 80px，极柔和不抢戏

### 4.4 明确不用

- ❌ Aurora blob（多色流动渐变）
- ❌ Mesh gradient
- ❌ Floating shapes
- ❌ Parallax 背景层
- ❌ Particle 粒子
- ❌ 全屏玻璃拟态

---

## 五、组件规范概要

> 详细规范在 Phase 2 组件重构时输出，此处先定方向。

### 5.1 Navbar

- 固定顶部，纯黑/纯白背景 + 底部发丝边
- **无阴影**（靠 border 分层，不靠 shadow 漂浮）
- 滚动后背景加 `backdrop-filter: blur(12px)` + 半透明（仅此处用玻璃，因为功能性需要）
- Logo + 导航链接 + Theme Toggle
- 活跃链接：Amber 文字色 + 下方 2px Amber 短线（宽度跟随文字）
- Hover：文字色变 primary + 下方短线淡入

### 5.2 Hero（全站视觉中心）

- 纯黑画布 + 网格 + 单光斑
- 编辑级大标题 80px（≥1280）/ 64px（桌面）/ 48px（平板）
- 标题结构：eyebrow（mono 12px 大写）→ domain（32px secondary）→ accent（80px Amber）
- 代码卡：**双内阴影斜切**（`--inset-bevel-strong`）+ 发丝边，无外阴影
- Stats：mono 数字 32px + caption 标签
- CTA：primary 实心 Amber + ghost 发丝边
- Scroll hint：底部居中，2s bob 动画

### 5.3 Card（通用）

- `--color-surface` 背景 + 发丝边 + `--inset-ring` 内描边
- Hover：translateY(-2px) + border-strong + shadow-md
- **不用**外阴影漂浮，用 surface 层叠 + 内阴影建立深度
- radius 6px

### 5.4 Project Card

- 通用 Card 基础 + 项目封面（ProjectCover）
- Hover：封面 brightness(1.05) + 卡片 translateY(-2px)
- 标题 24px semibold + 描述 14px secondary + 技术标签

### 5.5 Button

| 类型 | 样式 | Hover |
|------|------|-------|
| primary | Amber 实心 + 白字 + radius 4px | brightness(1.08) + translateY(-1px) |
| ghost | 发丝边 + secondary 字 | border-accent + accent 字 |
| text | 无背景 + accent 字 | accent-light 背景 |

- 所有按钮 `--duration-fast` 过渡
- 焦点环：`outline: 2px solid var(--color-accent); outline-offset: 2px`

### 5.6 Code Block

- 深色 inset 背景 `#0a0a0a`
- **双内阴影斜切**（Kimi 标志性材质）
- 顶部 header：文件名 mono 12px + 发丝边底
- 行号：mono 13px muted
- 代码：mono 14px

### 5.7 Timeline

- 左侧 2px 发丝线（垂直）
- 节点：8px 圆点 + 2px accent 外环
- 每个阶段卡：surface + 发丝边 + 内描边
- Reveal：从左滑入 + opacity，stagger 120ms

### 5.8 Tag / Badge

- Tag：radius 2px + 发丝边 + mono 12px
- Badge：radius 2px + Amber 背景 + 黑字（dark）/ 白字（light）
- 状态点：radius-pill 8px + 颜色语义

### 5.9 Modal

- backdrop: `rgba(0,0,0,0.8)` + `backdrop-filter: blur(8px)`
- 主体：surface-elevated + 发丝边 + `--inset-bevel` + `--shadow-xl`
- radius 8px
- 入场：opacity + translateY(8px)，250ms

### 5.10 其他组件

- **Tooltip**：surface + 发丝边 + mono 12px，无阴影
- **Back To Top**：圆形 40px + 发丝边 + 内描边，spring 动画
- **Loading**：1px 发丝边圆环 + Amber 旋转弧
- **Skeleton**：surface 层 + pulse 动画
- **Empty State**：mono 大字 + caption + illustration（简单线条）
- **404**：网格背景 + 居中光斑 + 巨大 mono "404" + 返回按钮

---

## 六、动画规范

### 6.1 原则

**动画服务于高级感，不为动画而动画。** 所有动画遵守：

- 只动画 `transform` / `opacity` / `filter` / `clip-path`
- 禁止动画 `width` / `height` / `top` / `left` / `margin` / `padding`
- 所有动画 `will-change` 用完即移除
- `prefers-reduced-motion: reduce` 时全部禁用

### 6.2 动画清单

| 动画 | 触发 | 属性 | Duration | Easing |
|------|------|------|----------|--------|
| Section Reveal | IntersectionObserver | translateY(16px) + opacity | 500ms | ease-out |
| Stagger | data-stagger-index | transition-delay | 80ms 步进 | — |
| Hover Lift | :hover | translateY(-2px) + border | 150ms | ease-in-out |
| Button Ripple | :active | scale(0.98) | 100ms | ease-out |
| Magnetic Button | mousemove（仅 Hero CTA） | translate ±4px | 200ms | ease-out |
| Card Tilt | ❌ 不启用（与克制路线冲突） | — | — | — |
| Page Transition | router navigation | opacity + translateY(8px) | 250ms | ease-in-out |
| Number CountUp | Hero stats 入场 | 数字递增 | 800ms | ease-out |
| SVG Drawing | ArchitectureDiagram | stroke-dashoffset | 600ms | ease-out |
| Scroll Hint | Hero 底部 | translateY bob | 2s infinite | ease-in-out |
| Navbar Blur | scroll > 16px | backdrop-filter | 250ms | ease-in-out |

### 6.3 不启用的动画

- ❌ Card Tilt（3D 倾斜，与克制工业感冲突）
- ❌ Cursor Effect（自定义光标，过度炫技）
- ❌ Parallax 背景层（layout thrashing 风险）
- ❌ Aurora 流动（违背零渐变原则）
- ❌ Particle 粒子（性能负担）

### 6.4 Page Transition

用 Vue Transition + router-view：

```vue
<router-view v-slot="{ Component }">
  <Transition name="page" mode="out-in">
    <component :is="Component" />
  </Transition>
</router-view>

<style>
.page-enter-active, .page-leave-active {
  transition: opacity 250ms ease-in-out, transform 250ms ease-in-out;
}
.page-enter-from { opacity: 0; transform: translateY(8px); }
.page-leave-to { opacity: 0; transform: translateY(-8px); }
</style>
```

---

## 七、响应式规范

### 7.1 断点

```css
--bp-sm: 640px;   /* 手机横屏 */
--bp-md: 768px;   /* 平板竖屏 */
--bp-lg: 1024px;  /* 平板横屏/小桌面 */
--bp-xl: 1280px;  /* 桌面 */
--bp-2xl: 1536px; /* 宽桌面 */
```

### 7.2 响应式策略

| 断点 | 字号梯 | 布局 | 背景 |
|------|--------|------|------|
| < 768 | hero 48px / display 40px | 单列 | 网格 + 光斑（缩小） |
| 768-1023 | hero 64px / display 48px | 双列（Hero 6/4） | 网格 + 光斑 |
| 1024-1279 | hero 64px / display 56px | 双列 | 网格 + 光斑 |
| ≥ 1280 | hero 80px / display 56px | 双列 + 宽容 | 网格 + 光斑 |

### 7.3 移动端特殊处理

- Navbar 折叠为汉堡菜单
- Hero 代码卡隐藏（移动端 LCP 优先）
- Stats 2x2 网格
- Timeline 单列
- 触摸设备禁用 magnetic button 和 hover lift

---

## 八、Dark Theme 策略

### 8.1 默认主题

**推荐 Dark 为默认**（Kimi/Linear/Vercel/Apple AI 产品官网多为 dark default）。理由：

- 纯黑画布最能体现 Kimi 克制美学
- 代码片段天然深色，与 dark 画布统一
- Developer Portfolio 受众偏好 dark
- Amber 在纯黑上对比度最高

### 8.2 切换

- 保留 ThemeToggle 组件
- 首次访问：跟随 `prefers-color-scheme`
- 记忆：localStorage
- 切换过渡：250ms opacity（避免闪烁）

### 8.3 Dark 模式专属调整

- bg 纯黑 `#000`
- surface 三层：`#000` → `#0a0a0a` → `#141414`
- 发丝边白色 alpha
- Amber 提亮到 `#f59e0b`
- on-accent 反转为黑字（白底 Amber → 深底 Amber 用黑字）

---

## 九、性能保障

### 9.1 Core Web Vitals 目标

| 指标 | 目标 | 保障措施 |
|------|------|----------|
| LCP | < 2.5s | Hero 字体内联预加载，代码卡构建时预渲染 |
| INP | < 200ms | 动画仅 transform/opacity，rAF 节流 |
| CLS | < 0.1 | 字体 swap + 显式 width/height |
| FCP | < 1.5s | 内联关键 CSS |
| TBT | < 200ms | 动态导入重型库 |

### 9.2 字体加载

- 自托管 woff2（不依赖 CDN）
- 预加载 400 字重（最常用）
- `font-display: swap`
- 最多 2 家族（Geist Sans + Geist Mono）

### 9.3 动画性能

- 所有动画 GPU 加速（transform/opacity）
- `will-change` 仅在动画期间设置，结束移除
- IntersectionObserver 替代 scroll 事件
- Magnetic Button 用 rAF 节流

### 9.4 背景性能

- 网格用 CSS `background-image`（无网络请求）
- 噪点用 inline SVG data URI（无网络请求）
- Hero 光斑用 CSS radial-gradient（无网络请求）
- 不用 canvas 粒子/ WebGL

### 9.5 prefers-reduced-motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 十、实施注意事项

### 10.1 向后兼容

- 保留所有现有 Token 变量名（`--color-bg` / `--color-surface` / `--color-accent` 等）
- 新增 Token：`--color-surface-elevated` / `--inset-bevel` / `--inset-ring` / `--tracking-*` / `--text-caption` 等
- 废弃 Token：`--text-display` 语义不变但值调整

### 10.2 字体迁移

- 当前 Inter + JetBrains Mono → Geist Sans + Geist Mono
- 需下载 Geist 字体文件到 `src/assets/fonts/`
- 更新 `@font-face` 声明
- 更新 `--font-body` / `--font-mono` Token

### 10.3 不变的内容

- 所有页面内容（文案、项目数据、Timeline、Interview 题目）
- 所有路由结构
- 所有 Markdown SSOT
- 所有项目截图资源

### 10.4 风险

1. **Geist 字体中文字形**：Geist Sans 不含中文，中文会 fallback 到 Noto Sans SC。需验证中英混排效果。
2. **纯黑画布对比度**：Amber on #000 需验证 WCAG AA（预期通过，#f59e0b on #000 对比度约 8.5:1）
3. **内阴影兼容性**：`inset` shadow 全浏览器支持，无风险
4. **字体文件体积**：Geist Sans 400/500/600 + Geist Mono 400/500 预计 woff2 总计 ~120KB，可接受

---

## 十一、分阶段实施计划

### Phase 1：Design System（当前，待确认）

- 输出：本提案文档
- 产出：Token 系统 + 组件规范方向 + 动画规范 + 背景策略
- **门禁：用户确认方向后进入 Phase 2**

### Phase 2：组件重构（待确认后启动）

- 改造 `tokens.css`（颜色/字体/圆角/阴影/间距/动效全部更新）
- 引入 Geist 字体
- 重构 20+ 组件：
  - 基础：Button / Card / Tag / Badge / Modal / Tooltip / Code Block
  - 布局：Navbar / Footer / SectionTitle / BackToTop
  - 业务：ProjectCard / SkillCard / Timeline / Markdown / Gallery
  - 状态：Loading / Skeleton / EmptyState / 404
- 验证：vue-tsc + build + 浏览器视觉检查

### Phase 3：页面重构（待确认后启动）

- 8 个页面按新 Design System 重设计：
  - Home（Hero 视觉中心 + Projects + Skills + Timeline 摘要）
  - About（人物画像，编辑级排版）
  - Projects（项目列表，Bento 布局）
  - Project Detail（阅读优先）
  - Resume（极简阅读）
  - Interview（分类色 + 卡片）
  - Skills（能力矩阵）
  - AI Practice（代码感）
  - 404（网格 + 光斑）
- 每页独立亮点 + 统一语言
- 验证：全页面视觉 + 响应式 + dark mode

### Phase 4：动画落地

- Section Reveal / Stagger / Hover Lift / Page Transition
- Hero 入场编排（eyebrow → title → subtitle → CTA → code → stats）
- Number CountUp
- Navbar scroll blur
- 验证：Lighthouse Performance + prefers-reduced-motion

### Phase 5：收尾

- 全站一致性检查
- 性能复测
- 文档更新
- Git commit（待用户批准）

---

## 十二、需要你确认的关键点

1. **整体方向**：Kimi 克制路线（纯黑 + 编辑级排版 + 双内阴影 + 零渐变）— 已确认 ✓
2. **字体**：Geist Sans + Geist Mono（Berkeley Mono 付费，默认用 Geist Mono 替代）— 已确认 ✓
3. **圆角**：2-6px 工业精密 — 已确认 ✓
4. **默认主题**：推荐 Dark 为默认（需你拍板）
5. **Hero 光斑**：全站唯一渐变点缀，是否接受？
6. **不启用的动画**：Card Tilt / Cursor Effect / Parallax / Aurora / Particle — 是否接受放弃？
7. **字号梯**：hero 80px / display 56px / h2 32px（Kimi 对齐）— 是否接受放大当前字号？
8. **内阴影材质**：双内阴影斜切作为核心材质语言 — 是否接受？

请逐项确认或提出调整。确认后进入 Phase 2 组件重构。
