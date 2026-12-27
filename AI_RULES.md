# AI 协作规范（AI_RULES.md）

> 最后更新：2026-12-27 · 当前版本：v7.0.0（«Atelier Instrument · 精密工程实证台»，2027 届春招）

## 1. 项目定位

- 面向 **2027 届春招**（Java 后端 / 全栈 / AI 工程）的个人作品集，不是被排版的简历，而是可上手拆解、可注入故障、可核对证据的精密工程仪器。
- **内容底线**：不出现升学应试、院校复试类表述；所有指标、测试数、代码机制、仿真数据与未验证边界必须来自真实 GitHub 仓库证据，严禁虚构性能或线上指标。
- **隐私红线**：禁止提交密钥、Token、学号、手机号、真实用户隐私或未脱敏实习材料；公开联系方式仅沿用 `535304334@qq.com` 与 `github.com/l535304334`。
- **文案红线**：禁止模板口号、宏大叙事与夸张空词；演示性内容必须标注为纯前端实时演算。

## 2. 技术边界

- 运行时依赖严格上限 **3 个**：`vue` / `vue-router` / `lucide-vue-next`，且不得新增依赖或改动版本范围；不要用 `npm install` 重写 lockfile。
- 禁止引入 UI 库、CSS 框架、Pinia/Vuex、SSR 框架、动画库、外部音视频/图标 CDN；禁止运行时解析 Markdown 或 Shiki（代码蓝图只在构建期用已有 Shiki 预渲染）。
- 样式统一消费 `src/styles/tokens.css` 令牌：**Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass**；首页 LAB 01–04 演练台**恒为深炭黑仪器面板**，不随 `site-theme` 反转，其余页面默认暖纸浅色并完整支持深色。
- 禁止蓝紫渐变、玻璃拟态/`backdrop-filter`、粒子连线、霓虹光晕、悬浮光球；禁止在 `.workbench__stage`、`.cover-stage`、`.arch__canvas` 之外铺纸面点阵。
- 全站状态只使用这些 key：`site-theme`、`site-sound`、`site-lens`、URL `?lens=all|backend|ai`、`?demo=lock|linucb|fallback|sandbox`；不得新增无必要的持久状态或后台请求。

## 3. 内容与交互约定

- 项目内容唯一来源是 `src/content/projects/*.md`；v7 可选 frontmatter 为 `caseCode` / `demoKey` / `constraints` / `codeBlueprints` / `interviewQas`，必须向后兼容旧字段。
- 案卷 6 节：工程概览（约束速览）/ 核心难点（`#challenge-N`）/ 机制蓝图（Shiki）/ 面试追问（每个项目 3 道）/ 图版证据（胶片带 + 可缩放灯箱）/ 系统分层（故障注入架构图）；无数据的节自动省略。
- Role Lens 单例（`useRoleLens`）必须同时在顶栏、首页高亮、Command 面板与 `/resume?lens=` 同步，刷新保留。
- 所有交互组件提供键盘可达、`aria-*`、`prefers-reduced-motion` 降级与 375/768/1280/1440 零横向溢出；打印时 A4 白底黑字、`.no-print` 隐藏。

## 4. 验证与 Git 规则

- 工作分支为 `feat/v7-atelier-instrument`；`v6.0-backup` 指向 `6dde565`，保留作回滚点；**本地不 push**，合并与部署由仓库所有者确认。
- 改动后按顺序验证：`npm run typecheck` → `npm run build` → `npm run og` → `node release-gate-v7.mjs`（`npm test` 即指向该门禁）。
- 门禁状态：Phase 1 已提交 `c77bd30`；Phase 2/3 已集成，2026-12-27 最终 v7 门禁 **818 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（`test-results/v7/report.md`）。后续改动必须重新运行门禁并同步通过数与文档，不得编造通过数。
- 禁止 `push --force`、`reset --hard`、`clean -fdx`；不要修改 `release-gate-v6.mjs` 与 `release-gate-v7.mjs` 以绕过失败。
- 环境注意：构建/门禁需要允许 esbuild 启动子进程和 Chromium 启动（`npm run og` 依赖 Playwright Chromium）；受限沙箱请换完整权限终端，遇到限制如实报告为 BLOCKED。
