# AI 协作规范（AI_RULES.md）

> **本文件仅记录本项目特定的 AI 协作约束。**
> 通用编码规则见 [.trae/rules/](.trae/rules/)（工作区规则，自动加载）：
> - [00-core.md](.trae/rules/00-core.md) — 核心编码规则（思考 / 简洁 / 外科手术 / 目标驱动）
> - [01-ai-collaboration.md](.trae/rules/01-ai-collaboration.md) — AI 代理协作（确定性逻辑 / Token 预算 / 冲突暴露）
> - [02-engineering.md](.trae/rules/02-engineering.md) — 工程实践（先读再写 / 测试 / 检查点 / 惯例 / 失败显性化）
> - [coding-style.md](.trae/rules/coding-style.md) — TypeScript 规范
> - [vue-coding-style.md](.trae/rules/vue-coding-style.md) — Vue 3 规范
> - [design-quality.md](.trae/rules/design-quality.md) — Web 设计质量
> - [performance.md](.trae/rules/performance.md) — Web 性能规范
> - [git-safety.md](.trae/rules/git-safety.md) — Git 安全操作
> - [workflow.md](.trae/rules/workflow.md) — Git 工作流
> - [privacy.md](.trae/rules/privacy.md) — 隐私与密钥安全
> - [environment.md](.trae/rules/environment.md) — 环境维护
>
> **本文件不重复 .trae/rules/ 的内容。** 如本文件与 .trae/rules/ 冲突，以 .trae/rules/ 为准。
>
> 最后更新：2026-07-26
> 当前版本：v4.0.0 «Dossier»

---

## 1. 项目目标

构建一个面向**考研复试导师**与**校招面试官**的软件工程学生技术作品集网站。

**核心叙事**：每个项目展示「问题 → 方案对比 → 选择理由 → 实现 → 验证 → 复盘」的工程思维链条，而非"我做了什么"。

**三个展示项目**：
1. 江南出行智慧服务平台（Spring Boot 全栈，核心项目）
2. 两地书 Love（Taro + 微信云开发 + AI 工程化）
3. 医学考试刷题系统（Vanilla JS 单文件 + SM-2 算法）

**网站名称（三层信息）**：
- 浏览器 `<title>`：`赖睿轩 | 软件工程学生 · 技术成长档案`
- Header Logo：`lai.dev`
- 首页 H1：`从需求到系统的软件工程实践`

---

## 2. 网站定位

**不是个人主页，是技术成长档案。**

| 维度 | 普通简历网站 | 本网站 |
|---|---|---|
| 内容深度 | 一句话介绍项目 | 每个项目含：背景、架构、核心设计、代码片段、测试结果、复盘 |
| 技术展示 | "熟悉 Spring Boot" | 展示分布式锁实现、状态机转换图、压力测试数据 |
| 叙事方式 | "我做了什么" | "遇到什么问题→为什么这样解决→怎么验证→学到了什么" |
| 目标 | "给个面试机会" | "面试时有东西可以深聊 30 分钟" |

---

## 3. 技术栈

| 层级 | 选型 | 版本 |
|---|---|---|
| 框架 | Vue 3（`<script setup lang="ts">` + Composition API） | 3.5+ |
| 语言 | TypeScript（strict: true） | 5.6.3 |
| 构建 | Vite（含构建时内容插件） | 6.4.3 |
| 路由 | Vue Router（createWebHistory） | 4.5+ |
| CSS | CSS Custom Properties（设计令牌系统） | — |
| 图标 | Lucide Vue Next | 0.460+ |
| 字体 | Geist Sans + Geist Mono（自托管 public/fonts + preload） | — |
| Markdown 解析 | markdown-it（仅构建时） | 14.3.0 |
| Frontmatter | gray-matter（仅构建时） | 4.0.3 |
| 代码高亮 | Shiki（仅构建时，深色主题不随主题切换） | 4.3.1 |
| E2E 门禁 | Playwright（release-gate-v4.mjs） | 1.48+ |
| 部署 | Vercel（SPA rewrites，master 自动部署） | — |

**运行时 bundle**：仅含 Vue 3 + Vue Router + Lucide Vue + CSS（gzip 主包约 42.26 KB）。

---

## 4. 技术边界与禁止事项

### 4.1 禁止引入

- ❌ Element Plus / Naive UI / 任何第三方 UI 库
- ❌ Tailwind CSS / UnoCSS / 任何 CSS 框架
- ❌ Pinia / Vuex / 任何状态管理库（路由 + props 足够）
- ❌ Nuxt / Next.js / 任何 SSR/SSG 框架
- ❌ GSAP / 任何动画库（CSS transition 够用）
- ❌ 后端服务 / 数据库 / 服务器
- ❌ 运行时 Markdown 解析（必须构建时处理）
- ❌ 未经确认的新依赖

### 4.2 禁止行为

- ❌ `as any` 绕过类型检查
- ❌ `@ts-ignore` 忽略错误
- ❌ 硬编码颜色值（必须用设计令牌）
- ❌ 修改 PATH / NODE_PATH / 环境变量
- ❌ 自动升级 Node / npm / 全局工具
- ❌ 修改 main / master / production 分支历史
- ❌ `git push --force` / `git reset --hard` / `git clean -fdx`（除非用户明确确认）
- ❌ 推送隐私内容（API Key / Token / 学号 / 手机号 / 实习材料）

> **注**：Git 操作的详细规范见 [.trae/rules/git-safety.md](.trae/rules/git-safety.md) 与 [.trae/rules/workflow.md](.trae/rules/workflow.md)。

### 4.3 替代原则

| 需要的能力 | 不用 | 用 |
|---|---|---|
| 折叠面板 | el-collapse | `<details>` + `<summary>`（原生 HTML） |
| 时间线 | el-timeline | `<ol>` + CSS `::before` |
| 卡片 | el-card | `<article>` + CSS |
| 标签 | el-tag | `<span>` + CSS |
| 按钮 | el-button | `<button>` + 设计令牌 |
| 图标 | el-icon | Lucide Vue |
| 暗色模式 | — | CSS 自定义属性 + `data-theme` |

---

## 5. 设计原则 — «Dossier · 工程档案»（v4）

**视觉唯一权威**：[src/styles/tokens.css](src/styles/tokens.css) 头部 8 条硬规则；
决策依据：[Portfolio_vNext_DESIGN_PROPOSAL.md](Portfolio_vNext_DESIGN_PROPOSAL.md)；
操作手册：[docs/design-system.md](docs/design-system.md)。本节只放 AI 必须内化的最小集：

1. **Claim less, prove more** —— 层级靠字号/字重/alpha，强调靠 Amber 记号笔（双档：文本 `--color-accent` / 记号 `--color-accent-mark`）
2. **禁**：玻璃 / 发光 / 渐变 / 噪点 / 装饰动效（门禁源码扫描强制）；**主按钮 = Ink 墨色**，Amber 永不做填充
3. **配额**：每页装饰性 Amber ≤2；轨迹线 2/2、Accent Line 3/3、网格底纹 2/2 均已耗尽——新增配额型元素先改 Proposal
4. **CJK 排版**：正文 `--leading-prose`；负字距只给拉丁显示层；指标 tabular-nums
5. **反模板**：细则见 [.trae/rules/design-quality.md](.trae/rules/design-quality.md)

---

## 6. 当前阶段约束（v4.0.0）

- 允许：内容更新（`src/content/`）、缺陷修复、文档同步、ROADMAP 已列事项
- 新功能 / 新依赖 / 新配额型视觉元素：先提案，经所有者批准
- 发布收尾事项与待验证项：见 [ROADMAP.md](ROADMAP.md) §1 与 [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) §1

---

## 7. 权威文档优先级

如遇冲突，按以下优先级判断（**代码永远高于文档**）：

1. 当前代码实现（`src/` + 配置文件）
2. [src/styles/tokens.css](src/styles/tokens.css)（视觉宪法）+ [Portfolio_vNext_DESIGN_PROPOSAL.md](Portfolio_vNext_DESIGN_PROPOSAL.md)（设计裁决）
3. [ARCHITECTURE.md](ARCHITECTURE.md)（架构 SSOT）
4. 本文件 AI_RULES.md + [docs/](docs/README.md) 手册族
5. [docs/archive/](docs/archive/)（含 v3.5 LOCKED 三件套与架构确认文档 v1.2 —— 仅历史参考，无裁决权）

> **注**：通用编码规则的优先级见 [.trae/rules/00-core.md](.trae/rules/00-core.md)。

---

## 8. 冲突处理

当发现以下冲突时，**暂停并报告，不自行融合**（详见 [.trae/rules/02-engineering.md §18](.trae/rules/02-engineering.md)）：

- AI_RULES.md 与 ARCHITECTURE.md / 设计提案冲突
- 不同文档版本冲突（如 v1.0 / v1.1 / v1.2 内容不一致）
- 现有代码与新规则冲突
- 两个 AI Agent 同时修改同一文件

报告格式：
```
冲突来源 A：xxx
冲突来源 B：xxx
具体冲突：xxx
建议方案：（可选）
等待决策。
```
