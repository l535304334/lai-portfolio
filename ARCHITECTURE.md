# Architecture — Portfolio v6.0.0

> 本文件为系统架构唯一权威来源（SSOT），以当前代码实现为准。最后同步：2026-12-27。
> 交互契约细节见 [docs/V6_CONTRACT.md](docs/V6_CONTRACT.md)；设计令牌见 [src/styles/tokens.css](src/styles/tokens.css)。

## 1. 总览

纯前端静态 SPA：**Vue 3.5 + TypeScript 5.6 strict + Vite 6 + Vue Router 4 + Lucide Vue**。运行时依赖严格 3 项，无后端、无数据库、无 UI/CSS/状态库。所有高阶动效由原生能力实现：View Transitions API、Web Audio API、IntersectionObserver、Pointer Events、ResizeObserver 与 CSS 弹簧曲线。

```
Markdown SSOT (src/content) ──构建期──▶ 虚拟模块 ──▶ 页面/组件
                                              │
                    ┌─────────────────────────┴─────────────────────────┐
                    │  v6 引擎层                                         │
                    │  useViewTransition · useSound · useScrollChoreography │
                    │  usePointerCraft · SlidingPill · SoundToggle         │
                    └─────────────────────────┬─────────────────────────┘
                                              │
         Home（演练台/Bento/X-Ray）· ProjectDetail（rail/手风琴/数据流/灯箱）
         Resume（Recruiter Lens）· AiEngineering（8 模式/矩阵）· About（git-log）
         NotFound（HTTP 诊断）· 404 保留真实路径与关键词推荐
```

## 2. 构建时内容管线

`src/utils/content.ts` 在构建期用 `gray-matter`、`markdown-it`、`Shiki` 将 Markdown 编译为虚拟模块：

| 虚拟模块 | 数据源 | 消费方 |
|---|---|---|
| `virtual:content` | `src/content/projects/*.md`（摘要） | Home · ProjectGallery |
| `virtual:project-detail` | `src/content/projects/*.md`（全文 + 挑战/图库/架构） | ProjectDetail · ChallengeAccordion · ArchitectureDiagram |
| `virtual:ai-engineering-content` | `src/content/ai-engineering/index.md` | AiEngineering |
| `virtual:skills-content` | `src/content/skills/index.md` | 技术栈/证据（遗留兼容） |
| `virtual:resume-content` | `src/content/resume/index.md` | Resume |
| `virtual:personal-content` | `src/content/personal/about.md` | About |

- 项目详情在渲染全文 `html` 的同时，解析出 `introHtml`、`outroHtml`、`challenges[]`（`id / number / title / badge / problemHtml / solutionHtml / resultHtml`）；`challengeBadges` 来自 frontmatter，缺失时从「结果」首句截断兜底。
- `docs/V6_CONTRACT.md` §8 定义了精确解析边界：不破坏 `html / gallery / abstract` 既有字段。
- v6 新增数据模块（非 Markdown、强类型静态数据）：`src/data/tech-evidence.ts`（12 项技术→项目证据）、`src/data/architecture/index.ts`（`dataFlow` 脉冲链路）、`src/data/ai-workflow.ts`（8 模式）、`src/data/ai-governance.ts`（4 行治理矩阵）、`src/data/about-timeline.ts`（4 个演进节点 + 3 信条）。
- `vite.config.ts` 注入 `__LAST_UPDATED__` 与 `__GIT_COMMIT__` 供页脚展示。

## 3. 路由结构（`src/router/index.ts`）

| 路由 | 页面 | 关键交互 |
|---|---|---|
| `/` | Home | Hero + 微演练台 `#workbench` + `ProjectGallery`（Bento + X-Ray）；`?demo=lock\|linucb\|fallback` |
| `/projects/:slug` | ProjectDetail | 左栏 sticky rail、手风琴、灯箱、架构脉冲；未知 slug → 404 且保留原路径 |
| `/ai-engineering` | AiEngineering | 8 模式状态机 `#workflow`、治理矩阵 |
| `/resume` | Resume | Recruiter Lens；`?lens=full\|backend\|ai` |
| `/about` | About | `git log --graph` 时间轴、3 信条、`#contact` |
| `/:pathMatch(.*)*` | NotFound | HTTP 诊断终端、关键词推荐、搜索面板 |
| 重定向 | `/ai-practice` → `/ai-engineering`、`/skills` → `/#stack`、`/interview` → `/#projects`、`/projects/exam-system` → `/projects/interactive-quiz-system` | 兼容旧外链 |

- `router.afterEach` 同步 `document.title`、`meta description`、canonical 与 Open Graph/Twitter 文本。
- 详情页在 `onMounted` 与 `watch(project)` 中用 `notFoundLocation()` 转到 `name: 'not-found'`，并把 `pathMatch` 设为 `route.path` 的段数组，保证 404 终端卡显示真实请求路径、关键词推荐正确。

## 4. v6 交互引擎层

| 模块 | 职责 | 关键实现 |
|---|---|---|
| `composables/useViewTransition.ts` | 共享元素路由转场 | 仅在 `startViewTransition` 存在且非 reduced-motion 时启用；动态设置 `view-transition-name: project-cover-<slug>`，`drill-in` / `drill-back` 方向属性；`finally` 清理；失败回退 `router.push` |
| `components/common/SlidingPill.vue` | 分段控件滑动指示块 | `ResizeObserver` + `offsetLeft/offsetWidth`；`transform` + `width`；弹簧曲线 `cubic-bezier(0.34, 1.4, 0.64, 1)`；`role=tablist/tab`、方向键/Home/End；切 Tab 播放 `tick` |
| `composables/useSound.ts` + `components/common/SoundToggle.vue` | 静音默认的 Web Audio 微音 | 单例状态；`localStorage('site-sound')` 为 `on/off`；`tick/confirm/copy/alert` 25–90ms、gain ≤ 0.06；懒创建 `AudioContext`；异常静默 |
| `composables/useScrollChoreography.ts` | 错峰入场 + 数字计数 | 全局注册 `vReveal`/`vCount`（`main.ts`）；`IntersectionObserver threshold .12`；延迟 ≤ 220ms；600ms `easeOutQuart` 计数；`data-counted="1"`；reduced-motion 直接终态 |
| `composables/usePointerCraft.ts` | 指针高光 + 设备画框视差 | 仅 `(hover:hover) and (pointer:fine)` 且非 reduced-motion；写 `--mx/--my` 与 `--tilt-*` 变量；触屏与减少动效直接跳过 |
| `components/home/EngineeringWorkbench.vue` | 首页 3 场景微演练台 | 锁序：150ms 起步、480ms/步、300ms settle；LinUCB：α 与混合反馈切换 8 章柱状与三组真实结果；AI：700ms `MODEL` / 3000ms `FALLBACK`，入参仅 `idx/price/duration/seats` |
| `components/home/TechXRay.vue` + `ProjectGallery.vue` | Bento + X-Ray 聚光灯 | 12 项技术、4 组；点击激活/取消；`.is-dimmed` / `.is-evidence`；`Esc` 与空白退出；筛选 `all/backend/fullstack/offline` 与计数 |
| `components/project/ArchitectureDiagram.vue` | 架构数据流脉冲 | 650ms/步；`dataFlow` 节点顺序；上一步/下一步/重播/停止；`aria-live`；reduced-motion 可手动逐步 |
| `components/project/ChallengeAccordion.vue` | 难点手风琴 | `grid-template-rows: 0fr → 1fr`；默认首项；整组展开/收起；打印强制全展开 |
| `components/project/ProjectCover.vue` | 封面与灯箱 | 封面 + gallery 去重合并；`←/→`、计数器、`FIG. 0X`、Esc、焦点还原、滚动锁；桌面 zoom hint hover/focus 显现、触屏常显 |
| `components/project/ProjectDetail.vue` | 案卷阅读布局 | ≥1080px 左栏 210px sticky rail（缩略、3 指标、3 节目录、进度、返回/GitHub、展开开关）；移动端折叠为紧凑栏 |
| `components/common/NavBar.vue` / `CommandBar.vue` / `BackToTop.vue` / `Footer.vue` | 全站外壳 | 导航共享细线指示器（`aria-current` + 隐藏当前项指示线）；SoundToggle 位于 ThemeToggle 左侧；CommandBar 4 组 15 动作 + 搜索；环形阅读进度（`data-progress`）；Footer Colophon 与 `Ctrl K` 入口 |

## 5. 主题与设计系统

- **视觉 SSOT**：`src/styles/tokens.css` —— Warm Stone × Charcoal Ink × Deep Forest Pine，60-30-10：
  - 浅色：画布 `#f3efe8`、卡片 `#fcfbf8`、墨炭 `#191815`、深松绿 `#1e4e3d`、危险语义 `#9a3f2f`。
  - 深色：画布 `#131311`、卡片 `#1b1a17`、象牙 `#f3efe8`、鼠尾草绿 `#6eb89b`、危险语义 `#e08a76`。
- 动效令牌：`--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)`、`--ease-spring-soft`、`--duration-spring: 420ms`；`--transition-fast/normal`。
- 主题存储：`site-theme ∈ light | dark | system`（`useTheme`；`index.html` 内联脚本防首帧闪烁；`system` 跟随 `prefers-color-scheme`）。循环顺序 `light → dark → system`。
- 字体自托管于 `public/fonts/`，`font-display: optional` 与关键 preload 控制 CLS。
- 禁止：蓝紫渐变、粒子背景、玻璃拟态/`backdrop-filter`、发光边框、悬浮光球、霓虹光晕。门禁源码扫描对此有拦截。

## 6. 无障碍、响应式与打印

- 全站：skip-link、`main` 唯一、`h1` 每页唯一、焦点可见、`aria-expanded/aria-selected/aria-pressed/aria-live`、Esc 关闭弹层。
- 视口矩阵：`375 / 768 / 1280` 无横向溢出；375 导航单行（链接/搜索/SoundToggle 全部保留可见），CommandBar 与演练台不撑破页面。
- `prefers-reduced-motion: reduce`：入场直接终态、计数直接终值、视图转场/指针视差/按压动效关闭；演练台仍可完成死锁与统一锁序演示。
- 打印：
  - 简历：`@media print` 白底 `#fff`、正文 `#111`、`.lens-faded` 与 `.lens-mark` 强制还原为不透明/透明底黑字、工具栏隐藏；深色主题下同样成立。
  - 详情：打印时隐藏 rail 与阅读进度条；手风琴 `grid-template-rows: 1fr !important` 全部展开。
- 触屏：`@media (hover: none)` 下封面放大角标常显；悬停专属交互不成为唯一入口。

## 7. 状态与存储

| Key | 值 | 说明 |
|---|---|---|
| `site-theme` | `light \| dark \| system` | 主题偏好；缺省 `light`（与 `index.html` 一致） |
| `site-sound` | `on \| off` | 微音开关；缺省 `off`（默认静音） |
| URL `?demo=` | `lock \| linucb \| fallback` | 首页演练台直达 |
| URL `?lens=` | `full \| backend \| ai` | 简历透视视角 |
| URL hash | `#workbench` `#projects` `#details` `#gallery` `#architecture` `#workflow` `#contact` | 页内定位与旧路由兼容 |

无其他持久状态；无后台请求、无分析脚本、无 Cookie。

## 8. 门禁、资产与部署

- `npm run build`：`vue-tsc --noEmit && vite build`，0 错误门槛。
- `npm test`：`node release-gate-v6.mjs`，覆盖：
  1. 静态：依赖 3 项、版本 `6.0.0`、4 篇副标题、8 模式/4 行治理/4 节点时间轴、禁用 AI 模板色/玻璃拟态/粒子扫描、关键文件存在。
  2. 构建与 preview（4173；`--skip-build` 可复用已有 dist）。
  3. 9 路由 × 375/768/1280 的 HTTP、`h1`、meta、title、横向溢出、`main` 唯一、空 href、内部黑话、禁词（考研/408）、AI 模板口号与 JS 错误。
  4. 首页、项目详情、简历、开源/关于、404/外壳、响应式/reduced-motion/触屏 的交互断言。
  5. 截图矩阵：`test-results/v6/*.png`（10 张）+ `project-print.pdf` / `resume-dark-print.pdf` + `report.md`。
  6. 门槛：`passed ≥ 219`。当前 v6 实测 **683 passed / 0 failed**（以 `report.md` 为准）。截图阶段会对 `[data-reveal]` 元素做揭示断言，并对全页截图检查连续页面底色空白带（必须 <300px），避免“DOM 已渲染但截图为空”的假绿。
- 门禁运行环境需允许 esbuild 启动子进程与 Chromium 启动；若在受限沙箱出现 `spawn EPERM`，使用完整权限终端执行。
- 部署：Vercel（`vercel.json` SPA rewrites）。`push` 到 `master` 触发自动部署；由仓库所有者确认后手动执行，不自动推送。
- 历史门禁 `release-gate-v5.mjs` 保留作回归参考，不再作为 `npm test` 入口。

## 9. 目录职责

| 目录 | 职责 |
|---|---|
| `src/pages/` | 6 个路由页面 |
| `src/components/common/` | 外壳与可复用控件（Nav/Command/BackToTop/Footer/SlidingPill/SoundToggle/ThemeToggle/LogoMark） |
| `src/components/home/` | 首页专属：EngineeringWorkbench / ProjectGallery / TechXRay |
| `src/components/project/` | 案卷专属：ProjectDetail 子组件 + MarkdownContent |
| `src/composables/` | 交互引擎与共享状态 |
| `src/data/` | 强类型视觉/证据数据（非 Markdown） |
| `src/content/` | 唯一内容源 Markdown |
| `src/types/` | 内容/项目/简历/个人/AI/架构类型 |
| `src/utils/` | content 管线与 markdown 渲染 |
| `docs/` | 契约、设计系统、内容模型、开发/部署/维护手册与归档 |
| `public/` | 自托管字体、og 图、favicon、图片资源 |
| `test-results/v6/` | 门禁报告与截图/PDF（不入库） |

## 10. 已知边界

- 演练台是**前端机制演示**，不连接真实后端；数值来自离线仿真/仓库实现，页面已注明。
- 关于页短哈希为可视化模拟标识，不宣称是真实 git commit。
- 浏览器不支持 View Transitions 时退化为瞬时导航，不影响阅读与交互。
- 项目历史数据与结论口径以对应 Markdown 的边界说明为准；门禁只验证呈现与交互，不重新运行离线实验。
