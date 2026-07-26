# Roadmap

> **本文件是项目未来规划的唯一权威来源（SSOT）。**
> 最后同步：2026-07-26 · 当前版本：v4.0.0 «Dossier»

---

## 0. 当前状态

| 项 | 值 |
|---|---|
| 版本 | `4.0.0`（Dossier 全站重构，2026-07-26 用户全权授权执行） |
| 阶段 | 本地 release 就绪；验证管线执行状态见 [RELEASE_NOTES_v4.0.0.md](RELEASE_NOTES_v4.0.0.md) §4 |
| 上线 | push + Vercel 部署由所有者执行；上线后需实测 CWV（见 v4.1 候选 #1） |
| v3.5.1 遗留 Backlog | ✅ 已随 v4.0.0 全部处置（CLS / 对比度 / og:image，见 [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md)） |

## 1. v4.0.0 发布收尾（2026-07-26 已完成）

| # | 事项 | 状态 |
|---|---|---|
| 1 | 验证管线全绿（typecheck 0 / build 3.21s / og ✓ / 门禁 111/111）→ tag `v4.0.0` → push 上线 | ✅ 本轮完成 |
| 2 | 面试页每题锚点深链（原 v4.1 #3，提前落地） | ✅ 本轮完成 |
| 3 | Vercel Production 实测 CWV，确认 CLS < 0.1 | ⏳ 上线后（TECHNICAL_DEBT V-1） |
| 4 | 社交平台分享卡片验证（og:image 抓取） | ⏳ 上线后 |

## 2. v4.1 候选（未排期，需所有者批准）

| # | 方向 | 价值 | 成本 | 备注 |
|---|---|---|---|---|
| 1 | 字体子集化（Geist 按用量 subset） | 进一步压 CLS/传输量 | 低 | 待 CWV 实测数据决定是否需要 |
| 2 | ESLint（flat config + eslint-plugin-vue）+ Prettier + GitHub Actions CI | 把 typecheck/test 门禁自动化 | 中 | 本轮评估后暂缓：需新增 devDeps 与网络安装，收益纯工程化（G-1） |
| 3 | ProjectDetail 按 slug 拆虚拟模块 | 首包再减 ~10KB gzip | 中 | ADR-A7 观察中，有实测证据再动 |
| 4 | 英文版（内容管线层扩展 i18n） | 海外读者 | 高 | 视考研/求职需要 |

## 3. 长期原则

- 内容持续生长（新项目 = 新增一个 `content/projects/*.md`，架构零改动）
- 任何新功能先过三条红线（HANDOFF §2），再谈实现
- 大版本视觉迭代必须以书面提案（如 Portfolio_vNext_DESIGN_PROPOSAL）先行并经所有者批准
