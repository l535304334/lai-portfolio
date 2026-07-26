# Roadmap（未来规划）

> **本文件是项目未来规划的唯一权威来源（SSOT）。**
>
> 最后更新：2026-07-26
> 当前版本：v4.0.0 «Dossier»（全站重构完成，本地待 push）

---

## 0. 当前状态（v4.0.0）

| 项 | 值 |
|---|---|
| **当前版本** | `4.0.0`（Dossier 设计语言全站重构，经用户 2026-07-26 全权授权执行） |
| **当前阶段** | 本地 release 就绪；push + Vercel 上线由所有者执行 |
| **v3.5.1 Backlog** | ✅ 已随 v4.0.0 一并处置（P2-1 CLS / P2-2 对比度 / og:image，见 TECHNICAL_DEBT.md v4 摘要） |

**v4 后续候选（未排期，需用户批准）**：
1. 上线后 Vercel Production 实测 Core Web Vitals（确认 CLS < 0.1），必要时补字体子集
2. 引入 ESLint (flat config + eslint-plugin-vue) + Prettier + GitHub Actions CI 门禁
3. ProjectDetail 按 slug 拆分虚拟模块（当前三项目同 chunk，gzip ~16KB，非阻塞）
4. 面试页问答条目化锚点（每题可分享 URL）
5. 英文版（i18n 由内容管线层面扩展，视考研/求职需要）

---

# 以下为 v3.5.0 时代原文（历史基线，供溯源）

---

## 1. P0 — 必须（阻塞发布或严重影响用户）

**当前无 P0 项。**

v3.5.0 已成功发布，线上验证通过（LCP 676ms ✅ / 0 控制台错误 ✅ / 7 路由 HTTP 200 ✅）。无阻塞问题。

---

## 2. P1 — 建议（应处理，影响体验或合规）

**当前无 P1 项。**

v3.5.0 发布前 5 维度审计结果：0 P0 / 0 P1 / 3 P2（全部为 baseline 问题）。

---

## 3. P2 — 优化（v3.5.1 维护 Backlog）

### 3.1 P2-1: Footer 字体加载导致 CLS 0.3756

| 项 | 值 |
|---|---|
| **为什么做** | Core Web Vitals CLS 不达标（0.3756 > 0.1 阈值），可能影响搜索引擎排名和用户体验评分 |
| **预计影响** | CLS 从 0.375 降低到 < 0.1，提升 Core Web Vitals 评分 |
| **风险** | 低 — font preload 是标准做法，不影响视觉 |
| **优先级** | 中（用户体验 + SEO） |
| **推荐方案** | font preload — 在 `index.html` `<head>` 添加 `<link rel="preload" as="font">` 预加载关键字重 |
| **修改范围** | `index.html`（仅添加 preload 标签） |
| **处理时机** | v3.5.1 维护期，需用户批准 |

### 3.2 P2-2: Amber accent + white 文字对比度 3.19:1

| 项 | 值 |
|---|---|
| **为什么做** | WCAG AA 合规要求 normal text ≥ 4.5:1，当前 3.19:1 不达标 |
| **预计影响** | 对比度提升到 ≥ 3:1（large text 阈值），符合 WCAG AA large text 标准 |
| **风险** | 极低 — `font-weight: 600` 仅影响按钮文字粗细，不影响布局 |
| **优先级** | 低（baseline 设计决策，WCAG AA 非强制） |
| **推荐方案** | `font-weight: 600` — 按钮文字加粗到 600，触发 large text 阈值（≥ 14px bold） |
| **修改范围** | `src/styles/tokens.css` 或 `src/styles/global.css`（仅按钮 font-weight） |
| **处理时机** | v3.5.1 维护期，需用户批准 |

### 3.3 P2-3: FCP 线上复测（已自愈，仅记录）

| 项 | 值 |
|---|---|
| **为什么做** | 无需处理（已自愈） |
| **预计影响** | 无 |
| **风险** | 无 |
| **优先级** | —（已自愈） |
| **结论** | FCP 问题为 local server 环境噪声，线上 Vercel CDN + Edge Network 加速后已达标（< 1500ms ✅） |
| **处理时机** | 无需处理 |

---

## 4. P3 — 未来想法（可选，长期方向）

> **以下为未来可能的 v3.6+ 方向，未规划，需用户重新批准新 Roadmap。**
> **当前维护模式不得擅自实施。**

### 4.1 og:image 社交分享预览图

| 项 | 值 |
|---|---|
| **为什么做** | 社交媒体分享时无预览图，影响传播效果 |
| **预计影响** | 添加 `og:image` meta 标签 + 生成 1200×630 OG 图片 |
| **风险** | 低 — 仅添加静态资源 + meta 标签 |
| **优先级** | P3（当前无分享需求） |
| **前提条件** | 用户重新批准新 Roadmap |

### 4.2 Lighthouse 完整审计

| 项 | 值 |
|---|---|
| **为什么做** | 获得完整的 Lighthouse 审计分数（Performance / Accessibility / Best Practices / SEO） |
| **预计影响** | 无代码改动，仅验证 |
| **风险** | 无 |
| **优先级** | P3（环境限制，非代码问题） |
| **前提条件** | 在 Vercel Preview Deployment 上运行 Lighthouse CLI |

### 4.3 多语言支持（i18n）

| 项 | 值 |
|---|---|
| **为什么做** | 支持英文版，扩大受众（如海外校招） |
| **预计影响** | 引入 vue-i18n + 内容翻译 + 路由分层 |
| **风险** | 高 — 大量内容翻译工作 + 架构改动 |
| **优先级** | P3（未来想法） |
| **前提条件** | 用户重新批准新 Roadmap + 明确翻译范围 |

### 4.4 内容管理后台（CMS）

| 项 | 值 |
|---|---|
| **为什么做** | 非技术人员可通过后台编辑内容，无需改 Markdown |
| **预计影响** | 引入后端服务 + 数据库 + 认证 |
| **风险** | 极高 — 与纯前端架构冲突，违背 Markdown SSOT 设计原则 |
| **优先级** | P3（未来想法，不建议） |
| **前提条件** | 用户重新批准新 Roadmap + 明确需求 |

### 4.5 博客 / 文章系统

| 项 | 值 |
|---|---|
| **为什么做** | 发布技术博客，展示持续学习能力 |
| **预计影响** | 新增 `/blog` 路由 + 文章列表 + 文章详情 + Markdown 渲染 |
| **风险** | 中 — 新增页面 + 组件，可能消耗配额 |
| **优先级** | P3（未来想法） |
| **前提条件** | 用户重新批准新 Roadmap + 明确内容策略 |

### 4.6 项目详情页增强

| 项 | 值 |
|---|---|
| **为什么做** | 增加代码片段交互（如折叠 / 复制）、压力测试数据可视化 |
| **预计影响** | 新增交互组件 + 可能引入图表库 |
| **风险** | 中 — bundle 增长 + 组件配额消耗 |
| **优先级** | P3（未来想法） |
| **前提条件** | 用户重新批准新 Roadmap |

---

## 5. v3.5.1 维护期处理计划

### 5.1 处理顺序

| 顺序 | 问题 | 优先级 | 预计工作量 | 修改范围 |
|---|---|---|---|---|
| 1 | P2-1 Footer CLS | 中 | 0.5h | `index.html`（font preload） |
| 2 | P2-2 Amber 对比度 | 低 | 0.5h | `tokens.css` 或 `global.css`（font-weight） |
| 3 | P2-3 FCP | — | 0 | 无需处理 |

### 5.2 处理原则

- **最小修改**：仅触碰必须改的地方，不重构无关代码
- **不扩大 Scope**：不新增组件 / 依赖 / Design Token / 颜色 / 字体
- **可回滚**：每个修改都应能独立回滚
- **完整验证**：每项修复后执行 typecheck + build + Playwright + 线上验证
- **用户批准**：所有修改需用户明确批准后才能动工

### 5.3 v3.5.1 发布条件

- ✅ 至少处理 P2-1（Footer CLS）
- ✅ 通过完整验证（typecheck + build + Playwright + 线上 Core Web Vitals）
- ✅ CLS 从 0.375 降低到 < 0.1
- ✅ 用户验收通过

### 5.4 v3.5.1 发布流程

1. 用户批准进入 v3.5.1 维护期
2. 按顺序处理 P2-1 → P2-2
3. 每项修复后执行完整验证
4. 生成 v3.5.1 Review Report
5. 用户验收
6. Git commit + tag `v3.5.1` + push origin
7. Vercel 部署验证 + 线上 Core Web Vitals 验证
8. 更新交接文档（HANDOFF / PROJECT_STATUS / TECHNICAL_DEBT / ROADMAP）

---

## 6. 新 Roadmap 批准流程

如需启动 v3.6+ 或任何新功能 / 大重构，需遵循以下流程：

1. **用户提出新需求** — 明确范围、目标、优先级
2. **AI 分析影响** — 评估对冻结清单、SSOT、组件配额、bundle 预算的影响
3. **用户批准新 Roadmap** — 明确允许新增组件 / 依赖 / Design Token 等
4. **创建实施计划** — 类似 `Portfolio_v3.5_IMPLEMENTATION_PLAN.md`
5. **创建验收标准** — 类似 `Portfolio_v3.5_IMPLEMENTATION_READINESS.md`
6. **Phase 化执行** — 每个 Phase 完整生命周期：开发 → 验证 → Review → 文档 → Commit → Push → Report
7. **每个 Phase 后停止** — 等待用户批准下一 Phase

**未经用户明确批准，不得擅自启动新 Roadmap。**

---

## 7. 相关文档索引

| 文档 | 内容 | 关系 |
|---|---|---|
| [HANDOFF.md](HANDOFF.md) | 项目概览 + 接手指南 + AI 接手 | 本文件的入口 |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | 当前完成情况 | 本文件 §0 当前状态的完成度详情 |
| [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) | 技术债 | 本文件 §3 P2 问题的详细描述 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 系统架构 + 设计原则 | 本文件 §4 未来想法的架构约束 |
| [DEVELOPMENT_HISTORY.md](DEVELOPMENT_HISTORY.md) | 开发历史 | 本文件 §6 新 Roadmap 流程的历史参考 |
| [AI_RULES.md](AI_RULES.md) | AI 协作约束 | 本文件 §5.2 处理原则的规范基础 |
