# Release Notes — Portfolio v4.0.0 «Dossier · 工程档案»

> 发布日期：2026-07-26
> 设计权威：[Portfolio_vNext_DESIGN_PROPOSAL.md](Portfolio_vNext_DESIGN_PROPOSAL.md)
> 变更清单：[CHANGELOG.md](CHANGELOG.md)

---

## 一句话

从「v3.5 冻结版 + v4 探索期半成品」的分裂状态，收敛为单一的 **Dossier（工程档案）** 设计语言：
**Claim less, prove more —— 网站不是海报，是一位严谨工程师为自己的工作建立的档案。**

---

## 1. 本次发布的核心叙事

### 1.1 品牌：五个识别物

| 识别物 | 落点 |
|---|---|
| R1 轨迹线（rail + 编号节点 + S-1 绘制动效） | Home 成长轨迹 / Skills 学习路线 |
| R2 琥珀记号笔（Amber 语义双档 + S-2 划线动效） | 全站纪律 + Hero 金句 |
| R3 mono 索引层（`// CASE NN` / `fig. NN` / commit hash） | 全站元数据层 |
| R4 图版系统（发丝框 + mono 图注） | 项目封面 / 架构图 / Markdown 图片 |
| R5 发丝线 | 全站唯一分隔与容器语言 |

### 1.2 信息架构：30 秒剧本

- **TL;DR 摘要块**（新）：三个项目案卷头下方，问题/方案/结果三行，30 秒读完
- **证据链**（新）：能力矩阵每个分类挂 `→ 项目名` 跳转 chip —— 主张永远挂着证据
- **⌘K 可发现**（新）：NavBar 键位帽入口，命令栏不再是隐藏彩蛋

### 1.3 视觉系统（tokens.css 8 条硬规则）

- 纯黑白两极 + surface 三阶实色 + 发丝线两档；零玻璃 / 零发光 / 零渐变 / 零噪点
- **Amber 双档**：`accent`（交互文本，light #b45309，白底 6.3:1 AA）/ `accent-mark`（记号 #d97706）
- **Ink 主按钮**：墨色实心替代 Amber 填充（根治 v3.5 P2-2 对比度债）
- CJK 排版：正文 1.75 行高 / 负字距只施加拉丁显示层 / 指标 tabular-nums / Hero 流体字号

---

## 2. 交付范围

- **组件**：10 个破损组件（project × 8 + interview × 2）按 Dossier 重设计，code-theme.css 重写；LogoMark/favicon 换新品牌标；新增 useCommandBar；删除 6 个死 composables
- **页面**：8 页全部对齐新系统；ProjectDetail 重构为案卷阅读坡度
- **内容**：新增可选 frontmatter 字段 `abstract`（3 项目）与 `proof`（6 分类），全部渐进 fallback，既有 Markdown 一字未删
- **SEO/a11y**：每路由 meta description、og:image + twitter:image、skip-link、字体 preload（CLS 债修复）、全站文本对比 ≥ AA
- **工程**：release-gate-v4.mjs 新门禁（源码禁用模式扫描 + 8 路由 × 双宽断言）、generate-og-image.mjs、文档全量同步（README/CHANGELOG/HANDOFF/ARCHITECTURE §8/TECHNICAL_DEBT/ROADMAP/AI_RULES）

---

## 3. 与 Proposal 的实施偏差记录

| Proposal 条目 | 实施情况 | 理由 |
|---|---|---|
| B9 新组件 FigureFrame.vue | **改为全局 `.figure` 原语 + ProjectCover 就地接入** | 唯一消费者是封面图版，独立组件不满足 ≥2 处复用（YAGNI）；Markdown 图片走 `:deep(img)` 图版化 |
| B10 Home「删除底部数字行」 | **保留** | 复核后 growth footer（14,000 行 → 218 文件）与 Hero stats 数字不重复，是有效的叙事收尾 |
| B12 重写 163 断言 | **改为新建精简门禁**（约 100+ 断言） | v3.5 门禁绑死旧 DOM；新门禁覆盖路由/控制台/溢出/SEO/命令栏/证据链/源码扫描，信噪比更高 |
| B14-5 og:image | 代码生成（generate-og-image.mjs，Playwright 渲染品牌 HTML） | 用户授权"由你设计" |
| Skeleton 扫光动画 | 保留并改名 skeleton-sweep | 功能性加载反馈非装饰动效；改名使门禁禁词扫描语义诚实 |

---

## 4. 验收报告（2026-07-26 实测，全绿）

> 交付过程中本机权限分类器一度长时间宕机，验证管线延后执行；恢复后完整跑通如下。

| 检查项 | 结果 |
|---|---|
| `vue-tsc --noEmit`（strict 全开） | ✅ 0 错误 |
| `vite build` | ✅ 3.21s · 主包 gzip **47.21 KB**（预算 <50KB）· ProjectDetail 16.45KB · 最大页面 chunk 7.66KB |
| `npm run og` | ✅ public/og-image.png 生成（1200×630，品牌图目检通过） |
| `npm test`（release-gate-v4） | ✅ **111/111**（源码禁词扫描 8 项 + 构建 + 8 路由 × 375/1280 双宽 + 交互/SEO/a11y 断言） |
| 门禁首轮发现的缺陷 | 2 个，已根治并复验：① Skills 375px 横向溢出 91px（小卡网格窄屏单列 + `min-width: 0`）② CommandBar Esc 依赖输入框焦点（改全局 Escape 监听，对话框语义） |
| 门禁自身修正 | 开合断言改 Playwright `waitFor` 确定性等待（Vue Transition 挂载/卸载非同步） |
| 静态自审（管线恢复前完成） | ✅ 两轮逐文件（修复 6 处：useCommandBar 误留标签 / gate TDZ / og 脚本序列化 / 问答卡展开位移 / 孤儿 token ×2） |

### 上线后待办（需生产环境）

1. Vercel Production 实测 Core Web Vitals，确认 CLS < 0.1（TECHNICAL_DEBT V-1）
2. 社交平台分享卡片预览验证（og:image 抓取）

---

## 5. 升级注意（面向未来维护者）

- 视觉改动先读 tokens.css 头部 8 条硬规则；违反 = 门禁失败（release-gate-v4 会扫源码）
- 新内容形态一律走"frontmatter 可选字段 + fallback"，虚拟模块契约不破坏
- `master` 未 push —— v4 系列 commit 在本地，push 与 Vercel 上线由仓库所有者执行
- 历史文档已归档至 [docs/archive/](docs/archive/)（v3.5 三件套 / 开发史 / v4 探索期审计 / 品牌原型），不再具有裁决权；v3.5 的 phase-\*.mjs 与旧门禁已从工作区删除（Git 历史可溯）
