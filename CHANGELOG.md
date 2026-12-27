# Changelog

## [5.1.0] - 2026-12-27

### 去 AI 味儿重构（极简单列纸面风格）
- 参考 `paco.me` / `leerob.com` / `mitchellh.com` 重构为 680px 单列排版，默认温润浅纸白（`#fcfcfb`），支持切换静谧深炭灰（`#111111`），升级 `localStorage` 键名为 `site-theme`。
- 移除 Bento 卡片网格、4 格大数字 KPI 面板、绿点 `Open to Work` 脉动胶囊、英文假代码注释眉标（`// ...`）、网格底纹与彩色左竖条。
- 用第一人称平实工程师口吻重写 4 篇项目长文、开源页面、关于页面与简历文案，将原本机械的模板区块（30 秒摘要盒 / 复盘三栏 / 边界警示盒 / 四步方法论卡片）回归为自然文章。
- 简化顶栏为纯文字单行导航、页脚为单行细线联系栏，重绘浅纸白极简 `og-image.png` 与黑白单色 `favicon.svg`。
- 移除不再使用的模板组件（`DecisionSection` / `RetrospectiveSection` / `MetricCard` / `ProjectHeader` / `ProjectNav`）。

---

## [5.0.0] - 2026-12-27

### 重做（面向 2027 届春招求职版）
- **定位重构**：聚焦 Java 后端 / 全栈工程 + AI 应用落地；全面移除考研 / 408 相关表述。
- **视觉升级**：切换为 Linear Dark-First + Bento Grid（默认 `#09090b` 深色画布、`#38bdf8` 青蓝主强调色、`#10b981` 求职状态指示灯，兼容浅色模式切换）。
- **项目全面更新**（同步自 GitHub 最新仓库）：
  - 新增 `adaptive-quiz-system`（LinUCB 自适应刷题系统，附 3 张离线仿真实验图表）
  - 升级 `interactive-quiz-system`（原 `exam-system` 演进为双端逐字节同核离线题库 v1.0）
  - 更新 `jiangnan-travel`（同步城际班线库存锁预订与 DeepSeek 班线推荐 Agent 及新截图）
  - 更新 `love-letter`（同步 20 页 / 26 云函数 / 22 集合与安全防护细节）
- **新增「AI 与开源」专区**（`/ai-engineering`）：收录 `academic-report-workflow-skill` 与 `literary-corpus-review-skill` 及业务内可控 AI 落地案例。
- **导航与简历精简**：收口为 5 个核心页面（首页 / 项目 / AI 与开源 / 简历 / 关于），旧路径配置平滑重定向；重写 2027 春招简历页并优化 A4 PDF 打印样式。
- **门禁与资产**：新增 `release-gate-v5.mjs`、重绘 `public/og-image.png` 与 `public/favicon.svg`、更新 `public/sitemap.xml`。
- **备份保护**：重做前在 `d0dc6da` 创建标签 `v4.0-backup`。

---

本项目版本记录。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/)，版本号遵循语义化版本。

## [4.0.0] — 2026-07-26 «Dossier · 工程档案»

全站视觉语言重构：从 v3.5「Developer Academic」与 v4-v7 探索期的混合状态，收敛为单一的 **Dossier（工程档案）** 设计系统。设计权威：`Portfolio_vNext_DESIGN_PROPOSAL.md`。

### Added

- **TL;DR 摘要块**：项目详情页新增"30 秒摘要"（问题/方案/结果三段式，frontmatter `abstract` 可选字段 + 渐进 fallback）
- **证据链系统**：能力矩阵每个分类标注证明项目（frontmatter `proof` 字段），`.evidence` chip 可跳转到项目案卷
- **图版系统**：`.figure` 全局原语 — 截图/图表统一进发丝框 + `fig. NN` mono 图注（论文图版式）
- **签名动效 ×2**：S-1 轨迹绘制（Home 成长轨迹 / Skills 学习路线 rail 线入场自上而下绘出）、S-2 记号笔划线（Hero 金句 Amber 下划线）
- **⌘K 可发现性**：NavBar 键位帽入口（`useCommandBar` 模块级共享状态），命令栏不再只靠快捷键
- **无障碍**：skip-link（跳到主内容）、`main` 落点、Amber 双档色彩全站文本对比 ≥ AA
- **SEO**：每路由独立 meta description（router afterEach 同步）、og:image / twitter:image（1200×630 品牌图，`npm run og` 生成）
- **发布门禁 v4**：`release-gate-v4.mjs`（源码禁用模式扫描 + 8 路由 × 双宽度断言 + 命令栏/主题/证据链检查）
- 设计令牌新增：`--color-ink/--color-on-ink/--color-ink-hover`（墨色按钮）、`--color-accent-mark`（非文本记号档）、`--leading-prose`（CJK 长文 1.75）、`--duration-draw`（签名动效）

### Changed

- **主按钮改 Ink 墨色实心**：Amber 退出按钮填充、回归"考官记号笔"语义（同时根治 v3.5 P2-2 对比度 3.19:1 债务）
- **Amber 双档**：`--color-accent`（交互文本，light 用 #b45309，白底 6.3:1 AA 达标）与 `--color-accent-mark`（rail 节点/下划线/状态点等非文本记号，保留 #d97706 品牌明度）
- **项目详情页重构为案卷**：`// CASE NN` 案卷头 → TL;DR → 指标条 → fig.01 封面图版 → 正文（`// NN` 章节编号）→ 系统架构 → 复盘三栏 → 技术决策 → 前后案卷导航
- **10 个组件按 Dossier 重设计**（同时消灭 v4-era 未定义变量导致的破损渲染）：ProjectHeader / MetricCard / ProjectCover / MarkdownContent / ArchitectureDiagram / DecisionSection / RetrospectiveSection / ProjectNav / InterviewQuestion / InterviewCategory + code-theme.css
- **LogoMark / favicon 重设计**：墨色圆 + L + 右下 Amber 轨迹节点（与品牌母题同构，删除 v4-era"光斑"概念）
- **排版 CJK 化**：正文行高 1.75、负字距收敛（中文显示层 ≤ -0.02em）、指标数字 tabular-nums、Hero 字号流体化（44→72px）
- **字体加载**：Geist woff2 迁移至 `public/fonts/`（稳定 URL）+ preload 关键字重（修复 v3.5 P2-1 Footer CLS 0.3756 债务）
- `npm test` 指向 `release-gate-v4.mjs`

### Removed

- 6 个零引用装饰性 composables（useCountUp / useTilt3d / useMagneticHover / useMouseSpotlight / useParallax / useScrollProgress）
- `.card-accent` 死工具类；全部 glass / glow / inset-bevel 残留（源码级门禁保证不回归）

### Fixed

- 项目详情页与面试卡片的破损渲染（v4-era 组件消费 7 个已删除的 CSS 变量，声明整条静默失效）
- v3.5 P2-1（Footer 字体 CLS）与 P2-2（Amber 按钮对比度）两项遗留债务
- 发布门禁首轮实测抓出并根治：Skills 375px 横向溢出（小卡网格窄屏单列 + `min-width: 0`）；CommandBar Esc 关闭依赖输入框焦点的竞态（改全局 Escape 监听）
- release-gate-v4 开合断言改 `waitFor` 确定性等待（消除 Vue Transition 竞态误报）

### Added（发布收尾增量）

- **面试页每题锚点**：`#分类slug-qN` 深链自动展开并定位；每题 summary 内直达链接（可分享 URL，ROADMAP v4.1 #3 提前落地）
- README 徽章行（version / Vue / TypeScript / release-gate / license）
- 验收数据回填：typecheck 0 错误 · build 3.21s（主包 gzip 47.21KB）· og 图生成 · 门禁 **111/111**

### Docs（v4.0.0 文档体系重构）

- 新建手册族 `docs/`（development / content-model / design-system / deployment / maintenance）+ LICENSE + CONTRIBUTING
- 重写 ARCHITECTURE（v4 唯一真相 + ADR 摘要）/ HANDOFF（精简接手卡）/ ROADMAP / TECHNICAL_DEBT / AI_RULES §5-§7
- 归档 v3.5 SSOT 与 LOCKED 三件套、v4 探索期审计五篇、brand-foundation 原型至 `docs/archive/`
- 删除 10 个编号目录 stub、12 个 v3.5 phase 验证脚本与旧门禁 release-gate-task-005.mjs（Git 历史可溯）

---

## [3.5.0] — 2026-07-18

Developer Academic 风格最终版（Phase 0-7）：Hero 代码卡、成长时间线、结构化简历/技能/关于页、Git 时间戳注入、SEO 基础。详见 `docs/archive/v3.5-docs/DEVELOPMENT_HISTORY.md` 与 `docs/archive/v3.5-history/`。

## [3.0.0] — 2026-07-17

RC1-RC8 发布线：真实性与架构稳定、视觉升级与组件化、About/Skills/Resume/Interview 深化、最终打磨与全站审计。

## [2.0.0] / [1.0.0] / [0.x] — 2026-07-08 ~ 2026-07-16

项目奠基：架构确认文档 v1.2 锁定、Markdown SSOT + 虚拟模块内容管线、8 页面路由、设计令牌与暗色模式、Playwright 门禁体系。
