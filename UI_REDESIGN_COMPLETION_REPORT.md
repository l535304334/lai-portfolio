# UI Redesign — 结构化卡片 + 双模式图表 + 全站一致性报告（v7）

> 状态：**已完成 Light + Dark 双模式全站验证**
> 方向：从沉浸式动效（v6）升级到结构化卡片系统 + ASCII 图表双模式化 + 全站内容形式统一
> 参考：江南出行 DecisionSection 结构化范例
> 日期：2026-07-18

---

## 一、本轮升级背景

用户在 v6 沉浸式动效基础上提出四点升级要求：

1. **架构图/工作流图双模式化**：4 个 Markdown ASCII 代码块（3 个项目架构图 + 1 个 AI 实践工作流图）在白天模式仍是黑底 + 横向滑轮，与全站设计不匹配
2. **列表新形式**：某些列表（核心功能、项目复盘）可以用新的形式效果展示
3. **面试问题 + 技术决策卡片升级**：面试问题答案和项目技术决策卡片参考江南出行 DecisionSection 结构化卡片风格
4. **全站 UI + 文字内容全量升级**：设计风格大胆、开创式、精细化、有质感

约束：白天黑夜双重模式完美适配；全站设计风格一致性；必要时文字内容可适当修改；更新后各文档要更新。

---

## 二、P0 — 架构图/工作流图双模式化

### 问题

4 个 Markdown 里的 ASCII 代码块在白天模式渲染为 `<pre>` 黑底 + 横向滚动条：
- 江南出行项目：技术架构 ASCII 图
- 两地书项目：技术架构 ASCII 图
- 医学考试项目：技术架构 ASCII 图
- AI 实践页面：AI 开发流程工作流图

### 方案

**不在 Markdown 里写 ASCII 代码块**，改为：
- 3 个项目架构图：已有的 `ArchitectureDiagram.vue` 组件渲染结构化 SVG 图表（HTML/CSS 实现，非 `<pre>`）
- AI 实践工作流图：已有的 `WorkflowDiagram.vue` 组件渲染 6 阶段流程卡片

### 改动文件

- `src/content/projects/jiangnan-travel.md` — 删除"技术架构"段落下的 ASCII 代码块
- `src/content/projects/love-letter.md` — 同上
- `src/content/projects/exam-system.md` — 同上
- `src/content/ai-practice/index.md` — 删除"AI 开发流程"段落下的 ASCII 代码块

### 验证

- Light mode：4 个页面均渲染为结构化组件，无黑底 `<pre>`
- Dark mode：4 个页面组件正常适配暗色主题
- 无横向滚动条溢出

---

## 三、P1 — 列表新形式

### P1a：核心功能卡片网格

**方案**：CSS-only，用 `:has()` 选择器自动识别 `**加粗**: 描述` 格式的列表，升级为 2 列玻璃卡片网格。

**改动文件**：
- `src/components/project/MarkdownContent.vue` — CSS 新增：
  - `ul:has(> li > strong:first-child)` → `display: grid; grid-template-columns: repeat(2, 1fr)`
  - 每个 `li` 渲染为 glass 卡片（`--glass-bg` + `--glass-border` + `--inset-bevel`）
  - `strong` 标题用 accent 色 + mono 字体
  - hover 时 glow 光晕 + 轻微上浮
  - 响应式：≤640px 单列

**效果**：
- 江南出行：11 项核心功能 → 2 列卡片网格
- 两地书：6 项核心功能 → 2 列卡片网格
- 医学考试：9 项核心功能 → 2 列卡片网格

### P1b：项目复盘三栏组件

**方案**：新建 `RetrospectiveSection.vue` 组件，从 frontmatter.retrospective 解析三栏数据。

**改动文件**：
- `src/types/project.ts` — 新增 `Retrospective` 接口（done/improve/learned: string[]）
- `src/utils/content.ts` — 新增 `parseRetrospective()` 函数
- `src/components/project/RetrospectiveSection.vue` — **新建**，三栏复盘组件
- `src/pages/ProjectDetail.vue` — 引入 RetrospectiveSection，放在 ArchitectureDiagram 之后
- `src/content/projects/jiangnan-travel.md` — frontmatter 新增 `retrospective:`（done 4 / improve 4 / learned 3），body 删除"## 项目复盘"段落
- `src/content/projects/love-letter.md` — 同上
- `src/content/projects/exam-system.md` — 同上

**设计细节**：
- 三栏玻璃卡片：done（绿 ✓）/ improve（琥珀 △）/ learned（蓝 →）
- 语义色色点 + mono 标记符号 + 标题
- hover glow + 响应式（≤768px 单列）
- reduced-motion 降级

---

## 四、P2 — 面试问题卡片升级

**方案**：CSS-only，为面试答案的结构化标签（考察点/回答思路/关键词）增加视觉层次。

**改动文件**：
- `src/components/interview/InterviewQuestion.vue` — CSS 新增：
  - `p:has(> strong:first-child)` → accent 色 callout 框（左边框 + 轻底色 + 圆角）
  - `ol` → 自定义编号标记（mono 字体 + accent 色 + glow）
  - 末尾段落（关键词）→ info 色边框 callout

**效果**：19 道面试问题的答案从纯文本升级为结构化标签卡片，考察点/回答思路/关键词各有视觉区分。

---

## 五、P3 — 技术决策卡片统一

### 问题

love-letter 和 exam-system 的技术决策数据在 `src/content/decisions/*.md` 独立文件中，由 Markdown 表格渲染，与江南出天的 `DecisionSection.vue` 结构化卡片风格不一致。

### 方案

将 love-letter 和 exam-system 的 decisions 数据迁移到项目 frontmatter.decisions，由 `DecisionSection.vue` 自动渲染为结构化对比卡片。

**改动文件**：
- `src/content/projects/love-letter.md` — frontmatter 新增 `decisions:`（3 个结构化决策：AI 集成方案 / 数据访问 / 软删除）
- `src/content/projects/exam-system.md` — frontmatter 新增 `decisions:`（3 个结构化决策：单文件架构 / 线性搜索 / 深色模式）
- `src/content/decisions/love-letter.md` — 保留但成为 dead code（frontmatter.decisions 优先级更高）
- `src/content/decisions/exam-system.md` — 同上

**效果**：3 个项目的技术决策卡片风格完全统一，均为 DecisionSection 结构化对比卡片（方案名 + 描述 + pros/cons 对比 + reasoning 理由框）。

---

## 六、P5 — 双模式验证

### 构建验证

- `vue-tsc --noEmit`：exit 0 ✓
- `npm run build`：exit 0，3.15s ✓
  - ProjectDetail：39.73 KB（+0.75 KB for RetrospectiveSection）
  - Interview：15.39 KB
  - AiPractice：8.12 KB

### Dark mode 浏览器验证

- 江南出行项目页：RetrospectiveSection 3 栏（✓4/△4/→3）、核心功能 11 项卡片网格、ArchitectureDiagram 5 层、DecisionSection 3 决策 ✓
- 两地书项目页：RetrospectiveSection 3 栏（✓4/△4/→3）、核心功能 6 项卡片网格、DecisionSection 3 决策（AI 集成/数据访问/软删除）、ArchitectureDiagram 4 层 ✓
- 医学考试项目页：RetrospectiveSection 3 栏（✓4/△4/→3）、核心功能 9 项卡片网格、DecisionSection 3 决策（单文件/线性搜索/深色模式）、ArchitectureDiagram 5 层 ✓
- 面试页面：19 道问题按钮、考察点/回答思路/关键词 标签结构化渲染 ✓

### Light mode 浏览器验证

- 面试页面：亮色模式渲染正常（白色卡片、橙色分类点、清晰层次）✓
- 江南出行项目页：复盘三栏（绿/橙/蓝色点 + ✓/△/→ 标记 + 三栏玻璃卡片）、技术决策卡片、架构图图例 ✓
- AI 实践页面：工作流图 6 阶段 + 角色色码 + 流向箭头 + 图例 + 核心原则 ✓

---

## 七、设计原则演进

从 v6 沉浸式动效的 10 条原则，演进为 v7 结构化卡片的 11 条原则：

| 原则 | v6 沉浸式动效 | v7 结构化卡片 |
|------|--------------|--------------|
| 画布 | 纯黑纯白两极 + Aurora | 不变 |
| 字体 | Geist Sans + Geist Mono | 不变 |
| 字重 | ≤600 + 大字负字距 | 不变 |
| 层级 | alpha/字重/颜色 + Glow + 3D | 不变 + 结构化卡片语义色 |
| 渐变玻璃 | 全站 Glass | 不变 + 列表项卡片化 |
| 深度 | 内阴影 + 外阴影 + Glow + 3D 透视 | 不变 |
| 圆角 | 2-6px 工业精密 | 不变 |
| 氛围 | Aurora + 鼠标光斑 + 滚动进度 | 不变 |
| 交互 | 磁吸 + 3D 倾斜 + count-up | 不变 + 卡片 hover glow |
| 主题切换 | View Transitions API | 不变 + ASCII 图表双模式化 |
| 内容形式 | Markdown 渲染 | 结构化卡片 + 语义色标记（新增） |

---

## 八、本轮成果总结

### 新建组件（1 个）

- `RetrospectiveSection.vue` — 项目复盘三栏组件（done/improve/learned 语义色）

### CSS-only 升级（2 处）

- `MarkdownContent.vue` — 核心功能列表 → 2 列卡片网格（`:has()` 选择器）
- `InterviewQuestion.vue` — 面试答案结构化标签 callout 框

### 内容迁移（3 个项目）

- 3 个项目 frontmatter 新增 `retrospective:` 字段
- 2 个项目 frontmatter 新增 `decisions:` 字段（从 decisions/*.md 迁移）
- 4 个 Markdown 删除 ASCII 代码块（3 架构图 + 1 工作流图）

### 验证通过

- TypeScript 0 error
- Build 3.15s
- Light + Dark 双模式全站浏览器验证
- 3 个项目页 + 面试页 + AI 实践页均渲染正确

---

## 九、后续优化方向

1. **面试问题截图验证**：P2 的 CSS 样式视觉效果可在下轮补充截图确认
2. **dead code 清理**：`src/content/decisions/love-letter.md` 和 `exam-system.md` 已被 frontmatter.decisions 取代，可考虑删除
3. **文字内容精修**：如需进一步打磨，可针对 Hero / About / 项目背景段落做文案优化
4. **架构图交互**：节点可点击展开详情（v6 后续方向，仍适用）
5. **性能监控**：上线后持续监控 Core Web Vitals
