# 赖睿轩 · 个人网站（v7.0）

面向 **2027 届春招** 的 **«Atelier Instrument · 精密工程实证台»**：在 **Warm Stone × Charcoal Ink × Deep Forest Pine** 暖石出版物色系上加入 **Warm Brass 暖铜仪标**，把后端机制做成可上手拆解、可注入故障、可核对证据的仪器。Vue 3 + TypeScript + Vite，Markdown 与 Shiki 只在构建期处理，无后端、无 UI/CSS 框架、仅 3 个运行时依赖。

- 线上地址：https://lai-portfolio-xi.vercel.app
- 本地开发：`npm run dev`
- 构建与检查：`npm run typecheck` → `npm run build` → `npm test`
- 重新生成分享图：`npm run og`
- 计划与契约：`docs/V7_OPTIMIZATION_PLAN.md` · 架构说明：`ARCHITECTURE.md` · 设计系统：`docs/design-system.md`

> 版本状态：`package.json` 7.0.0，Phase 1/2/3 已全部集成，`npm test`（`release-gate-v7.mjs`）最终结果 **818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（2026-12-27），证据见 `test-results/v7/report.md` 与截图；`release-gate-v6.mjs` 保留作历史回归参考。当前在 `feat/v7-atelier-instrument` 分支本地收口，未 push；交接状态见 `HANDOFF.md`。

## v7.0 看点

- **视觉升维**：纸面工程坐标点阵只铺在仪器视口内，容器四角加 6px 定位十字标，暖铜（`#8a5a18` / 深色 `#dfb05c`）承担排队等待、`α·σ` 探索红利、基线与企业徽标，信号赤陶承担死锁、熔断与拦截；按钮带 1px 顶边内高光与按压行程。首页演练台恒为深炭黑仪器面板，不随浅/深主题反转。
- **4 象限「活体工程实证台」**（`LAB 01–04 // LIVE INSTRUMENT`）：`01` 并发锁序（无序加锁 vs 统一锁序 + `SKIP LOCKED`，展示 `Lock-Wait Graph` 等待环与行锁队列）、`02` LinUCB（`μ + α·σ` 堆叠示意 + Random / Weakest-first 基线）、`03` AI 3s 熔断（脱敏入参切面 + 3.0s 物理断路器跳闸到本地 `FALLBACK`）、`04` 离线安全沙箱（4 类载荷投掷 + 4 层闸门拦截日志）。全部本地实时演算，`?demo=lock|linucb|fallback|sandbox` 直达。
- **全站 Role Lens**：顶栏「全览 / Java 后端 / 全栈 · AI」单例视角，写入 `localStorage('site-lens')`，与 URL `?lens=` 双向同步，并驱动首页高亮、命令面板快捷切换与 `/resume` 透视器。
- **Command Palette v7 证据直达**：`Ctrl/⌘ K` 打开 5 组面板（页面导航 / 项目案卷 / 现场演练 / 技术证据 / 快捷操作）；34 条技术证据词条（`SKIP LOCKED`、`Cholesky`、`Zip Slip`、`msgSecCheck`、`生成列`、`SHA-256` 等）直达项目难点锚点或对应演练台。
- **去重 Bento 与 X-Ray 证据索引单**：项目卡不再重复渲染两套指标；X-Ray 未选态保持克制，选中后展开证据索引单，每条写明项目与机制，并直达 `/projects/<slug>#challenge-N` 自动展开高亮对应难点。
- **项目案卷 6 节**：`01 工程概览`（`CASE 0X` + 3 项约束速览）/ `02 核心难点`（`#challenge-N` 锚点）/ `03 机制蓝图`（构建时 Shiki 预渲染的脱敏代码/DDL，支持复制）/ `04 面试追问`（每个项目 3 道硬核追问，默认收起）/ `05 图版证据`（主图版 + 胶片带 + 100% / 200% 灯箱缩放）/ `06 系统分层`（架构图故障注入视角）。无数据的节自动省略，兼容旧 frontmatter。
- **简历 / 开源 / 关于 / 404 的 v7 交互**：
  - 简历：接入全局 Role Lens，新增「复制纯文本简历」、`.no-print` 的「案卷 / 演练 / 源码」快捷入口，深色主题 A4 打印仍为白底黑字。
  - 开源：8 模式流水线改为桌面 4×2 折行网格并支持方向键；新增「越界故障注入器」，对 `REVIEW / FORMAT / AUDIT` 的越界操作给出赤陶拦截日志；语料 Skill 增加「旧命题 → 新反例 → 留痕修订」Diff 卡。
  - 关于：时间轴升级为 Git Diff 编年史（`- 瓶颈` / `+ 跃迁`），支持「全部展开 / 仅看最新」，联系卡去重并新增「复制 100 字自荐语」。
  - 404：终端可真实输入 `help / ls / open / demo / clear` 或关键词，输出可点击的匹配路由；未知 slug 仍保留真实请求路径。
- **原生触感**：默认静音的 Web Audio 微音（`tick / confirm / copy / alert / relay / switch / gate-block`，0 外部资源）、物理按压、暖象牙指针高光、设备画框轻视差、弹簧滑动指示块。

## 页面

- **首页**（`/`）：Hero 双栏（4 句可点播导语，悬停/聚焦暂停）+ 4 象限演练台 + 去重 Bento 画廊 + X-Ray 证据索引。`?demo=lock|linucb|fallback|sandbox` 直达演练场景。
- **项目案卷**（`/projects/:slug`）：江南出行智慧服务平台、自适应刷题系统、两地 Love 微信小程序、通用离线刷题系统；6 节阅读结构与难点深链。
- **开源与 AI 护栏**（`/ai-engineering`）：两个 Agent Skill、8 模式流水线与越界故障注入器、语料命题修订 Diff 卡、业务 AI 防护对比矩阵。
- **在线简历**（`/resume`）：支持 `?lens=all|backend|ai`（别名 `full` 归一为 `all`），复制纯文本与浏览器打印 A4。
- **关于**（`/about`）：Git Diff 编年史、3 条工程信条、去重联系入口。
- **404**（`/:pathMatch(.*)*`）：可输入诊断终端 + 关键词匹配推荐。
- 旧路由兼容：`/ai-practice` → `/ai-engineering`、`/skills` → `/#stack`、`/interview` → `/#projects`、`/projects/exam-system` → `/projects/interactive-quiz-system`。

## 验收

`npm test` 运行 `release-gate-v7.mjs`：覆盖源码禁词与隐私红线、依赖审计、构建与 preview、9 路由 × 4 视口矩阵、首页 4 演练台与命令面板、案卷 6 节、简历/开源/关于/404 交互、深色打印与截图矩阵，并输出 `test-results/v7/`。2026-12-27 最终完整运行结果：**818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**，报告为 `test-results/v7/report.md`，10 张必需截图与附加的手机/平板/打印截图均已生成。v6 的历史基线是 `test-results/v6/report.md`（683 passed / 0 failed）；`release-gate-v6.mjs` 保留作历史回归参考。

> 构建与门禁需要运行环境允许 esbuild 启动子进程和 Chromium 启动；受限沙箱若报 `spawn EPERM`，请使用完整权限的终端执行。

## 三阶段实施与验证

| 阶段 | 范围 | 验证方式 |
|---|---|---|
| Phase 0 | 打 `v6.0-backup` 标签，从 `6dde565` 切出 `feat/v7-atelier-instrument` 分支，不在 `master` 上施工 | `git status --short --branch`、标签与分支检查 |
| Phase 1 | 令牌与暖铜/点阵/角标、Logo 与 favicon、全站 Role Lens、Command Palette 证据索引、外壳与文案基线 | `npm run typecheck`、`npm run build`；Phase 1 已提交 `c77bd30` |
| Phase 2 | 4 象限演练台（`LockOrderLab / LinucbLab / CircuitBreakerLab / OfflineSandboxLab`）、Bento 去重、X-Ray 证据索引单、`challengeAnchor` | 已完成：`npm run typecheck`、`npm run build`、v7 门禁 4 演练台与四视口矩阵通过 |
| Phase 3 | 案卷 6 节（约束/Shiki 蓝图/追问/胶片带/故障注入）、简历/开源/关于/404 交互、v7 OG、门禁与文档收口 | 已完成：`npm run typecheck` → `npm run build` → `npm run og` → `node release-gate-v7.mjs`，最终 818 PASS / 0 FAIL |

## 目录速览

- `src/composables/`：`useRoleLens`、`useViewTransition`、`useSound`、`useScrollChoreography`、`usePointerCraft`、`useCommandBar`、`useTheme`
- `src/components/home/`：`EngineeringWorkbench`、`workbench/{LockOrderLab,LinucbLab,CircuitBreakerLab,OfflineSandboxLab}`、`ProjectGallery`、`TechXRay`
- `src/components/project/`：`ChallengeAccordion`、`ArchitectureDiagram`、`ProjectCover`、`MarkdownContent`、`CodeBlueprint`、`InterviewDrawer`
- `src/components/ai/`：`GuardrailTester`、`CorpusDiffCard`
- `src/components/common/`：`NavBar`、`CommandBar`、`BackToTop`、`Footer`、`SlidingPill`、`SoundToggle`、`ThemeToggle`、`LogoMark`
- `src/pages/`：`Home`、`ProjectDetail`、`Resume`、`AiEngineering`、`About`、`NotFound`
- `src/data/`：`command-index`、`tech-evidence`、`architecture/index`、`ai-workflow`、`ai-governance`、`about-timeline`、`self-promo`
- `src/content/`：项目 / 简历 / 开源 / 关于 Markdown 唯一内容源
- `release-gate-v7.mjs`：v7 发布门禁；`release-gate-v6.mjs` 及更早门禁保留作历史回归参考

## 边界与诚实声明

- 演练台、X-Ray、架构故障注入均为**纯前端实时演示**；数值与链路来自仓库真实离线仿真与实现，不是在线后端请求。`04 离线沙箱` 用前端闸门模拟四层校验，不真正解压用户文件。
- 关于页时间轴的 6 位 commit 哈希是模拟短哈希风格的可视化标识，不代表真实 git 提交。
- 项目详情中的历史数字与验证结论以对应 Markdown 中的口径与边界为准；未验证的结论不写成已证明。
- 运行时依赖严格为 `vue` / `vue-router` / `lucide-vue-next`，不引入 UI/CSS 框架、状态库、动画库或运行时 Markdown/Shiki。
