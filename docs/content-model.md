# 内容模型 — Markdown SSOT 字段参考

> 一切站点内容以 `src/content/**/*.md` 为唯一数据源；本文件是 frontmatter 字段的权威参考。
> 解析实现：[src/utils/content.ts](../src/utils/content.ts) · 类型定义：[src/types/](../src/types/) · 虚拟模块声明：[src/env.d.ts](../src/env.d.ts)

## 0. 通用契约

- **必填**：每个内容文件必须有 `slug` 与 `title`，缺失即构建报错（故意的：失败显性化）
- **渐进迁移**：其余字段全部可选；结构化字段缺失/格式无效时组件自动 fallback（多为 Markdown body 渲染）
- **HTML 转义**：body 经 markdown-it（`html: false`）渲染，围栏代码块由 Shiki（github-dark）高亮

## 1. `projects/*.md` → `virtual:content`（摘要）/ `virtual:project-detail`（全量）

| 字段 | 类型 | 用途 |
|---|---|---|
| `slug` / `title` | string（必填） | 路由 `/projects/:slug` 与标题 |
| `subtitle` | string | 副题 |
| `date` | string | 案卷头日期 |
| `order` | number | 时间正序 = 案卷编号（`// CASE 0N`）与列表排序 |
| `tags` | string[] | 技术标签 |
| `metrics` | `{label, value}[]` | 指标条（4 卡） |
| `featured` | boolean | 首页 featured 标记 |
| `github` | string(url) | 仓库链接 |
| `status` / `role` | string | 状态点行 / 角色 |
| `architecture` | string | 架构图键，对应 [src/data/architecture](../src/data/architecture/index.ts) |
| `cover` | string | 封面截图名，对应 `src/assets/screenshots/{cover}.png`（fig. 01 图版） |
| `abstract` | `{label, text}[]` | **TL;DR 30 秒摘要**（问题/方案/结果三行）；缺省不渲染摘要块 |
| `decisions` | 见下 | 技术决策对比卡；缺省 fallback 到 `decisions/{slug}.md` 渲染 |
| `retrospective` | `{done[], improve[], learned[]}` | 复盘三栏；缺省时复盘留在 body |

`decisions` 条目结构：

```yaml
decisions:
  - title: 并发控制方案选择        # 必填
    context: 为什么要做这个决策     # 可选
    options:                       # ≥2 个才渲染
      - name: 方案名               # 必填
        description: 一句话说明
        pros: [优点1, 优点2]
        cons: [缺点1]
        chosen: true               # 被选中的方案（accent 左边线 + 徽标）
    reasoning: 最终理由             # 可选
```

## 2. `skills/index.md` → `virtual:skills-content`

| 字段 | 类型 | 用途 |
|---|---|---|
| `subtitle` | string | 页面副题 |
| `categories[]` | 见下 | 技术栈分类卡 |
| `learningPath[]` | `{date, title, focus, description}` | 学习路线 rail（最后一项标 NOW） |
| `currentFocus[]` | string[] | 当前学习 chip（仅结构化模式显示） |

`categories` 条目：`name`+`items`（必填，items 用 ` · ` 分隔）、`icon`（server/layout/smartphone/terminal/sparkle/workflow）、
`priority`（high=大卡/medium=小卡/low=横卡）、`colorTier`（amber/slate-blue/slate）、
**`proof`（string[]，项目 slug 列表 → 渲染"证据"跳转 chip）**。

## 3. `interview/*.md` → `virtual:interview-content`

frontmatter：`slug`/`title`（必填）、`project`（分类显示名）、`date`。
**body 约定**：每题以 `### Qn: 问题` 开头，题与题之间以此切分；答案内
`**考察点：**`、有序列表（回答思路）、`**关键词：**` 会被样式化为结构标签。
分类排序与颜色按 slug 固定：`jiangnan-travel / love-letter / exam-system / general`。

## 4. `ai-practice/index.md` → `virtual:ai-practice-content`

`principle`（原则 callout）、`tools[]`（tool/purpose/projects 表格）、
`collaborationRoles[]`（role/responsibility；role 含 "AI" 字样 → slate-blue 色阶）、
`cases[]`（title/human/ai/review 三段）、`insights[]`（编号要点）。全缺省 → body 渲染。

## 5. `personal/about.md` → `virtual:personal-content`

`subtitle`、`quote`+`quoteAttribution`（引言）、`facts[]`（label/value 面板）、
`values[]`（num/title/description 三卡）、`growth[]`（text/emphasis/italic 叙事段）、
`methods.learning[]/working[]`（num?/title/desc）、`philosophy`（居中哲学句）、`stories[]`（保留字段，当前模板未渲染）。

## 6. `resume/index.md` → `virtual:resume-content`

`subtitle`、`callout`（核心竞争力）、`contact`/`contactMeta`、
`education{school,major,period,extra?}`、
`positions[]`（title/org/date/project?/role?/achievements[]/stack?/featured?）、
`projects[]`（title/type/date/description?/achievements[]/stack?）、
`capabilities[]`/`stackTags[]`/`traits[]`。存在 education 或 positions 即启用卡片布局，否则 body 渲染。
`stack` 字符串用 ` / ` 分隔渲染为标签。

## 7. `growth/timeline.md` → `virtual:timeline-content`

`stages[]`：date/title/stack/highlights[]/learned/nextStage/capability/upcoming?/isMainProject?。
Home 成长轨迹以此为日期 SSOT（与项目卡按标题模糊匹配）。

## 8. `decisions/*.md`（fallback 层）

仅当项目 frontmatter 无有效 `decisions` 时按 slug 加载渲染。当前三个项目均已用 frontmatter，
这三个文件是**故意保留的 fallback**（见 TECHNICAL_DEBT T-1），修改决策内容请改 frontmatter。

## 9. 常见任务速查

| 想做 | 改哪里 |
|---|---|
| 新增一个项目 | 新建 `projects/<slug>.md`（抄现有文件当模板）+ 截图放 `src/assets/screenshots/` + （可选）`src/data/architecture` 加图数据 + interview 分类色如需新增见 tokens.css |
| 改首页三阶段文案 | `growth/timeline.md` + Home.vue 内 STAGE_META（能力跃迁/指标为表现层配置） |
| 改 TL;DR | 项目 frontmatter `abstract` |
| 给能力挂证据 | `skills/index.md` 对应分类加 `proof: [slug]` |
