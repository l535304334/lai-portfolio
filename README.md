# Portfolio v4.0.0 «Dossier · 工程档案»

![version](https://img.shields.io/badge/version-4.0.0-d97706) ![vue](https://img.shields.io/badge/Vue-3.5-42b883) ![typescript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![gate](https://img.shields.io/badge/release--gate-Playwright-2ead33) ![license](https://img.shields.io/badge/license-All%20Rights%20Reserved-0a0a0a)

> **面向考研复试导师与校招面试官的软件工程学生技术作品集网站。**
>
> 设计哲学：**Claim less, prove more.（少主张，多证据。）**
> 网站不是关于赖睿轩的海报，而是一位严谨工程师为自己的工作建立的档案——恰好排版精美。

**线上地址**：https://lai-portfolio-xi.vercel.app

**当前版本**：`v4.0.0`（Dossier 设计语言全站重构）

---

## 项目特点

- **纯前端 SPA**：Vue 3 + TypeScript strict + Vite，无后端、无数据库、无 API
- **Markdown SSOT 模式**：所有内容以 `src/content/*.md` 为唯一数据源，构建时解析为 9 个虚拟模块，运行时零 Markdown 解析开销
- **«Dossier» 设计语言**：纯黑白两极画布 + alpha 三阶文字 + Amber 记号笔双档 + 发丝线 + 图版系统 + mono 索引层；零玻璃 / 零发光 / 零装饰渐变
- **证据链设计**：项目页 30 秒 TL;DR 摘要、能力矩阵每项标注项目证据（可跳转）、指标 tabular 对齐
- **极简运行时**：仅 3 个运行时依赖（vue / vue-router / lucide-vue-next）
- **⌘K 命令栏**：Raycast 式快捷导航（NavBar 键位帽入口 + Ctrl/⌘K）

---

## 快速启动

### 环境要求

- Node.js 18+
- npm 9+

### 安装与运行

```bash
# 安装依赖
npm install

# 开发模式（http://localhost:5173）
npm run dev

# 类型检查
npm run typecheck

# 生产构建
npm run build

# 预览生产构建
npm run preview

# 发布门禁（build + preview + Playwright 断言）
npm test

# 重新生成 OG 分享图（public/og-image.png）
npm run og
```

---

## 技术栈

| 层级 | 选型 | 版本 |
|---|---|---|
| 框架 | Vue 3（`<script setup lang="ts">` + Composition API） | 3.5+ |
| 语言 | TypeScript（strict: true） | 5.6.3 |
| 构建 | Vite（含构建时内容插件） | 6.x |
| 路由 | Vue Router（createWebHistory，每路由 title + description） | 4.5+ |
| CSS | CSS Custom Properties（设计令牌 SSOT：`src/styles/tokens.css`） | — |
| 图标 | Lucide Vue Next | 0.460+ |
| 字体 | Geist Sans + Geist Mono（自托管 `public/fonts/`，preload 关键字重） | — |
| Markdown 解析 | markdown-it + gray-matter（仅构建时） | 14.x / 4.x |
| 代码高亮 | Shiki（仅构建时，代码块始终深色） | 4.x |
| E2E 门禁 | Playwright（`release-gate-v4.mjs`） | 1.48+ |
| 部署 | Vercel（SPA rewrites，master 自动部署） | — |

**运行时依赖（3 项）**：`vue` / `vue-router` / `lucide-vue-next`

---

## 项目结构

```
个人网页/
├── src/
│   ├── assets/screenshots/           # 项目截图（图版系统按需加载）
│   ├── components/                   # common / home / interview / project / ai-practice
│   ├── composables/                  # useTheme / useScrollReveal / useCommandBar
│   ├── content/                      # ★ Markdown SSOT 数据源
│   ├── data/                         # 架构图 / 工作流图结构化数据
│   ├── layouts/                      # DefaultLayout（skip-link + main）
│   ├── pages/                        # 8 个页面
│   ├── router/                       # 路由（title + description 元数据）
│   ├── styles/                       # tokens ★SSOT / global / motion / fonts / code-theme
│   ├── types/                        # 域类型定义
│   └── utils/                        # content.ts（内容管线核心）/ markdown.ts
├── public/
│   ├── fonts/                        # Geist woff2 自托管（稳定 URL 供 preload）
│   ├── favicon.svg                   # 品牌标（墨圆 L + Amber 轨迹节点）
│   └── og-image.png                  # 分享图（generate-og-image.mjs 生成）
├── docs/                             # 操作手册（开发/内容/设计/部署/维护）+ assets + 历史归档
├── Portfolio_vNext_DESIGN_PROPOSAL.md # ★ v4 设计权威（审计 + 方案）
├── CHANGELOG.md                      # 版本变更记录
├── RELEASE_NOTES_v4.0.0.md           # v4.0.0 发布说明
├── LICENSE / CONTRIBUTING.md         # 许可（保留所有权利）/ 协作说明
├── release-gate-v4.mjs               # ★ 发布门禁
└── generate-og-image.mjs             # OG 图生成器
```

---

## 文档导航

| 文档 | 作用 |
|---|---|
| [HANDOFF.md](HANDOFF.md) | **接手入口** — 快照 + 十分钟上手路径 + 三条红线 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 系统架构 SSOT（内容管线 / 路由 / 状态 / 设计系统 / ADR） |
| [Portfolio_vNext_DESIGN_PROPOSAL.md](Portfolio_vNext_DESIGN_PROPOSAL.md) | v4 设计权威 — 审计 + «Dossier» 设计系统 + 页面方案 |
| [docs/](docs/README.md) | 操作手册族：[开发](docs/development.md) · [内容模型](docs/content-model.md) · [设计系统](docs/design-system.md) · [部署](docs/deployment.md) · [维护/FAQ](docs/maintenance.md) |
| [CHANGELOG.md](CHANGELOG.md) · [RELEASE_NOTES_v4.0.0.md](RELEASE_NOTES_v4.0.0.md) | 版本记录 / 发布说明与验收 |
| [AI_RULES.md](AI_RULES.md) · [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) · [ROADMAP.md](ROADMAP.md) | 协作约束 / 债务台账 / 规划 |
| [LICENSE](LICENSE) · [CONTRIBUTING.md](CONTRIBUTING.md) | 保留所有权利（源可见）/ 协作说明 |
| [docs/archive/](docs/archive/) | 历史归档：v3.5 SSOT 与 LOCKED 文档 · v4 探索期审计 · 品牌原型（仅供溯源） |

---

## 核心设计思想

1. **Markdown SSOT** — 内容只有一个真相源，构建时定型为虚拟模块
2. **证据优先** — TL;DR 摘要 / 指标条 / 证据链 chip / 图版编号，主张永远挂着证据
3. **Dossier 视觉宪法** — 见 [tokens.css](src/styles/tokens.css) 头部 8 条硬规则（视觉唯一 SSOT）
4. **动效是确认不是表演** — reveal/stagger 体系 + 2 个签名时刻（轨迹绘制 / 记号笔划线），全站 reduced-motion 降级
5. **YAGNI** — 不引入 UI 库 / CSS 框架 / 状态库 / 动画库；新增抽象需 ≥2 处真实复用

---

## 部署

**自动部署**：push 到 `master` 分支后，Vercel 自动构建并部署到生产环境。

> ⚠️ `master` 分支受保护。任何 push 由仓库所有者手动执行。

---

## 开发约束

- 内容改动只动 `src/content/*.md`；新数据形态走"frontmatter 可选字段 + fallback"渐进模式
- 视觉改动以 `tokens.css` 8 条硬规则为宪法；禁止硬编码色值；Amber 记号每页 ≤2 处装饰性使用
- 变更后必须通过：`npm run typecheck` → `npm run build` → `npm test`
- Git：`<type>: <description>`；禁 force push / hard reset；master 不直接改写历史
- 隐私：禁止提交任何密钥 / PII / 实习材料（详见 AI_RULES.md）

---

## 已知限制

- 本项目是纯静态 SPA，无后端、无数据库；所有内容在构建时生成。
- 简历中的手机号/邮箱是作品集有意公开的联系方式，不属于泄露。
- `docs/archive/` 为历史过程资料，部分原文件未随仓库归档；失效链接已降级为纯文本或修正为有效相对路径。
- `npm test` 为 Playwright 发布门禁，需要本机安装浏览器；未安装时无法执行。

## License

个人作品集项目，不开源。
