# HANDOFF — 接手快照（v5.0.0）

> 最后同步：2026-12-27

| 项 | 值 |
|---|---|
| 项目 | 赖睿轩 · 2027 届春招作品集（Java 后端 / 全栈 / AI 应用落地） |
| 版本 | `5.0.0`（Linear Dark-First + Bento Grid） |
| 备份标签 | `v4.0-backup`（指向重做前的 v4.0 提交 `d0dc6da`） |
| 线上地址 | https://lai-portfolio-xi.vercel.app（push 到 `master` 后 Vercel 自动部署） |
| 门禁 | `npm run typecheck` → `npm run build` → `npm run og` → `npm test`（`release-gate-v5.mjs`） |
| 核心内容源 | `src/content/projects/` · `src/content/ai-engineering/` · `src/content/skills/` · `src/content/resume/` · `src/content/personal/` |
| 视觉令牌 | `src/styles/tokens.css` + `src/styles/global.css` |

## 常用维护动作

- **新增或更新项目**：编辑 `src/content/projects/*.md`（及可选 `src/data/architecture/index.ts` 与 `src/assets/screenshots/*.png`）。
- **更新简历**：编辑 `src/content/resume/index.md`，浏览器访问 `/resume` 点击「打印 / 导出 PDF」。
- **回滚旧版**：如需查阅或回退 v4.0，可参考标签 `v4.0-backup`。
