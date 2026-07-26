# Architecture — Portfolio v4.0.0 «Dossier»

> **本文件是系统架构的唯一权威来源（SSOT），以当前代码为唯一事实。**
> 视觉系统权威：[src/styles/tokens.css](src/styles/tokens.css)（8 条硬规则）+ [Portfolio_vNext_DESIGN_PROPOSAL.md](Portfolio_vNext_DESIGN_PROPOSAL.md)
> 操作手册：[docs/](docs/README.md)（开发 / 内容模型 / 设计系统 / 部署 / 维护）
>
> 最后同步：2026-07-26（v4.0.0）

---

## 1. 架构总览

纯前端 SPA，**构建时内容管线**是全部架构的核心：

```mermaid
graph LR
    subgraph BUILD["构建时（Node）"]
        MD["Markdown SSOT<br/>src/content/**/*.md"]
        PLUGIN["contentPlugin<br/>src/utils/content.ts"]
        SHIKI["markdown-it + Shiki<br/>src/utils/markdown.ts"]
        VM["9 个虚拟模块<br/>virtual:*"]
        MD --> PLUGIN --> VM
        PLUGIN --> SHIKI --> PLUGIN
    end
    subgraph RUNTIME["运行时（浏览器）"]
        APP["Vue 3 SPA<br/>8 页面 · 23 组件"]
        CSS["Design Tokens<br/>+ data-theme 双主题"]
        VM --> APP
        APP --> CSS
    end
    subgraph DEPLOY["部署"]
        VERCEL["Vercel CDN<br/>SPA rewrites"]
        APP --> VERCEL
    end
```

**核心特征**：

- 无后端、无数据库、无 API、无运行时 Markdown/高亮解析
- 运行时依赖仅 3 个：`vue` / `vue-router` / `lucide-vue-next`
- 内容改动 = 编辑 Markdown → HMR/构建自动重新定型

## 2. 技术栈

| 层级 | 选型 | 说明 |
|---|---|---|
| 框架 | Vue 3.5+（`<script setup lang="ts">` + Composition API） | 无 Options API |
| 语言 | TypeScript 5.6，`strict` 全开（含 `noUncheckedIndexedAccess`） | 禁 `as any` / `@ts-ignore` |
| 构建 | Vite 6 + 自定义 contentPlugin | 见 §4 |
| 路由 | Vue Router 4（`createWebHistory`），每路由 `meta.title` + `meta.description` | afterEach 同步 `<title>` 与 description |
| 样式 | 纯 CSS Custom Properties，零 CSS 框架 | tokens.css 为视觉 SSOT |
| 字体 | Geist Sans（400/500/600）+ Geist Mono（400/500），自托管 `public/fonts/`，index.html preload 两个关键字重 | 中文落系统字体栈 |
| 图标 | lucide-vue-next | 唯一图标源 |
| Markdown | markdown-it + gray-matter（仅构建时） | `html: false`（转义），linkify + typographer |
| 代码高亮 | Shiki `github-dark`（仅构建时，单例 highlighter） | 代码块不随主题切换 |
| 测试门禁 | Playwright（`release-gate-v4.mjs`，`npm test`） | 见 §9 |
| 部署 | Vercel（`vercel.json` SPA rewrites，master 自动部署） | push 由所有者手动执行 |

## 3. 目录结构

```
个人网页/
├── index.html                    # 防主题闪烁内联脚本 / 字体 preload / SEO+OG meta
├── vite.config.ts                # contentPlugin + __LAST_UPDATED__/__GIT_COMMIT__ 注入
├── release-gate-v4.mjs           # 发布门禁（npm test）
├── generate-og-image.mjs         # OG 分享图生成器（npm run og）
├── src/
│   ├── main.ts                   # createApp + 5 个全局样式表
│   ├── App.vue                   # DefaultLayout + CommandBar + 主题监听
│   ├── router/index.ts           # 8 条路由 + 标题/描述同步
│   ├── layouts/DefaultLayout.vue # skip-link / NavBar / main / Footer / BackToTop
│   ├── pages/                    # Home · ProjectDetail · Skills · Interview · AiPractice · Resume · About · NotFound
│   ├── components/
│   │   ├── common/               # NavBar · Footer · ThemeToggle · BackToTop · CommandBar · LogoMark · Skeleton · StateViews
│   │   ├── home/                 # HeroSection · ContactSection
│   │   ├── project/              # ProjectHeader · ProjectCover · MetricCard · MarkdownContent · ArchitectureDiagram · DecisionSection · RetrospectiveSection · ProjectNav
│   │   ├── interview/            # InterviewCategory · InterviewQuestion
│   │   └── ai-practice/          # WorkflowDiagram
│   ├── composables/              # useTheme · useScrollReveal · useCommandBar
│   ├── content/                  # ★ Markdown SSOT（见 docs/content-model.md）
│   ├── data/                     # architecture/（架构图结构化数据）· ai-practice/workflow.ts
│   ├── styles/                   # tokens ★视觉SSOT · global · motion · fonts · code-theme
│   ├── types/                    # 10 个域类型文件
│   ├── utils/                    # content.ts ★内容管线 · markdown.ts
│   └── env.d.ts                  # 虚拟模块类型声明 + define 常量
├── public/                       # favicon.svg · og-image.png · fonts/ · robots.txt · sitemap.xml
└── docs/                         # 操作手册 + assets + archive（历史归档）
```

## 4. 内容管线（Markdown SSOT → 虚拟模块）

[src/utils/content.ts](src/utils/content.ts) 是一个 Vite 插件：扫描 `src/content/`，gray-matter 解析
frontmatter，markdown-it + Shiki 渲染 body，以 `resolveId/load` 输出虚拟模块，并 `addWatchFile`
接入 HMR。类型声明集中在 [src/env.d.ts](src/env.d.ts)。

### 9 个虚拟模块

| 虚拟模块 | 数据源 | 消费者 | 说明 |
|---|---|---|---|
| `virtual:content` | `content/projects/*.md`（仅 frontmatter） | Home · Skills | 项目摘要，无 HTML |
| `virtual:project-detail` | `content/projects/*.md`（全量） | ProjectDetail | 含 HTML / decisions / retrospective / abstract |
| `virtual:interview-content` | `content/interview/*.md` | Interview | 按 `### Qn:` 切分为问答对 |
| `virtual:ai-practice-content` | `content/ai-practice/index.md` | AiPractice | 工具表 / 分工 / 案例 / 洞见 |
| `virtual:skills-content` | `content/skills/index.md` | Skills | 分类（含 proof 证据链）/ 学习路线 |
| `virtual:personal-content` | `content/personal/about.md` | About | facts / quote / values / growth / methods |
| `virtual:resume-content` | `content/resume/index.md` | Resume | 结构化简历字段 |
| `virtual:timeline-content` | `content/growth/timeline.md` | Home | 成长阶段（Timeline SSOT） |
| `virtual:hero-snippet` | content.ts 内静态字符串 | HeroSection | 分布式锁片段，构建时 Shiki 预渲染 |

**契约（不可破坏）**：

1. 一切新数据形态 = frontmatter **可选**字段 + 解析器判空 + 组件 fallback（渐进迁移）
2. 缺 `slug`/`title` 抛错中断构建（失败显性化）；其余字段宽松解析
3. 禁止运行时解析 Markdown / 调用 Shiki（LCP 保护）

字段级参考见 [docs/content-model.md](docs/content-model.md)。

### 构建时注入常量

| 常量 | 来源 | 消费者 |
|---|---|---|
| `__LAST_UPDATED__` | git 最后提交时间（fallback 构建时间） | Footer「最后更新」 |
| `__GIT_COMMIT__` | git 短 hash（fallback `dev`） | Footer「commit xxxxx」 |

## 5. 路由与页面

| 路径 | 页面 | 数据源 | 备注 |
|---|---|---|---|
| `/` | Home | content + timeline + hero-snippet | Hero → 成长轨迹（R1 轨迹线主舞台）→ Contact |
| `/projects/:slug` | ProjectDetail | project-detail | 案卷式阅读坡度：CASE 头 → TL;DR → 指标 → fig.01 → 正文 → 架构 → 复盘 → 决策 → 前后导航；未知 slug → 404 |
| `/skills` | Skills | skills + content | 三档卡片 + 证据链 chip + 学习路线 rail |
| `/interview` | Interview | interview-content | sticky scroll-spy 分类导航 + 原生 `<details>` 问答 |
| `/ai-practice` | AiPractice | ai-practice-content | U 形工作流图 + 结构化卡片 |
| `/resume` | Resume | resume-content | 结构化卡片 + `@media print` 打印为 PDF |
| `/about` | About | personal-content | facts / 引言 / 价值观 / 成长故事 / 方法论 |
| `/:pathMatch(.*)*` | NotFound | — | 超大 mono 404 |

滚动行为：savedPosition → hash smooth → 顶部。锚点被 sticky nav 遮挡由全局 `scroll-margin-top` 解决。

## 6. 状态管理

**刻意不引入 Pinia/Vuex。** 全部状态：

| 状态 | 实现 | 位置 |
|---|---|---|
| 主题（light/dark/system） | 模块级单例 ref + localStorage + matchMedia 监听 + View Transitions API 切换 | [useTheme.ts](src/composables/useTheme.ts) |
| 命令栏开合 | 模块级单例 ref（NavBar 按钮与 ⌘K 快捷键共享） | [useCommandBar.ts](src/composables/useCommandBar.ts) |
| 滚动入场 | 每实例 IntersectionObserver + data-reveal 属性协议 | [useScrollReveal.ts](src/composables/useScrollReveal.ts) |
| 页面局部 | 组件内 ref（Nav 滚动态 / Interview scroll-spy 等） | 各组件 |

首帧防闪烁：index.html 内联脚本在渲染前写入 `data-theme`。

## 7. 组件设计原则

- **全局原语优先**：`.btn/.card/.tag/.surface/.figure/.metric__*/.evidence/.kbd/.page__header 族/.link-underline` 定义在 [global.css](src/styles/global.css)，页面禁止重造
- **双模式组件**：结构化 frontmatter 渲染 + Markdown fallback（DecisionSection / Resume / AiPractice / Skills / TL;DR 均为此模式）
- **新组件门槛**：≥2 处真实复用才允许抽象（YAGNI）
- **无障碍基线**：语义元素 / aria-label / focus-visible 焦点环 / reduced-motion 分支是每个交互组件的必备四件套

## 8. 设计系统（«Dossier»）

视觉宪法 = [tokens.css](src/styles/tokens.css) 头部 **8 条硬规则**（唯一权威，本文不复制值）。要点：

- 纯黑白两极画布 + surface 三阶实色；零玻璃 / 零发光 / 零渐变 / 零噪点
- **Amber 双档**：`--color-accent`（交互文本，light `#b45309` 白底 6.3:1 AA）/ `--color-accent-mark`（非文本记号 `#d97706`）；每页装饰性 ≤2 处、每屏高亮数字 ≤1
- **Ink 主按钮**：`--color-ink` 墨色实心；Amber 永不做大面积填充
- CJK 排版：正文 `--leading-prose: 1.75`；负字距只施加拉丁/数字显示层；指标 `tabular-nums`
- 品牌识别物配额：轨迹线 2 处（Home/Skills）· Amber Accent Line 3 处（Decision/About/Resume）· 网格底纹 2 处（Hero/Footer）· 图版 `fig. NN` · mono 索引层
- 动效 = reveal/stagger 体系 + 2 个签名时刻（S-1 轨迹绘制 / S-2 记号笔划线）；处决名单（glass/glow/aurora/shimmer/tilt/parallax/magnetic/spotlight/countup）由门禁源码扫描防回归

操作手册见 [docs/design-system.md](docs/design-system.md)。

## 9. 构建、测试与部署

| 命令 | 作用 |
|---|---|
| `npm run dev` | Vite dev（内容 HMR） |
| `npm run typecheck` | `vue-tsc --noEmit`（0 错误门槛） |
| `npm run build` | typecheck + vite build |
| `npm run preview` | 预览 dist（门禁内部使用 4173 端口） |
| `npm run og` | 生成 `public/og-image.png`（1200×630 品牌图） |
| `npm test` | **发布门禁** `release-gate-v4.mjs` |

**门禁覆盖**（详见 [docs/deployment.md](docs/deployment.md)）：源码禁用模式扫描（glass/glow 族禁词）→
生产构建 → preview → 8 路由 × 375/1280 双宽断言（HTTP/h1/meta description/横向溢出/TL;DR/指标卡/404）→
零控制台错误 → ⌘K 开合 / skip-link / 证据链 / 字体 preload / og meta。

**部署**：push `master` → Vercel 自动构建（`vercel.json` 全路径 rewrite 到 index.html）。master 受保护，push 由所有者手动执行。

## 10. 关键架构决策（ADR 摘要）

| # | 决策 | 理由 | 状态 |
|---|---|---|---|
| A1 | 构建时内容管线（自定义 Vite 插件），拒绝运行时解析 | LCP 保护 + 零运行时依赖 | ✅ 稳定 |
| A2 | 拒绝 Pinia/UI 库/CSS 框架/动画库 | 3 依赖上限；作品集本身是工程克制的证据 | ✅ 稳定 |
| A3 | 渐进迁移契约（可选 frontmatter + fallback） | 内容与代码可独立演进，永不破坏构建 | ✅ 稳定 |
| A4 | Amber 双档拆分 + Ink 按钮（v4） | WCAG AA 与品牌明度不可兼得 → 语义分层 | ✅ v4 |
| A5 | 字体入 public/ + preload（v4） | 稳定 URL 才能 preload，根治 Footer CLS | ✅ v4 |
| A6 | 门禁含源码禁词扫描（v4） | 设计宪法机器可执行，防止 glow/glass 回归 | ✅ v4 |
| A7 | ProjectDetail 三项目同 chunk | gzip ~16KB 可接受；按 slug 拆分留待有据再做 | 🟡 观察 |

历史决策全文：`docs/archive/v3.5-docs/架构确认文档-v1.2.md` 及同目录 LOCKED 三件套。

## 11. 文档地图

| 层 | 文件 | 角色 |
|---|---|---|
| 入口 | [README.md](README.md) | 介绍 / 亮点 / 快速启动 / 导航 |
| 架构 | 本文件 | 系统架构 SSOT |
| 设计 | [Portfolio_vNext_DESIGN_PROPOSAL.md](Portfolio_vNext_DESIGN_PROPOSAL.md) + tokens.css | 设计权威（审计 + 方案 + 宪法） |
| 接手 | [HANDOFF.md](HANDOFF.md) | 新人 / AI 接手快照 |
| 手册 | [docs/](docs/README.md) | 开发 / 内容模型 / 设计系统 / 部署 / 维护 |
| 发布 | [CHANGELOG.md](CHANGELOG.md) · [RELEASE_NOTES_v4.0.0.md](RELEASE_NOTES_v4.0.0.md) | 版本记录 / 验收 |
| 治理 | [AI_RULES.md](AI_RULES.md) · [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) · [ROADMAP.md](ROADMAP.md) | 协作约束 / 债务 / 规划 |
| 历史 | [docs/archive/](docs/archive/) | v3.5 与 v4 探索期全部归档 |
