# Technical Debt

> **本文件是已知技术债的唯一权威来源（SSOT）。**
> 最后同步：2026-07-26 · 当前版本：v4.0.0 «Dossier»
> 历史债务台账（v3.5 时代原文）：[docs/archive/v3.5-docs/](docs/archive/v3.5-docs/)

---

## 0. 总览

| 类别 | 数量 |
|---|---|
| 已知 Bug | 0 |
| 待验证事项 | 1（V-1，上线后实测类；V-2 已于 2026-07-26 关闭） |
| 已接受权衡 | 3（T-1 ~ T-3） |
| 工程化缺口（建议非阻塞） | 1（G-1） |

源码 TODO / FIXME / HACK：0（门禁外扫描口径：`grep -riE "TODO|FIXME|HACK" src/`）。

## 1. 待验证事项

### V-1 · CLS 修复效果需线上实测

| 项 | 值 |
|---|---|
| 背景 | v3.5 遗留 Footer 字体 CLS 0.3756；v4 已做字体迁 `public/fonts/` + preload 关键字重 |
| 待办 | 上线后 Vercel Production 实测，目标 CLS < 0.1 |
| 若未达标 | 备选：字体子集化（ROADMAP v4.1 #1）或 `font-display: optional` |

### ~~V-2 · 发布验证管线执行状态~~（✅ 已关闭，2026-07-26）

环境恢复后管线全绿：typecheck 0 错误 / build 3.21s / og ✓ / 门禁 111/111（首轮抓出 2 缺陷已根治）。
详见 [RELEASE_NOTES_v4.0.0.md](RELEASE_NOTES_v4.0.0.md) §4。

## 2. 已接受的权衡（非债务，不处理）

| # | 权衡 | 理由 |
|---|---|---|
| T-1 | `content/decisions/*.md` 三个文件为 fallback 死内容（frontmatter.decisions 优先） | 渐进迁移契约的 fallback 分支；删除会破坏"内容保全 + 双模式"设计 |
| T-2 | Interview 页 subtitle 动态计算（未 SSOT 化） | 多文件聚合页含动态计数，静态化反而引入失真 |
| T-3 | ProjectDetail 三项目同 chunk（gzip ~16KB） | 收益有限；ADR-A7 观察项，有实测证据再动 |

## 3. 工程化缺口（建议，非阻塞）

### G-1 · 无 ESLint / Prettier / CI

| 项 | 值 |
|---|---|
| 现状 | 质量门禁靠 `vue-tsc` strict + release-gate-v4 + 人工审查 |
| 影响 | 风格一致性依赖自觉；门禁需手动触发 |
| 建议 | ROADMAP v4.1 #2：flat config ESLint + Prettier + GitHub Actions（push 即跑 typecheck/test） |

## 4. 治理规则

- 新增债务必须登记本文件（背景 / 影响 / 建议 / 处理时机四要素）
- "已接受权衡"需写明理由，禁止无理由搁置
- 每次 release 前复核本文件与 RELEASE_NOTES 的一致性
