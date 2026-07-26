# 维护手册 — 常见任务 · FAQ · Troubleshooting

## 1. 常见维护任务

| 任务 | 步骤 | 涉及文件 |
|---|---|---|
| 新增项目 | 抄一份 `content/projects/*.md` 改 frontmatter（slug/order/metrics/abstract/decisions/retrospective）→ 截图入 `src/assets/screenshots/` → （可选）架构图数据入 `src/data/architecture` → （可选）面试题 `content/interview/<slug>.md` + tokens.css 加分类色 | content + assets（+data） |
| 更新简历/技能/关于 | 改对应 `content/**/index.md` frontmatter | content |
| 挂能力证据 | `skills/index.md` 分类加 `proof: [slug]` | content |
| 改品牌文案（Hero 金句等） | HeroSection.vue（表现层文案）；OG 图同步 `npm run og` | src + public |
| 换强调色/间距等 | 只改 [tokens.css](../src/styles/tokens.css)，遵守 8 条硬规则与"未引用即删除" | styles |
| 发一个版本 | 走 [deployment.md](deployment.md) §1 管线 → CHANGELOG 加条目 → release commit | 根文档 |
| 文档更新 | 改动任何行为后同步：ARCHITECTURE（架构）/ content-model（字段）/ deployment（流程）/ CHANGELOG | docs |

## 2. FAQ

**Q：为什么不用 Pinia / Element Plus / Tailwind？**
A：刻意的（ADR-A2）。运行时依赖 3 个是本作品集的工程主张之一；路由 + props + 两个模块级单例足够。

**Q：为什么代码块在浅色模式下还是深色？**
A：设计决策——代码是"档案原件"，`--code-bg` 恒定深色，不随主题切换。

**Q：为什么 `content/decisions/` 三个文件"没被用到"还留着？**
A：它们是 frontmatter.decisions 缺失时的 fallback 分支（TECHNICAL_DEBT T-1），是渐进迁移契约的一部分。

**Q：想加第三种强调色可以吗？**
A：不可以直接加。Amber 双档 + 语义色 + Interview 分类色是封闭集；扩色 = 修改设计提案并说明动机。

**Q：为什么 Hero/成长轨迹数字是写死在 Home.vue 的？**
A：`STAGE_META`（能力跃迁/指标标签）是**表现层叙事配置**，日期与阶段事实来自 `growth/timeline.md`。改数字先改内容源，再对齐 META。

**Q：AI 可以直接 push 吗？**
A：不行。push 与 tag 永远由所有者手动执行（AI_RULES / development.md §6）。

## 3. Troubleshooting

| 症状 | 原因 | 处理 |
|---|---|---|
| 构建报 `[content-plugin] Missing "slug"/"title"` | 内容文件缺必填 frontmatter | 补字段；这是故意的显性失败 |
| 新加的 frontmatter 字段页面不显示 | 解析器未收录该字段 | 按 content-model.md 检查拼写；新字段需在 content.ts 补解析（可选字段 + 判空） |
| dev 下改 Markdown 不热更 | 极少数情况下 watch 未挂 | 重启 `npm run dev`；确认文件在 `src/content/` 对应子目录 |
| 代码块没高亮 | 语言不在 Shiki langs 列表 | markdown.ts `getHighlighter` 的 langs 数组加语言（构建时成本极低） |
| `npm test` 段 0 失败（禁词） | 引入了 glass/glow 类样式 | 按 design-system.md §2/§5 改用合法表达 |
| `npm test` 段 2 失败（端口） | 4173 被占用 | 关掉旧 preview 进程再跑 |
| 横向溢出断言失败 | 新组件宽度未收敛 | 给宽内容容器加 `overflow-x: auto`，或检查 `min-width: 0` |
| 主题闪烁 | index.html 内联脚本被改坏 | 恢复 head 中防闪烁脚本（在任何 CSS 之前执行） |
| OG 图字体不对 | 生成时字体未就绪 | 重跑 `npm run og`（脚本内已等 fonts.ready；确认 public/fonts 存在） |
| Vercel 上二级路由 404 | vercel.json rewrite 丢失 | 恢复全路径 rewrite 到 /index.html |

## 4. 例行体检（建议每次大改后）

```bash
npm run typecheck
```

```bash
npm test
```

外加：双主题逐页目检 · `git status` 干净 · CHANGELOG 已记账。
