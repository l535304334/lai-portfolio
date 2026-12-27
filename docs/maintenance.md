# 维护手册 — 常见任务 · FAQ · Troubleshooting

> 版本：v6.0.0（2026-12-27）。架构见 [ARCHITECTURE.md](../ARCHITECTURE.md)，内容字段见 [content-model.md](content-model.md)。

## 1. 常见维护任务

| 任务 | 步骤 | 涉及文件 |
|---|---|---|
| 新增项目 | 抄一份 `src/content/projects/*.md` 改 frontmatter（slug/title/subtitle/category/highlight/date/order/metrics/tags/cover/gallery/challengeBadges 等）→ 截图入 `src/assets/screenshots/` → 架构数据入 `src/data/architecture/index.ts`（含 `dataFlow`）→ 首页 Bento 卡片与 `ProjectGallery.vue` 的 `metaMap` | content + assets + data + ProjectGallery |
| 改项目正文 / 难点 | 只改 Markdown；`## 难点…` 会被 `ChallengeAccordion` 解析，`- **问题/方案/结果**` 三段进色块；`challengeBadges` 对应顺序提供结果徽章（缺省由「结果」首句兜底） | content/projects |
| 改演练台数字或行为 | 先核对仓库真实仿真/源码，再改 `EngineeringWorkbench.vue` 常量与 `docs/V6_CONTRACT.md` §5 对照表；禁止虚构数字 | EngineeringWorkbench + docs |
| 改技术证据 / X-Ray | 改 `src/data/tech-evidence.ts`（4 组 12 项 + 每项目证据文案）→ 如需增减卡片/技术，同步 `ProjectGallery.vue` 的 `metaMap`、`TechXRay.vue` 与门禁 §4 | data/tech-evidence + Home 组件 + gate |
| 改架构图 / 数据流 | 改 `src/data/architecture/index.ts` 的 `layers`/`nodes`/`dataFlow`；节点 id 必须匹配 `dataFlow[].nodes` | data/architecture |
| 改 AI 8 模式 / 治理矩阵 | 改 `src/data/ai-workflow.ts`（模式、职责、允许、禁区、产物）与 `src/data/ai-governance.ts`（4 行 × 2 列） | data + AiEngineering |
| 改关于页时间轴 / 信条 | 改 `src/data/about-timeline.ts`；信条为表现层固定内容；`about.md` 提供顶部陈述 | data + content |
| 改简历 | 改 `src/content/resume/index.md`；三态透视靠 `Resume.vue` 的 `data-lens` 与关键词标记；打印样式在 `Resume.vue` 的 `@media print` | content/resume + Resume.vue |
| 改首页 Hero 文案 / 轮换导语 | 改 `Home.vue` 的 `leads` 与 CTA；Hero 初始导语须对应并发锁序（门禁 §4 断言）；OG 图同步 `npm run og` | Home.vue + public |
| 改主题/触感/动效 | 只改 `src/styles/tokens.css` 与 `global.css`；遵守禁用清单（无玻璃拟态/蓝紫渐变/粒子/发光） | styles |
| 改声音参数 | 改 `src/composables/useSound.ts`；默认必须静音，`localStorage('site-sound')`；新增音效需同步 `SoundToggle` 与门禁 | composables + common |
| 发一个版本 | 走 [deployment.md](deployment.md) §1 管线 → CHANGELOG 加条目 → 更新 README/ARCH 实测数字 → release commit → 所有者确认后 tag/push | 根文档 |
| 文档同步 | 改动行为后同步：ARCHITECTURE（架构）/ content-model（字段）/ deployment（流程）/ CHANGELOG / V6_CONTRACT（契约） | docs |

## 2. FAQ

**Q：为什么不用 Pinia / Element Plus / Tailwind？**
A：刻意的（ADR-A2）。运行时依赖严格 3 个（`vue` / `vue-router` / `lucide-vue-next`）是本作品集的工程主张之一；路由 + props + composable 模块级单例（`useTheme` / `useSound` / `useCommandBar`）足够。

**Q：为什么加 View Transitions / Web Audio，不算“花哨”？**
A：所有触感都服务于真实工程机制：转场连接画廊与案卷、微音反馈演练状态、弹簧滑块让分段控件有物理因果。默认静音、默认降级、`prefers-reduced-motion` 全路径可关闭，且 0 新依赖。

**Q：想加第三种强调色可以吗？**
A：不直接加。暖石（画布）/ 墨炭（结构）/ 深松绿（信号）是封闭集；危险语义色只给真实故障状态。扩色需改 `docs/design-system.md` 并说明动机，且不得变成蓝紫/霓虹/渐变。

**Q：为什么 X-Ray 是 4 组 12 项而不是 13 项？**
A：契约 §6 最终为 `4+3+4+1`：后端与数据（Java 17 / Spring Boot / MySQL 8 / Redis）、AI 与工程（DeepSeek / Python / TypeScript）、前端与跨端（Vue 3 / React 18 / Taro 4 / WebView2）、离线与存储（IndexedDB）。`MySQL 8` 必须命中 2 项（江南 + 自适应），`Redis` 命中 1/3。

**Q：演练台数字是实时算的吗？**
A：不是。演示是纯前端状态机，数值来自仓库真实离线仿真/实现（LinUCB `7.1% / 8.9% / ≈10.0%`；锁序逻辑与 BusAgent 3s 降级来自真实实现），页面注脚已说明“机制与数值源自真实仓库源码与离线仿真”。不要把它宣传为在线服务。

**Q：About 时间轴的 commit hash 是真的吗？**
A：6 位短哈希是模拟 `git log` 风格的可视化标识，不代表真实 git 提交；README/ARCHITECTURE 的“已知边界”已声明。

**Q：AI 可以直接 push / 部署吗？**
A：不行。push、tag 与生产部署永远由仓库所有者确认后手动执行（`development.md` §6 / `deployment.md`）。

**Q：主题和声音存在哪？**
A：`localStorage`：`site-theme ∈ light | dark | system`，`site-sound ∈ on | off`。没有 Cookie、没有后端、没有分析脚本。

## 3. Troubleshooting

| 症状 | 原因 | 处理 |
|---|---|---|
| `npm run build` / `npm test` 报 `spawn EPERM` | 受限沙箱拦了 esbuild / Chromium 子进程 | 在完整权限终端运行；或只跑 `npm test -- --skip-build` 复用已构建 dist（改源码后不可跳过 build） |
| 构建报 `[content-plugin] Missing "slug"/"title"` | 内容文件缺必填 frontmatter | 补字段；这是故意的显性失败 |
| 新 frontmatter 字段页面不显示 | 解析器未收录 | 按 content-model.md 检查拼写；新字段需在 `content.ts` 补解析（可选 + 判空）与类型 |
| 难点手风琴没出现 / 徽章为空 | 项目正文未用 `## 难点` 结构，或 `challengeBadges` 数量不匹配 | 按 content-model 的难点三段式；徽章缺失会走首句 fallback，最好显式补 |
| 架构脉冲点不动 / 节点不高亮 | `architecture` 键不匹配，或 `dataFlow[].nodes` 含不存在的节点 id | 对照 `src/data/architecture/index.ts` 的节点 id |
| X-Ray 命中数不对 | `tech-evidence.ts` 的项目证据数组与门禁期望不一致 | 检查 `MySQL 8`=2、`DeepSeek`=2、`Redis`=1；同步门禁 §4 |
| `npm test` 静态节失败（禁用词） | 文档/源码出现“考研/408”或 AI 模板口号；或依赖超 3 项 | 按 design-system §1 修正；不要在源码里硬编码禁用词 |
| 主题闪烁 | `index.html` 内联防闪烁脚本被改坏 | 恢复 head 中在 CSS 之前执行的脚本（与 `useTheme` 键名一致） |
| 简历打印有隐形字 / 底色 | 深色主题的 `@media print` 还原缺失 | 检查 `.lens-faded`/`.lens-mark` 强制还原与 `print-color-adjust`；重跑门禁 §6 |
| 375 横向溢出 | 长串/宽表格/固定宽未收敛 | 加 `min-width: 0` / 断行 / `overflow-x: auto`；门禁 §3/§9 会拦 |
| `npm test` 端口被占用 | 4173 已被旧 preview 占用 | 关掉旧 preview；门禁可复用已运行的服务，但必须是当前 dist |
| 门禁复用旧服务导致断言看旧页面 | `--skip-build` + 旧 preview 服务 | `npm test` 完整跑一次，或重启 preview |
| Vercel 二级路由 404 | `vercel.json` rewrite 丢失 | 恢复全路径 rewrite 到 `/index.html` |

## 4. 例行体检（建议每次大改后）

```bash
npm run typecheck
npm run build
npm test
```

外加：双主题逐页目检（重点 375 / 1280）、演练台三场景与 X-Ray 交互、简历深色打印 PDF、`test-results/v6/report.md` 全绿、`git status` 干净、CHANGELOG 已记账。
