# AI 协作规范（AI_RULES.md）

> 最后更新：2026-12-28 · 当前版本：v8.0.0（«Tactile Blueprint · 30 秒零疲劳精密实证台»，2027 届春招）

## 1. 项目定位

- 面向 **2027 届春招**（Java 后端 / 全栈 / AI 工程）的个人作品集，不是被排版的简历，而是**先给 30 秒硬骨架、再给 3 分钟可核对证据**的两层密度工程实证台。
- **内容底线**：不出现升学应试、院校考核类表述；所有指标、测试数、代码机制、仿真数据与未验证边界必须来自真实 GitHub 仓库证据，严禁虚构性能或线上指标。
- **隐私红线**：禁止提交密钥、Token、学号、手机号、真实用户隐私或未脱敏实习材料；公开联系方式仅沿用 `535304334@qq.com` 与 `github.com/l535304334`。
- **文案红线**：禁止模板口号、宏大叙事与夸张空词（赋能 / 极致 / 打造 / 颠覆 / 闭环生态 / 深度融合）；**v8 新增**：禁止说明书式废话（“点击这里查看…”“悬停暂停”“先选策略，再点…”“↑ ↓ Home End 移动，Enter / Space 展开或收起”“点击句子或刻度”等）；演示性内容必须标注为纯前端实时演算。

## 2. 技术边界与状态键

- 运行时依赖严格上限 **3 个**：`vue` / `vue-router` / `lucide-vue-next`，不得新增依赖或改动版本范围；不要用 `npm install` 重写 lockfile 依赖树。
- 禁止引入 UI 库、CSS 框架、Pinia/Vuex、SSR 框架、动画库、外部音视频/图标 CDN；禁止运行时解析 Markdown 或 Shiki（代码蓝图只在构建期用已有 Shiki 预渲染），首页首屏不得引入 shiki / markdown-it 运行时；首页入口主包 gzip ≤ 60 KB。
- 样式统一消费 `src/styles/tokens.css` 令牌：**Warm Stone × Charcoal Ink × Deep Forest Pine + Warm Brass + Signal Terracotta**；首页 LAB 01–04 演练台**恒为深炭黑仪器面板**，不随 `site-theme` 反转，其余页面默认暖纸浅色并完整支持深色。速审态令牌为 `--color-brief*` / `--color-matrix*` 与 `.brief-matrix`，作用域为 `html[data-brief='true']`。
- 禁止蓝紫渐变、玻璃拟态/`backdrop-filter`、粒子连线、霓虹光晕、悬浮光球/`orb`；禁止在 `.workbench__stage`、`.cover-stage`、`.arch__canvas` 之外铺纸面点阵。
- 全站状态只使用这些 key / URL 参数：`localStorage` 的 `site-theme`、`site-sound`、`site-lens`、`site-brief`；URL `?lens=all|backend|ai`、`?demo=lock|linucb|fallback|sandbox`、`?mode=brief`；不得新增无必要的持久状态或后台请求。
- `useBriefMode` 单例是速审唯一状态源：`html[data-brief='true']`、`localStorage('site-brief')`、URL `?mode=brief`、顶栏 `30s 速审` 开关与全局 `B` 键五向同步；`B` 键在输入框/对话框/可编辑区域中不得触发；关闭时清理 URL 参数与存储；刷新与跨路由保持。

## 3. 内容与交互约定（v8）

- **唯一内容源**：项目 = `src/content/projects/*.md`；简历 = `src/content/resume/index.md`；关于 = `src/content/personal/about.md` + `src/data/about-timeline.ts`；开源 = `src/content/ai-engineering/index.md` + `src/data/ai-workflow.ts` + `ai-governance.ts`；60 字电梯 = `src/data/self-promo.ts` 的 `SELF_PROMO_TEXT`（CommandBar / 关于 / 404 `hire` 共用）。
- **字数口径（全站统一）**：可见文本去掉 Markdown `**` 与所有空白后 `length`（含标点）。硬上限：裁决卡副标 ≤26；难点「问题 / 解法 / 结果」每项 ≤45；约束胶囊 ≤20；追问 `tldr` ≤18；项目卡结论 ≤24；简历 Bullet ≤42 且粗体机制锚点前置；关于 3 信条 ≤34；时间轴 `- 瓶颈` ≤24 / `+ 跃迁` ≤28；治理矩阵每格 ≤28；开源页 `main` 整页默认可见字数 ≤2700；60 字电梯去空白后 === 60（raw 67）；首页首屏左栏较 v7 压减 ≥45%，关于页整页可见字数较 v7 压减 ≥50%。
- **案卷 4 视窗**：10s 裁决卡（`CASE 0X` + 标题 + 副标 + 3 约束 + 主图版/胶片带）→ `01 核心难点` / `02 源码蓝图` / `03 分层架构` / `04 面试追问`；默认仅显示激活 pane，整页高度 ≤1700px（1280×800）；`通览展开` 一次铺开 4 窗 + 边界与下一步；`#challenge-N` 深链切回 01 并展开目标；`@media print` 强制全展。`CodeBlueprint` 用构建期 `highlightLines` 高亮 2–3 行（`.blueprint-line--hl`）；`InterviewDrawer` 副行露出 `tldr`；`ArchitectureDiagram` 支持 `正常脉冲` / `故障注入`。
- **契约钩子（门禁依赖，改动需同步 gate 与计划）**：`data-brief-toggle`、`data-nav-link`、`data-colophon`、`data-hero-trigger=lock|linucb|fallback|sandbox`、`data-workbench`、`data-lab-panel`、`data-lab-nameplate`、`data-lab-trigger`、`data-xray`、`data-detail-rail`、`data-verdict-card`、`data-detail-tab` / `data-detail-pane`（`challenges|blueprints|architecture|interview`）、`data-overview-toggle`、`data-challenge-card`、`data-arch-mode=normal|fault`、`data-resume-brief-toggle`、`data-resume-hint`、`data-resume-highlight-count`、`data-about-pills`、`data-timeline`、`data-contact-card`、`data-ai-mode`、`data-ai-mode-active`、`data-guardrail-attack=review|format|audit`、`data-audit-toggle`、`data-terminal`、`data-term-cmd`、`.blueprint-line--hl`。
- **开源页因果联动**：点击 `让 REVIEW 改稿` / `让 FORMAT 改结论` / `跳 AUDIT 报完成` 时，8 模式状态机自动切至 `04 REVIEW` / `06 FORMAT` / `07 AUDIT` 并触发赤陶脉冲；`AUDIT` 核对表默认折叠，点 `07 AUDIT 核对表` 或注入 audit 时自动展开；治理矩阵每格 ≤28 字；`CorpusDiffCard` 保留 `虚构示例` 声明；第 6 节重复 Markdown 已删除。
- **简历 Bold-First**：`resume/index.md` 每条 Bullet ≤42 字且以粗体机制/数字锚点开头；提示条 `后端视角 · N 处高亮`（N 与 DOM `mark` 数一致）；速审开启时非粗体修饰语淡化（opacity ≤0.3），打印时取消淡化、全内容可见。
- **关于与 404**：关于页删 3 段复读正文，保留 4 胶囊 + 单行 Diff 时间轴（默认展开最新 1 条 + 全部展开/仅看最新）+ 1 行 3 入口联系卡；404 主按钮 `返回实证台` / `全局检索`，终端支持 `tldr`（4 条硬证据）/`hire`（复制邮箱 + 60 字电梯）/`brief`（开速审回首页），快捷芯片 `tldr` / `demo lock` / `ls` / `hire`。
- **无障碍与静音**：所有交互组件键盘可达、`aria-*` 完整、`prefers-reduced-motion` 下无持续动画且机制演示仍可完成、375/768/1280/1440 零横向溢出；微音效默认严格静音（`site-sound`）；打印 A4 白底黑字、全量展开、`.no-print` 隐藏。

## 4. 验证与 Git 规则

- 工作分支 `feat/v8-kinetic-dossier`；v7 恢复点 tag `v7.0-backup`（既有 `v7.0.0` 标签保留）；**本地不 push**，合并与部署由仓库所有者确认。
- 改动后按顺序验证：`npm run typecheck` → `npm run build` → `npm run og` → `node release-gate-v8.mjs`（`npm test` / `npm run gate` 即指向 v8 门禁）；可用 `--only=home,detail` 逐段调试（门禁内部变量名 `ONLY_SECTIONS`），最终必须全量运行。
- 门禁状态：Phase 1/2/3 已集成；2026-12-28 默认全量（含 typecheck + build）最终结果 **1218 PASS / 0 FAIL / 0 BLOCKED / 0 NOT_RUN**（耗时约 350s；`test-results/v8/report.md`）。后续改动必须重新运行门禁并同步通过数与文档，不得编造通过数。
- **不得修改** `release-gate-v6.mjs` 与 `release-gate-v7.mjs` 以绕过失败；v8 门禁不得为通过而删减断言、放宽阈值或硬编码与计划矛盾的值。应用侧失败由对应 owner 修源码，门禁脚本问题由门禁 owner 修。
- 禁止 `push --force`、`reset --hard`、`clean -fdx`。
- 环境注意：构建/门禁需要允许 esbuild 启动子进程和 Chromium 启动（`npm run og` 依赖 Playwright Chromium）；受限沙箱请换完整权限终端，遇到限制如实报告为 BLOCKED。
- 门禁服务端口沿用 `127.0.0.1:4173`（`vite preview --strictPort`），结束时自动清理；报告与截图写入 `test-results/v8/`（`test-results/` 在 `.gitignore` 内，不提交）。
