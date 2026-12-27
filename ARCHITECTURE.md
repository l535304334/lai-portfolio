# ARCHITECTURE.md · v7.0 精密工程实证台

> 当前版本 v7.0.0（`feat/v7-atelier-instrument`）。本文以当前代码实现为准；视觉与交互约定见 [docs/design-system.md](docs/design-system.md)，实施计划与验收口径见 [docs/V7_OPTIMIZATION_PLAN.md](docs/V7_OPTIMIZATION_PLAN.md)。

## 1. 概览

- **定位**：2027 届春招的个人作品集，不是被排版的简历，而是可以在浏览器里拆解机制、注入故障、核对证据的工程仪器。
- **栈**：Vue 3.5（`<script setup>` + Composition API，无状态管理库）+ Vue Router 4 + Vite 6 + TypeScript 5.6 strict + lucide-vue-next；`markdown-it` + `gray-matter` + `shiki` 仅在构建期使用（devDependencies）。
- **红线**：运行时依赖严格为 `vue` / `vue-router` / `lucide-vue-next` **3 项**；无外部字体/CDN/API 请求（除 GitHub 与邮箱链接），所有演练、检索与动画在客户端完成。

```
浏览器
  DefaultLayout.vue（Theme / Sound / Role Lens / Skip link / Main）
    ├─ NavBar.vue           顶栏 5 链接 + Role Lens 按钮 + ⌘K 搜索 + SoundToggle + ThemeToggle
    ├─ CommandBar.vue       5 组命令 / 34 条技术证据直达（懒加载，不占首屏包）
    ├─ <RouterView>         共享元素转场 useViewTransition
    └─ Footer.vue           Colophon（0 UI 框架 · 3 运行时依赖 · v7.0）

Home.vue
  ├─ Hero + 4 句导语轮换（3200ms）
  ├─ EngineeringWorkbench  ← LockOrderLab / LinucbLab / CircuitBreakerLab / OfflineSandboxLab
  ├─ ProjectGallery        ← 去重 Bento 画廊 + TechXRay 证据索引单
  └─ Tech stack / 亮点 / 联系

ProjectDetail.vue
  ├─ 左 sticky rail（阅读进度 + 6 节目录）
  └─ 正文：工程概览 · 核心难点（ChallengeAccordion）· 机制蓝图（CodeBlueprint）· 面试追问（InterviewDrawer）· 图版证据（ProjectCover）· 系统分层（ArchitectureDiagram + 故障注入）
```

## 2. 构建时内容管道

`vite.config.ts` 只注册 `contentPlugin()`（`src/utils/content.ts`），把本地 Markdown 与数据模块编译成虚拟模块，运行时零 Markdown 解析、零 Shiki 解析：

| 虚拟模块 | 内容 | 消费方 |
|---|---|---|
| `virtual:content` | 4 个项目 frontmatter + 渲染后的 HTML + v7 字段（`caseCode` / `demoKey` / `constraints` / `codeBlueprints` / `interviewQas`） | 首页、项目列表、Command 面板 |
| `virtual:project-detail` | 按需的项目详情正文 | `ProjectDetail.vue` |
| `virtual:ai-engineering-content` | 门禁挑战回合、攻击样本、状态机与 `ai-governance` / `ai-workflow` 内容 | `AiEngineering.vue` |
| `virtual:skills-content` / `virtual:resume-content` / `virtual:personal-content` | 技能、简历、个人信息 | 对应页面 |

- Shiki 在**构建期**把 `codeBlueprints[].code` 渲染成带 token 的 HTML 字符串；`CodeBlueprint.vue` 只做展示、复制（`navigator.clipboard.writeText`，失败回退 `textarea + execCommand`）与角标，不引入 Shiki 运行时。
- `vite.config.ts` 另通过 `define` 注入 `__LAST_UPDATED__`（优先 `git log -1 --format=%cI`，无 git 时回退构建时间）。
- 内容字段全部可选：缺失 `caseCode` / `constraints` / `codeBlueprints` / `interviewQas` 时对应章节自动省略，旧 Markdown 仍可构建。

## 3. 路由

`src/router/index.ts`：`/`、`/projects/:slug`、`/ai-engineering`、`/resume`、`/about`、`/:pathMatch(.*)*`（404）。

- 重定向：`/ai-practice` → `/ai-engineering`；`/skills` → `/#stack`；`/interview` → `/#projects`；`/projects/exam-system` → `/projects/interactive-quiz-system`。
- 导航统一用 `router.push`；页面切换通过 `useViewTransition` 在支持 View Transitions 且非 reduced-motion 时启用 `drill-in` / `drill-back`，失败回退普通跳转。

## 4. v7 引擎层

### 4.1 全局 Role Lens（`useRoleLens`）

- 单例状态 `RoleLens = 'all' | 'backend' | 'ai'`，选项标签为「全览 / Java 后端 / 全栈 · AI」。
- 初始化优先级：URL `?lens=` → `localStorage['site-lens']` → `'all'`；别名归一：`java` / `java-backend` → `backend`，`fullstack` / `fullstack-ai` → `ai`。
- 副作用：写入 `document.documentElement.dataset.lens` 供 CSS 视角高亮；`setLens` 持久化 localStorage、`history.replaceState` 同步 `?lens=`（`all` 时删除参数）、派发 `role-lens-change` 事件；`syncLensFromQuery` 供路由与 `popstate` 同步（空值不重置）。
- 使用范围：NavBar 视角按钮（`nav__lens`，≤920px 收进 CommandBar）、首页导语与项目高亮、Command 面板、简历页 `?lens=` 预选视角。
- `roleIncludes(category)` 判断分类是否属于当前视角证据范围（`backend` 匹配 backend/java/server；`ai` 匹配 ai/fullstack/frontend/offline/cross-platform）。

### 4.2 Command Palette 证据直达

- 入口：顶栏搜索按钮或 `⌘K` / `Ctrl+K`；Esc 关闭，焦点被困在弹层内。
- 5 组：`页面导航`、`项目案卷`、`现场演练`、`技术证据`、`快捷操作`；数据来自 `src/data/command-index.ts`（34 条技术证据词条）。
- 技术证据条目带 `slug` 与 `challengeAnchor`，选中后跳转 `/projects/<slug>#<anchor>` 直达对应难点（例如 SKIP LOCKED → 江南出行 `#challenge-1`）；演练条目带 `demoKey`，在首页触发 `workbench:demo` 事件切换象限。
- 懒加载：`CommandBar.vue` 异步挂载，不进入首屏关键包。

### 4.3 4 象限演练台（恒深炭黑仪器面板）

`EngineeringWorkbench.vue` + `src/components/home/workbench/*`，`DemoKind = 'lock' | 'linucb' | 'fallback' | 'sandbox'`（`src/types/demo.ts`）：

| 象限 | 组件 | 机制 |
|---|---|---|
| LAB 01 并发锁序 | `LockOrderLab.vue` | SVG 锁等待图（3 方并发、循环等待 → DEADLOCK 闭环）对比统一锁序派单（有序 + 取消等待边 → COMMITTED）；DB 行锁队列与 SKIP LOCKED 演示 |
| LAB 02 LinUCB 调参 | `LinucbLab.vue` | 4 臂 7 维 LinUCB，堆叠条显示 μ + α·σ，标出 Random 10.1pp 与 Weakest-first 10.7pp 基线；α 0.25 / 1.0 / 2.0 滑杆与随机反馈/混合反馈切换 |
| LAB 03 AI 3s 熔断 | `CircuitBreakerLab.vue` | 白名单 4 字段 `{idx, price, duration, seats}` 校验；模型 3.0s 未返还 → 熔断器 OPEN → 确定性降级 FALLBACK |
| LAB 04 离线安全沙箱 | `OfflineSandboxLab.vue` | 4 个载荷（`../evil.json` ZIP Slip、50MB 炸弹、XXE ENTITY、5,909 题合法 JSON）过 4 道关：路径白名单、大小限制 2MB/8MB、XML 线性解析、离线 CSP & IndexedDB |

- 象限切换用 `SlidingPill`；支持 `?demo=lock|linucb|fallback|sandbox` 直达，Home 监听 `workbench:demo` 同步 URL。
- 面板内所有颜色走 scoped 仪器 token（`--wb-bg #1a1815`、`--wb-pine #7cc3a4`、`--wb-amber #e0b15c`、`--wb-danger #e9a08b`），**不随 `site-theme` 反转**。
- 所有演练本地实时演算、零外部请求；数值口径标注为“源自真实仓库源码与离线仿真记录”。

### 4.4 Bento 去重与 X-Ray 证据索引

- Home 不再渲染 `TechXRay.vue`；`ProjectGallery.vue` 同时承载按分类筛选的去重 Bento 项目卡与 X-Ray 证据索引单，避免首页项目内容重复。
- 技术条目证据来自 `src/data/tech-evidence.ts`：`TechEvidenceItem { slug, note, challengeAnchor? }`，命中时在卡内显示 `.bento-card__evidence` 微标；点击直达项目对应难点锚点。
- 同一份证据数据同时驱动 Command 面板的 `技术证据` 组（证据直达），保证首页索引与命令检索指向同一批仓库实现，不出现第二份手写证据。

### 4.5 项目案卷 6 节

`ProjectDetail.vue` 按 frontmatter 渲染，缺失自动省略：

1. **工程概览**：`constraints` 约束速览（硬约束/指标/边界）。
2. **核心难点**：`ChallengeAccordion.vue`（数据驱动手风琴，`#challenge-N` 锚点，`aria-expanded`，支持全部展开）。
3. **机制蓝图**：`CodeBlueprint.vue`，Shiki 构建期预渲染代码、`figure.blueprint` 角标、复制按钮。
4. **面试追问**：`InterviewDrawer.vue`，每项目 3 道追问（`interviewQas`），默认折叠，`aria-expanded` / `aria-controls`，含“诚实边界”。
5. **图版证据**：`ProjectCover.vue` 主图版 + 胶片缩略图带 + 可缩放灯箱（100%/200%，键盘 Esc/方向键），点击主图可放大。
6. **系统分层**：`ArchitectureDiagram.vue`，数据流脉冲（650ms/节点、上一步/下一步/重播/停止）+ 故障注入视角（`faultInjection`：`origin` / `guard` / `blocked` / `fallback` / `bypass`）。

左 sticky rail 宽 `210px`（≥1080px），含阅读进度与 6 节目录；≤920px 改为顶部可折叠目录。打印时 rail 隐藏、手风琴全展开。

### 4.6 其余页面交互

- **简历 `/resume`**：三角色视角预选（`?lens=`）、复制纯文本简历、A4 打印（白底 `#111`，深色主题同样生效）；打印隐藏 `.no-print` 与 Toast、清零 `.lens-faded`。
- **开源 `/ai-engineering`**：门禁挑战回合、攻击样本（`GuardrailTester.vue` 越界故障注入器：4 种攻击 + 自检日志）、`CorpusDiffCard.vue`（“旧命题 → 新反例 → 留痕修订”示例，明确标注“虚构”）、8 模式流水线、状态机 SVG。
- **关于 `/about`**：Git Diff 时间线（`git log` 快照）、全部展开/收起与“最新”切换、复制 100 字自荐语（`src/data/self-promo.ts`）。
- **404**：终端风格，支持 `help` / `ls` / `open` / `demo` / `clear` 命令与关键词建议，可直达演练台与项目。

## 5. 主题与视觉

- Tokens 唯一来源：`src/styles/tokens.css`；全局样式 `src/styles/global.css`。配色为 Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass（`--color-brass #8a5a18` / 深色 `#dfb05c`）。
- `site-theme`：`light` / `dark` / `system`；`document.documentElement.dataset.theme` 驱动主题，跟随 `prefers-color-scheme`。
- 首页 LAB 01–04 恒深色仪器面板；纸面点阵仅用于演练台、项目封面、架构图画布等视口。
- 禁止蓝紫渐变、玻璃拟态 / `backdrop-filter`、粒子背景、霓虹光晕。

## 6. 可访问性、响应式、打印

- 视口矩阵：375 / 768 / 1280 / 1440；关键断点 1080（案卷 rail）、920（Role Lens 收进 CommandBar）、900（Bento 筛选）、479（移动端收口）。
- 键盘：所有交互控件可 Tab/Enter/Space 操作；Command 面板焦点陷阱 + Esc；抽屉 `aria-expanded`；手风琴与筛选带 `aria-*`；skip link。
- 动效：`prefers-reduced-motion: reduce` 下入场、计数、视差、按压与脉冲均可降级，功能按钮仍可手动操作。
- 打印：`@media print` 白底黑字，隐藏导航/面板/工具，简历与项目详情按 A4 输出。

## 7. 状态与存储契约

| 位置 | 键值 | 说明 |
|---|---|---|
| `localStorage` | `site-theme` = `light` / `dark` / `system` | 主题偏好（兼容旧 `dark` / `light`） |
| `localStorage` | `site-sound` = `on` / `off` | 微音开关，默认 `off` |
| `localStorage` | `site-lens` = `all` / `backend` / `ai` | Role Lens 视角 |
| URL | `?lens=all` / `backend` / `ai` | 显式视角（`all` 时省略） |
| URL | `?demo=lock` / `linucb` / `fallback` / `sandbox` | 首页演练象限 |
| Hash | `#workbench`、`#projects`、`#stack`、`#challenge-N`、`#architecture`、`#workflow`、`#contact` | 锚点直达 |

无登录、无后端、无持久化证据数据；所有演示状态位于内存。

## 8. 门禁、测试与产物

- 命令：`npm run typecheck`（vue-tsc）、`npm run build`（vite build）、`npm run og`（生成 OG 图）、`node release-gate-v7.mjs`（`npm test` 等价）。
- `release-gate-v6.mjs` 为 v6 门禁（683/683 通过，保留作回归基线，但不再是 `npm test` 目标）；`release-gate-v7.mjs` 覆盖源码禁用词与隐私扫描、依赖红线、构建、路由交互、v7 页面行为、375/768/1280/1440 零溢出与截图矩阵。
- 验收产物：`test-results/v7/report.md` 与截图；2026-12-27 最终完整运行 **818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**，门禁的 v7 断言已与当前文案和交互对齐。
- 部署：`vercel.json` 静态构建（`npm run build` → `dist/`），无运行时后端。

## 9. 目录职责

```
src/
├── pages/            Home / ProjectDetail / AiEngineering / Resume / About / NotFound
├── layouts/          DefaultLayout（NavBar + CommandBar + Footer + skip link）
├── components/
│   ├── common/       NavBar、Footer、CommandBar、SlidingPill、SoundToggle、ThemeToggle、BackToTop、LogoMark
│   ├── home/         EngineeringWorkbench、workbench/*（4 个 Lab）、ProjectGallery、TechXRay
│   ├── project/      ChallengeAccordion、ArchitectureDiagram、ProjectCover、CodeBlueprint、InterviewDrawer、MarkdownContent
│   └── ai/           GuardrailTester、CorpusDiffCard
├── composables/      useRoleLens、useCommandBar、useViewTransition、useSound、useScrollChoreography、usePointerCraft、useTheme
├── data/             architecture/、tech-evidence、command-index、self-promo、ai-governance、ai-workflow、about-timeline
├── content/projects/ 4 个项目 Markdown（frontmatter 为唯一内容源）
├── styles/           tokens.css、global.css、fonts.css、code-theme.css
├── utils/            content.ts（虚拟模块/Shiki/markdown-it）、markdown.ts
└── types/            project.ts、demo.ts、ai-engineering.ts 等

release-gate-v*.mjs：版本门禁（根目录，无 scripts/ 目录）
generate-og-image.mjs：OG 图脚本
test-results/：各版本验收产物
docs/：计划、契约、设计手册与归档
```

## 10. 已知边界

- 不接真实后端：演练台与 AI 门禁均为离线仿真，数值为离线记录/本地演算，不冒充线上指标。
- Shiki 代码蓝图与 Markdown 渲染在构建期完成，构建时间随内容增长但运行时包不增加。
- 未做 i18n、SSR、PWA；字体为本地自托管 Geist Sans / Geist Mono（`public/fonts/geist-*.woff2`，由 `index.html` 预加载）。
- v7 门禁通过数、截图与最终验证结论在 lead 集成 Phase 2/3 后更新；在此之前不要把规划中的门禁检查项写成已通过。
- `Site 主题` 的 `system` 模式依赖 `matchMedia`，极老浏览器回退浅色。
