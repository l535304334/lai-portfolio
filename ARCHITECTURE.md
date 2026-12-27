# Architecture — Portfolio v5.0.0

> 本文件为系统架构唯一权威来源（SSOT），以当前代码实现为准。最后同步：2026-12-27。

## 1. 总览

纯前端静态 SPA，基于 **Vue 3.5 + TypeScript 5.6 strict + Vite 6 + Vue Router 4 + Lucide Vue**（运行时依赖仅 3 项，无后端、无数据库、无 UI/CSS/状态库）。

核心设计为 **构建时 Markdown SSOT 管线**（`src/utils/content.ts`）：构建期使用 `gray-matter`、`markdown-it` 与 `Shiki` 将 `src/content/**/*.md` 编译为 **6 个虚拟模块**：

| 虚拟模块 | 数据源 | 消费方 |
|---|---|---|
| `virtual:content` | `src/content/projects/*.md`（摘要） | Home |
| `virtual:project-detail` | `src/content/projects/*.md`（全量含图库/边界/决策/复盘） | ProjectDetail |
| `virtual:ai-engineering-content` | `src/content/ai-engineering/index.md` | Home · AiEngineering |
| `virtual:skills-content` | `src/content/skills/index.md` | Home（技术栈与证据链矩阵） |
| `virtual:resume-content` | `src/content/resume/index.md` | Resume |
| `virtual:personal-content` | `src/content/personal/about.md` | About |

`vite.config.ts` 通过 `define` 注入 `__LAST_UPDATED__` 与 `__GIT_COMMIT__` 供页脚展示。

## 2. 路由结构（`src/router/index.ts`）

- `/` — Home（Hero Bento + 量化证据 + 4 大项目矩阵 + 2 开源 Agent Skills + 技术栈证据链 + 联系尾栏）
- `/projects/:slug` — ProjectDetail（4 篇案卷：`adaptive-quiz-system`、`interactive-quiz-system`、`jiangnan-travel`、`love-letter`）
- `/ai-engineering` — AiEngineering（开源 Agent Skills + 项目内可控 AI 落地）
- `/resume` — Resume（2027 届春招在线简历 + `@media print` A4 PDF 导出）
- `/about` — About（工程师画像、价值观与工作方式）
- 兼容重定向：`/ai-practice` → `/ai-engineering`、`/skills` → `/#stack`、`/interview` → `/#projects`、`/projects/exam-system` → `/projects/interactive-quiz-system`
- `/:pathMatch(.*)*` — NotFound

## 3. 主题与设计系统

- **视觉 SSOT**：`src/styles/tokens.css`（Linear Dark-First：`#09090b` 深色画布 + `#111113` 卡片 + `#38bdf8` 青蓝强调 + `#10b981` 求职状态灯，完整兼容 `[data-theme='light']`）。
- **防首帧闪烁**：`index.html` 内联脚本在无本地记录时默认 `data-theme="dark"`，与 `src/composables/useTheme.ts` 保持一致。
- **字体与零 CLS**：自托管 Geist Sans / Mono（`public/fonts/`），`preload` 关键字重 + `font-display: optional`。

## 4. 门禁与部署

- `npm test` 执行 `release-gate-v5.mjs`：覆盖 `og-image.png` 校验、生产构建、375px / 1280px 全路由断言、零控制台错误、无横向溢出、禁止“考研/408”字样、旧路由重定向、主题切换、命令栏搜索及截图采样。
- 部署目标为 Vercel（`vercel.json` SPA rewrites），push 到 `master` 后自动部署。
