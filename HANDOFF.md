# HANDOFF — 接手快照（v4.0.0 «Dossier»）

> **任何 AI 或新人接手本项目，读完本文件即可开始工作。**
> 本文件只放"快照 + 指路"，不复制其他文档内容。
> 最后同步：2026-07-26

---

## 0. SNAPSHOT

| 项 | 值 |
|---|---|
| 项目 | 赖睿轩 · 软件工程学生技术成长档案（纯前端 SPA 作品集） |
| 版本 | `4.0.0` «Dossier · 工程档案»（package.json） |
| 分支 | `master`，v4 系列 commit 在本地，**push 由所有者手动执行** |
| 技术栈 | Vue 3.5 + TS 5.6 strict + Vite 6 + Vue Router 4；运行时依赖仅 3 个 |
| 内容架构 | Markdown SSOT（`src/content/`）→ 构建时 9 个虚拟模块（`src/utils/content.ts`） |
| 视觉权威 | [src/styles/tokens.css](src/styles/tokens.css) 头部 8 条硬规则（哲学：Claim less, prove more） |
| 线上 | https://lai-portfolio-xi.vercel.app（push 后 Vercel 自动部署） |
| 门禁 | `npm run typecheck` → `npm run build` → `npm test`（release-gate-v4.mjs） |
| 验收状态 | 见 [RELEASE_NOTES_v4.0.0.md](RELEASE_NOTES_v4.0.0.md) §4（发布时验证管线执行状态以此为准） |

## 1. 十分钟上手路径

1. 读 [README.md](README.md)（项目是什么、亮点、启动命令）
2. 读 [ARCHITECTURE.md](ARCHITECTURE.md)（架构 SSOT——内容管线 §4 是全项目命脉）
3. 改内容 → [docs/content-model.md](docs/content-model.md)（frontmatter 字段参考）
4. 改样式 → [docs/design-system.md](docs/design-system.md) + tokens.css 8 条硬规则
5. 日常开发流程 / 提交规范 → [docs/development.md](docs/development.md)
6. 发布 / 部署 / 门禁 → [docs/deployment.md](docs/deployment.md)
7. 常见维护任务与故障排查 → [docs/maintenance.md](docs/maintenance.md)

## 2. 三条不可破坏的红线

1. **内容管线契约**：新数据形态一律"frontmatter 可选字段 + fallback"；禁止运行时解析 Markdown/Shiki；缺 slug/title 必须抛错
2. **视觉宪法**：tokens.css 8 条硬规则 + 每个 token 必须被引用；违规会被 `npm test` 的源码禁词扫描拦下
3. **依赖纪律**：运行时依赖上限 3 个；禁 UI 库 / CSS 框架 / 状态库 / 动画库；新组件需 ≥2 处真实复用

## 3. AI 协作者须知

- 协作约束全文：[AI_RULES.md](AI_RULES.md)（含权威文档优先级与冲突处理协议）
- Git：`<type>: <description>` 格式；禁 force push / hard reset；master 不改写历史；push 只由所有者执行
- 隐私红线：任何密钥 / 学号 / 手机号 / 实习材料禁止入库（详见 AI_RULES §隐私）
- 改动后必跑：typecheck → build →（发布前）npm test；结果如实汇报，失败不得静默

## 4. 历史脉络（30 秒版）

2026-07-08 架构锁定 → 07-17 v3.0.0（RC1-8）→ 07-18 v3.5.0「Developer Academic」冻结 →
07-18~26 v4-v7 视觉探索期（未发布）→ 07-26 收敛为 **v4.0.0 «Dossier»** 全站重构。
全部过程文档在 [docs/archive/](docs/archive/)；演进明细见 [CHANGELOG.md](CHANGELOG.md)。
