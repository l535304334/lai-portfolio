# 赖睿轩 · 个人网站（v6.0）

面向 **2027 届春招** 的「可触摸的工程工作台」：在 **Warm Stone × Charcoal Ink × Deep Forest Pine** 暖石出版物色系上，用原生浏览器能力搭出可亲手演练的 Java 后端工程场景。Vue 3 + TypeScript + Vite 构建时 Markdown 管线，无后端、无 UI/CSS 框架、仅 3 个运行时依赖。

- 线上地址：https://lai-portfolio-xi.vercel.app
- 本地开发：`npm run dev`
- 构建与检查：`npm run typecheck && npm run build && npm test`
- 重新生成分享图：`npm run og`
- 实施契约：`docs/V6_CONTRACT.md` · 架构说明：`ARCHITECTURE.md` · 设计系统：`docs/design-system.md`

## v6.0 看点

- **首屏微演练台**：并发锁序（无序加锁 → 死锁 vs 先订单后司机 + `SKIP LOCKED`）、7 维 LinUCB 调参（`7.1% → 8.9%`，混合反馈 `≈10.0% / +1.1 pp`）、BusAgent 3 秒熔断（`MODEL → FALLBACK`），全部由前端实时演示真实机制。
- **非对称 Bento 画廊**：江南出行实习代表作通栏卡 + 4 个真实项目，支持方向筛选；滚动时真实指标（`72` 万次、`20` 页面、`26` 云函数、`5,909` 题）一次性计数。
- **技术栈 × 项目 X-Ray 聚光灯**：12 项技术、4 组证据映射；点选即高亮命中项目并浮出深松绿证据微标，`Esc` / 点击空白退出。
- **共享元素转场**：项目封面从画廊原地放大进入详情页，返回时缩回；不支持 View Transitions 或 `prefers-reduced-motion` 时自动降级。
- **可读的工程案卷**：项目详情左栏 sticky 目录 + 难点手风琴（首项默认展开、全部展开/仅看结论、打印自动全展开）+ 架构图 650ms 数据流脉冲 + 多图灯箱（`←/→`、`FIG. 0X`）。
- **面试官视角透视器**：简历支持「完整视图 / Java 后端 / 全栈 · AI」三态高亮与淡化；深色主题下 A4 打印自动还原白底黑字。
- **可把玩的二级页**：开源页 8 模式 Agent 工作流状态机、江南 BusAgent vs 两地 Love 9 个 AI 云函数治理矩阵、关于页 `git log --graph` 演进时间轴、404 HTTP 诊断终端与关键词路径推荐。
- **原生触感**：默认静音的 Web Audio 微音（`tick / confirm / copy / alert`，0 外部资源）、物理按压、暖象牙指针高光、设备画框轻视差、弹簧滑动指示块。

## 页面

- **首页**（`/`）：首屏双栏 + 微演练台 + Bento 画廊 + X-Ray 聚光灯。`?demo=lock|linucb|fallback` 可直达演练场景。
- **项目文章**（`/projects/:slug`）：自适应刷题系统、通用离线刷题系统、江南出行智慧服务平台、两地 Love 微信小程序。
- **开源与 AI 工程**（`/ai-engineering`）：两个 Agent Skill、8 模式工作流状态机、业务 AI 防护对比。
- **在线简历**（`/resume`）：支持 `?lens=backend|ai`，浏览器打印为 A4 PDF。
- **关于**（`/about`）：`git log --graph` 工程演进、3 条工程信条、联系入口。
- **404**（`/:pathMatch(.*)*`）：读取真实请求路径的诊断终端 + 关键词匹配推荐。
- 旧路由兼容：`/ai-practice` → `/ai-engineering`、`/skills` → `/#stack`、`/interview` → `/#projects`、`/projects/exam-system` → `/projects/interactive-quiz-system`。

## 验收

`npm test` 运行 `release-gate-v6.mjs`：会先做 typecheck + 生产构建，再启动 preview，用 Playwright 跑静态/路由矩阵/首页/详情/简历/开源/关于/404/响应式/深色打印/截图矩阵，要求 **219+ 断言全绿**（当前实测 **683 passed / 0 failed**）。产物在 `test-results/v6/`（含 `report.md`、10+ 张关键截图与 2 份 A4 打印 PDF）。

> 构建与门禁需要运行环境允许 esbuild 启动子进程；受限沙箱若报 `spawn EPERM`，请使用完整权限的终端执行。

## 目录速览

- `src/composables/`：`useViewTransition`、`useSound`、`useScrollChoreography`、`usePointerCraft`、`useCommandBar`、`useTheme`
- `src/components/home/`：`EngineeringWorkbench`、`ProjectGallery`、`TechXRay`
- `src/components/project/`：`ChallengeAccordion`、`ArchitectureDiagram`、`ProjectCover`、`MarkdownContent`
- `src/components/common/`：`NavBar`、`CommandBar`、`BackToTop`、`Footer`、`SlidingPill`、`SoundToggle`、`ThemeToggle`、`LogoMark`
- `src/pages/`：`Home`、`ProjectDetail`、`Resume`、`AiEngineering`、`About`、`NotFound`
- `src/data/`：`tech-evidence`、`architecture/index`、`ai-workflow`、`ai-governance`、`about-timeline`
- `src/content/`：项目 / 简历 / 开源 / 关于 Markdown 唯一内容源
- `release-gate-v6.mjs`：发布门禁；`release-gate-v5.mjs` 保留作历史回归参考

## 边界与诚实声明

- 演练台、X-Ray、架构脉冲均为**纯前端实时演示**；数值与链路来自仓库真实离线仿真与实现，不是在线后端请求。
- 关于页时间轴的 6 位 commit 哈希是模拟短哈希风格的可视化标识，不代表真实 git 提交。
- 项目详情中的历史数字与验证结论以对应 Markdown 中的口径与边界为准；未验证的结论不写成已证明。
