# 内容模型 — Markdown SSOT 与 v6 数据模块

> 站点文案以 `src/content/**/*.md` 为唯一数据源；结构化交互数据放 `src/data/`。
> 解析实现：[src/utils/content.ts](../src/utils/content.ts) · 类型：[src/types/](../src/types/) · 构建时虚拟模块声明：[src/env.d.ts](../src/env.d.ts)。
> v6 精确解析/呈现契约见 [V6_CONTRACT.md](V6_CONTRACT.md) §8。

## 0. 通用契约

- **必填**：每个内容文件必须有 `slug` 与 `title`，缺失即构建报错（故意显性失败）。
- **渐进迁移**：其余字段可选；结构化字段缺失/格式无效时组件自动 fallback（多为 Markdown body 渲染）。
- **HTML 转义**：body 经 markdown-it（`html: false`）渲染，围栏代码块由 Shiki 高亮。
- **v6 原则**：页面专属长数据（技术证据、架构脉冲、AI 模式、治理矩阵、关于时间轴）不塞进 Markdown 或组件模板，统一放 `src/data/` 强类型模块。

## 1. `projects/*.md` → `virtual:content`（摘要）/ `virtual:project-detail`（全量）

| 字段 | 类型 | 用途 |
|---|---|---|
| `slug` / `title` | string（必填） | 路由 `/projects/:slug`、页面标题、Bento 卡片 |
| `subtitle` | string | 详情页副标题 + 卡片一句话定位；v6 已逐句润色 |
| `date` | string | 案卷时间（如 `2026.07 – 2026.08`） |
| `order` | number | 顺序（1=江南、2=自适应、3=两地 Love、4=离线） |
| `category` | `backend \| fullstack \| offline` | 首页方向筛选：`backend`→Java 后端、`fullstack`→全栈/小程序、`offline`→跨端/离线 |
| `highlight` | string | 卡片/摘要的一句价值陈述 |
| `featured` | boolean | 首页主推/通栏标记 |
| `bentoSpan` | `wide \| normal` | 首页 Bento 跨列提示（`ProjectGallery.vue` 实际布局以其中 `metaMap` 为准） |
| `tags` | string[] | 技术标签（卡片与详情） |
| `metrics` | `{label, value}[]` | 详情页 3 项核心指标、卡片摘要 |
| `github` | string(url) | 仓库链接 |
| `demo` | string(url) | 可选在线演示链接 |
| `cover` | string | 封面截图名，对应 `src/assets/screenshots/{cover}.{webp,png}`；同时作为灯箱首图 |
| `coverCaption` | string | 封面图注（`FIG. 01` 等） |
| `gallery` | `{src, caption}[]` | 多图灯箱图集（`←/→`、`1/N`、`FIG. 0X`） |
| `architecture` | string | 架构图键，匹配 `src/data/architecture/index.ts` |
| `challengeBadges` | string[] | 难点结果徽章，按 `## 难点…` 顺序一一对应；缺失时由「结果」首句兜底 |
| `status` / `role` | string | 可选状态/角色信息（历史字段，v6 主要呈现于 Bento/rail） |
| `abstract` | `{label, text}[]` | 旧版 TL;DR 摘要（保留兼容；v6 详情页不强制渲染） |
| `decisions` | 见下 | 旧版技术决策对比卡（保留兼容；v6 以难点三段式为主） |
| `retrospective` | `{done[], improve[], learned[]}` | 旧版复盘三栏（保留兼容） |

**难点正文约定**（`ChallengeAccordion` 依赖）：

```markdown
## 难点一：并发抢单如何消除循环死锁

- **问题**：……（必填）
- **方案**：……（必填）
- **结果**：……（必填，供徽章 fallback）
```

- `## 难点…` 之前的内容进入 `introHtml`（开篇 + 前置 `##` 小节）；难点之后的小节合并为 `outroHtml`（如「边界与下一步」）。
- 每个难点解析为 `ProjectChallenge`：`id`（`challenge-1`）、`number`（`01`）、`title`（去掉 `难点一：` 前缀）、`badge`、`problemHtml` / `solutionHtml` / `resultHtml`。
- 打印时所有难点自动展开；阅读页默认第一项展开、其余折叠。

## 2. `ai-engineering/index.md` → `virtual:ai-engineering-content`

| 字段 | 类型 | 用途 |
|---|---|---|
| `slug` / `title` / `date` | string（必填） | 页面元数据 |
| `subtitle` | string | 页头副题 |
| `skills[]` | 见下 | 两个开源 Agent Skill 卡片 |
| `principle` / `insights[]` | string / string[] | 旧版原则/心得（保留兼容；v6 主体由数据模块与 body 呈现） |
| `workflow` / `projectCases` | 旧版字段 | 留空；v6 改由 `src/data/ai-workflow.ts` / `ai-governance.ts` 提供 |
| body | Markdown | 落地原则与已知边界（`## 落地原则与已知边界`） |

`skills[]` 条目：`name`、`repo`、`version`、`platform`、`summary`、`highlights[]`、`verification`、`boundaries?`。

**v6 数据模块**：

- `src/data/ai-workflow.ts`：8 模式状态机 `PLAN → RESEARCH → DRAFT → REVIEW → REVISE → FORMAT → AUDIT → FREEZE`；每项含 `id`、`label`、`role`（核心职责）、`allowed[]`（允许动作）、`forbidden[]`（硬性禁区）、`artifact`（验收产物）。
- `src/data/ai-governance.ts`：4 行对比矩阵（调用边界 / 隐私脱敏 / 超时降级 / 鉴权审核）× 2 列（江南出行 `BusAgent` vs 两地 Love 9 个 AI 云函数）。

## 3. `resume/index.md` → `virtual:resume-content`

| 字段 | 类型 | 用途 |
|---|---|---|
| `slug` / `title` / `date` | string（必填） | 页面元数据 |
| `subtitle` / `callout` / `target` | string | 页头与定位 |
| `contact` / `email` / `github` / `contactMeta` | string | 联系信息（邮箱复制、GitHub、打印） |
| `education` | `{school, major, period, extra?}` | 教育背景 |
| `positions[]` | `{title, org, date, project?, role?, achievements[], stack?, featured?}` | 实习经历（江南出行） |
| `projects[]` | `{title, slug?, repo?, type, date, description?, achievements[], stack?}` | 项目经历 |
| `openSource[]` | `{name, repo, version, summary}` | 开源 Skill 条目 |
| `capabilities[]` / `stackTags[]` / `traits[]` | string[] | 能力/技术栈/特质标签 |
| body | Markdown | 补充正文（存在结构化字段时以结构化布局为主） |

- 三态透视由 `Resume.vue` 的 `data-lens="full|backend|ai"` 驱动：`backend` 高亮锁序/`SKIP LOCKED`/事务/生成列/幂等/乐观锁等；`ai` 高亮 Vue/Taro/TS/Agent/熔断/Prompt/Skill；不相关段落淡化。`?lens=backend|ai` 深链。
- 打印：所有透视效果强制还原，白底黑字（含深色主题）。

## 4. `personal/about.md` → `virtual:personal-content`

| 字段 | 类型 | 用途 |
|---|---|---|
| `slug` / `title` / `date` / `subtitle` | string | 页头与定位 |
| `facts[]` | `{label, value}[]` | 事实面板（保留，供兼容/摘要） |
| `values[]` | `{num, title, description}[]` | 3 条工程信条 |
| `quote` / `quoteAttribution` / `philosophy` | string | 旧版引言/哲学句（保留字段） |
| body | Markdown | 顶部自我陈述（About 页首段） |

**v6 数据模块**：`src/data/about-timeline.ts` 提供 `git log --graph` 演进时间轴 4 个节点（按真实时间倒序 `2026.12 → 2026.09 → 2026.07 → 2026.05`）与 3 条信条；节点含模拟短 hash、日期、标题、瓶颈/跃迁说明、仓库或详情链接。短 hash 是可视化标识，不代表真实 commit。

## 5. 历史/遗留模块（保留，不再主导页面）

- `virtual:skills-content`（`skills/index.md`）：旧技术栈分类/证据链，v6 首页改由 `TechXRay` + `tech-evidence.ts` 承担；仍保留解析与类型。
- `virtual:timeline-content`：旧成长轨迹；v6 关于页改由 `about-timeline.ts` 承担。
- `decisions/*.md`、`interview/*.md`：旧版 fallback/面试题内容；v6 不再作为主路由展示，保留供历史兼容与内容迁移。
- 删除或改名内容文件前，先确认 `content.ts` 的扫描逻辑与门禁静态断言。

## 6. v6 其他数据模块

| 文件 | 内容 |
|---|---|
| `src/data/tech-evidence.ts` | 4 组 12 项技术 → 命中项目 + 每项目证据文案（`MySQL 8`→2、`DeepSeek`→2、`Redis`→1、`IndexedDB`→1） |
| `src/data/architecture/index.ts` | 4 个项目架构分层/节点/note + `dataFlow`（步骤节点序列 + 单步解说） |
| `src/data/ai-workflow.ts` | 8 模式工作流状态机 |
| `src/data/ai-governance.ts` | BusAgent vs 两地 Love 4 行治理矩阵 |
| `src/data/about-timeline.ts` | 4 节点演进时间轴 + 3 信条 |

## 7. 常见任务速查

| 想做 | 改哪里 |
|---|---|
| 新增一个项目 | 新建 `projects/<slug>.md`（含 `category`/`highlight`/`challengeBadges`/`gallery`/`architecture`）+ 截图入 `src/assets/screenshots/` + `architecture/index.ts` 加图与 `dataFlow` + `ProjectGallery.vue` 的 `metaMap` 加卡 + `tech-evidence.ts` 补证据 + 门禁 `EXPECTED_SLUGS`/计数 |
| 改首页演练台数据/文案 | 先核对真实仓库，再改 `EngineeringWorkbench.vue`；同步 `docs/V6_CONTRACT.md` §5 与门禁 §4 |
| 改难点标题/结果徽章 | 改 `## 难点…` 与 `challengeBadges`（一一对应） |
| 改 X-Ray 技术/证据 | 改 `tech-evidence.ts`；如需增减组/项同步 `TechXRay.vue`、门禁 §4（当前 4 组 12 项） |
| 改架构脉冲链路 | 改 `architecture/index.ts` 的 `dataFlow`（节点 id 必须存在） |
| 改 AI 8 模式/治理矩阵 | 改 `ai-workflow.ts` / `ai-governance.ts` |
| 改关于时间轴/信条 | 改 `about-timeline.ts`；顶部陈述改 `about.md` |
| 改简历透视关键词 | 改 `Resume.vue` 的 `LENS_*` 匹配与 `resume/index.md`；重跑门禁 §6 |
