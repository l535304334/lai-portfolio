# ARCHITECTURE.md · v8.0 Tactile Blueprint

> 当前版本 v8.0.0（分支 `feat/v8-kinetic-dossier`，v7 恢复点 `tag v7.0-backup`）。本文以当前代码实现为准；视觉与交互约定见 [docs/design-system.md](docs/design-system.md)，实施计划与验收口径见 [docs/V8_OPTIMIZATION_PLAN.md](docs/V8_OPTIMIZATION_PLAN.md)（唯一权威规格）。

## 1. 概览

- **定位**：2027 春招个人作品集，v8 主题「Tactile Blueprint · 30 秒零疲劳精密实证台」——面试官 30 秒能扫完硬证据，5 分钟能逐层拆解机制、注入故障、核对源码。
- **栈**：Vue 3.5（`<script setup>` + Composition API，无状态管理库）+ Vue Router 4 + Vite 6 + TypeScript 5.6 strict + lucide-vue-next；`markdown-it` + `gray-matter` + `shiki` 仅在构建期使用（devDependencies）。
- **红线**：运行时依赖严格为 `vue` / `vue-router` / `lucide-vue-next` **3 项**；零外部字体/CDN/API 请求（除 GitHub 与邮箱链接）；所有演练、检索与动画在客户端完成；首页入口主包 gzip ≤ 60 KB。
- **相对 v7 的架构级变化**：全站新增时间预算层 `useBriefMode`（`site-brief` + `?mode=brief` + `B` 键）；首页 Hero 由「轮播导语」改为「4 枚机械故障触发键 → 演练台点火」；X-Ray 收为单行反查条并在速审态升级为 4 行决策雷达表；案卷页由 6 节瀑布流重构为「10s 裁决卡 + 4 视窗工程台」；开源页打通「越界注入 → 状态机跳转」因果联动；简历/关于/404 全量去噪。

```
浏览器
  DefaultLayout.vue（Skip link「跳至正文」/ NavBar / BackToTop / Footer）
    ├─ NavBar.vue           4 主链接 + 视角胶囊 + 30s 速审开关 + ⌘K 搜索 + SoundToggle + ThemeToggle
    ├─ CommandBar.vue       5 组命令 / 34 条证据直达（懒加载，不占首屏包）
    ├─ <RouterView>         共享元素转场 useViewTransition
    └─ Footer.vue           Colophon「Vue 3 · TS · 3 依赖 · v8.0」

Home.vue
  ├─ Hero：徽章 + 方案 A 主标题 + 4 枚故障触发键（data-hero-trigger） + 3 CTA
  ├─ EngineeringWorkbench（data-workbench，1280×800 时 ≤ 540px）
  │    └─ LockOrderLab / LinucbLab / CircuitBreakerLab / OfflineSandboxLab
  ├─ ProjectGallery：极简 4 卡 / 速审态 4 行决策雷达矩阵表
  └─ TechXRay：默认 ≤ 48px 单行 6 高频胶囊 + 全部 12 项

ProjectDetail.vue
  ├─ 10s 裁决卡（CASE + 标题 + ≤26 副标 + 3×≤20 约束 + ProjectCover 主图/胶片）
  ├─ 4 视窗（SlidingPill）：01 核心难点 / 02 源码蓝图 / 03 分层架构 / 04 面试追问
  └─ 通览展开 · #challenge-N 深链 · @media print 全展
```

## 2. 构建时内容管道

`vite.config.ts` 只注册 `contentPlugin()`（`src/utils/content.ts`），把本地 Markdown 与数据模块编译成虚拟模块，运行时零 Markdown 解析、零 Shiki 解析：

| 虚拟模块 | 内容 | 消费方 |
|---|---|---|
| `virtual:content` | 4 个项目 frontmatter + 渲染 HTML + v8 字段（`caseCode` / `demoKey` / `constraints` / `codeBlueprints[].highlightLines` / `interviewQas[].tldr`） | 首页、项目列表、Command 面板 |
| `virtual:project-detail` | 按需的项目详情正文（含 Shiki 高亮行与 tldr） | `ProjectDetail.vue` |
| `virtual:ai-engineering-content` | 门禁挑战回合、攻击样本、状态机与治理/工作流内容 | `AiEngineering.vue` |
| `virtual:skills-content` / `virtual:resume-content` / `virtual:personal-content` | 技能、简历、个人信息 | 对应页面 |

- `src/utils/code-blueprint.ts`：`renderCode(code, language, highlightLines)` 在构建期用 Shiki `codeToHtml` + `ShikiTransformer.line` 给命中行追加 `blueprint-line--hl`；`sanitizeHighlightLines` 只保留 1..行数 的整数并去重升序；语言未加载时回退为逐行 `<span class="line blueprint-line--hl">`，保证 DOM 高亮行数始终等于配置合计。
- `CodeBlueprint.vue` 只做展示、复制与角标，不引入 Shiki 运行时；`virtual:project-detail` 单独成异步路由分包，首屏不加载 Shiki / markdown-it。
- `vite.config.ts` 另通过 `define` 注入 `__LAST_UPDATED__`（优先 `git log -1 --format=%cI`，无 git 时回退构建时间）。
- 内容字段可选：缺失 `caseCode` / `constraints` / `codeBlueprints` / `interviewQas` / `tldr` 时对应 UI 自动省略，旧 Markdown 仍可构建。

## 3. 路由与元信息

`src/router/index.ts`：`/`、`/projects/:slug`、`/ai-engineering`、`/resume`、`/about`、`/:pathMatch(.*)*`（404）。

- 重定向：`/ai-practice` → `/ai-engineering`；`/skills` → `/#stack`；`/interview` → `/#projects`；`/projects/exam-system` → `/projects/interactive-quiz-system`。
- 默认标题 `赖睿轩 · 2027 春招 · Java 后端 / 全栈 / AI`，默认描述 `赖睿轩（南昌大学 2027 届）。并发锁序、单事务一致性、3s AI 熔断与离线沙箱——30 秒速览，源码可验。`；`router.afterEach` 同步 `document.title`、`meta[description]`、canonical、`og:*`、`twitter:*`。案卷页在路由默认 meta 之后由 `ProjectDetail.syncMeta` 按载入的 md 覆写：title = `<项目标题> — 赖睿轩`、description = 项目副标、canonical = `SITE_URL + route.path`（门禁按覆写后的实际值断言）。
- 哈希：`#workbench`、`#projects`、`#stack`、`#challenge-N`、`#architecture`、`#workflow`、`#contact`；`scrollBehavior` 在 `#hash` 时平滑定位，`drill-back` 转场期间跳过默认滚动。

## 4. 30s 速审模式（`useBriefMode`）

`src/composables/useBriefMode.ts` 为模块级单例，`App.vue` 在 `onMounted` 调 `initBriefMode()`：

| 契约 | 实现 |
|---|---|
| 存储键 | `localStorage['site-brief']`：`'1'` 开 / `'0'` 关；默认关闭 |
| URL | `?mode=brief` 开启、`?mode=full` 关闭；`syncBriefUrl()` 用 `history.replaceState` 保留其余 query 与 hash |
| DOM | `document.documentElement.dataset.brief` = `'true'` / `'false'`（模块加载即同步，避免首帧闪动） |
| 快捷键 | 全局 `B`（忽略 `meta/ctrl/alt`、`repeat`、输入法组合、`INPUT/TEXTAREA/SELECT`、`contenteditable`、`[role=dialog][aria-modal=true]` 与 CommandBar 打开态） |
| 事件 | 状态真正变化时派发 `brief-mode-change`（`detail: boolean`） |
| 初始化优先级 | URL `?mode=` → `localStorage` → `false`；显式 URL 值会沉淀到存储 |
| 路由同步 | `router.afterEach` 与 `popstate` 同时校准内存状态、dataset 与 URL；从 `/` → `/projects/…` → `/resume` 保持开启 |

消费方：`NavBar` 的 `[data-brief-toggle]` 开关（`● 30s 速审` 暖铜描边）、`LogoMark` 暖铜角标、`ProjectGallery` 4 行决策雷达矩阵表、`Resume` 骨架/修饰语淡化（`[data-resume-brief-toggle]`、`[data-resume-hint]`）、案卷裁决卡与开源/关于的密度收敛。速审只做**时间预算分层**，不删除真实机制与诚实边界。

## 5. 全局壳层与角色视角

### 5.1 Role Lens（`useRoleLens`，v7 延续）

- 单例 `RoleLens = 'all' | 'backend' | 'ai'`，标签「全览 / 后端 / AI」；初始化 `?lens=` → `site-lens` → `'all'`；别名 `java` / `java-backend` → `backend`，`fullstack` / `fullstack-ai` → `ai`。
- 写入 `html[data-lens]`、`site-lens` 与 `?lens=`（`all` 删除参数），派发 `role-lens-change`；`syncLensFromQuery` 供路由与 `popstate` 同步。
- v8：顶栏胶囊精简为「视角：全览」，`<980px` 收进 CommandBar；简历页 `?lens=` 预选视角，提示条与高亮数随视角变化。

### 5.2 Command Palette

- 入口：顶栏搜索或 `⌘K` / `Ctrl+K`；Esc 关闭，焦点陷阱；懒加载组件不占首屏关键包。
- 5 组：`页面导航`、`项目案卷`、`现场演练`、`技术证据`、`快捷操作`；`src/data/command-index.ts` 提供 34 条技术证据（30 条案卷 + 4 条演练），`COMMAND_EVIDENCE_COUNT` 为唯一口径。
- v8：`快捷操作` 新增「切换 30s 速审模式 (B)」与「复制 60 字电梯介绍」（`SELF_PROMO_TEXT`，去空白 60 字）；眉标/占位/空态/页脚文案按计划 §3A 精简。

### 5.3 壳层组件

- `NavBar`：4 主链接（`aria-label` 项目案例 / AI 护栏 / 在线简历 / 演进与联系）+ 视角胶囊 + 30s 速审开关 + 搜索 + 音效（关/开）+ 主题（浅色/深色/系统）。
- `Footer`：`Vue 3 · TS · 3 依赖 · v8.0`，移除重复的「复制自荐语」按钮；右区 `构建 YYYY-MM-DD` / `↑ 顶` / `⌘/Ctrl K`。
- `BackToTop`：`回到顶部 · XX%`，滚动进度驱动；`DefaultLayout` 的 skip link 文案「跳至正文」。

## 6. 首页：一镜首屏 × 实证台 × X-Ray × Bento

- **Hero**：徽章「赖睿轩 · 南昌大学 2027 届」；`h1` 方案 A「写能扛并发、敢注入故障的 Java 后端。」；删除 v7 轮播导语；4 枚触发键 `[data-hero-trigger=lock|linucb|fallback|sandbox]`（⚡ 造一次死锁 / 📈 抓覆盖收缩 / 🔌 拔掉大模型 / 🛡 投掷恶意包），点击切 Tab 并向 Lab 派发点火；速览条「江南出行实习 · 4 项交付 · 源码可验」；CTA `在线简历 →` / `GitHub ↗` / `复制邮箱`（点击原位 `✓ 已复制`）。
- **EngineeringWorkbench**（`[data-workbench]`）：恒深炭黑仪器面板，`1280×800` 下整台高度 ≤ 540px 且底边 ≤ 800；标题「工程实证台」，单行等宽铭牌，脚注「本地实时演算 · 零外网请求」；支持 `?demo=` 与 `workbench:demo`；`<640px` Tab 2×2 键帽。4 个 Lab：
  - LAB 01 并发锁序（`LockOrderLab`）：`反向加锁` / `统一锁序` / `注入抢单` / `复位`，删除文字步骤卡，改单行动态遥测带（T1/T2 等待、DEADLOCK / COMMITTED）。
  - LAB 02 LinUCB 调参（`LinucbLab`）：`7.1% → 8.9% → 10.0%` 调优标尺 + α 滑杆 + 混合反馈，保留 72 万次离线仿真口径。
  - LAB 03 AI 3s 熔断（`CircuitBreakerLab`）：左右双联「4 字段脱敏切面 | 物理断路器」，`拔掉模型` / `发起推荐` / `复位`；3.0s 超时 → OPEN → 本地 FALLBACK。
  - LAB 04 离线安全沙箱（`OfflineSandboxLab`）：单行 4 载荷芯片（ZIP Slip / 50MB 炸弹 / XXE 注入 / 5,909 合法题）+ 4 闸门灯带 + 单行拦截码。
- **TechXRay**（`[data-xray]`）：默认 ≤ 48px 单行 6 颗高频胶囊（Java 17 / MySQL 8 / Redis / DeepSeek / Vue 3 / IndexedDB）+「全部 12 项 ▾」，点击展开 12 项证据条并聚光灯对应项目卡。
- **ProjectGallery**：4 卡，统一「标题 + ≤24 字结论 + 3 组读数 + 图 + `拆解 →` / `源码 ↗` + `↻ 演练`」，删除 `bento-card__points`；速审态渲染 4 行决策雷达矩阵表（项目 × 硬约束 × 核心机制 × 实测读数 × 操作）。

## 7. 项目案卷：10s 裁决卡 × 4 视窗

`ProjectDetail.vue`（[data-detail-rail]、[data-verdict-card]）：

1. **裁决卡**：`CASE 0X` + 标题 + ≤26 字副标 + 3 条 ≤20 字约束胶囊；右侧/紧邻 `ProjectCover` 主图版 + 3 帧胶片带 + 缩放灯箱（100% / 200% / Esc）。v7 的 180 字概览段与 Rail metrics 已删除。
2. **Rail**：`← 返回` / `↻ 演练` / `源码 ↗` / `通览展开`；≤1080px 改为顶部可折叠导航。
3. **4 视窗**（`SlidingPill`，`[data-detail-tab]` = `challenges|blueprints|architecture|interview`，`[data-detail-pane]` 四块常驻 DOM，非激活 `display:none`）：
   - 01 核心难点：`ChallengeAccordion` 每项 `[data-challenge-card]`，标签「问题 / 解法 / 结果」，各 ≤45 字（去 `**` 与空白），`#challenge-N` 深链自动切回 01 并展开目标、`hashchange` 同步；
   - 02 源码蓝图：`CodeBlueprint` 一次性渲染全部 `codeBlueprints`，关键行 `.blueprint-line--hl` 带暖铜/松绿左标条与微底色；
   - 03 分层架构：`ArchitectureDiagram` 的 `[data-arch-mode=normal|fault]`（正常脉冲 / 故障注入），650ms/节点脉冲 + 单行解说；
   - 04 面试追问：`InterviewDrawer`，问题下方直接露出 `tldr`（≤18 字），展开后见答法与诚实边界。
4. **通览展开**（`[data-overview-toggle]`）：`aria-pressed` 切换，四 pane 同时可见并追加「边界与下一步」；再点回单视窗。
5. **打印**：`@media print` 强制四 pane 全显、难点展开、outro 显示，隐藏 rail / 胶片 / 灯箱 / 按钮，白底黑字。
6. **高度**：1280 宽、默认 tab 01、无 hash 时整页 `scrollHeight` ≤ 1700px。

## 8. 其余页面

- **简历 `/resume`**：工具栏 `← 首页` / 视角胶囊 / `30s 骨架` / `复制纯文本` / `导出 PDF`（无重复邮箱按钮）；邮箱点击复制 + 轻 Toast；提示条 `后端视角 · N 处高亮`（`[data-resume-highlight-count]`，N 与 DOM `mark` 一致，默认后端视角 21）；全部 bullet ≤42 字且粗体锚点前置；速审态非粗体修饰语淡化至 opacity ≤ 0.3 并启用 30s 骨架；打印白底黑字、全内容、无淡化；375 工具栏不溢出。
- **开源 `/ai-engineering`**：删除重复第 6 节 Markdown，收敛 3 主模块（01 两个开源 Skill / 02 状态机 × 越界联动作战台 / 03 治理矩阵与语料 Diff）；`GuardrailTester` 3 攻击键「让 REVIEW 改稿 / 让 FORMAT 改结论 / 跳 AUDIT 报完成」通过事件令状态机切到 `04` / `06` / `07` 并触发赤陶脉冲；`AUDIT` 默认折叠于「07 AUDIT 核对表 ▾」，攻击 audit 时自动展开；治理矩阵每格 ≤28 字；`CorpusDiffCard` 保留「虚构示例」；整页 main 可见字数 ≤2700。
- **关于 `/about`**：4 胶囊 + `EVOLUTION` 眉标「工程演进与原则」，删除 3 段复读正文；时间轴单行 Diff（`- 瓶颈` ≤24 / `+ 跃迁` ≤28），默认展开最新 1 条 + `全部展开` / `仅看最新`；信条 ≤34 字；1 行 3 入口联系卡（复制邮箱 / 复制 60 字自荐 / 在线简历 →），复制内容 = `SELF_PROMO_TEXT`。
- **404 `/not-found`**：主按钮 `返回实证台` / `全局检索`（打开 CommandBar）；终端 `[data-terminal]` 支持 `tldr`（4 条硬证据）/ `hire`（复制邮箱 + 60 字自荐）/ `brief`（开速审回首页）/ `ls` / `open` / `demo` / `clear`；快捷芯片 `tldr` / `demo lock` / `ls` / `hire`；无 v7 的 3 处重复提示。

## 9. 主题与视觉

- Tokens 唯一来源 `src/styles/tokens.css`，全局样式 `src/styles/global.css`；v8 新增 `--color-brief*`（暖铜速审识别色）、`--color-matrix*`（决策雷达矩阵表表面）、`--color-annot*`（案卷标注）。
- `site-theme`：`light` / `dark` / `system`，`html[data-theme]` 驱动；首页 Lab 01–04 恒深色仪器面板，不随主题反转。
- 禁止蓝紫渐变、玻璃拟态 / `backdrop-filter`、粒子背景、霓虹光晕、`orb` 等；纸面点阵仅用于仪器视口。

## 10. 可访问性、响应式、打印

- 视口矩阵：375 / 768 / 1280 / 1440；关键断点 1080（案卷 rail）、980（视角胶囊收进 CommandBar）、900（Bento 筛选）、640（Lab 3 双联堆叠与 2×2 键帽）、479（移动端收口）。
- 键盘：所有交互控件可 Tab/Enter/Space；Command 面板焦点陷阱 + Esc；`B` 键速审在输入态/对话框内不抢键；手风琴/抽屉/开关带 `aria-expanded` / `aria-pressed` / `aria-controls`；skip link。
- 动效：`prefers-reduced-motion: reduce` 下入场、计数、视差、按压、脉冲均可降级，机制按钮仍可手动完成；速审切换与打印不依赖动画。
- 打印：`@media print` 白底黑字，隐藏导航/rail/工具/Toast，简历与案卷（含 4 视窗与折叠难点）按 A4 全量输出。

## 11. 状态与存储契约

| 位置 | 键值 | 说明 |
|---|---|---|
| `localStorage` | `site-theme` = `light` / `dark` / `system` | 主题偏好 |
| `localStorage` | `site-sound` = `on` / `off` | 微音开关，默认 `off` |
| `localStorage` | `site-lens` = `all` / `backend` / `ai` | Role Lens 视角 |
| `localStorage` | `site-brief` = `1` / `0` | 30s 速审开关，默认关闭 |
| URL | `?lens=all|backend|ai` | 显式视角（`all` 时省略） |
| URL | `?mode=brief` / `?mode=full` | 速审显式状态（关闭时删除） |
| URL | `?demo=lock|linucb|fallback|sandbox` | 首页演练象限 |
| Hash | `#workbench`、`#projects`、`#stack`、`#challenge-N`、`#architecture`、`#workflow`、`#contact` | 锚点直达 |

无登录、无后端、无持久化证据数据；所有演示状态位于内存。

## 12. 门禁、测试与产物

- 命令顺序：`npm run typecheck`（`vue-tsc --noEmit`）→ `npm run build`（`vite build`）→ `npm run og`（`generate-og-image.mjs`）→ `node release-gate-v8.mjs`（`npm test` 等价，`npm run gate` 同义）。
- `release-gate-v8.mjs`：由 v7 门禁演进（保留 helpers / `ensureServer` / `settle` / `revealState` / `watchErrors` / 截图 / 报告结构），新增/改写 v8 断言——静态（3 依赖、无 CDN、不运行时引 markdown-it/shiki、禁词/禁风格/旧文案残留、版本 8.0.0、OG 存在）、构建（入口 gzip ≤60 KB 且首屏不引 Shiki/markdown-it）、速审全链路、首页一镜与 4 触发键、X-Ray/画廊/雷达表、四案卷（裁决卡 / 4 视窗 / 高亮行 / tldr / 深链 / 打印 / 灯箱）、简历（21 高亮 / ≤42 字 / 淡化 / 打印）、开源（3 模块 / 联动 / AUDIT 折叠 / ≤2700 字）、关于、404、壳层微文案、375/768/1280/1440 零溢出矩阵、深浅色截图、WCAG AA 对比抽样、reduced-motion 与控制台零 error。
- 产物：`test-results/v8/report.md` 与截图（报告含 PASS/FAIL/跳过统计、逐项证据、关键数值）；`test-results/` 在 `.gitignore` 内。
- `release-gate-v6.mjs` / `release-gate-v7.mjs` 保留为历史基线，**不得修改**；v7 最终记录为 818 PASS / 0 FAIL。v8 最终结果：**1218 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（2026-12-28 默认全量运行，含 typecheck + build，约 350s），报告 `test-results/v8/report.md`（29 张截图 + 2 份 A4 打印 PDF）。分段：static 177 / build 7 / brief 58 / home 142 / detail 401 / resume 48 / ai 65 / about 44 / notfound 42 / shell 87 / responsive 56 / a11y 29 / screenshots 62。
- 部署：`vercel.json` 静态构建（`npm run build` → `dist/`），无运行时后端。

## 13. 目录职责

```
src/
├── pages/            Home / ProjectDetail / AiEngineering / Resume / About / NotFound
├── layouts/          DefaultLayout（NavBar + CommandBar + Footer + skip link）
├── components/
│   ├── common/       NavBar、Footer、CommandBar、SlidingPill、SoundToggle、ThemeToggle、BackToTop、LogoMark
│   ├── home/         EngineeringWorkbench、workbench/*（4 个 Lab）、ProjectGallery、TechXRay
│   ├── project/      ChallengeAccordion、ArchitectureDiagram、ProjectCover、CodeBlueprint、InterviewDrawer、MarkdownContent
│   └── ai/           GuardrailTester、CorpusDiffCard
├── composables/      useBriefMode、useRoleLens、useCommandBar、useViewTransition、useSound、useScrollChoreography、usePointerCraft、useTheme
├── data/             architecture/、tech-evidence、command-index、self-promo、ai-governance、ai-workflow、about-timeline
├── content/projects/ 4 个项目 Markdown（frontmatter 为唯一内容源，含 highlightLines / tldr）
├── styles/           tokens.css、global.css、fonts.css、code-theme.css
├── utils/            content.ts（虚拟模块）、code-blueprint.ts（Shiki 高亮行）、markdown.ts
└── types/            project.ts、demo.ts、ai-engineering.ts、decision.ts 等

release-gate-v*.mjs：版本门禁（根目录，无 scripts/ 目录）
generate-og-image.mjs：v8 OG 图脚本（1200×630）
test-results/：各版本验收产物（gitignore）
docs/：计划、设计手册与归档
```

## 14. 已知边界

- 不接真实后端：演练台、X-Ray 与 AI 门禁均为离线仿真，数值为离线记录/本地演算，不冒充线上指标。
- 30s 速审是密度分层而非内容删减：完整态仍保留全部机制、诚实边界与源码；速审态只隐藏长段落并切换聚合视图。
- 高亮行与 tldr 依赖 frontmatter；缺失时对应 UI 自动省略，门禁对 4 篇案卷按计划值断言。
- 入口 gzip 以构建产物 `dist/assets/index-*.js` 的 gzip 体积为准（口径 `gzip 后字节 / 1024`，与 v7 `checkEntryBundle` 一致）；本次入口 `index-*.js`（最终复核 `index-AAJYV5t4.js`）raw 161,869 B / gzip 60,165 B = 58.75 KiB（Vite 十进制显示 60.17 kB，上限 60 KiB，余量 1.25 KiB）；Shiki/markdown-it 仅在详情异步分包与构建期出现，首屏不加载。
- 字体为本地自托管 Geist Sans / Geist Mono（`public/fonts/geist-*.woff2`，由 `index.html` 预加载）；`system` 主题依赖 `matchMedia`，极老浏览器回退浅色。
- 打印验证以 Playwright `emulateMedia({ media: 'print' })` 的页面可见性/样式断言 + 2 份真实 A4 PDF（`project-jiangnan-print.pdf`、`resume-dark-print.pdf`，由门禁 `page.pdf()` 产出并校验 `%PDF` 魔数与页数）为准；手工导出 PDF 仍依浏览器打印引擎而定。
- 未做 i18n、SSR、PWA；`release-gate-v8.mjs` 通过数、截图与最终验证结论以 `test-results/v8/report.md` 为准，未实测的检查项不写成已通过。
