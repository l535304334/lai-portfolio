# 赖睿轩 · 个人网站（v5.1.0）

面向 **2027 届春招** 的极简单列个人网站（参考 `paco.me` / `leerob.com` 的排版与克制风格），基于 Vue 3 + TypeScript + Vite 构建时 Markdown 管线，无后端、无 UI/CSS 框架、仅 3 个运行时依赖。

- 线上地址：https://lai-portfolio-xi.vercel.app
- 本地开发：`npm run dev`
- 构建与检查：`npm run typecheck && npm run build && npm test`
- 重新生成分享图：`npm run og`

## 内容结构

- **首页**（`/`）：简短自我介绍、4 个项目列表、2 个开源 Agent Skill、实习经历与常用技术。
- **项目文章**（`/projects/:slug`）：自适应刷题系统（含 3 张离线仿真图）、通用离线刷题系统、江南出行智慧服务平台、两地 Love 微信小程序。
- **开源与 Agent Skills**（`/ai-engineering`）：`academic-report-workflow-skill`、`literary-corpus-review-skill` 及业务内 AI 降级与防护笔记。
- **简历**（`/resume`）：支持浏览器直接打印为干净的 A4 PDF。
- **关于**（`/about`）：个人背景与联系方式。
